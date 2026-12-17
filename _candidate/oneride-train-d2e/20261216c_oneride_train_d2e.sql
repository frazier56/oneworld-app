-- OneRide Train D2e: location sharing is enforced ON THE SERVER. Idempotent.
-- Rollback: 20261216c_oneride_train_d2e_rollback.sql
-- Sharing state per ride lives in ride_location_sharing. Only ride_share_start turns it on, ride_share_stop turns it
-- off (and deletes the point in the same transaction), the ride ending or the driver changing turns it off.
-- ride_share_location refuses when it is off, so a late or second tab or a killed app can never undo a Stop.
-- Does NOT touch: ride_mark, cancel policy, fees, OneScore, arena, auth.

create table if not exists public.ride_location_sharing (
  ride_id uuid primary key references public.ride_requests(id) on delete cascade,
  driver_id uuid not null,
  sharing boolean not null default false,
  consent_at timestamptz,
  stopped_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.ride_location_sharing enable row level security;
revoke all on public.ride_location_sharing from public, anon, authenticated;
-- no policies and no grants: only the SECURITY DEFINER functions below read or write it

-- Start. p_force=false (automatic, the phone already has this driver's consent): creates the row ON only if there is none
-- (or it belongs to an earlier driver); never turns a stopped ride back on. p_force=true (the driver tapped Yes / Share my location): on.
create or replace function public.ride_share_start(p_request uuid, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if not found then
    insert into public.ride_location_sharing (ride_id, driver_id, sharing, consent_at) values (p_request, v_uid, true, now())
    on conflict (ride_id) do nothing;
    select * into s from public.ride_location_sharing where ride_id = p_request for update;
  end if;
  if s.driver_id is distinct from v_uid then
    update public.ride_location_sharing set driver_id=v_uid, sharing=true, consent_at=now(), stopped_at=null, updated_at=now() where ride_id=p_request;
    return jsonb_build_object('state','on');
  end if;
  if p_force and not s.sharing then
    update public.ride_location_sharing set sharing=true, consent_at=now(), stopped_at=null, updated_at=now() where ride_id=p_request;
    return jsonb_build_object('state','on');
  end if;
  return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end);
end $$;
revoke all on function public.ride_share_start(uuid, boolean) from public, anon;
grant execute on function public.ride_share_start(uuid, boolean) to authenticated;

-- Stop: off + delete the point in ONE transaction. Wins over any later publish from any tab or phone. Silent no-op for anyone else.
create or replace function public.ride_share_stop(p_request uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found then return; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request;
  if q.booked_driver_id is distinct from v_uid and s.driver_id is distinct from v_uid then return; end if;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, stopped_at) values (p_request, v_uid, false, now())
  on conflict (ride_id) do update set sharing=false, stopped_at=now(), updated_at=now() where public.ride_location_sharing.driver_id = v_uid;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = v_uid;
end $$;
revoke all on function public.ride_share_stop(uuid) from public, anon;
grant execute on function public.ride_share_stop(uuid) to authenticated;

-- Publish: same checks as before, plus the server-side switch. FOR SHARE vs Stop's update makes the order exact:
-- a publish that got in first is deleted by Stop; one that arrives after Stop is refused.
create or replace function public.ride_share_location(p_request uuid, p_lat double precision, p_lng double precision, p_accuracy real default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; v_on boolean;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad location' using errcode='22023'; end if;
  select true into v_on from public.ride_location_sharing where ride_id = p_request and driver_id = v_uid and sharing for share;
  if v_on is not true then raise exception 'location sharing is off for this ride' using errcode='55000'; end if;
  insert into public.ride_driver_location as l (ride_id, driver_id, lat, lng, accuracy_m, updated_at)
  values (p_request, v_uid, p_lat, p_lng, p_accuracy, now())
  on conflict (ride_id) do update set lat=excluded.lat, lng=excluded.lng, accuracy_m=excluded.accuracy_m, updated_at=now()
  where l.updated_at < now() - interval '2 seconds';
end $$;

-- Read: nothing unless sharing is on for the current booked driver. Adds server_now so the phone can age the point by the server clock.
drop function if exists public.ride_driver_location_get(uuid);
create function public.ride_driver_location_get(p_request uuid)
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
  if not found or not s.sharing or s.driver_id is distinct from q.booked_driver_id then return; end if;
  select * into l from public.ride_driver_location where ride_id = p_request and driver_id = q.booked_driver_id;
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

-- Ride ends (anything but booked/in_progress) or the driver changes: sharing goes off and the point is deleted, in the same transaction.
create or replace function public.ride_location_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status is distinct from old.status and new.status not in ('booked','in_progress'))
     or new.booked_driver_id is distinct from old.booked_driver_id then
    update public.ride_location_sharing set sharing=false, stopped_at=now(), updated_at=now() where ride_id = new.id and sharing;
    delete from public.ride_driver_location where ride_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists trg_ride_location_cleanup on public.ride_requests;
create trigger trg_ride_location_cleanup after update of status, booked_driver_id on public.ride_requests
  for each row execute function public.ride_location_cleanup();
