// WOMPI 1 — One World's local Colombian payments (Nequi, PSE, card) through Wompi.
// The customer only ever sees One World screens; this function talks to Wompi server-side.
//
// Actions (POST JSON { action, ... }):
//   config  → public key, terms links, PSE bank list            (no sign-in needed)
//   create  → start a payment; amount is decided HERE, never trusted from the browser
//   status  → refresh one of the caller's payments from Wompi
//
// CARD THROUGH WOMPI'S OWN FORM (OnePay lane, 14 Nov 2026 — Lee: card numbers are never typed into One
// World's own inputs). `create` with { method: "CARD", checkout: true } prices and records the payment
// exactly like any other, signs it (integrity signature, server-side only) and returns `checkout`
// instead of charging: the browser opens Wompi's Web Checkout widget with those values, the customer
// types the card on Wompi's form, and Wompi charges our reference. The webhook settles it by that
// reference; `status` with { tx_id } (the widget's answer, or ?id= on its return URL) links the
// transaction to the row once it has checked the reference matches. `config` says `checkout: true`
// so clients know this function supports it.
//
// Secrets (Supabase → Edge Functions → Secrets), never in code:
//   WOMPI_ENV               "sandbox" | "production"   (default sandbox)
//   WOMPI_PUBLIC_KEY        pub_test_… / pub_prod_…
//   WOMPI_PRIVATE_KEY       prv_test_… / prv_prod_…   (not needed for create; kept for voids/refunds)
//   WOMPI_INTEGRITY_SECRET  test_integrity_… / prod_integrity_…
//   WOMPI_RETURN_ORIGIN     default https://app.oneworldlabs.ai
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { feeFor, feeMethodOf, processorCostPesos, payoutCostPesos, FEE_RATES } from "../_shared/onepayFee.ts";
import { settleLocal, resolveSplit } from "../_shared/localSettle.ts";
import { alertSettle, unexpected } from "../_shared/settleAlert.ts";
import { splitFeeFor, planParts, DEFAULT_MAX_TX_PESOS } from "../_shared/onepayFee.ts";
import { rideRailAllowed } from "../_shared/rideRailGuard.ts";   // DRVPAY3

/* SPLIT PAYMENTS (Lee, 12 Nov 2026 14:47): Wompi caps one transaction per merchant (and banks cap PSE per
   payer). The cap is configuration: WOMPI_MAX_TX_PESOS = "5000000" or {"NEQUI":…, "PSE":…, "CARD":…}.
   A payment above it is charged in consecutive parts (cap-first) and settled once, as one payment. */
const MAX_TX_RAW = (Deno.env.get("WOMPI_MAX_TX_PESOS") ?? "").trim();
function capPesos(method: string): number {
  const m = String(method ?? "").toUpperCase();
  try {
    const v = MAX_TX_RAW.startsWith("{") ? JSON.parse(MAX_TX_RAW)?.[m] : MAX_TX_RAW ? Number(MAX_TX_RAW) : undefined;
    const n = Math.floor(Number(v));
    if (Number.isFinite(n) && n >= 10_000) return n;
  } catch { /* bad config → default */ }
  return DEFAULT_MAX_TX_PESOS;
}
/** What a screen needs to find an open split again. */
function splitContext(purpose: string, body: any): Record<string, unknown> {
  const pick = (k: string) => (typeof body?.[k] === "string" || typeof body?.[k] === "number") ? body[k] : undefined;
  const c: Record<string, unknown> = { purpose };
  for (const k of ["send_id", "event_id", "ticket_type", "quantity", "application_id", "agreement_id", "kind"]) { const v = pick(k); if (v !== undefined) c[k] = v; }
  return c;
}
const SPLIT_ERRORS = /(split_invalid|split_closed|already_paid|payment_in_progress|split_plan_invalid)/;

const ENV = (Deno.env.get("WOMPI_ENV") ?? "sandbox") === "production" ? "production" : "sandbox";
const BASE = ENV === "production" ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1";
const PUB = (Deno.env.get("WOMPI_PUBLIC_KEY") ?? "").trim();
const INTEGRITY = (Deno.env.get("WOMPI_INTEGRITY_SECRET") ?? "").trim();
/* Optional: lets a closed Web Checkout be checked against Wompi by reference before it is released. */
const PRIV = (Deno.env.get("WOMPI_PRIVATE_KEY") ?? "").trim();
const RETURN_ORIGIN = Deno.env.get("WOMPI_RETURN_ORIGIN") ?? "https://app.oneworldlabs.ai";
const KEY_PREFIX = ENV === "production" ? "pub_prod_" : "pub_test_";
const INTEGRITY_PREFIX = ENV === "production" ? "prod_integrity_" : "test_integrity_";

const ALLOWED_ORIGINS = new Set([
  "https://app.oneworldlabs.ai",
  "https://oneworldlabs.ai",
  "https://www.oneworldlabs.ai",
  "http://localhost:5173",
  "http://localhost:4173",
]);
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(o) ? o : "https://app.oneworldlabs.ai",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const TERMINAL = new Set(["APPROVED", "DECLINED", "VOIDED", "ERROR"]);

async function sha256hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

function configured(): string | null {
  if (!PUB.startsWith(KEY_PREFIX)) return "public_key_missing_or_wrong_env";
  if (!INTEGRITY.startsWith(INTEGRITY_PREFIX)) return "integrity_secret_missing_or_wrong_env";
  return null;
}

async function wompiGet(path: string): Promise<any> {
  const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${PUB}` } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`wompi_get_${r.status}`);
  return body;
}

/* Terms tokens are fetched fresh for every payment: Wompi rotates them. */
async function merchant() {
  const m = (await wompiGet(`/merchants/${PUB}`)).data;
  return {
    acceptance_token: m.presigned_acceptance.acceptance_token as string,
    acceptance_link: m.presigned_acceptance.permalink as string,
    personal_token: m.presigned_personal_data_auth.acceptance_token as string,
    personal_link: m.presigned_personal_data_auth.permalink as string,
  };
}

let bankCache: { at: number; banks: { code: string; name: string }[] } | null = null;
async function banks() {
  if (bankCache && Date.now() - bankCache.at < 6 * 3600_000) return bankCache.banks;
  const list = (await wompiGet("/pse/financial_institutions")).data as any[];
  const out = list
    .map((b) => ({ code: String(b.financial_institution_code), name: String(b.financial_institution_name) }))
    .filter((b) => b.code !== "0");
  bankCache = { at: Date.now(), banks: out };
  return out;
}

/* ── WHAT IS BEING PAID FOR ───────────────────────────────────────────────────────────────
   The amount always comes from the server. Each app adds its own resolver here (a OneJob
   contract, a OneHome booking …) that reads the real record and checks the caller may pay it.
   Unknown purposes are refused. */
type Resolved = { amount_in_cents: number; description: string; purpose_ref: string | null;
  /** Recorded under this purpose instead (a charge in person is settled as the OnePay send it is). */
  stored_purpose?: string;
  /** A charge in person: the payment row is created by onepay_charge_start (bind + fee + row, locked). */
  charge?: { token: string; method: string; amountMinor: number; feeMinor: number; platformFeeMinor: number } };
/* Purposes a customer may pay WITHOUT an account (Lee, 29 Oct 2026: "if they could not sign up
   and just pay, that would be best"). The pay token they scanned is their only key. */
const GUEST_PURPOSES = new Set(["onepay", "onepay_charge"]);

/* daily-payouts (20261112o): is the person being paid on this send paid once a day (their choice)? Then the
   fee carries only a share of their daily payout. Unknown recipient, migration not applied, or any error →
   false: the whole payout cost, exactly as before (never undercharged). */
async function recipientDaily(sendId: string): Promise<boolean> {
  const { data, error } = await admin.rpc("payout_daily_for_send", { p_send: sendId });
  if (error) {
    if (error.code !== "PGRST202" && error.code !== "42883") console.error("payout_daily_for_send", error.message);
    return false;
  }
  return data === true;
}

/* The fee for a OnePay send or charge, worked out for the method being used, written to the send
   (onepay_send_set_fee) and only then charged. Shared by onepay_send and onepay_charge. */
async function priceSend(s: { id: string; amount_minor: number; fee_paid_by: string }, body: any, description: string): Promise<Resolved | string> {
  const method = feeMethodOf(String(body.method ?? ""));
  if (!method) return "method_invalid";
  // Split payments: the fee is worked out on the WHOLE, with Wompi's fixed cost once per part; the payout
  // share follows the recipient's daily-payout choice (daily-payouts lane).
  const q = splitFeeFor(Number(s.amount_minor), method, s.fee_paid_by === "recipient" ? "recipient" : "payer", capPesos(String(body.method)),
    { daily: await recipientDaily(s.id) }).quote;
  if (q.amountMinor !== Number(s.amount_minor)) return "send_invalid";   // whole pesos only
  // wompi-colombia-all: the fee now includes the Wompi payout cost. A recipient-pays send so small
  // that nothing would be left to pay out is refused before anyone is charged.
  if (!(q.netMinor > 0)) return "amount_too_small";
  const { error: feeErr } = await admin.rpc("onepay_send_set_fee", {
    p_send: s.id, p_method: method, p_fee_minor: q.feeMinor, p_platform_fee_minor: q.platformFeeMinor });
  if (feeErr) {
    console.error("onepay_send_fee_not_set", s.id, feeErr.message);
    return /payment_in_progress/.test(feeErr.message) ? "payment_in_progress" : "send_invalid";
  }
  const cents = q.chargeMinor;   // amount + fee when the payer covers it; the amount when the recipient does
  if (!Number.isSafeInteger(cents) || cents <= 0) return "send_invalid";
  return { amount_in_cents: cents, description, purpose_ref: s.id, stored_purpose: "onepay_send" };
}
const CHARGE_ERRORS = new Set(["pay_link_invalid", "charge_closed", "already_paid", "charge_busy", "charge_expired",
  "requester_cannot_pay", "name_required", "send_invalid"]);
async function resolvePurpose(purpose: string, body: any, _userId: string | null): Promise<Resolved | string> {
  if (purpose === "onepay") {
    const token = String(body.pay_token ?? "");
    if (!/^[0-9a-f]{64}$/.test(token)) return "pay_link_invalid";
    const { data: a } = await admin.from("onepay_attempts")
      .select("id, amount_minor, state, method, merchant_id").eq("pay_token", token).maybeSingle();
    if (!a || !["qr", "link"].includes(a.method)) return "pay_link_invalid";
    if (a.state !== "pending") return a.state === "paid" ? "already_paid" : "pay_link_closed";
    const { data: open } = await admin.from("wompi_payments").select("id")
      .eq("purpose", "onepay").eq("purpose_ref", a.id).in("status", ["CREATED", "PENDING", "APPROVED"]).limit(1);
    if (open?.length) return "payment_in_progress";
    const { data: m } = await admin.from("onepay_merchants").select("name").eq("id", a.merchant_id).single();
    return { amount_in_cents: Number(a.amount_minor), description: `OnePay ${m?.name ?? ""}`.trim(), purpose_ref: a.id };
  }
  if (purpose === "oneride") {
    const rideId = String(body.ride_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(rideId)) return "ride_invalid";
    const { data: r } = await admin.from("ride_requests")
      .select("id, rider_id, status, currency, agreed_amount, payment_rail, payment_status").eq("id", rideId).maybeSingle();
    if (!r || r.rider_id !== _userId) return "ride_invalid";
    if (r.payment_status === "paid") return "already_paid";
    if (!["booked", "in_progress", "completed"].includes(r.status)) return "ride_not_payable";
    if (r.currency !== "COP") return "ride_not_pesos";
    // wompi-colombia-all: a peso ride is never charged by Stripe any more (ride-money v11). A card rail left
    // over from before is only a block while a Stripe payment may actually be open on it.
    if (r.payment_rail === "card" && r.payment_status !== "none") return "payment_in_progress";
    const { data: open } = await admin.from("wompi_payments").select("id")
      .eq("purpose", "oneride").eq("purpose_ref", r.id).in("status", ["CREATED", "PENDING", "APPROVED"]).limit(1);
    if (open?.length) return "payment_in_progress";
    /* DRVPAY3 (hard-block payment code, NOT DEPLOYED): a NEW pesos ride payment starts only when the server says the Wompi ride rail is open for this
       rider (pilot switch on and rider on the list) AND the driver's payout destination is confirmed. Fresh on every call; fails closed. The codes
       (rail_not_open, driver_needs_local_payout_account, driver_payout_capability_unknown, rail_check_failed, ...) come back as the error. status,
       abandon, the webhook and continuing a split already started do not come through here, so a payment already initiated still reconciles. */
    const rail = await rideRailAllowed(admin, r.id, "wompi");
    if (!rail.ok) return rail.code;
    return { amount_in_cents: Math.round(Number(r.agreed_amount) * 100), description: "OneRide viaje", purpose_ref: r.id };
  }
  if (purpose === "oneevent") {
    /* wompi-colombia-all (12 Nov 2026): a OneEvent ticket priced in pesos. The browser says which event,
       ticket type, quantity, promo code and (approval-gated events) application; the PRICE comes from the
       event row in oneevent_wompi_order, which also refuses gated events until the host has approved. */
    if (!_userId) return "sign_in_required";
    const eventId = String(body.event_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(eventId)) return "event_invalid";
    const appId = body.application_id ? String(body.application_id) : null;
    if (appId && !/^[0-9a-f-]{36}$/i.test(appId)) return "application_invalid";
    const { data, error } = await admin.rpc("oneevent_wompi_order", {
      p_user: _userId, p_event: eventId, p_ticket_type: String(body.ticket_type ?? "ga"),
      p_quantity: Math.round(Number(body.quantity ?? 1)), p_application: appId,
      p_promo: typeof body.promo_code === "string" ? body.promo_code.slice(0, 40) : null,
    });
    if (error) {
      const known = /(event_not_open|event_not_pesos|event_free|sold_out|vip_unavailable|invalid_promo_code|promo_is_free|application_required|application_not_approved|application_not_yours|application_mismatch|already_registered|already_paid|ticket_cancelled|payment_in_progress|quantity_invalid|ticket_type_invalid)/.exec(error.message);
      if (!known) console.error("oneevent_order_failed", error.message);
      return known ? known[1] : "event_invalid";
    }
    const cents = Number(data?.amount_in_cents);
    if (!Number.isSafeInteger(cents) || cents <= 0) return "event_invalid";
    return { amount_in_cents: cents, description: "OneEvent boleta", purpose_ref: String(data.registration_id) };
  }
  if (purpose === "onehome_sale") {
    /* wompi-colombia-all: earnest money (arras) or the agent's commission on a SIGNED promesa in pesos.
       Who pays, who is paid and how much come from the agreement (onehome_sale_local_order mirrors
       sale-payment). As on the card path the payee bears the processor's cost: Wompi's collection cost for
       the method used and the Pagos a terceros payout cost, worked out here with the shared fee module. */
    if (!_userId) return "sign_in_required";
    const agreementId = String(body.agreement_id ?? "");
    const kind = String(body.kind ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(agreementId) || !["commission", "earnest"].includes(kind)) return "sale_invalid";
    const method = feeMethodOf(String(body.method ?? ""));
    if (!method) return "method_invalid";
    const { data: ag } = await admin.from("sale_agreements")
      .select("id, price, currency, down_payment, commission_pct, commission_paid_by, seller_id, buyer_id").eq("id", agreementId).maybeSingle();
    if (!ag || ag.currency !== "COP") return "sale_invalid";
    // The same amount the database will arrive at (it re-derives it and refuses a payer that is not named).
    let pesos = 0;
    if (kind === "earnest") pesos = Math.round(Number(ag.down_payment ?? 0));
    else {
      const total = Math.round(Math.round(Number(ag.price)) * Number(ag.commission_pct ?? 0) / 100);
      pesos = ag.commission_paid_by === "split" ? (ag.seller_id === _userId ? total - Math.floor(total / 2) : Math.floor(total / 2)) : total;
    }
    if (!(pesos > 0)) return "nothing_to_pay";
    // Split payments: Wompi's cost is per part (percentage on the whole, fixed cost once per part).
    const processing = planParts(pesos, capPesos(String(body.method))).reduce((a, p) => a + processorCostPesos(p, FEE_RATES[method]), 0);
    const rate = kind === "commission" ? 0.0299 : 0.0599;
    // daily-payouts (20261112o): OneHome payees are paid after each payment unless they opt in to daily; the
    // payee is not known here, so the whole payout cost is charged (never undercharged).
    const payout = payoutCostPesos(Math.max(0, pesos - Math.round(pesos * rate) - processing));
    const { data, error } = await admin.rpc("onehome_sale_local_order", {
      p_user: _userId, p_agreement: agreementId, p_kind: kind, p_processing_minor: processing * 100, p_payout_fee_minor: payout * 100,
    });
    if (error) {
      const known = /(not_signed|agreement_not_pesos|not_payer|nothing_to_pay|no_agent|no_payee|payer_is_payee|identity_required|payee_identity_required|terms_mismatch|amount_too_small|already_paid|payment_in_progress)/.exec(error.message);
      if (!known) console.error("onehome_sale_order_failed", error.message);
      return known ? known[1] : "sale_invalid";
    }
    const cents = Number(data?.amount_in_cents);
    if (!Number.isSafeInteger(cents) || cents <= 0) return "sale_invalid";
    return { amount_in_cents: cents, description: kind === "commission" ? "OneHome comision" : "OneHome arras", purpose_ref: String(data.payment_id) };
  }
  if (purpose === "onehome_guest_fee" || purpose === "onehome_host_fee") {
    // Lee, 29 Oct 2026: rent goes straight to the host; each side pays only its OneHome fee.
    const side = purpose === "onehome_guest_fee" ? "guest" : "host";
    const reqId = String(body.request_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(reqId) || !_userId) return "booking_invalid";
    const { data: b } = await admin.from("rental_booking_requests")
      .select("id, guest_id, property_id, guest_fee_paid_at, host_fee_paid_at").eq("id", reqId).maybeSingle();
    if (!b) return "booking_invalid";
    if (side === "guest" && b.guest_id !== _userId) return "booking_invalid";
    if (side === "host") {
      const { data: p } = await admin.from("rental_properties").select("agent_id").eq("id", b.property_id).maybeSingle();
      if (p?.agent_id !== _userId) return "booking_invalid";
    }
    if ((side === "guest" ? b.guest_fee_paid_at : b.host_fee_paid_at)) return "already_paid";
    const { data: due } = await admin.rpc("onehome_fee_due", { p_request: b.id, p_side: side });
    const pesos = Number(due ?? 0);
    if (!(pesos > 0)) return "fee_not_due";
    const { data: open } = await admin.from("wompi_payments").select("id")
      .eq("purpose", purpose).eq("purpose_ref", b.id).in("status", ["CREATED", "PENDING", "APPROVED"]).limit(1);
    if (open?.length) return "payment_in_progress";
    return { amount_in_cents: pesos * 100, description: side === "guest" ? "OneHome tarifa de servicio" : "OneHome tarifa del anfitrion", purpose_ref: b.id };
  }
  if (purpose === "onepay_send") {
    /* OnePay "Send money / Pay someone" (Lee, 10 Nov 2026). Only the payer who created the send may
       pay it, only while it is still 'created', and the amount is the send's own amount read from
       the database — the browser sends nothing but the id and the method.
       12 Nov 2026 (Lee): a fee (processor cost + 1 percent One World) is worked out HERE for the
       method being used, with the same shared module the screen shows it with, written to the send
       (onepay_send_set_fee, both parts), and only then charged. Who covers it is the send's own
       fee_paid_by. Settlement checks the charged amount. */
    const sendId = String(body.send_id ?? body.purpose_ref ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(sendId) || !_userId) return "send_invalid";
    const { data: s } = await admin.from("onepay_sends")
      .select("id, payer_id, status, amount_minor, fee_minor, fee_paid_by, currency").eq("id", sendId).maybeSingle();
    if (!s || s.payer_id !== _userId) return "send_invalid";
    if (s.status !== "created") return s.status === "cancelled" ? "send_cancelled" : "already_paid";
    if (s.currency !== "COP") return "send_not_pesos";
    const { data: open } = await admin.from("wompi_payments").select("id")
      .eq("purpose", "onepay_send").eq("purpose_ref", s.id).in("status", ["CREATED", "PENDING", "APPROVED"]).limit(1);
    if (open?.length) return "payment_in_progress";
    // IDENTITY GATE (12 Nov 2026, Lee: verify before money moves). The database decides: off until
    // identity_gates 'onepay_send' is switched on; then a payer who is not verified is asked to verify
    // for a send at or above the threshold, or after two declined payments in 24 hours. Before the
    // migration is applied the function does not exist and nothing changes.
    const { data: idNeed, error: idErr } = await admin.rpc("onepay_send_identity_needed", { p_send: s.id });
    if (idErr && idErr.code !== "PGRST202" && idErr.code !== "42883") {
      console.error("onepay_send_identity_check_failed", s.id, idErr.message);
      return "identity_check_unavailable";
    }
    if (typeof idNeed === "string" && idNeed) return idNeed;
    return priceSend(s, body, "OnePay envio");
  }
  if (purpose === "onepay_charge") {
    /* OnePay CHARGE IN PERSON (12 Nov 2026): the seller shows a QR, the buyer scans it. The token
       is the buyer's only key; no account needed. Here we only PRICE it (the charge's own amount,
       the shared fee module); the buyer is bound and the payment row created later, in one locked
       database step (onepay_charge_start), so two buyers on one QR can never cross names. */
    const token = String(body.pay_token ?? "");
    if (!/^[0-9a-f]{64}$/.test(token)) return "pay_link_invalid";
    const { data: c, error } = await admin.rpc("onepay_charge_quote", { p_token: token });
    if (error || !c) return "pay_link_invalid";
    if (c.currency !== "COP") return "send_not_pesos";
    const method = feeMethodOf(String(body.method ?? ""));
    if (!method) return "method_invalid";
    const q = feeFor(Number(c.amount_minor), method, c.fee_paid_by === "recipient" ? "recipient" : "payer", { daily: await recipientDaily(String(c.id)) });
    if (q.amountMinor !== Number(c.amount_minor) || !Number.isSafeInteger(q.chargeMinor) || q.chargeMinor <= 0) return "send_invalid";
    // wompi-colombia-all: the fee includes the payout cost; nothing left to pay out → refused before charging.
    if (!(q.netMinor > 0)) return "amount_too_small";
    return { amount_in_cents: q.chargeMinor, description: "OnePay cobro", purpose_ref: c.id, stored_purpose: "onepay_send",
      charge: { token, method, amountMinor: q.amountMinor, feeMinor: q.feeMinor, platformFeeMinor: q.platformFeeMinor } };
  }
  if (purpose === "sandbox_test") {
    /* Live smoke test (checklist A6, 9 Nov 2026): in production ONLY the founder's own account,
       and only a tiny amount, so the real rails can be proven once end to end. Everyone else
       still gets purpose_sandbox_only. */
    const LIVE_SMOKE_USERS = new Set(["eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c"]);
    const live = ENV !== "sandbox";
    if (live && !(_userId && LIVE_SMOKE_USERS.has(_userId))) return "purpose_sandbox_only";
    const pesos = Math.round(Number(body.amount_pesos));
    const max = live ? 5_000 : 2_000_000;
    if (!Number.isFinite(pesos) || pesos < 1500 || pesos > max) return "amount_out_of_range";
    return { amount_in_cents: pesos * 100, description: live ? "One World prueba en vivo" : "One World prueba", purpose_ref: null };
  }
  return "unknown_purpose";
}

function paymentMethod(body: any, description: string): Record<string, unknown> | string {
  const m = String(body.method ?? "");
  if (m === "NEQUI") {
    const e164 = String(body.phone_e164 ?? "").replace(/[^\d+]/g, "");
    const phone = String(body.phone || (/^\+573\d{9}$/.test(e164) ? e164.slice(3) : "")).replace(/\D/g, "");
    if (!/^3\d{9}$/.test(phone)) return "nequi_phone_invalid";
    return { type: "NEQUI", phone_number: phone };
  }
  if (m === "PSE") {
    const idType = String(body.legal_id_type ?? "CC");
    const id = String(body.legal_id ?? "").replace(/[^0-9A-Za-z]/g, "");
    const bank = String(body.bank_code ?? "");
    if (!["CC", "CE", "NIT"].includes(idType)) return "pse_id_type_invalid";
    if (id.length < 5 || id.length > 15) return "pse_id_invalid";
    if (!/^\d{1,6}$/.test(bank) || bank === "0") return "pse_bank_invalid";
    return {
      type: "PSE",
      user_type: idType === "NIT" ? 1 : 0,
      user_legal_id_type: idType,
      user_legal_id: id,
      financial_institution_code: bank,
      payment_description: description.replace(/'/g, "").slice(0, 64),
    };
  }
  if (m === "CARD") {
    const token = String(body.card_token ?? "");
    if (!/^tok_(test|prod)_[A-Za-z0-9_]+$/.test(token)) return "card_token_invalid";
    const inst = Math.max(1, Math.min(36, Math.round(Number(body.installments ?? 1)) || 1));
    return { type: "CARD", token, installments: inst };
  }
  return "method_invalid";
}

async function syncFromWompi(row: any): Promise<any> {
  if (!row.wompi_tx_id || TERMINAL.has(row.status)) return row;
  const tx = (await wompiGet(`/transactions/${row.wompi_tx_id}`)).data;
  return await applyTx(row.id, tx);
}

/* WEB CHECKOUT LEFT OPEN (14 Nov 2026). A card checkout row is CREATED before the customer types the card
   on Wompi's form, and the "one live payment per record" rule keeps it in the way until it is resolved.
   Resolve it safely: ask Wompi for any transaction on that reference (private key) and link it if there
   is one; release it (ERROR "checkout_closed") only when Wompi has none. Without the private key, only a
   row older than an hour is released (no checkout form stays open that long). Returns the row as now. */
async function resolveOpenCheckout(row: any): Promise<any> {
  if (!row || row.status !== "CREATED" || row.wompi_tx_id || row.method !== "CARD") return row;
  if (PRIV) {
    const r = await fetch(`${BASE}/transactions?reference=${encodeURIComponent(row.reference)}`, { headers: { Authorization: `Bearer ${PRIV}` } });
    if (!r.ok) return row;   // unknown → leave it; never release a payment Wompi may have
    const list = ((await r.json().catch(() => ({})))?.data ?? []) as any[];
    const tx = list.find(t => String(t?.reference ?? "") === row.reference);
    if (tx?.id) {
      await admin.from("wompi_payments").update({ wompi_tx_id: tx.id }).eq("id", row.id).is("wompi_tx_id", null);
      return await applyTx(row.id, tx);
    }
  } else if (Date.now() - new Date(row.created_at).getTime() < 60 * 60_000) return row;
  const { data } = await admin.from("wompi_payments").update({
    status: "ERROR", status_message: "checkout_closed", updated_at: new Date().toISOString(), finalized_at: new Date().toISOString(),
  }).eq("id", row.id).eq("status", "CREATED").is("wompi_tx_id", null).select("*").maybeSingle();
  return data ?? row;
}

async function applyTx(id: string, tx: any): Promise<any> {
  const status = String(tx.status ?? "PENDING");
  const patch: Record<string, unknown> = {
    status: ["PENDING", "APPROVED", "DECLINED", "VOIDED", "ERROR"].includes(status) ? status : "PENDING",
    status_message: tx.status_message ?? null,
    last_payload: tx,
    updated_at: new Date().toISOString(),
  };
  const url = tx.payment_method?.extra?.async_payment_url;
  if (url) patch.redirect_url = url;
  if (TERMINAL.has(patch.status as string)) patch.finalized_at = new Date().toISOString();
  // Never move a payment out of a final state.
  const { data } = await admin.from("wompi_payments").update(patch).eq("id", id)
    .not("status", "in", "(APPROVED,DECLINED,VOIDED,ERROR)").select("*").maybeSingle();
  if (data) { await onApproved(data); await onFailed(data); return data; }
  return (await admin.from("wompi_payments").select("*").eq("id", id).single()).data;
}

/* What an approved payment unlocks in the app it was for. Idempotent on the app side. */
async function onApproved(part: any) {
  if (part.status !== "APPROVED") return;
  // A part of a split payment: nothing is settled until the last part; then the WHOLE, once.
  const row = await resolveSplit(admin, part);
  if (!row) return;
  if (row.purpose === "onepay" && row.purpose_ref) {
    const { error } = await admin.rpc("onepay_wompi_paid", {
      p_attempt: row.purpose_ref, p_ref: row.wompi_tx_id ?? row.reference,
      p_name: row.customer_name ?? "", p_contact: row.customer_contact ?? "",
    });
    if (error) {
      console.error("onepay_settle_failed", error.message);
      await alertSettle(admin, { source: "onepay", fn: "onepay_wompi_paid", row, via: "wompi-pay", error: error.message });
    }
  }
  if (row.purpose === "oneride" && row.purpose_ref) {
    const { error } = await admin.rpc("oneride_wompi_paid", {
      p_ride: row.purpose_ref, p_amount_minor: row.amount_in_cents, p_ref: row.wompi_tx_id ?? row.reference,
    });
    if (error) {
      console.error("oneride_settle_failed", error.message);
      await alertSettle(admin, { source: "oneride", fn: "oneride_wompi_paid", row, via: "wompi-pay", error: error.message });
    }
  }
  if ((row.purpose === "onehome_guest_fee" || row.purpose === "onehome_host_fee") && row.purpose_ref) {
    const { error } = await admin.rpc("onehome_wompi_fee_paid", {
      p_request: row.purpose_ref, p_side: row.purpose === "onehome_guest_fee" ? "guest" : "host",
      p_amount_minor: row.amount_in_cents, p_ref: row.wompi_tx_id ?? row.reference,
    });
    if (error) {
      console.error("onehome_settle_failed", error.message);
      await alertSettle(admin, { source: "onehome", fn: "onehome_wompi_fee_paid", row, via: "wompi-pay", error: error.message });
    }
  }
  if (row.purpose === "oneevent" || row.purpose === "onehome_sale") await settleLocal(admin, row, "wompi-pay");
  if (row.purpose === "onepay_send" && row.purpose_ref) {
    const { data, error } = await admin.rpc("onepay_send_wompi_paid", {
      p_send: row.purpose_ref, p_amount_minor: row.amount_in_cents, p_ref: row.wompi_tx_id ?? row.reference, p_payment: row.id,
    });
    if (error) {
      // Money arrived and we could not record it: that must reach a human, not only a log line.
      console.error("onepay_send_settle_failed", error.message);
      await alertSettle(admin, { source: "onepay", fn: "onepay_send_wompi_paid", row, via: "wompi-pay", error: error.message });
    } else if (unexpected(data)) {
      // PY-5: the database also raises its own alert for some of these; this one names the payment.
      console.warn("onepay_send_settle", data, row.purpose_ref);
      await alertSettle(admin, { source: "onepay", fn: "onepay_send_wompi_paid", row, via: "wompi-pay", outcome: data });
    }
  }
}

/* A payment that ended without money is recorded on the record it was for, with its reason
   (lens 7, rule 4). Only OnePay sends use this today; the send stays payable. */
async function onFailed(row: any) {
  if (!["DECLINED", "VOIDED", "ERROR"].includes(row.status)) return;
  if (row.split_id) return;   // a failed part leaves the rest payable ("Pay the rest"); the record is untouched
  if (row.purpose === "onepay_send" && row.purpose_ref) {
    const { error } = await admin.rpc("onepay_send_wompi_failed", {
      p_send: row.purpose_ref, p_status: row.status, p_message: row.status_message ?? "",
    });
    if (error) console.error("onepay_send_fail_record_failed", error.message);
  }
}

const publicRow = (r: any, split: any = null) => ({
  id: r.id, status: r.status, method: r.method, amount_in_cents: r.amount_in_cents,
  reference: r.reference, redirect_url: r.status === "PENDING" ? r.redirect_url : null,
  status_message: r.status_message, env: r.env,
  ...(split ? { split } : {}),
});
/** The split a part belongs to, as the sheet shows it ("Part 1 of 2 · 5.000.000 of 9.000.000 paid"). */
async function splitView(r: any): Promise<any> {
  if (!r?.split_id) return null;
  const { data: s } = await admin.from("wompi_splits").select("id, part_count, part_cents, total_in_cents, paid_in_cents, status").eq("id", r.split_id).maybeSingle();
  if (!s) return null;
  return { id: s.id, part_no: r.part_no, part_count: s.part_count, part_cents: s.part_cents, total_in_cents: Number(s.total_in_cents),
    paid_in_cents: Number(s.paid_in_cents), status: s.status, complete: s.status === "paid" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, 405, { error: "method_not_allowed" });
  let body: any;
  try { body = await req.json(); } catch { return json(req, 400, { error: "bad_json" }); }
  const notReady = configured();
  if (notReady) return json(req, 503, { error: "wompi_not_configured", detail: notReady });

  try {
    if (body.action === "config") {
      const m = await merchant();
      return json(req, 200, {
        env: ENV, public_key: PUB,
        terms_url: m.acceptance_link, personal_data_url: m.personal_link,
        banks: await banks(), checkout: true,
      });
    }

    if (body.action === "pay_view") {
      const { data } = await admin.rpc("onepay_pay_view", { p_token: String(body.pay_token ?? "") });
      if (!data) return json(req, 404, { error: "pay_link_invalid" });
      return json(req, 200, data);
    }

    // A signed-in One ID, or a guest holding a pay token for a guest purpose.
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = jwt.split(".").length === 3 ? await admin.auth.getUser(jwt) : { data: null } as any;
    const user = u?.user ?? null;
    const guestToken = typeof body.pay_token === "string" && /^[0-9a-f]{64}$/.test(body.pay_token) ? body.pay_token : null;

    if (body.action === "status" || body.action === "abandon") {
      const { data: row } = await admin.from("wompi_payments").select("*")
        .eq("id", String(body.payment_id ?? "")).maybeSingle();
      let mine = !!row && !!user && row.user_id === user.id;
      if (row && !mine && guestToken && row.purpose === "onepay") {
        const { data: a } = await admin.from("onepay_attempts").select("id").eq("pay_token", guestToken).maybeSingle();
        mine = !!a && a.id === row.purpose_ref;
      }
      if (row && !mine && guestToken && row.purpose === "onepay_send") {
        /* A charge in person: the guest who scanned may follow the payment made on that charge. */
        const { data: ok } = await admin.rpc("onepay_charge_payment_matches", { p_token: guestToken, p_payment: row.id });
        mine = ok === true;
      }
      if (!row || !mine) return json(req, 404, { error: "not_found" });
      if (body.action === "abandon") {
        /* Web Checkout closed with no transaction: free the record (and a QR charge) at once instead of
           leaving it "in progress". Only a row Wompi never saw can be abandoned. */
        return json(req, 200, publicRow(await resolveOpenCheckout(row)));
      }
      /* Web Checkout: the widget (or its return URL) names the transaction; trust it only when that
         transaction carries THIS row's reference. Abandon only releases a row Wompi has no transaction
         for (resolveOpenCheckout), so a card that was in fact charged is never marked failed. */
      let linked = row;
      const txId = typeof body.tx_id === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(body.tx_id) ? body.tx_id : null;
      if (!row.wompi_tx_id && txId && !TERMINAL.has(row.status)) {
        const tx = (await wompiGet(`/transactions/${txId}`).catch(() => null))?.data;
        if (tx && String(tx.reference ?? "") === row.reference && Number(tx.amount_in_cents) === Number(row.amount_in_cents)) {
          await admin.from("wompi_payments").update({ wompi_tx_id: txId }).eq("id", row.id).is("wompi_tx_id", null);
          linked = await applyTx(row.id, tx);
        }
      }
      const synced = await syncFromWompi(linked);
      return json(req, 200, publicRow(synced, await splitView(synced)));
    }

    if (body.action === "create") {
      if (body.accepted_terms !== true) return json(req, 400, { error: "terms_not_accepted" });
      const purpose = String(body.purpose ?? "");
      if (!user && !(GUEST_PURPOSES.has(purpose) && guestToken)) return json(req, 401, { error: "sign_in_required" });
      // SPLIT PAYMENTS. Continue an open split (the next part, or "Pay the rest"), or start one when the
      // amount is above the per-transaction cap for this method. The record itself is resolved and priced
      // ONCE, on the first part; later parts charge the planned remainder and touch nothing else.
      let resolved: Resolved | string;
      let split: any = null;
      if (typeof body.split_id === "string" && body.split_id) {
        if (!user) return json(req, 401, { error: "sign_in_required" });
        if (!/^[0-9a-f-]{36}$/i.test(body.split_id)) return json(req, 400, { error: "split_invalid" });
        const { data: nx, error: nxErr } = await admin.rpc("wompi_split_next", { p_split: body.split_id, p_user: user.id });
        if (nxErr || !nx) return json(req, 409, { error: SPLIT_ERRORS.exec(String(nxErr?.message ?? ""))?.[1] ?? "split_invalid" });
        split = nx;
        resolved = { amount_in_cents: Number(nx.amount_in_cents), description: String(nx.description), purpose_ref: String(nx.purpose_ref), stored_purpose: String(nx.purpose) };
      } else {
        resolved = await resolvePurpose(purpose, body, user?.id ?? null);
        if (typeof resolved === "string") return json(req, 400, { error: resolved });
        const capCents = capPesos(String(body.method)) * 100;
        if (resolved.amount_in_cents > capCents) {
          // A guest (QR) payment or a charge in person is not split: one transaction, under the cap.
          if (!user || resolved.charge || !resolved.purpose_ref) return json(req, 400, { error: "amount_over_limit", max_in_cents: capCents });
          const parts = planParts(resolved.amount_in_cents / 100, capCents / 100).map(p => p * 100);
          const { data: sid, error: spErr } = await admin.rpc("wompi_split_start", {
            p_user: user.id, p_env: ENV, p_purpose: resolved.stored_purpose ?? purpose, p_purpose_ref: resolved.purpose_ref,
            p_description: resolved.description, p_total_in_cents: resolved.amount_in_cents, p_cap_in_cents: capCents,
            p_part_cents: parts, p_context: splitContext(purpose, body),
          });
          if (spErr || !sid) return json(req, 409, { error: SPLIT_ERRORS.exec(String(spErr?.message ?? ""))?.[1] ?? "payment_in_progress" });
          const { data: nx, error: nxErr } = await admin.rpc("wompi_split_next", { p_split: sid, p_user: user.id });
          if (nxErr || !nx) return json(req, 500, { error: "split_invalid" });
          split = nx;
          resolved = { ...resolved, amount_in_cents: Number(nx.amount_in_cents) };
        }
      }
      if (split) resolved = { ...resolved, description: `${resolved.description} ${split.part_no}/${split.part_count}`.slice(0, 64) };
      const checkout = body.checkout === true && String(body.method) === "CARD";
      const pm = checkout ? { type: "CARD" } : paymentMethod(body, resolved.description);
      if (typeof pm === "string") return json(req, 400, { error: pm });
      const email = String(user?.email ?? body.email ?? "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) return json(req, 400, { error: "email_required" });
      // 10 Nov 2026: the sheet sends first_name + last_name (and still full_name for older clients).
      const firstName = String(body.first_name ?? "").trim().slice(0, 60);
      const lastName = String(body.last_name ?? "").trim().slice(0, 60);
      const joined = `${firstName} ${lastName}`.trim();
      const customerName = String(body.full_name ?? (joined || user?.user_metadata?.full_name) ?? "").trim().slice(0, 80);
      if (!user && customerName.length < 3) return json(req, 400, { error: "name_required" });
      // `phone` (10-digit national) is what clients have always sent; `phone_e164` (+573…) is the
      // new country-picker value. Either works; only a Colombian mobile passes the checks below.
      const e164 = String(body.phone_e164 ?? "").replace(/[^\d+]/g, "");
      const fromE164 = /^\+573\d{9}$/.test(e164) ? e164.slice(3) : "";
      const psePhone = String(body.phone || fromE164 || user?.phone || "").replace(/\D/g, "");
      if (pm.type === "PSE") {
        if (customerName.length < 3) return json(req, 400, { error: "pse_name_required" });
        if (!/^(57)?3\d{9}$/.test(psePhone)) return json(req, 400, { error: "pse_phone_required" });
      }

      /* A card checkout left open on this record (the form closed, the tab gone) would block every retry
         with payment_in_progress: resolve it first (linked if Wompi has it, released if not). */
      if (resolved.purpose_ref && !split) {
        const { data: open } = await admin.from("wompi_payments").select("*")
          .eq("purpose", resolved.stored_purpose ?? purpose).eq("purpose_ref", resolved.purpose_ref)
          .eq("status", "CREATED").is("wompi_tx_id", null).is("split_id", null).eq("method", "CARD").limit(3);
        for (const o of open ?? []) {
          const now = await resolveOpenCheckout(o);
          if (now?.status === "APPROVED") return json(req, 409, { error: "already_paid" });
        }
      }
      const reference = `ow_${purpose}_${crypto.randomUUID().replace(/-/g, "")}`.slice(0, 64);
      const contact = [email, fromE164 ? e164 : String(body.phone ?? "").replace(/\D/g, "")].filter(Boolean).join(" · ");
      let row: any = null;
      if (resolved.charge) {
        /* Bind the buyer, set the fee and create THIS payment row in one locked step. A second buyer
           on the same QR is refused with charge_busy while this payment is in flight. */
        const ch = resolved.charge;
        const { data: pid, error: stErr } = await admin.rpc("onepay_charge_start", {
          p_token: ch.token, p_user: user?.id ?? null, p_name: customerName || null, p_first: firstName || null, p_last: lastName || null,
          p_email: email, p_phone_e164: /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null, p_fee_method: ch.method,
          p_amount_minor: ch.amountMinor, p_fee_minor: ch.feeMinor, p_platform_fee_minor: ch.platformFeeMinor,
          p_charge_minor: resolved.amount_in_cents, p_env: ENV, p_wompi_method: pm.type, p_reference: reference, p_contact: contact });
        if (stErr || !pid) {
          const code = String(stErr?.message ?? "");
          if (/duplicate key|23505/.test(code) || stErr?.code === "23505") return json(req, 409, { error: "charge_busy" });
          return json(req, 400, { error: CHARGE_ERRORS.has(code) ? code : "pay_link_invalid" });
        }
        row = (await admin.from("wompi_payments").select("*").eq("id", pid).single()).data;
        if (!row) return json(req, 500, { error: "db_insert_failed" });
      } else {
        const { data: ins, error: insErr } = await admin.from("wompi_payments").insert({
          user_id: user?.id ?? null, env: ENV, purpose: resolved.stored_purpose ?? purpose, purpose_ref: resolved.purpose_ref, reference,
          amount_in_cents: resolved.amount_in_cents, method: pm.type, status: "CREATED",
          ...(split ? { split_id: split.split_id, part_no: split.part_no } : {}),
          customer_name: customerName || null,
          customer_first_name: firstName || null, customer_last_name: lastName || null,
          customer_contact: contact,
        }).select("*").single();
        if (insErr?.code === "23505") return json(req, 409, { error: "payment_in_progress" });
        if (insErr || !ins) return json(req, 500, { error: "db_insert_failed" });
        row = ins;
      }

      const m = await merchant();
      const signature = await sha256hex(`${reference}${resolved.amount_in_cents}COP${INTEGRITY}`);
      const returnPath = typeof body.return_path === "string" && /^\/[A-Za-z0-9/_\-?=&.%#]*$/.test(body.return_path)
        ? body.return_path : "/";
      const sep = returnPath.includes("?") ? "&" : "?";
      const redirectUrl = `${RETURN_ORIGIN}${returnPath}${sep}ow_pay=${row.id}`;
      if (checkout) {
        /* Nothing is charged here: Wompi's own form takes the card and charges this reference. */
        return json(req, 200, {
          ...publicRow(row, await splitView(row)),
          checkout: {
            public_key: PUB, currency: "COP", amount_in_cents: resolved.amount_in_cents, reference,
            signature, redirect_url: redirectUrl, customer_email: email,
            customer_name: customerName || null,
          },
        });
      }
      const payload: Record<string, unknown> = {
        acceptance_token: m.acceptance_token,
        accept_personal_auth: m.personal_token,
        amount_in_cents: resolved.amount_in_cents,
        currency: "COP",
        signature,
        customer_email: email,
        reference,
        payment_method: pm,
        redirect_url: redirectUrl,
      };
      if (pm.type === "PSE") {
        payload.customer_data = { full_name: customerName, phone_number: psePhone.startsWith("57") ? psePhone : "57" + psePhone };
      }

      const r = await fetch(`${BASE}/transactions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${PUB}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res?.data?.id) {
        const reason = res?.error?.type ?? `http_${r.status}`;
        console.error("wompi_create_failed", reason, JSON.stringify(res?.error?.messages ?? {}));
        await admin.from("wompi_payments").update({
          status: "ERROR", status_message: String(reason).slice(0, 200), last_payload: res,
          updated_at: new Date().toISOString(), finalized_at: new Date().toISOString(),
        }).eq("id", row.id);
        await onFailed({ ...row, status: "ERROR", status_message: String(reason) });
        return json(req, 502, { error: "wompi_rejected", detail: reason, payment_id: row.id });
      }
      await admin.from("wompi_payments").update({ wompi_tx_id: res.data.id }).eq("id", row.id);
      let current = await applyTx(row.id, res.data);

      // PSE: the bank link appears a moment after creation. Wait for it here so the screen
      // can send the customer straight to their bank.
      if (pm.type === "PSE") {
        for (let i = 0; i < 10 && !current.redirect_url && !TERMINAL.has(current.status); i++) {
          await new Promise((s) => setTimeout(s, 800));
          current = await syncFromWompi(current);
        }
      }
      return json(req, 200, publicRow(current, await splitView(current)));
    }

    return json(req, 400, { error: "unknown_action" });
  } catch (e) {
    console.error("wompi_pay_error", String((e as Error)?.message ?? e));
    return json(req, 502, { error: "wompi_unavailable" });
  }
});

