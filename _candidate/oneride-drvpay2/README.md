# DRVPAY2 (candidate, NOT applied, NOT released). HARD-BLOCK: payment code. Needs Max PASS, then Lee's approval.
Built 18 Dec 2026 on live main. Binding rules from counsel (claude/COUNSEL_ONERIDE_WOMPI_2026-12-18.md, 4:40 p.m. Bogota): the PUBLIC STAYS ON DRIVER-DIRECT. The Wompi ride rail is reachable only for allow-listed test riders (Lee's account) behind a kill switch. Opening it to the public needs Wompi's written yes AND a Colombian transport-lawyer review, then a new migration. This file set has no "on for everyone" setting on purpose.

## Files (apply in this order)
1. `20261218120000_oneride_driver_commission5.sql` (already with Max, in `_candidate/oneride-driver-commission9-20261218/`): the fee tier. 20 percent; 10 percent from the SIXTH paid ride of the Bogota calendar month (rides counted: card or wompi rail, paid, not refunded); frozen on the ride at completion; the driver never sees a percent. DRVPAY2 does not duplicate it. Live today: a fixed 0.20 in `oneride_wompi_paid` and in `ride-money`.
2. `20261218_oneride_drvpay2.sql` (+ `_rollback.sql`): `ride_money_rollout` (kill switch `test_rail_on`, allow list `allow_rider_ids`, default Lee only), `ride_test_rail_for()`, and the new `ride_requests_set_rail()`: public rider -> direct (as today); allow-listed rider -> COP wompi, USD card only if the driver has a Stripe Connect account with payouts enabled, otherwise the booking is refused with `driver_needs_us_payout_account`.
3. `20261218_oneride_drvpay2_privacy.sql` (+ `_privacy_rollback.sql`): the raw Wompi reply (`local_payouts.last_payload`) moves to the internal table `local_payout_private.payloads` through a BEFORE trigger; the driver-readable column stays null. No client effect. Writers are unchanged.
4. OPTIONAL `20261218_oneride_drvpay2_privacy_step2_columns.sql` (+ rollback): column grants so the driver reads only status, amount, dates and the masked destination label. Apply only after Max confirms nothing in the client does `select *` on `local_payouts` (the three payout chunks and a repo search found none).
5. `RIDE_MONEY_GUARD_PROPOSAL.md`: the same dollar-ride guard for EVERY card payment, in the `ride-money` edge function (diff text, not deployed).
6. `UI_STRINGS_PROPOSAL.md`: EN and es-CO text for the refusal (no client release).

## Proof (prepared, NOT RUN on the hosted database)
`PROOF_drvpay2_rolled_back.sql` applies 1 to 3 inside one transaction, runs nine checks, and ends with `RAISE EXCEPTION 'PROOF_RESULT ...'` so nothing can commit: T1 public COP -> direct; T2 allow-listed COP -> wompi; T3 USD with a Stripe driver -> card; T4 USD with a local-only driver -> refused; T5 public USD -> direct; T6 second test rider added -> wompi, kill switch off -> direct for everyone; T7 six paid peso rides of one month -> 20 percent x5 then 10 percent, one payout row each, amounts rounded down to whole pesos; T8 same Wompi reference twice, extra touch, duplicate enqueue -> still one payout, tier frozen; T9 the raw Wompi reply is moved out of the driver-readable column. The hosted run was blocked: the SQL tool's confirmation prompt could not be shown and was cancelled automatically (nothing ran). Max can run it in his disposable database, or the orchestrator can re-run it through the same tool.
The pay-the-driver step (Wompi payout, once per payout, retries, alerts) is the existing `local-payout` pipeline; its mock-Wompi harness is `_candidate/oneride-drvpay1/harness` (30 of 30). DRVPAY2 adds no payout code.

## International cards (answer)
`wompi-pay` takes a Wompi card token from Wompi's own form and sets no country or brand filter; the project's Wompi notes say foreign cards are accepted and charged in pesos. So a US Chase card on a pesos ride pays through Wompi's card form, and the funds sit in the same rail the driver is paid from. NOT verified in production: the last production card attempt (2 Dec) errored. Lee's real test with the Chase card proves it.

## Test plan for Lee (after Max PASS and the apply)
- Test rider = Lee's account (allow-listed). Create a second test account as the driver (approved car, payout = Bancolombia ••9847 on the driver account).
- Pesos ride, small agreed fare (for example 2,000 to 5,000 pesos): rider pays with the Chase card in Wompi's form (or PSE from Bancolombia). Both mark complete. Check: `ride_requests.payment_rail = 'wompi'`, driver_amount = 80 percent, one `local_payouts` row, then the payout to the driver's Bancolombia.
- Dollar ride with the Chase card: driver must have a Stripe Connect account (US bank) or the booking is refused (by design).
- Not yet true for the public: every other rider is still driver-direct.

## What Lee must do (not in code)
1. Fund the Wompi payout account (its balance pays drivers; if short, payouts retry about 2.5 hours, then a person is alerted to pay by hand).
2. Confirm the three payout secrets point at production or sandbox as intended (names: WOMPI_PAYOUTS_API_KEY, WOMPI_PAYOUTS_USER_ID, WOMPI_PAYOUTS_ENV); the pay-in config answers production.
3. One real 2,000 peso payment, then one small real payout to Bancolombia. `PAYOUT_AUTO_ACTIVE` stays false in the client until then.
4. Wompi's written yes (Pagos a Terceros to individuals, caps, the 30-day account-age rule: not found in their published text) and a Colombian transport-lawyer review before any public opening.

## Review rules for Max (Lee, 18 Dec)
Re-review only your earlier blocks plus the diff. Severe holds only for money lost or doubled, data lost, privacy, crashes, or an earlier block unfixed. Minor and pre-existing findings go on a follow-up list.

## Not verified
Client behaviour on a `wompi`-rail booking (the live RideDetail chunk has branches for both rails and an in-app pay sheet; not exercised end to end), a real Wompi production payment, real PostgREST grants for step 2, concurrent completions beyond the advisory lock.
