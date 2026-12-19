-- Run AFTER the migration text, in the SAME statement batch. Ends with RAISE EXCEPTION, so nothing is ever committed.
do $proof$
declare r uuid; d uuid; s uuid; rid uuid; res text := ''; j jsonb; n int; ps text; lp0 int; lp1 int; ok boolean;
begin
  select id into r from public.profiles order by created_at limit 1;
  select id into d from public.profiles where id <> r order by created_at limit 1;
  select id into s from public.profiles where id not in (r,d) order by created_at limit 1;
  if s is null then s := gen_random_uuid(); end if;
  select count(*) into lp0 from public.local_payouts;
  insert into public.ride_requests(rider_id,pickup,dropoff,pickup_at,price_mode,offer_amount,currency,status)
    values (r,'{"label":"a"}','{"label":"b"}',now()+interval '1 hour','offer',20000,'COP','open') returning id into rid;
  update public.ride_requests set status='booked',booked_driver_id=d,agreed_amount=20000,booked_at=now() where id=rid;
  res := res || format('rail/status after book: %s | ', (select payment_rail||'/'||payment_status from public.ride_requests where id=rid));
  insert into public.payment_methods(user_id,provider,method_type,handle) values (d,'paypal','paypal','https://paypal.me/juan'),(d,'zelle','zelle','juan@example.com'),(d,'nequi','nequi','3001234567');
  -- as rider
  perform set_config('request.jwt.claim.sub', r::text, true); perform set_config('request.jwt.claims', json_build_object('sub',r,'role','authenticated')::text, true);
  select count(*) into n from public.ride_direct_methods(rid); res := res || format('T1 rider sees %s methods (want 3) | ', n);
  begin perform public.ride_direct_payment_record(rid,'cash'); res := res || 'T2 rider record ALLOWED (BAD) | '; exception when others then res := res || 'T2 rider record denied ok | '; end;
  -- as stranger
  perform set_config('request.jwt.claim.sub', s::text, true); perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  begin perform * from public.ride_direct_methods(rid); res := res || 'T3 stranger methods ALLOWED (BAD) | '; exception when others then res := res || 'T3 stranger methods denied ok | '; end;
  res := res || format('T3b stranger get = %s (want null) | ', coalesce(public.ride_direct_payment_get(rid)::text,'null'));
  -- as driver, ride not started
  perform set_config('request.jwt.claim.sub', d::text, true); perform set_config('request.jwt.claims', json_build_object('sub',d,'role','authenticated')::text, true);
  begin perform public.ride_direct_payment_record(rid,'paypal'); res := res || 'T4 before start ALLOWED (BAD) | '; exception when others then res := res || 'T4 before start denied ok | '; end;
  update public.ride_requests set status='in_progress',started_at=now() where id=rid;
  begin perform public.ride_direct_payment_record(rid,'bitcoin'); res := res || 'T5 bad method ALLOWED (BAD) | '; exception when others then res := res || 'T5 bad method denied ok | '; end;
  j := public.ride_direct_payment_record(rid,'paypal'); res := res || format('T6 record = %s | ', j);
  j := public.ride_direct_payment_record(rid,'cash');   res := res || format('T7 second call keeps first method = %s (want paypal) | ', j->>'method');
  select count(*) into n from public.ride_direct_payments where ride_id=rid; res := res || format('T8 rows=%s (want 1) | ', n);
  select count(*) into n from public.ride_direct_payments where ride_id=rid and platform_fee=0 and amount=20000 and currency='COP'; res := res || format('T9 fee0/amount ok=%s | ', n);
  -- as rider read paid
  perform set_config('request.jwt.claim.sub', r::text, true); perform set_config('request.jwt.claims', json_build_object('sub',r,'role','authenticated')::text, true);
  res := res || format('T10 rider get method=%s | ', public.ride_direct_payment_get(rid)->>'method');
  -- no direct writes by authenticated
  begin set local role authenticated; insert into public.ride_direct_payments(ride_id,driver_id,rider_id,method,amount,currency) values (rid,d,r,'cash',1,'COP'); res := res || 'T11 direct insert ALLOWED (BAD) | '; exception when others then res := res || 'T11 direct insert denied ok | '; end;
  reset role;
  select payment_status into ps from public.ride_requests where id=rid; res := res || format('T12 ride payment_status still %s (want none) | ', ps);
  select count(*) into lp1 from public.local_payouts; res := res || format('T13 local_payouts delta=%s (want 0) | ', lp1-lp0);
  raise exception 'PROOF_RESULT: %', res;
end $proof$;
