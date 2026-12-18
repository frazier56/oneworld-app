# CARFLOW4 (candidate, not released)
Build 20261218970000-carflow4. Direct parent: published main 00e82435 (build 20261218960000-verified3r; includes PAYOUTLABEL2, DRVSEL2 and the one Verified badge).
Carries CarFlow3 (8ef12989) plus Max's three CARFLOW3 holds. Car3 chunks are replaced by Car4 chunks: Home-Car4.js, OwCarKit-Car4.js, Vehicle-Car4.js.
Host index-WguBc3sX.js: only the same swaps as CarFlow3 (Home-ColorUs.js and Vehicle-YEEyl0E6.js, 2 places each) plus the build stamp. The Car4 chunks do not depend on anything the later releases changed.
patch/apply_cf4.py rebuilds Car4 from Car3 (asserts every anchor matches exactly once). patch/car3_to_car4.diff is the exact change.
Shared files: the host file is shared with other candidates (DRIVERID2 stacks on THIS build and must be re-applied after it; SAVEDPLACES9 repoints the Request chunk). Re-apply the swaps on the newest main at release.

## The three blocks
1. Attempt key: `owAttSet` now returns {s,key} = committed | existing | nodraft | failed. `send` in Vehicle-Car4.js does nothing remote (no upload, no submit) unless the attempt is committed or an existing matching attempt is stored. Failed = "couldn't save this send safely", stale/nodraft = "saved pictures changed". The retry stays local until safe. Healthy storage: one key across reload and tabs.
2. Home: a refresh failure keeps a settled `found` OR `empty` answer for that owner (marked stale). Only an owner with no settled answer is `err`, and only then does the legacy read stand in. A later healthy read restores found.
3. Removal: delete is now `owDelCar(owner, vehicleId)`: ONE atomic DELETE with owner_id AND id filters, returning the removed row. `P` captures the target id; `PC` compares the id read back. Missing => finished; same id => still saved (Try again deletes that exact id); different id => a different car (shown, never deleted, no "still saved"). An unresolved removal survives Keep as a banner above the page (with Check again) and blocks edit, save, class request and Send until confirmed.

## Server
No server or RLS change is needed: the exact-id filter is a PostgREST filter on the existing owner-only delete. See server/NO_SERVER_CHANGE.md.

## Tests (tests/)
common.py, h.py (mock backend; DELETE honours owner and id filters), serve_cf4.py, t1-t6b (CarFlow3 regression), t7 (the three holds, hostile).
