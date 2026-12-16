# Train D3: navigation hand-off, rider live map, Share trip, live-traffic route preview
Based on D2e (a4117625). Build 20261217040000-traind3. `node build.js` rebuilds the chunks from git (names.json lists them).
Migration 20261216c_oneride_train_d3.sql (APPLIED 16 Dec, see project doc ONERIDE_DB_APPLIED item 6), rollback + assertions_d3.sql (rolled-back proof).
Tests: `ROOT=/tmp/d3/ node test/{ride,page,price}.test.js` (118 / 45 / 36). D2e: `server_stop.test.js new <ride chunk>` 50/0.
Public page /trip/<token>: noindex, no-referrer, POST RPC (not cacheable), answers nothing unless the ride is live and D2e sharing is ON.
Not built: native background tracking (web stops publishing when the app is in the background).

## Update: rebased on D2f (bebbd167) + D3b
- Base is now D2g 0a433be9 (versioned sharing; OwLiveMap takes D2g's version guard). Earlier: D2f bebbd167 (OwShare/publish/stop untouched; OwLiveMap carries D2e/D2f loc0/skew/gone logic).
- Migration `20261216e_oneride_train_d3b.sql` (applied, proof `assertions_d3b.sql`): public trip function returns rows only for the CURRENT sharing_session (sharing on, session non-null, ride booked/in_progress, location row of that session, under 10 min); destination hidden by default (`show_destination` on the share row, rider-only toggle `ride_trip_share_set_destination`), `progress_pct` added.
- Public page shows progress and minutes; destination only if the rider turned it on.
- Tests: ride 126, page 52, price 36, D2f server_session 71/71, D2f browser_trace 14/14 x8, D3 real-browser sweep 28/28 x8, request preview 6/6.
- Pending: D2g (versioned sharing state) rebase: public function must use the server row's session AND version.

- D2g rebase: no SQL change needed. ride_trip_public already reads session from the server row (sharing on, session non-null, location row of that session), D2g bumps version/clears session on Stop and ride end; D3b proof columns unaffected.

## D3c (fixes for Max's D3 hold, items 2-4; item 1 is D2h/D2i)
- Public link is bound to the driver booked when it was created (`ride_trip_shares.driver_id`, migration `20261216h_oneride_train_d3c.sql`, applied; rollback and `assertions_d3c.sql` alongside). Reassignment revokes the old link for good (trigger on `booked_driver_id`), the replacement gets a link only by creating one.
- Route preview says "traffic at pickup" only when every leg has `duration_in_traffic`; otherwise "estimate" and the price carries the qualifier, EN and CO.
- One cutoff for signed-in and public: dim at 90 s, clear at 5 minutes (`OW_GONE_S`, `GONE_S`, SQL 5 minutes); copy says so. The 10-minute public window is gone.
- Tests: ride 126, page 56, price 39 (jsdom); real browser sweep 8 configs on D2g, 4 on D2h, all pass.
