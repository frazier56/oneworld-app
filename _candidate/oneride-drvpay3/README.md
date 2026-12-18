# DRVPAY3 (candidate, NOT applied, NOT deployed, NOT released). HARD-BLOCK: payment code. Max PASS first, then Lee's approval.
Built 18 Dec 2026 on live main 76d8c79b (build 20261218980000-payoutlabel3). Replaces DRVPAY2 (05fc3916). ONE exact candidate: the fee tier, the rail routing, the pay-in boundary code and the privacy migration are all in this folder. Nothing else is needed first (commission5 is folded in as 01).
Binding rule from counsel (claude/COUNSEL_ONERIDE_WOMPI_2026-12-18.md): the public stays driver-direct for pesos. Only allow-listed test riders can reach the Wompi ride rail. No "on for everyone" setting exists.

## What is here (apply in this order)
- sql/01_commission5.sql  fee tier folded in unchanged from commission5 (candidate commission9, c391b8c3 logic): 20 percent; 10 percent from the sixth paid ride of the Bogota calendar month; frozen on the ride at completion; refund/terminal-state machine.
- sql/02_rollout_and_rails.sql (+ _rollback)  pilot switch installed OFF with an EMPTY list; one fresh server verdict `ride_rail_allowed(ride, rail)`; authoritative destination capability; booking trigger; reset trigger.
- sql/03_privacy_archive.sql (+ _rollback)  lock, then trigger, then copy, then clear, in one transaction; rollback keeps masking and the archive.
- sql/04_privacy_step2_columns.sql (+ _rollback)  OPTIONAL driver column grants (hides last_payload and processor ids).
- sql/05_ACTIVATE_pilot_lee_only.sql  NOT part of the suite. Run by hand, only after Max PASS + Lee's go + funded payout account.
- edge/_shared/rideRailGuard.ts, edge/ride-money/index.ts (v21, full file), edge/wompi-pay/index.ts (full file) + edge/wompi-pay/wompi-pay.patch.diff (4-line diff vs deployed v29).
- tests/guard.test.mjs  provider-stub tests of the guard and of its wiring (ran: 25 of 25 pass).
- PROOF_drvpay3_rolled_back.sql  disposable SQL proof, begin ... ends with RAISE EXCEPTION, never commits. 55 checks written. NOT RUN (see Not verified).

## Max's five blocks and the fix
1 Pilot not safely off at install / stop incomplete. Seeds OFF and EMPTY. Real executable handlers: ride-money `checkout` and `pay_saved` (card/USD) and wompi-pay `create` with purpose oneride (COP) call the server verdict BEFORE the ride is claimed or any Stripe/Wompi object is created, fresh every time, fail closed (error, empty or contradictory answer = refused, nothing charged). confirm / payout / refund / sweep / status / abandon / webhook never call it, so a payment already initiated reconciles after switch-off. Switch-off or allow-list removal also returns unpaid pilot bookings to direct (except a ride with an open or approved Wompi payment). Activation is the separate file 05.
2 Destination capability. wompi needs a saved payout account of kind bank or nequi with a destination. card needs a Stripe Connect account that is payouts_enabled AND country US AND default_currency usd. Ready but non-US/non-USD -> driver_payout_currency_unsupported; ready with country or currency missing -> driver_payout_capability_unknown (never ok); not ready/missing -> driver_needs_us_payout_account. Used in the booking trigger AND both payment handlers. The refusal copy names the real reason (edge/_shared/rideRailGuard.ts).
3 Archive ordering. `lock table local_payouts in share row exclusive mode` first, trigger second, copy third (ON CONFLICT DO NOTHING so a newer archived value is never replaced), clear last, all one transaction. A writer that waits on the lock then hits the trigger and lands in the archive.
4 Privacy rollback. There is no script that restores raw history to the owner-readable column. 03 rollback removes only the retention helper. Masking and archive stay.
5 Fee dependency and integration. Commission tier folded in as 01. Pay-in boundary is executable (edge/). Proof covers six paid rides 20/20/20/20/20/10, one payout per ride, whole-peso rounding down, same reference twice, duplicate approval, paid-after-cancel, refunded-then-late-write, amount mismatch.
Minor 1: archive rows carry origin (backfill|trigger), first_seen_at, updated_at. Minor 2: retention 24 months (retain_until default now()+24 months; purge_expired_payloads(); scheduling the purge is a separate step, not done).

## Behaviour changes to know about
- USD card for the PUBLIC is unchanged (usd_card_public = true by default) EXCEPT that every card payment now needs a confirmed US dollar payout destination. Today a dollar card payment to a driver with no Stripe account is taken and then stuck at pending_connect; after this it is refused up front. Set usd_card_public = false to make dollar card pilot-only too.
- For test riders only, a booking with a driver whose destination is not confirmed is REFUSED at booking with the capability code (the booking trigger raises). The public is never refused at booking.
- Client strings: the codes are in the `code` field; ride-money returns the English copy. Spanish copy is a client change (UI_STRINGS_PROPOSAL from DRVPAY2 still applies for the old code; new codes need es-CO text).

## Not verified (read this)
- The hosted proof was NOT run: the SQL tool's confirmation prompt was cancelled automatically (0.4 s, nothing ran). Per the rules it was not retried. Max can run PROOF_drvpay3_rolled_back.sql in a disposable copy, or the orchestrator can re-run it through the same tool. Until then every SQL check is unproven; expect that some expectations about side effects of existing triggers (refund request inserts, ride_post) may need a one-line adjustment on first run. I did not invent results.
- Real concurrency (two sessions) was not run. The proof shows the lock is held and the interleaving outcome by hand; it cannot start a second session.
- The edge code was not run against Deno, Stripe or Wompi. Only the guard module and its wiring were tested (node strip-types, 25 of 25).
- Split payments: parts 2..n of a pesos split already started continue through wompi_split_next without the guard (they are an initiated operation). After a switch-off the remaining parts of a split already begun can still be charged. A new split cannot start.
- A Wompi payment already approved for a ride that was returned to direct still settles (oneride_wompi_paid does not check the pilot, by design).

## Pre-existing, not changed here
- public.local_payouts.last_payload is still a column on a driver-readable table; it is now always NULL, but the column itself is not dropped (dropping a column needs your schema approval). 04 hides it from the client.
- The deployed `oneride_wompi_paid` still has no pilot check (reconciliation must work). `wompi-pay` LIVE_SMOKE_USERS allow-list is unchanged.
- ride-money `RATE` 0.20 for card rides is overwritten at completion by the 01 freeze trigger; the function constant is left as is.

## What Lee must do (not in code)
1. Fund the Wompi payout account.
2. Confirm the payout secrets (WOMPI_PAYOUTS_API_KEY, WOMPI_PAYOUTS_USER_ID, WOMPI_PAYOUTS_ENV) point where intended.
3. Make one real 2,000 peso payment, then one real payout to the Bancolombia account. PAYOUT_AUTO_ACTIVE stays false until then.
4. Wompi's written yes and a Colombian transport-lawyer review before any public opening.
Then, and only then, run sql/05.
