# OneRide start PIN: STARTPIN3 (client rebuild; fixes Max's HOLD on STARTPIN2 85ddf65b)

Build id `20261218200000-startpin3`. Base: production main `c4839fc93d17897b35720f798746bbf20aa1aa26` (photoshrink3 preserved).
Server and migration files are byte-identical to startpin1/2. Files, NOT applied. No database change in this build.

## What was wrong
Start was a set of independent booleans (distance confirmation, lock, PIN entry). A lock could arrive while the confirmation was open and both lived on. "Start anyway" stayed enabled during the lock, and after expiry the stale confirmation hid PIN entry.

## The fix, as a class
The Start screen is ONE pure reducer (`owSpStep`) with one state object `{far, need, lk, msg}`. The phase is derived and exposed as `data-ow-phase`.
Rule in the reducer: a live lock and an open confirmation can never coexist. Every answer that changes PIN, lock or ride state closes the confirmation in the same step. The confirmation can only be opened by a distance answer while no lock is live.
Render also guards: `far = locked ? null : s.far`, "Start anyway" is `disabled` while busy or locked. Expiry is the 1 s tick plus visibility/focus/online/pageshow, on absolute deadlines on BOTH clocks (performance.now and Date.now): live only while both say so.

## State table (phase -> what is on screen)
| phase | on screen |
|---|---|
| idle | Start ride button |
| submitting | button/entry disabled, busy text |
| confirming-distance | confirmation (Start anyway, Not yet); no PIN entry |
| pin-entry | PIN input + Go, enabled; message if any |
| locked | PIN entry visible and DISABLED, wait text; no confirmation; no Start anyway |
| started | screen navigates on |

## Event -> transition
ok: reset. wrong: close confirmation, entry, lock cleared, "N tries left". locked: close confirmation, entry disabled, deadline set. required: close confirmation, entry. far: opens confirmation only if no live lock. farNo ("Not yet"): back to entry. state (arrived first / not paid / not booked): close confirmation, message. net (connection error): confirmation STAYS open, Start anyway enabled, message. tick after expiry: lock, confirmation and message cleared, entry enabled. reset (ride id change): initial.

## Overlays reachable from Start x transitions (all tested)
Overlays: distance confirmation, Start anyway button, PIN entry, wait/lock text, error text. Transitions: lock (answer and error form), expiry, wrong PIN, PIN required, locked-again, arrived first, not paid, not booked, network error, Not yet, time passing, backgrounded + visibilitychange/focus/online/pageshow, reload, Start anyway with override. In EN and es-CO, 320/360/390 widths, light and dark.

## Tests (real exit codes)
- `reducer_exhaustive.test.mjs <chunk>`: 25765 pass 0 fail over 10049 (state,event,clock) combinations, 330 reachable nodes, both clocks incl. disagreeing clocks. exit 0. (REDUCER_OUTPUT.txt)
- `browser_startpin3_state.run.py`: 155 pass 0 fail, exit 0. Max's exact case in every language/width (+dark), every closing answer, network error keeps dialog, Not yet, D (lock, expiry, far, lock again), E (4 return events), F (reload). (BROWSER_OUTPUT_startpin3_state.txt)
- `browser_startpin2_clock.run.py` (startpin2 clock suite on this build): 40 pass 0 fail, exit 0.
- `browser_startpin1.run.py` (journeys): 124 pass 0 fail, exit 0.
- Server proof `run_proof.sh` (scratch Postgres 16): 43 keys, none false; live md5 30278e05... before and after rollback; pin objects left after rollback 0 0. exit 0. (PROOF_OUTPUT.txt)
- `node --check` on index-WguBc3sX.js and RideDetail-fGMiRDmD.js: OK. `check-build-id.sh`: u2 = manifest = 20261218200000-startpin3, ridedetail RideDetail-fGMiRDmD.js, OK.

## Files vs main c4839fc9
Modified: `index-WguBc3sX.js` (u2 + chunk repoint), `app-version.json`. Added: `RideDetail-fGMiRDmD.js` (old RideDetail-ODBcZFYc.js kept). Everything else unchanged.
Rebuild on any new main: `rebase_onto_main.sh` (asserts old chunk name appears exactly twice).

## Not covered
The separate startpin2 "updater 92/92" script was not re-run in this fork; only the build-id check ran. No device/real-server run. Driver pay / commission chunk edits (COMMISSION9) share RideDetail: whichever releases second must be re-derived.
