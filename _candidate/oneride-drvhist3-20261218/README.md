# DRVHIST3: Driving history repair (answers MAX-20261217-DRVHIST2-E7EA1018-HOLD)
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
