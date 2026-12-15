# OneRide end-of-ride: stars, reasons, tip (next build wave; NOT in this candidate's bundles)
Layout (Lee's Uber screenshot, 15 Dec): driver photo circle; "Rate your trip" + "<weekday> to <place>" (SHIPPED in this candidate);
five outline stars (shipped); divider; "Add an extra for <driver first name>"; "Your trip was <amount>"; sideways-scrolling rounded chips
(COP 2,000 / 5,000 / 10,000 / 20,000; USD 1 / 5 / 10 / 20); "Enter Custom Amount" link; big Submit, disabled until a star is chosen
(shipped). Under 5 stars a reason is required (1-3 shipped; see README). Tip goes to the driver only, never the rider's own OneScore etc.
Server (migration_oneride_tips_v1.sql, rolled-back proof PASS, not applied): ride_tips table (one per ride), ride_tip_options(ride) returns the chips,
limits and trip amount (so shown == charged), ride_tip_create(ride, amount) writes the row the payment step reads.
Still to build before the client block can ship:
 1. wompi-pay purpose "oneride_tip": resolvePurpose reads ride_tips.amount (never a client number); webhook/settle -> oneride_tip_paid(tip, ref) marks paid.
 2. Stripe path for USD rides: ride-money action "tip" (PaymentIntent from ride_tips.amount).
 3. Payout: 100 percent of the tip to the driver through local_payouts (COP) / transfer (USD); no platform fee on tips.
 4. Client block in the review sheet, shown only when ride_tip_options(ride).enabled; Submit saves the review first, then opens the existing pay sheet for the tip.
 5. Wompi sandbox test: approve, decline, double tap, reload mid-payment, webhook replay.
