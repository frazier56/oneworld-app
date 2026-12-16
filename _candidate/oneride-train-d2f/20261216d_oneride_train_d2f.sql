-- OneRide Train D2f: every sharing interval has its own session id. Idempotent.
-- Rollback: 20261216d_oneride_train_d2f_rollback.sql
-- A publish must carry the session id that ride_share_start issued for the CURRENT interval. Stop, ride end and driver change
-- clear it. A delayed publish from an earlier interval (Stop, then Share again) is refused, and the rider only ever reads a
-- point that belongs to the current session. Does NOT touch: ride_mark, cancel policy, fees, OneScore, arena, auth.

alter table public.ride_location_sharing add column if not exists session_id uuid;
alter table public.ride_driver_location add column if not exists session_id uuid;

-- Start. New session whenever sharing turns on (first start, driver change, explicit restart after Stop). Automatic start while
-- already on returns the SAME session (no rotation). Automatic start never turns a stopped ride on.
create or replace function public.ride_share_start(p_request uuid, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_new uuid;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if not found then
    insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at, session_id)
    values (p_request, v_uid, true, now(), gen_random_uuid()) on conflict (ride_id) do nothing;
    select * into s from public.ride_location_sharing where ride_id = p_request for update;
    return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end, 'session', s.session_id);
  end if;
  if s.driver_id is distinct from v_uid or (p_force and not s.sharing) then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set driver_id=v_uid, sharing=true, consent_at=now(), stopped_at=null, session_id=v_new, updated_at=now() where ride_id=p_request;
    delete from public.ride_driver_location where ride_id = p_request;
    return jsonb_build_object('state','on','session',v_new);
  end if;
  if s.sharing and s.session_id is null then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set session_id=v_new, updated_at=now() where ride_id=p_request;
    return jsonb_build_object('state','on','session',v_new);
  end if;
  return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end, 'session', case when s.sharing then s.session_id else null end);
end $$;
revoke all on function public.ride_share_start(uuid, boolean) from public, anon;
grant execute on function public.ride_share_start(uuid, boolean) to authenticated;

-- Stop: off, session cleared, point deleted: one transaction.
create or replace function public.ride_share_stop(p_request uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found then return; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request;
  if q.booked_driver_id is distinct from v_uid and s.driver_id is distinct from v_uid then return; end if;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, stopped_at, session_id) values (p_request, v_uid, false, now(), null)
  on conflict (ride_id) do update set sharing=false, stopped_at=now(), session_id=null, updated_at=now() where public.ride_location_sharing.driver_id = v_uid;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = v_uid;
end $$;
revoke all on function public.ride_share_stop(uuid) from public, anon;
grant execute on function public.ride_share_stop(uuid) to authenticated;

-- Publish: now carries the session. The old 4-argument version is dropped so it can never be called without one.
drop function if exists public.ride_share_location(uuid, double precision, double precision, real);
create or replace function public.ride_share_location(p_request uuid, p_lat double precision, p_lng double precision, p_accuracy real default null, p_session uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; v_cur uuid; v_on boolean;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad location' using errcode='22023'; end if;
  select sharing, session_id into v_on, v_cur from public.ride_location_sharing where ride_id = p_request and driver_id = v_uid for share;
  if v_on is not true then raise exception 'location sharing is off for this ride' using errcode='55000'; end if;
  if p_session is null or v_cur is distinct from p_session then raise exception 'sharing session is stale' using errcode='55000'; end if;
  insert into public.ride_driver_location as l (ride_id, driver_id, lat, lng, accuracy_m, updated_at, session_id)
  values (p_request, v_uid, p_lat, p_lng, p_accuracy, now(), p_session)
  on conflict (ride_id) do update set lat=excluded.lat, lng=excluded.lng, accuracy_m=excluded.accuracy_m, updated_at=now(), session_id=excluded.session_id
  where l.session_id is distinct from excluded.session_id or l.updated_at < now() - interval '2 seconds';
end $$;
revoke all on function public.ride_share_location(uuid, double precision, double precision, real, uuid) from public, anon;
grant execute on function public.ride_share_location(uuid, double precision, double precision, real, uuid) to authenticated;

-- Read: only a point that belongs to the current session of a sharing ride.
create or replace function public.ride_driver_location_get(p_request uuid)
returns table(lat double precision, lng double precision, updated_at timestamptz, eta_min integer, server_now timestamptz)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; l public.ride_driver_location; s public.ride_location_sharing;
        plat double precision; plng double precision; km double precision;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then return; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request;
  if not found or not s.sharing or s.session_id is null or s.driver_id is distinct from q.booked_driver_id then return; end if;
  select * into l from public.ride_driver_location where ride_id = p_request and driver_id = q.booked_driver_id and session_id = s.session_id;
  if not found then return; end if;
  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if plat is not null and plng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-plat)/2),2) + cos(radians(plat))*cos(radians(l.lat))*power(sin(radians(l.lng-plng)/2),2)));
    return query select l.lat, l.lng, l.updated_at, greatest(1, ceil(km*1.4/25*60))::int, clock_timestamp();
  else
    return query select l.lat, l.lng, l.updated_at, null::int, clock_timestamp();
  end if;
end $$;
revoke all on function public.ride_driver_location_get(uuid) from public, anon;
grant execute on function public.ride_driver_location_get(uuid) to authenticated;

-- Ride ends or the driver changes: sharing off, session cleared, point deleted, same transaction.
create or replace function public.ride_location_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status is distinct from old.status and new.status not in ('booked','in_progress'))
     or new.booked_driver_id is distinct from old.booked_driver_id then
    update public.ride_location_sharing set sharing=false, stopped_at=now(), session_id=null, updated_at=now() where ride_id = new.id and (sharing or session_id is not null);
    delete from public.ride_driver_location where ride_id = new.id;
  end if;
  return new;
end $$;
