/**
 * ride-money — OneRide's money step (ONERIDE overlay 8, 10 Oct 2026). One function, five actions.
 * Lee, 10 Oct 2026: OneRide's cut is 20 percent of each ride; the driver keeps 80 percent.
 *   checkout (rider) · confirm · payout · refund (either party) · sweep (cron, x-sweep-secret).
 * PUB30 11 Oct: payout is made in the charge's SETTLED currency and waits until the charge has settled
 * (proved on staging in Stripe test mode: a COP charge settles in USD); the sandbox is a valid return address.
 *
 * v10 (ONERIDE lane, 12 Nov 2026 — RD-6, NOT DEPLOYED): pay a booked ride with a card saved in the Vault.
 *   config   (anyone) → { savedCard: true }. The app lights "Pay in app → Vault" only when it sees this,
 *            so before this version is deployed the app keeps today's behaviour.
 *   pay_saved (rider) → { paymentMethodId: payment_methods.id }. The amount comes from the ride, never the
 *            app. A direct-rail booking becomes card-rail under a compare-and-set (only from payment_status
 *            'none'), the saved card is charged off-session with an idempotency key, and the result goes
 *            through the SAME `confirm` checks (metadata, currency, amount) as Checkout. If the bank needs the
 *            cardholder (3-D Secure) or the off-session charge fails, the rider gets a Checkout page for the
 *            same ride (the v9 path), so nothing new is trusted. A failed attempt puts the rail back.
 *   The 80 percent payout, refunds and the sweep are unchanged: a card ride is a card ride however paid.
 *
 * v11 (wompi-colombia-all, 12 Nov 2026 — Lee: "Stripe is for United States transactions only. Any payment
 *   involving Colombia or pesos goes through Wompi"): Stripe charges US-dollar rides ONLY. checkout and
 *   pay_saved refuse a peso ride with code "pay_in_pesos" BEFORE anything is charged; the app pays it on the
 *   shared pesos sheet (Nequi, PSE or card in pesos → wompi-pay purpose "oneride" → oneride_wompi_paid), and
 *   the driver's 80 percent is paid by local-payout (migration 20261112i2). confirm / payout / refund / sweep
 *   still finish any card ride that already exists, whatever its currency, so nothing in flight is stranded.
 *   config now also says which currencies the card rail takes: { savedCard: true, currencies: ["USD"] }.
 *
 * v21 (DRVPAY3 candidate, 18 Dec 2026 — NOT DEPLOYED, hard-block payment code, Max PASS then Lee): a NEW payment is started only when the
 *   server says so. checkout and pay_saved ask public.ride_rail_allowed(ride, "card") (shared/rideRailGuard.ts) BEFORE the ride is claimed or a
 *   Stripe object is created: the driver's destination must be a US dollar Stripe Connect account that can receive payouts (or the booking is
 *   refused with the exact reason), and, only if the rollout row says usd_card_public = false, the rider must be on the pilot list. Failures of the
 *   check refuse the payment (fail closed). confirm / payout / refund / sweep are UNCHANGED and never ask: a payment already started still settles.
 */
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { rideRailAllowed, railRefusal } from "../_shared/rideRailGuard.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sweep-secret",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const RATE = 0.20;
/** v11: the only currency Stripe charges for a ride. Pesos go through Wompi (wompi-pay, purpose "oneride"). */
const STRIPE_CURRENCIES = ["usd"];
const PESOS_REFUSAL = { error: "Rides in pesos are paid in the app with Nequi, PSE or a card in pesos.", code: "pay_in_pesos" };
const RETURN_BASES = [/^https:\/\/app\.oneworldlabs\.ai$/, /^https:\/\/app\.oneworldlabs\.ai\/sandbox$/, /^https:\/\/www\.oneworldlabs\.ai\/sandbox$/, /^https:\/\/oneworldlabs\.ai\/sandbox$/];
const DEFAULT_BASE = "https://app.oneworldlabs.ai";
const COLS = "id, rider_id, booked_driver_id, status, currency, agreed_amount, payment_rail, payment_status, stripe_checkout_session_id, stripe_payment_intent_id, paid_amount, platform_fee, driver_amount, paid_at, refunded_at, stripe_transfer_id, payout_status, started_at, completed_at";

type Ride = Record<string, any>;
type Res = { ok: boolean; already?: boolean; pending?: boolean; error?: string; nothing?: boolean; refunded?: boolean; paid?: boolean; transferred?: boolean };
type Ctx = { stripe: Stripe; svc: any };

const toMinor = (n: number) => Math.round(Number(n) * 100);
const split = (minor: number) => { const fee = Math.round(minor * RATE); return { fee, driver: minor - fee }; };

async function post(ctx: Ctx, from: string, to: string, ride: string, event: string, text: string, title: string) {
  const { error } = await ctx.svc.rpc("ride_post", { p_from: from, p_to: to, p_request: ride, p_event: event, p_text: text, p_title: title });
  if (error) console.error(`[ride-money] message ${event} on ${ride} failed:`, error.message);
}

async function confirm(ctx: Ctx, ride: Ride): Promise<Res> {
  if (ride.payment_status === "paid" || ride.payment_status === "refunded") return { ok: true, already: true };
  let pi: Stripe.PaymentIntent;
  if (ride.stripe_checkout_session_id) {
    const session = await ctx.stripe.checkout.sessions.retrieve(ride.stripe_checkout_session_id);
    if (session.payment_status !== "paid") return { ok: false, pending: true };
    pi = await ctx.stripe.paymentIntents.retrieve(String(session.payment_intent));
  } else if (ride.stripe_payment_intent_id) {
    /* v10: a saved-card charge has a payment intent and no Checkout session. */
    pi = await ctx.stripe.paymentIntents.retrieve(ride.stripe_payment_intent_id);
    if (pi.status !== "succeeded") return { ok: false, pending: pi.status === "processing" };
  } else return { ok: false, error: "This ride has no payment started." };
  const expectMinor = toMinor(ride.agreed_amount);
  if (pi.metadata?.oneride_request_id !== ride.id || pi.currency !== String(ride.currency).toLowerCase() || pi.amount_received !== expectMinor) {
    console.error(`[ride-money] ${ride.id}: payment ${pi.id} does not match the ride (${pi.metadata?.oneride_request_id}, ${pi.currency}, ${pi.amount_received} vs ${expectMinor})`);
    return { ok: false, error: "The payment on file doesn't match this ride. We've flagged it for review." };
  }
  const { fee, driver } = split(pi.amount_received);
  const nowIso = new Date().toISOString();
  const { error } = await ctx.svc.from("ride_requests").update({
    payment_status: "paid", stripe_payment_intent_id: pi.id, paid_at: nowIso,
    paid_amount: pi.amount_received / 100, platform_fee: fee / 100, driver_amount: driver / 100, updated_at: nowIso,
  }).eq("id", ride.id).neq("payment_status", "paid");
  if (error) {
    console.error(`[ride-money] PAID ${pi.id} BUT FAILED TO RECORD on ${ride.id}`, error.message);
    return { ok: false, error: "Your payment went through but we couldn't record it yet. Don't pay again — it will show shortly." };
  }
  if (ride.status === "cancelled") return await refund(ctx, { ...ride, payment_status: "paid", stripe_payment_intent_id: pi.id });
  await post(ctx, ride.rider_id, ride.booked_driver_id, ride.id, "paid", "Ride paid", "Ride paid · Viaje pagado");
  return { ok: true, paid: true };
}

async function payout(ctx: Ctx, ride: Ride): Promise<Res> {
  if (ride.stripe_transfer_id) return { ok: true, already: true };
  if (ride.status !== "completed") return { ok: false, error: "The driver is paid once you both press End." };
  if (ride.payment_status !== "paid") return { ok: false, error: "This ride has no payment to pass on." };
  const pi = await ctx.stripe.paymentIntents.retrieve(ride.stripe_payment_intent_id);
  const ch = pi.latest_charge ? await ctx.stripe.charges.retrieve(String(pi.latest_charge), { expand: ["balance_transaction"] }) : null;
  if (!ch || ch.refunded || (ch.amount_refunded ?? 0) > 0) return { ok: false, error: "This payment was refunded, so there is nothing to pass on." };
  const { driver: driverPresented } = split(pi.amount_received);
  const bt = (ch as unknown as { balance_transaction: { amount: number; currency: string } | string | null }).balance_transaction;
  const settled = bt && typeof bt === "object" ? bt : null;
  if (!settled) return { ok: false, pending: true, error: "The payment is still settling. The driver is paid automatically shortly." };
  const payCurrency = settled.currency;
  const driver = pi.amount_received > 0 ? Math.round(settled.amount * (driverPresented / pi.amount_received)) : 0;
  const { data: acct } = await ctx.svc.from("stripe_connect_accounts").select("stripe_account_id, payouts_enabled")
    .eq("user_id", ride.booked_driver_id).maybeSingle();
  const nowIso = new Date().toISOString();
  if (!acct?.stripe_account_id || !acct.payouts_enabled) {
    await ctx.svc.from("ride_requests").update({ payout_status: "pending_connect", updated_at: nowIso }).eq("id", ride.id);
    return { ok: false, pending: true, error: "The driver's payout account isn't ready. The money is kept and sent once it is." };
  }
  try {
    const t = await ctx.stripe.transfers.create({
      amount: driver, currency: payCurrency, destination: acct.stripe_account_id, source_transaction: ch.id,
      metadata: { oneride_request_id: ride.id, oneride_driver_id: ride.booked_driver_id },
    }, { idempotencyKey: `oneride_transfer_${ride.id}_${payCurrency}_${driver}` });
    await ctx.svc.from("ride_requests").update({
      stripe_transfer_id: t.id, payout_status: "transferred", payout_at: nowIso, payout_failure_message: null, updated_at: nowIso,
    }).eq("id", ride.id);
    await post(ctx, ride.rider_id, ride.booked_driver_id, ride.id, "payout", "Payment sent to the driver", "Driver paid · Conductor pagado");
    return { ok: true, transferred: true };
  } catch (e: any) {
    const msg = `${e?.raw?.code ?? e?.code ?? "transfer_error"}: ${e?.raw?.message ?? e?.message ?? String(e)}`.slice(0, 500);
    console.error(`[ride-money] transfer failed on ${ride.id}:`, msg);
    await ctx.svc.from("ride_requests").update({ payout_status: "failed", payout_failure_message: msg, updated_at: nowIso }).eq("id", ride.id);
    return { ok: false, error: "We couldn't send the driver's payment yet. It will be retried automatically." };
  }
}

async function refund(ctx: Ctx, ride: Ride): Promise<Res> {
  if (ride.payment_status === "refunded") return { ok: true, already: true };
  if (ride.status !== "cancelled" || ride.started_at) return { ok: false, error: "Only a cancelled ride that never started is refunded." };
  if (ride.payment_status !== "paid" || !ride.stripe_payment_intent_id) return { ok: true, nothing: true };
  const nowIso = new Date().toISOString();
  try {
    await ctx.stripe.refunds.create({ payment_intent: ride.stripe_payment_intent_id, metadata: { oneride_request_id: ride.id } },
      { idempotencyKey: `oneride_refund_${ride.id}` });
    await ctx.svc.from("ride_requests").update({ payment_status: "refunded", refunded_at: nowIso, updated_at: nowIso }).eq("id", ride.id);
    await post(ctx, ride.booked_driver_id, ride.rider_id, ride.id, "refunded", "Your payment was refunded", "Refunded · Reembolsado");
    return { ok: true, refunded: true };
  } catch (e: any) {
    console.error(`[ride-money] refund failed on ${ride.id}:`, e?.message ?? e);
    await ctx.svc.from("ride_requests").update({ payment_status: "refund_failed", updated_at: nowIso }).eq("id", ride.id);
    return { ok: false, error: "We couldn't refund this yet. It will be retried automatically." };
  }
}

async function stripeCustomer(ctx: Ctx, uid: string, email: string | undefined): Promise<string> {
  const found = await ctx.stripe.customers.search({ query: `metadata['onesocial_user_id']:'${uid}'`, limit: 1 }).catch(() => null);
  if (found?.data?.[0]) return found.data[0].id;
  return (await ctx.stripe.customers.create({ email, metadata: { onesocial_user_id: uid } })).id;
}

async function checkoutUrl(ctx: Ctx, ride: Ride, customer: string, base: string): Promise<string> {
  const currency = String(ride.currency).toLowerCase();
  const minor = toMinor(ride.agreed_amount);
  const { fee } = split(minor);
  const session = await ctx.stripe.checkout.sessions.create({
    mode: "payment", customer, payment_method_types: ["card"],
    line_items: [{ quantity: 1, price_data: { currency, unit_amount: minor, product_data: { name: "OneRide · ride" } } }],
    payment_intent_data: { metadata: { oneride_request_id: ride.id, oneride_rider_id: ride.rider_id, oneride_driver_id: ride.booked_driver_id, oneride_platform_fee: String(fee) } },
    success_url: `${base}/rides/r/${ride.id}?ride_payment=done`,
    cancel_url: `${base}/rides/r/${ride.id}?ride_payment=cancelled`,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
  }, { idempotencyKey: `oneride_checkout_${ride.id}_${currency}_${minor}_${Math.floor(Date.now() / 1_800_000)}` });
  const { error } = await ctx.svc.from("ride_requests").update({
    payment_status: "checkout", stripe_checkout_session_id: session.id, updated_at: new Date().toISOString(),
  }).eq("id", ride.id).neq("payment_status", "paid");
  if (error) throw new Error("We couldn't start the payment. Try again.");
  return session.url!;
}

/** v10 — pay a booked ride with a card saved in the Vault. */
async function paySaved(ctx: Ctx, ride: Ride, uid: string, email: string | undefined, methodRowId: string, base: string) {
  if (uid !== ride.rider_id) return reply({ error: "Only the rider pays for the ride." }, 403);
  if (ride.status !== "booked") return reply({ error: "This ride isn't waiting for payment." }, 409);
  if (ride.payment_status === "paid") return reply({ error: "This ride is already paid.", alreadyPaid: true }, 409);
  /* Double-charge guard: a peso payment or a card payment already under way blocks a second one. */
  if (ride.payment_rail === "wompi" || ride.payment_status === "checkout") return reply({ error: "A payment is already in progress for this ride." }, 409);
  if (!["direct", "card"].includes(String(ride.payment_rail)) || ride.payment_status !== "none") return reply({ error: "This ride can't be paid by card." }, 409);
  const currency = String(ride.currency).toLowerCase();
  const minor = toMinor(ride.agreed_amount);
  if (currency === "cop") return reply(PESOS_REFUSAL, 409);   // v11: before the rail is touched
  if (!STRIPE_CURRENCIES.includes(currency) || !(minor > 0)) return reply({ error: "This ride can't be paid by card." }, 409);
  /* v21 (DRVPAY3): a NEW payment starts only when the server allows it, before the ride is claimed or anything is charged. */
  const rail = await rideRailAllowed(ctx.svc, ride.id, "card");
  if (!rail.ok) { const f = railRefusal(rail.code); return reply({ error: f.error, code: f.code }, f.status); }
  if (!/^[0-9a-f-]{36}$/i.test(methodRowId)) return reply({ error: "Choose a card." }, 400);
  const { data: pm } = await ctx.svc.from("payment_methods").select("id, user_id, method_type, token, stripe_customer_id").eq("id", methodRowId).maybeSingle();
  if (!pm || pm.user_id !== uid || pm.method_type !== "card" || !pm.token) return reply({ error: "That card isn't in your Vault." }, 403);

  /* Compare-and-set: only a ride that is booked, unpaid and not mid-payment becomes card-rail. Two taps,
     or a tap racing a peso payment, leave exactly one winner. */
  const fromRail = ride.payment_rail;
  const nowIso = new Date().toISOString();
  const { data: claimed, error: claimErr } = await ctx.svc.from("ride_requests")
    .update({ payment_rail: "card", payment_status: "checkout", stripe_checkout_session_id: null, updated_at: nowIso })
    .eq("id", ride.id).eq("status", "booked").eq("payment_status", "none").in("payment_rail", ["direct", "card"])
    .select(COLS).maybeSingle();
  if (claimErr) return reply({ error: "We couldn't start the payment. Try again." }, 500);
  if (!claimed) return reply({ error: "A payment is already in progress for this ride." }, 409);
  const putBack = () => ctx.svc.from("ride_requests").update({ payment_rail: fromRail, payment_status: "none", stripe_payment_intent_id: null, updated_at: new Date().toISOString() })
    .eq("id", ride.id).eq("payment_status", "checkout").is("stripe_checkout_session_id", null);

  /* The Vault saved this card on a Stripe customer already (payment_methods.stripe_customer_id); use that one. */
  const customer = pm.stripe_customer_id || await stripeCustomer(ctx, uid, email);
  const { fee } = split(minor);
  let pi: Stripe.PaymentIntent;
  try {
    const card = await ctx.stripe.paymentMethods.retrieve(pm.token);
    if (card.customer && card.customer !== customer) throw Object.assign(new Error("card_on_other_customer"), { code: "card_on_other_customer" });
    if (!card.customer) await ctx.stripe.paymentMethods.attach(pm.token, { customer });
    pi = await ctx.stripe.paymentIntents.create({
      amount: minor, currency, customer, payment_method: pm.token, off_session: true, confirm: true,
      metadata: { oneride_request_id: ride.id, oneride_rider_id: ride.rider_id, oneride_driver_id: ride.booked_driver_id, oneride_platform_fee: String(fee), oneride_vault_method: pm.id },
    }, { idempotencyKey: `oneride_saved_${ride.id}_${pm.id}_${currency}_${minor}` });
  } catch (e: any) {
    /* authentication_required, card declined or anything else: the same ride on a secure Checkout page. */
    console.error(`[ride-money] saved-card charge on ${ride.id} did not complete:`, e?.raw?.code ?? e?.code ?? e?.message);
    await putBack();
    try { return reply({ url: await checkoutUrl(ctx, { ...claimed, payment_rail: "card" }, customer, base) }); }
    catch (e2) { return reply({ error: e2 instanceof Error ? e2.message : "We couldn't start the payment. Try again." }, 500); }
  }
  await ctx.svc.from("ride_requests").update({ stripe_payment_intent_id: pi.id, updated_at: new Date().toISOString() }).eq("id", ride.id);
  if (pi.status === "succeeded") {
    const r = await confirm(ctx, { ...claimed, stripe_payment_intent_id: pi.id, stripe_checkout_session_id: null });
    return reply(r, r.ok ? 200 : 409);
  }
  if (pi.status === "processing") return reply({ ok: false, pending: true });
  /* requires_action / requires_payment_method: cancel this intent and hand over a Checkout page. */
  await ctx.stripe.paymentIntents.cancel(pi.id).catch(() => {});
  await putBack();
  return reply({ url: await checkoutUrl(ctx, { ...claimed, payment_rail: "card" }, customer, base) });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return reply({ error: "Card payments are not configured." }, 503);
    const svc = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const ctx: Ctx = { stripe: new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" }), svc };
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    if (action === "sweep") {
      const secret = (req.headers.get("x-sweep-secret") ?? "").trim();
      const env = (Deno.env.get("SWEEP_SECRET") ?? "").trim();
      let allowed = !!secret && !!env && secret === env;
      if (!allowed && secret) { const { data } = await svc.rpc("verify_sweep_secret", { p_secret: secret }); allowed = data === true; }
      if (!allowed) return reply({ error: "not_authorized" }, 401);
      const out = { confirmed: 0, paid_out: 0, refunded: 0, errors: 0 };
      const run = async (filter: (q: any) => any, fn: (c: Ctx, r: Ride) => Promise<Res>, key: keyof typeof out) => {
        const { data } = await filter(svc.from("ride_requests").select(COLS).eq("payment_rail", "card")).limit(100);
        for (const r of data ?? []) {
          try { const res = await fn(ctx, r); if (res.ok && !res.already && !res.nothing) out[key]++; }
          catch (e) { out.errors++; console.error(`[ride-money] sweep ${key} ${r.id}:`, e); }
        }
      };
      const fiveMinAgo = new Date(Date.now() - 5 * 60_000).toISOString();
      await run(q => q.eq("payment_status", "checkout").lt("updated_at", fiveMinAgo), confirm, "confirmed");
      await run(q => q.eq("status", "completed").eq("payment_status", "paid").is("stripe_transfer_id", null), payout, "paid_out");
      await run(q => q.eq("status", "cancelled").in("payment_status", ["paid", "refund_failed"]), (c, r) => refund(c, { ...r, payment_status: "paid" }), "refunded");
      console.log("[ride-money] sweep", out);
      return reply(out);
    }

    /* v10: tells the app saved-card paying exists. Read-only, no ride, no user. */
    if (action === "config") return reply({ savedCard: true, currencies: ["USD"] });

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: auth } = await anon.auth.getUser(jwt);
    const uid = auth?.user?.id;
    if (!uid) return reply({ error: "Please sign in again." }, 401);
    const rideId = String(body?.rideId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(rideId)) return reply({ error: "rideId is required" }, 400);
    const { data: ride } = await svc.from("ride_requests").select(COLS).eq("id", rideId).maybeSingle();
    if (!ride) return reply({ error: "We couldn't find that ride." }, 404);
    if (uid !== ride.rider_id && uid !== ride.booked_driver_id) return reply({ error: "This isn't your ride." }, 403);
    if (action === "pay_saved") {
      const base = RETURN_BASES.some(rx => rx.test(String(body?.returnBase ?? ""))) ? String(body.returnBase) : DEFAULT_BASE;
      return await paySaved(ctx, ride, uid, auth!.user!.email ?? undefined, String(body?.paymentMethodId ?? ""), base);
    }
    if (ride.payment_rail !== "card") return reply({ error: "This ride is paid to the driver directly.", direct: true }, 409);

    if (action === "confirm") { const r = await confirm(ctx, ride); return reply(r, r.ok || r.pending ? 200 : 409); }
    if (action === "payout")  { const r = await payout(ctx, ride);  return reply(r, r.ok || r.pending ? 200 : 409); }
    if (action === "refund")  { const r = await refund(ctx, ride);  return reply(r, r.ok ? 200 : 409); }
    if (action !== "checkout") return reply({ error: "unknown action" }, 400);

    if (uid !== ride.rider_id) return reply({ error: "Only the rider pays for the ride." }, 403);
    if (ride.status !== "booked") return reply({ error: "This ride isn't waiting for payment." }, 409);
    if (ride.payment_status === "paid") return reply({ error: "This ride is already paid.", alreadyPaid: true }, 409);
    const currency = String(ride.currency).toLowerCase();
    const minor = toMinor(ride.agreed_amount);
    if (currency === "cop") return reply(PESOS_REFUSAL, 409);   // v11: pesos never reach Stripe
    if (!STRIPE_CURRENCIES.includes(currency) || !(minor > 0)) return reply({ error: "This ride can't be paid by card." }, 409);
    if (ride.payment_status === "checkout" && ride.stripe_checkout_session_id) {
      const prev = await confirm(ctx, ride);
      if (prev.ok) return reply({ alreadyPaid: true });
    }
    /* v21 (DRVPAY3): the same server-owned check as pay_saved, before a NEW Checkout session is created. */
    const rail = await rideRailAllowed(ctx.svc, ride.id, "card");
    if (!rail.ok) { const f = railRefusal(rail.code); return reply({ error: f.error, code: f.code }, f.status); }
    const user = auth!.user!;
    let customer: string | undefined;
    const found = await ctx.stripe.customers.search({ query: `metadata['onesocial_user_id']:'${uid}'`, limit: 1 }).catch(() => null);
    if (found?.data?.[0]) customer = found.data[0].id;
    if (!customer) customer = (await ctx.stripe.customers.create({ email: user.email ?? undefined, metadata: { onesocial_user_id: uid } })).id;
    const base = RETURN_BASES.some(rx => rx.test(String(body?.returnBase ?? ""))) ? String(body.returnBase) : DEFAULT_BASE;
    const { fee } = split(minor);
    const session = await ctx.stripe.checkout.sessions.create({
      mode: "payment", customer, payment_method_types: ["card"],
      line_items: [{ quantity: 1, price_data: { currency, unit_amount: minor, product_data: { name: "OneRide · ride" } } }],
      payment_intent_data: { metadata: { oneride_request_id: ride.id, oneride_rider_id: ride.rider_id, oneride_driver_id: ride.booked_driver_id, oneride_platform_fee: String(fee) } },
      success_url: `${base}/rides/r/${ride.id}?ride_payment=done`,
      cancel_url: `${base}/rides/r/${ride.id}?ride_payment=cancelled`,
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    }, { idempotencyKey: `oneride_checkout_${ride.id}_${currency}_${minor}_${Math.floor(Date.now() / 1_800_000)}` });
    const { error } = await svc.from("ride_requests").update({
      payment_status: "checkout", stripe_checkout_session_id: session.id, updated_at: new Date().toISOString(),
    }).eq("id", ride.id).neq("payment_status", "paid");
    if (error) return reply({ error: "We couldn't start the payment. Try again." }, 500);
    return reply({ url: session.url });
  } catch (e) {
    console.error("[ride-money]", e);
    return reply({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
