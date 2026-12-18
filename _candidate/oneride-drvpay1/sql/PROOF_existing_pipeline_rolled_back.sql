-- DRVPAY1 proof (18 Dec 2026): the EXISTING driver payout pipeline, end to end, in ONE rolled-back run.
-- Safe: the whole thing is a DO block that ends with RAISE EXCEPTION, so nothing can commit; the poke trigger
-- (the only thing that calls out over HTTP) is disabled inside the same transaction. Synthetic rides only.
-- STATUS: PREPARED, NOT RUN. The Supabase tool's confirmation prompt could not be shown and was auto-cancelled (18 Dec 2026, ~16:30 Bogota); nothing executed.
-- Run as: mcp__Supabase__execute_sql (postgres role). Result comes back inside the exception text "PROOF:{json}".
do $proof$
declare
  rider uuid; da uuid; db uuid; dc uuid;           -- rider, driver A (daily, has bank), driver B (immediate, has Nequi), driver C (no account)
  r1 uuid := gen_random_uuid(); r2 uuid := gen_random_uuid(); r3 uuid := gen_random_uuid(); r4 uuid := gen_random_uuid();
  r5 uuid := gen_random_uuid(); r6 uuid := gen_random_uuid(); r7 uuid := gen_random_uuid();
  out jsonb := '{}'::jsonb; n int; v jsonb; cut timestamptz; b uuid; rows int; amt bigint; ids uuid[];
  procedure_note text;
begin
  select array_agg(id) into ids from (select id from public.profiles order by created_at limit 4) s;
  rider := ids[1]; da := ids[2]; db := ids[3]; dc := ids[4];
  out := out || jsonb_build_object('users_distinct', (select count(distinct x) from unnest(ids) x) = 4);

  -- no HTTP from inside the proof
  alter table public.local_payouts disable trigger local_payout_poke;

  -- clean slate for the three drivers (rolled back)
  delete from payout_private.local_payout_accounts where user_id in (da, db, dc);
  delete from public.payout_preferences where user_id in (da, db, dc);
  insert into payout_private.local_payout_accounts (user_id, kind, bank_name, account_type, account_number, holder_name, holder_id_type, holder_id_number)
    values (da, 'bank', 'Bancolombia', 'ahorros', '12345678901', 'Driver A Test', 'CC', '1234567890');
  insert into payout_private.local_payout_accounts (user_id, kind, phone, holder_name, holder_id_type, holder_id_number)
    values (db, 'nequi', '3001234567', 'Driver B Test', 'CC', '2234567890');
  -- driver B chose "paid after each payment" (set_payout_daily(false) semantics); A and C keep the OneRide default (daily)
  insert into public.payout_preferences (user_id, daily, previous_daily) values (db, false, null);

  -- helper: build a booked, paid, wompi ride then finish it the real way
  -- ride 1 (driver A, 12,000.99 pesos owed -> must floor to 12,000), ride 2 (driver A, 8,000), ride 3 (driver B, 12,000),
  -- ride 4 (driver C, 12,000), ride 5 (driver A, cancelled ride, 3,000 cancel-fee share), ride 6 (driver A, paid by hand later)
  insert into public.ride_requests (id, rider_id, pickup, dropoff, pickup_at, price_mode, currency, status, booked_driver_id, agreed_amount, booked_at,
       payment_rail, payment_status, paid_at, paid_amount, platform_fee, driver_amount, payout_status)
  select x.id, rider, '{"label":"A"}'::jsonb, '{"label":"B"}'::jsonb, now(), 'quotes', 'COP', 'booked', x.drv, x.fare, now(),
         'wompi', 'paid', now(), x.fare, round(x.fare*0.2,2), x.owed, 'pending'
    from (values (r1, da, 15001.24::numeric, 12000.99::numeric), (r2, da, 10000::numeric, 8000::numeric), (r3, db, 15000::numeric, 12000::numeric),
                 (r4, dc, 15000::numeric, 12000::numeric), (r6, da, 15000::numeric, 12000::numeric)) x(id, drv, fare, owed);
  select count(*) into n from public.local_payouts;
  out := out || jsonb_build_object('S0_queue_empty_before_completion', n = 0);

  -- complete them the REAL way (the server function the app calls)
  update public.ride_requests set status='in_progress', started_at=now() where id in (r1,r2,r3,r4,r6);
  perform public.ride_complete_now(r1, 'driver_ended', da);
  perform public.ride_complete_now(r2, 'driver_ended', da);
  perform public.ride_complete_now(r3, 'driver_ended', db);
  perform public.ride_complete_now(r4, 'driver_ended', dc);
  perform public.ride_complete_now(r6, 'driver_ended', da);
  select count(*) into n from public.local_payouts where source='oneride' and source_ref in (r1,r2,r3,r4,r6);
  out := out || jsonb_build_object('S1_five_completed_five_queued', n = 5);
  select amount_minor into amt from public.local_payouts where source_ref = r1;
  out := out || jsonb_build_object('S9_floor_to_whole_pesos_1200000', amt = 1200000, 'S9_amount', amt);

  -- S2: complete again, touch the money columns again: still exactly one row per ride
  perform public.ride_complete_now(r1, 'driver_ended', da);
  update public.ride_requests set driver_amount = driver_amount, payout_status = payout_status, updated_at = now() where id in (r1,r2,r3);
  update public.ride_requests set driver_amount = 12000.99 where id = r1;
  select count(*) into n from public.local_payouts where source='oneride' and source_ref = r1;
  out := out || jsonb_build_object('S2_double_complete_still_one_row', n = 1);

  -- S7: a paid ride that is cancelled owes the driver only the cancel-fee share
  insert into public.ride_requests (id, rider_id, pickup, dropoff, pickup_at, price_mode, currency, status, booked_driver_id, agreed_amount, booked_at,
       payment_rail, payment_status, paid_at, paid_amount, platform_fee, driver_amount, payout_status, cancelled_by, cancelled_at)
  values (r5, rider, '{"label":"A"}', '{"label":"B"}', now(), 'quotes', 'COP', 'cancelled', da, 15000, now(),
       'wompi', 'paid', now(), 15000, 7000, 3000, 'pending', rider, now());
  select amount_minor into amt from public.local_payouts where source_ref = r5;
  out := out || jsonb_build_object('S7_cancelled_share_queued_300000', amt = 300000);

  -- S5/S8 prep: driver A's third ride was paid by hand BEFORE the cutoff
  update public.ride_requests set payout_status = 'transferred', payout_at = now() where id = r6;

  -- make every row owed "before the cutoff" and force one forming of the daily batches
  select payout_batch_private.last_cutoff(now()) into cut;
  update public.local_payouts set not_before = cut - interval '1 hour' where source='oneride' and source_ref in (r1,r2,r3,r4,r5,r6);
  update public.payout_settings set last_cutoff_run = null where id;
  v := public.payout_batch_form('sandbox');
  out := out || jsonb_build_object('S3_form_result', v);
  -- A: r1 + r2 + r5 in ONE batch (r6 was paid by hand: cancelled, not batched)
  select count(*), coalesce(sum(amount_minor),0), coalesce(sum(item_count),0) into rows, amt, n
    from public.payout_batches where recipient_id = da and env='sandbox' and cutoff_at = cut;
  out := out || jsonb_build_object('S3_driver_A_one_batch', rows = 1, 'S3_batch_total_minor', amt, 'S3_batch_items', n,
                                   'S3_total_is_sum_of_rides_1200000_800000_300000', amt = 2300000);
  select status into procedure_note from public.local_payouts where source_ref = r6;
  out := out || jsonb_build_object('S8_paid_by_hand_ride_payout_cancelled', procedure_note = 'cancelled', 'S8_status', procedure_note);

  -- S4: driver B is "paid after each payment": NOT in the daily batch; due at once; claim says submit to Wompi
  select count(*) into n from public.payout_batches where recipient_id = db;
  out := out || jsonb_build_object('S4_immediate_driver_not_batched', n = 0);
  select count(*) into n from public.local_payout_due(50) d join public.local_payouts p on p.id = d.payout_id where p.source_ref = r3;
  out := out || jsonb_build_object('S4_immediate_driver_due_now', n = 1);
  v := public.local_payout_claim((select id from public.local_payouts where source_ref = r3), 'sandbox');
  out := out || jsonb_build_object('S4_claim_action', v->>'action', 'S4_claim_amount_minor', v->>'amount_minor', 'S4_claim_ref_prefix', left(v->>'reference', 4),
         'S4_claim_snapshot_kind', v->'snapshot'->>'kind');
  -- the same claim again must NOT submit a second time
  v := public.local_payout_claim((select id from public.local_payouts where source_ref = r3), 'sandbox');
  out := out || jsonb_build_object('S4_second_claim_action', v->>'action', 'S4_second_claim_does_not_resubmit', (v->>'action') in ('skip','check'));
  -- and a daily driver's row is never paid one by one
  v := public.local_payout_claim((select id from public.local_payouts where source_ref = r1), 'sandbox');
  out := out || jsonb_build_object('S3_daily_driver_claim_action', v->>'action', 'S3_daily_driver_claim_reason', v->>'reason');

  -- S5: driver C has no payout account: held with a visible reason, notified once
  out := out || jsonb_build_object('S5_no_account_status', (select status from public.local_payouts where source_ref = r4),
                                   'S5_no_account_reason', (select waiting_reason from public.local_payouts where source_ref = r4),
                                   'S5_driver_notified_once', (select count(*) from public.notifications where user_id = dc and type = 'payout_account_needed') = 1);
  -- driver C adds the account; the next forming picks it up
  insert into payout_private.local_payout_accounts (user_id, kind, phone, holder_name, holder_id_type, holder_id_number)
    values (dc, 'nequi', '3109876543', 'Driver C Test', 'CC', '3234567890');
  update public.payout_settings set last_cutoff_run = null where id;
  update public.local_payouts set not_before = cut - interval '2 hour' where source_ref = r4;
  v := public.payout_batch_form('sandbox');
  out := out || jsonb_build_object('S5_after_account_added_status', (select status from public.local_payouts where source_ref = r4));

  -- S6: privacy. A driver sees only their own payout rows; the rider and other drivers see none of them.
  perform set_config('request.jwt.claims', json_build_object('sub', da::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', da::text, true);
  set local role authenticated;
  select count(*) into n from public.local_payouts;                                   out := out || jsonb_build_object('S6_driver_A_sees_rows', n);
  select count(*) into rows from public.local_payouts where recipient_id <> da;        out := out || jsonb_build_object('S6_driver_A_sees_other_drivers_rows', rows);
  begin select count(*) into n from public.payout_batches; out := out || jsonb_build_object('S6_driver_A_reads_batches_rows', n); exception when insufficient_privilege then out := out || jsonb_build_object('S6_driver_A_reads_batches', 'denied'); end;
  begin perform 1 from payout_private.local_payout_accounts limit 1; out := out || jsonb_build_object('S6_driver_reads_private_accounts', 'ALLOWED'); exception when insufficient_privilege then out := out || jsonb_build_object('S6_driver_reads_private_accounts', 'denied'); end;
  begin select paid_amount into amt from public.ride_requests where id = r1; out := out || jsonb_build_object('S6_driver_reads_rider_paid_amount_on_own_ride', amt is not null); exception when insufficient_privilege then out := out || jsonb_build_object('S6_driver_reads_rider_paid_amount_on_own_ride', 'denied'); end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', rider::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', rider::text, true);
  set local role authenticated;
  select count(*) into n from public.local_payouts;                                   out := out || jsonb_build_object('S6_rider_sees_payout_rows', n);
  reset role;

  raise exception 'PROOF:%', out::text;
end
$proof$;
