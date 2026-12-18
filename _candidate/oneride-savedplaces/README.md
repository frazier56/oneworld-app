# OneRide saved places (Home / Work / Saved) — candidate SAVEDPLACES3
Build 20261218560000-savedplaces3. Stacks on PRICING2 c7963d8b (includes LOCATION2 e2f9d816); base candidate savedplaces2 25599765.
Chunks: Request-Sph3.js (patched copy of Request-Pricing2.js), SavedHome-Sph3.js (UI + sync + modal), SavedCleanup-Sph3.js (app-wide sign-out owner). Host index-WguBc3sX.js gets ONE appended line: `import("./SavedCleanup-Sph3.js")`; app-version.json carries the same build id.
Re-apply: python3 _candidate/oneride-savedplaces/apply_savedplaces.py <repo> <repo>/SavedHome-Sph3.js (asserts every anchor occurs exactly once). SavedHome imports SavedPlacesCore-Loc1.js - change that import if LOCATION2 renames it.

## What SAVEDPLACES3 fixes (Max HOLD fd237896)
1 Role-aware selection: role snapshot taken when the pill/Saved screen opens; one routine (OWSHpk) applies label/country/coords to Pickup or Drop-off; Home->Pickup writes the stored point (route origin == stored coords); portal autofocus no longer flips role (focus capture ignores events from portals).
2 No resurrection: per round = replay unacked DELETEs -> read -> re-read tombstones -> merge -> per-item upsert with its own ack. Tombstones stay until a post-delete snapshot confirms absence. Rows absent remotely survive only if still in the upload outbox. "Some changes are not saved online yet" + Retry; online/focus/visibility retry, no reload needed.
3 Cleanup owned by auth: SavedCleanup wipes every ow_sp_* key + bumps a session generation on SIGNED_OUT (and at boot if getSession cleanly reports no session while online). Stale completions check the generation. Synced flag only when nothing is waiting.
4 Modal: dialog never pointer-events:none; backdrop intercepts from first paint; only modal ACTIONS are ignored for the first 450 ms; background inert + aria-hidden (ref-counted); Tab/Shift+Tab trapped in the top dialog (autocomplete listbox allowed); focus restored.
5 Rollback SQL is data-preserving (see below).

## Policies / trade-offs (needs Lee to confirm)
- Sign-out discards edits that had not yet uploaded (privacy first). Until the table migration is applied saves are device-only and are wiped at sign-out.
- At 320 px the third pill wraps (MINOR, cosmetic).

## DB (NOT applied; RLS = hard block, needs Lee + Max PASS)
sql/20261218_oneride_saved_places.sql (forward, also drops the rollback deny policy and re-grants) and _rollback.sql: revokes grants, adds a restrictive deny-all policy `rsp_rollback_block`, keeps rows and the four owner policies. No DROP TABLE. Tested natively on PostgreSQL 16 (forward -> rollback -> reapply).

Tests: tests/t_sp.py (74 regression) and tests/t_sp3.py (SAVEDPLACES3 blocks), with base.py + maps11.js: ROOT=<repo> python3 t_sp.py. They are Playwright against the built chunks with mocked Supabase/Maps.

## SAVEDPLACES4 20261218650000-savedplaces4 (rebase of SAVEDPLACES3 onto released PRICING6 main 31215636)
Request-Sph4.js = released Request-Pricing6.js + the same six additive SAVEDPLACES3 insertions (verified: diff vs Pricing6 is insert-only plus one handler rename). SavedHome-Sph4.js = SavedHome-Sph3.js with the core import moved to SavedPlacesCore-Loc3.js (identical owSpPlace/owSpDist/owSpSplit). SavedCleanup-Sph3.js unchanged bytes. Host: Request ref + one boot import + u2; manifest same id. Pricing6 behaviour untouched.
NEEDS LEE: ride_saved_places table + RLS (SQL files only, not applied); sign-out discards unsynced saved-place edits (privacy trade-off).
