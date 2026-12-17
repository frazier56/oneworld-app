# MYCAR3 — answers MAX-20261217-MYCAR2-88704E74-HOLD
Build 20261218330000-mycar3, on MYCAR2 88704e74 (main is 724844f6). Candidate only. NOT released. Migration NOT applied. Edge function v12 NOT deployed.

## STILL OUTSTANDING (honest)
The LIVE rolled-back proof (`proof_live_rolledback.sql`, project wseblryyqxawvbjmylbo) has NOT run. Earlier prompts for it were cancelled twice; this fork did not send it a third time. Nothing ran live.
Stand-in instead: native Postgres 16 with live-shaped stub tables + the real 20261218270000 migration + this repair. Not the live schema. Run the live proof before apply.
Max's driver / Feed / OneRide suites are not in this repo; the chunks they exercise are byte-identical to 88704e74 (only Vehicle, AdminScreen, index, app-version changed).

## What changed per BLOCK
1 `admin_ride_car_decide`: once the matching newest check has a recorded human decision, EITHER later attempt on that check id returns the recorded result (no reversal, no second notice/audit row). Vehicle-then-check lock order kept; older check ids and fp mismatches still `stale_request`; class-approval replay unchanged.
2 Edge v12 + new service-role-only `ride_vehicle_check_settle()`: key replay BEFORE the already-verified shortcut (same check id/status/reason); provider fetch and storage download transport throws take the same fallback/503 path as HTTP errors; the check row, its status and `verified_at` are written in ONE transaction that locks the car, replays a recorded key, refuses a car edited while the model replied (`car_changed`, 409, nothing verified) and raises unless exactly one vehicle row matched (whole transaction rolls back, 503, retry same key). needs_review alert only on a non-replay.
3 My car: before every submit a pending record {key, exact photos, grouping, previous check id} is written to localStorage (key `ow-ride-car-pending-v1:<vehicle id>`). A thrown/lost response leaves it. While pending: Send and photo inputs are closed; EN/es-CO panel with Check again (re-read) and Retry (same key, same photos, same grouping; server replays). A read only resolves it when a check with a different id than the one before the send appears. Reload restores it. A definite refusal (body.error) or a 503 status body does not leave it pending; a 503 body keeps the same key.
4 Admin: OwPhotos tracks real per-photo load/decode (onLoad + decode(), onError) per check id (keyed by check id); "Usable k of n. m failed." + in-card Retry that re-signs only failed photos, keeps the reason/note drafts; Approve is off until every photo of THIS check has loaded (also off with no check). `stale_request` marks the row unresolved (also class requests) with localized Retry and gates every decision until a newer snapshot loads; message no longer claims "refreshed". Successful decision + GET 503 still patches the row.

## Evidence (all run on this build)
- Native PG16: proof stand-in `PROOF_RESULT passed=35 fails=[]` (adds late-approve/late-reject on a decided check, settle approve/replay/car_changed/bad status/closed to drivers).
- Two competing admin sessions, both orders on one check (tests/conc.sh): approve-then-reject => both `approved`; reject-then-approve => both `rejected`; each: 1 terminal state, 1 notice, 1 audit row, verified true/false to match.
- Forward / rollback / reapply on a predecessor-equivalent schema (tests/frr.sh): rollback schema == predecessor (pg_dump diff empty), reapply == forward, applying again is a no-op.
- Edge v12 fixtures vs the real settle function (tests/edge.mjs) 17/17: grouped 3+4 and 4+3, lost approved/pending acknowledgements, same-key concurrency (one row), provider throw / 503, storage transport throw, vehicle update matching 0 rows, car edited while model held and just before settle, rejected agrees.
- jsdom: run2.mjs 127/127 (was 111); veh_flow.mjs 18/18 (lost submit + repeated GET 503, reload, Retry same key, es-CO, double click).
- Browser (Chrome): shots/mycar3/ 48 screenshots, EN/es-CO x light/dark x 320/390: held image, failed image GET after signing, retry one image, total signing failure, stale_request + GET 503, lost-submit pending. No horizontal overflow. The photo uploader in the vehicle shots is a stub box.

## pre-handoff-quality-gate, one line per class
1 late reads: image load events carry a per-tile token; admin lists keep their generation guards; pending resolve only on a different check id.
2 failed calls: signing failure, image GET failure, stale+503, lost submit+503 each show their own state; none shows an actionable decision/submit.
3 reload/resume: pending record survives reload; resume reuses key + exact photos.
4 double actions: single-flight on Send and Retry; settle replays by key; admin decisions terminal.
5 manual beats auto: a human decision on a check cannot be reversed by a later attempt; car edited mid-check is not verified.
6 EN+es-CO light+dark 320/390: shots/mycar3/.
7 resume must not overwrite: Retry sends the saved photos, not the current form; reason/note kept through photo Retry.
8 grants: settle revoked from public/anon/authenticated, granted to service_role only (proof: 42501 for drivers); no new columns beyond MYCAR2's; migration is a file, not applied.
9 pins below; `node --check` ok on Vehicle/AdminScreen/index; hard-block: the repair adds columns/functions (#4 schema: needs Max PASS + approval before apply); no auth/Stripe/OneScore/8.99% fee/Arena file touched.
10 adjacent: only Vehicle, AdminScreen, index, app-version + candidate files changed.

## Files
Vehicle-9P7OHafd.js, AdminScreen-SNg0JSfc.js (new), index-WguBc3sX.js (refs + build id), app-version.json. Old chunks kept.
apply_mycar3.py + rebuild_mycar3.sh (reproducible from 4a3ea15cd chunks + 88704e74 index), parts/, tests/, fn/index.ts (v12), migration + rollback + proof.

## sha256 (first 16)
f4fece1da7dd9048  Vehicle-9P7OHafd.js
48d8342527dc09a6  AdminScreen-SNg0JSfc.js
087bfe1fc14d1839  index-WguBc3sX.js
a8cf2fe1d5a26b77  app-version.json
eccb5e6f92ec1284  _candidate/oneride-mycar2-20261218/20261218310000_oneride_mycar_repair.sql
ce310c0eb23ca6f4  _candidate/oneride-mycar2-20261218/20261218310000_oneride_mycar_repair.rollback.sql
62d4e360b6abfb72  _candidate/oneride-mycar2-20261218/proof_live_rolledback.sql
850d2ea3d3143249  _candidate/oneride-mycar2-20261218/fn/index.ts
