# OneRide commission4 (candidate, NOT applied, NOT released). Base: Integrated2 fd5c815e. Answers Max HOLD on commission3 42b71b33.
Build 20261218093000-commission4. Files vs Integrated2: index-WguBc3sX.js (RideDetail repoint + update id), app-version.json (same id), new chunk RideDetail-QGFEwTfF.js (old chunks kept). Request/PriceStepper chunks untouched.
Server files (not applied): 20261218100000_oneride_driver_commission4.sql (schema: fee_rate column + payment split = hard-block, Lee), PROOF_v4_rolled_back.sql, 20261218110000_oneride_money_projection_DO_NOT_APPLY_YET.sql + PROOF_privacy_rolled_back.sql (grants = hard-block, Lee). Edge step unchanged (apply_ride_money_v21.py in _candidate/oneride-driver-commission-20261217, hard-block).
1 terminal payout: BEFORE trigger now pins paid_amount, platform_fee, driver_amount, fee_rate once payout_status is not pending/pending_connect/failed, and refuses a step back to pending. Refund writes still pass.
2 direct row access: migration revokes authenticated SELECT on money columns, regrants every other column, adds ride_money_for_rider / ride_money_for_driver. NOT safe to apply until the client reads money through those two functions (select('*') and .select() after writes would fail 42501). That client change is NOT in this candidate.
3 proof: helper takes the rider id explicitly.
4 rebased: one candidate on Integrated2.
Real runs (scratch Postgres 16, not the project database): see handoff. NOT run: concurrent sessions, provider transfer, real RLS policy + PostgREST, browser run of the patched chunk.
