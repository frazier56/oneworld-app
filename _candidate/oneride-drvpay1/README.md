# DRVPAY1: Colombian driver payout flow (18 Dec 2026)

**Hard-block area (payment code). This candidate changes no code.** Nothing here is applied, deployed or released.

## The finding, in one line
The whole flow Lee asked for is already built and live in the database. There is nothing to rebuild. What is missing is switching it on, one fee rule, and one real test payout.

## What already exists (read from the live database and the live edge functions)
1. **Queue on completion.** When a ride is paid through Wompi and completed (or cancelled with a fee share), a trigger on the ride adds one payout row for the driver. One ride gives one row (a unique key on source and ride makes a second completion do nothing).
2. **Whole pesos.** The amount is rounded down to whole pesos before it is queued.
3. **Daily or immediate.** OneRide drivers are paid once a day by default. The cutoff is 5 a.m. Bogota. All of a driver's rides before the cutoff become one payout per bank account. A driver who turns the toggle off is paid after each ride, at once.
4. **Wompi payout.** The function `local-payout` pays through Wompi "Pagos a terceros". It uses one reference and one idempotency key per attempt, looks the payment up by reference before it ever resends, retries refused payouts with back-off (up to six attempts), and raises an ops alert on failure, with a "pay by hand" fallback. The amount goes to Wompi in cents, which Wompi's docs confirm ("must be in cents").
5. **No account yet.** If the driver has no saved account the payout waits with the reason `no_payout_account` and the driver gets one notice. It is picked up on its own when they add the account.
6. **Privacy.** The driver can read only their own payout rows. Nobody else can. The rider's price is not in the payout row.
7. **It is running.** The job that calls `local-payout` runs every 2 minutes. Its answers are `ok` with `formed: already_ran`, not `enabled: false`, so the three Wompi payout secrets ARE set. I could not see which environment (sandbox or production) they point at.

## Corrections to the earlier audit
- "The driver's share is never queued" was not a code gap. The one sandbox ride (15,000 pesos, 29 Oct) is still `booked`. It was never completed, so the trigger never fired.
- "Could not confirm the payout secrets" is now answered: they are present (inferred from the live sweep answers).

## The real gaps
1. **Pesos pay-in is switched off.** A trigger forces every new booking to the driver-direct rail ("Local payments for Colombia are not live"). So no real ride can reach the Wompi rail, and no payout can be queued, until pay-in is enabled and the first real production payment works. This is the activation switch, not a bug.
2. **The fee tier is not applied.** `oneride_wompi_paid` still takes a fixed 20 percent. The "10 percent after five paid rides a month" rule lives in the separate commission candidate (`candidate/oneride-driver-commission9`, with Max, not applied). It is compatible with the queue (it sets the final driver amount before the queue trigger runs). Apply it before real money flows, or the first drivers get 80 percent where Lee decided 90 percent after five rides.
3. **The payout account must hold money.** Wompi pays from its own payout account. If it is short, Wompi answers `EXC_008`. The logic retries for about two and a half hours, then gives up and asks a human to pay by hand. Lee must confirm that account is funded (or topped up) before the first real payout.
4. **Wompi's own rules (unconfirmed).** The earlier notes say the payee's bank account must be older than 30 days and the first payout may be held 30 more days. Confirm with Wompi when the first test payout is made.
5. **Legal.** Wompi allows collecting only for One World's own sales. Drivers can be paid through Wompi only as One World's suppliers, and that is the open counsel question (Ley 336 transport exposure). Nothing here changes that.
6. **Minor, check at the first sandbox payout.** The driver can read their own payout row, including `last_payload`, which stores Wompi's reply. Confirm that reply holds no full account number. If it does, move that column out of the driver's read access.

## What was tested
- **Harness (ran, 30 of 30 passed):** `harness/test.ts` runs a copy of the real payout logic against a fake Wompi and an in-memory model of the queue states. It proves:
  - a paid ride pays once, in cents, with one reference and one key;
  - paying again is skipped;
  - a 500 or a timeout never causes a second payment, because the next sweep finds it by reference (a late original is found through the idempotency conflict, not duplicated);
  - a refused payout (balance) is retried with a new reference and ends as one payment, with one alert;
  - a failed transaction is never resent and goes to a human;
  - an unmatched bank sends nothing at all;
  - six refusals end with a pay-by-hand alert;
  - the daily driver is left for the 5 a.m. batch;
  - a driver without an account waits with the reason;
  - one bad row does not stop the others.
  `harness/logic.ts` is a hand-copied transcription of the deployed `onepay-payout/logic.ts` (not deployed from here). Re-copy it if the deployed file changes. The queue model is my model of the SQL, so it is only as true as my reading of that SQL.
- **Hosted database proof (NOT RUN):** `sql/PROOF_existing_pipeline_rolled_back.sql` runs the whole ride-to-payout story on synthetic rides in one transaction that always rolls back (completion queues once, double completion stays one row, three owed items (two rides and one cancel-fee share) become one batch of 2,300,000 minor units, paid-by-hand rides are not paid twice, the immediate driver is claimed for Wompi once, a driver with no account waits with a notice and is picked up after adding one, privacy as a driver and as a rider). The Supabase tool's confirmation prompt could not be shown and was cancelled automatically, so nothing ran. A cancelled prompt is not permission, so I did not retry or work around it. The orchestrator can run it from the same tool when Lee is at the desktop app.

## What needs Lee
1. Say which environment the payout keys point at (sandbox or production). I cannot read the secret value.
2. Confirm the Wompi payout account is funded, or how it gets funded.
3. A real 2,000 peso payment from your own Nequi (checklist item A6) so pesos pay-in has succeeded once in production.
4. One small real payout (for example 5,000 pesos) to your own Bancolombia, after Wompi's account-age rule allows it.
5. The legal go from counsel and Wompi's written yes on "rides as our own sales, drivers as suppliers". Nothing else turns it on.

## What needs Max
This candidate holds no code to pass. Please read the findings and the unrun proof script. The payment-code work that does change money (the fee tier in commission9) stays with its own hold history. Review rule applies: re-review prior blocks plus the diff; pre-existing and minor items go to a follow-up list.

## Order to switch it on safely
1. Commission9 passes Max, then it is applied.
2. Confirm payout env and funding.
3. Run the hosted proof script (rolled back).
4. Sandbox payout test with a synthetic ride and a driver account in the Wompi sandbox.
5. Enable pesos pay-in; one real 2,000 peso payment.
6. Legal go. Then one real small payout. Then turn `PAYOUT_AUTO_ACTIVE` on in the app and remove the "not active yet" line.
