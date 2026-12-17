# MYCAR2 — answers MAX-20261217-MYCAR-6D9D8142-HOLD
Build 20261218310000-mycar2 on main 724844f6 (profilesplit). Candidate only. NOT released. Migration NOT applied. Edge function v11 NOT deployed.

## STILL OUTSTANDING (honest)
The LIVE rolled-back proof (`proof_live_rolledback.sql` on project wseblryyqxawvbjmylbo) has NOT run: the tool prompt for it was cancelled twice, nothing ran.
What ran instead is a STAND-IN: local Postgres 16, live-shaped stub tables + the real 20261218270000 migration + this migration.
Stand-in result: `PROOF_RESULT passed=28 fails=[]`; two simultaneous admin decisions (approve vs deny): both return `approved`, 1 notice, 1 audit row.
The stand-in is not the live schema. Run the live proof before apply.

## Bugs the stand-in proof found in the earlier files (fixed here)
1. `admin_ride_car_decide`: a CASE inside the IF condition ended the condition at its own THEN -> the migration would not compile on live. Now a `want` variable.
2. Rollback file was missing `end $$;` after `ride_car_class_request_create` -> would not compile. Fixed; rollback + re-apply verified on the stand-in.

## Files
- Vehicle-Yxqi3gSn.js, AdminScreen-Ow5OBtXj.js (new chunks; index refs rewritten), index-WguBc3sX.js (+ `/oneride/vehicle` -> `/rides/vehicle` redirect), app-version.json
- 20261218310000_oneride_mycar_repair.sql / .rollback.sql / proof_live_rolledback.sql
- fn/index.ts = edge function v11 (live is v10)
- apply_mycar2.py + parts/*.js (reproducible), tests/ (run2.mjs 111/111), shots/

## Max's items -> where
1 Classifier: preview keyed on normalized make|model|year|market; old replies discarded; colour/plate edit never refetches; "Checking this car…" while waiting; rejected lookup falls back to local guess.
1 Request card: Replace on the pending row (same create RPC, server bumps rev); accepted Create/Cancel + GET 503 -> optimistic state at once + "Saved. We could not confirm it yet" + Retry that only re-reads (never re-sends).
2 Admin: per-list unavailable / stale / empty (three different states); generation guard; decision patched into the row after success even if the refetch 503s; ambiguous network failure -> row "Not confirmed", actions off until a re-read; draft notes/reasons/class kept.
2 Photos: per-photo signing, "Loaded k of n", failed tiles, in-card Retry, Approve disabled until all load; unknown grouping shown as one grid + explicit note (no Math.ceil guess).
3 Grouping: `owCheck(photos,outside)` sends `outside` + a stable submission key in the SAME edge call; v11 writes `photo_outside_count` + `submission_key` in the same insert and replays a repeat key (lost HTTP response -> retry reuses the key, no second check). Old split RPC removed from the client and revoked in SQL.
4 Pins: class decide sends rev + fp; car decide sends check id + fp; `stale_request` -> refreshed message; replay returns the recorded decision (one notice, one audit row).
5 Routes: notifications now `/rides/vehicle/`; old `/oneride/vehicle` redirects.
MINOR es-CO: all new admin labels/errors localized (admin lang hook; "es" or "co").

## pre-handoff-quality-gate, one line per class
1 late reads: sequence guards on classifier, request read, both admin lists, photos signing; tests with held/reversed replies.
2 failed calls: 503/403/network on every read and every write after-read; unavailable != empty; ambiguous writes never claim saved.
3 reload/resume: draft restore kept; Replace prefill; pending from server shown even with a restored draft.
4 double actions: single-flight refs; approve/deny/reject once; Replace/Cancel once; replayed server decisions.
5 manual beats auto: admin class override unchanged; driver cannot pick class; stale pins refuse instead of overwriting.
6 EN + es-CO, light + dark, 320/390: shots/ (no horizontal overflow at 320 or 390; "Esperando" tab clipping fixed).
7 resume must not overwrite saved values: classifier uses saved class when not dirty; Replace only prefills from the server row.
8 grants/migrations: new check columns intentionally NOT granted to drivers (stand-in proves 42501); admin reads via definer RPC; migration is a file, not applied.
9 pins: sha256 below; `node --check` ok on all 3 JS; hard-block counts: no auth/Stripe/OneScore/fee/Arena file touched; the migration adds columns (hard-block #4: needs approval + Max PASS before apply/release); 8.99% constant untouched; no fee tier.
10 adjacent suites: only Vehicle/AdminScreen/index/app-version changed; payout, ride request, profile chunks untouched.

## sha256 (first 16)
631aa2de04a7168c  Vehicle-Yxqi3gSn.js
3b0e4e06d5e32b18  AdminScreen-Ow5OBtXj.js
8553ed8fc9b9e4af  index-WguBc3sX.js
5b067b9f167734ba  app-version.json
ddea7609ea2458e0  _candidate/oneride-mycar2-20261218/20261218310000_oneride_mycar_repair.sql
5b0ef95c4337a872  _candidate/oneride-mycar2-20261218/20261218310000_oneride_mycar_repair.rollback.sql
f783a7a5cf048e09  _candidate/oneride-mycar2-20261218/proof_live_rolledback.sql
001c7caf64fbeb0a  _candidate/oneride-mycar2-20261218/fn/index.ts
