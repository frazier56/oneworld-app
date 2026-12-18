# ride-money (Stripe) guard, PROPOSAL (edge function, NOT deployed)
Why: Stripe cannot pay a Colombian bank account. Today `ride-money` takes a dollar card payment for ANY booked ride and only afterwards finds the driver has no Stripe account (`payout_status = pending_connect`, money kept). The trigger guard in `20261218_oneride_drvpay2.sql` covers only the test riders; this covers every card payment, public included.
Change (live source: `ride-money/index.ts`, v20). Add a helper and call it in BOTH `checkout` and `paySaved`, after the currency checks and BEFORE the ride is claimed or a Checkout session is created:

```ts
async function driverCanBePaidByStripe(ctx: Ctx, driverId: string | null): Promise<boolean> {
  if (!driverId) return false;
  const { data } = await ctx.svc.from("stripe_connect_accounts").select("stripe_account_id, payouts_enabled")
    .eq("user_id", driverId).maybeSingle();
  return !!data?.stripe_account_id && data.payouts_enabled === true;
}
// in checkout, after: if (!STRIPE_CURRENCIES.includes(currency) || !(minor > 0)) ...
if (!(await driverCanBePaidByStripe(ctx, ride.booked_driver_id)))
  return reply({ error: "This driver has no US payout account yet, so a dollar card payment can't be paid out.", code: "driver_needs_us_payout_account" }, 409);
// in paySaved, same line, before the compare-and-set claim.
```
Hard-block class (payment code): Max PASS, then Lee. The RATE constant (0.20) in `ride-money` is overwritten at completion by the commission5 freeze trigger (card rides count towards the tier); keep it in step when commission5 is applied.
