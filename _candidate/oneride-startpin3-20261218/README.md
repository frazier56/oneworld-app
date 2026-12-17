# OneRide START PIN v2 (candidate, NOT applied, NOT released): lock and wait states from deadlines + a ticking clock
Replaces startpin1 (7c4837ac) after Max's HOLD (relay MAX-20261217-STARTPIN1-7C4837A): "the Start screen stays locked past the displayed wait" (a one-minute lock still disabled PIN entry 65 virtual seconds later; only a reload recovered it).
Built on production main 9def689d (UATCAP6). Build id 20261218190000-startpin2 (u2 == app-version.json == 20261218190000-startpin2). Server files are BYTE-IDENTICAL to startpin1 (migration, rollback, proof, stubs: sha256 compared); only the client changed.

## Rule (the class fix)
Every time-dependent state the PIN service announces is an ABSOLUTE DEADLINE on two clocks (performance.now and Date.now), re-derived on every render by a ticking clock; no stored boolean. The screen is unlocked when EITHER clock says the wait is over (a suspended tab or a moved device clock can never leave it stuck). The SERVER stays authoritative: once the local deadline passes the next Start tap is SENT, and if the server is still locked it answers with a new wait, which becomes a new deadline.
Ticks: 1 s interval while a deadline exists, plus visibilitychange (visible), focus, online and pageshow. Rider card: a quiet re-read on the same events and on ride status change.

## State table (client states fed by the PIN service)
| State | Source | Client rule | Re-evaluated on |
|---|---|---|---|
| Locked (until) | `pin_locked:N` return, or `start pin locked for N minutes` error | deadline = now + N minutes on both clocks; entry + Start disabled while remaining > 0; text "N minutes" (>1 min left) or "less than a minute" | 1 s tick, focus, visible, online, pageshow, reload (first tap asks the server again) |
| Lock extended | a later `pin_locked:N` | new deadline replaces the old one | every server answer |
| Lock cleared | `pin_wrong:K` (server reset the window), right PIN, "start pin required" | deadline dropped | every server answer |
| Tries left | `pin_wrong:K` | message of that answer; never disables entry; cleared by the next answer | next attempt |
| PIN required | `start pin required` | PIN entry shown, deadline dropped | next attempt |
| Too far | `too far from pickup (m)` | existing Start anyway dialog, resends the SAME PIN with p_override | next attempt |
| Ride booked / not booked | `not booked` error | message + parent refresh; component unmounts when the ride is no longer booked | parent state |
| Rider PIN available / unavailable / none | `ride_my_start_pin` | ok = digits; fail = "PIN unavailable" + Try again (never digits); none (null pin or function missing) = no card; a failed QUIET refresh keeps a good PIN on screen | mount, ride status change, focus, visible, online, pageshow |

## Tests (real exit codes)
- `browser_startpin2_clock.run.py` (real Chromium, Playwright virtual clock, synthetic sessions): 40 pass, 0 fail, exit 0. T1 Max's exact case (1-minute lock recovers on the same open screen at +65 s, the next tap goes to the server with the PIN), EN/es-CO at 320 and 390; T2 every transition (locked 15 -> countdown 13 min -> still locked at +14.5 -> unlocked at +15:01 -> wrong PIN -> locked again (extended) -> opens after the extension -> right PIN); T3 20-minute jump with each return event (visibilitychange, focus, online, pageshow); T4 reload mid-lock (the server decides again); T5 device clock +30 min and -3 h plus server-still-locked after local expiry; T6 tries-left never wedges the box; T7 rider card: failed first read repaired by the online event, a failed quiet refresh keeps a good PIN, later "no PIN" removes the card.
- `browser_startpin1.run.py` (all startpin1 journeys, 3 widths x EN/es-CO x light/dark): first run 120 pass / 4 fail, exit 1: the 4 failures were ONE scenario (rider 390 es-CO light) where the page was still on the sign-in check ("Revisando su One ID…") because two Chromium suites were running at once on a 2-core box. `rerun_one.py` ran that scenario alone: 4 of 4 pass. Total 124 of 124 assertions pass; the one scenario needed a rerun.
- Server proof `run_proof.sh` on a scratch Postgres 16: the live ride_start md5 30278e05... matched, the migration applied, 43 PROOF checks all true (rolled back), rollback restored the exact live function (md5 matched) and left 0 PIN objects.
- `node --check` on index-WguBc3sX.js and RideDetail-yNBw3gEo.js; `check-build-id.sh` OK.

## Files vs main 9def689d
`index-WguBc3sX.js` (RideDetail repoint + u2 only), `app-version.json`, new `RideDetail-yNBw3gEo.js` (old chunk kept), this `_candidate/oneride-startpin2-20261218/` folder. Migration/rollback/proof are FILES, NOT applied.

## Merging
`rebase_onto_main.sh <tree-of-current-main> <new-build-id>` re-derives the same client on any current main (asserts every edit matches once, makes a new content-hashed chunk, repoints the index, sets u2 + manifest, node --check, checker). COMMISSION candidates also edit RideDetail: release one at a time; the other is re-derived on the new tree.

## Not covered
Real PostgREST/RLS, concurrent database sessions, a physical device, geolocation, the push that tells the rider to open the ride. The server tells the driver only whole minutes (ceil), so the local deadline is "N minutes from the answer" (never earlier than the server's); a lock that really ends up to 59 s sooner is recovered by the first tap after the local deadline, or earlier if the device clock passes it.
