-- OneRide Train D3: public "Share trip" links. Idempotent. Rollback: 20261216c_oneride_train_d3_rollback.sql
-- Adds ONLY: one table (ride_trip_shares, RLS on, no direct access for anon/authenticated),
-- four functions, one daily purge job. Touches no auth, payment, fee, OneScore or ride_mark objects.
-- The public reader returns a fixed whitelist: status, driver FIRST name, car, plate, live dot, drop-off point, ETA.
-- It never returns rider phone/email/name, payment data or the pickup address.

create table if not exists public.ride_trip_shares (
  token       text primary key check (token ~ '^[0-9a-f]{64}$'),
  ride_id     uuid not null references public.ride_requests(id) on delete cascade,
  created_by  uuid not null,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);
create index if not exists ride_trip_shares_ride_idx on public.ride_trip_shares (ride_id) where revoked_at is null;
alter table public.ride_trip_shares enable row level security;
revoke all on public.ride_trip_shares from anon, authenticated, public;
-- no policies on purpose: nobody reads or writes the table directly, only the functions below

-- create (or reuse) a link for a ride I am on; max 5 live links per ride
create or replace function public.ride_trip_share_create(p_request uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; t text; n int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') then raise exception 'this ride is not active' using errcode='55000'; end if;
  select s.token into t from public.ride_trip_shares s
   where s.ride_id = p_request and s.created_by = v_uid and s.revoked_at is null order by s.created_at desc limit 1;
  if t is not null then return t; end if;
  select count(*) into n from public.ride_trip_shares s where s.ride_id = p_request and s.revoked_at is null;
  if n >= 5 then raise exception 'too many live links for this ride' using errcode='54000'; end if;
  t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.ride_trip_shares (token, ride_id, created_by) values (t, p_request, v_uid);
  return t;
end $$;

-- the link I created (so the screen can show "link on"); rider also sees any live link on their ride
create or replace function public.ride_trip_share_get(p_request uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; t text;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  select s.token into t from public.ride_trip_shares s
   where s.ride_id = p_request and s.revoked_at is null and (s.created_by = v_uid or v_uid = q.rider_id)
   order by (s.created_by = v_uid) desc, s.created_at desc limit 1;
  return t;
end $$;

-- turn links off: rider turns off every link on the ride, driver only their own
create or replace function public.ride_trip_share_revoke(p_request uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; n int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or v_uid not in (q.rider_id, q.booked_driver_id) then raise exception 'not your ride' using errcode='42501'; end if;
  with u as (update public.ride_trip_shares s set revoked_at = now()
              where s.ride_id = p_request and s.revoked_at is null and (v_uid = q.rider_id or s.created_by = v_uid)
              returning 1)
  select count(*)::int into n from u;
  return n;
end $$;

-- PUBLIC reader (anon allowed). Wrong, revoked, malformed or long-expired token => zero rows.
-- Ended rides (completed/cancelled) answer for 15 minutes with status only: no dot, no car, no plate, no destination.
create or replace function public.ride_trip_public(p_token text)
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
  if not found then return; end if;
  if q.status in ('completed','cancelled') then
    if coalesce(q.completed_at, q.cancelled_at, q.updated_at) > now() - interval '15 minutes' then
      return query select q.status, true, null::text, null::text, null::text, null::text, null::text,
        null::double precision, null::double precision, null::timestamptz, null::int, null::double precision, null::double precision, null::text;
    end if;
    return;
  end if;
  if q.status not in ('booked','in_progress') then return; end if;
  select split_part(trim(p.full_name), ' ', 1) into fn from public.profiles p where p.id = q.booked_driver_id;
  select * into v from public.ride_vehicles w where w.owner_id = q.booked_driver_id
   order by (w.verified_at is not null) desc, w.updated_at desc limit 1;
  select * into l from public.ride_driver_location where ride_id = q.id and updated_at > now() - interval '10 minutes';
  dlat := (q.dropoff->>'lat')::double precision; dlng := (q.dropoff->>'lng')::double precision;
  if l.ride_id is not null and dlat is not null and dlng is not null then
    km := 2*6371*asin(sqrt(power(sin(radians(l.lat-dlat)/2),2) + cos(radians(dlat))*cos(radians(l.lat))*power(sin(radians(l.lng-dlng)/2),2)));
  end if;
  return query select q.status, false, nullif(fn,''), v.make, v.model, v.colour, v.plate,
    l.lat, l.lng, l.updated_at,
    case when km is not null and q.status = 'in_progress' then greatest(1, ceil(km*1.4/25*60))::int else null end,
    dlat, dlng, left(q.dropoff->>'label', 160);
end $$;

-- housekeeping: drop links a week after the ride's last change (ride ended long ago)
create or replace function public.ride_trip_share_purge() returns integer
language sql security definer set search_path = '' as $$
  with d as (delete from public.ride_trip_shares s using public.ride_requests r
              where r.id = s.ride_id and (s.created_at < now() - interval '7 days') returning 1)
  select count(*)::int from d $$;
revoke all on function public.ride_trip_share_purge() from public, anon, authenticated;

revoke all on function public.ride_trip_share_create(uuid), public.ride_trip_share_get(uuid),
  public.ride_trip_share_revoke(uuid), public.ride_trip_public(text) from public, anon, authenticated;
grant execute on function public.ride_trip_share_create(uuid), public.ride_trip_share_get(uuid),
  public.ride_trip_share_revoke(uuid) to authenticated;
grant execute on function public.ride_trip_public(text) to anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname='pg_cron')
     and not exists (select 1 from cron.job where jobname='oneride-trip-share-purge-daily') then
    perform cron.schedule('oneride-trip-share-purge-daily', '17 8 * * *', 'select public.ride_trip_share_purge()');
  end if;
end $$;
