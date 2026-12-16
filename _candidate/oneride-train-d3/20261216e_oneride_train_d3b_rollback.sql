-- Rolls D3b back to the D3 shape (sharing-on check, destination always returned, no progress). Run only if D3b must go.
drop function if exists public.ride_trip_share_set_destination(uuid, boolean);
drop function if exists public.ride_trip_share_info(uuid);
drop function if exists public.ride_trip_public(text);
create function public.ride_trip_public(p_token text)
returns table(status text, ended boolean, driver_first text, car_make text, car_model text, car_colour text, car_plate text,
              lat double precision, lng double precision, located_at timestamptz, eta_min integer,
              drop_lat double precision, drop_lng double precision, drop_label text)
language plpgsql security definer set search_path = '' as $$
declare s public.ride_trip_shares; q public.ride_requests; l public.ride_driver_location; v public.ride_vehicles;
        dlat double precision; dlng double precision; km double precision; fn text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return; end if;
  select * into s from public.ride_trip_shares where token = p_token and revoked_at is null;
  if not found then return; end if;
  select * into q from public.ride_requests where id = s.ride_id;
  if not found or q.status not in ('booked','in_progress') then return; end if;
  if not exists (select 1 from public.ride_location_sharing z where z.ride_id = q.id and z.sharing and z.driver_id = q.booked_driver_id) then return; end if;
  select split_part(trim(p.full_name), ' ', 1) into fn from public.profiles p where p.id = q.booked_driver_id;
  select * into v from public.ride_vehicles w where w.owner_id = q.booked_driver_id order by (w.verified_at is not null) desc, w.updated_at desc limit 1;
  select * into l from public.ride_driver_location where ride_id = q.id and updated_at > now() - interval '10 minutes';
  dlat := (q.dropoff->>'lat')::double precision; dlng := (q.dropoff->>'lng')::double precision;
  if l.ride_id is not null and dlat is not null and dlng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-dlat)/2),2) + cos(radians(dlat))*cos(radians(l.lat))*power(sin(radians(l.lng-dlng)/2),2)));
  end if;
  return query select q.status, false, nullif(fn,''), v.make, v.model, v.colour, v.plate, l.lat, l.lng, l.updated_at,
    case when km is not null and q.status = 'in_progress' then greatest(1, ceil(km*1.4/25*60))::int else null end,
    dlat, dlng, left(q.dropoff->>'label', 160);
end $$;
revoke all on function public.ride_trip_public(text) from public, anon, authenticated;
grant execute on function public.ride_trip_public(text) to anon, authenticated;
-- the column show_destination is left in place on purpose (harmless, no data loss)
