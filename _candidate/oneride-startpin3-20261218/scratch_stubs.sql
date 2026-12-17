-- Scratch Postgres 16 stubs that mimic only what ride_start touches (NOT the real schema). Used by run_proof.sh.
do $r$ begin create role authenticated nologin; exception when duplicate_object then null; end $r$;
do $r$ begin create role anon nologin; exception when duplicate_object then null; end $r$;
do $r$ begin create role service_role nologin; exception when duplicate_object then null; end $r$;
create schema if not exists auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table public.profiles (id uuid primary key default gen_random_uuid());
create table public.ride_requests (
  id uuid primary key default gen_random_uuid(), rider_id uuid not null, booked_driver_id uuid, status text not null default 'booked',
  payment_rail text, payment_status text, driver_arrived_at timestamptz, pickup jsonb, started_at timestamptz, driver_started_at timestamptz,
  start_distance_m integer, start_override boolean, updated_at timestamptz default now());
create table public.ride_events (id bigserial primary key, ride_id uuid, actor_id uuid, actor_role text, event text, metadata jsonb);
create function public.ride_post(uuid, uuid, uuid, text, text, text) returns void language sql as $$ select $$;
grant usage on schema public, auth to authenticated, anon, service_role;
grant select on public.ride_requests to authenticated;
