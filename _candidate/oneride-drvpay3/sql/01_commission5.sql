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
