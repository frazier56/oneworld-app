create extension if not exists pgcrypto;
create role authenticated nologin; create role anon nologin; create role service_role nologin;
create schema auth; create schema local_payout_private; create schema payout_private;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create table public.platform_admins(user_id uuid primary key);
create function public.is_platform_admin() returns boolean language sql stable as $$ select exists(select 1 from public.platform_admins where user_id = auth.uid()) $$;
create table public.ride_requests(id uuid primary key, booked_driver_id uuid, payment_rail text, payment_status text, driver_amount numeric, currency text default 'COP',
  payout_status text, status text, payout_at timestamptz, payout_failure_message text, updated_at timestamptz);
create table public.ride_refund_requests(id uuid primary key default gen_random_uuid(), ride_id uuid, kind text, status text);
create table public.local_payouts(id uuid primary key default gen_random_uuid(), source text, source_ref uuid, status text, reference text, manual_method text, manual_reference text, next_attempt_at timestamptz, updated_at timestamptz);
create table local_payout_private.snapshots(payout_id uuid, account_number text, phone text, holder_id_number text);
create function local_payout_private.resolve_alerts(a text, b uuid, c text[], d text) returns void language sql as $$ select $$;
create table public.ops_alerts(id uuid default gen_random_uuid(), source text, code text, context jsonb, resolved_at timestamptz, acknowledged_at timestamptz);
create function public.ride_money_text(n numeric, c text) returns text language sql as $$ select n::text||' '||c $$;
create table public.ride_notes(ride uuid, driver uuid, kind text, line text);
create function public.ride_system_note(r uuid, d uuid, k text, l text, t text, u uuid[]) returns void language sql as $$ insert into public.ride_notes values (r,d,k,l) $$;
create table public.admin_audit_log(id bigserial primary key, actor_id uuid, action text, resource text, metadata jsonb);
create table public.payment_methods(user_id uuid, method_type text, handle text, created_at timestamptz default now());
create table payout_private.local_payout_accounts(user_id uuid, holder_id_type text);
