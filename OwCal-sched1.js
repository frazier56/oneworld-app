import { a as R, j as e, W as s, s as sb, L as Link, y as lnk } from "./index-DpAwH6VP.js";
/* sched1 (Lee, 23 Dec 20:24): not a calendar grid. The next ride in one big block, the rest as a simple list under Today, Tomorrow and so on; confirm with one tap. */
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
const dn = (a, d, now) => { const k = dk(d), q = Math.round((Date.parse(k) - Date.parse(dk(now))) / 864e5); return q === 0 ? s(a, "Today", "Hoy") : q === 1 ? s(a, "Tomorrow", "Mañana") : cap(day(a, k, { weekday: "long", day: "numeric", month: "long" })); };
const left = (a, d, now) => { const m = Math.round((new Date(d) - now) / 6e4); if (m <= 0 || m >= 1440) return ""; const h = Math.floor(m / 60), n = m % 60; return s(a, "in ", "en ") + (h ? h + " h" + (n ? " " + n + " min" : "") : n + " min"); };
const TEAL = "linear-gradient(110deg,#0a5f58,#0e8177)";
const ok = async (id) => { let r; try { r = await sb.rpc("ride_confirm_ok", { p_request: id }); } catch { r = { error: 1 }; } return r && !r.error && r.data ? r.data : null; };
const state = (r, now) => { const c = r.confirm || {}; return r.status === "in_progress" ? "on" : r.arrived ? "arr" : r.on_way ? "way" : new Date(r.at) < now ? "late" : c.need ? "need" : c.ok_at ? "ok" : new Date(r.at) - now < 108e5 ? "soon" : "wait"; };
const line = (a, k) => ({ on: s(a, "Ride in progress", "Viaje en curso"), arr: s(a, "You arrived", "Usted llegó"), way: s(a, "You are on the way", "Va en camino"), late: s(a, "You are late. Go now or message your passenger.", "Va tarde. Salga ya o escriba al pasajero."), ok: s(a, "Confirmed", "Confirmado"), soon: s(a, "Tap to open. Press On the way when you leave.", "Toque para abrir. Presione En camino cuando salga."), wait: "", need: s(a, "Will you be there?", "¿Va a estar ahí?") })[k];
const Tick = () => e.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flex: "0 0 auto" }, children: e.jsx("path", { d: "M5 12.5l4.5 4.5L19 7.5" }) });
const Dot = ({ f }) => e.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 auto", width: 12, height: 12, borderRadius: f ? 3 : 99, border: "3px solid #0e8177" } });
const slide = { minWidth: 0, overflowX: "auto", scrollbarWidth: "none", whiteSpace: "nowrap" };
/* one ride as one block: when, from, to, who. The whole block opens the ride. */
function Block({ a, r, now, big, reload, onOpen }) {
  const k = state(r, now), [bz, setBz] = R.useState(!1), [er, setEr] = R.useState(!1), lf = left(a, r.at, now), ln = line(a, k), bad = k === "late";
  return e.jsxs("div", { "data-ow": big ? "next-ride" : "sched-ride", "data-state": k, style: { marginTop: big ? 0 : 8, borderRadius: 20, overflow: "hidden", background: bad ? "rgba(225,29,72,.12)" : "rgba(20,184,166,.13)" }, children: [
    e.jsxs(Link, { to: lnk("oneride", "/r/" + r.id), onClick: onOpen, className: "ow-tap", style: { display: "block", padding: big ? "14px 16px" : "12px 14px" }, children: [
      e.jsxs("span", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: "2px 10px" }, children: [e.jsx("span", { "data-ow": "sched-when", style: { whiteSpace: "nowrap",  fontSize: big ? 24 : 19, fontWeight: 900, lineHeight: 1.15 }, children: (big ? dn(a, r.at, now) + ", " : "") + hm(a, r.at) }), lf && k !== "on" ? e.jsx("span", { style: { flex: "0 0 auto", fontSize: 14, fontWeight: 800, color: "inherit", opacity: 0.8 }, children: lf }) : null] }),
      e.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10, marginTop: 10, fontSize: 16, fontWeight: 700 }, children: [e.jsx(Dot, {}), e.jsx("span", { style: slide, children: first(r.from) })] }),
      e.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10, marginTop: 6, fontSize: 16, fontWeight: 700 }, children: [e.jsx(Dot, { f: !0 }), e.jsx("span", { style: slide, children: first(r.to) })] }),
      e.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10, marginTop: 10 }, children: [
        e.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 auto", width: 32, height: 32, borderRadius: 99, overflow: "hidden", display: "grid", placeItems: "center", background: TEAL, color: "#fff", fontSize: 14, fontWeight: 800 }, children: r.photo ? e.jsx("img", { src: r.photo, alt: "", loading: "lazy", style: { width: "100%", height: "100%", objectFit: "cover" } }) : String(r.rider || "?")[0].toUpperCase() }),
        e.jsx("span", { style: { ...slide, flex: 1, fontSize: 15.5, fontWeight: 700 }, children: r.rider || s(a, "Passenger", "Pasajero") }),
        e.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flex: "0 0 auto", opacity: 0.6 }, children: e.jsx("path", { d: "M9 5l7 7-7 7" }) }),
      ] }),
      ln && k !== "need" ? e.jsxs("span", { "data-ow": "sched-state", className: bad ? "text-rose-600 dark:text-rose-300" : "", style: { display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: 15, fontWeight: 800, lineHeight: 1.3 }, children: [k === "ok" ? e.jsx(Tick, {}) : null, ln] }) : null,
    ] }),
    k === "need" ? e.jsxs("div", { style: { padding: big ? "0 16px 16px" : "0 14px 14px" }, children: [
      e.jsx("p", { style: { fontSize: 15.5, fontWeight: 800 }, children: ln }),
      e.jsx("button", { type: "button", "data-ow": "ride-confirm", disabled: bz, onClick: async () => { setBz(!0); setEr(!1); const v = await ok(r.id); if (v) await reload(); else setEr(!0); setBz(!1); }, className: "ow-tap", style: { width: "100%", minHeight: 54, marginTop: 8, border: 0, borderRadius: 16, color: "#fff", fontSize: 17.5, fontWeight: 800, background: TEAL, boxShadow: "0 8px 20px rgba(11,94,107,.28)", opacity: bz ? 0.6 : 1 }, children: bz ? s(a, "Confirming…", "Confirmando…") : s(a, "Yes, confirm", "Sí, confirmo") }),
      er ? e.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: s(a, "It did not send. Try again.", "No se envió. Intente de nuevo.") }) : null,
    ] }) : null,
  ] });
}
function Sheet({ a, d, now, load, onClose }) {
  const by = {};
  d.rides.forEach((r) => (by[dk(r.at)] = by[dk(r.at)] || []).push(r));
  const [rem, setRem] = R.useState(d.reminders), [er, setEr] = R.useState(!1), box = R.useRef(null), seq = R.useRef(0);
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
  const pick = async (x) => {
      const was = rem, nx = x === null ? [] : rem.includes(x) ? rem.filter((q) => q !== x) : [...rem, x].slice(-2);
      const my = ++seq.current;
      setRem(nx); setEr(!1);
      let r;
      try { r = await sb.rpc("ride_driver_reminders_set", { p_mins: nx }); } catch { r = { error: 1 }; }
      if (my !== seq.current) return;
      if (!r || r.error) { setRem(was); setEr(!0); } else load(!0);
    },
    chip = (on, t, f, k) => e.jsx("button", { type: "button", "aria-pressed": on, "data-ow": "cal-rem-" + k, onClick: f, style: { minHeight: 44, borderRadius: 14, padding: "0 14px", border: 0, fontSize: 14.5, fontWeight: 700, whiteSpace: "nowrap", color: on ? "#fff" : "inherit", background: on ? "linear-gradient(110deg,#0a5f58,#0e8177)" : "rgba(128,128,128,.14)" }, children: t }, k);
  return e.jsx("div", { style: { position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, onClick: (v) => v.target === v.currentTarget && onClose(), children: e.jsxs("section", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": s(a, "My rides", "Mis viajes"), "data-ow": "cal-sheet", className: "card", style: { width: "100%", maxWidth: 520, maxHeight: "92%", overflowY: "auto", margin: 0, borderRadius: "24px 24px 0 0", padding: "16px 18px calc(18px + var(--ow-sab,env(safe-area-inset-bottom)))", outline: "none" }, children: [
    e.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [e.jsx("h2", { style: { fontSize: 22, fontWeight: 800 }, children: s(a, "My rides", "Mis viajes") }), e.jsx("button", { type: "button", "aria-label": s(a, "Close", "Cerrar"), "data-ow": "cal-close", onClick: onClose, style: { width: 44, height: 44, marginRight: -6, padding: 0, border: 0, background: "none", fontSize: 26 }, children: "×" })] }),
    e.jsx("div", { "data-ow": "cal-list", children: Object.keys(by).sort().map((k) => e.jsxs("div", { style: { marginTop: 12 }, children: [
      e.jsx("h3", { style: { fontSize: 17, fontWeight: 800 }, children: dn(a, by[k][0].at, now) }),
      ...by[k].map((r) => e.jsx(Block, { a, r, now, reload: load, onOpen: onClose }, r.id)),
    ] }, k)) }),
    e.jsx("h3", { style: { fontSize: 17, fontWeight: 800, marginTop: 22 }, children: s(a, "Remind me before a ride", "Recordarme antes de un viaje") }),
    e.jsx("p", { className: "text-[14px]", style: { opacity: 0.75, marginTop: 2 }, children: s(a, "Choose up to two.", "Elija hasta dos.") }),
    e.jsxs("div", { role: "group", style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }, children: [...OPT.map((x) => chip(rem.includes(x), mt(a, x), () => void pick(x), x)), chip(!rem.length, s(a, "Off", "Ninguno"), () => void pick(null), "off")] }),
    er ? e.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: s(a, "That did not save. Try again.", "No se guardó. Intente de nuevo.") }) : null,
  ] }) });
}
/* the driver's page: the next ride, always in sight under the online switch */
export function OwCalButton({ lang: a }) {
  const [d, setD] = R.useState(null), [op, setOp] = R.useState(!1), [er, setEr] = R.useState(!1), [now, setNow] = R.useState(() => Date.now()), live = R.useRef(!0);
  const load = async () => {
    let r;
    try { r = await sb.rpc("ride_driver_calendar"); } catch { r = { error: 1 }; }
    if (!live.current) return;
    setNow(Date.now());
    if (r && !r.error && r.data && Array.isArray(r.data.rides)) { setD(r.data); setEr(!1); } else setEr(!0);
  };
  R.useEffect(() => {
    live.current = !0;
    void load();
    const v = () => document.visibilityState === "visible" && void load(), t = setInterval(v, 6e4);
    document.addEventListener("visibilitychange", v);
    return () => { live.current = !1; clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, []);
  const n = d ? d.rides.length : 0;
  return e.jsxs(e.Fragment, { children: [
    e.jsxs("section", { "data-ow": "driver-calendar", className: "card mt-3 !p-4", "aria-busy": !d && !er, children: [
      e.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 44, marginTop: -6 }, children: [e.jsx("h2", { style: { fontSize: 18, fontWeight: 800 }, children: s(a, "Next ride", "Próximo viaje") }), n ? e.jsx("button", { type: "button", "data-ow": "sched-all", "aria-haspopup": "dialog", onClick: () => setOp(!0), className: "ow-tap", style: { minHeight: 44, padding: "0 14px", marginRight: -4, border: 0, borderRadius: 14, background: "rgba(128,128,128,.14)", fontSize: 14.5, fontWeight: 800 }, children: n > 1 ? s(a, "See all ", "Ver todos ") + "(" + n + ")" : s(a, "Reminders", "Recordatorios") }) : null] }),
      d ? n ? e.jsx("div", { style: { marginTop: 8 }, children: e.jsx(Block, { a, r: d.rides[0], now, big: !0, reload: load }) }) : e.jsx("p", { "data-ow": "sched-none", style: { fontSize: 15, opacity: 0.8, lineHeight: 1.4 }, children: s(a, "No rides yet. When you accept one, it shows here.", "Aún no hay viajes. Cuando acepte uno, aparece aquí.") }) : er ? e.jsx("button", { type: "button", onClick: () => void load(), className: "ow-tap", style: { minHeight: 44, border: 0, background: "none", padding: 0, fontSize: 15, fontWeight: 700, textAlign: "left" }, children: s(a, "It did not load. Tap to try again.", "No cargó. Toque para intentar de nuevo.") }) : e.jsx("p", { style: { fontSize: 15 }, children: "\u00a0" }),
    ] }),
    op && d && n ? e.jsx(Sheet, { a, d, now, load, onClose: () => setOp(!1) }) : null,
  ] });
}
/* the booked ride's page: the passenger asks with one tap (a ready-made message goes to the chat), the driver answers with one tap */
export function OwRideConfirm({ ride: r, isRider: rd, other: nm, lang: a }) {
  const [v, setV] = R.useState(null), [bz, setBz] = R.useState(!1), [er, setEr] = R.useState(!1), live = R.useRef(!0), id = r.id, on = r.status === "booked" && !!r.booked_driver_id && !r.driver_on_way_at && !r.driver_arrived_at;
  const call = async (f) => { let q; try { q = await sb.rpc(f, { p_request: id }); } catch { q = { error: 1 }; } if (!live.current) return !1; if (q && !q.error && q.data) { setV(q.data); return !0; } return !1; };
  R.useEffect(() => { live.current = !0; if (!on) return; void call("ride_confirm_state"); const t = setInterval(() => document.visibilityState === "visible" && void call("ride_confirm_state"), 3e4); return () => { live.current = !1; clearInterval(t); }; }, [id, on]);
  if (!on || !v || (!v.stage && !(rd && v.opens_at)) || (!rd && !v.need && !v.ok_at)) return null;
  const who = String(nm || "").split(" ")[0] || (rd ? s(a, "Your driver", "Su conductor") : s(a, "Your passenger", "El pasajero")),
    act = async (f) => { setBz(!0); setEr(!1); const y = await call(f); if (live.current) { setBz(!1); y || setEr(!0); } },
    btn = (f, t, k) => e.jsx("button", { type: "button", "data-ow": k, disabled: bz, onClick: () => void act(f), className: "ow-tap", style: { width: "100%", minHeight: 52, marginTop: 10, border: 0, borderRadius: 16, color: "#fff", fontSize: 16.5, fontWeight: 800, background: TEAL, opacity: bz ? 0.6 : 1 }, children: bz ? s(a, "Sending…", "Enviando…") : t }),
    t = v.ok_at ? (rd ? who + s(a, " confirmed this ride.", " confirmó este viaje.") : s(a, "You confirmed this ride.", "Usted confirmó este viaje.")) : !rd ? (v.asked_at ? who + s(a, " asks: will you be there?", " pregunta: ¿va a estar ahí?") : s(a, "Will you be there?", "¿Va a estar ahí?")) : !v.stage ? s(a, "You can ask " + who + " to confirm from ", "Puede pedirle a " + who + " que confirme desde el ") + new Date(v.opens_at).toLocaleString(loc(a), { timeZone: TZ, weekday: "long", hour: "numeric", minute: "2-digit" }) + "." : v.asked_at ? s(a, "Asked. Waiting for " + who + " to confirm.", "Enviado. Esperando que " + who + " confirme.") : s(a, "Want to be sure?", "¿Quiere estar seguro?");
  return e.jsxs("section", { "data-ow": "ride-confirm-card", className: "card mt-3 !p-4", children: [
    e.jsxs("p", { "aria-live": "polite", style: { display: "flex", alignItems: "center", gap: 8, fontSize: 15.5, fontWeight: 800, lineHeight: 1.35 }, children: [v.ok_at ? e.jsx(Tick, {}) : null, t] }),
    rd && v.stage && v.can_ask ? btn("ride_confirm_ask", v.asked_at ? s(a, "Ask again", "Preguntar de nuevo") : s(a, "Ask to confirm", "Pedir confirmación"), "ride-confirm-ask") : null,
    !rd && v.need ? btn("ride_confirm_ok", s(a, "Yes, confirm", "Sí, confirmo"), "ride-confirm-ok") : null,
    er ? e.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: s(a, "It did not send. Try again.", "No se envió. Intente de nuevo.") }) : null,
  ] });
}
