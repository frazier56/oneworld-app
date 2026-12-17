# OneRide privacy gate: driver and rider can read each other's money (NOT changed, needs Lee's approval)

Evidence read from production on 18 Dec 2026 (read-only queries, no change made):
- One SELECT policy on ride_requests: `ride_requests_read` = `rider_id = auth.uid() OR ride_is_target(id)`. A targeted or booked driver can read the WHOLE row.
- `authenticated` has table SELECT on all 44 columns, including offer_amount, agreed_amount, paid_amount, platform_fee, driver_amount (and fee_rate once the column exists).

So today a driver can read the rider's offer and what the rider paid, and a rider can read driver_amount and platform_fee. A driver can work out the rider price and the fee. Lee's rule (16 Dec): each side sees only its own number.

This candidate does NOT fix it (RLS / grants / schema are on the hard-block list). What commission3 does ship: the driver screens show a payout only from `oneride_open_offer_payout` / the frozen row, no percent, no range flag, no rider amount in the UI.

Proposed separate change (Lee approves, then Max tests with isolated actor fixtures):
1. `revoke select on public.ride_requests from authenticated;` then re-grant column SELECT excluding: platform_fee, driver_amount, paid_amount, fee_rate, stripe_* for riders, and excluding offer_amount, agreed_amount, paid_amount, platform_fee, fee_rate for drivers (column grants are per role, so split by role through two SECURITY DEFINER views or RPCs: `ride_row_for_rider(id)` returns price paid only, `ride_row_for_driver(id)` returns the driver's payout only).
2. Move the client reads (RideDetail, data hook: offer_amount, agreed_amount, paid_amount, driver_amount, payout_status) onto those RPCs in the SAME release, or screens break.
3. Fixture test: rider session cannot read driver_amount/platform_fee/fee_rate; driver session cannot read offer_amount/agreed_amount/paid_amount/platform_fee/fee_rate; both can still load their own ride.
Nothing here is applied.
