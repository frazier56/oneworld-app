-- OneRide commission2 proof. Run the migration statements (minus oneride_wompi_paid) and this DO block in ONE execute_sql call; it ends with a raised exception so everything rolls back; the result is in the error text. NOT RUN (tool confirmation blocked).
do $proof$
declare
  p uuid[]; res jsonb := '{}'; rid uuid; i int; r numeric; da numeric; pa numeric;
  d1 uuid; d2 uuid; d3 uuid; d4 uuid; d5 uuid; rider uuid;
  base timestamptz;
begin
  select array_agg(id) into p from (select id from public.profiles order by id limit 6) x;
  d1:=p[1]; d2:=p[2]; d3:=p[3]; d4:=p[4]; d5:=p[5]; rider:=p[6];
  -- helper: one completed ride. kind: card|wompi|direct|unpaid|refunded|cancelled
  create temp table _mk(label text, ride uuid, rate numeric, drv numeric, fee numeric, rail text, ps text) on commit drop;
  create or replace function pg_temp.mk(p_label text, p_driver uuid, p_rider uuid, p_at timestamptz, p_kind text) returns void language plpgsql as $f$
  declare v uuid; rr public.ride_requests;
  begin
    if p_kind = 'cancelled' then
      insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,cancelled_at)
        values (p_rider,'{}','{}',p_at,'offer',100,'cancelled',p_at) returning id into v;
    else
      insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,booked_at,started_at)
        values (p_rider,'{}','{}',p_at,'offer',100,'in_progress',p_driver,100,p_at - interval '30 minutes',p_at - interval '20 minutes') returning id into v;
      if p_kind in ('card','wompi') then
        update public.ride_requests set payment_rail=p_kind, payment_status='paid', paid_amount=100, paid_at=p_at - interval '5 minutes', payout_status='pending' where id=v;
      elsif p_kind = 'direct' then
        update public.ride_requests set payment_rail='direct' where id=v;
      elsif p_kind = 'refunded' then
        update public.ride_requests set payment_rail='card', payment_status='refunded', paid_amount=100, refunded_at=p_at - interval '1 minutes', payout_status='pending' where id=v;
      end if;
      update public.ride_requests set status='completed', completed_at=p_at where id=v;
    end if;
    select * into rr from public.ride_requests where id=v;
    insert into _mk values (p_label, v, rr.fee_rate, rr.driver_amount, rr.platform_fee, rr.payment_rail, rr.payment_status);
  end $f$;

  -- A: five paid card rides then sixth (all in Nov 2026 Bogota)
  for i in 1..6 loop perform pg_temp.mk('A'||i, d1, rider, timestamptz '2026-11-10 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  -- B: only paid platform rides count. 3 paid, then direct, refunded, unpaid-completed, cancelled -> next must still be 0.20
  for i in 1..3 loop perform pg_temp.mk('B'||i, d2, rider, timestamptz '2026-11-10 15:00:00+00' + (i||' hours')::interval, case when i=2 then 'wompi' else 'card' end); end loop;
  perform pg_temp.mk('B_direct', d2, rider, '2026-11-10 20:00:00+00', 'direct');
  perform pg_temp.mk('B_refunded', d2, rider, '2026-11-10 21:00:00+00', 'refunded');
  perform pg_temp.mk('B_unpaid', d2, rider, '2026-11-10 22:00:00+00', 'unpaid');
  perform pg_temp.mk('B_cancelled', d2, rider, '2026-11-10 23:00:00+00', 'cancelled');
  perform pg_temp.mk('B_next_expect_020', d2, rider, '2026-11-11 15:00:00+00', 'card');
  perform pg_temp.mk('B_next2', d2, rider, '2026-11-11 16:00:00+00', 'card');
  perform pg_temp.mk('B_next3_expect_010', d2, rider, '2026-11-11 17:00:00+00', 'card');   -- paid so far: 3 + 2 = 5 -> this is the sixth paid
  -- D: Bogota month boundary. 5 paid in November, sixth at 2026-12-01 04:59:59Z (Nov 30 23:59:59 Bogota) -> 0.10, seventh at 05:00:00Z (Dec 1 00:00:00 Bogota) -> 0.20
  for i in 1..5 loop perform pg_temp.mk('D'||i, d4, rider, timestamptz '2026-11-20 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  perform pg_temp.mk('D6_nov30_2359_expect_010', d4, rider, '2026-12-01 04:59:59+00', 'card');
  perform pg_temp.mk('D7_dec01_0000_expect_020', d4, rider, '2026-12-01 05:00:00+00', 'card');
  -- E: legacy completed ride with null fee_rate (insert as completed directly; trigger does not fire on insert), driver d1 already has 6 paid rides
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,booked_at,started_at,completed_at)
    values (rider,'{}','{}','2026-11-25 10:00:00+00','offer',100,'completed',d1,100,'2026-11-25 09:30:00+00','2026-11-25 09:40:00+00','2026-11-25 10:00:00+00') returning id into rid;
  res := res || jsonb_build_object('E_legacy_null_rate_returns', public.oneride_ride_fee_rate(rid), 'E_stored_fee_rate_is_null', (select fee_rate is null from public.ride_requests where id=rid));
  -- F: my_fee_rate as a driver: current month (Dec 2026 now). d5 gets 5 paid rides dated Dec 2-6; d3 gets 2.
  for i in 1..5 loop perform pg_temp.mk('F'||i, d5, rider, timestamptz '2026-12-02 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  for i in 1..2 loop perform pg_temp.mk('G'||i, d3, rider, timestamptz '2026-12-02 15:00:00+00' + (i||' hours')::interval, 'card'); end loop;
  perform set_config('request.jwt.claim.sub', d5::text, true);
  res := res || jsonb_build_object('F_driver5_my_fee_rate', public.oneride_my_fee_rate());
  perform set_config('request.jwt.claim.sub', d3::text, true);
  res := res || jsonb_build_object('F_driver3_my_fee_rate', public.oneride_my_fee_rate());
  res := res || jsonb_build_object('rows', (select jsonb_agg(jsonb_build_object('l',label,'rate',rate,'drv',drv,'fee',fee,'rail',rail,'ps',ps) order by label) from _mk));
  raise exception 'PROOF_RESULT %', res::text;
end $proof$;
