-- Run the privacy migration then this block (one session, raises at the end). Fixtures: rider R, booked driver D, other driver X, one booked ride.
do $p$
declare r uuid; d uuid; x uuid; rid uuid; res jsonb := '{}'; v jsonb; ok boolean;
begin
  select id into r from public.profiles order by id limit 1 offset 0; select id into d from public.profiles order by id limit 1 offset 1; select id into x from public.profiles order by id limit 1 offset 2;
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,status,booked_driver_id,agreed_amount,payment_status,paid_amount,platform_fee,driver_amount,payout_status,fee_rate)
    values (r,'{}','{}',now(),'offer',100,'booked',d,100,'paid',100,20,80,'pending',0.2) returning id into rid;
  -- RIDER session
  perform set_config('request.jwt.claim.sub', r::text, true); set local role authenticated;
  begin perform driver_amount from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('rider_cannot_read_driver_amount', ok);
  begin perform platform_fee from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('rider_cannot_read_platform_fee', ok);
  begin perform fee_rate from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('rider_cannot_read_fee_rate', ok);
  res := res || jsonb_build_object('rider_loads_own_ride', (select count(*) from public.ride_requests where id=rid), 'rider_money', public.ride_money_for_rider(rid), 'rider_driver_fn_null', public.ride_money_for_driver(rid));
  reset role;
  -- DRIVER session
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  begin perform offer_amount from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('driver_cannot_read_offer_amount', ok);
  begin perform agreed_amount from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('driver_cannot_read_agreed_amount', ok);
  begin perform paid_amount from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('driver_cannot_read_paid_amount', ok);
  begin perform fee_rate from public.ride_requests where id=rid; ok:=false; exception when insufficient_privilege then ok:=true; end;
  res := res || jsonb_build_object('driver_cannot_read_fee_rate', ok);
  res := res || jsonb_build_object('driver_money', public.ride_money_for_driver(rid), 'driver_rider_fn_null', public.ride_money_for_rider(rid));
  reset role;
  -- OTHER driver
  perform set_config('request.jwt.claim.sub', x::text, true); set local role authenticated;
  res := res || jsonb_build_object('other_driver_fns_null', jsonb_build_array(public.ride_money_for_driver(rid), public.ride_money_for_rider(rid)));
  reset role;
  perform set_config('request.jwt.claim.sub', r::text, true);
  res := res || jsonb_build_object('batch_rider', public.ride_money_for_me(array[rid]));
  perform set_config('request.jwt.claim.sub', d::text, true);
  res := res || jsonb_build_object('batch_driver', public.ride_money_for_me(array[rid]));
  perform set_config('request.jwt.claim.sub', x::text, true);
  res := res || jsonb_build_object('batch_other', public.ride_money_for_me(array[rid]));
  raise exception 'PROOF_RESULT %', res::text;
end $p$;
