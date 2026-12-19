create role anon; create role authenticated;
create schema auth; create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
create table public.ride_requests(id uuid primary key default gen_random_uuid(), rider_id uuid, booked_driver_id uuid, status text);
create table public.notifications(id uuid default gen_random_uuid(), user_id uuid, type text, title text, body text, action_url text, metadata jsonb, created_at timestamptz default now());
grant usage on schema public, auth to anon, authenticated;
