-- COMMISSION6 ROLLBACK of 20261218140000_oneride_money_projection_v6 (privacy lock). Restores the previous read access EXACTLY as snapshotted by VERIFY_after_grants_run_on_production.sql block 0.
-- Max reported the previous state as: authenticated has SELECT on every column of public.ride_requests (table-level grant). The operator MUST compare the block 0 snapshot taken before the apply; if anon or other roles held grants, add them below before running.
-- The client keeps working after this rollback (it is compatible with both states). The three role functions may stay (harmless).
grant select on public.ride_requests to authenticated;
-- if the block 0 snapshot showed anon with SELECT, restore it too (it normally did not): grant select on public.ride_requests to anon;
-- verify: all money columns readable again for authenticated
select c, has_column_privilege('authenticated','public.ride_requests',c,'SELECT') from unnest(array['offer_amount','paid_amount','driver_amount','platform_fee','fee_rate','payout_status']) c;
