/* or7 (Lee, 26 Dec 2026): a tip saved during or after a ride shows on both phones. mx74: one tip, saved once and changeable; its line always stays on one row inside its box. */
import { a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
/* mx74 (Lee, 26 Dec 2026: "they fall outside the box … on one line but still be in the box"): a label on the left, an amount on the right, one row.
   The dollars are lighter than the pesos. When the row is wider than its box (small phone, large text) the letters shrink until it fits. */
export function Fit({ a, b, size = 14.5, min = 9, ow, style }) {
  const p = R.useRef(null), k = String(a || "") + "|" + String(b || ""), [x, y] = String(b || "").split(/\s*≈\s*/);
  R.useLayoutEffect(() => {
    const e = p.current; if (!e) return; let w = -1, on = !0;
    const go = (f) => { if (!on || (!f && e.clientWidth === w)) return; w = e.clientWidth; e.style.fontSize = size + "px"; const yE = e.querySelector("[data-fit-y]"); if (yE) { yE.style.display = ""; yE.style.textAlign = ""; e.style.whiteSpace = "nowrap"; }
      const sum = () => [...e.children].reduce((s, c) => s + c.getBoundingClientRect().width, 0) + (a ? 12 : 0); let need = sum();
      /* or25: before any letter shrinks, the dollar part drops to its own line under the amount */
      if (w > 0 && need > w && yE) { yE.style.display = "block"; yE.style.textAlign = "right"; need = sum(); }
      if (w > 0 && need > w) e.style.fontSize = Math.max(min, Math.floor((size * w * 10) / need) / 10 - 0.1) + "px"; };
    go(!0); const o = window.ResizeObserver ? new ResizeObserver(() => go()) : null; o && o.observe(e); document.fonts && document.fonts.ready && document.fonts.ready.then(() => go(!0));
    return () => { on = !1; o && o.disconnect(); };
  }, [k, size]);
  return t.jsxs("span", { ref: p, "data-ow": ow, "data-fit": "1", style: { display: "flex", justifyContent: a ? "space-between" : "inherit", alignItems: "baseline", width: "100%", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", fontSize: size, ...style }, children: [
    a ? t.jsx("span", { style: { flex: "none", fontWeight: 700 }, children: a }) : null,
    t.jsxs("span", { style: { flex: "none", fontWeight: 800 }, children: [x, y ? t.jsx("span", { "data-fit-y": "1", style: { fontWeight: 600, opacity: 0.7, fontSize: "0.88em" }, children: " ≈ " + y }) : null] })] });
}
export function useRideTip(r) {
  const [v, set] = R.useState(null), id = r && r.id, fresh = r && (r.status === "booked" || r.status === "in_progress" || (r.status === "completed" && Date.now() - new Date(r.completed_at || r.updated_at || Date.now()).getTime() < 864e5));
  R.useEffect(() => {
    if (!id || !r.booked_driver_id) return void set(null); let on = !0, busy = !1;
    const ask = () => { if (busy || document.visibilityState !== "visible") return; busy = !0; Promise.resolve(SB.rpc("ride_tip_shown", { p_ride: id })).then((x) => { busy = !1; on && x && !x.error && x.data && set({ ...x.data, id }); }, () => { busy = !1; }); };
    ask(); if (!fresh) return () => { on = !1; };
    const iv = setInterval(ask, 6e3); document.addEventListener("visibilitychange", ask); window.addEventListener("ow-tip-saved", ask);
    return () => { on = !1; clearInterval(iv); document.removeEventListener("visibilitychange", ask); window.removeEventListener("ow-tip-saved", ask); };
  }, [id, fresh, r && r.booked_driver_id]);
  return v && v.id === id && v.amount > 0 ? v : null;
}
export function TipLine({ ride: r, isRider, other, money, lang: l, big }) {
  const tip = useRideTip(r), T = (a, b) => tr(l, a, b);
  if (!tip) return null;
  const base = Number(r.agreed_amount), sum = Number.isFinite(base) && base > 0 && tip.currency === r.currency ? base + Number(tip.amount) : null, n = String(other || "").trim().split(/\s+/)[0] || (isRider ? T("your driver", "su conductor") : T("your passenger", "su pasajero"));
  /* The words follow what really happened to the tip. Nothing charges a tip in the app yet, so an unpaid tip says so. */
  const how = tip.paid ? T("Paid in the app.", "Pagada en la app.") : T("Saved. Not charged yet.", "Guardada. Aún no se cobra.");
  return t.jsxs("div", { "data-ow": "ride-tip-line", role: "status", style: { marginTop: big ? 10 : 8, padding: "10px 12px", borderRadius: 14, background: "rgba(20,184,166,.13)", textAlign: "left" }, children: [
    t.jsx(Fit, { a: isRider ? T("Your tip", "Su propina") : T("Tip from {n}", "Propina de {n}").replace("{n}", n), b: money(tip.amount) }),
    sum != null ? t.jsx(Fit, { a: T("Total with tip", "Total con propina"), b: money(sum), ow: "ride-tip-total", style: { marginTop: 5 } }) : null,
    t.jsx("p", { style: { marginTop: 4, fontSize: 13, fontWeight: 600, opacity: 0.75, lineHeight: 1.3 }, children: how })] });
}
