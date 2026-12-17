-- Rollback for 20261218150000_oneride_start_pin.sql: restores the EXACT live ride_start (md5 of prosrc 30278e0557efe99dea7601d10e4233be)
-- and removes the PIN objects. Safe to run any time: a ride already started stays started; a booked ride simply needs no PIN again.
begin;
drop function if exists public.ride_start(uuid, double precision, double precision, boolean, text);
create or replace function public.ride_start(p_request uuid, p_lat double precision default null::double precision, p_lng double precision default null::double precision, p_override boolean default false)
 returns text
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); q public.ride_requests; plat double precision; plng double precision; m integer;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request for update;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status = 'in_progress' then return q.status; end if;
  if q.status <> 'booked' then raise exception 'this ride is not booked' using errcode='55000'; end if;
  if q.payment_rail = 'card' and q.payment_status <> 'paid' then raise exception 'the rider has not paid yet' using errcode='55000'; end if;
  if q.driver_arrived_at is null then raise exception 'tap I have arrived first' using errcode='55000'; end if;
  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if p_lat is not null and p_lng is not null and plat is not null and plng is not null then
    m := round(2*6371000*asin(sqrt(power(sin(radians(p_lat-plat)/2),2) + cos(radians(plat))*cos(radians(p_lat))*power(sin(radians(p_lng-plng)/2),2))))::int;
  end if;
  if not coalesce(p_override,false) and (m is null or m > 300) then
    raise exception 'too far from pickup (%)', coalesce(m::text,'no location') using errcode='55000'; end if;
  update public.ride_requests set status='in_progress', started_at=now(), driver_started_at=coalesce(driver_started_at,now()),
         start_distance_m=m, start_override=coalesce(p_override,false) and (m is null or m>300), updated_at=now() where id = p_request;
  insert into public.ride_events (ride_id, actor_id, actor_role, event, metadata)
  values (p_request, v_uid, 'driver', 'started',
          jsonb_build_object('by','driver','distance_m',m,'override',(coalesce(p_override,false) and (m is null or m>300))));
  insert into public.ride_events (ride_id, actor_id, actor_role, event) values (p_request, null, 'system', 'in_progress');
  perform public.ride_post(v_uid, q.rider_id, p_request, 'started', 'Ride started', 'Ride started · Viaje iniciado');
  return 'in_progress';
end $function$;
revoke all on function public.ride_start(uuid, double precision, double precision, boolean) from public, anon;
grant execute on function public.ride_start(uuid, double precision, double precision, boolean) to authenticated;
drop function if exists public.ride_my_start_pin(uuid);
drop function if exists public.ride_start_pin_ensure(uuid);
drop table if exists public.ride_start_pins;
commit;
