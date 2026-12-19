# DIRECTPAY6 (candidate for Max; NOT released, NO hosted DDL applied)
Repairs `MAX-20261219-DIRECTPAY5-8B0AFCBF-HOLD`. Over `8b0afcbf` (tree 221ab218). `DIRECTPAY6_migration.sql` = DIRECTPAY5 migration unchanged + an appended DIRECTPAY6 section. Client chunks untouched. Payment code: hard-block list, needs Max PASS + Lee approval.
## Fixes
- Discovery excludes rows already in the ledger AND any existing retry row (any state) BEFORE `limit`; exhausted or backing-off rows no longer use the scan budget or conflict with their queue record.
- One key: `btrim(wompi_tx_id)` everywhere (scan, enqueue, ledger). Upgrade collapses whitespace-duplicate retry rows (keeps the most advanced) then trims.
- Order: approval time `coalesce(finalized_at, updated_at, created_at)`, then row id (discovery); `approved_at, seq` (queue); ledger `seq` (links).
- `p_limit` is a per-stage budget: at most p_limit new discoveries, p_limit intake attempts, p_limit refund links (distinct bounded linking budget). Intake in recovery no longer links; all links go through `oneride_late_payments_sweep_bounded(p_limit)` (global FIFO, skip-locked, rides with a busy one-open slot skipped without spending budget, examination cap 500 rides). `oneride_late_payments_sweep()` and `drain(uuid)` remain as unbounded wrappers.
- Concurrency: retry rows and ride rows are taken `for update skip locked`; a caller never waits on another caller's ride lock, so no deadlock and independent progress.
- Exhausted alert unchanged (one critical `wompi_after_direct_intake_exhausted`); support re-runs explicitly with service-role `oneride_late_intake_requeue(id)`.
- Disable-first rollback: `ride_late_recovery_settings.enabled=false` (recovery returns `paused`; callback intake and Edge enqueue keep recording). Nothing dropped while a schedule or Edge caller exists. See `DIRECTPAY6_rollback_disable.sql`.
## Evidence (real PostgreSQL 16.15, local disposable cluster, NOT a Supabase branch)
- `proof6_s13.log`: 31/31 new hostile checks (S13a Max's 3-pass limit-1 scenario, key normalization, ordering, link budget, FIFO, busy-slot, concurrency with 2 and 6 callers, shared-ride deadlock probe, replay race, pause/requeue, role grants).
- `proof5_adjacent_on_dp6.log`: all 112 DIRECTPAY4/5 checks pass on the DIRECTPAY6 migration.
- `negative_control_dp5.log`: same S13 on the DIRECTPAY5 migration fails S13a, S13b, S13c, S13d (then stops at S13d: `sweep_bounded` does not exist there).
- `upgrade_path_check.mjs`: DP5 applied, whitespace-duplicate retry rows inserted, DP6 applied, one trimmed row each (PASS). Migration applies twice.
## NOT done / unverified
- Edge function change (enqueue best-effort in its own transaction), hosted schedule, hosted resolver contract, exact Edge caller verification.
- Fresh EN + es-CO browser run (client chunks unchanged from DP4/DP5), Supabase-branch run, any hosted verification.
- `finalized_at` on live `wompi_payments` was verified read-only; stubs6.sql adds it to the local stub.
