-- DIRECTPAY3 (supersedes the never-applied DIRECTPAY2 file; apply THIS file only): direct (outside-the-app) ride payments. NOT APPLIED. Hard block (payment + RLS + schema): needs Max PASS and Lee approval.
-- One World never touches these funds and takes no fee. Safe to run twice (idempotent). Nothing here drops or rewrites existing data.
-- DIRECTPAY3 fixes Max HOLD on DIRECTPAY2 0ff0b993 (see DIRECTPAY3_README.md); DIRECTPAY2 fixed Max HOLD on DIRECTPAY1 0bbc5820:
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
-- DIRECTPAY3: while recording is switched off, NEW sharing writes (insert / change a handle) are refused by the database;
-- reading your own rows and REMOVING a share (revoke) always work, so a driver can still take a handle back.
drop policy if exists rdh_own on public.ride_direct_handles;
drop policy if exists rdh_select_own on public.ride_direct_handles;
drop policy if exists rdh_insert_own on public.ride_direct_handles;
drop policy if exists rdh_update_own on public.ride_direct_handles;
drop policy if exists rdh_delete_own on public.ride_direct_handles;
create policy rdh_select_own on public.ride_direct_handles for select to authenticated using (user_id = auth.uid());
create policy rdh_insert_own on public.ride_direct_handles for insert to authenticated
  with check (user_id = auth.uid() and public.ride_direct_enabled());
create policy rdh_update_own on public.ride_direct_handles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.ride_direct_enabled());
create policy rdh_delete_own on public.ride_direct_handles for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------- one spelling of a ride reference
-- uuid text can be written with capitals, braces or no dashes and still cast to the same uuid. Every comparison goes through this.
create or replace function public.ride_ref_uuid(p text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin return btrim(p)::uuid; exception when others then return null; end $$;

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
    -- DIRECTPAY3: any spelling of the ride id, and NO age cut-off: a provider attempt that is still CREATED / PENDING (even hours old, e.g. an
    -- abandoned card checkout nobody has resolved yet) may still be paid at the provider, so it blocks until wompi-pay / the webhook finalises it.
    if exists (select 1 from public.wompi_payments w
                where w.purpose = 'oneride' and w.status in ('CREATED','PENDING','APPROVED')
                  and (w.purpose_ref = p_ride::text or public.ride_ref_uuid(w.purpose_ref) = p_ride))
      then return 'a card or app payment is still open for this ride'; end if;
    return 'ok';
  elsif p_want = 'provider' then
    if exists (select 1 from public.ride_direct_payments d where d.ride_id = p_ride) then return 'this ride was already paid directly'; end if;
    return 'ok';
  end if;
  return 'unknown rail';
end $$;
revoke all on function public.ride_rail_decision(uuid, text) from public, anon, authenticated;

-- Provider initiation (covers the direct-COP in-app Nequi/PSE/card option and any other Wompi attempt for a ride).
-- Fires BEFORE the row exists, i.e. before wompi-pay calls the provider (it inserts the CREATED row first, then POSTs /transactions).
-- DIRECTPAY3: the reference is rewritten to ONE canonical lowercase spelling, so the unique 'one live payment' index, the lock and the
-- direct decision all see the same text; any spelling that casts to a uuid is accepted and normalised.
create or replace function public.wompi_oneride_rail_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare u uuid; d text;
begin
  if new.purpose = 'oneride' and new.purpose_ref is not null then
    u := public.ride_ref_uuid(new.purpose_ref);
    if u is not null then
      new.purpose_ref := u::text;
      if tg_op = 'INSERT' or old.purpose is distinct from new.purpose or old.purpose_ref is distinct from new.purpose_ref then
        d := public.ride_rail_decision(u, 'provider');
        if d <> 'ok' then raise exception '%', d using errcode = '55000'; end if;
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists wompi_oneride_rail_guard_t on public.wompi_payments;
create trigger wompi_oneride_rail_guard_t before insert or update of purpose, purpose_ref on public.wompi_payments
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
-- DIRECTPAY3/4: ONE durable ledger row per provider TRANSACTION (ride_provider_late_payments, unique per ride + provider reference), written under the
-- same ride lock. The alert is created only when the ledger row is NEW. The refund request is created ONLY by oneride_late_payments_drain (below),
-- which runs under the same ride lock, in stable seq order, one request per ledger row, persisting refund_request_id.
-- The live refund table allows ONE open request per (ride, kind, requested_by) (index ride_refund_requests_one_open), so while the first is open the
-- next approval waits as a ledger row + its own open alert. DIRECTPAY4: the drain is also fired by the refund-resolution transaction itself
-- (trigger below) and by a service-role sweep, so the waiting approval never depends on a provider callback replay.
create table if not exists public.ride_provider_late_payments (
  id                uuid primary key default gen_random_uuid(),
  seq               bigint generated always as identity,
  ride_id           uuid not null references public.ride_requests(id) on delete restrict,
  provider_ref      text not null check (length(provider_ref) between 1 and 200),
  amount_minor      bigint not null,
  currency          text,
  ops_alert_id      uuid,
  refund_request_id uuid,
  review_reason     text,          -- set when no stable provider reference exists: held for manual review, never auto-matched
  drain_error       text,          -- last failure of an automatic link attempt (the sweep retries)
  created_at        timestamptz not null default now(),
  unique (ride_id, provider_ref)
);
alter table public.ride_provider_late_payments add column if not exists seq bigint generated always as identity;
alter table public.ride_provider_late_payments add column if not exists review_reason text;
alter table public.ride_provider_late_payments add column if not exists drain_error text;
alter table public.ride_provider_late_payments enable row level security;
revoke all on public.ride_provider_late_payments from public, anon, authenticated;
create index if not exists ride_provider_late_payments_pending_idx on public.ride_provider_late_payments (ride_id, seq) where refund_request_id is null and review_reason is null;

-- Drain: under the ride row lock, give each waiting ledger row (oldest first) its ONE refund request while the live one-open slot is free.
create or replace function public.oneride_late_payments_drain(p_ride uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; l public.ride_provider_late_payments; v_req uuid; n integer := 0; v_cn text;
begin
  select * into r from public.ride_requests where id = p_ride for update;      -- same lock as the direct decision, the provider outcome and admin_ride_refund_resolve
  if r.id is null then return 0; end if;
  for l in select * from public.ride_provider_late_payments
            where ride_id = p_ride and refund_request_id is null and review_reason is null order by seq loop
    begin
      insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
      values (p_ride, 'duplicate_payment', r.rider_id, r.booked_driver_id, 'duplicate_payment', true, round(l.amount_minor / 100.0, 2), r.currency, 'approved', l.ops_alert_id, l.provider_ref)
      returning id into v_req;
    exception when unique_violation then
      get stacked diagnostics v_cn = constraint_name;
      if v_cn = 'ride_refund_requests_one_open' then exit;                     -- DIRECTPAY5: ONLY the live one-open slot means busy; this and later rows keep waiting, order preserved
      else raise; end if;                                                      -- any other unique violation is a real fault: surface it (recorded as drain_error by the caller)
    end;
    update public.ride_provider_late_payments set refund_request_id = v_req, drain_error = null where id = l.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.oneride_late_payments_drain(uuid) from public, anon, authenticated;
grant execute on function public.oneride_late_payments_drain(uuid) to service_role;

-- Recoverable worker: any service-role caller (a scheduled job or a manual call) drains every ride that still has a waiting row. Idempotent.
create or replace function public.oneride_late_payments_sweep()
returns integer language plpgsql security definer set search_path = '' as $$
declare x record; n integer := 0;
begin
  for x in select distinct ride_id from public.ride_provider_late_payments where refund_request_id is null and review_reason is null loop
    begin n := n + public.oneride_late_payments_drain(x.ride_id);
    exception when others then
      update public.ride_provider_late_payments set drain_error = left(sqlstate || ' ' || sqlerrm, 300) where ride_id = x.ride_id and refund_request_id is null and review_reason is null;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.oneride_late_payments_sweep() from public, anon, authenticated;
grant execute on function public.oneride_late_payments_sweep() to service_role;

-- Same-transaction link: when support closes a duplicate_payment request (admin_ride_refund_resolve updates status inside the ride lock), the slot is
-- free, so the next waiting approval gets its request in that SAME transaction. A drain failure never blocks the resolve; the sweep recovers it.
create or replace function public.ride_refund_slot_freed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status in ('approved','review') and new.status not in ('approved','review') and new.kind = 'duplicate_payment' then
    begin perform public.oneride_late_payments_drain(new.ride_id);
    exception when others then
      update public.ride_provider_late_payments set drain_error = left(sqlstate || ' ' || sqlerrm, 300) where ride_id = new.ride_id and refund_request_id is null and review_reason is null;
    end;
  end if;
  return null;
end $$;
revoke all on function public.ride_refund_slot_freed() from public, anon, authenticated;
drop trigger if exists ride_refund_slot_freed_t on public.ride_refund_requests;
create trigger ride_refund_slot_freed_t after update of status on public.ride_refund_requests
  for each row execute function public.ride_refund_slot_freed();

do $$ begin
  if to_regprocedure('public.oneride_wompi_paid_core(uuid,bigint,text)') is null then
    alter function public.oneride_wompi_paid(uuid, bigint, text) rename to oneride_wompi_paid_core;
  end if;
end $$;
create or replace function public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; v_ref text; v_ctx jsonb; v_alert uuid; v_row public.ride_provider_late_payments; v_noref boolean;
begin
  select * into r from public.ride_requests where id = p_ride for update;      -- same lock the decision uses
  if r.id is not null and exists (select 1 from public.ride_direct_payments d where d.ride_id = p_ride) then
    v_noref := nullif(btrim(coalesce(p_ref, '')), '') is null;
    -- No stable provider reference: equal amounts never identify equal transactions, so this is NOT matched or deduplicated. It is held for review:
    -- its own ledger row (review_reason) + its own critical alert, and no automatic refund request.
    v_ref := case when v_noref then 'noref:' || gen_random_uuid()::text else btrim(p_ref) end;
    insert into public.ride_provider_late_payments(ride_id, provider_ref, amount_minor, currency, review_reason)
    values (p_ride, v_ref, p_amount_minor, r.currency, case when v_noref then 'missing_provider_reference' end)
    on conflict (ride_id, provider_ref) do nothing returning * into v_row;
    if v_row.id is not null then                                               -- NEW transaction: alert once
      v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', v_ref, 'needs_review', v_noref);
      v_alert := public.oneride_money_alert('wompi_after_direct',
        case when v_noref then 'Approved app payment WITHOUT a provider reference on a ride already paid directly — review by hand and refund the rider'
             else 'Approved app payment on a ride already paid directly — refund the rider' end, v_ctx);
      update public.ride_provider_late_payments set ops_alert_id = v_alert where id = v_row.id;
    end if;
    -- DIRECTPAY5: intake (ledger + alert + link) is committed with the outer transaction under the ride lock. Only the drain runs in a nested
    -- exception block: a failure there rolls back just the drain's own work, records the diagnostic on the unlinked rows, and intake still commits.
    begin perform public.oneride_late_payments_drain(p_ride);                  -- new row OR a replay: link whatever is waiting, once each
    exception when others then
      update public.ride_provider_late_payments set drain_error = left(sqlstate || ' ' || sqlerrm, 300) where ride_id = p_ride and refund_request_id is null and review_reason is null;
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

revoke all on function public.ride_ref_uuid(text) from public, anon, authenticated;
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
--   3) Do NOT drop ride_direct_payments, ride_provider_late_payments, oneride_late_payments_drain/sweep, ride_refund_slot_freed_t, the guards or the oneride_wompi_paid wrapper while any receipt exists: they protect paid rides.
--      While recording is off: a driver can still REMOVE a shared handle (delete policy) but cannot add or change one (insert/update policies need ride_direct_enabled()).
--      Reverting the app code (chunks) is independent of the database and is safe at any time after step 1.

-- ================================================================ DIRECTPAY5: durable retry for failed intake + bounded scheduled recovery
-- A failure of intake itself (ledger/alert insert) rolls the callback transaction back, so the DB cannot remember it. Two durable paths, no provider replay:
--  (1) the Edge function calls oneride_late_intake_enqueue(ride, amount, ref) in its OWN transaction when oneride_wompi_paid raised;
--  (2) oneride_late_recovery() also SCANS approved oneride provider rows on directly-paid rides that never reached the ledger and enqueues them itself,
--      so a lost first callback is recovered even if the Edge function died before it could enqueue.
create table if not exists public.ride_late_intake_retry (
  id              uuid primary key default gen_random_uuid(),
  ride_id         uuid not null references public.ride_requests(id) on delete restrict,
  provider_ref    text,
  amount_minor    bigint not null check (amount_minor > 0),
  attempts        integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error      text,
  exhausted_alert uuid,
  done_at         timestamptz,
  created_at      timestamptz not null default now(),
  unique (ride_id, provider_ref)
);
alter table public.ride_late_intake_retry enable row level security;
revoke all on public.ride_late_intake_retry from public, anon, authenticated;
create index if not exists ride_late_intake_retry_due_idx on public.ride_late_intake_retry (next_attempt_at) where done_at is null;

create or replace function public.oneride_late_intake_enqueue(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language sql security definer set search_path = '' as $$
  insert into public.ride_late_intake_retry(ride_id, provider_ref, amount_minor)
  values (p_ride, nullif(btrim(coalesce(p_ref,'')),''), p_amount_minor)
  on conflict (ride_id, provider_ref) do nothing $$;
revoke all on function public.oneride_late_intake_enqueue(uuid,bigint,text) from public, anon, authenticated;
grant execute on function public.oneride_late_intake_enqueue(uuid,bigint,text) to service_role;

-- Bounded: at most p_limit rows per call, at most p_max_attempts tries per row with exponential backoff, scan window 30 days, one critical alert when a row is exhausted.
create or replace function public.oneride_late_recovery(p_limit integer default 25, p_max_attempts integer default 6)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x record; v_done int := 0; v_fail int := 0; v_scanned int := 0; v_linked int; v_alert uuid;
begin
  p_limit := least(greatest(coalesce(p_limit,25),1),200); p_max_attempts := least(greatest(coalesce(p_max_attempts,6),1),12);
  insert into public.ride_late_intake_retry(ride_id, provider_ref, amount_minor)
  select (w.purpose_ref)::uuid, w.wompi_tx_id, w.amount_in_cents
    from public.wompi_payments w
   where w.purpose = 'oneride' and w.status = 'APPROVED' and w.wompi_tx_id is not null and w.purpose_ref ~* '^[0-9a-f-]{36}$'
     and w.created_at > now() - interval '30 days'
     and exists (select 1 from public.ride_direct_payments d where d.ride_id = w.purpose_ref::uuid)
     and not exists (select 1 from public.ride_provider_late_payments l where l.ride_id = w.purpose_ref::uuid and l.provider_ref = btrim(w.wompi_tx_id))
   limit p_limit
  on conflict (ride_id, provider_ref) do nothing;
  get diagnostics v_scanned = row_count;
  for x in select * from public.ride_late_intake_retry
            where done_at is null and attempts < p_max_attempts and next_attempt_at <= now()
            order by created_at limit p_limit for update skip locked loop
    begin
      perform public.oneride_wompi_paid(x.ride_id, x.amount_minor, x.provider_ref);
      update public.ride_late_intake_retry set done_at = now(), last_error = null where id = x.id;
      v_done := v_done + 1;
    exception when others then
      v_alert := x.exhausted_alert;
      if x.attempts + 1 >= p_max_attempts and v_alert is null then
        v_alert := public.oneride_money_alert('wompi_after_direct_intake_exhausted',
          'Approved app payment on a directly-paid ride could not be recorded after repeated tries — review by hand and refund the rider',
          jsonb_build_object('ride', x.ride_id, 'ref', x.provider_ref, 'amount_minor', x.amount_minor));
      end if;
      update public.ride_late_intake_retry set attempts = attempts + 1, last_error = left(sqlstate || ' ' || sqlerrm, 300),
             next_attempt_at = now() + (interval '1 minute' * power(2, least(attempts, 8))), exhausted_alert = v_alert where id = x.id;
      v_fail := v_fail + 1;
    end;
  end loop;
  v_linked := public.oneride_late_payments_sweep();
  return jsonb_build_object('scanned', v_scanned, 'intake_done', v_done, 'intake_failed', v_fail, 'linked', v_linked);
end $$;
revoke all on function public.oneride_late_recovery(integer,integer) from public, anon, authenticated;
grant execute on function public.oneride_late_recovery(integer,integer) to service_role;

-- ================================================================ DIRECTPAY6: fair, bounded, concurrent-safe late-payment recovery
-- Repairs MAX-20261219-DIRECTPAY5-8B0AFCBF-HOLD. Everything above is DIRECTPAY5 unchanged; this section only ADDS or REPLACES functions below.
-- Hard block (payment + schema): NOT applied. Needs Max PASS and Lee approval. Idempotent.
--  (1) Discovery excludes EVERY existing retry row (any state) BEFORE its LIMIT, so an exhausted or backing-off row can never occupy the scan budget.
--  (2) ONE normalised key for a provider transaction: btrim(provider ref), everywhere (scan, enqueue, ledger, retry). Order = approval time (finalized_at), then identity.
--  (3) Linking is bounded by its own budget p_limit (a distinct linking budget): the recovery intake no longer links as a side effect; every refund link
--      in a recovery call goes through ONE bounded, FIFO, skip-locked sweep. Callback and slot-freed paths are unchanged (one link per ride at most).
--  (4) Recovery never WAITS on a ride lock (skip locked), so concurrent callers make independent progress and cannot deadlock each other.
--  (5) Disable-first rollback that keeps a scheduled job and the Edge enqueue call valid (nothing is dropped): ride_late_recovery_settings.enabled.
create table if not exists public.ride_late_recovery_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true
);
insert into public.ride_late_recovery_settings(singleton, enabled) values (true, true) on conflict (singleton) do nothing;
alter table public.ride_late_recovery_settings enable row level security;
revoke all on public.ride_late_recovery_settings from public, anon, authenticated;

alter table public.ride_late_intake_retry add column if not exists seq bigint generated always as identity;
alter table public.ride_late_intake_retry add column if not exists approved_at timestamptz;
create index if not exists ride_late_intake_retry_fifo_idx on public.ride_late_intake_retry (approved_at, seq) where done_at is null;
-- one normalised spelling of a stored key (rows queued by DIRECTPAY5 with untrimmed refs); collapse a duplicate that normalisation would create
do $$ begin
  delete from public.ride_late_intake_retry a using public.ride_late_intake_retry b
   where a.ride_id = b.ride_id and btrim(a.provider_ref) = btrim(b.provider_ref) and a.id <> b.id
     and (b.done_at is not null, b.attempts, b.created_at, b.id) > (a.done_at is not null, a.attempts, a.created_at, a.id);
  update public.ride_late_intake_retry set provider_ref = nullif(btrim(provider_ref),'') where provider_ref is distinct from nullif(btrim(provider_ref),'');
end $$;

create or replace function public.oneride_late_intake_enqueue(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language sql security definer set search_path = '' as $$
  insert into public.ride_late_intake_retry(ride_id, provider_ref, amount_minor, approved_at)
  values (p_ride, nullif(btrim(coalesce(p_ref,'')),''), p_amount_minor, now())
  on conflict (ride_id, provider_ref) do nothing $$;
revoke all on function public.oneride_late_intake_enqueue(uuid,bigint,text) from public, anon, authenticated;
grant execute on function public.oneride_late_intake_enqueue(uuid,bigint,text) to service_role;

-- Support recovery of an EXHAUSTED row, explicitly (service role / support only): clears attempts and the stored alert pointer. The exhaustion alert is
-- re-raised through oneride_money_alert, which returns the still-open alert if support has not resolved it, so one open alert per ride+ref, never two.
create or replace function public.oneride_late_intake_requeue(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.ride_late_intake_retry set attempts = 0, next_attempt_at = now(), last_error = null, exhausted_alert = null where id = p_id and done_at is null;
  get diagnostics n = row_count; return n = 1;
end $$;
revoke all on function public.oneride_late_intake_requeue(uuid) from public, anon, authenticated;
grant execute on function public.oneride_late_intake_requeue(uuid) to service_role;

-- Bounded drain: like oneride_late_payments_drain but links at most p_limit waiting rows (null = no bound, the DIRECTPAY5 behaviour). Same ride lock.
create or replace function public.oneride_late_payments_drain_bounded(p_ride uuid, p_limit integer default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; l public.ride_provider_late_payments; v_req uuid; n integer := 0; v_cn text;
begin
  select * into r from public.ride_requests where id = p_ride for update;
  if r.id is null then return 0; end if;
  for l in select * from public.ride_provider_late_payments
            where ride_id = p_ride and refund_request_id is null and review_reason is null order by seq loop
    exit when p_limit is not null and n >= p_limit;
    begin
      insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
      values (p_ride, 'duplicate_payment', r.rider_id, r.booked_driver_id, 'duplicate_payment', true, round(l.amount_minor / 100.0, 2), r.currency, 'approved', l.ops_alert_id, l.provider_ref)
      returning id into v_req;
    exception when unique_violation then
      get stacked diagnostics v_cn = constraint_name;
      if v_cn = 'ride_refund_requests_one_open' then exit; else raise; end if;
    end;
    update public.ride_provider_late_payments set refund_request_id = v_req, drain_error = null where id = l.id and refund_request_id is null;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.oneride_late_payments_drain_bounded(uuid,integer) from public, anon, authenticated;
grant execute on function public.oneride_late_payments_drain_bounded(uuid,integer) to service_role;
-- the DIRECTPAY5 entry point keeps its name and meaning (unbounded), so every existing caller and a DIRECTPAY5 re-apply stay valid
create or replace function public.oneride_late_payments_drain(p_ride uuid)
returns integer language sql security definer set search_path = '' as $$ select public.oneride_late_payments_drain_bounded(p_ride, null) $$;
revoke all on function public.oneride_late_payments_drain(uuid) from public, anon, authenticated;
grant execute on function public.oneride_late_payments_drain(uuid) to service_role;

-- Bounded sweep: at most p_limit refund links in this call (null = unbounded), oldest waiting approval first (global FIFO by seq), ONE ride at a time.
-- Rides whose live one-open slot is busy are skipped without spending budget; a ride locked by another caller is skipped (never waited on), so concurrent
-- callers take different rides. Examination is capped (500 rides) so one call stays bounded even if many rides keep failing.
create or replace function public.oneride_late_payments_sweep_bounded(p_limit integer default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare x record; n integer := 0; k integer; v_seen integer := 0; v_locked uuid;
begin
  for x in select l.ride_id, min(l.seq) as first_seq from public.ride_provider_late_payments l
            where l.refund_request_id is null and l.review_reason is null
              and not exists (select 1 from public.ride_refund_requests o where o.ride_id = l.ride_id and o.kind = 'duplicate_payment'
                                 and coalesce(o.requested_by,'00000000-0000-0000-0000-000000000000'::uuid) = '00000000-0000-0000-0000-000000000000'::uuid
                                 and o.status in ('approved','review'))
            group by l.ride_id order by min(l.seq) loop
    exit when (p_limit is not null and n >= p_limit) or v_seen >= 500;
    v_seen := v_seen + 1;
    select id into v_locked from public.ride_requests where id = x.ride_id for update skip locked;   -- outside the nested block: the lock is kept
    if v_locked is null then continue; end if;
    begin
      k := public.oneride_late_payments_drain_bounded(x.ride_id, case when p_limit is null then null else p_limit - n end);
      n := n + k;
    exception when others then
      update public.ride_provider_late_payments set drain_error = left(sqlstate || ' ' || sqlerrm, 300) where ride_id = x.ride_id and refund_request_id is null and review_reason is null;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.oneride_late_payments_sweep_bounded(integer) from public, anon, authenticated;
grant execute on function public.oneride_late_payments_sweep_bounded(integer) to service_role;
create or replace function public.oneride_late_payments_sweep()
returns integer language sql security definer set search_path = '' as $$ select public.oneride_late_payments_sweep_bounded(null) $$;
revoke all on function public.oneride_late_payments_sweep() from public, anon, authenticated;
grant execute on function public.oneride_late_payments_sweep() to service_role;

-- Intake for a ride that already has a direct receipt: ledger + alert + (optionally) link. Returns false when the ride has no direct receipt (caller then uses the core).
-- p_drain = true is the callback behaviour (DIRECTPAY5, unchanged); the recovery worker passes false and links through the bounded sweep instead.
create or replace function public.oneride_late_intake(p_ride uuid, p_amount_minor bigint, p_ref text, p_drain boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; v_ref text; v_ctx jsonb; v_alert uuid; v_row public.ride_provider_late_payments; v_noref boolean;
begin
  select * into r from public.ride_requests where id = p_ride for update;
  if r.id is null or not exists (select 1 from public.ride_direct_payments d where d.ride_id = p_ride) then return false; end if;
  v_noref := nullif(btrim(coalesce(p_ref, '')), '') is null;
  v_ref := case when v_noref then 'noref:' || gen_random_uuid()::text else btrim(p_ref) end;
  insert into public.ride_provider_late_payments(ride_id, provider_ref, amount_minor, currency, review_reason)
  values (p_ride, v_ref, p_amount_minor, r.currency, case when v_noref then 'missing_provider_reference' end)
  on conflict (ride_id, provider_ref) do nothing returning * into v_row;
  if v_row.id is not null then
    v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', v_ref, 'needs_review', v_noref);
    v_alert := public.oneride_money_alert('wompi_after_direct',
      case when v_noref then 'Approved app payment WITHOUT a provider reference on a ride already paid directly — review by hand and refund the rider'
           else 'Approved app payment on a ride already paid directly — refund the rider' end, v_ctx);
    update public.ride_provider_late_payments set ops_alert_id = v_alert where id = v_row.id;
  end if;
  if p_drain then
    begin perform public.oneride_late_payments_drain(p_ride);
    exception when others then
      update public.ride_provider_late_payments set drain_error = left(sqlstate || ' ' || sqlerrm, 300) where ride_id = p_ride and refund_request_id is null and review_reason is null;
    end;
  end if;
  return true;
end $$;
revoke all on function public.oneride_late_intake(uuid,bigint,text,boolean) from public, anon, authenticated;
grant execute on function public.oneride_late_intake(uuid,bigint,text,boolean) to service_role;

create or replace function public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.oneride_late_intake(p_ride, p_amount_minor, p_ref, true) then return; end if;   -- ride already paid directly: DIRECTPAY5 behaviour, unchanged
  perform public.oneride_wompi_paid_core(p_ride, p_amount_minor, p_ref);
end $$;
revoke all on function public.oneride_wompi_paid(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.oneride_wompi_paid(uuid, bigint, text) to service_role;

-- Recovery worker. p_limit is a PER-STAGE budget: at most p_limit newly discovered approvals, at most p_limit intake attempts, at most p_limit refund links.
create or replace function public.oneride_late_recovery(p_limit integer default 25, p_max_attempts integer default 6)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x record; v_done int := 0; v_fail int := 0; v_skipped int := 0; v_scanned int := 0; v_linked int; v_alert uuid; v_lock uuid;
begin
  if not coalesce((select enabled from public.ride_late_recovery_settings where singleton), false) then
    return jsonb_build_object('paused', true, 'scanned', 0, 'intake_done', 0, 'intake_failed', 0, 'intake_skipped', 0, 'linked', 0);
  end if;
  p_limit := least(greatest(coalesce(p_limit,25),1),200); p_max_attempts := least(greatest(coalesce(p_max_attempts,6),1),12);
  -- Discovery: normalised key; every existing retry row (due, backing off, exhausted or done) is excluded BEFORE the limit; oldest approval first, then id.
  insert into public.ride_late_intake_retry(ride_id, provider_ref, amount_minor, approved_at)
  select c.ride, c.ref, c.cents, c.approved
    from (select public.ride_ref_uuid(w.purpose_ref) as ride, btrim(w.wompi_tx_id) as ref, w.amount_in_cents as cents,
                 coalesce(w.finalized_at, w.updated_at, w.created_at) as approved, w.id as wid
            from public.wompi_payments w
           where w.purpose = 'oneride' and w.status = 'APPROVED' and nullif(btrim(coalesce(w.wompi_tx_id,'')),'') is not null
             and public.ride_ref_uuid(w.purpose_ref) is not null and w.created_at > now() - interval '30 days') c
   where exists (select 1 from public.ride_direct_payments d where d.ride_id = c.ride)
     and not exists (select 1 from public.ride_provider_late_payments l where l.ride_id = c.ride and l.provider_ref = c.ref)
     and not exists (select 1 from public.ride_late_intake_retry t where t.ride_id = c.ride and t.provider_ref = c.ref)
   order by c.approved, c.wid
   limit p_limit
  on conflict (ride_id, provider_ref) do nothing;
  get diagnostics v_scanned = row_count;
  for x in select * from public.ride_late_intake_retry
            where done_at is null and attempts < p_max_attempts and next_attempt_at <= now()
            order by approved_at nulls last, seq limit p_limit for update skip locked loop
    select id into v_lock from public.ride_requests where id = x.ride_id for update skip locked;   -- never wait on a ride another caller holds
    if v_lock is null and exists (select 1 from public.ride_requests where id = x.ride_id) then v_skipped := v_skipped + 1; continue; end if;
    begin
      if not public.oneride_late_intake(x.ride_id, x.amount_minor, x.provider_ref, false) then
        perform public.oneride_wompi_paid_core(x.ride_id, x.amount_minor, x.provider_ref);
      end if;
      update public.ride_late_intake_retry set done_at = now(), last_error = null where id = x.id;
      v_done := v_done + 1;
    exception when others then
      v_alert := x.exhausted_alert;
      if x.attempts + 1 >= p_max_attempts and v_alert is null then
        v_alert := public.oneride_money_alert('wompi_after_direct_intake_exhausted',
          'Approved app payment on a directly-paid ride could not be recorded after repeated tries — review by hand and refund the rider',
          jsonb_build_object('ride', x.ride_id, 'ref', x.provider_ref, 'amount_minor', x.amount_minor));
      end if;
      update public.ride_late_intake_retry set attempts = attempts + 1, last_error = left(sqlstate || ' ' || sqlerrm, 300),
             next_attempt_at = now() + (interval '1 minute' * power(2, least(attempts, 8))), exhausted_alert = v_alert where id = x.id;
      v_fail := v_fail + 1;
    end;
  end loop;
  v_linked := public.oneride_late_payments_sweep_bounded(p_limit);
  return jsonb_build_object('scanned', v_scanned, 'intake_done', v_done, 'intake_failed', v_fail, 'intake_skipped', v_skipped, 'linked', v_linked);
end $$;
revoke all on function public.oneride_late_recovery(integer,integer) from public, anon, authenticated;
grant execute on function public.oneride_late_recovery(integer,integer) to service_role;
