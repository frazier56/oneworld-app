# OneRide commission3 (candidate, NOT applied, NOT released)
Fixes Max's HOLD on commission2 fedf52e3 and adds the server payout the rides UI waits for (integrated1 af20d1db keeps Accept disabled until the server sends driver_amount).

Files
- 20261218090000_oneride_driver_commission3.sql: cumulative migration (replaces the v2 file). Adds ride_requests.fee_rate (SCHEMA CHANGE, Lee), rate/split functions, completion trigger, oneride_wompi_paid (rate from the database), oneride_open_offer_payout.
- PROOF_v3_rolled_back.sql: rolled-back proof (ends with a raised exception). NOT RUN: the database tool's confirmation could not be shown to Lee and cancelled itself (nothing ran).
- apply_client_commission3.py + client.test.mjs: client patch on integrated1 RideDetail (new chunk, index repoint, same build id in index and manifest).
- PRIVACY_FLAG_FOR_LEE.md: the grants/RLS exposure, evidence, proposed fix. NOT changed.
- Edge step is unchanged from commission2: apply_ride_money_v21.py in _candidate/oneride-driver-commission-20261217 (hard-block, Lee approves; reads the rate from the database).

Max's five points
1 Tie: rate counts every committed paid completion of the Bogota month (no upper time bound inside the month) under the per-driver advisory lock: same-instant fifth = 20%, sixth = 10% in commit order; frozen on the row, so a retry never changes it; a completion with an earlier timestamp that commits later still counts the committed ones.
2 Staged card write: trigger now fires on paid_amount, platform_fee, driver_amount, payout_status, fee_rate writes too. For a completed ride it ignores any written fee_rate (keeps the frozen one) and rewrites platform_fee + driver_amount from it in the same row (100.05 at 10% = 10.01 / 90.04). A payout already started (not pending) is never rewritten.
3 Fallback: on error the row is set to 20% and its split recomputed at 20% (20.01 / 80.04 on 100.05); the alert carries that rate and the real row amounts.
4 Privacy gate: not fixable in this candidate (grants/RLS). Evidence and proposal in PRIVACY_FLAG_FOR_LEE.md. Client shows no percent, no range, no rider amount.
5 Singular copy: "1 ride to a higher payout this month." / "Falta 1 viaje para un pago mayor este mes."

Open-offer payout: oneride_open_offer_payout(ride) returns only this driver's payout (rate as of now; final tier frozen at completion), only for an open priced offer the driver was sent. Null otherwise. The row's driver_amount still wins when present.

Release order if Max passes: Lee approves schema + payment split -> migration -> ride-money v21 edge -> client. The client is safe before the database: the RPC fails, Accept stays disabled, no tier line.
Rollback: drop trigger oneride_fee_freeze_t, drop oneride_open_offer_payout; redeploy ride-money v20; restore oneride_wompi_paid with fixed 0.20; fee_rate column can stay.

Pre-handoff gate (one line per class)
1 late reads: RPC result only fills a null state; a late result for another ride is ignored by the effect cleanup (x flag, keyed on ride id). 2 failed calls: RPC/rate failure keeps Accept disabled and no tier line; never shows a number it did not get. 3 reload: nothing stored client side; payout refetched on mount. 4 double actions: unchanged accept path; completion tier frozen once. 5 manual beats auto: server ignores written fee_rate after completion. 6 EN and es-CO written, light/dark reuse existing classes. 7 none. 8 new column + functions with grants (authenticated only on the two driver-scoped functions). 9 pins: new chunk hash, node --check, index id == manifest id, hard-block counts untouched (no 8.99 constant, no Stripe, no auth, no RLS). 10 adjacent suites untouched: only RideDetail changes vs integrated1.

NOT RUN: the SQL proof (confirmation could not be shown), distinct database sessions for the tie, ride-money v21 on the full edge source, Stripe/Wompi runtime, browser run of the patched chunk (string and logic tests only: 13/13), real authorization fixtures.
