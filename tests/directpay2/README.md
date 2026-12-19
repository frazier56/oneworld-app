# DIRECTPAY2 (candidate for Max; NOT released, NO DB applied)
Fixes Max HOLD on DIRECTPAY1 0bbc5820. Apply order if approved: DIRECTPAY2_migration.sql, then the chunks (already in this tree).
Evidence: proof.log (local Postgres/PGlite model, 45 checks), browser matrix (t/t_dp2.py), link-check of this exact tree (182 refs, 0 missing).
Limits stated plainly: the SQL proof runs on a local engine with stubs that mirror the verified live payout-trigger conditions and the live oneride_wompi_paid branches; it is single-connection, so concurrent races are modelled by the shared row lock (ride_rail_decision locks the ride row FOR UPDATE for both paths) and by running both orders, not by two live sessions. Run the same file against a Supabase branch before apply.
Rollback: DIRECTPAY2_rollback_disable.sql (disable recording first; nothing dropped).
Build: patch_dp2.py writes ONE id into host `const u2` and app-version.json and asserts equality.
