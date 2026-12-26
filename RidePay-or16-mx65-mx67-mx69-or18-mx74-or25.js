/* mx74 (Lee, 26 Dec 2026, 1:55 p.m.): a ride is paid in the app, before the driver sets off. There is no paying outside the app any more. */
import { d as RD, a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
import { Fit } from "./RideTip-or10-mx74-or25.js";
const rpc = async (f, a) => { const x = await Promise.race([SB.rpc(f, a), new Promise((_, no) => setTimeout(() => no({ message: "timeout" }), 12e3))]); if (x.error) throw x.error; return x.data; };
export function usePayState(r) {
  const [v, set] = R.useState(null), seq = R.useRef(0), idr = R.useRef(null), id = r && r.id, live = r && r.booked_driver_id && (r.status === "in_progress" || (r.status === "completed" && Date.now() - new Date(r.completed_at || r.updated_at || Date.now()).getTime() < 7 * 864e5));
  idr.current = id;
  const ask = R.useCallback(() => { if (!id) return Promise.resolve(null); const q = ++seq.current; return rpc("ride_pay_state", { p_ride: id }).then((x) => { if (q !== seq.current || idr.current !== id) return null; x && set({ ...x, id }); return x; }, () => null); }, [id]);
  R.useEffect(() => { if (!live) return void set(null); ask(); const iv = setInterval(() => document.visibilityState === "visible" && ask(), 8e3), f = () => { ask(); }; window.addEventListener("ow-pay-changed", f); return () => { clearInterval(iv); window.removeEventListener("ow-pay-changed", f); }; }, [id, live, r && r.payment_status]);
  return v && v.id === id ? { ...v, word: v.word || (v.state === "direct" ? (v.driver_said ? "direct" : "said") : v.state), again: ask } : null;
}
/* or13: the way to pay the passenger chose before sending (pay12). null until it is known; a failed read shows nothing. */
/* mx60 (Max, 26 Dec 2026, 6:59 a.m.): a question that must get an answer. A failed or silent read is asked again after 2, 4, 8, 15 and then every 30 seconds, and at once when the phone is back online or the app is opened again.
   undefined = no answer yet (never guess a way to pay from it). An answer that belongs to another ride or another person is thrown away. */
export function useAsk(key, fn) {
  const [v, set] = R.useState({ k: null }), F = R.useRef(fn); F.current = fn;
  R.useEffect(() => {
    if (!key) return void set((o) => (o.k === null ? o : { k: null }));
    let live = !0, n = 0, gen = 0, busy = !1, tm = 0, done = !1;
    const again = () => { clearTimeout(tm); live && !done && (tm = setTimeout(go, [2e3, 4e3, 8e3, 15e3][n - 1] || 3e4)); },
      go = () => { if (!live || done || busy) return; if (document.visibilityState === "hidden") { n = Math.max(1, n); return again(); } clearTimeout(tm); busy = !0; n++; const my = ++gen, end = (x, ok) => { if (!live || my !== gen) return; gen++; busy = !1; clearTimeout(lim); if (ok) { done = !0; set({ k: key, x }); } else again(); }, lim = setTimeout(() => end(null, !1), 12e3); Promise.resolve().then(() => F.current()).then((x) => end(x, !0), () => end(null, !1)); },
      now = () => { document.visibilityState !== "hidden" && !busy && go(); };
    go(); for (const e of ["online", "focus", "ow-pay-changed"]) window.addEventListener(e, now); document.addEventListener("visibilitychange", now);
    return () => { live = !1; clearTimeout(tm); for (const e of ["online", "focus", "ow-pay-changed"]) window.removeEventListener(e, now); document.removeEventListener("visibilitychange", now); };
  }, [key]);
  return key && v.k === key ? v.x : void 0;
}
/* or13: the way to pay the passenger chose before sending (pay12). null until it is known, and when she never chose. */
export function useChoice(r) {
  const id = r && r.id, [ver, setVer] = R.useState(0), last = R.useRef({}), w0 = useAsk(id && r.currency === "COP" && r.status !== "cancelled" ? "choice|" + id + "|" + (r.rider_id || "") + "|" + ver : null, async () => { const m = await rpc("ride_pay_choice_for", { p_requests: [id] }); return (m && m[id]) || "none"; });
  if (w0 !== void 0) last.current = { id, w: w0 };
  const w = w0 !== void 0 ? w0 : last.current.id === id ? last.current.w : void 0, due = w === "app" && r.status === "booked" && r.payment_status !== "paid";
  R.useEffect(() => { if (!id) return; const up = () => document.visibilityState !== "hidden" && setVer((x) => x + 1); window.addEventListener("ow-pay-changed", up); const z = due ? setInterval(up, 15e3) : 0; return () => { window.removeEventListener("ow-pay-changed", up); clearInterval(z); }; }, [due, id]);
  return w === "app" || w === "direct" ? w : null;
}
const first = (n, alt) => String(n || "").trim().split(/\s+/)[0] || alt;
/* unpaid2: a booking nobody pays is let go by the server: 10 minutes for a ride now, 2 hours for a ride more than 2 hours ahead */
const letGo = (r, T) => (Date.parse(r.pickup_at) - Date.parse(r.booked_at || r.created_at) > 72e5 ? T("Not paid in 2 hours, the booking ends.", "Si no se paga en 2 horas, la reserva termina.") : T("Not paid in 10 minutes, the booking ends.", "Si no se paga en 10 minutos, la reserva termina."));
const Skin = () => t.jsx("style", { children: ".ow-pay-now{background:#FAFAF8;color:#0B0F1A}.dark .ow-pay-now{background:#14161B;color:#FAFAF8}.ow-pay-now .pw-row{display:flex;align-items:center;gap:14px;width:100%;min-height:66px;padding:8px 16px;border-radius:18px;border:0;background:#fff;box-shadow:0 2px 10px rgba(11,15,26,.1);color:inherit;font:inherit;text-align:left}.dark .ow-pay-now .pw-row{background:#23262E;box-shadow:0 2px 10px rgba(0,0,0,.4)}.ow-pay-now .pw-row[disabled]{opacity:.5}" });
const ICON = { CARD: "M3 6.500h18v11H3zM3 10h18M6.500 14.500h4", NEQUI: "M8 3h8v18H8zM11 18h2", PSE: "M4 9.500 12 4l8 5.500M5.500 10v8M10 10v8M14 10v8M18.500 10v8M4 19.500h16" };
/* nopay1 (Lee, 26 Dec 2026, 1:55 p.m.: "there is no payment outside the app"): the passenger's pay screen has one job, the ride in the app: card, Nequi or PSE. */
function Screen({ ride: r, lang: l, money, other, busy, onMethod, onClose }) {
  const T = (a, b) => tr(l, a, b), n = first(other, T("your driver", "su conductor")), box = R.useRef(null), base = Number(r.agreed_amount) || 0;
  R.useEffect(() => { const pv = document.activeElement, ov = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current && box.current.focus({ preventScroll: !0 }); window.__owEd = 1; const k = (e) => e.key === "Escape" && onClose(); document.addEventListener("keydown", k); return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ov; window.__owEd = 0; pv && pv.isConnected && pv.focus && pv.focus({ preventScroll: !0 }); }; }, []);
  const row = (m, a, b) => t.jsxs("button", { type: "button", className: "pw-row ow-tap", "data-ow": "pay-now-" + m.toLowerCase(), disabled: !!busy, onClick: () => onMethod(m), children: [
    t.jsx("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: ICON[m] }) }),
    t.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 17, fontWeight: 800, lineHeight: 1.2 }, children: a }), t.jsx("span", { style: { display: "block", fontSize: 13.5, fontWeight: 600, opacity: 0.7, lineHeight: 1.25 }, children: b })] }),
    t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.5 }, children: t.jsx("path", { d: "m9 6 6 6-6 6" }) })] });
  return RD.createPortal(t.jsxs("div", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-pay-now-t", "data-ow": "pay-now", className: "ow-pay-now", style: { position: "fixed", inset: 0, zIndex: 180, overflowY: "auto", overscrollBehavior: "contain", outline: "none" }, children: [t.jsx(Skin, {}),
    t.jsxs("div", { style: { maxWidth: 560, margin: "0 auto", padding: "calc(14px + env(safe-area-inset-top)) 18px calc(22px + env(safe-area-inset-bottom))" }, children: [
      t.jsx("div", { style: { display: "flex", justifyContent: "flex-end" }, children: t.jsx("button", { type: "button", "data-ow": "pay-now-close", "aria-label": T("Close", "Cerrar"), onClick: onClose, className: "ow-tap", style: { width: 46, height: 46, borderRadius: "50%", border: 0, background: "rgba(128,128,128,.16)", color: "inherit", display: "grid", placeItems: "center" }, children: t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }) }) }),
      t.jsx("p", { style: { fontSize: 15, fontWeight: 700, opacity: 0.75 }, children: T("{n} accepted your ride", "{n} aceptó su viaje").replace("{n}", n) }),
      t.jsx("h2", { id: "ow-pay-now-t", "data-ow": "pay-now-title", style: { marginTop: 2, fontSize: 32, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-.02em" }, children: t.jsx(Fit, { b: T("Pay {a}", "Pague {a}").replace("{a}", money(base)), size: 32, min: 18 }) }),
      t.jsx("p", { "data-ow": "pay-now-why", style: { marginTop: 8, fontSize: 15, fontWeight: 600, lineHeight: 1.35, opacity: 0.8 }, children: T("{n} sets off as soon as it is paid.", "{n} sale apenas esté pagado.").replace("{n}", n) + " " + letGo(r, T) }),
      t.jsxs("div", { style: { display: "grid", gap: 12, marginTop: 18 }, children: [
        row("CARD", T("Card", "Tarjeta"), T("Credit or debit", "Crédito o débito")), row("NEQUI", "Nequi", T("You approve it in your Nequi app", "Lo aprueba en su app Nequi")), row("PSE", T("Bank transfer (PSE)", "Transferencia (PSE)"), T("Any Colombian bank", "Cualquier banco de Colombia"))] })] })] }), document.body);
}
/* mx58 (Lee, 26 Dec 2026, 2:00 a.m.: "all the payment stuff should be resolved before"): the passenger is asked to pay as soon as the driver has accepted.
   The pay screen opens by itself once per ride; closed without paying, "Pay now" with the amount stays at the top of the ride until it is paid. */
let DUE = null; const DS = new Set(), dsub = (f) => { DS.add(f); return () => DS.delete(f); }, setDue = (x) => { if ((DUE && DUE.k) === (x && x.k)) { if (DUE && x) { DUE.open = x.open; DUE.n = x.n; } return; } DUE = x; DS.forEach((f) => f()); };
const asked = (id, w) => { const k = "ow-pay-asked:" + id; try { if (w) localStorage.setItem(k, "1"); return !!localStorage.getItem(k); } catch { return !!w; } };
export function PayTop({ ride: r, lang: l }) {
  const T = (a, b) => tr(l, a, b), d = R.useSyncExternalStore(dsub, () => DUE); if (!d || !r || d.id !== r.id) return null;
  return t.jsxs("div", { "data-ow": "pay-top", style: { margin: "14px 0 4px" }, children: [
    t.jsx("button", { type: "button", "data-ow": "pay-top-go", onClick: () => d.open(), className: "btn-primary w-full", style: { minHeight: 54, fontSize: 17 }, children: T("Pay {a} now", "Pagar {a} ahora").replace("{a}", d.amt) }),
    t.jsx("p", { style: { marginTop: 6, fontSize: 13.5, fontWeight: 600, opacity: 0.75, textAlign: "center", lineHeight: 1.3 }, children: T("Your driver sets off as soon as it is paid.", "Su conductor sale apenas esté pagado.") + " " + letGo(r, T) })] });
}
/* What the passenger's money card shows, and the screen behind it. Only a booked ride that is not paid yet has something to pay. */
export function PayNow({ ride: r, lang: l, money, other, canApp, busy, sheet, onMethod }) {
  const T = (a, b) => tr(l, a, b), n = first(other, T("your driver", "su conductor")), [open, setOpen] = R.useState(!1), go = R.useRef(null), amt0 = money(Number(r.agreed_amount) || 0);
  const paid = (r.payment_rail === "wompi" || r.payment_rail === "card") && r.payment_status === "paid", pre = !!canApp && r.status === "booked" && !paid;
  go.current = () => setOpen(!0);
  R.useEffect(() => { if (!pre) return; const k = r.id + "|" + amt0; setDue({ k, id: r.id, amt: amt0, n, open: () => go.current && go.current() }); return () => { DUE && DUE.k === k && setDue(null); }; }, [pre, r.id, amt0]);
  R.useEffect(() => { if (!pre || sheet || asked(r.id)) return; const z = setTimeout(() => { asked(r.id, 1); setOpen(!0); }, 900); return () => clearTimeout(z); }, [pre, r.id, !!sheet]);
  if (!pre) return null;
  return t.jsxs("div", { "data-ow": "pay-card", "data-state": "due", children: [
    t.jsx("button", { type: "button", "data-ow": "pay-open", disabled: busy, onClick: () => setOpen(!0), className: "btn-primary w-full disabled:opacity-50", style: { minHeight: 52, fontSize: 16.5 }, children: T("Pay now", "Pagar ahora") }),
    open && !sheet ? t.jsx(Screen, { ride: r, lang: l, money, other, busy, onMethod: (m) => { setOpen(!0); onMethod(m); }, onClose: () => setOpen(!1) }) : null] });
}
/* The driver's words after the ride: paid in the app, refunded, or (only a ride booked before 26 Dec 2026, 2 p.m.) not paid in the app. */
export function DriverPaid({ ride: r, lang: l, other, daily }) {
  const T = (a, b) => tr(l, a, b), pay = usePayState(r), app = r.payment_rail === "wompi" || r.payment_rail === "card", st = app && r.payment_status === "paid" ? "app" : r.payment_status === "refunded" ? "refunded" : pay ? (pay.word === "direct" ? "direct" : "none") : null;
  if (!st) return t.jsx("div", { "data-ow": "driver-paid", "data-state": "", style: { minHeight: 58 } });
  const big = st === "app" ? T("Paid in the app", "Pagado en la app") : st === "refunded" ? T("Refunded to the passenger", "Reembolsado al pasajero") : T("Not paid in the app", "Sin pago en la app");
  const small = st === "app" ? (r.payout_status === "transferred" ? T("Sent to your account.", "Enviado a su cuenta.") : daily ? T("Your share arrives tomorrow at 5 a.m.", "Su parte llega mañana a las 5 a. m.") : T("Your share is on its way to your payout account.", "Su parte va en camino a su cuenta de cobro."))
    : st === "refunded" ? "" : st === "direct" ? T("You confirmed you were paid.", "Usted confirmó que le pagaron.") : T("This ride was booked before every ride had to be paid in the app.", "Este viaje se reservó antes de que todo viaje se pagara en la app.");
  return t.jsxs("div", { "data-ow": "driver-paid", "data-state": st, role: "status", style: { marginTop: 12, padding: "12px 14px", borderRadius: 16, background: st === "app" ? "rgba(20,184,166,.15)" : "rgba(128,128,128,.15)" }, children: [
    t.jsx("p", { style: { fontSize: 21, fontWeight: 800, lineHeight: 1.2 }, children: big }), small ? t.jsx("p", { "data-ow": "driver-paid-small", style: { marginTop: 3, fontSize: 14, fontWeight: 600, opacity: 0.8, lineHeight: 1.3 }, children: small }) : null] });
}
/* or16: the driver's one line before and during the ride: whether it is paid. */
export function DriverPayLine({ ride: r, lang: l, other, money }) {
  const T = (a, b) => tr(l, a, b), n = first(other, T("Your passenger", "Su pasajero"));
  if (r.currency !== "COP" || (r.status !== "booked" && r.status !== "in_progress")) return null;
  const paid = (r.payment_rail === "wompi" || r.payment_rail === "card") && r.payment_status === "paid", going = r.payment_status === "checkout";
  if (!paid && r.status !== "booked") return null;
  const mine = Number(r.driver_amount), all = Number(r.agreed_amount), share = money && mine > 0 && mine < all ? " " + T("You receive {b} of the {a}.", "Usted recibe {b} de los {a}.").replace("{b}", money(mine)).replace("{a}", money(all)) : "";
  const txt = paid ? T("{n} paid in the app.", "{n} ya pagó en la app.") + share : going ? T("{n} is paying in the app now.", "{n} está pagando en la app.") + share : T("{n} has not paid yet. Leave once it is paid.", "{n} aún no ha pagado. Salga cuando esté pagado.") + share;
  return t.jsxs("p", { "data-ow": "driver-pay-line", "data-state": paid ? "paid" : going ? "going" : "app", role: "status", style: { display: "flex", alignItems: "center", gap: 8, marginTop: 6, padding: "8px 12px", borderRadius: 12, fontSize: 14.5, fontWeight: 800, lineHeight: 1.3, background: paid ? "rgba(20,184,166,.16)" : "rgba(255,207,51,.3)" }, children: [
    t.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 10, height: 10, borderRadius: "50%", background: paid ? "#0F766E" : "#D97706" } }), t.jsx("span", { children: txt.replace("{n}", n) })] });
}
