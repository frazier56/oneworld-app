-- Rollback for D2f: back to D2e (sharing switch, no session id).
drop function if exists public.ride_share_location(uuid, double precision, double precision, real, uuid);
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
revoke all on function public.ride_share_location(uuid, double precision, double precision, real) from public, anon;
grant execute on function public.ride_share_location(uuid, double precision, double precision, real) to authenticated;
-- the D2e bodies of ride_share_start / ride_share_stop / ride_driver_location_get / ride_location_cleanup: re-run 20261216c_oneride_train_d2e.sql
-- (it is idempotent and recreates them). The session_id columns are harmless and left in place.
