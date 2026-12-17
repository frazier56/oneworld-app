-- OneRide Train D3c: a public trip link belongs to the driver who was booked when it was made, and the dot window is 5 minutes (same as the signed-in map).
-- Rollback: 20261216h_oneride_train_d3c_rollback.sql. Touches only ride_trip_shares (D3's own table), the D3 functions, and ONE new trigger on ride_requests
-- that only revokes link rows when booked_driver_id changes. Does NOT touch: auth, payment, fees, OneScore, arena, ride_mark, the D2 location functions or tables.

alter table public.ride_trip_shares add column if not exists driver_id uuid;
-- fail closed: links made before this column existed have no known driver, so close them (all are pre-release test links)
update public.ride_trip_shares set revoked_at = now() where revoked_at is null and driver_id is null;

-- permanence: the moment the booked driver changes (including to nobody), every link of the old driver is revoked, so a later A -> B -> A cannot reopen it
create or replace function public.ride_trip_shares_follow_driver() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.ride_trip_shares s set revoked_at = now() where s.ride_id = new.id and s.revoked_at is null and s.driver_id is distinct from new.booked_driver_id;
  return new;
end $$;
revoke all on function public.ride_trip_shares_follow_driver() from public, anon, authenticated;
drop trigger if exists ride_trip_shares_follow_driver on public.ride_requests;
create trigger ride_trip_shares_follow_driver after update of booked_driver_id on public.ride_requests
  for each row when (old.booked_driver_id is distinct from new.booked_driver_id) execute function public.ride_trip_shares_follow_driver();

create or replace function public.ride_trip_share_create(p_request uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; t text; n int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then raise exception 'this ride is not active' using errcode='55000'; end if;
  if q.booked_driver_id is null then raise exception 'no driver on this ride yet' using errcode='55000'; end if;
  -- links of any other driver are closed for good, then never counted
  update public.ride_trip_shares s set revoked_at = now() where s.ride_id = p_request and s.revoked_at is null and s.driver_id is distinct from q.booked_driver_id;
  select s.token into t from public.ride_trip_shares s
   where s.ride_id = p_request and s.created_by = v_uid and s.revoked_at is null and s.driver_id = q.booked_driver_id order by s.created_at desc limit 1;
  if t is not null then return t; end if;
  select count(*) into n from public.ride_trip_shares s where s.ride_id = p_request and s.revoked_at is null;
  if n >= 5 then raise exception 'too many live links for this ride' using errcode='54000'; end if;
  t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.ride_trip_shares (token, ride_id, created_by, driver_id) values (t, p_request, v_uid, q.booked_driver_id);
  return t;
end $$;

create or replace function public.ride_trip_share_get(p_request uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; t text;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  select s.token into t from public.ride_trip_shares s
   where s.ride_id = p_request and s.revoked_at is null and s.driver_id = q.booked_driver_id and (s.created_by = v_uid or v_uid = q.rider_id)
   order by (s.created_by = v_uid) desc, s.created_at desc limit 1;
  return t;
end $$;

create or replace function public.ride_trip_share_info(p_request uuid)
returns table(token text, show_destination boolean)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  return query select s.token, s.show_destination from public.ride_trip_shares s
   where s.ride_id = p_request and s.revoked_at is null and s.driver_id = q.booked_driver_id and (s.created_by = v_uid or v_uid = q.rider_id)
   order by (s.created_by = v_uid) desc, s.created_at desc limit 1;
end $$;

drop function if exists public.ride_trip_public(text);
create function public.ride_trip_public(p_token text)
returns table(status text, ended boolean, driver_first text, car_make text, car_model text, car_colour text, car_plate text,
              lat double precision, lng double precision, located_at timestamptz, eta_min integer, progress_pct integer,
              drop_lat double precision, drop_lng double precision, drop_label text)
language plpgsql security definer set search_path = '' as $$
declare s public.ride_trip_shares; q public.ride_requests; z public.ride_location_sharing; l public.ride_driver_location; v public.ride_vehicles;
        dlat double precision; dlng double precision; plat double precision; plng double precision;
        km double precision; tot double precision; fn text; pct int;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return; end if;
  select * into s from public.ride_trip_shares where token = p_token and revoked_at is null;
  if not found then return; end if;
  select * into q from public.ride_requests where id = s.ride_id;
  if not found or q.status not in ('booked','in_progress') then return; end if;
  -- a link belongs to the driver booked when it was made; after any reassignment it stays closed, even if that driver or a new one shares later
  if q.booked_driver_id is null or s.driver_id is distinct from q.booked_driver_id then return; end if;
  select * into z from public.ride_location_sharing where ride_id = q.id;
  if not found or not z.sharing or z.session_id is null or z.driver_id is distinct from q.booked_driver_id then return; end if;
  select split_part(trim(p.full_name), ' ', 1) into fn from public.profiles p where p.id = q.booked_driver_id;
  select * into v from public.ride_vehicles w where w.owner_id = q.booked_driver_id
   order by (w.verified_at is not null) desc, w.updated_at desc limit 1;
  select * into l from public.ride_driver_location where ride_id = q.id and driver_id = q.booked_driver_id and session_id = z.session_id
     and updated_at > now() - interval '5 minutes';
  dlat := (q.dropoff->>'lat')::double precision; dlng := (q.dropoff->>'lng')::double precision;
  plat := (q.pickup->>'lat')::double precision; plng := (q.pickup->>'lng')::double precision;
  if l.ride_id is not null and dlat is not null and dlng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-dlat)/2),2) + cos(radians(dlat))*cos(radians(l.lat))*power(sin(radians(l.lng-dlng)/2),2)));
    if plat is not null and plng is not null and q.status = 'in_progress' then
      tot := 2*6371*asin(sqrt(power(sin(radians(plat-dlat)/2),2) + cos(radians(dlat))*cos(radians(plat))*power(sin(radians(plng-dlng)/2),2)));
      if tot > 0.2 then pct := greatest(0, least(100, round(100*(1 - km/tot))::int)); end if;
    end if;
  end if;
  return query select q.status, false, nullif(fn,''), v.make, v.model, v.colour, v.plate,
    l.lat, l.lng, l.updated_at,
    case when km is not null and q.status = 'in_progress' then greatest(1, ceil(km*1.4/25*60))::int else null end,
    pct,
    case when s.show_destination then dlat end, case when s.show_destination then dlng end,
    case when s.show_destination then left(q.dropoff->>'label', 160) end;
end $$;

revoke all on function public.ride_trip_share_create(uuid), public.ride_trip_share_get(uuid), public.ride_trip_share_info(uuid), public.ride_trip_public(text) from public, anon, authenticated;
grant execute on function public.ride_trip_share_create(uuid), public.ride_trip_share_get(uuid), public.ride_trip_share_info(uuid) to authenticated;
grant execute on function public.ride_trip_public(text) to anon, authenticated;
