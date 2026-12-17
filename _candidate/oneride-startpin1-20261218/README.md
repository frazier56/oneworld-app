# OneRide START PIN (candidate, NOT applied, NOT released)
Council P0 (15 Dec audit, gap 5). The rider tells the driver a 4-digit PIN and the driver must enter it to start the ride, so a ride cannot start (and be charged) without the two people meeting.
Built on production main 9def689d (UATCAP6, build 20261218140000-uatcap6). Build id 20261218150000-startpin1.

## What changes
Server (HARD-BLOCK: schema, grants, ride_start. FILES ONLY; Lee's standing database yes of 12:08 a.m. 17 Dec covers the apply AFTER Max PASS):
- `20261218150000_oneride_start_pin.sql`: new table `ride_start_pins` (RLS on, NO policies, NO grants; the PIN is never a column of ride_requests, which the driver can read), internal `ride_start_pin_ensure`, rider-only `ride_my_start_pin(p_ride)`, and `ride_start(..., p_pin text default null)` replacing the live 4-argument function (the old signature is dropped so named-argument calls stay unambiguous).
- Check order inside ride_start (all live checks kept, in order): sign in, own ride, booked, paid on card, arrived, **PIN**, 300 m geofence/override.
- PIN rules: none sent -> exception `start pin required`; locked -> exception `start pin locked for N minutes`; wrong -> RETURNS `pin_wrong:<left>` (a return, not a raise, so the attempt count is committed); 5th wrong -> RETURNS `pin_locked:15` and locks 15 minutes (attempts reset for the next window); right -> continues; PIN marked consumed on start. A wrong PIN is only checked after the ride is otherwise startable, so it cannot be probed earlier. The ride row stays locked FOR UPDATE for the whole call (taps are serialised per ride).
- Rides booked BEFORE the migration (and today's one booked, paid ride): no PIN row. The row is created lazily and PERSISTED when the rider opens the ride (`ride_my_start_pin`) or on a wrong-PIN return. A driver tap with no PIN raises, which rolls back its own lazy insert (nothing to persist: no attempt was made). So the rider must open the ride once to see the PIN; nothing booked is broken, it just needs the PIN from now on.
- `ROLLBACK_start_pin.sql`: restores the EXACT live ride_start (md5 of prosrc 30278e0557efe99dea7601d10e4233be) and removes the PIN objects. Proven below.
- Not added on purpose: a new `ride_events` event for wrong PINs (the table may carry an event CHECK I cannot see from here). Follow-up: an ops alert on repeated wrong PINs.

Client (new content-hashed chunk `RideDetail-UiVlDvm0.js`, old chunk kept; index repointed; index u2 == app-version.json == 20261218150000-startpin1):
- Rider, ride booked: a large PIN card ("Your start PIN. Tell it to your driver once you are in the car." / es-CO). No PIN card on an older server (function missing = feature absent, no error text). A failed read shows "PIN unavailable right now." + Try again and NEVER digits.
- Driver: the first Start tap sends NO `p_pin`, so an older server starts the ride exactly as before. A newer server answers `start pin required` and the screen switches to a one-row numeric entry (digits only, max 4, "Start ride" button on the same row). Wrong PIN: "That PIN is wrong. N tries left." and the box clears. Locked: "Too many wrong PINs. Try again in N minutes." and the box is disabled. A right PIN that is too far from the pickup shows the existing "Start anyway" dialog, which resends the SAME PIN with p_override.
- Works in ANY order: client before the migration (no PIN UI), client after (PIN UI), migration before the client (old client: driver tap shows its generic "Couldn't start the ride" message until the update prompt reloads it; nothing breaks, no ride starts without the PIN).

## Proof (real exit codes are in the handoff)
- `run_proof.sh "<psql args>"` on a scratch Postgres 16: builds stubs (`scratch_stubs.sql`: only what ride_start touches, NOT the real schema), applies the LIVE ride_start (md5 verified equal to production), applies the migration, runs `PROOF_start_pin_rolled_back.sql` (43 checks, raises PROOF_RESULT so everything rolls back), runs the rollback and re-checks the md5.
- `browser_startpin1.run.py <tree>` (SITE2=<full production tree>): real Chromium, synthetic sessions, rider and driver at 320/360/390, en-US/es-CO, light/dark, both server states.
- `check-build-id.sh <tree>` and `rebase_onto_main.sh <tree> <new-build-id>`.

## Merging (the index and manifest are edited by other candidates too)
Release this ONE at a time. If main moved, run `rebase_onto_main.sh <tree-of-current-main> <new-build-id>`: it rebuilds the same RideDetail chunk from the CURRENT RideDetail chunk the index imports (asserts every edit matches once), repoints the index, sets u2 + the manifest, node --checks, and runs the checker. Verified on a simulated moved main (same chunk content, new build id). COMMISSION8 also edits RideDetail: whichever releases first, the other must be re-derived on the new tree (this script re-derives mine; the commission script re-derives theirs).

## Not covered
Real PostgREST/RLS (no Docker here; the scratch proof uses roles and has_table_privilege), concurrent database sessions, a physical device, the real Wompi/card start flow, a real geolocation read, the notification that tells the rider to open the ride. Ops alert on repeated wrong PINs is not built.
