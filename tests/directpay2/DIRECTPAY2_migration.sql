-- DIRECTPAY2: direct (outside-the-app) ride payments. NOT APPLIED. Hard block (payment + RLS + schema): needs Max PASS and Lee approval.
-- One World never touches these funds and takes no fee. Safe to run twice (idempotent). Nothing here drops or rewrites existing data.
-- Fixes Max HOLD on DIRECTPAY1 0bbc5820:
--  (1) ONE server-owned decision under the ride row lock decides provider-vs-direct; a ride can never be paid on two rails.
--  (2) Ride gets its OWN explicitly-shared handle table; payment_methods is never read.
--  (3) Rollback = disable recording first (history + participant read stay). Nothing is dropped.

-- ---------------------------------------------------------------- settings (kill switch)
create table if not exists public.ride_direct_settings (
  singleton boolean primary key default true check (singleton),
  recording_enabled boolean not null default true
);
insert into public.ride_direct_settings(singleton, recording_enabled) values (true, true) on conflict (singleton) do nothing;
alter table public.ride_direct_settings enable row level security;
revoke all on public.ride_direct_settings from public, anon, authenticated;

create or replace function public.ride_direct_enabled()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select recording_enabled from public.ride_direct_settings where singleton), false)
$$;

-- ---------------------------------------------------------------- receipts
create table if not exists public.ride_direct_payments (
  id          uuid primary key default gen_random_uuid(),
  ride_id     uuid not null unique references public.ride_requests(id) on delete restrict,
  driver_id   uuid not null,
  rider_id    uuid not null,
  method      text not null check (method in ('cash','paypal','wise','zelle','nequi','bancolombia','other')),
  amount      numeric(14,2) not null check (amount > 0),
  currency    text not null check (currency in ('COP','USD')),
  platform_fee numeric(14,2) not null default 0 check (platform_fee = 0),
  recorded_at timestamptz not null default now()
);
alter table public.ride_direct_payments enable row level security;
revoke all on public.ride_direct_payments from public, anon, authenticated;
grant select on public.ride_direct_payments to authenticated;
drop policy if exists rdp_read_participants on public.ride_direct_payments;
create policy rdp_read_participants on public.ride_direct_payments for select to authenticated
  using (auth.uid() = driver_id or auth.uid() = rider_id);
-- receipts are history: no update/delete path for anyone.
create or replace function public.ride_direct_payments_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'direct payment receipts are permanent' using errcode = '55000'; end $$;
drop trigger if exists ride_direct_payments_immutable_t on public.ride_direct_payments;
create trigger ride_direct_payments_immutable_t before update or delete on public.ride_direct_payments
  for each row execute function public.ride_direct_payments_immutable();

-- ---------------------------------------------------------------- Ride-only handle store (explicit share)
-- A row here IS the driver's choice to share that handle on Ride; deleting it revokes the share. Never copied from payment_methods.
create table if not exists public.ride_direct_handles (
  user_id     uuid not null default auth.uid(),
  method_type text not null check (method_type in ('paypal','wise','zelle','nequi','bancolombia')),
  handle      text not null check (length(handle) <= 200),
  created_at  timestamptz not null default now(),
  primary key (user_id, method_type),
  constraint ride_direct_handles_shape check (
       (method_type = 'paypal' and handle ~* '^https://(www\.)?(paypal\.me|paypal\.com)/[^[:space:]]+$')
    or (method_type = 'wise'   and handle ~* '^https://(www\.)?wise\.com/[^[:space:]]+$')
    or (method_type = 'zelle'  and (handle ~* '^[a-z0-9._%+-]{1,64}@[a-z0-9.-]+\.[a-z]{2,24}$' or handle ~ '^\+1[2-9][0-9]{9}$'))
    or (method_type = 'nequi'  and handle ~ '^3[0-9]{9}$')
    or (method_type = 'bancolombia' and handle ~ '^[0-9]{9,16}$'))
);
alter table public.ride_direct_handles enable row level security;
revoke all on public.ride_direct_handles from public, anon, authenticated;
grant select, insert, update, delete on public.ride_direct_handles to authenticated;
drop policy if exists rdh_own on public.ride_direct_handles;
create policy rdh_own on public.ride_direct_handles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- THE decision (one function, one lock)
-- Locks the ride row, then says whether the wanted rail is allowed. Called by direct confirmation AND by provider initiation.
create or replace function public.ride_rail_decision(p_ride uuid, p_want text)
returns text language plpgsql security definer set search_path = '' as $$
declare q public.ride_requests;
begin
  select * into q from public.ride_requests where id = p_ride for update;   -- the shared lock
  if not found then return 'no such ride'; end if;
  if p_want = 'direct' then
    if q.payment_rail is distinct from 'direct' then return 'this ride is not paid directly'; end if;
    if q.payment_status is distinct from 'none' then return 'this ride already has a payment'; end if;
    if q.status not in ('in_progress','completed') then return 'ride has not started'; end if;
    if coalesce(q.agreed_amount, 0) <= 0 then return 'no agreed amount'; end if;
    if exists (select 1 from public.wompi_payments w
                where w.purpose = 'oneride' and w.purpose_ref = p_ride::text
                  and (w.status = 'APPROVED' or (w.status in ('CREATED','PENDING') and w.created_at > now() - interval '2 hours')))
      then return 'a card or app payment is in progress for this ride'; end if;
    return 'ok';
  elsif p_want = 'provider' then
    if exists (select 1 from public.ride_direct_payments d where d.ride_id = p_ride) then return 'this ride was already paid directly'; end if;
    return 'ok';
  end if;
  return 'unknown rail';
end $$;
revoke all on function public.ride_rail_decision(uuid, text) from public, anon, authenticated;

-- Provider initiation (covers the direct-COP in-app Nequi/PSE/card option and any other Wompi attempt for a ride).
create or replace function public.wompi_oneride_rail_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d text;
begin
  if new.purpose = 'oneride' and new.purpose_ref ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    d := public.ride_rail_decision(new.purpose_ref::uuid, 'provider');
    if d <> 'ok' then raise exception '%', d using errcode = '55000'; end if;
  end if;
  return new;
end $$;
drop trigger if exists wompi_oneride_rail_guard_t on public.wompi_payments;
create trigger wompi_oneride_rail_guard_t before insert on public.wompi_payments
  for each row execute function public.wompi_oneride_rail_guard();

-- Once a direct receipt exists the ride row can only be paid+direct: no checkout, no rail change, no refund flip.
create or replace function public.ride_requests_direct_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.ride_direct_payments d where d.ride_id = new.id) then
    if new.payment_rail is distinct from 'direct' or new.payment_status is distinct from 'paid' then
      raise exception 'this ride was paid directly and cannot change payment rail or status' using errcode = '55000';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists ride_requests_direct_guard_t on public.ride_requests;
create trigger ride_requests_direct_guard_t before update of payment_rail, payment_status on public.ride_requests
  for each row execute function public.ride_requests_direct_guard();

-- Late provider outcome after a direct receipt: never settle on the provider rail; alert + refund request instead.
do $$ begin
  if to_regprocedure('public.oneride_wompi_paid_core(uuid,bigint,text)') is null then
    alter function public.oneride_wompi_paid(uuid, bigint, text) rename to oneride_wompi_paid_core;
  end if;
end $$;
create or replace function public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; v_alert uuid; v_ctx jsonb;
begin
  select * into r from public.ride_requests where id = p_ride for update;      -- same lock the decision uses
  if r.id is not null and exists (select 1 from public.ride_direct_payments d where d.ride_id = p_ride) then
    v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', p_ref);
    v_alert := public.oneride_money_alert('wompi_after_direct', 'Approved app payment on a ride already paid directly — refund the rider', v_ctx);
    begin
      insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
      values (p_ride, 'duplicate_payment', r.rider_id, r.booked_driver_id, 'duplicate_payment', true, round(p_amount_minor / 100.0, 2), r.currency, 'approved', v_alert, p_ref);
    exception when unique_violation then null;
    end;
    return;
  end if;
  perform public.oneride_wompi_paid_core(p_ride, p_amount_minor, p_ref);
end $$;
revoke all on function public.oneride_wompi_paid(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.oneride_wompi_paid(uuid, bigint, text) to service_role;

-- ---------------------------------------------------------------- RPCs
create or replace function public.ride_direct_methods(p_ride uuid)
returns table(method_type text, handle text)
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid(); q public.ride_requests;
begin
  if v is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into q from public.ride_requests where id = p_ride;
  if not found or (v is distinct from q.rider_id and v is distinct from q.booked_driver_id) then
    raise exception 'not your ride' using errcode = '42501'; end if;
  if not public.ride_direct_enabled() or q.booked_driver_id is null or q.status = 'cancelled'
     or q.payment_rail is distinct from 'direct' or q.payment_status is distinct from 'none' then return; end if;
  return query select h.method_type, h.handle from public.ride_direct_handles h where h.user_id = q.booked_driver_id order by h.method_type;
end $$;

create or replace function public.ride_direct_payment_get(p_ride uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid(); r public.ride_direct_payments;
begin
  if v is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into r from public.ride_direct_payments where ride_id = p_ride and (driver_id = v or rider_id = v);
  if not found then return null; end if;
  return jsonb_build_object('method', r.method, 'amount', r.amount, 'currency', r.currency, 'recorded_at', r.recorded_at);
end $$;

-- Driver only. Amount is the ride's agreed amount, never a client value. First record wins; a repeat returns the same receipt.
create or replace function public.ride_direct_payment_record(p_ride uuid, p_method text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := auth.uid(); q public.ride_requests; r public.ride_direct_payments; d text;
begin
  if v is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_method is null or p_method not in ('cash','paypal','wise','zelle','nequi','bancolombia','other') then
    raise exception 'unknown method' using errcode = '22023'; end if;
  select * into q from public.ride_requests where id = p_ride for update;
  if not found or v is distinct from q.booked_driver_id then raise exception 'only the driver records this' using errcode = '42501'; end if;
  select * into r from public.ride_direct_payments where ride_id = q.id;
  if found then
    return jsonb_build_object('method', r.method, 'amount', r.amount, 'currency', r.currency, 'recorded_at', r.recorded_at);
  end if;
  if not public.ride_direct_enabled() then raise exception 'direct payment recording is turned off' using errcode = '55000'; end if;
  d := public.ride_rail_decision(q.id, 'direct');
  if d <> 'ok' then raise exception '%', d using errcode = '55000'; end if;
  insert into public.ride_direct_payments(ride_id, driver_id, rider_id, method, amount, currency)
  values (q.id, q.booked_driver_id, q.rider_id, p_method, q.agreed_amount, q.currency)
  returning * into r;
  -- Project the one canonical status into the columns Detail, Receipt and History already read.
  -- driver_amount / payout_status stay NULL and the rail stays 'direct', so the payout triggers (wompi+paid+pending only) never fire.
  update public.ride_requests set payment_status = 'paid', paid_at = r.recorded_at, paid_amount = r.amount, platform_fee = 0, updated_at = now()
   where id = q.id;
  return jsonb_build_object('method', r.method, 'amount', r.amount, 'currency', r.currency, 'recorded_at', r.recorded_at);
end $$;

revoke all on function public.ride_direct_enabled(), public.ride_direct_methods(uuid), public.ride_direct_payment_get(uuid), public.ride_direct_payment_record(uuid,text) from public, anon;
grant execute on function public.ride_direct_enabled(), public.ride_direct_methods(uuid), public.ride_direct_payment_get(uuid), public.ride_direct_payment_record(uuid,text) to authenticated;

-- ---------------------------------------------------------------- other surfaces that key on paid_at / payment_status='paid'
-- Direct receipts are not One World money: keep them out of Money activity (driver_amount is NULL) and out of tipping (tips are charged in-app).
do $$
declare s text; fn text;
begin
  foreach fn in array array['my_money_activity','my_money_activity_v2'] loop
    for s in select pg_get_functiondef(p.oid) from pg_proc p where p.proname = fn and p.pronamespace = 'public'::regnamespace loop
      if position('payment_rail is distinct from ''direct''' in s) = 0 then
        s := replace(s, 'r.rider_id = me.uid and r.paid_at is not null', 'r.rider_id = me.uid and r.paid_at is not null and r.payment_rail is distinct from ''direct''');
        s := replace(s, 'r.booked_driver_id = me.uid and r.paid_at is not null', 'r.booked_driver_id = me.uid and r.paid_at is not null and r.payment_rail is distinct from ''direct''');
        execute s;
      end if;
    end loop;
  end loop;
  for s in select pg_get_functiondef(p.oid) from pg_proc p where p.proname = 'ride_tip_options' and p.pronamespace = 'public'::regnamespace loop
    if position('payment_rail is not distinct from ''direct''' in s) = 0 then
      s := replace(s, 'or r.booked_driver_id is null or r.payment_status is distinct from ''paid'' then',
                      'or r.booked_driver_id is null or r.payment_status is distinct from ''paid'' or r.payment_rail is not distinct from ''direct'' then');
      execute s;
    end if;
  end loop;
end $$;

-- ================================================================ ROLLBACK (order matters; nothing is dropped)
--   1) STOP NEW RECORDINGS (history, receipts, participant read and the guards all stay):
--        update public.ride_direct_settings set recording_enabled = false;
--      Effects: ride_direct_payment_record refuses new receipts (a repeat call still returns an existing one);
--      ride_direct_methods returns nothing; ride_direct_payment_get still lets both participants read their receipt.
--   2) REAPPLY / RE-ENABLE: re-run this file (idempotent) then  update public.ride_direct_settings set recording_enabled = true;
--   3) Do NOT drop ride_direct_payments, the guards or the oneride_wompi_paid wrapper while any receipt exists: they protect paid rides.
--      Reverting the app code (chunks) is independent of the database and is safe at any time after step 1.
