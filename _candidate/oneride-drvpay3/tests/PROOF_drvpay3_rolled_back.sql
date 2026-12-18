-- DRVPAY3 PROOF. Applies the whole suite (01 commission5, 02 rails, 03 privacy, 04 step-2 columns and both rollbacks) INSIDE ONE TRANSACTION against synthetic
-- rows (existing profiles that have no payout accounts; every row it creates is rolled back) and ends with RAISE EXCEPTION 'PROOF_RESULT {...}', so nothing
-- can ever commit. Read the JSON in the error text: every check must say "pass": true. Run: mcp__Supabase__execute_sql or psql on a disposable copy.
begin;
create temp table dp3_proof(n serial, name text, pass boolean, detail text);
create temp table dp3_ids(role text primary key, id uuid);
create function pg_temp.chk(p_name text, p_ok boolean, p_detail text default null) returns void language sql as
  $f$ insert into dp3_proof(name, pass, detail) values (p_name, coalesce(p_ok, false), p_detail) $f$;
insert into dp3_ids
select r.role, p.id from (values (1,'rider_a'),(2,'rider_b'),(3,'d1_both'),(4,'d2_co_stripe'),(5,'d3_none'),(6,'d4_unknown_ccy'),(7,'d5_not_ready')) r(n, role)
  join (select id, row_number() over (order by id) n from
         (select id from public.profiles
           where id in (select id from auth.users)
             and id not in (select user_id from public.stripe_connect_accounts)
             and id not in (select user_id from payout_private.local_payout_accounts)
             and id not in (select recipient_id from public.local_payouts)
             and id not in (select rider_id from public.ride_requests)
             and id not in (select booked_driver_id from public.ride_requests where booked_driver_id is not null) order by id limit 7) x) p on p.n = r.n;
select pg_temp.chk('setup: 7 synthetic participants found', (select count(*) from dp3_ids) = 7, (select count(*)::text from dp3_ids));

-- synthetic destinations
insert into payout_private.local_payout_accounts (user_id, kind, phone, holder_name) select id, 'nequi', '3000000001', 'Proof Driver' from dp3_ids where role = 'd1_both';
insert into public.stripe_connect_accounts (user_id, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, country, default_currency)
  select id, 'acct_dp3_d1', true, true, true, 'US', 'usd' from dp3_ids where role = 'd1_both';
insert into public.stripe_connect_accounts (user_id, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, country, default_currency)
  select id, 'acct_dp3_d2', true, true, true, 'CO', 'cop' from dp3_ids where role = 'd2_co_stripe';
insert into public.stripe_connect_accounts (user_id, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, country, default_currency)
  select id, 'acct_dp3_d4', true, true, true, 'US', null from dp3_ids where role = 'd4_unknown_ccy';
insert into public.stripe_connect_accounts (user_id, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, country, default_currency)
  select id, 'acct_dp3_d5', true, false, true, 'US', 'usd' from dp3_ids where role = 'd5_not_ready';

create function pg_temp.who(p_role text) returns uuid language sql as $f$ select id from dp3_ids where role = p_role $f$;
create function pg_temp.mk_ride(p_rider uuid, p_driver uuid, p_cur text, p_amt numeric) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.ride_requests (rider_id, pickup, dropoff, pickup_at, price_mode, currency, status, booked_driver_id, agreed_amount, booked_at)
  values (p_rider, '{}'::jsonb, '{}'::jsonb, now(), 'quotes', p_cur, 'booked', p_driver, p_amt, now()) returning id into v;
  return v;
end $f$;
create function pg_temp.try_ride(p_rider uuid, p_driver uuid, p_cur text, p_amt numeric) returns text language plpgsql as $f$
begin return 'ok:' || pg_temp.mk_ride(p_rider, p_driver, p_cur, p_amt)::text;
exception when others then return 'err:' || sqlerrm; end $f$;
create function pg_temp.rail(p_ride uuid) returns text language sql as $f$ select payment_rail from public.ride_requests where id = p_ride $f$;
create function pg_temp.verdict(p_ride uuid, p_rail text) returns text language sql as $f$ select a.ok::text || ':' || a.code from public.ride_rail_allowed(p_ride, p_rail) a $f$;

-- legacy state BEFORE the suite: a driver can read the raw Wompi reply of their own payout row
insert into public.local_payouts (source, source_ref, recipient_id, amount_minor, status, last_payload)
  select 'oneride', gen_random_uuid(), id, 800000, 'queued', '{"account":"PROOF-123456789"}'::jsonb from dp3_ids where role = 'd1_both';
create function pg_temp.driver_reads_payload(p_driver uuid) returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_driver, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    select coalesce(last_payload::text, 'NULL') into v from public.local_payouts where recipient_id = p_driver limit 1;
    if v is null then v := 'NOROW'; end if;
  exception when insufficient_privilege then v := 'DENIED';
  end;
  reset role;
  return v;
end $f$;
select pg_temp.chk('P0 legacy: driver can read the raw reply before the suite', pg_temp.driver_reads_payload(pg_temp.who('d1_both')) like '%PROOF-123456789%', pg_temp.driver_reads_payload(pg_temp.who('d1_both')));

-- OneRide driver commission v5 (candidate commission5, 18 Dec 2026): v4 plus the protected-state machine for refunded / refund_failed / cancelled+failed / started payouts (Max HOLD commission4: refund undone by a late card write). v4 header follows.
-- OneRide driver commission v4 (candidate commission4, 18 Dec 2026): v3 plus terminal-payout protection (Max HOLD 42b71b33 item 1). v3 header follows.
-- OneRide driver commission v3 (candidate commission3, 18 Dec 2026). Cumulative: replaces the v2 file in full. Fixes Max's commission2 HOLD:
--   1 tie: count every committed paid completion of the month (not only earlier timestamps) under the per-driver advisory lock, so same-instant fifth/sixth get 20%/10% in commit order and a retry never changes a frozen tier.
--   2 staged card write: the trigger now also fires on payment/amount writes of a completed ride and rewrites rate+split atomically from the frozen rate (never a stale quoted rate).
--   3 fallback: on any error the row is set to the legacy 20 percent AND its split recomputed at 20 percent, and the alert states that rate and the real row amounts.
--   4 oneride_open_offer_payout(): authoritative, caller-scoped payout for an open offer (driver sees only what the driver receives).
-- Original header follows.
-- OneRide driver commission (Lee, 16 Dec 2026, 11:20 p.m. Eastern):
--   20 percent platform fee for a driver; after the driver has completed five rides in the calendar month
--   (America/Bogota) the fee is 10 percent, so the driver keeps 90.
-- Rule used here: the SIXTH completed ride of the month onward is 10 percent (rides completed BEFORE this one >= 5).
-- Rides counted (v2): only completed rides that were actually PAID through the platform (rail card or wompi, payment_status paid, paid_amount > 0, not refunded). Cash/direct, unpaid, refunded and cancelled rides do not count.
-- Privacy (Lee, 16 Dec 11:39 p.m.): the driver never receives a percent, fee rate, platform fee or passenger total from these functions.
-- The tier is decided when the ride completes and then frozen on the ride row (fee_rate). Old rows keep fee_rate null = 20 percent.
-- NOT applied to the database. Touches the OneRide payment split only: no 8.99 percent constant, no Stripe webhook, no auth, no RLS.
-- Hard-block review needed (schema column + payment split): Lee / Max.

alter table public.ride_requests add column if not exists fee_rate numeric(5,4);
do $c$ begin
  if not exists (select 1 from pg_constraint where conname='ride_requests_fee_rate_chk') then
    alter table public.ride_requests add constraint ride_requests_fee_rate_chk check (fee_rate is null or fee_rate in (0.1000, 0.2000));
  end if;
end $c$;
comment on column public.ride_requests.fee_rate is 'OneRide platform fee rate frozen when the ride completed (0.2000 or 0.1000). Null = legacy 0.20.';

-- Rate for a driver: paid rides already completed (committed) in the same Bogota calendar month as p_as_of, excluding p_exclude. No upper time bound inside the month: callers hold the per-driver advisory lock, so committed = earlier in processing order, which makes two same-instant completions deterministic (5th = 20%, 6th = 10%) and stable on retry.
create or replace function public.oneride_fee_rate_for(p_driver uuid, p_as_of timestamptz default now(), p_exclude uuid default null)
returns numeric language sql stable security definer set search_path = '' as $$
  select (case when count(*) >= 5 then 0.10 else 0.20 end)::numeric
    from public.ride_requests r
   where r.booked_driver_id = p_driver
     and r.status = 'completed'
     and r.completed_at is not null
     and r.payment_status = 'paid'
     and r.payment_rail in ('card','wompi')
     and r.refunded_at is null
     and coalesce(r.paid_amount, 0) > 0
     and r.completed_at >= (date_trunc('month', p_as_of at time zone 'America/Bogota') at time zone 'America/Bogota')
     and r.completed_at < ((date_trunc('month', p_as_of at time zone 'America/Bogota') + interval '1 month') at time zone 'America/Bogota')
     and (p_exclude is null or r.id <> p_exclude)
$$;

-- Rate for one ride: the frozen value if there is one; a completed ride with no frozen rate is legacy = 0.20; else the rate as of now (not completed yet).
create or replace function public.oneride_ride_fee_rate(p_ride uuid)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(r.fee_rate,
                  case when r.status = 'completed' then 0.20
                       when r.booked_driver_id is null then 0.20
                       else public.oneride_fee_rate_for(r.booked_driver_id, coalesce(r.completed_at, now()), r.id) end,
                  0.20)
    from public.ride_requests r where r.id = p_ride
$$;

-- What the signed-in driver sees: progress only. NO rate, NO percent, NO fee, NO totals.
-- discounted = the next paid ride pays the higher payout; rides_to_discount = paid rides still needed this month (0 when discounted).
create or replace function public.oneride_my_fee_rate()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int; m0 timestamptz := (date_trunc('month', now() at time zone 'America/Bogota') at time zone 'America/Bogota');
begin
  if uid is null then return null; end if;
  select count(*) into n from public.ride_requests r
   where r.booked_driver_id = uid and r.status = 'completed' and r.completed_at >= m0 and r.completed_at <= now()
     and r.payment_status = 'paid' and r.payment_rail in ('card','wompi') and r.refunded_at is null and coalesce(r.paid_amount, 0) > 0;
  return jsonb_build_object('discounted', n >= 5, 'rides_to_discount', greatest(0, 5 - n));
end $$;

revoke all on function public.oneride_fee_rate_for(uuid, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.oneride_ride_fee_rate(uuid) from public, anon, authenticated;
revoke all on function public.oneride_my_fee_rate() from public, anon;
grant execute on function public.oneride_fee_rate_for(uuid, timestamptz, uuid) to service_role;
grant execute on function public.oneride_ride_fee_rate(uuid) to service_role;
grant execute on function public.oneride_my_fee_rate() to authenticated, service_role;

-- Freeze at completion and keep rate + split coherent. BEFORE trigger, so the AFTER payout triggers see the final amounts.
-- v5 PROTECTED-STATE MACHINE (Max HOLD commission4: a legitimate refund was undone by a stale late card write). The class is: once a ride reaches a
-- terminal or protected money state, NO later provider/edge write (amount-only, status-only, late card write, replay, in either order) may move it backwards or leave it contradictory.
--   state (OLD row)                                      pinned                                                         still allowed (normal controls)
--   payment_status = refunded                            everything money: status, refunded_at, paid_amount, platform_fee, nothing
--                                                        driver_amount, fee_rate, payout_status
--   payment_status = refund_failed                       amounts, fee_rate, payout_status, refunded_at stays            -> refunded (refund retry)
--   status = cancelled AND payout_status = failed        payout_status, amounts, fee_rate; payment_status only forward     -> refunded / refund_failed
--                                                        (refund_due ride: a late card write must never re-open the payout)
--   payout_status = transferring / transferred / any     amounts, fee_rate, no step back to pending; payment_status only     -> refunded / refund_failed, worker moves
--   started value (not pending, pending_connect, failed) forward                                                          (transferring -> transferred, failed)
--   refunded_at not null                                 refunded_at is write-once (never cleared or moved)
--   contradiction                                        NEW row with refunded_at set and payment_status paid becomes refunded (a refund timestamp only comes from the refund path)
-- A payout in failed (not cancelled) stays retryable: failed -> pending is the worker's normal retry. Rows that never reached these states behave exactly as in v4.
-- Never blocks a ride: on any error the row falls back to the legacy 20 percent split only when the OLD row was not in a protected state, and ops is alerted.
create or replace function public.oneride_fee_freeze() returns trigger language plpgsql security definer set search_path = '' as $$
declare minor bigint; fee bigint; v_rate numeric; v_first boolean;
begin
  -- write-once refund timestamp
  if old.refunded_at is not null then new.refunded_at := old.refunded_at; end if;
  -- 1 refunded = terminal: nothing money moves any more
  if old.payment_status = 'refunded' then
    new.payment_status := old.payment_status;
    new.paid_amount := old.paid_amount; new.platform_fee := old.platform_fee; new.driver_amount := old.driver_amount; new.fee_rate := old.fee_rate;
    new.payout_status := old.payout_status;
    return new;
  end if;
  -- 2 refund_failed: may only go to refunded (retry); amounts and payout frozen
  if old.payment_status = 'refund_failed' then
    if new.payment_status is distinct from 'refunded' then new.payment_status := old.payment_status; end if;
    new.paid_amount := old.paid_amount; new.platform_fee := old.platform_fee; new.driver_amount := old.driver_amount; new.fee_rate := old.fee_rate;
    new.payout_status := old.payout_status;
    return new;
  end if;
  -- 3 cancelled ride whose payout failed (refund due): a late write must not re-open the payout or the amounts
  if old.status = 'cancelled' and old.payout_status = 'failed' then
    if new.payment_status is distinct from old.payment_status and new.payment_status not in ('refunded', 'refund_failed') then new.payment_status := old.payment_status; end if;
    new.paid_amount := old.paid_amount; new.platform_fee := old.platform_fee; new.driver_amount := old.driver_amount; new.fee_rate := old.fee_rate;
    new.payout_status := old.payout_status;
    return new;
  end if;
  -- 4 payout started (v4 guard, extended): amounts and rate pinned, no step back to pending, payment_status only forward to a refund state
  if old.payout_status is not null and old.payout_status not in ('pending', 'pending_connect', 'failed') then
    new.paid_amount := old.paid_amount;
    new.platform_fee := old.platform_fee;
    new.driver_amount := old.driver_amount;
    new.fee_rate := old.fee_rate;
    if new.payout_status is null or new.payout_status in ('pending', 'pending_connect') then
      new.payout_status := old.payout_status;
    end if;
    if new.payment_status is distinct from old.payment_status and new.payment_status not in ('refunded', 'refund_failed') then
      new.payment_status := old.payment_status;
    end if;
    if new.refunded_at is not null and new.payment_status = 'paid' then new.payment_status := 'refunded'; end if;
    return new;
  end if;
  -- 5 coherence: a refund timestamp with a paid status is a contradiction; the refund timestamp wins
  if new.refunded_at is not null and new.payment_status = 'paid' then new.payment_status := 'refunded'; return new; end if;
  if new.status is distinct from 'completed' or new.booked_driver_id is null then
    return new;
  end if;
  v_first := old.status is distinct from 'completed';
  if v_first then
    perform pg_advisory_xact_lock(hashtext('oneride_fee:' || new.booked_driver_id::text));  -- serialize same-driver completions
    new.fee_rate := public.oneride_fee_rate_for(new.booked_driver_id, coalesce(new.completed_at, clock_timestamp()), new.id);
  else
    new.fee_rate := old.fee_rate;                       -- frozen: no retroactive change, client writes ignored
  end if;
  v_rate := coalesce(new.fee_rate, 0.20);               -- null (legacy) = 20 percent
  if new.payment_status = 'paid' and coalesce(new.paid_amount, 0) > 0
     and coalesce(new.payout_status, 'pending') in ('pending', 'pending_connect')
     and (v_first
          or new.paid_amount is distinct from old.paid_amount
          or new.payment_status is distinct from old.payment_status
          or new.platform_fee is distinct from old.platform_fee
          or new.driver_amount is distinct from old.driver_amount) then
    minor := round(new.paid_amount * 100);
    fee := round(minor * v_rate);
    new.platform_fee := fee / 100.0;
    new.driver_amount := (minor - fee) / 100.0;
  end if;
  return new;
exception when others then
  raise warning 'oneride_fee_freeze failed on %: %', new.id, sqlerrm;
  begin
    -- v5: the legacy-20-percent fallback only touches rows whose OLD state was not protected
    if coalesce(old.payment_status, '') not in ('refunded', 'refund_failed')
       and coalesce(old.payout_status, 'pending') in ('pending', 'pending_connect')
       and not (old.status = 'cancelled' and old.payout_status = 'failed') then
      new.fee_rate := 0.2000;                              -- explicit legacy fallback, consistent with the split below
      if new.payment_status = 'paid' and coalesce(new.paid_amount, 0) > 0 then
        minor := round(new.paid_amount * 100);
        fee := round(minor * 0.20);
        new.platform_fee := fee / 100.0;
        new.driver_amount := (minor - fee) / 100.0;
      end if;
    end if;
  exception when others then null;
  end;
  begin
    insert into public.ops_alerts (source, code, severity, message, context)
    values ('oneride', 'fee_freeze_failed', 'critical',
            'OneRide: the driver fee tier could not be set on a finished ride - the 20 percent rate was applied to the row (rate and amounts match), check by hand',
            jsonb_build_object('ride', new.id, 'applied_rate', 0.20, 'fee_rate', new.fee_rate, 'platform_fee', new.platform_fee,
                               'driver_amount', new.driver_amount, 'paid_amount', new.paid_amount, 'error', left(sqlerrm, 300)));
  exception when others then null;
  end;
  return new;
end $$;

-- Authoritative payout for an OPEN offer, scoped to the signed-in driver. Returns only what THIS driver would receive
-- (rate as of now; the final tier is frozen when the ride completes). Never returns the rider's price, a percent or a fee.
-- Null = not eligible / not an open priced offer.
create or replace function public.oneride_open_offer_payout(p_ride uuid)
returns numeric language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); v_offer numeric; v_minor bigint; v_fee bigint;
begin
  if uid is null then return null; end if;
  select r.offer_amount into v_offer
    from public.ride_requests r
   where r.id = p_ride and r.status = 'open' and r.price_mode = 'offer' and coalesce(r.offer_amount, 0) > 0
     and exists (select 1 from public.ride_request_drivers d where d.request_id = r.id and d.driver_id = uid and d.state in ('sent', 'declined'));
  if v_offer is null then return null; end if;
  v_minor := round(v_offer * 100);
  v_fee := round(v_minor * public.oneride_fee_rate_for(uid, now(), null));
  return (v_minor - v_fee) / 100.0;
end $$;
revoke all on function public.oneride_open_offer_payout(uuid) from public, anon;
grant execute on function public.oneride_open_offer_payout(uuid) to authenticated, service_role;

drop trigger if exists oneride_fee_freeze_t on public.ride_requests;
create trigger oneride_fee_freeze_t before update of status, payment_status, completed_at, paid_amount, platform_fee, driver_amount, payout_status, fee_rate, refunded_at on public.ride_requests
  for each row execute function public.oneride_fee_freeze();

-- Wompi (pesos) payment: same function as today, only the fixed 0.20 became the driver's rate, and fee_rate is stored.
create or replace function public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text)
returns void language plpgsql security definer set search_path to '' as $function$
declare r public.ride_requests; fee bigint; v_alert uuid; v_ctx jsonb; v_new boolean; v_rate numeric;
begin
  v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', p_ref);
  begin
    select * into r from public.ride_requests where id = p_ride for update;
    if r.id is null then
      perform public.oneride_money_alert('wompi_orphan', 'Wompi payment approved for a ride that does not exist — refund it', v_ctx);
      return;
    end if;
    if r.payment_status in ('paid', 'refunded', 'refund_failed') and p_ref is not null and (
         r.wompi_settled_ref = p_ref
         or (r.wompi_settled_ref is null and exists (
               select 1 from public.wompi_payments w where w.purpose = 'oneride' and w.purpose_ref = p_ride::text
                  and w.status = 'APPROVED' and coalesce(w.wompi_tx_id, w.reference) = p_ref))) then
      return;
    end if;
    if r.payment_status in ('paid', 'refunded', 'refund_failed') then
      v_alert := public.oneride_money_alert('wompi_duplicate', 'Second approved payment on an already-paid ride — refund one', v_ctx);
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'duplicate_payment', r.rider_id, r.booked_driver_id, 'duplicate_payment', true, round(p_amount_minor / 100.0, 2), r.currency, 'approved', v_alert, p_ref);
      exception when unique_violation then null;
      end;
      return;
    end if;
    if r.status = 'cancelled' then
      update public.ride_requests set payment_rail = 'wompi', payment_status = 'paid', paid_at = clock_timestamp(),
        paid_amount = p_amount_minor / 100.0, platform_fee = 0, driver_amount = 0,
        payout_status = 'failed', payout_failure_message = 'refund_due_ride_cancelled',
        wompi_settled_ref = p_ref, stripe_payment_intent_id = null, updated_at = clock_timestamp()
      where id = p_ride;
      v_alert := public.oneride_money_alert('wompi_paid_after_cancel', 'Ride was cancelled but the payment went through — refund the rider', v_ctx);
      v_new := false;
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, cancellation_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'paid_after_cancel', r.rider_id, r.booked_driver_id,
                (select k.id from public.ride_cancellations k where k.ride_id = p_ride order by k.created_at desc limit 1),
                'paid_after_cancel', true, round(p_amount_minor / 100.0, 2), r.currency, 'approved', v_alert, p_ref);
        v_new := true;
      exception when unique_violation then null;
      end;
      if v_new then
        begin
          perform public.ride_system_note(p_ride, r.rider_id, 'refund_due',
            'Payment arrived after the ride was cancelled. OneRide will refund it in full: ' || public.ride_money_text(p_amount_minor / 100.0, r.currency)
            || '. · El pago llegó después de cancelar el viaje. OneRide lo reembolsará completo: ' || public.ride_money_text(p_amount_minor / 100.0, r.currency) || '.',
            'Refund on its way · Reembolso en camino', array[r.rider_id]);
        exception when others then raise warning 'oneride refund notice failed on %: %', p_ride, sqlerrm;
        end;
      end if;
      return;
    end if;
    if r.agreed_amount is null or r.status = 'open' or round(r.agreed_amount * 100) <> p_amount_minor then
      v_alert := public.oneride_money_alert('wompi_amount_mismatch', 'Approved amount differs from the agreed fare — the rider was charged; refund or settle by hand',
        v_ctx || jsonb_build_object('agreed', r.agreed_amount, 'status', r.status));
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, note, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'problem_report', r.rider_id, r.booked_driver_id, 'amount_mismatch',
                'Wompi approved ' || public.ride_money_text(p_amount_minor / 100.0, r.currency) || '; agreed fare '
                  || coalesce(public.ride_money_text(r.agreed_amount, r.currency), 'none') || '.',
                true, round(p_amount_minor / 100.0, 2), r.currency, 'review', v_alert, p_ref);
      exception when unique_violation then null;
      end;
      return;
    end if;
    v_rate := public.oneride_ride_fee_rate(p_ride);       -- was the fixed 0.20
    fee := round(p_amount_minor * v_rate);
    update public.ride_requests set payment_rail = 'wompi', payment_status = 'paid', paid_at = clock_timestamp(),
      paid_amount = p_amount_minor / 100.0, platform_fee = fee / 100.0, driver_amount = (p_amount_minor - fee) / 100.0,
      fee_rate = v_rate,
      payout_status = 'pending', payout_failure_message = null, wompi_settled_ref = p_ref,
      stripe_payment_intent_id = null, updated_at = clock_timestamp()
    where id = p_ride;
    begin
      perform public.ride_post(r.rider_id, r.booked_driver_id, r.id, 'paid', 'Ride paid', 'Ride paid · Viaje pagado');
    exception when others then raise warning 'ride_post failed on %: %', p_ride, sqlerrm;
    end;
  exception when others then
    insert into public.ops_alerts (source, code, severity, message, context)
    values ('oneride', 'wompi_settle_failed', 'critical',
      'OneRide: a Wompi payment was approved but could not be recorded on the ride — settle or refund by hand',
      v_ctx || jsonb_build_object('sqlstate', sqlstate, 'error', left(sqlerrm, 500)));
  end;
end $function$;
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

-- ===================== checks after 01 + 02 =====================
select pg_temp.chk('R1 install state: pilot OFF, list EMPTY, usd_card_public true (live behaviour)',
  (select not test_rail_on and cardinality(allow_rider_ids) = 0 and usd_card_public from public.ride_money_rollout where id), null);
create temp table dp3_r as select 1 as k;
do $$
declare a uuid := pg_temp.who('rider_a'); b uuid := pg_temp.who('rider_b'); d1 uuid := pg_temp.who('d1_both'); d2 uuid := pg_temp.who('d2_co_stripe');
        d3 uuid := pg_temp.who('d3_none'); d4 uuid := pg_temp.who('d4_unknown_ccy'); d5 uuid := pg_temp.who('d5_not_ready');
        r text; rid uuid; rid2 uuid; v text;
begin
  -- pilot OFF: even the future test rider is direct and refused at the start boundary
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R2 pilot off: test rider COP booking is direct', pg_temp.rail(rid) = 'direct', pg_temp.rail(rid));
  perform pg_temp.chk('R3 pilot off: wompi start refused rail_not_open', pg_temp.verdict(rid, 'wompi') = 'false:rail_not_open', pg_temp.verdict(rid, 'wompi'));
  -- public USD card as today (usd_card_public default true), capability enforced for everyone
  r := pg_temp.try_ride(b, d1, 'USD', 20); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R4 public USD, US driver: booking direct, card start allowed (today)', pg_temp.rail(rid) = 'direct' and pg_temp.verdict(rid, 'card') = 'true:ok', pg_temp.rail(rid) || ' ' || pg_temp.verdict(rid, 'card'));
  r := pg_temp.try_ride(b, d2, 'USD', 20); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R5 public USD, Colombian pesos Stripe account: card start refused driver_payout_currency_unsupported', pg_temp.verdict(rid, 'card') = 'false:driver_payout_currency_unsupported', pg_temp.verdict(rid, 'card'));
  r := pg_temp.try_ride(b, d3, 'USD', 20); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R6 public USD, driver with no account: driver_needs_us_payout_account', pg_temp.verdict(rid, 'card') = 'false:driver_needs_us_payout_account', pg_temp.verdict(rid, 'card'));
  r := pg_temp.try_ride(b, d4, 'USD', 20); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R7 ready account with unknown currency: driver_payout_capability_unknown (unknown is never ok)', pg_temp.verdict(rid, 'card') = 'false:driver_payout_capability_unknown', pg_temp.verdict(rid, 'card'));
  r := pg_temp.try_ride(b, d5, 'USD', 20); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R8 account not payout-ready: driver_needs_us_payout_account', pg_temp.verdict(rid, 'card') = 'false:driver_needs_us_payout_account', pg_temp.verdict(rid, 'card'));
  r := pg_temp.try_ride(b, d1, 'COP', 10001); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R9 card on a pesos ride refused pay_in_pesos', pg_temp.verdict(rid, 'card') = 'false:pay_in_pesos', pg_temp.verdict(rid, 'card'));
  perform pg_temp.chk('R10 wompi on a dollar ride refused ride_not_pesos', pg_temp.verdict((select id from public.ride_requests where rider_id = b and currency = 'USD' limit 1), 'wompi') = 'false:ride_not_pesos', null);
  perform pg_temp.chk('R11 unknown ride and unknown rail fail closed', pg_temp.verdict(gen_random_uuid(), 'card') = 'false:ride_invalid' and pg_temp.verdict(rid, 'paypal') = 'false:rail_unknown', null);

  -- ACTIVATE for test rider A only (the content of 05_ACTIVATE with the synthetic rider)
  update public.ride_money_rollout set test_rail_on = true, allow_rider_ids = array[a] where id;
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid := substr(r, 4)::uuid;
  perform pg_temp.chk('R12 pilot on, test rider, driver with Nequi: COP booking -> wompi, start allowed', pg_temp.rail(rid) = 'wompi' and pg_temp.verdict(rid, 'wompi') = 'true:ok', pg_temp.rail(rid) || ' ' || pg_temp.verdict(rid, 'wompi'));
  r := pg_temp.try_ride(b, d1, 'COP', 10001); rid2 := substr(r, 4)::uuid;
  perform pg_temp.chk('R13 public rider COP stays direct; wompi start refused rail_not_open', pg_temp.rail(rid2) = 'direct' and pg_temp.verdict(rid2, 'wompi') = 'false:rail_not_open', pg_temp.rail(rid2) || ' ' || pg_temp.verdict(rid2, 'wompi'));
  r := pg_temp.try_ride(a, d3, 'COP', 10001);
  perform pg_temp.chk('R14 test rider, driver without a payout account: booking refused with driver_needs_local_payout_account', r = 'err:driver_needs_local_payout_account', r);
  r := pg_temp.try_ride(a, d1, 'USD', 20); rid2 := substr(r, 4)::uuid;
  perform pg_temp.chk('R15 test rider USD with US account: booking -> card', pg_temp.rail(rid2) = 'card' and pg_temp.verdict(rid2, 'card') = 'true:ok', pg_temp.rail(rid2));
  r := pg_temp.try_ride(a, d2, 'USD', 20);
  perform pg_temp.chk('R16 test rider USD, Colombian Stripe account: booking refused driver_payout_currency_unsupported', r = 'err:driver_payout_currency_unsupported', r);
  r := pg_temp.try_ride(a, d4, 'USD', 20);
  perform pg_temp.chk('R17 test rider USD, unknown currency: booking refused driver_payout_capability_unknown', r = 'err:driver_payout_capability_unknown', r);
  r := pg_temp.try_ride(a, d5, 'USD', 20);
  perform pg_temp.chk('R18 test rider USD, not payout-ready: booking refused driver_needs_us_payout_account', r = 'err:driver_needs_us_payout_account', r);

  -- usd_card_public = false makes USD card pilot-only too
  update public.ride_money_rollout set usd_card_public = false where id;
  perform pg_temp.chk('R19 usd_card_public=false: public USD card start refused rail_not_open, test rider still ok',
    pg_temp.verdict((select id from public.ride_requests where rider_id = b and currency = 'USD' and booked_driver_id = d1 limit 1), 'card') = 'false:rail_not_open'
    and pg_temp.verdict(rid2, 'card') = 'true:ok', null);
  update public.ride_money_rollout set usd_card_public = true where id;

  -- destination changes AFTER booking: the start boundary re-checks fresh
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid := substr(r, 4)::uuid;
  delete from payout_private.local_payout_accounts where user_id = d1;
  perform pg_temp.chk('R20 driver removes the payout account after booking: wompi start refused driver_needs_local_payout_account', pg_temp.verdict(rid, 'wompi') = 'false:driver_needs_local_payout_account', pg_temp.verdict(rid, 'wompi'));
  insert into payout_private.local_payout_accounts (user_id, kind, phone, holder_name) values (d1, 'nequi', '3000000001', 'Proof Driver');
  update public.stripe_connect_accounts set default_currency = 'eur' where user_id = d1;
  perform pg_temp.chk('R21 driver Stripe account changes to another currency after booking: card start refused driver_payout_currency_unsupported', pg_temp.verdict(rid2, 'card') = 'false:driver_payout_currency_unsupported', pg_temp.verdict(rid2, 'card'));
  update public.stripe_connect_accounts set default_currency = 'usd' where user_id = d1;

  -- switch OFF: unpaid pilot bookings go back to direct; a ride with an open Wompi payment keeps its rail and still reconciles
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid := substr(r, 4)::uuid;          -- open payment below
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid2 := substr(r, 4)::uuid;         -- no payment started
  insert into public.wompi_payments (amount_in_cents, env, method, purpose, reference, status, purpose_ref) values (1000100, 'sandbox', 'PSE', 'oneride', 'dp3-open-' || rid::text, 'PENDING', rid::text);
  update public.ride_money_rollout set test_rail_on = false where id;
  perform pg_temp.chk('R22 switch off: unpaid pilot booking returns to direct', pg_temp.rail(rid2) = 'direct', pg_temp.rail(rid2));
  perform pg_temp.chk('R23 switch off: ride with an OPEN Wompi payment keeps its rail', pg_temp.rail(rid) = 'wompi', pg_temp.rail(rid));
  perform pg_temp.chk('R24 switch off: a NEW start on that ride is refused rail_not_open', pg_temp.verdict(rid, 'wompi') = 'false:rail_not_open', pg_temp.verdict(rid, 'wompi'));
  perform public.oneride_wompi_paid(rid, 1000100, 'dp3-recon-ref');
  select payment_status into v from public.ride_requests where id = rid;
  perform pg_temp.chk('R25 switch off: the already-initiated payment still reconciles (approved -> paid)', v = 'paid', v);
  -- allow-list removal
  update public.ride_money_rollout set test_rail_on = true, allow_rider_ids = array[a] where id;
  r := pg_temp.try_ride(a, d1, 'COP', 10001); rid := substr(r, 4)::uuid;
  update public.ride_money_rollout set allow_rider_ids = '{}' where id;
  perform pg_temp.chk('R26 allow-list removal: unpaid pilot booking returns to direct and start is refused', pg_temp.rail(rid) = 'direct' and pg_temp.verdict(rid, 'wompi') = 'false:rail_not_open', pg_temp.rail(rid) || ' ' || pg_temp.verdict(rid, 'wompi'));
  update public.ride_money_rollout set test_rail_on = true, allow_rider_ids = array[a] where id;
end $$;

-- ===================== commission tier, idempotency, refunds (after 01 + 02) =====================
do $$
declare a uuid := pg_temp.who('rider_a'); b uuid := pg_temp.who('rider_b'); d1 uuid := pg_temp.who('d1_both');
        rid uuid; rides uuid[] := '{}'; i int; fr numeric; da numeric; pa bigint; cnt int; v text; before_paid numeric; prior int;
        fee_rates numeric[] := '{}'; drv numeric[] := '{}'; pays bigint[] := '{}'; k text;
begin
  select count(*) into prior from public.ride_requests where booked_driver_id = d1 and status = 'completed' and payment_status = 'paid';
  perform pg_temp.chk('M0 synthetic driver has no earlier paid rides', prior = 0, prior::text);
  for i in 1..6 loop
    rid := pg_temp.mk_ride(b, d1, 'COP', 10001);
    perform public.oneride_wompi_paid(rid, 1000100, 'dp3-ref-' || i);
    update public.ride_requests set status = 'completed', started_at = now() - interval '20 minutes', completed_at = clock_timestamp() where id = rid;
    select fee_rate, driver_amount into fr, da from public.ride_requests where id = rid;
    select amount_minor into pa from public.local_payouts where source = 'oneride' and source_ref = rid;
    fee_rates := fee_rates || fr; drv := drv || da; pays := pays || coalesce(pa, 0);
    rides := rides || rid;
  end loop;
  perform pg_temp.chk('M1 rides 1-5 frozen at 20 percent, ride 6 at 10 percent', fee_rates = array[0.2000,0.2000,0.2000,0.2000,0.2000,0.1000]::numeric[], fee_rates::text);
  perform pg_temp.chk('M2 driver amounts 8000.80 x5 then 9000.90', drv = array[8000.80,8000.80,8000.80,8000.80,8000.80,9000.90]::numeric[], drv::text);
  perform pg_temp.chk('M3 payout rows exist, rounded DOWN to whole pesos (8000 and 9000)', pays = array[800000,800000,800000,800000,800000,900000]::bigint[], pays::text);
  select count(*) into cnt from public.local_payouts where source = 'oneride' and source_ref = any (rides);
  perform pg_temp.chk('M4 exactly one payout row per ride', cnt = 6, cnt::text);
  -- idempotency: same reference twice, a touch, a duplicate completion
  select paid_amount into before_paid from public.ride_requests where id = rides[1];
  perform public.oneride_wompi_paid(rides[1], 1000100, 'dp3-ref-1');
  update public.ride_requests set updated_at = clock_timestamp() where id = rides[1];
  update public.ride_requests set status = 'completed' where id = rides[1];
  select count(*) into cnt from public.local_payouts where source = 'oneride' and source_ref = rides[1];
  select fee_rate into fr from public.ride_requests where id = rides[1];
  perform pg_temp.chk('M5 same Wompi reference twice + touch + duplicate completion: still one payout, rate stays frozen', cnt = 1 and fr = 0.2000, cnt::text || ' ' || fr::text);
  -- a second, different approved payment on a paid ride is a duplicate: refund request, ride unchanged
  perform public.oneride_wompi_paid(rides[1], 1000100, 'dp3-ref-1-OTHER');
  select count(*) into cnt from public.ride_refund_requests where ride_id = rides[1] and kind = 'duplicate_payment';
  select paid_amount into da from public.ride_requests where id = rides[1];
  perform pg_temp.chk('M6 duplicate approved payment: one refund request, ride amounts unchanged', cnt = 1 and da = before_paid, cnt::text);
  -- paid after cancel: refund due, no payout queued
  rid := pg_temp.mk_ride(b, d1, 'COP', 10001);
  update public.ride_requests set status = 'cancelled', cancelled_at = now() where id = rid;
  perform public.oneride_wompi_paid(rid, 1000100, 'dp3-cancel-ref');
  select count(*) into cnt from public.ride_refund_requests where ride_id = rid and kind = 'paid_after_cancel';
  select payout_status into v from public.ride_requests where id = rid;
  select count(*) into prior from public.local_payouts where source = 'oneride' and source_ref = rid;
  perform pg_temp.chk('M7 paid after cancel: refund request, payout failed (refund due), NO payout queued', cnt = 1 and v = 'failed' and prior = 0, cnt::text || ' ' || v || ' ' || prior::text);
  -- refunded ride is terminal: a late approved payment cannot move it backwards
  rid := pg_temp.mk_ride(b, d1, 'COP', 10001);
  perform public.oneride_wompi_paid(rid, 1000100, 'dp3-refund-ref');
  update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  perform public.oneride_wompi_paid(rid, 1000100, 'dp3-late-ref');
  select payment_status into v from public.ride_requests where id = rid;
  select count(*) into cnt from public.local_payouts where source = 'oneride' and source_ref = rid;
  perform pg_temp.chk('M8 refunded ride stays refunded after a late payment write, no payout', v = 'refunded' and cnt = 0, v || ' ' || cnt::text);
  -- amount mismatch is flagged, not settled
  rid := pg_temp.mk_ride(b, d1, 'COP', 10001);
  perform public.oneride_wompi_paid(rid, 999999, 'dp3-mismatch');
  select payment_status into v from public.ride_requests where id = rid;
  select count(*) into cnt from public.ride_refund_requests where ride_id = rid and reason_code = 'amount_mismatch';
  perform pg_temp.chk('M9 amount mismatch: not marked paid, one review request', v = 'none' and cnt = 1, v || ' ' || cnt::text);
end $$;
-- DRVPAY3 step 3 (candidate, NOT APPLIED). HARD-BLOCK class (payout data): Max PASS first. Counsel memo item 6 (Ley 1581 art. 4 and 17).
-- Replaces 20261218_oneride_drvpay2_privacy.sql (Max HOLD 05fc3916 blocks 3 and 4).
-- A driver can read their own public.local_payouts row (policy local_payouts_own_read). Wompi's raw reply (last_payload) must not be client-readable.
-- Block 3 (ordering): in ONE transaction, (a) lock the table against writers, (b) install the masking trigger, (c) copy the old values, (d) clear the column.
--   After (a) no writer can slip between the copy and the clear; after (b) any writer that waits on the lock lands in the private archive through the trigger.
--   The copy uses ON CONFLICT DO NOTHING so a value the trigger already archived (always the newer one) is never overwritten by an older copied value.
-- Block 4 (rollback): there is NO rollback that restores raw history to the owner-readable column. 03_privacy_archive_rollback.sql removes only the
--   retention helper. Masking and the private archive stay in place on purpose. Nothing in the client reads last_payload (checked: 3 payout chunks).
-- Minor: honest snapshot metadata (origin = backfill | trigger, first_seen_at) and a defined retention (24 months, retain_until).
create table if not exists local_payout_private.payloads (
  payout_id uuid primary key,
  payload jsonb not null,
  origin text not null default 'trigger' check (origin in ('backfill', 'trigger')),
  first_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  retain_until timestamptz not null default (now() + interval '24 months')
);
alter table local_payout_private.payloads enable row level security;
revoke all on table local_payout_private.payloads from public, anon, authenticated;
comment on table local_payout_private.payloads is 'DRVPAY3: raw Wompi payout replies, internal only (no client grants). Retention 24 months from first seen; purge_expired_payloads() removes expired rows (scheduling is a separate step).';

lock table public.local_payouts in share row exclusive mode;          -- (a) writers wait here until this transaction commits

create or replace function local_payout_private.payload_to_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_payload is not null then
    insert into local_payout_private.payloads (payout_id, payload, origin) values (new.id, new.last_payload, 'trigger')
    on conflict (payout_id) do update set payload = excluded.payload, updated_at = now(), origin = 'trigger';
    new.last_payload := null;
  end if;
  return new;
end $$;
revoke all on function local_payout_private.payload_to_private() from public, anon, authenticated;

drop trigger if exists local_payouts_payload_private_t on public.local_payouts;
create trigger local_payouts_payload_private_t before insert or update of last_payload on public.local_payouts   -- (b)
  for each row execute function local_payout_private.payload_to_private();

insert into local_payout_private.payloads (payout_id, payload, origin)                                           -- (c)
select id, last_payload, 'backfill' from public.local_payouts where last_payload is not null
on conflict (payout_id) do nothing;

update public.local_payouts set last_payload = null where last_payload is not null;                              -- (d) trigger is a no-op on null

create or replace function local_payout_private.purge_expired_payloads() returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from local_payout_private.payloads where retain_until < now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function local_payout_private.purge_expired_payloads() from public, anon, authenticated;

-- ===================== privacy: after 03 (archive) =====================
select pg_temp.chk('P1 after 03: authorized client projection no longer shows the raw reply (was visible in P0)', pg_temp.driver_reads_payload(pg_temp.who('d1_both')) = 'NULL', pg_temp.driver_reads_payload(pg_temp.who('d1_both')));
select pg_temp.chk('P2 after 03: the old value is preserved in the private archive, marked backfill, retention 24 months',
  (select count(*) from local_payout_private.payloads p join public.local_payouts l on l.id = p.payout_id where l.recipient_id = pg_temp.who('d1_both') and p.payload->>'account' = 'PROOF-123456789' and p.origin = 'backfill'
     and p.retain_until > now() + interval '23 months' and p.retain_until < now() + interval '25 months') = 1, null);
select pg_temp.chk('P3 after 03: the table lock taken for the copy is still held by this transaction until commit (writers wait, then hit the trigger)',
  exists (select 1 from pg_locks where relation = 'public.local_payouts'::regclass and mode = 'ShareRowExclusiveLock' and pid = pg_backend_pid() and granted), null);
do $$
declare d uuid := pg_temp.who('d1_both'); pid uuid; v text; a text;
begin
  -- an ordinary latest write after the migration: column stays null, archive gets the newer value
  select id into pid from public.local_payouts where recipient_id = d limit 1;
  update public.local_payouts set last_payload = '{"account":"PROOF-LATEST-2"}'::jsonb where id = pid;
  select coalesce(last_payload::text, 'NULL') into v from public.local_payouts where id = pid;
  select payload->>'account' into a from local_payout_private.payloads where payout_id = pid;
  perform pg_temp.chk('P4 latest ordinary write after 03: column stays null, archive holds the NEWER value', v = 'NULL' and a = 'PROOF-LATEST-2', v || ' / ' || a);

  -- interleaving the old ordering broke: writer admitted right AFTER the trigger exists and BEFORE the copy runs. Re-run steps (b) (c) (d) in that order by hand.
  drop trigger local_payouts_payload_private_t on public.local_payouts;
  update public.local_payouts set last_payload = '{"account":"PROOF-OLDER-1"}'::jsonb where id = pid;                       -- legacy raw value still in the column
  delete from local_payout_private.payloads where payout_id = pid;
  create trigger local_payouts_payload_private_t before insert or update of last_payload on public.local_payouts for each row execute function local_payout_private.payload_to_private();   -- (b)
  update public.local_payouts set last_payload = '{"account":"PROOF-NEWER-3"}'::jsonb where id = pid;                      -- concurrent writer, lands in the archive through the trigger
  insert into local_payout_private.payloads (payout_id, payload, origin) select id, last_payload, 'backfill' from public.local_payouts where last_payload is not null on conflict (payout_id) do nothing;   -- (c)
  update public.local_payouts set last_payload = null where last_payload is not null;                                      -- (d)
  select payload->>'account' into a from local_payout_private.payloads where payout_id = pid;
  perform pg_temp.chk('P5 concurrent latest write between trigger install and copy stays available in the archive (NEWER-3, not OLDER-1)', a = 'PROOF-NEWER-3', a);
  -- the copy statement never overwrites a newer archived value even if the column still holds an older one
  insert into local_payout_private.payloads (payout_id, payload, origin) values (pid, '{"account":"PROOF-ARCH-4"}'::jsonb, 'trigger') on conflict (payout_id) do update set payload = excluded.payload;
  alter table public.local_payouts disable trigger local_payouts_payload_private_t;
  update public.local_payouts set last_payload = '{"account":"PROOF-STALE-5"}'::jsonb where id = pid;
  insert into local_payout_private.payloads (payout_id, payload, origin) select id, last_payload, 'backfill' from public.local_payouts where last_payload is not null on conflict (payout_id) do nothing;
  update public.local_payouts set last_payload = null where last_payload is not null;
  alter table public.local_payouts enable trigger local_payouts_payload_private_t;
  select payload->>'account' into a from local_payout_private.payloads where payout_id = pid;
  perform pg_temp.chk('P6 copy uses DO NOTHING: an already archived newer value is never replaced by an older column value', a = 'PROOF-ARCH-4', a);
  -- a brand-new row written with a payload is archived at insert time
  insert into public.local_payouts (source, source_ref, recipient_id, amount_minor, status, last_payload) values ('oneride', gen_random_uuid(), d, 100000, 'queued', '{"account":"PROOF-INS-6"}'::jsonb) returning id into pid;
  select coalesce(last_payload::text, 'NULL') into v from public.local_payouts where id = pid;
  select payload->>'account' into a from local_payout_private.payloads where payout_id = pid;
  perform pg_temp.chk('P7 insert with a payload: column null, archive has it', v = 'NULL' and a = 'PROOF-INS-6', v || ' / ' || a);
  perform pg_temp.chk('P8 retention helper purges only expired rows', (select local_payout_private.purge_expired_payloads()) = 0, null);
end $$;
select pg_temp.chk('P9 no raw value is left in the owner-readable column', (select count(*) from public.local_payouts where last_payload is not null) = 0, null);

-- ===================== privacy: after the 03 rollback =====================
create temp table dp3_arch_before as select count(*) n from local_payout_private.payloads;
-- Rollback of privacy step 3, deliberately PARTIAL (Max HOLD 05fc3916 block 4): masking and the private archive are kept.
-- It never copies raw payloads back into the owner-readable public.local_payouts.last_payload column. It removes only the retention helper.
-- A full reversal of masking is a legal/privacy decision (Ley 1581) and is intentionally not provided as a script.
drop function if exists local_payout_private.purge_expired_payloads();
select pg_temp.chk('B1 after the 03 rollback: masking trigger still installed', exists (select 1 from pg_trigger where tgname = 'local_payouts_payload_private_t' and tgrelid = 'public.local_payouts'::regclass and not tgisinternal), null);
select pg_temp.chk('B2 after the 03 rollback: private archive still exists and is not smaller', (select count(*) from local_payout_private.payloads) >= (select n from dp3_arch_before) and (select n from dp3_arch_before) > 0, (select n::text from dp3_arch_before));
select pg_temp.chk('B3 after the 03 rollback: authorized client projection still shows no raw reply', pg_temp.driver_reads_payload(pg_temp.who('d1_both')) = 'NULL', pg_temp.driver_reads_payload(pg_temp.who('d1_both')));
do $$
declare pid uuid; v text;
begin
  select id into pid from public.local_payouts where recipient_id = pg_temp.who('d1_both') limit 1;
  update public.local_payouts set last_payload = '{"account":"PROOF-AFTER-RB-7"}'::jsonb where id = pid;
  select coalesce(last_payload::text,'NULL') into v from public.local_payouts where id = pid;
  perform pg_temp.chk('B4 after the 03 rollback: a new write is still masked and archived', v = 'NULL' and (select payload->>'account' from local_payout_private.payloads where payout_id = pid) = 'PROOF-AFTER-RB-7', v);
end $$;
-- DRVPAY3 privacy STEP 4 (OPTIONAL, NOT APPLIED; apply only after Max confirms no client selects local_payouts.*): the driver can read only
-- status, amount, dates and the masked destination label. Hides processor ids, references, failure text, manual references and last_payload.
revoke select on public.local_payouts from authenticated;
grant select (id, source, source_ref, recipient_id, amount_minor, currency, not_before, status, waiting_reason, destination,
              created_at, updated_at, submitted_at, paid_at, failed_at, batch_id)
  on public.local_payouts to authenticated;
-- RLS policy local_payouts_own_read (recipient_id = auth.uid()) is unchanged.
select pg_temp.chk('C1 after step 4: driver cannot select last_payload at all', pg_temp.driver_reads_payload(pg_temp.who('d1_both')) = 'DENIED', pg_temp.driver_reads_payload(pg_temp.who('d1_both')));
create function pg_temp.driver_reads_status(p_driver uuid) returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_driver, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin select status || ':' || amount_minor::text || ':' || coalesce(destination,'-') into v from public.local_payouts where recipient_id = p_driver order by created_at limit 1;
  exception when insufficient_privilege then v := 'DENIED'; end;
  reset role;
  return coalesce(v, 'NOROW');
end $f$;
select pg_temp.chk('C2 after step 4: driver still reads status, amount and the masked destination', pg_temp.driver_reads_status(pg_temp.who('d1_both')) not in ('DENIED', 'NOROW'), pg_temp.driver_reads_status(pg_temp.who('d1_both')));
-- Rollback of step 4: returns the previous column grants. last_payload is still NULL on every row (step 3 masks it and stays), so no raw reply becomes visible.
revoke select on public.local_payouts from authenticated;
grant select on public.local_payouts to authenticated;
select pg_temp.chk('C3 after the step 4 rollback: column is readable again but holds NULL (no raw reply returns)', pg_temp.driver_reads_payload(pg_temp.who('d1_both')) = 'NULL', pg_temp.driver_reads_payload(pg_temp.who('d1_both')));
select pg_temp.chk('C4 after the step 4 rollback: still no raw value anywhere in the owner-readable column', (select count(*) from public.local_payouts where last_payload is not null) = 0, null);

-- ===================== result =====================
do $$
declare s jsonb;
begin
  select jsonb_build_object('total', count(*), 'passed', count(*) filter (where pass), 'failed', count(*) filter (where not pass),
         'failures', coalesce(jsonb_agg(jsonb_build_object('n', n, 'name', name, 'detail', detail) order by n) filter (where not pass), '[]'::jsonb),
         'all', jsonb_agg(jsonb_build_object('n', n, 'pass', pass) order by n)) into s from dp3_proof;
  raise exception 'PROOF_RESULT %', s::text;   -- aborts the transaction: nothing is ever committed
end $$;
