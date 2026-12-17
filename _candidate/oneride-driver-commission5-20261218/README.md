# OneRide commission5 (candidate, NOT applied, NOT released). Answers Max HOLD on commission4 2103562e.
Base: commission4 (on Integrated2 = production ca43d76b content). Build 20261218100000-commission5.
Client files vs production: index-WguBc3sX.js + app-version.json (same id), new chunks data-25hxw4eG.js, Drivers-tChykpDe.js, History-WKljJFty.js, Home-vJ1lJxkp.js, Request-tJjinF5j.js, RideDetail-jbwqI7V5.js, Vehicle-aC0qtyFu.js. Old chunks kept.
Server files (hard-block, Lee approves; NOT applied): 20261218120000_oneride_driver_commission5.sql (state machine; schema column fee_rate + payment split), 20261218130000_oneride_money_projection_DO_NOT_APPLY_YET.sql (grants).
Release order is SAFE in any order: the client works before AND after the grants migration (rpc missing -> direct read then role strip; rpc present -> role rpc only).
A) Protected-state machine (refunded, refund_failed, cancelled+failed payout, started payout): table in the SQL header. PROOF_v5_state_machine_rolled_back.sql: 49 checks, 0 failures on the commission5 trigger; the SAME proof on the commission4 trigger fails 21 of 49.
B) Money reads: data module selects no money column; ONE rpc ride_money_for_me(uuid[]); driver sees driver_amount (+agreed only on a direct, fee-free rail); rider sees own price. client.test.mjs 23/23 (pre and post); the same test on the commission4 chunk fails (and crashes post: 42501, i.e. old tabs break after the grants until reload).
Real Chromium: browser.run.py 16/16 (rider and booked driver, pre and post).
