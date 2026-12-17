-- OneRide commission4 proof (rider id passed explicitly to the helper; adds the terminal-payout cases). Run the v3 migration text (everything except oneride_wompi_paid) and this DO block in ONE execute_sql call.
-- It ends with a raised exception so everything rolls back; the result JSON is in the error text. Expected values are in the 'expect' keys.
do $proof$
declare
  p uuid[]; res jsonb := '{}'; rid uuid; rid2 uuid; i int; rider uuid; d1 uuid; d2 uuid; d3 uuid; d4 uuid; rr public.ride_requests; rr2 public.ride_requests; x numeric;
begin
  select array_agg(id) into p from (select id from public.profiles order by id limit 6) q;
  d1:=p[1]; d2:=p[2]; d3:=p[3]; d4:=p[4]; rider:=p[5];
  create or replace function pg_temp.mk(p_rider uuid, p_driver uuid, p_at timestamptz, p_kind text, p_amount numeric default 100) returns uuid language plpgsql as $f$
  declare v uuid;
  begin
    insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,booked_at,started_at)
      values (p_rider,'{}','{}',p_at,'offer',p_amount,'in_progress',p_driver,p_amount,p_at - interval '30 minutes',p_at - interval '20 minutes') returning id into v;
    if p_kind = 'card' then
      update public.ride_requests set payment_rail='card', payment_status='paid', paid_amount=p_amount, paid_at=p_at - interval '5 minutes', payout_status='pending' where id=v;
    end if;
    update public.ride_requests set status='completed', completed_at=p_at where id=v;
    return v;
  end $f$;

  -- 1 TIE: d1 has four paid completions, then two paid rides complete at the SAME instant (sequential here; the advisory lock makes real concurrent sessions follow the same order)
  for i in 1..4 loop perform pg_temp.mk(rider, d1, timestamptz '2026-12-03 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  rid := pg_temp.mk(rider, d1, '2026-12-04 15:00:00+00', 'card');
  rid2 := pg_temp.mk(rider, d1, '2026-12-04 15:00:00+00', 'card');
  select * into rr from public.ride_requests where id=rid; select * into rr2 from public.ride_requests where id=rid2;
  res := res || jsonb_build_object('tie_fifth_rate', rr.fee_rate, 'tie_fifth_expect', 0.20, 'tie_sixth_rate', rr2.fee_rate, 'tie_sixth_expect', 0.10,
        'tie_sixth_split', jsonb_build_array(rr2.platform_fee, rr2.driver_amount), 'tie_sixth_split_expect', jsonb_build_array(10.00, 90.00));
  -- retry: touching the completed rows again never changes the frozen tier
  update public.ride_requests set completed_at = completed_at where id in (rid, rid2);
  update public.ride_requests set payment_status = payment_status where id in (rid, rid2);
  select * into rr from public.ride_requests where id=rid; select * into rr2 from public.ride_requests where id=rid2;
  res := res || jsonb_build_object('tie_retry_rates', jsonb_build_array(rr.fee_rate, rr2.fee_rate), 'tie_retry_expect', jsonb_build_array(0.20, 0.10));
  -- skew: a ride whose completed_at is EARLIER than an already committed one still counts those (sixth -> 0.10 after the two above = seventh)
  rid := pg_temp.mk(rider, d1, '2026-12-04 14:00:00+00', 'card');
  res := res || jsonb_build_object('skew_seventh_rate', (select fee_rate from public.ride_requests where id=rid), 'skew_expect', 0.10);

  -- 2 STALE STAGED WRITE: d2 has five paid completions; next ride completes UNPAID (frozen 0.10), then an old quote-rate card write arrives (20.01 / 80.04 on 100.05)
  for i in 1..5 loop perform pg_temp.mk(rider, d2, timestamptz '2026-12-03 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  rid := pg_temp.mk(rider, d2, '2026-12-05 15:00:00+00', 'direct', 100.05);
  update public.ride_requests set payment_rail='card', payment_status='paid', paid_amount=100.05, platform_fee=20.01, driver_amount=80.04, fee_rate=0.2000, payout_status='pending' where id=rid;
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('stale_rate', rr.fee_rate, 'stale_expect_rate', 0.10, 'stale_split', jsonb_build_array(rr.platform_fee, rr.driver_amount), 'stale_expect_split', jsonb_build_array(10.01, 90.04));
  -- a transferred payout is never rewritten
  update public.ride_requests set payout_status='transferred' where id=rid;
  update public.ride_requests set platform_fee=1, driver_amount=2 where id=rid;  -- v4: pinned, stays 10.01 / 90.04
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('transferred_untouched', jsonb_build_array(rr.platform_fee, rr.driver_amount), 'transferred_expect', jsonb_build_array(10.01, 90.04));

  -- 5 TERMINAL PAYOUT (Max HOLD item 1): d4 ride at 10% split 10.01/90.04 on 100.05, payout transferred. Then (a) an amount-only stale write 20.01/80.04, (b) a late card write that sets payout_status back to pending: both must leave status + amounts untouched.
  for i in 1..5 loop perform pg_temp.mk(rider, d4, timestamptz '2026-12-03 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  rid := pg_temp.mk(rider, d4, '2026-12-07 15:00:00+00', 'card', 100.05);
  update public.ride_requests set payout_status='transferred' where id=rid;
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('term_before', jsonb_build_array(rr.fee_rate, rr.platform_fee, rr.driver_amount, rr.payout_status), 'term_before_expect', jsonb_build_array(0.10, 10.01, 90.04, 'transferred'));
  update public.ride_requests set platform_fee=20.01, driver_amount=80.04 where id=rid;
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('term_amount_only', jsonb_build_array(rr.fee_rate, rr.platform_fee, rr.driver_amount, rr.payout_status), 'term_amount_only_expect', jsonb_build_array(0.10, 10.01, 90.04, 'transferred'));
  update public.ride_requests set payment_rail='card', payment_status='paid', paid_amount=100.05, platform_fee=20.01, driver_amount=80.04, fee_rate=0.2000, payout_status='pending' where id=rid;
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('term_late_card', jsonb_build_array(rr.fee_rate, rr.platform_fee, rr.driver_amount, rr.payout_status), 'term_late_card_expect', jsonb_build_array(0.10, 10.01, 90.04, 'transferred'));
  -- a refund write (payment_status/refunded_at) is NOT blocked
  update public.ride_requests set payment_status='refunded', refunded_at=now() where id=rid;
  res := res || jsonb_build_object('term_refund_allowed', (select payment_status from public.ride_requests where id=rid), 'term_refund_expect', 'refunded');

  -- 4 OPEN OFFER PAYOUT (before the forced failure below): rider offer 100; d2 (five paid this month, invited) -> 90.00; d4 (not invited) -> null; signed out -> null; only a number comes back
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status) values (rider,'{}','{}','2026-12-20 15:00:00+00','offer',100,'open') returning id into rid;
  insert into public.ride_request_drivers(request_id, driver_id, state) values (rid, d2, 'sent');
  perform set_config('request.jwt.claim.sub', d2::text, true);
  res := res || jsonb_build_object('open_payout_invited_d2', public.oneride_open_offer_payout(rid), 'open_payout_expect', 90.00);
  perform set_config('request.jwt.claim.sub', d4::text, true);
  res := res || jsonb_build_object('open_payout_not_invited', public.oneride_open_offer_payout(rid), 'not_invited_expect', null);
  perform set_config('request.jwt.claim.sub', '', true);
  res := res || jsonb_build_object('open_payout_signed_out', public.oneride_open_offer_payout(rid), 'signed_out_expect', null);

  -- 3 FALLBACK: make the rate function fail inside this transaction, complete a paid ride at 100.05 for d3 -> row 0.20 with 20.01/80.04 and an alert carrying the same numbers
  create or replace function public.oneride_fee_rate_for(p_driver uuid, p_as_of timestamptz default now(), p_exclude uuid default null) returns numeric language plpgsql as $g$ begin raise exception 'forced'; end $g$;
  rid := pg_temp.mk(rider, d3, '2026-12-06 15:00:00+00', 'card', 100.05);
  select * into rr from public.ride_requests where id=rid;
  res := res || jsonb_build_object('fallback_row', jsonb_build_array(rr.fee_rate, rr.platform_fee, rr.driver_amount), 'fallback_expect', jsonb_build_array(0.20, 20.01, 80.04),
        'fallback_alert', (select context from public.ops_alerts where code='fee_freeze_failed' and context->>'ride' = rid::text order by created_at desc limit 1));

  raise exception 'PROOF_RESULT %', res::text;
end $proof$;
