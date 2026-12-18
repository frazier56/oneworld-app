# COMBO2: human-only car and driving-history decisions (answers MAX-20261217-COMBO-B4CC1A11-HOLD)
Build id `20261218360000-oneridecombo2`. Candidate only: NOT released, nothing applied to the live database, nothing deployed. Base: COMBO b4cc1a117 on live main 52634786.

## What changed (the racing part is removed, not patched)
1. **No automatic decisions anywhere.** My car: `ride_vehicle_check_settle` accepts only `needs_review` (anything else raises `bad_status`); the edge function `ride-vehicle-check` v14 always stores the check as `needs_review` / `human_review`, needs no AI key, and only reads the model when `RIDE_VEHICLE_CHECK_ADVISORY=1` (default OFF; the answer is stored as advice, never a decision). Driving history: `ride_platform_proof_settle` accepts only `pending_review` / `rejected`, never publishes a rating; `ride-platform-verify` always stores `pending_review` / `human_review`; the model is read only when `RIDE_PROOF_ADVISORY=1` and then only fills suggested numbers. Only the admin RPCs (`admin_ride_car_decide`, `ride_platform_proof_review`) verify or reject.
2. **Human decision stays authoritative.** A submission whose state token no longer matches (a person decided, or a newer check exists) writes nothing and returns the canonical newest check with `superseded:true`; a verified car is never touched; `admin_ride_car_decide` refuses an older check id with `stale_request`. A new submission after a rejection is a new pending check and never reopens or approves anything.
3. **Kept from COMBO:** edge-v13 fixes that still apply, alert written inside the settlement transaction (one check, one alert on retry), executable `rollback_drvhist3.sql`, stale-proof gating.
4. **Max follow-ups:** (a) Admin acknowledgement cases 14/18: any review failure that is not a definite refusal (42501/22023/P0002), including already_decided/not_pending and a lost acknowledgement, uses the same unresolved gate; both buttons stay off through failed reads and release only on a later successful read (row gone, or still pending with both pictures decoded); draft kept. (b) My car: staged photo groups are cleared on a canonical rejected / needs_review answer (submit answer, superseded answer, and pending-confirmation read path) except `too_many_attempts`.
5. Copy: driver sees "We're receiving your screens" (no "reading"), Admin copy says a person reads every one (EN + es-CO).

## Evidence (this build; native PG16 stand-in, real edge bundles, shipped chunks)
- `tests/combo2/settle_matrix2_result.txt` 74/74 (mutation check: same matrix on the b4cc1a117 migration = 24 FAIL, 50 pass). Includes Max's exact scenario (A holds token, person rejects, B commits, A last) with B needs_review and B rejected, old-check-id approve/reject refused, verified car untouched, alert failure + retry, car edited, concurrent sessions.
- Edge v14 fixtures `tests/combo2/edge2.mjs`: 30/30 default (no key, model never called) and 33/33 with key + advisory on (output in `edge2_result_*.txt`).
- `tests/combo2/fn2_result.txt`: proof edge function 16/16 human-only and 16/16 advisory.
- `mycar_proof_pg16_result.txt` 45/45 (live-equivalent schema, rolled back), `drvhist_proof_pg16_result.txt` 35/35, `recovery2_result.txt` 15/15.
- Browser (Chrome, shipped chunks, real PG16 + real edge bundle): `e2e_result.txt` 50/50 (every submission waits for a person; approve updates the open driver page; lost reply, duplicate click, settle failure, EN/es-CO light/dark 320/390), `e2e_a_result.txt` 23/23, `e2e_stale_result.txt` 22/22, `e2e_ack_result.txt` 27/27 (cases 14/18, both approve and reject, applied and not-applied lost acknowledgement, forced clicks, es-CO, dark, 320), `mycar_veh_flow_result.txt` 30/30 (12 new: staged photos cleared), `mycar_run2_result.txt` 127/127 (Payout Links / Admin regression harness). Screens in `tests/combo2/shots/`.
- LocalPayout chunk byte-identical to main; `git diff 52634786` outside `_candidate/` is only new `Vehicle-ihaRQGFG.js`, `AdminScreen-ifWuBlgs.js`, `index-WguBc3sX.js`, `app-version.json`.
- `tests/fn.test.mjs` (asserted AI auto-verify) is removed; `fn2.test.mjs` replaces it.

## Apply order after Max PASS
1. `mycar3/20261218310000_oneride_mycar_repair.sql` 2. deploy `mycar3/ride-vehicle-check_index.ts` as `ride-vehicle-check` v14 (no AI key needed; leave `RIDE_VEHICLE_CHECK_ADVISORY` unset) 3. `sql/20261218340000_drvhist_additive.sql` 4. deploy `fn/` as `ride-platform-verify` (leave `RIDE_PROOF_ADVISORY` unset) 5. release the chunks 6. `sql/20261218340001_drvhist_lockdown.sql`. Rollbacks unchanged (`mycar3/...rollback.sql`, `sql/rollback_drvhist3.sql`).

## Not done
- Live rolled-back proof NOT run (it is a 50 KB single statement; skipped, earlier attempt was cancelled by the tool confirmation). Passes 45/45 on a live-equivalent local schema. Production-schema-equivalent full replay remains an open integration check.
- Timestamp-ordered supersession is not built (not needed: nothing automatic can complete). Re-enabling AI decisions would need a new migration and review.
- profile-media and ride-form forks also change `index-*.js` / `app-version.json`: the release merge must rebase those two files.

---
# (previous) # COMBO: MYCAR3 + DRVHIST3 holds fixed in one candidate
Build id `20261218350000-oneridecombo`. Candidate only: NOT released, nothing applied to the live database, nothing deployed.
Answers `MAX-20261217-MYCAR3-F02FC0E9-HOLD` and `MAX-20261217-DRVHIST3-4978E222-HOLD`. Base: DRVHIST3 4978e222 (which already folds MYCAR3 f02fc0e9 and payout3 main 52634786).
Payout 3 Admin links/reconciliation and LocalPayout are byte-identical to main (merge asserts it; `git diff 52634786` outside `_candidate/` is three client files: new `AdminScreen-4Ux5YOgZ.js`, `Vehicle-4tns_Q5k.js` (same bytes as DRVHIST3), `index-WguBc3sX.js`, plus `app-version.json`).

## What changed
1. **Settle race (MYCAR3 block 1 / DRVHIST3 a)**: `ride_vehicle_check_settle` now takes `p_base`, a token from the new `ride_vehicle_check_state(vehicle)` that the edge function reads BEFORE the car and the AI call. Under the vehicle lock, after same-key replay and the car-changed check, it compares the current authoritative state with that token. A car that is verified, or a newest check that is approved or decided by a person after the submission started, makes the submission SUPERSEDED: nothing is written, no alert, no notification, nothing reopens; the canonical check id/result comes back with `superseded: true`. A new upload started after a human decision is not superseded. Two unreviewed outcomes both record (newest completion). Edge function is now v13.
2. **Review alert (follow-up)**: the `ops_alerts` row is written inside the settle transaction, keyed by check id (no duplicate on replay). If the alert write fails the whole settlement rolls back (503, no orphan check) and the same key retries cleanly. The edge function no longer writes alerts.
3. **Recovery (DRVHIST3 b)**: `sql/rollback_drvhist3.sql` is now one executable transaction that restores the predecessor `ride_driver_card` and `ride_driver_extras_save` (definitions and ACLs read from the live catalog on 17 Dec, read-only) and the table grants, then removes the new objects. Functions are replaced before `member_since` is dropped.
4. **Stale proof gating (DRVHIST3 c)**: `OwProofs.act()`: on `stale_request` (40001) the proof is marked unresolved at once (ref + state, so a same-tick second click cannot enter the handler), both buttons and the reason select are off, an in-place read-only Retry shows, and it is restored only by a later SUCCESSFUL read that shows a newer version (or no row) plus two decoded previews of that newest version. A failed read keeps it unresolved. Typed rating/trips/since are never touched.

## Evidence (all run on this build; local PG16 stand-in, real edge bundle, shipped chunks in Chrome)
- `tests/combo/settle_matrix_result.txt` 65/65: every outcome pair in both completion orders from the same start state, human decision in flight, new upload after a human decision, alert-write failure + same-key retry (one check, one alert), two real concurrent sessions in both orders.
- `tests/combo/edge_result.txt` 25/25: edge v13 against real Postgres, including two distinct in-flight HTTP submissions with the OLDER provider response last (needs_review / rejected after approved: superseded, one row, no alert; approved last after needs_review lands), human reject in flight, alert failure then retry.
- `tests/combo/recovery_result.txt` 15/15: predecessor-equivalent schema and roles -> forward -> recovery -> function/ACL/grant/column snapshot identical to predecessor -> ordinary driver date Save -> passenger card (no 42703) -> predecessor self-report and `verified_locked` -> re-forward -> lockdown behaviour again.
- `tests/combo/mycar_proof_pg16_result.txt` MYCAR proof file 39/39 on a live-equivalent schema; `tests/combo/drvhist_proof_pg16_result.txt` DRVHIST proof 34/34 (17 checks, 2 result columns).
- `tests/e2e_stale_result.txt` 22/22 (stale on approve and reject, forced clicks, held picture, failed reads + Retry, decided elsewhere, EN/es-CO light/dark 320/390 with `shots/combo_stale_*.png`); `tests/e2e_a_result.txt` 23/23; `tests/e2e_result.txt` 48/48; `tests/fn_result.txt` 15/15; `tests/mycar3_replay/result.txt` 127/127 and 18/18.

## Apply order after Max PASS
1. `mycar3/20261218310000_oneride_mycar_repair.sql` (forward repair of the already-live MYCAR migration; includes `ride_vehicle_check_state`) 2. deploy `mycar3/ride-vehicle-check_index.ts` as `ride-vehicle-check` v13 3. `sql/20261218340000_drvhist_additive.sql` 4. deploy `fn/` as `ride-platform-verify` (AI key pasted by Lee only) 5. release the chunks together with 6. `sql/20261218340001_drvhist_lockdown.sql`. Rollbacks: `mycar3/*.rollback.sql`, `sql/rollback_drvhist3.sql`.

## Not done
- The live rolled-back proof (`mycar3/proof_live_rolledback.sql`) has NOT run against the live database (the tool confirmation cancelled it earlier); it passes 39/39 on a live-equivalent local schema.
- Timestamp-ordered supersession of two unreviewed outcomes is not built: if neither is an approval or a human decision both record and the newest completion is the newest check.
- The edge-to-DB token read and the car read are separate calls; the token is read first so a race can only make a submission superseded, never write over a decision.

---
# (previous) # DRVHIST3: Driving history repair (answers MAX-20261217-DRVHIST2-E7EA1018-HOLD)
Build id 20261218340000-drvhist3. Candidate only, NOT released, nothing applied, nothing deployed. Based on payout3 main 52634786 (keeps its Admin and LocalPayout changes) + MYCAR3 f02fc0e9 (fixes the inherited MyCar2 blocks) + DRVHIST2 e7ea1018.

## Block A (reviewer images): fixed in the shared OwPhotos used by the My Car list AND the proofs queue
- Each current image is tracked through signing -> load -> decode() (naturalWidth > 0) -> or failure. Signed URL alone never counts. A 45 s per-image timeout turns a hung GET into a failure so Retry appears.
- Every image callback carries the generation of the signing that made it; callbacks from an older generation, an older proof or an older retry token are dropped.
- Per-image failure shows "Usable k of n photos. m failed." with an in-card Retry that re-signs only the failed images; typed rating/trips/since values are kept.
- Proofs queue: `ck = proof id : version`, the OwPhotos element is keyed by it, and Approve needs `state.ck === current ck`, total 2, loaded 2, failed 0, not waiting. The click handler re-checks the same condition, so a forced click is refused.
- `bucket` / `lab` props (default ride-vehicle-photos, Outside/Inside) added for the private proof bucket.
## Block B (inherited MyCar2 failures): rebuilt on MYCAR3
Vehicle = MYCAR3 `Vehicle-9P7OHafd` with only the driver "Driving history" section replaced (My Car part is byte-identical to MYCAR3, see tests/mycar3_replay/mkveh2.py). Admin = token-level three-way merge (base D4qlBk86, ours MYCAR3 SNg0JSfc, theirs payout3 TvO7fS3b; 0 conflicts) + DRVHIST3 patches. Index = three-way merge (base 724844f6, MYCAR3, payout3 main), LocalPayout-j9q8ZuPF reference kept.
MYCAR3's migration, rollback, live-proof file and edge v12 are copied unchanged into `mycar3/` so the reviewer dependency is explicit. DRVHIST SQL touches only ride_platform_proofs / ride_driver_platforms / the proof bucket / its own functions; no object overlaps with the MYCAR3 migration.

## Reproduce
`python3 _candidate/oneride-drvhist3-20261218/apply_drvhist3.py` from a clone at 52634786 (history for f02fc0e9 and 724844f6 present). Client parts: `client/build_parts.mjs` (esbuild).

## Apply order after Max PASS (Lee approves schema/RLS/storage items first; MYCAR3 items follow their own order)
1. sql/20261218340000_drvhist_additive.sql 2. deploy fn/ as `ride-platform-verify` (verify_jwt = true), AI key pasted by Lee only 3. release the chunks together with 4. sql/20261218340001_drvhist_lockdown.sql. Rollback: sql/rollback_drvhist3.sql. MYCAR3 migration/edge v12 apply separately per mycar3/.

## Evidence (this build, local PG16 stand-in, real edge bundle, shipped chunks in Chrome)
- tests/e2e_result.txt 48/48 (EN/es-CO healthy, partial uploads, one durable key, lost ack, failed settle keeps prior facts, polling, localized numbers, 320/390 light/dark shots/).
- tests/e2e_a_result.txt 23/23 (block A: healthy EN+es, held second GET, 503, expired 403, undecodable bytes, Retry re-signs, values kept, swap with older response held, two rows, version bump).
- tests/fn_result.txt 15/15 (provider fallback etc). tests/proof_result_pg16.txt 34/34.
- tests/mycar3_replay/result.txt: MYCAR3 suites on the combined chunks, run2 127/127, veh_flow 18/18 (lost submit, lost status acknowledgement, es-CO, double click).
## Not done / honest
- The LIVE rolled-back proof (sql/proof.sql, mycar3/proof_live_rolledback.sql) has NOT run; no live DB call was made in this task.
- tests/e2e_a.py A5 passes but also passes with the generation guard removed, so that guard is defence in depth, not proven by A5. The proof-queue ck/key re-gating is proven by A7.
- MYCAR3 edge.mjs / conc.sh / frr.sh not re-run (their inputs, SQL and edge v12, are byte-identical copies).
