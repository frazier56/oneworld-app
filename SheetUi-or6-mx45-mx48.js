import{Money as OWMNY}from"./ow-money-mx40.js";/* SHEET1 rider in-ride pull-up sheet. Lazy slot: loaded only for a rider on a booked or in-progress ride.
   Collapsed: "Drop-off at <time>". Pulled up: drop-off address, driver card, tip in advance (saved as an intent,
   NOT charged), Share trip / Safety (reuses the controls already on the page), Add a ride (max two).
   Every awaited call is raced against a timer. Any failure hides or degrades the part, never the page. */
import { a as m, j as a, s as OWSB, L as OWLINK, y as OWPATH } from "./index-DpAwH6VP.js";

const es = (l) => l === "es" || l === "co" || l === "es-CO";
const T = (l, e, s) => (es(l) ? s : e);
const TO_MS = 15000;
const MAX_TIP = 500000;
const QUICK = [2000, 3000, 5000];

function withTO(p, ms) {
  let t;
  const to = new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "OWTIMEOUT" })), ms || TO_MS); });
  return Promise.race([Promise.resolve(p), to]).finally(() => clearTimeout(t));
}

/* ---- pure helpers (exported for tests) ---- */
export function haversineKm(p, q) {
  if (!p || !q || p.lat == null || q.lat == null || p.lng == null || q.lng == null) return null;
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(q.lat - p.lat), dLng = rad(q.lng - p.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
/* City estimate: straight line x 1.35 for streets, 22 km/h average, at least 3 minutes. */
export function tripMinutes(pickup, dropoff) {
  const km = haversineKm(pickup, dropoff);
  if (km == null || !isFinite(km)) return null;
  return Math.max(3, Math.round(((km * 1.35) / 22) * 60));
}
/* mx6 (Max, ONB1): during the trip the drop-off time needs a fresh driver position. When the caller says how old the
   position is (position_age_seconds), anything missing or older than 90 seconds gives no time at all. */
export function dropoffAt(ride, now) {
  if (!ride) return null;
  if (ride.status === "in_progress" && ride.position_age_seconds != null && !(ride.position_age_seconds <= 90)) return null;
  const mins = tripMinutes(ride.pickup, ride.dropoff);
  if (mins == null) return null;
  const n = now == null ? Date.now() : now;
  let base = n;
  if (ride.status === "in_progress" && ride.started_at) { const s = Date.parse(ride.started_at); if (isFinite(s)) base = s; }
  else if (ride.pickup_at) { const s = Date.parse(ride.pickup_at); if (isFinite(s) && s > n) base = s; }
  const at = base + mins * 60000;
  return new Date(at < n ? n + 60000 : at);
}
/* mx6: how old the driver position is for this ride. pos = { rid, age } from the live ride. No position, another ride's
   position or no age at all counts as missing. */
export function posAge(ride, pos) {
  return ride && pos && pos.rid === ride.id && typeof pos.age === "number" && isFinite(pos.age) && pos.age >= 0 ? pos.age : Infinity;
}
export function parseTip(txt) {
  const s = String(txt == null ? "" : txt).replace(/[^0-9]/g, "");
  if (!s) return 0;
  const n = parseInt(s.slice(0, 7), 10);
  return isFinite(n) ? Math.min(n, MAX_TIP) : 0;
}
/* one way to write pesos on the ride page: "$ 2.000" in Spanish, "COP 2,000" in English */
export function copTxt(n, l) { return (es(l) ? "$\u00a0" : "COP\u00a0") + fmtCop(n, l); }
export function fmtCop(n, l) {
  try { return new Intl.NumberFormat(es(l) ? "es-CO" : "en-US", { maximumFractionDigits: 0 }).format(n); } catch { return String(n); }
}
function fmtTime(d, l) {
  try { return new Intl.DateTimeFormat(es(l) ? "es-CO" : "en-US", { hour: "numeric", minute: "2-digit" }).format(d); } catch { return d.toISOString().slice(11, 16); }
}
const isDark = () => { try { return document.documentElement.classList.contains("dark"); } catch { return false; } };

/* ---- data ---- */
async function loadDriver(ride) {
  const out = { card: null, car: null };
  try {
    const r = await withTO(OWSB.rpc("ride_rider_driver_cards", { p_request: ride.id }));
    if (!r.error && Array.isArray(r.data)) out.card = r.data.find((x) => x.driver_id === ride.booked_driver_id) || null;
  } catch { /* hidden */ }
  try {
    const r = await withTO(OWSB.rpc("ride_booked_car", { p_request: ride.id }));
    if (!r.error) out.car = Array.isArray(r.data) ? r.data[0] || null : r.data || null;
  } catch { /* hidden */ }
  return out;
}
async function getTip(id) {
  const r = await withTO(OWSB.rpc("ride_tip_intent_get", { p_ride: id }));
  if (r.error) throw r.error;
  return Number((r.data && r.data.amount) || 0);
}
async function setTip(id, amt) {
  const r = await withTO(OWSB.rpc("ride_tip_intent_set", { p_ride: id, p_amount: amt }));
  if (r.error) throw r.error;
  return Number((r.data && r.data.amount) || 0);
}
async function activeCount(uid) {
  const r = await withTO(OWSB.from("ride_requests").select("id,status,created_at,pickup_at").eq("rider_id", uid).in("status", ["open", "booked", "in_progress"]));
  if (r.error || !Array.isArray(r.data)) return null;
  const now = Date.now();
  return r.data.filter((x) => {
    const c = Date.parse(x.created_at), p = Date.parse(x.pickup_at);
    if (x.status === "open") return isFinite(c) && c > now - 30 * 60000;
    return isFinite(p) && p > now - 12 * 3600000 && p < now + 3 * 3600000;
  }).length;
}

/* ---- view ---- */
const nowMs = () => Date.now();

export function RiderSheetSlot({ ride: ride0, isRider, lang, uid, onChanged, inline, pos }) {
  const lg = lang || "en";
  /* mx6 (Max, ONB1): during the trip this sheet gives a time only from a fresh position for this ride handed in by the
     live ride (pos). With none handed in, the position counts as missing and the title stays neutral. */
  const trip = !!(ride0 && ride0.status === "in_progress");
  const ride = trip ? { ...ride0, position_age_seconds: posAge(ride0, pos) } : ride0;
  const active = !!(ride && isRider && (ride.status === "booked" || ride.status === "in_progress"));
  const [open, setOpen] = m.useState(!!inline);
  const [drv, setDrv] = m.useState(null);
  const [tip, setTipState] = m.useState(null); /* null = not loaded */
  const [custom, setCustom] = m.useState("");
  const [tipMsg, setTipMsg] = m.useState("");
  const [busy, setBusy] = m.useState(false);
  const [cnt, setCnt] = m.useState(null);
  const [, tick] = m.useState(0);
  const busyRef = m.useRef(false);
  const drag = m.useRef(null);
  const id = ride && ride.id, idRef = m.useRef(id);

  m.useEffect(() => { if (!active) return undefined; const iv = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(iv); }, [active]);

  m.useEffect(() => {
    if (!active || !open) return undefined;
    /* mx5 (Max, ONB1 class): driver, car, tip and count belong to one ride; cleared when the ride changes */
    if (idRef.current !== id) { idRef.current = id; setDrv(null); setTipState(null); setTipMsg(""); setCnt(null); setCustom(""); }
    let dead = false;
    loadDriver(ride).then((d) => { if (!dead) setDrv({ ...d, rid: id }); });
    getTip(id).then((v) => { if (!dead) setTipState(v); }, () => { if (!dead) { setTipState(null); setTipMsg("load"); } });
    if (ride.rider_id) activeCount(ride.rider_id).then((c) => { if (!dead) setCnt(c); }, () => {});
    return () => { dead = true; };
  }, [active, open, id]); // eslint-disable-line

  if (!active) return null;

  const dark = isDark();
  const bg = dark ? "#0B0F1A" : "#FAFAF8", fg = dark ? "#f3f4f6" : "#111827";
  const edge = dark ? "rgba(255,255,255,0.14)" : "rgba(17,24,39,0.14)";
  const TEAL = "#0f766e";
  const at = dropoffAt(ride, nowMs());
  /* before the trip the time comes from the schedule, so it is labelled as an estimate */
  const title = at ? (trip ? T(lg, "Drop-off at ", "Llegada a las ") : T(lg, "Drop-off about ", "Llegada aprox. ")) + fmtTime(at, lg) : T(lg, "Your ride is on", "Su viaje está en curso");

  async function saveTip(v) {
    if (busyRef.current) return; /* double tap guard */
    busyRef.current = true; setBusy(true); setTipMsg("");
    const prev = tip;
    setTipState(v);
    try { const got = await setTip(id, v); setTipState(got); setTipMsg(got ? "saved" : "cleared"); try { onChanged && onChanged(); } catch { /* ignore */ } }
    catch (e) { setTipState(prev); setTipMsg(/over|55000|22023/i.test(String((e && (e.message || e.code)) || "")) ? "over" : "err"); }
    finally { busyRef.current = false; setBusy(false); }
  }
  function pressExisting(sel, toggleInner) {
    setOpen(false);
    setTimeout(() => {
      try {
        const el = document.querySelector(sel);
        if (!el) return;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        const b = toggleInner ? el.querySelector("button") : el;
        if (b) b.click();
      } catch { /* ignore */ }
    }, 120);
  }
  const hasShare = (() => { try { return !!document.querySelector('[data-ow="trip-share-open"]'); } catch { return false; } })();
  const hasSos = (() => { try { return !!document.querySelector('[data-ow="ride-sos"]'); } catch { return false; } })();

  const onDown = (e) => { drag.current = { y: e.clientY, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const onMove = (e) => { const d = drag.current; if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) > 24) { d.moved = true; setOpen(dy < 0); drag.current = { y: e.clientY, moved: true }; } };
  const onUp = () => { const d = drag.current; drag.current = null; if (d && !d.moved) setOpen((x) => !x); };

  const dv = drv && drv.rid === id ? drv : null, c = dv && dv.card, car = dv && dv.car;
  const chip = (on) => ({ flex: "1 1 auto", whiteSpace: "nowrap", minHeight: 44, minWidth: 64, padding: "0 12px", borderRadius: 12, border: "1px solid " + (on ? TEAL : edge), background: on ? TEAL : "transparent", color: on ? "#fff" : fg, fontWeight: 700, fontSize: 14 });
  const tipAmt = tip == null ? 0 : tip;
  const isCop = !ride.currency || ride.currency === "COP";
  const second = cnt != null && cnt >= 2;
  const msgText = {
    saved: T(lg, "Saved. Not charged now. You can change it until the ride ends.", "Guardado. No se cobra ahora. Puede cambiarlo hasta que termine el viaje."),
    cleared: T(lg, "No tip set.", "Sin propina."),
    err: T(lg, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo."),
    over: T(lg, "This ride is over, so the tip can't be changed.", "El viaje terminó, no se puede cambiar la propina."),
    load: T(lg, "Could not load your tip. Try again.", "No se pudo cargar su propina. Intente de nuevo."),
  }[tipMsg] || "";

  const owBody = a.jsxs("div", { style: { padding: inline ? 0 : "0 16px 16px", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 14, boxSizing: "border-box" }, children: [
          !inline && a.jsxs("div", { "data-ow": "ride-sheet-drop", children: [
            a.jsx("div", { style: { fontSize: 12, fontWeight: 800, opacity: 0.6, textTransform: "uppercase", letterSpacing: 0.4 }, children: T(lg, "Drop-off", "Destino") }),
            a.jsx("div", { style: { overflowX: "auto", whiteSpace: "nowrap", fontSize: 15, fontWeight: 600 }, children: (ride.dropoff && ride.dropoff.label) || T(lg, "Drop-off location", "Lugar de llegada") }),
            at && a.jsx("div", { style: { fontSize: 12.5, opacity: 0.7, marginTop: 2 }, children: T(lg, "Time is an estimate and can change with traffic.", "La hora es un estimado y puede cambiar con el tráfico.") }),
          ] }),
          !inline && a.jsxs("div", { "data-ow": "ride-sheet-driver", style: { display: "flex", gap: 12, alignItems: "center", border: "1px solid " + edge, borderRadius: 14, padding: 12 }, children: [
            a.jsx("div", { style: { width: 56, height: 56, borderRadius: 28, overflow: "hidden", background: edge, flex: "0 0 auto" }, children: c && c.photo_url ? a.jsx("img", { src: c.photo_url, alt: "", width: 56, height: 56, style: { width: 56, height: 56, objectFit: "cover" } }) : null }),
            a.jsxs("div", { style: { minWidth: 0, flex: 1 }, children: [
              a.jsx("div", { style: { fontWeight: 800, fontSize: 16, overflowX: "auto", whiteSpace: "nowrap" }, children: (c && c.full_name) || T(lg, "Your driver", "Su conductor") }),
              c && c.score != null && a.jsx("div", { style: { fontSize: 13, opacity: 0.8 }, children: T(lg, "OneScore ", "OneScore ") + Math.round(Number(c.score)) }),
              car && a.jsx("div", { style: { fontSize: 13.5, overflowX: "auto", whiteSpace: "nowrap" }, children: [car.year, car.make, car.model, car.colour].filter(Boolean).join(" ") }),
              car && car.plate && a.jsx("div", { "data-ow": "ride-sheet-plate", style: { fontWeight: 900, letterSpacing: 1.5, fontSize: 15 }, children: car.plate }),
            ] }),
          ] }),
          a.jsxs("div", { "data-ow": "ride-sheet-tip", children: [
            a.jsx("div", { style: { fontWeight: 800, fontSize: 15 }, children: T(lg, "Tip your driver in advance", "Dé propina por adelantado") }),
            a.jsx("div", { style: { fontSize: 12.5, opacity: 0.75, margin: "2px 0 8px" }, children: T(lg, "Saved now, paid after your ride. Not charged now. You can change it until the ride ends.", "Se guarda ahora y se paga al terminar el viaje. No se cobra ahora. Puede cambiarla hasta que termine.") }),
            isCop && a.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 }, role: "group", children: [
              QUICK.map((q) => a.jsx("button", { type: "button", disabled: busy || tip == null, "aria-pressed": tipAmt === q, "data-ow": "ride-sheet-tip-" + q, style: chip(tipAmt === q), onClick: () => { setCustom(""); saveTip(tipAmt === q ? 0 : q); }, children: copTxt(q, lg) }, q)),
            ] }),
            a.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }, children: [
              a.jsx(OWMNY, { cur: "COP", "data-ow": "ride-sheet-tip-custom", inputMode: "numeric", "aria-label": T(lg, "Custom tip amount", "Monto de propina"), placeholder: T(lg, "Other amount", "Otro monto"), value: custom, onChange: (e) => setCustom(e.target.value.replace(/[^0-9]/g, "").slice(0, 7)), style: { flex: "1 1 150px", minWidth: 0, minHeight: 44, borderRadius: 12, border: "1px solid " + edge, background: "transparent", color: fg, padding: "0 12px", fontSize: 16 } }),
              a.jsx("button", { type: "button", disabled: busy || tip == null || !custom, "data-ow": "ride-sheet-tip-save", style: chip(false), onClick: () => saveTip(parseTip(custom)), children: T(lg, "Save", "Guardar") }),
            ] }),
            tipAmt > 0 && a.jsx("div", { "data-ow": "ride-sheet-tip-now", style: { fontSize: 13.5, fontWeight: 700, marginTop: 6, display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 14 }, children: [T(lg, "Your tip: ", "Su propina: ") + copTxt(tipAmt, lg), a.jsx("button", { type: "button", disabled: busy || tip == null, "data-ow": "ride-sheet-tip-none", style: { minHeight: 44, padding: "0 4px", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4 }, onClick: () => { setCustom(""); saveTip(0); }, children: T(lg, "No tip", "Sin propina") }, "none")] }),
            msgText && a.jsxs("div", { role: "status", "data-ow": "ride-sheet-tip-msg", style: { fontSize: 13, marginTop: 6, color: tipMsg === "err" || tipMsg === "load" || tipMsg === "over" ? "#e11d48" : "inherit" }, children: [msgText, tipMsg === "load" && a.jsx("button", { type: "button", style: { marginLeft: 8, textDecoration: "underline", fontWeight: 700 }, onClick: () => { setTipMsg(""); getTip(id).then((v) => setTipState(v), () => setTipMsg("load")); }, children: T(lg, "Try again", "Intentar de nuevo") })] }),
          ] }),
          !inline && (hasShare || hasSos) && a.jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
            hasShare && a.jsx("button", { type: "button", "data-ow": "ride-sheet-share", style: { ...chip(false), flex: 1 }, onClick: () => pressExisting('[data-ow="trip-share-open"]', false), children: T(lg, "Share trip", "Compartir viaje") }),
            hasSos && a.jsx("button", { type: "button", "data-ow": "ride-sheet-safety", style: { ...chip(false), flex: 1, borderColor: "#e11d48", color: "#e11d48" }, onClick: () => pressExisting('[data-ow="ride-sos"]', true), children: T(lg, "Safety", "Seguridad") }),
          ] }),
          a.jsxs("div", { "data-ow": "ride-sheet-add", children: [
            second
              ? a.jsx("div", { style: { fontSize: 13.5, fontWeight: 600 }, children: T(lg, "You have two rides going. That is the limit for now.", "Tiene dos viajes en curso. Es el límite por ahora.") })
              : a.jsx(OWLINK, { to: OWPATH("oneride", "/request"), "data-ow": "ride-sheet-add-btn", style: { display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4 }, children: T(lg, "Add a ride", "Agregar un viaje") }),
            !second && a.jsx("div", { style: { fontSize: 12.5, opacity: 0.7, marginTop: 4 }, children: T(lg, "Start a second request while this ride goes on. Up to two at once.", "Pida un segundo viaje mientras este sigue. Hasta dos a la vez.") }),
          ] }),
        ] });
  if (inline) return a.jsx("section", { className: "card mt-3", style: { paddingTop: 16 }, children: owBody });
  return a.jsxs(m.Fragment, { children: [
    a.jsx("div", { "aria-hidden": "true", style: { height: open ? 0 : 84 } }),
    a.jsxs("section", {
      "data-ow": "ride-sheet", "data-open": open ? "1" : "0", role: "region", "aria-label": T(lg, "Ride details", "Detalles del viaje"),
      style: { position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, margin: "0 auto", maxWidth: 520, boxSizing: "border-box", background: bg, color: fg, borderTop: "1px solid " + edge, borderRadius: "20px 20px 0 0", boxShadow: "0 -6px 24px rgba(0,0,0,0.18)", maxHeight: open ? "78vh" : 84, overflowY: open ? "auto" : "hidden", paddingBottom: "env(safe-area-inset-bottom)" },
      children: [
        a.jsxs("div", {
          "data-ow": "ride-sheet-handle", role: "button", tabIndex: 0, "aria-expanded": open,
          onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: () => { drag.current = null; },
          onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen((x) => !x); } },
          style: { touchAction: "none", cursor: "pointer", padding: "8px 16px 10px", minHeight: 64 },
          children: [
            a.jsx("div", { style: { width: 40, height: 4, borderRadius: 2, background: edge, margin: "0 auto 8px" } }),
            a.jsx("div", { "data-ow": "ride-sheet-title", style: { fontWeight: 800, fontSize: 18, overflowX: "auto", whiteSpace: "nowrap" }, children: title }),
          ] }),
        open && owBody,
      ] }),
  ] });
}
export default RiderSheetSlot;
