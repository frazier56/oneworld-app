-- OneRide START PIN (candidate, NOT applied). Council P0 (15 Dec audit, gap 5): the rider tells the driver a 4-digit PIN and the
-- driver must enter it to start the ride, so a ride cannot be started (and charged) without the two people meeting.
-- Base: the LIVE ride_start (verified from the live database, md5 of prosrc 30278e0557efe99dea7601d10e4233be). Every existing check is kept in order:
-- sign in, own ride, booked, paid on card, arrived, then NEW pin, then the 300 m geofence/override.
-- HARD-BLOCK (schema, grants, ride_start): FILE ONLY. Lee's standing database yes of 12:08 a.m. 17 Dec covers the apply AFTER Max PASS.
-- Release order is safe in ANY order: the client works with and without this migration (see README).
--
-- Design:
--  * The PIN is NOT a column of ride_requests (the driver can read that row). It lives in ride_start_pins: RLS on, no policies,
--    no grants. Only security-definer functions read it. The rider reads it through ride_my_start_pin(p_ride).
--  * Rides booked BEFORE this migration have no PIN row: the row is created lazily, by ride_my_start_pin (rider opens the ride)
--    or by ride_start (driver taps Start). So nothing already booked breaks; it just needs the PIN from now on.
--  * ride_start gets p_pin text default null. A PIN row always exists at the PIN check, so a PIN is always required.
--      no pin sent            -> EXCEPTION 'start pin required' (55000)  (old clients show their generic failure message; nothing to persist)
--      locked                 -> EXCEPTION 'start pin locked for N minutes' (55000)
--      wrong pin              -> RETURNS 'pin_wrong:<tries left>' (a RETURN, not a raise, so the attempt count is committed)
--      5th wrong pin          -> RETURNS 'pin_locked:15' and locks 15 minutes; attempts reset to 0 for the next window
--      right pin              -> continues to the geofence check and starts the ride; the PIN is marked consumed.
--    A wrong PIN is checked only AFTER the ride is otherwise startable (booked, paid, arrived), so it cannot be probed earlier.
--  * The ride_requests row is locked FOR UPDATE for the whole call, so two driver taps are serialised per ride.
--  * 'in_progress' still returns early before any PIN logic (idempotent, as before).
begin;

create table if not exists public.ride_start_pins (
  ride_id uuid primary key references public.ride_requests(id) on delete cascade,
  pin text not null check (pin ~ '^[0-9]{4}$'),
  attempts integer not null default 0 check (attempts >= 0),
  lock_count integer not null default 0 check (lock_count >= 0),
  locked_until timestamptz,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.ride_start_pins enable row level security;
revoke all on public.ride_start_pins from public, anon, authenticated;

-- Internal: make sure a PIN row exists for the ride and return its PIN. Not callable by app users.
create or replace function public.ride_start_pin_ensure(p_ride uuid)
returns text
language plpgsql security definer set search_path to ''
as $$
declare v_pin text;
begin
  insert into public.ride_start_pins (ride_id, pin)
  values (p_ride, lpad((floor(random() * 10000))::int::text, 4, '0'))
  on conflict (ride_id) do nothing;
  select pin into v_pin from public.ride_start_pins where ride_id = p_ride;
  return v_pin;
end $$;
revoke all on function public.ride_start_pin_ensure(uuid) from public, anon, authenticated;

-- The rider reads the PIN here (and only here). {pin:null,status} when the ride is not booked any more.
create or replace function public.ride_my_start_pin(p_ride uuid)
returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; v_pin text; v_lock timestamptz;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into q from public.ride_requests where id = p_ride;
  if not found or q.rider_id is distinct from v_uid then raise exception 'not your ride' using errcode = '42501'; end if;
  if q.status <> 'booked' then return jsonb_build_object('pin', null, 'status', q.status); end if;
  v_pin := public.ride_start_pin_ensure(p_ride);
  select locked_until into v_lock from public.ride_start_pins where ride_id = p_ride;
  return jsonb_build_object('pin', v_pin, 'status', q.status,
                            'locked_until', case when v_lock is not null and v_lock > now() then v_lock end);
end $$;
revoke all on function public.ride_my_start_pin(uuid) from public, anon;
grant execute on function public.ride_my_start_pin(uuid) to authenticated;

-- The old 4-argument signature must go, or a call with named arguments is ambiguous.
drop function if exists public.ride_start(uuid, double precision, double precision, boolean);

create or replace function public.ride_start(
  p_request uuid, p_lat double precision default null, p_lng double precision default null,
  p_override boolean default false, p_pin text default null)
returns text
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); q public.ride_requests; plat double precision; plng double precision; m integer;
        sp public.ride_start_pins; v_left integer; v_min integer;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request for update;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status = 'in_progress' then return q.status; end if;
  if q.status <> 'booked' then raise exception 'this ride is not booked' using errcode='55000'; end if;
  if q.payment_rail = 'card' and q.payment_status <> 'paid' then raise exception 'the rider has not paid yet' using errcode='55000'; end if;
  if q.driver_arrived_at is null then raise exception 'tap I have arrived first' using errcode='55000'; end if;

  -- NEW: the start PIN (the row is created lazily for rides booked before this migration)
  perform public.ride_start_pin_ensure(p_request);
  select * into sp from public.ride_start_pins where ride_id = p_request for update;
  if sp.locked_until is not null and sp.locked_until > now() then
    v_min := greatest(1, ceil(extract(epoch from (sp.locked_until - now())) / 60)::int);
    raise exception 'start pin locked for % minutes', v_min using errcode='55000';
  end if;
  if p_pin is null or btrim(p_pin) !~ '^[0-9]{4}$' then
    raise exception 'start pin required' using errcode='55000';
  end if;
  if btrim(p_pin) <> sp.pin then
    -- A RETURN, not a raise: raising would roll back the attempt count.
    if sp.attempts + 1 >= 5 then
      update public.ride_start_pins set attempts = 0, lock_count = lock_count + 1, locked_until = now() + interval '15 minutes'
       where ride_id = p_request;
      return 'pin_locked:15';
    end if;
    update public.ride_start_pins set attempts = attempts + 1 where ride_id = p_request;
    v_left := 5 - (sp.attempts + 1);
    return 'pin_wrong:' || v_left::text;
  end if;

  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if p_lat is not null and p_lng is not null and plat is not null and plng is not null then
    m := round(2*6371000*asin(sqrt(power(sin(radians(p_lat-plat)/2),2) + cos(radians(plat))*cos(radians(p_lat))*power(sin(radians(p_lng-plng)/2),2))))::int;
  end if;
  if not coalesce(p_override,false) and (m is null or m > 300) then
    raise exception 'too far from pickup (%)', coalesce(m::text,'no location') using errcode='55000'; end if;
  update public.ride_requests set status='in_progress', started_at=now(), driver_started_at=coalesce(driver_started_at,now()),
         start_distance_m=m, start_override=coalesce(p_override,false) and (m is null or m>300), updated_at=now() where id = p_request;
  update public.ride_start_pins set consumed_at = now(), attempts = 0 where ride_id = p_request;
  insert into public.ride_events (ride_id, actor_id, actor_role, event, metadata)
  values (p_request, v_uid, 'driver', 'started',
          jsonb_build_object('by','driver','distance_m',m,'override',(coalesce(p_override,false) and (m is null or m>300))));
  insert into public.ride_events (ride_id, actor_id, actor_role, event) values (p_request, null, 'system', 'in_progress');
  perform public.ride_post(v_uid, q.rider_id, p_request, 'started', 'Ride started', 'Ride started · Viaje iniciado');
  return 'in_progress';
end $function$;
revoke all on function public.ride_start(uuid, double precision, double precision, boolean, text) from public, anon;
grant execute on function public.ride_start(uuid, double precision, double precision, boolean, text) to authenticated;

commit;
