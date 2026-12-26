/* or7 (Lee, 26 Dec 2026): a tip saved during or after a ride shows on both phones, with the total, and says how it is paid. */
import { a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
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
  const base = Number(r.agreed_amount), sum = Number.isFinite(base) && base > 0 && tip.currency === r.currency ? base + Number(tip.amount) : null, over = r.status === "completed", n = String(other || "").trim().split(/\s+/)[0] || (isRider ? T("your driver", "su conductor") : T("your passenger", "su pasajero"));
  /* or10 (Max, OR7 tip hold): the words follow what really happened to the tip. Nothing charges a tip in the app yet, so an unpaid tip is always given directly. */
  const how = tip.paid ? T("Paid in the app.", "Pagada en la app.") : isRider ? T("You give it to {n} directly.", "Se la da directamente a {n}.").replace("{n}", n) : T("{n} gives it to you directly.", "{n} se la da directamente.").replace("{n}", n);
  return t.jsxs("div", { "data-ow": "ride-tip-line", role: "status", style: { marginTop: big ? 10 : 8, padding: "10px 12px", borderRadius: 14, background: "rgba(20,184,166,.13)", textAlign: "left" }, children: [
    t.jsxs("p", { style: { display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14.5, fontWeight: 800 }, children: [t.jsx("span", { children: isRider ? (over ? T("Your tip", "Su propina") : T("Tip saved", "Propina guardada")) : T("Tip from {n}", "Propina de {n}").replace("{n}", n) }), t.jsx("span", { style: { whiteSpace: "nowrap" }, children: money(tip.amount) })] }),
    sum != null ? t.jsxs("p", { style: { display: "flex", justifyContent: "space-between", gap: 12, marginTop: 3, fontSize: 14.5, fontWeight: 800 }, children: [t.jsx("span", { children: T("Total with tip", "Total con propina") }), t.jsx("span", { "data-ow": "ride-tip-total", style: { whiteSpace: "nowrap" }, children: money(sum) })] }) : null,
    t.jsx("p", { style: { marginTop: 3, fontSize: 13, fontWeight: 600, opacity: 0.75, lineHeight: 1.3 }, children: how })] });
}
