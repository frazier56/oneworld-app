-- OneRide commission5 proof: protected-state machine matrix (Max HOLD commission4, refund undone by a late card write).
-- Run the v5 migration text (everything except oneride_wompi_paid) and this DO block in ONE session. It raises at the end so everything rolls back;
-- the JSON in the error text has 'all_ok' and the list of failures. Rows are INSERTED directly in each OLD state, then each stale/late write is applied and the tuple compared.
do $proof$
declare
  rider uuid; drv uuid; res jsonb := '[]'; bad jsonb := '[]'; n int := 0; nbad int := 0;
  st text; w text; rid uuid; before_t jsonb; after_t jsonb; k int;
  states text[] := array['refunded_transferred','refunded_pending','refund_failed','cancelled_failed','transferred','transferring'];
  writes text[] := array['amount_only','status_paid','late_card','payout_pending','refund_clear_late_card','late_card_clear_refund'];
begin
  select id into rider from public.profiles order by id limit 1 offset 0;
  select id into drv   from public.profiles order by id limit 1 offset 1;
  create or replace function pg_temp.tup(p uuid) returns jsonb language sql as $f$
    select jsonb_build_array(payment_status, refunded_at is not null, paid_amount, platform_fee, driver_amount, fee_rate, payout_status, status) from public.ride_requests where id = p $f$;
  create or replace function pg_temp.mk(p_state text) returns uuid language plpgsql as $f$
  declare v uuid; rider uuid := (select id from public.profiles order by id limit 1 offset 0); drv uuid := (select id from public.profiles order by id limit 1 offset 1);
  begin
    -- insert directly in the OLD state (no UPDATE trigger fires on insert): a 100.05 ride at the 10 percent tier, split 10.01 / 90.04
    insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,completed_at,
                                     payment_rail,payment_status,paid_amount,platform_fee,driver_amount,fee_rate,payout_status,refunded_at)
    values (rider,'{}','{}',now(),'offer',100.05,
            case when p_state = 'cancelled_failed' then 'cancelled' else 'completed' end, drv, 100.05, now() - interval '1 hour',
            'card', case p_state when 'refunded_transferred' then 'refunded' when 'refunded_pending' then 'refunded' when 'refund_failed' then 'refund_failed' else 'paid' end,
            case when p_state = 'cancelled_failed' then 100.05 else 100.05 end,
            case when p_state = 'cancelled_failed' then 0 else 10.01 end, case when p_state = 'cancelled_failed' then 0 else 90.04 end, 0.10,
            case p_state when 'refunded_transferred' then 'transferred' when 'refunded_pending' then 'pending' when 'refund_failed' then 'transferred'
                         when 'cancelled_failed' then 'failed' when 'transferred' then 'transferred' when 'transferring' then 'transferring' end,
            case when p_state like 'refunded%' then now() - interval '10 minutes' else null end)
    returning id into v;
    return v;
  end $f$;
  create or replace function pg_temp.apply_w(p uuid, p_w text) returns void language plpgsql as $f$
  begin
    if p_w = 'amount_only' then update public.ride_requests set platform_fee = 20.01, driver_amount = 80.04 where id = p;
    elsif p_w = 'status_paid' then update public.ride_requests set payment_status = 'paid' where id = p;
    elsif p_w = 'late_card' then update public.ride_requests set payment_rail='card', payment_status='paid', paid_amount=100.05, platform_fee=20.01, driver_amount=80.04, fee_rate=0.2000, payout_status='pending' where id = p;
    elsif p_w = 'payout_pending' then update public.ride_requests set payout_status = 'pending' where id = p;
    elsif p_w = 'refund_clear_late_card' then update public.ride_requests set refunded_at = null, payment_status = 'paid' where id = p;
    elsif p_w = 'late_card_clear_refund' then update public.ride_requests set payment_rail='card', payment_status='paid', paid_amount=100.05, platform_fee=20.01, driver_amount=80.04, fee_rate=0.2000, payout_status='pending', refunded_at = null where id = p;
    end if;
  end $f$;
  create or replace function pg_temp.chk(p_name text, p_ok boolean, p_detail jsonb) returns void language plpgsql as $f$
  begin perform set_config('proof.n', (coalesce(nullif(current_setting('proof.n', true),''),'0')::int + 1)::text, true);
        if not p_ok then perform set_config('proof.bad', (coalesce(nullif(current_setting('proof.bad', true),''),'[]')::jsonb || jsonb_build_array(jsonb_build_object('case', p_name, 'detail', p_detail)))::text, true); end if; end $f$;

  -- A. MATRIX: every protected OLD state x every stale/late write: the money tuple must not move
  foreach st in array states loop
    foreach w in array writes loop
      rid := pg_temp.mk(st);
      before_t := pg_temp.tup(rid);
      perform pg_temp.apply_w(rid, w);
      after_t := pg_temp.tup(rid);
      -- the refund timestamp can never be cleared; every other element must equal the before tuple
      perform pg_temp.chk(st || ' x ' || w, before_t = after_t, jsonb_build_object('before', before_t, 'after', after_t));
    end loop;
  end loop;

  -- B. BOTH ORDERS: late write first, then the legitimate refund; and refund first, then the late write
  for k in 1..2 loop
    foreach st in array array['transferred','transferring'] loop
      rid := pg_temp.mk(st);
      if k = 1 then
        perform pg_temp.apply_w(rid, 'late_card');
        update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
        after_t := pg_temp.tup(rid);
        perform pg_temp.chk('order late_card then refund on ' || st, after_t->>0 = 'refunded' and (after_t->>1)::boolean and after_t->>6 = st, after_t);
      else
        update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
        before_t := pg_temp.tup(rid);
        perform pg_temp.apply_w(rid, 'late_card');
        after_t := pg_temp.tup(rid);
        perform pg_temp.chk('order refund then late_card on ' || st, before_t = after_t and after_t->>0 = 'refunded', jsonb_build_object('before', before_t, 'after', after_t));
      end if;
    end loop;
  end loop;

  -- C. MAX'S EXACT CASE: paid + payout PENDING (nothing transferred yet), legitimate refund recorded, then a late card write must not restore paid
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,completed_at,payment_rail,payment_status,paid_amount,platform_fee,driver_amount,fee_rate,payout_status)
    values (rider,'{}','{}',now(),'offer',100.05,'completed',drv,100.05,now(),'card','paid',100.05,10.01,90.04,0.10,'pending') returning id into rid;
  update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  before_t := pg_temp.tup(rid);
  perform pg_temp.apply_w(rid, 'late_card');
  after_t := pg_temp.tup(rid);
  perform pg_temp.chk('max_case refund then late card (payout pending)', before_t = after_t and after_t->>0 = 'refunded' and (after_t->>1)::boolean, jsonb_build_object('before', before_t, 'after', after_t));

  -- D. NORMAL CONTROLS STILL WORK
  rid := pg_temp.mk('transferred'); update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  perform pg_temp.chk('refund of a transferred ride allowed', pg_temp.tup(rid)->>0 = 'refunded', pg_temp.tup(rid));
  rid := pg_temp.mk('refund_failed'); update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  perform pg_temp.chk('refund_failed -> refunded (retry) allowed', pg_temp.tup(rid)->>0 = 'refunded' and (pg_temp.tup(rid)->>1)::boolean, pg_temp.tup(rid));
  rid := pg_temp.mk('cancelled_failed'); update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  perform pg_temp.chk('cancelled+failed refund allowed', pg_temp.tup(rid)->>0 = 'refunded', pg_temp.tup(rid));
  rid := pg_temp.mk('transferring'); update public.ride_requests set payout_status = 'transferred' where id = rid;
  perform pg_temp.chk('worker transferring -> transferred allowed', pg_temp.tup(rid)->>6 = 'transferred', pg_temp.tup(rid));
  rid := pg_temp.mk('transferring'); update public.ride_requests set payout_status = 'failed' where id = rid;
  perform pg_temp.chk('worker transferring -> failed allowed', pg_temp.tup(rid)->>6 = 'failed', pg_temp.tup(rid));
  -- a failed payout on a NORMAL (not cancelled) ride stays retryable: failed -> pending
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,completed_at,payment_rail,payment_status,paid_amount,platform_fee,driver_amount,fee_rate,payout_status)
    values (rider,'{}','{}',now(),'offer',100.05,'completed',drv,100.05,now(),'card','paid',100.05,10.01,90.04,0.10,'failed') returning id into rid;
  update public.ride_requests set payout_status = 'pending' where id = rid;
  perform pg_temp.chk('failed -> pending retry on a normal ride allowed', pg_temp.tup(rid)->>6 = 'pending', pg_temp.tup(rid));

  -- E. COHERENCE: a refund timestamp with a paid status cannot be written
  rid := pg_temp.mk('transferred');
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,completed_at,payment_rail,payment_status,paid_amount,platform_fee,driver_amount,fee_rate,payout_status)
    values (rider,'{}','{}',now(),'offer',100.05,'completed',drv,100.05,now(),'card','paid',100.05,10.01,90.04,0.10,'pending') returning id into rid;
  update public.ride_requests set payment_status = 'paid', refunded_at = now() where id = rid;
  perform pg_temp.chk('refunded_at + paid becomes refunded (never contradictory)', pg_temp.tup(rid)->>0 = 'refunded' and (pg_temp.tup(rid)->>1)::boolean, pg_temp.tup(rid));
  -- idempotent replay of the refund itself
  update public.ride_requests set payment_status = 'refunded', refunded_at = now() where id = rid;
  before_t := pg_temp.tup(rid); update public.ride_requests set payment_status = 'refunded', refunded_at = now() + interval '1 minute' where id = rid;
  perform pg_temp.chk('refund replay leaves the first timestamp (write-once)', before_t = pg_temp.tup(rid), pg_temp.tup(rid));

  n := coalesce(nullif(current_setting('proof.n', true),'0'),'0')::int;
  bad := coalesce(nullif(current_setting('proof.bad', true),''),'[]')::jsonb;
  raise exception 'PROOF_RESULT %', jsonb_build_object('checks', n, 'failures', jsonb_array_length(bad), 'all_ok', jsonb_array_length(bad) = 0, 'failed', bad)::text;
end $proof$;
