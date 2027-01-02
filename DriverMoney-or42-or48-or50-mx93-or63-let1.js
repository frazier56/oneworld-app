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
    /* or42 (Max, 27 Dec 9:08 AM): the READ is shared too. owMoneyReadAll lives in the History file: same call, same 15 s limit per page, same page limit.
       It answers only when every page has arrived; one failed or slow page means no amounts here, and History shows no totals in that state either. */
    (async () => { const H = await wait(import("./History-mx50-mx51-mx53-or41-or42-or48-or50-mx93.js"), 15e3); const d = await H.owMoneyReadAll();
      const daily = await wait(SB.rpc("my_payout_daily", { p_source: "oneride" }), 8e3).then((r) => (r && !r.error && typeof r.data === "boolean" ? r.data : null), () => null);
      return { v: H.owDriverTotals(d), Big: H.owMoneyBig, days: H.owDriverDays ? H.owDriverDays(d, 7) : null, daily }; })()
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
    : st && !st.v.n ? t.jsx("p", { "data-ow": "dm-empty", className: "ow-dash-card", style: { padding: "13px 14px", fontSize: 14.5, lineHeight: 1.35 }, children: [t.jsx("b", { children: T("No drives yet.", "Todavía no tiene viajes como conductor.") }), " ", T("What you earn and when it reaches you will be here.", "Aquí verá lo que gana y cuándo le llega.")] })
    : t.jsxs(R.Fragment, { children: [
      t.jsx("div", { className: "ow-dash-card", "data-ow": "dm-card", style: { overflow: "hidden" }, children: [
        Box("today", T("Earned today", "Ganado hoy"), st && st.v.today, 0), Box("due", T("Pending", "Pendiente"), st && st.v.due, 1), Box("sent", T("Sent to my account", "Enviado a mi cuenta"), st && st.v.sent, 2)] }),
      (() => { /* mx93: last 7 days */
        const days = st && st.days; if (!days) return null;
        const cs = [...new Set(days.flatMap((x) => Object.keys(x.m || {})))].sort(), c = cs.includes("COP") ? "COP" : cs[0]; if (!c) return null;
        const vals = days.map((x) => Number((x.m || {})[c]) || 0), max = Math.max(...vals), tot = vals.reduce((a, b) => a + b, 0); if (!(max > 0)) return null;
        const wd = (x, i) => (i === days.length - 1 ? T("Today", "Hoy") : new Date(x.t + 432e5).toLocaleDateString(T("en-US", "es-CO"), { weekday: "short" }).replace(".", ""));
        return t.jsxs("div", { "data-ow": "dm-chart", className: "ow-dash-card", style: { marginTop: 10, padding: "12px 14px 10px" }, children: [
          t.jsxs("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, margin: "0 0 10px" }, children: [
            t.jsx("p", { style: { fontSize: 14, fontWeight: 800, margin: 0 }, children: T("Last 7 days", "Últimos 7 días") }),
            t.jsx("p", { "data-ow": "dm-week", style: { fontSize: 15, fontWeight: 800, margin: 0, textAlign: "right" }, children: st.Big({ [c]: tot }) })] }),
          t.jsx("div", { role: "img", "aria-label": T("Money earned on each of the last 7 days", "Dinero ganado en cada uno de los últimos 7 días"), style: { display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, alignItems: "end", height: 84 }, children: days.map((x, i) => t.jsx("div", { "data-ow": "dm-bar", "data-v": String(vals[i]), style: { height: vals[i] > 0 ? Math.max(6, Math.round((vals[i] / max) * 84)) : 3, borderRadius: "8px 8px 3px 3px", background: vals[i] > 0 && i === days.length - 1 ? "linear-gradient(180deg,#14B8A6,#0F766E)" : vals[i] > 0 ? "rgba(20,184,166,.45)" : "rgba(128,134,146,.3)" } }, i)) }),
          t.jsx("div", { "aria-hidden": !0, style: { display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, marginTop: 6 }, children: days.map((x, i) => t.jsx("span", { style: { display: "flex", justifyContent: i === days.length - 1 ? "flex-end" : "center", minWidth: 0, fontSize: 11.5, lineHeight: 1.2, fontWeight: i === days.length - 1 ? 800 : 600, opacity: i === days.length - 1 ? 1 : 0.7, whiteSpace: "nowrap" }, children: t.jsx("b", { "data-ow": "dm-lab", style: { fontWeight: "inherit" }, children: wd(x, i) }) }, i)) })] }); })(),
      (() => { /* mx93: when pending money is sent */
        if (!st || st.daily == null) return null; const due = st.v.due || {}; if (!Object.keys(due).some((k) => Number(due[k]) > 0)) return null;
        let h = 12; try { h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", hour: "numeric", hour12: !1 }).format(new Date())) % 24; } catch {}
        const when = st.daily ? (h < 20 ? T("Pending money from rides paid in the app is sent to your payout account today at 8:00 p.m., Colombia time.", "El dinero pendiente de viajes pagados en la app sale a su cuenta de cobro hoy a las 8:00 p. m., hora de Colombia.") : T("Pending money from rides paid in the app is sent to your payout account tomorrow at 8:00 p.m., Colombia time.", "El dinero pendiente de viajes pagados en la app sale a su cuenta de cobro mañana a las 8:00 p. m., hora de Colombia."))
          : T("Pending money from rides paid in the app is sent to your payout account within minutes of the ride closing.", "El dinero pendiente de viajes pagados en la app sale a su cuenta de cobro a los pocos minutos de cerrarse el viaje.");
        return t.jsxs("div", { "data-ow": "dm-when", className: "ow-dash-card", style: { marginTop: 10, padding: "11px 14px" }, children: [
          t.jsx("p", { style: { fontSize: 14, fontWeight: 700, lineHeight: 1.35, margin: 0 }, children: when }),
          t.jsx(Link, { to: path("oneride", "/payout"), "data-ow": "dm-when-change", className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 14, fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 4 }, children: st.daily ? T("Get paid right away instead", "Prefiero que me paguen de una vez") : T("Get paid once a day instead", "Prefiero que me paguen una vez al día") })] }); })(),
      t.jsx("p", { "data-ow": "dm-note", style: { margin: "8px 4px 0", fontSize: 13.5, lineHeight: 1.35, opacity: 0.8 }, children: T("Pending is money from finished rides that has not reached you yet, or rides nobody marked as paid.", "Pendiente es dinero de viajes terminados que aún no le llega, o de viajes que nadie marcó como pagados.") }),
      t.jsx(Link, { to: path("oneride", "/history"), "data-ow": "dm-all", className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, margin: "0 4px", fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4 }, children: T("Each ride's money", "El dinero de cada viaje") })] })] });
}
