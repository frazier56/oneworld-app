// Run: node --experimental-strip-types tests/guard.test.mjs   (Node 22). Provider stubs only: no network, no Stripe, no Wompi.
import { rideRailAllowed, railRefusal } from "../edge/_shared/rideRailGuard.ts";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + name); };
const stub = (res) => ({ rpc: (fn, args) => Promise.resolve(typeof res === "function" ? res(fn, args) : res) });
const throws = { rpc: () => { throw new Error("boom"); } };

// 1 the guard is fail-closed
t("rpc error -> refused rail_check_failed", (await rideRailAllowed(stub({ data: null, error: { message: "x" } }), "r", "card")).code === "rail_check_failed");
t("rpc throws -> refused", (await rideRailAllowed(throws, "r", "wompi")).ok === false);
t("empty answer -> refused", (await rideRailAllowed(stub({ data: [], error: null }), "r", "wompi")).ok === false);
t("malformed answer -> refused", (await rideRailAllowed(stub({ data: [{ ok: "yes" }], error: null }), "r", "wompi")).ok === false);
t("contradictory ok:true with a refusal code -> refused", (await rideRailAllowed(stub({ data: [{ ok: true, code: "rail_not_open" }], error: null }), "r", "card")).ok === false);
t("ok:true code ok -> allowed", (await rideRailAllowed(stub({ data: [{ ok: true, code: "ok" }], error: null }), "r", "card")).ok === true);
t("ok:false keeps the real code", (await rideRailAllowed(stub({ data: [{ ok: false, code: "driver_payout_currency_unsupported" }], error: null }), "r", "card")).code === "driver_payout_currency_unsupported");
let seen; await rideRailAllowed(stub((fn, a) => { seen = [fn, a]; return { data: [{ ok: true, code: "ok" }], error: null }; }), "ride-1", "wompi");
t("calls ride_rail_allowed with ride and rail", seen[0] === "ride_rail_allowed" && seen[1].p_ride === "ride-1" && seen[1].p_rail === "wompi");

// 2 refusal copy names the confirmed capability, unknown code is never permission
t("us account copy", /US payout account/.test(railRefusal("driver_needs_us_payout_account").error));
t("currency copy differs from missing-account copy", railRefusal("driver_payout_currency_unsupported").error !== railRefusal("driver_needs_us_payout_account").error && /US dollars/.test(railRefusal("driver_payout_currency_unsupported").error));
t("local account copy", /bank account or Nequi/.test(railRefusal("driver_needs_local_payout_account").error));
t("unknown capability copy says we cannot confirm", /can't confirm/.test(railRefusal("driver_payout_capability_unknown").error));
t("unknown code -> treated as failed check", railRefusal("something_new").code === "rail_check_failed" && railRefusal("something_new").status === 503);

// 3 wiring (static, on the shipped sources): guard only at the two payment-start boundaries, before any charge or claim, never in reconciliation
const rm = readFileSync(new URL("../edge/ride-money/index.ts", import.meta.url), "utf8");
const wp = readFileSync(new URL("../edge/wompi-pay/index.ts", import.meta.url), "utf8");
const fnBody = (src, re) => { const m = re.exec(src); if (!m) return ""; let i = src.indexOf("{", m.index), d = 0, j = i; for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) break; } } return src.slice(i, j); };
for (const name of ["confirm", "payout", "refund"]) t(`ride-money ${name}() does not call the guard`, !/rideRailAllowed/.test(fnBody(rm, new RegExp(`async function ${name}\\(`))));
const ps = fnBody(rm, /async function paySaved\(/);
t("pay_saved calls the guard", /rideRailAllowed\(ctx\.svc, ride\.id, "card"\)/.test(ps));
t("pay_saved: guard before the claim (update payment_rail) and before any Stripe call", ps.indexOf("rideRailAllowed") > 0 && ps.indexOf("rideRailAllowed") < ps.indexOf('payment_rail: "card"') && ps.indexOf("rideRailAllowed") < ps.indexOf("stripe."));
const co = rm.slice(rm.indexOf('if (action !== "checkout")'));
t("checkout calls the guard", /rideRailAllowed\(ctx\.svc, ride\.id, "card"\)/.test(co));
t("checkout: guard before a NEW Checkout session, after the already-started confirm", co.indexOf("confirm(ctx, ride)") < co.indexOf("rideRailAllowed") && co.indexOf("rideRailAllowed") < co.indexOf("checkout.sessions.create"));
t("sweep code path untouched (no guard inside)", !/rideRailAllowed/.test(rm.slice(rm.indexOf('if (action === "sweep")'), rm.indexOf('if (action === "config")'))));
t("ride-money has exactly 2 guard calls", (rm.match(/rideRailAllowed\(/g) || []).length === 2);
const ro = fnBody(wp, /async function resolvePurpose\(/);
t("wompi-pay guards purpose oneride", /rideRailAllowed\(admin, r\.id, "wompi"\)/.test(ro));
t("wompi-pay guard comes after the in-progress check and before the amount is returned", ro.indexOf("payment_in_progress") < ro.indexOf("rideRailAllowed") && ro.indexOf("rideRailAllowed") < ro.indexOf('description: "OneRide viaje"'));
t("wompi-pay has exactly 1 guard call (status, abandon, webhook, split continuation untouched)", (wp.match(/rideRailAllowed\(/g) || []).length === 1);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
