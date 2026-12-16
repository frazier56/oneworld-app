-- OneRide Train D2g: sharing is a VERSIONED STATE MACHINE. Idempotent. Rollback: 20261216e_oneride_train_d2g_rollback.sql
-- Every state change of a ride's location sharing bumps ride_location_sharing.version (monotonic). Replies carry the version.
--  * Every Share/Stop tap carries an INTENT number (the phone's own, only ever increasing). The server applies a command only if its intent is not older than the newest one it applied:
--    the driver's LATEST tap wins whatever order the network delivers them in. Stop also always bumps, so a Start sent earlier (older expected version) is refused when it arrives late.
--  * Publish carries the session AND how old the fix was; a fix acquired before the session started is refused (no exception: a reply with truth).
--  * Every reply says what the server believes now: state, session, version, session_age_ms. Clients ignore any reply older than what they saw.
-- Does NOT touch: ride_mark, cancel policy, fees, OneScore, arena, auth, RLS policies.

alter table public.ride_location_sharing add column if not exists version bigint not null default 0;
alter table public.ride_location_sharing add column if not exists started_at timestamptz;
alter table public.ride_location_sharing add column if not exists intent bigint not null default 0;
alter table public.ride_driver_location add column if not exists acquired_at timestamptz;
-- rows that existed before this migration become version 1 (a committed row is never version 0), so a stopped ride stays stopped
update public.ride_location_sharing set version = 1 where version = 0;
update public.ride_location_sharing set started_at = coalesce(updated_at, now()) where sharing and started_at is null;

-- Start. Passive (p_force=false): creates the row ON only if there is none, repairs a missing session, never reopens a stopped ride.
-- Forced (p_force=true): the driver's own tap; needs p_intent not older than the newest intent the server applied, else refused (truth returned).
drop function if exists public.ride_share_start(uuid, boolean);
drop function if exists public.ride_share_start(uuid, boolean, bigint);
drop function if exists public.ride_share_start(uuid, boolean, bigint, bigint);
create or replace function public.ride_share_start(p_request uuid, p_force boolean default false, p_intent bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_new uuid; v_now timestamptz := clock_timestamp();
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, version) values (p_request, v_uid, false, 0) on conflict (ride_id) do nothing;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if p_force and (p_intent is null or p_intent < s.intent) then
    return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end, 'session', case when s.sharing then s.session_id else null end,
      'version', s.version, 'session_age_ms', case when s.sharing and s.started_at is not null then floor(extract(epoch from (v_now - s.started_at))*1000)::bigint else null end, 'refused', true);
  end if;
  if s.version = 0 and not p_force then
    -- brand new row, automatic start: on
    v_new := gen_random_uuid();
    update public.ride_location_sharing set sharing=true, consent_at=v_now, stopped_at=null, session_id=v_new, started_at=v_now, version=1, updated_at=v_now where ride_id=p_request;
    return jsonb_build_object('state','on','session',v_new,'version',1,'session_age_ms',0);
  end if;
  if s.driver_id is distinct from v_uid or (p_force and not s.sharing) then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set driver_id=v_uid, sharing=true, consent_at=v_now, stopped_at=null, session_id=v_new, started_at=v_now, version=s.version+1, intent=case when p_force then p_intent else s.intent end, updated_at=v_now where ride_id=p_request;
    delete from public.ride_driver_location where ride_id = p_request;
    return jsonb_build_object('state','on','session',v_new,'version',s.version+1,'session_age_ms',0);
  end if;
  if s.sharing and s.session_id is null then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set session_id=v_new, started_at=v_now, version=s.version+1, updated_at=v_now where ride_id=p_request;
    return jsonb_build_object('state','on','session',v_new,'version',s.version+1,'session_age_ms',0);
  end if;
  return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end, 'session', case when s.sharing then s.session_id else null end,
    'version', s.version, 'session_age_ms', case when s.sharing and s.started_at is not null then floor(extract(epoch from (v_now - s.started_at))*1000)::bigint else null end);
end $$;
revoke all on function public.ride_share_start(uuid, boolean, bigint) from public, anon;
grant execute on function public.ride_share_start(uuid, boolean, bigint) to authenticated;

-- Stop: ALWAYS wins. Off, session cleared, point deleted, version bumped, even if already off.
drop function if exists public.ride_share_stop(uuid);
drop function if exists public.ride_share_stop(uuid, bigint);
create or replace function public.ride_share_stop(p_request uuid, p_intent bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_now timestamptz := clock_timestamp(); v_ver bigint;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found then return null; end if;
  if q.booked_driver_id is distinct from v_uid then
    if not exists (select 1 from public.ride_location_sharing where ride_id = p_request and driver_id = v_uid) then return null; end if;
  else
    insert into public.ride_location_sharing (ride_id, driver_id, sharing, version) values (p_request, v_uid, false, 0) on conflict (ride_id) do nothing;
  end if;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if not found or s.driver_id is distinct from v_uid then
    return jsonb_build_object('state','off','session',null,'version',coalesce(s.version,0),'session_age_ms',null); end if;
  if p_intent is not null and p_intent < s.intent then
    return jsonb_build_object('state', case when s.sharing then 'on' else 'off' end, 'session', case when s.sharing then s.session_id else null end, 'version', s.version,
      'session_age_ms', case when s.sharing and s.started_at is not null then floor(extract(epoch from (v_now - s.started_at))*1000)::bigint else null end, 'refused', true); end if;
  update public.ride_location_sharing set sharing=false, stopped_at=v_now, session_id=null, started_at=null, version=s.version+1, intent=greatest(s.intent, coalesce(p_intent, s.intent)), updated_at=v_now where ride_id=p_request returning version into v_ver;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = v_uid;
  return jsonb_build_object('state','off','session',null,'version',v_ver,'session_age_ms',null);
end $$;
revoke all on function public.ride_share_stop(uuid, bigint) from public, anon;
grant execute on function public.ride_share_stop(uuid, bigint) to authenticated;

-- Publish: returns a verdict with the server's truth; refusals are not exceptions (so the client always learns the version).
drop function if exists public.ride_share_location(uuid, double precision, double precision, real, uuid);
create or replace function public.ride_share_location(p_request uuid, p_lat double precision, p_lng double precision, p_accuracy real default null, p_session uuid default null, p_age_ms integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_now timestamptz := clock_timestamp(); v_acq timestamptz; v_reason text; v_age bigint;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad location' using errcode='22023'; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request and driver_id = v_uid for share;
  if not found or not s.sharing then
    return jsonb_build_object('accepted',false,'reason','off','state','off','session',null,'version',coalesce(s.version,0),'session_age_ms',null); end if;
  v_age := floor(extract(epoch from (v_now - s.started_at))*1000)::bigint;
  if p_session is null or s.session_id is distinct from p_session then
    return jsonb_build_object('accepted',false,'reason','stale_session','state','on','session',s.session_id,'version',s.version,'session_age_ms',v_age); end if;
  if p_age_ms is null or p_age_ms < 0 then v_reason := 'no_fix_time';
  else
    v_acq := v_now - (p_age_ms::double precision * interval '1 millisecond');
    if v_acq < s.started_at then v_reason := 'fix_before_session'; end if;
  end if;
  if v_reason is not null then
    return jsonb_build_object('accepted',false,'reason',v_reason,'state','on','session',s.session_id,'version',s.version,'session_age_ms',v_age); end if;
  insert into public.ride_driver_location as l (ride_id, driver_id, lat, lng, accuracy_m, updated_at, session_id, acquired_at)
  values (p_request, v_uid, p_lat, p_lng, p_accuracy, v_now, p_session, v_acq)
  on conflict (ride_id) do update set lat=excluded.lat, lng=excluded.lng, accuracy_m=excluded.accuracy_m, updated_at=excluded.updated_at, session_id=excluded.session_id, acquired_at=excluded.acquired_at
  where l.session_id is distinct from excluded.session_id or (excluded.acquired_at > coalesce(l.acquired_at, '-infinity') and l.updated_at < v_now - interval '2 seconds');
  return jsonb_build_object('accepted',true,'state','on','session',s.session_id,'version',s.version,'session_age_ms',v_age);
end $$;
revoke all on function public.ride_share_location(uuid, double precision, double precision, real, uuid, integer) from public, anon;
grant execute on function public.ride_share_location(uuid, double precision, double precision, real, uuid, integer) to authenticated;

-- Read: ALWAYS one row while the ride is open: the version, and the point only if it belongs to the current session of a sharing ride.
drop function if exists public.ride_driver_location_get(uuid);
create or replace function public.ride_driver_location_get(p_request uuid)
returns table(lat double precision, lng double precision, updated_at timestamptz, eta_min integer, server_now timestamptz, version bigint, session_id uuid)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; l public.ride_driver_location; s public.ride_location_sharing;
        plat double precision; plng double precision; km double precision;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then return; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request;
  if not found or not s.sharing or s.session_id is null or s.driver_id is distinct from q.booked_driver_id then
    return query select null::double precision, null::double precision, null::timestamptz, null::int, clock_timestamp(), coalesce(s.version,0::bigint), null::uuid; return; end if;
  select * into l from public.ride_driver_location x where x.ride_id = p_request and x.driver_id = q.booked_driver_id and x.session_id = s.session_id;
  if not found then
    return query select null::double precision, null::double precision, null::timestamptz, null::int, clock_timestamp(), s.version, s.session_id; return; end if;
  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if plat is not null and plng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-plat)/2),2) + cos(radians(plat))*cos(radians(l.lat))*power(sin(radians(l.lng-plng)/2),2)));
    return query select l.lat, l.lng, l.updated_at, greatest(1, ceil(km*1.4/25*60))::int, clock_timestamp(), s.version, s.session_id;
  else
    return query select l.lat, l.lng, l.updated_at, null::int, clock_timestamp(), s.version, s.session_id;
  end if;
end $$;
revoke all on function public.ride_driver_location_get(uuid) from public, anon;
grant execute on function public.ride_driver_location_get(uuid) to authenticated;

-- Ride ends or the driver changes: off, session cleared, point deleted, version bumped, same transaction.
create or replace function public.ride_location_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status is distinct from old.status and new.status not in ('booked','in_progress'))
     or new.booked_driver_id is distinct from old.booked_driver_id then
    update public.ride_location_sharing set sharing=false, stopped_at=now(), session_id=null, started_at=null, version=version+1, updated_at=now() where ride_id = new.id and (sharing or session_id is not null);
    delete from public.ride_driver_location where ride_id = new.id;
  end if;
  return new;
end $$;
