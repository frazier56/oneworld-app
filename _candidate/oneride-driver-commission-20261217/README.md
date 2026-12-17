# OneRide driver commission - candidate (NOT applied, NOT released)

Rule (Lee, 16 Dec 2026, 11:20 p.m. Eastern): 20 percent platform fee; after five completed rides in the calendar month (America/Bogota) the fee is 10 percent, driver keeps 90.
Decision made here (state it to Lee): the SIXTH completed ride of the month onward is 10 percent. All completed rides count (any rail, any currency). The tier is set when the ride completes and frozen on the ride (fee_rate). A ride paid before it completes gets the current rate provisionally and is re-set at completion.

Files
- 20261217190000_oneride_driver_commission.sql - adds ride_requests.fee_rate (SCHEMA CHANGE, needs Lee), oneride_fee_rate_for / oneride_ride_fee_rate / oneride_my_fee_rate, completion trigger oneride_fee_freeze_t, and oneride_wompi_paid with the fixed 0.20 replaced. Only the OneRide ride split. No 8.99 percent constant, no Stripe webhook, no auth, no RLS.
- apply_ride_money_v21.py - turns the live ride-money v20 source into v21 (rate from the database, fee_rate stored, payout uses the frozen rate). Needs the v20 source from get_edge_function.
- apply_client_commission.py - patches the live RideDetail chunk: driver "You receive" uses the driver's real rate instead of the hardcoded 80 percent, plus one line "You keep 80 percent. After 5 rides this month, 90 percent (N to go)" / "You keep 90 percent this month." EN + Colombian Spanish. Passenger screens untouched. Re-run it on the current main at release time (Request polish builds also touch index).
- The branch tree already contains the patched RideDetail chunk, index and manifest (build 20261217190000-oneridecommission, index and manifest ids identical).

Release order if Max passes: migration (Lee approves schema + payment split) -> ride-money v21 deploy -> client. The client is safe before the database: if the rate read fails the driver sees the old 80 percent and no tier line.
Rollback: redeploy ride-money v20; drop trigger oneride_fee_freeze_t; restore oneride_wompi_paid from the v20 text (0.20 fixed). fee_rate column can stay.

Pre-handoff gate (one line per class)
1 late reads: client rate read only fills a null state; the server re-sets the tier at completion. 2 failed calls: rate RPC failure keeps the 80 percent display and no tier line; edge fee read failure falls back to 0.20 and completion trigger corrects it; trigger errors never block a ride and raise an ops alert. 3 reload/resume: nothing stored client side. 4 double actions: fee_rate frozen once completed; payment functions unchanged idempotency. 5 manual beats auto: trigger overwrites any client-written fee_rate at completion; a transferred payout is never rewritten. 6 EN/CO Spanish: both lines written, light/dark use existing classes. 7 resume overwrite: none. 8 new column and functions: grants written (service_role for internal, authenticated for the driver's own view). 9 pins: hash-pinned files, node --check ESM pass, hard-block counts untouched. 10 adjacent suites: sign-in, feed, passport untouched.

UNPROVEN: the SQL proof on disposable rows did NOT run (the database tool asked for a confirmation that could not be shown, so nothing was executed). The proof script is /tmp-only; rerun it as one rolled-back DO block before Max. Edge script tested only on a fixture of the anchor lines, not the full v20 file. Client never run in a browser. Stripe card path not exercised. Cancel-fee share rate left as it is (no 0.2 constant found in its function).
