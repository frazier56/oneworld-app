/* or12 (Lee, 26 Dec 2026, 2:17 a.m.: "Think about how Uber does it"): how the ride is paid is settled before the request goes out, in a row right above Send.
   The choice is the passenger's own, kept on the server, and the server copies it onto every request they send. Send stays off until one is picked. */
import { a as R, j as t, W as tr, s as SB, u as useAuth } from "./index-DpAwH6VP.js";
/* The ride-making calls live in four files (plain request, preferred driver, round trip, Broadcast). Rather than touch each one, the shared client's rpc is
   wrapped ONCE here: while a request screen is open and its row has a saved choice, those calls are sent as ride_with_pay(way, function, arguments), which stores
   the way with the ride in the same transaction (pay14b). Dollar requests and calls without a chosen way pass through untouched.
   mx53 (Max, 26 Dec, 5:12 a.m.): once a way is chosen the plain create is never used, because it could store the other way. If the wrapper is not there, nothing is sent and
   the screen says so. The code OWPAYW is not a server answer, so the send keeps its operation ID and asks for its receipt before anything is sent again. */
let MISS = 0;
export const owPayMiss = (e) => (e && e.code === "OWPAYW") || (MISS > 0 && Date.now() - MISS < 15e3 && !!e && e.owRt === "pending");
const gone = (e) => !!e && (/^(PGRST202|PGRST203|42883)$/.test(String(e.code || "")) || /Could not find the function|no_such_call|bad_fn/.test(String(e.message || "")));
const MAKERS = { ride_request_create: 1, ride_request_create_preferred: 1, ride_request_create_rt_v1: 1, ride_broadcast_create: 1, ride_broadcast_create_v2: 1 };
let NOW_WAY = null;
if (!SB.__owPay) { SB.__owPay = 1; const raw = SB.rpc.bind(SB);
  SB.rpc = function (f, a, o) {
    const w = NOW_WAY;
    if (!w || !MAKERS[f] || !a || (a.p_currency && a.p_currency !== "COP")) return raw(f, a, o);
    return Promise.resolve(raw("ride_with_pay", { p_way: w, p_fn: f, p_args: a })).then((x) => { if (!gone(x && x.error)) { MISS = 0; return x; } MISS = Date.now(); return { data: null, error: { code: "OWPAYW", message: "pay_way_unavailable" } }; }); };
}
const rpc = async (f, a) => { const x = await Promise.race([SB.rpc(f, a), new Promise((_, no) => setTimeout(() => no({ message: "timeout" }), 10e3))]); if (x.error) throw x.error; return x.data; };
export function usePayRow(l, on) {
  const T = (a, b) => tr(l, a, b), go = R.useRef(null);
  /* mx74: every peso ride is paid in the app. Rides made while this row is shown carry "app" with them. */
  R.useEffect(() => { NOW_WAY = on ? "app" : null; return () => { NOW_WAY = null; }; }, [on]);
  const node = on ? t.jsxs("section", { "data-ow": "pay-row", "data-way": "app", "aria-labelledby": "ow-pay-row-t", className: "mt-4", style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 18, background: "rgba(20,184,166,.13)" }, children: [
    t.jsx("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: "M3 6.500h18v11H3zM3 10h18M6.500 14.500h4" }) }),
    t.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [
      t.jsx("span", { id: "ow-pay-row-t", style: { display: "block", fontSize: 15.5, fontWeight: 800, lineHeight: 1.2 }, children: T("You pay in the app", "Usted paga en la app") }),
      t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, fontWeight: 600, opacity: 0.78, lineHeight: 1.3 }, children: T("Card, Nequi or bank transfer when a driver accepts. The driver sets off once it is paid.", "Tarjeta, Nequi o transferencia cuando un conductor acepte. El conductor sale cuando esté pagado.") })] })] }) : null;
  return { ok: () => !0, ready: !0, ask: () => {}, go, node, way: on ? "app" : null };
}
