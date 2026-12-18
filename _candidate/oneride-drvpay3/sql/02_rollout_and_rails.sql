-- DRVPAY3 step 2 (candidate, 18 Dec 2026, NOT APPLIED). HARD-BLOCK: payment code. Max PASS first, then Lee's approval.
-- Replaces DRVPAY2's 20261218_oneride_drvpay2.sql (Max HOLD 05fc3916 blocks 1 and 2).
-- BINDING (counsel memo claude/COUNSEL_ONERIDE_WOMPI_2026-12-18.md): the public stays driver-direct for pesos. The Wompi ride rail is reachable ONLY for
-- allow-listed test riders and only while the kill switch is on. There is deliberately no "on for everyone" setting for pesos in this file.
-- Block 1 (pilot off at install, enforced at the real payment-start boundaries):
--   * installs OFF (test_rail_on = false) and EMPTY (allow_rider_ids = {}); activation is a separate explicit step: 05_ACTIVATE_pilot_lee_only.sql.
--   * public.ride_rail_allowed(ride, rail) is the single, fresh, server-owned verdict. wompi-pay (purpose oneride, action create) and ride-money
--     (checkout, pay_saved) call it at the moment a NEW payment is started. confirm / payout / refund / sweep / webhook never call it, so a payment
--     already initiated still reconciles after the switch is turned off.
--   * turning the switch off, or removing a rider from the list, also puts that rider's unpaid booked rides back to 'direct' (trigger below),
--     except rides with an open or approved Wompi payment.
-- Block 2 (destination capability, authoritative): public.ride_rail_capability(driver, rail)
--   wompi: the driver has a saved payout account of a KNOWN kind (bank or nequi) with a usable destination.
--   card : the driver has a Stripe Connect account with payouts_enabled, country US and default_currency usd. Missing, not ready, non-US or
--          non-USD, or country/currency unknown -> refused with a code that names the real reason. Unknown is never treated as ok.
-- USD card payments for the public: usd_card_public (default TRUE = exactly today's behaviour: a US rider can pay a US driver by card). Setting it false
--   makes USD card payments pilot-only too. The capability rule above applies to EVERYONE (it only refuses a payment that could not be paid out).

create table if not exists public.ride_money_rollout (
  id boolean primary key default true check (id),
  test_rail_on boolean not null default false,
  allow_rider_ids uuid[] not null default '{}'::uuid[],
  usd_card_public boolean not null default true,
  note text,
  updated_at timestamptz not null default now()
);
alter table public.ride_money_rollout enable row level security;
revoke all on table public.ride_money_rollout from public, anon, authenticated;
comment on table public.ride_money_rollout is 'DRVPAY3: pesos ride rail pilot. test_rail_on = kill switch (default off). allow_rider_ids = test riders (default empty). usd_card_public = today''s US dollar card behaviour (default true). Service role / SQL editor only.';

insert into public.ride_money_rollout (id, test_rail_on, allow_rider_ids, usd_card_public, note)
values (true, false, '{}'::uuid[], true,
        'DRVPAY3 install: pilot OFF and allow list EMPTY. The public stays driver-direct for pesos. Activate only with 05_ACTIVATE_pilot_lee_only.sql after Max PASS and Lee''s go.')
on conflict (id) do nothing;

create or replace function public.ride_pilot_eligible(p_rider uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.test_rail_on and p_rider is not null and p_rider = any (m.allow_rider_ids)
                     from public.ride_money_rollout m where m.id), false)
$$;

create or replace function public.ride_rail_capability(p_driver uuid, p_rail text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare a record;
begin
  if p_driver is null then return 'driver_missing'; end if;
  if p_rail = 'wompi' then
    select kind, coalesce(account_number, phone) as dest into a from payout_private.local_payout_accounts where user_id = p_driver;
    if not found then return 'driver_needs_local_payout_account'; end if;
    if a.kind is null or a.kind not in ('bank', 'nequi') or coalesce(a.dest, '') = '' then return 'driver_payout_capability_unknown'; end if;
    return 'ok';
  elsif p_rail = 'card' then
    if exists (select 1 from public.stripe_connect_accounts s
                where s.user_id = p_driver and s.stripe_account_id is not null and s.payouts_enabled is true
                  and upper(s.country) = 'US' and lower(s.default_currency) = 'usd') then
      return 'ok';
    end if;
    if exists (select 1 from public.stripe_connect_accounts s
                where s.user_id = p_driver and s.stripe_account_id is not null and s.payouts_enabled is true
                  and (s.country is null or s.default_currency is null)) then
      return 'driver_payout_capability_unknown';
    end if;
    if exists (select 1 from public.stripe_connect_accounts s
                where s.user_id = p_driver and s.stripe_account_id is not null and s.payouts_enabled is true) then
      return 'driver_payout_currency_unsupported';   -- ready, but not a US dollar account (for example a Colombian account in pesos)
    end if;
    return 'driver_needs_us_payout_account';
  end if;
  return 'rail_unknown';
end $$;

-- The single verdict. Fresh on every call. Fails closed.
create or replace function public.ride_rail_allowed(p_ride uuid, p_rail text)
returns table(ok boolean, code text) language plpgsql stable security definer set search_path = '' as $$
declare r record; cur text; pilot boolean; pub boolean; cap text;
begin
  select rider_id, booked_driver_id, currency into r from public.ride_requests where id = p_ride;
  if not found then return query select false, 'ride_invalid'::text; return; end if;
  cur := upper(coalesce(r.currency, ''));
  select coalesce(m.test_rail_on and r.rider_id = any (m.allow_rider_ids), false), coalesce(m.usd_card_public, true)
    into pilot, pub from public.ride_money_rollout m where m.id;
  pilot := coalesce(pilot, false); pub := coalesce(pub, true);
  if p_rail = 'wompi' then
    if cur <> 'COP' then return query select false, 'ride_not_pesos'::text; return; end if;
    if not pilot then return query select false, 'rail_not_open'::text; return; end if;
    cap := public.ride_rail_capability(r.booked_driver_id, 'wompi');
  elsif p_rail = 'card' then
    if cur = 'COP' then return query select false, 'pay_in_pesos'::text; return; end if;
    if cur <> 'USD' then return query select false, 'ride_currency_unsupported'::text; return; end if;
    if not pub and not pilot then return query select false, 'rail_not_open'::text; return; end if;
    cap := public.ride_rail_capability(r.booked_driver_id, 'card');
  else
    return query select false, 'rail_unknown'::text; return;
  end if;
  return query select (cap = 'ok'), cap;
end $$;

revoke all on function public.ride_pilot_eligible(uuid) from public, anon, authenticated;
revoke all on function public.ride_rail_capability(uuid, text) from public, anon, authenticated;
revoke all on function public.ride_rail_allowed(uuid, text) from public, anon, authenticated;
grant execute on function public.ride_pilot_eligible(uuid) to service_role;
grant execute on function public.ride_rail_capability(uuid, text) to service_role;
grant execute on function public.ride_rail_allowed(uuid, text) to service_role;

-- Booking time: the rail is chosen once, when a ride becomes booked with nothing paid. The public is driver-direct. A test rider is routed by currency
-- and only when the driver's destination is confirmed; otherwise the booking is refused with the capability code (never silently mis-routed).
create or replace function public.ride_requests_set_rail()
returns trigger language plpgsql security definer set search_path = '' as $$
declare cur text := upper(coalesce(new.currency, '')); cap text;
begin
  if new.status = 'booked' and coalesce(new.payment_status, 'none') = 'none'
     and (tg_op = 'INSERT' or old.status is distinct from 'booked') then
    new.payment_rail := 'direct';
    if new.booked_driver_id is not null and public.ride_pilot_eligible(new.rider_id) then
      if cur = 'COP' then
        cap := public.ride_rail_capability(new.booked_driver_id, 'wompi');
        if cap = 'ok' then new.payment_rail := 'wompi'; else raise exception '%', cap using errcode = 'P0001'; end if;
      elsif cur = 'USD' then
        cap := public.ride_rail_capability(new.booked_driver_id, 'card');
        if cap = 'ok' then new.payment_rail := 'card'; else raise exception '%', cap using errcode = 'P0001'; end if;
      end if;
    end if;
  end if;
  return new;
end $$;

-- Switch off / allow-list change: unpaid pilot bookings go back to direct. A ride with a Wompi payment already open or approved keeps its rail so it reconciles.
create or replace function public.ride_money_rollout_reset() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.ride_requests r set payment_rail = 'direct', updated_at = clock_timestamp()
   where r.status = 'booked' and coalesce(r.payment_status, 'none') = 'none' and r.payment_rail in ('wompi', 'card')
     and not public.ride_pilot_eligible(r.rider_id)
     and not exists (select 1 from public.wompi_payments w
                      where w.purpose = 'oneride' and w.purpose_ref = r.id::text and w.status in ('CREATED', 'PENDING', 'APPROVED'));
  return null;
end $$;
revoke all on function public.ride_money_rollout_reset() from public, anon, authenticated;
drop trigger if exists ride_money_rollout_reset_t on public.ride_money_rollout;
create trigger ride_money_rollout_reset_t after update on public.ride_money_rollout for each row execute function public.ride_money_rollout_reset();
