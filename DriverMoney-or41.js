/* or41 (Lee, 26 Dec 2026: "money made today, money transferred to the account, money pending"; Orchestrator 27 Dec 8:29 AM):
   three blocks on the driver's own page: Earned today, Pending, Sent to my account. MONEY, never a percent.
   The numbers are made by the SAME function the Ride history page uses (owDriverTotals in the History file, fed by the same server read ride_my_money_page),
   so the two screens can never differ. Nothing is guessed: while it loads the blocks are grey; if the read fails there is one line with Try again and NO numbers.
   A slow line (15 s per page) counts as failed. Reload reads again. Nothing is stored on the phone. Screen only: no payment code. */
import { a as R, j as t, W as tr, s as SB, L as Link, y as path } from "./index-DpAwH6VP.js";
const wait = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).then((r) => { clearTimeout(z); return r; }, (e) => { clearTimeout(z); throw e; }); };
export function OwDriverMoney({ lang: l, uid }) {
  const T = (a, b) => tr(l, a, b), [st, setSt] = R.useState(void 0), seq = R.useRef(0);
  const load = () => { const q = ++seq.current; setSt(void 0);
    (async () => { const H = await wait(import("./History-mx50-mx51-mx53-or41.js"), 15e3); let all = [], first = null, c = null;
      for (let k = 0; k < 20; k++) { const r = await wait(SB.rpc("ride_my_money_page", { p_limit: 500, p_at: c ? c.at : null, p_id: c ? c.id : null }), 15e3);
        if (r.error || !r.data || !Array.isArray(r.data.rides)) throw new Error("read"); first = first || r.data; all = all.concat(r.data.rides); c = r.data.next || null; if (!c) break; }
      if (c) throw new Error("too many");
      return { v: H.owDriverTotals({ now: first.now, day: first.day, rides: all }), Big: H.owMoneyBig }; })()
      .then((x) => { q === seq.current && setSt(x); }, () => { q === seq.current && setSt(null); }); };
  R.useEffect(() => { if (uid) load(); return () => { seq.current++; }; }, [uid]);
  if (!uid) return null;
  /* one card, three rows: name on the left, money on the right. Same shape at every width; a long amount never leaves the card. */
  const Box = (k, a, m, i) => t.jsxs("div", { "data-ow": "dm-" + k, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 54, padding: "9px 14px", borderTop: i ? "1px solid rgba(128,128,128,.2)" : 0 }, children: [
    t.jsx("p", { style: { flex: "1 1 0", minWidth: 0, fontSize: 15, fontWeight: 600, lineHeight: 1.25 }, children: a }),
    st ? t.jsx("p", { "data-ow": "dm-amt", style: { flex: "none", maxWidth: "62%", textAlign: "right", fontSize: 18, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.25 }, children: st.Big(m) }) : t.jsx("div", { className: "ow-shimmer", "aria-hidden": !0, style: { flex: "none", width: 96, height: 22, borderRadius: 8 } })] });
  return t.jsxs("section", { "data-ow": "driver-money", "aria-busy": st === void 0, style: { marginTop: 12 }, children: [
    t.jsx("h2", { style: { margin: "0 4px 8px", fontSize: 15, fontWeight: 800 }, children: T("Your money", "Su dinero") }),
    st === null ? t.jsxs("div", { role: "alert", "data-ow": "dm-fail", className: "ow-dash-card", style: { padding: "12px 14px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 12px" }, children: [
      t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, flex: "1 1 9em" }, children: T("Your money didn't load.", "Su dinero no cargó.") }),
      t.jsx("button", { type: "button", "data-ow": "dm-retry", onClick: load, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[14px] font-bold", children: T("Try again", "Intentar de nuevo") })] })
    : t.jsxs(R.Fragment, { children: [
      t.jsx("div", { className: "ow-dash-card", "data-ow": "dm-card", style: { overflow: "hidden" }, children: [
        Box("today", T("Earned today", "Ganado hoy"), st && st.v.today, 0), Box("due", T("Pending", "Pendiente"), st && st.v.due, 1), Box("sent", T("Sent to my account", "Enviado a mi cuenta"), st && st.v.sent, 2)] }),
      t.jsx("p", { "data-ow": "dm-note", style: { margin: "8px 4px 0", fontSize: 13.5, lineHeight: 1.35, opacity: 0.8 }, children: T("Pending is money from finished rides that has not reached you yet, or rides nobody marked as paid.", "Pendiente es dinero de viajes terminados que aún no le llega, o de viajes que nadie marcó como pagados.") }),
      t.jsx(Link, { to: path("oneride", "/history"), "data-ow": "dm-all", className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, margin: "0 4px", fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4 }, children: T("Each ride's money", "El dinero de cada viaje") })] })] });
}
