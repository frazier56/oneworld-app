-- Proof for the start PIN migration. Run AFTER 20261218150000_oneride_start_pin.sql in ONE session; it raises PROOF_RESULT at the end,
-- so everything it inserts is rolled back. Fixtures: rider R, booked driver D, stranger X; rides near lat 6.2442, lng -75.5812 (Medellin).
do $p$
declare r uuid := gen_random_uuid(); d uuid := gen_random_uuid(); x uuid := gen_random_uuid();
        rid1 uuid; rid2 uuid; rid3 uuid; rid4 uuid; rid5 uuid; res jsonb := '{}'; v text; j jsonb; pin1 text; bad text; msg text; n int; ok boolean;
begin
  insert into public.profiles(id) values (r),(d),(x);
  insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,payment_status,driver_arrived_at,pickup) values
    (r,d,'booked','card','paid',now(),'{"lat":6.2442,"lng":-75.5812}') returning id into rid1;
  insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,payment_status,driver_arrived_at,pickup) values
    (r,d,'booked','card','paid',null,'{"lat":6.2442,"lng":-75.5812}') returning id into rid2;      -- not arrived
  insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,payment_status,driver_arrived_at,pickup) values
    (r,d,'booked','card','pending',now(),'{"lat":6.2442,"lng":-75.5812}') returning id into rid3;   -- not paid
  insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,payment_status,driver_arrived_at,pickup) values
    (r,d,'booked','card','paid',now(),'{"lat":6.2442,"lng":-75.5812}') returning id into rid4;      -- "booked before the migration": no PIN row
  insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,payment_status,driver_arrived_at,pickup) values
    (r,d,'booked','card','paid',now(),'{"lat":6.2442,"lng":-75.5812}') returning id into rid5;      -- geofence ride
  res := res || jsonb_build_object('pre_migration_ride_has_no_pin_row', (select count(*) from public.ride_start_pins where ride_id = rid4) = 0);

  -- ===== RIDER session
  perform set_config('request.jwt.claim.sub', r::text, true); set local role authenticated;
  j := public.ride_my_start_pin(rid1); pin1 := j->>'pin';
  res := res || jsonb_build_object('rider_reads_4_digit_pin', pin1 ~ '^[0-9]{4}$', 'rider_pin_stable', (public.ride_my_start_pin(rid1)->>'pin') = pin1,
                                   'rider_status_booked', j->>'status' = 'booked');
  begin perform * from public.ride_start_pins; ok := false; exception when insufficient_privilege then ok := true; end;
  res := res || jsonb_build_object('rider_no_direct_table_read', ok);
  begin perform public.ride_start(rid1, 6.2442, -75.5812, false, pin1); ok := false; exception when others then ok := sqlerrm = 'not your ride'; end;
  res := res || jsonb_build_object('rider_cannot_start_ride', ok);
  begin perform public.ride_start_pin_ensure(rid1); ok := false; exception when insufficient_privilege then ok := true; end;
  res := res || jsonb_build_object('rider_cannot_call_internal_ensure', ok);
  reset role;

  -- ===== STRANGER and DRIVER cannot read the PIN
  perform set_config('request.jwt.claim.sub', x::text, true); set local role authenticated;
  begin perform public.ride_my_start_pin(rid1); ok := false; exception when others then ok := sqlerrm = 'not your ride'; end;
  res := res || jsonb_build_object('stranger_cannot_read_pin', ok);
  reset role;
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  begin perform public.ride_my_start_pin(rid1); ok := false; exception when others then ok := sqlerrm = 'not your ride'; end;
  res := res || jsonb_build_object('driver_cannot_read_pin_via_rider_fn', ok);
  begin perform * from public.ride_start_pins; ok := false; exception when insufficient_privilege then ok := true; end;
  res := res || jsonb_build_object('driver_no_direct_table_read', ok);

  -- ===== DRIVER: order of checks (PIN is checked only after booked/paid/arrived) and attempts untouched by earlier failures
  begin perform public.ride_start(rid2, 6.2442, -75.5812, false, '0000'); ok := false; exception when others then ok := sqlerrm like '%arrived first%'; end;
  res := res || jsonb_build_object('not_arrived_checked_before_pin', ok);
  begin perform public.ride_start(rid3, 6.2442, -75.5812, false, '0000'); ok := false; exception when others then ok := sqlerrm like '%not paid%'; end;
  res := res || jsonb_build_object('not_paid_checked_before_pin', ok);

  -- ===== DRIVER: PIN required, bad format, wrong x4 + lock
  begin perform public.ride_start(rid1, 6.2442, -75.5812, false); ok := false; exception when others then ok := sqlerrm = 'start pin required'; end;
  res := res || jsonb_build_object('no_pin_raises_required', ok);
  begin perform public.ride_start(rid1, 6.2442, -75.5812, false, 'abcd'); ok := false; exception when others then ok := sqlerrm = 'start pin required'; end;
  res := res || jsonb_build_object('bad_format_raises_required', ok);
  bad := case when pin1 = '1234' then '4321' else '1234' end;
  res := res || jsonb_build_object('wrong1', public.ride_start(rid1, 6.2442, -75.5812, false, bad),
                                   'wrong2', public.ride_start(rid1, 6.2442, -75.5812, false, bad),
                                   'wrong3', public.ride_start(rid1, 6.2442, -75.5812, false, bad),
                                   'wrong4', public.ride_start(rid1, 6.2442, -75.5812, false, bad),
                                   'wrong5', public.ride_start(rid1, 6.2442, -75.5812, false, bad));
  res := res || jsonb_build_object('ride_still_booked_after_wrongs', (select status from public.ride_requests where id = rid1) = 'booked');
  begin perform public.ride_start(rid1, 6.2442, -75.5812, false, pin1); ok := false; exception when others then ok := sqlerrm like 'start pin locked for % minutes'; end;
  res := res || jsonb_build_object('right_pin_refused_while_locked', ok);
  reset role;
  update public.ride_start_pins set locked_until = now() - interval '1 minute' where ride_id = rid1;   -- simulate the 15 minutes passing
  res := res || jsonb_build_object('attempts_reset_after_lock', (select attempts from public.ride_start_pins where ride_id = rid1) = 0,
                                   'lock_count_1', (select lock_count from public.ride_start_pins where ride_id = rid1) = 1);
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  res := res || jsonb_build_object('right_pin_starts_after_lock', public.ride_start(rid1, 6.2442, -75.5812, false, pin1));
  res := res || jsonb_build_object('ride_in_progress', (select status from public.ride_requests where id = rid1) = 'in_progress');
  res := res || jsonb_build_object('repeat_start_idempotent_no_pin', public.ride_start(rid1, null, null, false));
  reset role;
  res := res || jsonb_build_object('pin_consumed', (select consumed_at is not null from public.ride_start_pins where ride_id = rid1),
                                   'started_event_rows', (select count(*) from public.ride_events where ride_id = rid1 and event = 'started'));
  perform set_config('request.jwt.claim.sub', r::text, true); set local role authenticated;
  res := res || jsonb_build_object('rider_pin_null_after_start', (public.ride_my_start_pin(rid1)->>'pin') is null);
  reset role;

  -- ===== rides booked before the migration: lazy row, same PIN seen by rider and required of driver
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  begin perform public.ride_start(rid4, 6.2442, -75.5812, false); ok := false; exception when others then ok := sqlerrm = 'start pin required'; end;
  reset role;
  -- the raise rolls back the lazily inserted row (nothing to persist: no attempt happened); the row is persisted when the RIDER opens the ride
  res := res || jsonb_build_object('driver_tap_without_pin_raises_required_and_persists_nothing', ok and (select count(*) from public.ride_start_pins where ride_id = rid4) = 0);
  perform set_config('request.jwt.claim.sub', r::text, true); set local role authenticated;
  v := public.ride_my_start_pin(rid4)->>'pin';
  reset role;
  res := res || jsonb_build_object('rider_open_persists_lazy_pin_row', v = (select pin from public.ride_start_pins where ride_id = rid4) and (select count(*) from public.ride_start_pins where ride_id = rid4) = 1);
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  res := res || jsonb_build_object('pre_migration_ride_starts_with_pin', public.ride_start(rid4, 6.2442, -75.5812, false, v));
  reset role;

  -- ===== geofence still enforced after a right PIN (and override still records)
  perform set_config('request.jwt.claim.sub', r::text, true); set local role authenticated;
  v := public.ride_my_start_pin(rid5)->>'pin';
  reset role;
  perform set_config('request.jwt.claim.sub', d::text, true); set local role authenticated;
  begin perform public.ride_start(rid5, 6.30, -75.60, false, v); ok := false; exception when others then ok := sqlerrm like 'too far from pickup%'; end;
  res := res || jsonb_build_object('geofence_enforced_after_right_pin', ok, 'ride5_still_booked', (select status from public.ride_requests where id = rid5) = 'booked');
  res := res || jsonb_build_object('override_start_records', public.ride_start(rid5, 6.30, -75.60, true, v));
  reset role;
  res := res || jsonb_build_object('override_flag_recorded', (select start_override from public.ride_requests where id = rid5));

  -- ===== grants
  res := res || jsonb_build_object(
    'anon_cannot_execute_ride_start', not has_function_privilege('anon','public.ride_start(uuid,double precision,double precision,boolean,text)','execute'),
    'authenticated_can_execute_ride_start', has_function_privilege('authenticated','public.ride_start(uuid,double precision,double precision,boolean,text)','execute'),
    'old_4_arg_signature_gone', to_regprocedure('public.ride_start(uuid,double precision,double precision,boolean)') is null,
    'authenticated_can_execute_my_pin', has_function_privilege('authenticated','public.ride_my_start_pin(uuid)','execute'),
    'anon_cannot_execute_my_pin', not has_function_privilege('anon','public.ride_my_start_pin(uuid)','execute'),
    'table_rls_on', (select relrowsecurity from pg_class where relname = 'ride_start_pins'),
    'table_no_authenticated_grant', not has_table_privilege('authenticated','public.ride_start_pins','select'));
  raise exception 'PROOF_RESULT %', res::text;
end $p$;
