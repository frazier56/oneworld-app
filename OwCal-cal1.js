import { a as R, j as e, W as s, s as sb, L as Link, y as lnk } from "./index-DpAwH6VP.js";
/* cal1 (Lee, 23 Dec 19:54): the driver's booked rides on a calendar, and two reminders. The server keeps the time around each ride free. */
const TZ = "America/Bogota",
  loc = (a) => (a === "en" ? "en-US" : "es-CO"),
  dk = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ }),
  hm = (a, d) => new Date(d).toLocaleTimeString(loc(a), { timeZone: TZ, hour: "numeric", minute: "2-digit" }),
  cap = (t) => t[0].toUpperCase() + t.slice(1),
  first = (x) => String(x || "").split(",")[0],
  day = (a, k, o) => new Date(k + "T12:00:00-05:00").toLocaleDateString(loc(a), { timeZone: TZ, ...o }),
  OPT = [1440, 120, 60, 30, 15],
  mt = (a, m) => (m === 1440 ? s(a, "1 day", "1 día") : m === 120 ? s(a, "2 hours", "2 horas") : m === 60 ? s(a, "1 hour", "1 hora") : m + s(a, " min", " min"));
const Ic = ({ size = 22 }) => e.jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flex: "0 0 auto" }, children: e.jsx("path", { d: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" }) });
function Sheet({ a, d, load, onClose }) {
  const today = dk(Date.now()),
    by = {};
  d.rides.forEach((r) => (by[dk(r.at)] = by[dk(r.at)] || []).push(r));
  const [ym, setYm] = R.useState(today.slice(0, 7)),
    [sel, setSel] = R.useState(null),
    [rem, setRem] = R.useState(d.reminders),
    [er, setEr] = R.useState(!1),
    box = R.useRef(null),
    seq = R.useRef(0);
  R.useEffect(() => {
    const was = document.activeElement,
      ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current && box.current.focus();
    const k = (v) => {
      if (v.key === "Escape") onClose();
      if (v.key === "Tab" && box.current) {
        const l = [...box.current.querySelectorAll("button:not([disabled]),a[href]")], x = l[0], z = l[l.length - 1];
        if (v.shiftKey && (document.activeElement === x || document.activeElement === box.current)) { v.preventDefault(); z.focus(); }
        else if (!v.shiftKey && document.activeElement === z) { v.preventDefault(); x.focus(); }
      }
    };
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = ov;
      was && was.focus && was.isConnected && was.focus();
    };
  }, []);
  const [y, m] = ym.split("-").map(Number),
    lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + (a === "en" ? 0 : 6)) % 7,
    n = new Date(Date.UTC(y, m, 0)).getUTCDate(),
    go = (q) => { const t = new Date(Date.UTC(y, m - 1 + q, 1)); setYm(t.toISOString().slice(0, 7)); setSel(null); },
    heads = a === "en" ? ["S", "M", "T", "W", "T", "F", "S"] : ["L", "M", "M", "J", "V", "S", "D"],
    keys = (sel ? [sel] : Object.keys(by).sort()),
    pick = async (x) => {
      const was = rem, nx = x === null ? [] : rem.includes(x) ? rem.filter((q) => q !== x) : [...rem, x].slice(-2);
      const my = ++seq.current;
      setRem(nx); setEr(!1);
      let r;
      try { r = await sb.rpc("ride_driver_reminders_set", { p_mins: nx }); } catch { r = { error: 1 }; }
      if (my !== seq.current) return;
      if (!r || r.error) { setRem(was); setEr(!0); } else load(!0);
    },
    chip = (on, t, f, k) => e.jsx("button", { type: "button", "aria-pressed": on, "data-ow": "cal-rem-" + k, onClick: f, style: { minHeight: 44, borderRadius: 14, padding: "0 14px", border: 0, fontSize: 14.5, fontWeight: 700, whiteSpace: "nowrap", color: on ? "#fff" : "inherit", background: on ? "linear-gradient(110deg,#0a5f58,#0e8177)" : "rgba(128,128,128,.14)" }, children: t }, k),
    arr = (q, t, p, k) => e.jsx("button", { type: "button", "aria-label": t, "data-ow": k, onClick: () => go(q), style: { width: 44, height: 44, padding: 0, border: 0, borderRadius: 14, background: "rgba(128,128,128,.14)", display: "grid", placeItems: "center" }, children: e.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: e.jsx("path", { d: p }) }) });
  return e.jsx("div", { style: { position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, onClick: (v) => v.target === v.currentTarget && onClose(), children: e.jsxs("section", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": s(a, "My calendar", "Mi calendario"), "data-ow": "cal-sheet", className: "card", style: { width: "100%", maxWidth: 520, maxHeight: "92%", overflowY: "auto", margin: 0, borderRadius: "24px 24px 0 0", padding: "16px 18px calc(18px + var(--ow-sab,env(safe-area-inset-bottom)))", outline: "none" }, children: [
    e.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [e.jsx("h2", { style: { fontSize: 20, fontWeight: 800 }, children: s(a, "My calendar", "Mi calendario") }), e.jsx("button", { type: "button", "aria-label": s(a, "Close", "Cerrar"), "data-ow": "cal-close", onClick: onClose, style: { width: 44, height: 44, marginRight: -6, padding: 0, border: 0, background: "none", fontSize: 26 }, children: "×" })] }),
    e.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 }, children: [arr(-1, s(a, "Previous month", "Mes anterior"), "M15 5l-7 7 7 7", "cal-prev"), e.jsx("p", { "aria-live": "polite", style: { fontSize: 16, fontWeight: 800 }, children: cap(day(a, ym + "-15", { month: "long", year: "numeric" })) }), arr(1, s(a, "Next month", "Mes siguiente"), "M9 5l7 7-7 7", "cal-next")] }),
    e.jsxs("div", { "data-ow": "cal-grid", style: { display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", rowGap: 2, marginTop: 8 }, children: [
      ...heads.map((h, i) => e.jsx("span", { "aria-hidden": "true", style: { textAlign: "center", fontSize: 12, fontWeight: 700, opacity: 0.6, padding: "4px 0" }, children: h }, "h" + i)),
      ...Array.from({ length: lead }, (_, i) => e.jsx("span", {}, "b" + i)),
      ...Array.from({ length: n }, (_, i) => {
        const k = ym + "-" + String(i + 1).padStart(2, "0"), c = (by[k] || []).length, on = sel === k;
        return e.jsx("button", { type: "button", disabled: !c, "aria-pressed": on, "data-day": k, "aria-label": day(a, k, { weekday: "long", day: "numeric", month: "long" }) + (c ? ", " + c + (c === 1 ? s(a, " ride", " viaje") : s(a, " rides", " viajes")) : ""), onClick: () => setSel(on ? null : k), style: { minHeight: 44, padding: 0, border: 0, background: "none", color: "inherit", display: "grid", placeItems: "center" }, children: e.jsxs("span", { style: { position: "relative", width: 38, height: 38, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 15, fontWeight: c || k === today ? 800 : 500, color: c ? "#fff" : "inherit", background: c ? "linear-gradient(110deg,#0a5f58,#0e8177)" : "none", boxShadow: on ? "0 0 0 2px var(--ow-surface-1,#fff),0 0 0 4px #0e8177" : k === today && !c ? "inset 0 0 0 2px rgba(128,134,146,.6)" : "none", opacity: k < today && !c ? 0.45 : 1 }, children: [i + 1, c > 1 ? e.jsx("span", { "aria-hidden": "true", style: { position: "absolute", top: -3, right: -3, minWidth: 17, height: 17, borderRadius: 99, background: "#0B0F1A", color: "#fff", fontSize: 10.5, fontWeight: 800, display: "grid", placeItems: "center" }, children: c }) : null] }) }, k);
      }),
    ] }),
    e.jsx("div", { "data-ow": "cal-list", style: { marginTop: 14 }, children: d.rides.length === 0 ? e.jsx("p", { className: "text-[14.5px]", style: { opacity: 0.75 }, children: s(a, "No rides booked yet. They show here when you accept them.", "Aún no tiene viajes reservados. Aparecen aquí cuando los acepta.") }) : keys.map((k) => e.jsxs("div", { style: { marginTop: 10 }, children: [
      e.jsx("h3", { style: { fontSize: 14.5, fontWeight: 800 }, children: cap(day(a, k, { weekday: "long", day: "numeric", month: "long" })) }),
      ...(by[k] || []).map((r) => e.jsxs(Link, { to: lnk("oneride", "/r/" + r.id), onClick: onClose, "data-ow": "cal-ride", className: "ow-tap", style: { display: "flex", gap: 12, alignItems: "center", minHeight: 56, marginTop: 6, padding: "8px 12px", borderRadius: 16, background: "rgba(20,184,166,.13)" }, children: [e.jsxs("span", { style: { flex: "0 0 auto", fontWeight: 800, fontSize: 14.5, whiteSpace: "nowrap" }, children: [hm(a, r.at), e.jsx("span", { style: { display: "block", fontWeight: 500, fontSize: 12.5, opacity: 0.75 }, children: s(a, "to about ", "hasta ") + hm(a, r.end) })] }), e.jsxs("span", { style: { minWidth: 0, overflowX: "auto", scrollbarWidth: "none", whiteSpace: "nowrap", fontSize: 14, lineHeight: 1.35 }, children: [e.jsx("span", { style: { display: "block", fontWeight: 700 }, children: first(r.from) }), e.jsx("span", { style: { display: "block" }, children: "→ " + first(r.to) })] })] }, r.id)),
    ] }, k)) }),
    e.jsx("h3", { style: { fontSize: 16, fontWeight: 800, marginTop: 20 }, children: s(a, "Remind me before a ride", "Recordarme antes de un viaje") }),
    e.jsx("p", { className: "text-[13.5px]", style: { opacity: 0.75, marginTop: 2 }, children: s(a, "Choose up to two.", "Elija hasta dos.") }),
    e.jsxs("div", { role: "group", style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }, children: [...OPT.map((x) => chip(rem.includes(x), mt(a, x), () => void pick(x), x)), chip(!rem.length, s(a, "Off", "Ninguno"), () => void pick(null), "off")] }),
    er ? e.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: s(a, "That did not save. Try again.", "No se guardó. Intente de nuevo.") }) : null,
    e.jsx("p", { className: "text-[13px]", style: { opacity: 0.7, marginTop: 14 }, children: s(a, "Passengers can't book you while you're on a ride or driving to the next one.", "Los pasajeros no pueden reservarlo mientras está en un viaje o en camino al siguiente.") }),
  ] }) });
}
export function OwCalButton({ lang: a }) {
  const [d, setD] = R.useState(null), [op, setOp] = R.useState(!1), [er, setEr] = R.useState(!1), want = R.useRef(!1), live = R.useRef(!0);
  const load = async () => {
    let r;
    try { r = await sb.rpc("ride_driver_calendar"); } catch { r = { error: 1 }; }
    if (!live.current) return;
    if (r && !r.error && r.data && Array.isArray(r.data.rides)) { setD(r.data); setEr(!1); if (want.current) { want.current = !1; setOp(!0); } }
    else { setEr(want.current); want.current = !1; }
  };
  R.useEffect(() => {
    live.current = !0;
    void load();
    const v = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", v);
    return () => { live.current = !1; document.removeEventListener("visibilitychange", v); };
  }, []);
  const nx = d && d.rides[0];
  return e.jsxs(e.Fragment, { children: [
    e.jsxs("button", { type: "button", "data-ow": "driver-calendar", "aria-haspopup": "dialog", onClick: () => { d ? setOp(!0) : ((want.current = !0), void load()); }, className: "card ow-tap mt-3 flex w-full items-center text-left", style: { gap: 14, minHeight: 64, padding: "12px 16px" }, children: [
      e.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 auto", width: 40, height: 40, borderRadius: 14, display: "grid", placeItems: "center", color: "#fff", background: "linear-gradient(135deg,#0a5f58,#0e8177)" }, children: e.jsx(Ic, {}) }),
      e.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [e.jsx("span", { className: "block text-[16px] font-extrabold leading-tight", children: s(a, "My calendar", "Mi calendario") }), e.jsx("span", { "data-ow": "driver-calendar-next", className: "mt-0.5 block text-[13.5px] leading-snug", style: { opacity: 0.8 }, children: er ? s(a, "It did not load. Tap to try again.", "No cargó. Toque para intentar de nuevo.") : !d ? "\u00a0" : nx ? s(a, "Next: ", "Próximo: ") + day(a, dk(nx.at), { weekday: "short", day: "numeric", month: "short" }) + ", " + hm(a, nx.at) : s(a, "No rides booked", "Sin viajes reservados") })] }),
      d && d.rides.length ? e.jsx("span", { style: { flex: "0 0 auto", minWidth: 28, height: 28, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800, background: "rgba(20,184,166,.2)" }, children: d.rides.length }) : null,
    ] }),
    op && d ? e.jsx(Sheet, { a, d, load, onClose: () => setOp(!1) }) : null,
  ] });
}
