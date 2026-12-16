-- OneRide Train D3b: the public trip link follows D2f's sharing session, hides the drop-off by default, shows progress.
-- Rollback: 20261216e_oneride_train_d3b_rollback.sql. Touches only ride_trip_shares (D3's own table) and the D3 functions.
-- Does NOT touch: auth, payment, fees, OneScore, arena, ride_mark, the D2e/D2f location functions or their tables.

alter table public.ride_trip_shares add column if not exists show_destination boolean not null default false;

-- the link I see on this ride, and whether it shows the destination (rider sees any live link on their ride, driver only their own)
create or replace function public.ride_trip_share_info(p_request uuid)
returns table(token text, show_destination boolean)
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  return query select s.token, s.show_destination from public.ride_trip_shares s
   where s.ride_id = p_request and s.revoked_at is null and (s.created_by = v_uid or v_uid = q.rider_id)
   order by (s.created_by = v_uid) desc, s.created_at desc limit 1;
end $$;
revoke all on function public.ride_trip_share_info(uuid) from public, anon;
grant execute on function public.ride_trip_share_info(uuid) to authenticated;

-- ONLY the rider can show or hide the destination; it applies to every live link on the ride. Default is hidden.
create or replace function public.ride_trip_share_set_destination(p_request uuid, p_show boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; n int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid is distinct from q.rider_id then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then raise exception 'this ride is not active' using errcode='55000'; end if;
  with u as (update public.ride_trip_shares s set show_destination = coalesce(p_show, false)
              where s.ride_id = p_request and s.revoked_at is null returning 1)
  select count(*)::int into n from u;
  return n;
end $$;
revoke all on function public.ride_trip_share_set_destination(uuid, boolean) from public, anon;
grant execute on function public.ride_trip_share_set_destination(uuid, boolean) to authenticated;

-- PUBLIC reader. Zero rows unless: token valid and not revoked, ride booked/in_progress, D2f sharing ON for the booked driver
-- with a non-null session, and (for the dot) a point of THAT session under 10 minutes old. The drop-off point and label come back
-- only when the rider turned Show destination on; progress and minutes left always.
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
  select * into z from public.ride_location_sharing where ride_id = q.id;
  if not found or not z.sharing or z.session_id is null or z.driver_id is distinct from q.booked_driver_id then return; end if;
  select split_part(trim(p.full_name), ' ', 1) into fn from public.profiles p where p.id = q.booked_driver_id;
  select * into v from public.ride_vehicles w where w.owner_id = q.booked_driver_id
   order by (w.verified_at is not null) desc, w.updated_at desc limit 1;
  select * into l from public.ride_driver_location where ride_id = q.id and driver_id = q.booked_driver_id and session_id = z.session_id
     and updated_at > now() - interval '10 minutes';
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
revoke all on function public.ride_trip_public(text) from public, anon, authenticated;
grant execute on function public.ride_trip_public(text) to anon, authenticated;
