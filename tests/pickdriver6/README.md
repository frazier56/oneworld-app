# PICKDRIVER-WEB6 tests and evidence

Candidate only. Map flag OFF. Nothing here is applied to any hosted database. Needs DB V6 (below) before the flag can ever be turned on.

## The invariants (written first; pdmStore-pdm6.js header carries the same text)
- I1 Storage is the single source of truth. Every read goes to localStorage; empty or unreadable storage is never filled from this page's memory (the second-tab bug). An empty read is believed only after a second read.
- I2 A record is removed only on a terminal answer for THAT op id, and only if storage STILL holds that same op (compare, then delete). A refused op can never commit later: the server records definite refusals per (rider, op) (V6) and makes exception-style refusals final through ride_request_op_abandon before the record goes.
- I3 One intent, one op. A NEW different intent (another pick, or an edited draft) never replays an old op's body. It asks the server (receipt): created -> show THAT ride and send nothing new; not created -> abandon the old op on the server, then send the new one; cannot confirm -> send nothing. Cancel and "Choose from the list" abandon too (best effort; the op is resolved, never replayed for another pick, on the next entry).
- I4 Every network call has a deadline (12 s, abort when the client supports it). A call that never answers is an UNKNOWN outcome: the same op stays recoverable (retry = same op id) and no module-level entry survives it (inflight is evicted on settle and by a watchdog).
- I5 Shared per-account state is keyed by intent: a different intent in flight gets "pending", never another intent's outcome; the same request (double tap) shares one outcome.
- UI: Cancel, "Choose from the list" and "Pick another" are locked while a create is in flight; if the page was left anyway, the ride that lands is opened. A stale completion never resets a newer operation's busy state.

## Files
- `store6.cjs <store>`: the 31 WEB5 cases (S1-S13) + 24 WEB6 cases (H1-H9: hang, shadow copy, stale clears, abandoned pick, Cancel, inflight keying, exception refusals, receipt refused, landed ride). pdm5 FAILS 14 of the H checks, pdm6 passes all.
- `store4_on6.cjs <store>`: the 51 WEB4 cases on the WEB6 harness (timers added; H3e/H3f restated for "no shadow copy": one-off null is re-read, server single-use ref stops a duplicate).
- `fuzz6.cjs <store> [seeds] [firstSeed]`: seeded interleavings, two tabs sharing storage, the SAME intent from both tabs, concurrent resolves (replay and look-only), Cancel+abandon racing reserves, a new pick while an old op is unresolved, delayed/lost/refused create+receipt+abandon, never-answering calls, storage read failures, time jumps. Server = V6 contract (`h6.cjs`: recorded refusals, abandon, single-use refs). Invariants I1 one ride per intent, I2 no committed ride lost, I3 no hang, I4 a reserve never sends another intent's body, I5 nothing commits after its abandon.
- `h6.cjs`: harness. `web6.py` (W01-W20 browser), `run6.py` (M/R/D/B/V), `snap6.py` (screenshots 390/320, light/dark, en/es).
- `sql/`: V6 SQL, rollback, tests, head, concurrency script (see below).

Run: `PD_REPO=<repo> PYTHONPATH=tests/pickdriver2:tests/pickdriver6 python3 tests/pickdriver6/web6.py <rev>`

## DB V6 (apply order, nothing applied)
1. V5 `20261219_oneride_pick_driver_map_v5.sql` sha256 d76099f0033a9ddf48f4a9bdf5f40104ead50e290ccca92a4764117b56b78f55 (never edited).
2. V6 `20261219_oneride_pick_driver_map_v6.sql` (one transaction): new table ride_request_op_refusals (RLS on, no policies, service role only), ride_map_refuse (helper, not callable by clients), ride_request_create_preferred (same signature: records definite refusals, replays them, one open request per rider = request_open), ride_request_op_receipt (+ outcome refused), ride_request_op_abandon, ride_request_op_refusals_prune (service only). No existing table, policy, grant, auth, fee, score or belt is touched.
3. Then (separately, later, by Lee's decision) the map flag. Verify after step 2: the nine map and receipt RPCs exist in pg_proc.
Rollback (reverse order): `..._v6_rollback.sql` restores the exact V5 function bodies and grants and drops the V6 table and helpers (proven: md5 of every public ride* function definition and ACL identical to a V5-only database); then the V5 rollbacks 1/2/3 as before.
Proofs, local Postgres 16 only (rolled-back, never hosted): V6 tests 28/0, V5 regression and hostile suites on V6 with the same failures as on V5 alone (environment-ordering baseline, no new ones), concurrency script 11/0, rollback identical, V6 applies twice and after a rollback.

## Tiles
OpenStreetMap standard tiles (`tile.openstreetmap.org`), no key, nothing secret in the client, visible "(c) OpenStreetMap contributors" link kept above the card. Usage policy: attribution required, only the tiles on screen are fetched (no prefetch or bulk), browser sends the Referer; it is a community service with no uptime promise and "heavy use" is not allowed, so before real launch traffic point `PDM_TILE_URL` (PickDriverMap-pdm6.js, one constant) at a paid or self-hosted tile service. Dark mode inverts the tiles.
