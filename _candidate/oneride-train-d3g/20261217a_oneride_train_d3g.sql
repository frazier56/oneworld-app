-- OneRide Train D3g: the public trip link is STATUS ONLY. It no longer needs a live-location session and never returns a position.
-- Fixes Max's D3f/D3f1 holds: (1) an active ride with live location off (no sharing session, or after a confirmed Stop) got no row, so a valid link showed as inactive;
-- (2) a legacy active sharing session made the public response carry coordinates, location time, ETA and progress.
-- Rollback: 20261217a_oneride_train_d3g_rollback.sql (restores the D3c function). Touches only the one function ride_trip_public(text).
-- Does NOT touch: tables, RLS, grants of other functions, auth, payment, fees, OneScore, arena, the D2 location functions or tables.
-- NOTE for the later live-location release: add a separate function (for example ride_trip_public_live) for position data. Do not put position columns back into this one.

drop function if exists public.ride_trip_public(text);
create function public.ride_trip_public(p_token text)
returns table(status text, ended boolean, driver_first text, car_make text, car_model text, car_colour text, car_plate text,
              drop_lat double precision, drop_lng double precision, drop_label text)
language plpgsql security definer set search_path = '' as $$
declare s public.ride_trip_shares; q public.ride_requests; v public.ride_vehicles;
        dlat double precision; dlng double precision; fn text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return; end if;
  select * into s from public.ride_trip_shares where token = p_token and revoked_at is null;
  if not found then return; end if;
  select * into q from public.ride_requests where id = s.ride_id;
  if not found or q.status not in ('booked','in_progress') then return; end if;
  -- a link belongs to the driver booked when it was made; after any reassignment it stays closed
  if q.booked_driver_id is null or s.driver_id is distinct from q.booked_driver_id then return; end if;
  select split_part(trim(p.full_name), ' ', 1) into fn from public.profiles p where p.id = q.booked_driver_id;
  select * into v from public.ride_vehicles w where w.owner_id = q.booked_driver_id
   order by (w.verified_at is not null) desc, w.updated_at desc limit 1;
  dlat := (q.dropoff->>'lat')::double precision; dlng := (q.dropoff->>'lng')::double precision;
  return query select q.status, false, nullif(fn,''), v.make, v.model, v.colour, v.plate,
    case when s.show_destination then dlat end, case when s.show_destination then dlng end,
    case when s.show_destination then left(q.dropoff->>'label', 160) end;
end $$;

revoke all on function public.ride_trip_public(text) from public, anon, authenticated;
grant execute on function public.ride_trip_public(text) to anon, authenticated;
