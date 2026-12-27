/* or12 (Lee, 26 Dec 2026, 2:17 a.m.: "Think about how Uber does it"): how the ride is paid is settled before the request goes out, in a row right above Send.
   The choice is the passenger's own, kept on the server, and the server copies it onto every request they send. Send stays off until one is picked. */
import { a as R, j as t, W as tr, s as SB, u as useAuth } from "./index-DpAwH6VP.js";
import { OwCoPay } from "./CoPay-or32.js";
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
/* or23 (Lee, 26 Dec 2026, 1:55 p.m.: "Nothing should even start until that payment has been pre-authorized."): the saved way to pay.
   A card or Nequi is saved through Wompi's OWN form (no card number is typed in our screens) before the request goes out, and is charged when a driver accepts.
   Wompi Colombia has no hold, so the screen says "saved", never "pre-authorized". The row shows only when the server says it is needed (ride_source_state.required)
   or this member may save one (can_save); with both off, the screen is exactly what it was. */
export const srcName = (s, T) => (s.kind === "NEQUI" ? "Nequi" : (s.brand ? s.brand.charAt(0).toUpperCase() + s.brand.slice(1).toLowerCase() : T("Card", "Tarjeta"))) + (s.last_four ? T(" ending ", " terminada en ") + s.last_four : "");
export function usePayRow(l, on) {
  const T = (a, b) => tr(l, a, b), go = R.useRef(null), { userId: uid } = useAuth();
  /* mx74: every peso ride is paid in the app. Rides made while this row is shown carry "app" with them. */
  R.useEffect(() => { NOW_WAY = on ? "app" : null; return () => { NOW_WAY = null; }; }, [on]);
  const [st, setSt] = R.useState(null), [list, setList] = R.useState([]), [open, setOpen] = R.useState(!1), seq = R.useRef(0);
  const load = R.useCallback(async () => { const q = ++seq.current; try { const a = await rpc("ride_source_state", {}); const b = a && (a.required || a.can_save) ? await rpc("ride_pay_sources_mine", {}) : []; if (q !== seq.current) return; setSt(a || null); setList(Array.isArray(b) ? b : []); } catch { if (q === seq.current) setSt((v) => v); } }, []);
  R.useEffect(() => { setSt(null); setList([]); if (on && uid) load(); return () => { seq.current++; }; }, [on, uid]);
  R.useEffect(() => { if (!on || !uid) return; const f = () => { document.visibilityState === "visible" && load(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, [on, uid]);
  const show = on && !!st && (st.required || st.can_save), good = list.find((s) => s.status === "available" && !s.test) || null, wait = !good && list.find((s) => s.status === "waiting") || null,
    need = on && !!st && st.required && !st.ready, ready = !need;
  /* or32 (Lee, 26 Dec 2026, 6:44 p.m.: "what happened to our wallet?"): ONE wallet. The row opens the SAME part the Payments page shows (the same component,
     the same look), on top of the request, so nothing typed in the request is lost: the request page keeps no draft, so leaving it would empty it. */
  R.useEffect(() => { if (!on || !uid) return undefined; const f = () => load(); window.addEventListener("ow-co-pay-list", f); return () => window.removeEventListener("ow-co-pay-list", f); }, [on, uid]);
  R.useEffect(() => { if (!open) return undefined; const k = (ev) => { ev.key === "Escape" && !document.querySelector(".waybox-modal:not([hidden])") && setOpen(!1); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [open]);
  const ask = () => { if (!show) return; setOpen(!0); };
  const sheet = open && show ? t.jsx("div", { "data-ow": "src-scrim", className: "fixed inset-0 z-[2000] flex items-end justify-center bg-black/55 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center", onClick: (ev) => { ev.target === ev.currentTarget && setOpen(!1); }, children:
    t.jsxs("div", { role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-src-t", "data-ow": "src-sheet", className: "max-h-[calc(100svh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl p-4", style: { background: "var(--overlay-bg, #ffffff)", boxShadow: "var(--frostedge), var(--glass-shadow)" }, children: [
      t.jsx("h2", { id: "ow-src-t", style: { fontSize: 20, fontWeight: 800, lineHeight: 1.25, margin: 0 }, children: T("Wallet", "Billetera") }),
      t.jsx(OwCoPay, { lang: l }),
      t.jsx("button", { type: "button", "data-ow": "src-close", onClick: () => setOpen(!1), className: (good ? "btn-primary" : "ow-tap ow-edge rounded-full border px-3 text-[14.5px] font-bold") + " mt-4 w-full", style: { minHeight: 50 }, children: good ? T("Back to your request", "Volver a su solicitud") : T("Close", "Cerrar") })] }) }) : null;
  const node = on ? t.jsxs("section", { "data-ow": "pay-row", "data-way": "app", "data-src": show ? (good ? "saved" : wait ? "waiting" : "none") : "off", "aria-labelledby": "ow-pay-row-t", className: "mt-4", style: { padding: "12px 14px", borderRadius: 18, background: "rgba(20,184,166,.13)" }, children: [
    t.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }, children: [
      t.jsx("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: "M3 6.500h18v11H3zM3 10h18M6.500 14.500h4" }) }),
      t.jsxs("span", { style: { flex: "1 1 150px", minWidth: 0 }, children: [
        t.jsx("span", { id: "ow-pay-row-t", style: { display: "block", fontSize: 15.5, fontWeight: 800, lineHeight: 1.2 }, children: show && good ? srcName(good, T) : show ? T("Card or Nequi", "Tarjeta o Nequi") : T("You pay in the app", "Usted paga en la app") }),
        t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, fontWeight: 600, opacity: 0.78, lineHeight: 1.3 }, children: show ? T("You pay when a driver accepts.", "Usted paga cuando un conductor acepte.") : T("Card, Nequi or bank transfer when a driver accepts. The driver sets off once it is paid.", "Tarjeta, Nequi o transferencia cuando un conductor acepte. El conductor sale cuando esté pagado.") })] }),
      show && good ? t.jsx("button", { type: "button", "data-ow": "src-change", onClick: ask, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[14px] font-bold", style: { marginLeft: "auto" }, children: T("Change", "Cambiar") }) : null] }),
    show && !good ? t.jsx("button", { type: "button", "data-ow": "src-open", onClick: ask, className: need ? "btn-primary mt-3 w-full" : "ow-tap ow-edge mt-3 w-full rounded-full border px-3 py-3 text-[14.5px] font-bold", style: { minHeight: 48 }, children: wait ? T("Waiting for Nequi", "Esperando a Nequi") : T("Add", "Agregar") }) : null,
    need ? t.jsx("p", { "data-ow": "src-need", style: { marginTop: 8, fontSize: 13, fontWeight: 700, lineHeight: 1.35 }, children: T("Add one to send your request.", "Agregue una para enviar su solicitud.") }) : null,
    sheet] }) : null;
  return { ok: () => ready, ready, ask, go, node, way: on ? "app" : null, refresh: load };
}
