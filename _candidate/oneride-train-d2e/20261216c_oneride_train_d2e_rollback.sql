-- Rollback for D2e: back to D2/D2b behaviour (client-side Stop only).
drop trigger if exists trg_ride_location_cleanup on public.ride_requests;
create or replace function public.ride_location_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and new.status not in ('booked','in_progress') then
    delete from public.ride_driver_location where ride_id = new.id;
  end if;
  return new;
end $$;
create trigger trg_ride_location_cleanup after update of status on public.ride_requests
  for each row execute function public.ride_location_cleanup();
create or replace function public.ride_share_stop(p_request uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = auth.uid();
end $$;
create or replace function public.ride_share_location(p_request uuid, p_lat double precision, p_lng double precision, p_accuracy real default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad location' using errcode='22023'; end if;
  insert into public.ride_driver_location as l (ride_id, driver_id, lat, lng, accuracy_m, updated_at)
  values (p_request, v_uid, p_lat, p_lng, p_accuracy, now())
  on conflict (ride_id) do update set lat=excluded.lat, lng=excluded.lng, accuracy_m=excluded.accuracy_m, updated_at=now()
  where l.updated_at < now() - interval '2 seconds';
end $$;
drop function if exists public.ride_driver_location_get(uuid);
create function public.ride_driver_location_get(p_request uuid)
returns table(lat double precision, lng double precision, updated_at timestamptz, eta_min integer)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; l public.ride_driver_location; plat double precision; plng double precision; km double precision;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then return; end if;
  select * into l from public.ride_driver_location where ride_id = p_request;
  if not found then return; end if;
  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if plat is not null and plng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-plat)/2),2) + cos(radians(plat))*cos(radians(l.lat))*power(sin(radians(l.lng-plng)/2),2)));
    return query select l.lat, l.lng, l.updated_at, greatest(1, ceil(km*1.4/25*60))::int;
  else
    return query select l.lat, l.lng, l.updated_at, null::int;
  end if;
end $$;
revoke all on function public.ride_driver_location_get(uuid) from public, anon;
grant execute on function public.ride_driver_location_get(uuid) to authenticated;
drop function if exists public.ride_share_start(uuid, boolean);
drop table if exists public.ride_location_sharing;
