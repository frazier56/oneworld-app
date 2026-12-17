-- COMMISSION6: run AFTER 20261218140000_oneride_money_projection_v6 is applied (and BEFORE, to snapshot). Read-only checks. Expected result in the comment of each block.
-- 0) SNAPSHOT (run this BEFORE applying; keep the output; the rollback file restores exactly this):
--    who can read which ride_requests columns today
select grantee, privilege_type, is_grantable from information_schema.role_table_grants where table_schema='public' and table_name='ride_requests' and grantee in ('anon','authenticated') order by 1,2;
select grantee, column_name from information_schema.role_column_grants where table_schema='public' and table_name='ride_requests' and privilege_type='SELECT' and grantee in ('anon','authenticated') order by 1,2;
-- 1) AFTER: authenticated/anon must NOT be able to select any money column. EXPECT every row has can_select = false:
select c as money_column, has_column_privilege('authenticated','public.ride_requests',c,'SELECT') as authenticated_can_select, has_column_privilege('anon','public.ride_requests',c,'SELECT') as anon_can_select
  from unnest(array['offer_amount','agreed_amount','paid_amount','platform_fee','driver_amount','fee_rate','payout_status','payout_failure_message','stripe_payment_intent_id','wompi_settled_ref']) c;
-- 2) AFTER: ordinary columns still readable (a person still loads their own ride). EXPECT can_select = true for each:
select c as column_name, has_column_privilege('authenticated','public.ride_requests',c,'SELECT') as authenticated_can_select
  from unnest(array['id','rider_id','booked_driver_id','status','pickup_at','pickup','dropoff','currency','payment_status','payment_rail','price_mode','created_at']) c;
-- 3) AFTER: the three role-checked functions exist, are SECURITY DEFINER, and anon cannot execute them. EXPECT 3 rows, security_definer = true, anon_exec = false, authenticated_exec = true:
select p.proname, p.prosecdef as security_definer, has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec, has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_exec
  from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('ride_money_for_rider','ride_money_for_driver','ride_money_for_me') order by 1;
-- 4) AFTER: no direct SELECT policy leak: the row policy is unchanged (still rider or targeted driver). EXPECT policy ride_requests_read present:
select policyname, cmd from pg_policies where schemaname='public' and tablename='ride_requests' order by 1;
