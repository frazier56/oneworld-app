/* go1 (Lee, 24 Dec 2026): a booked or running ride, for both people. Full map, one sheet that shows only this ride until it is pulled up. */
import { d as RD, a as R, j as t, W as tr, s as SB, L as Link, y as path, X as useGo, u as useAuth } from "./index-DpAwH6VP.js";
import { RideMap, Sheet, NavBar, MapBtn, LocHelp, useLiveChrome, useMyPos, useDriverPos, useNav, useRoute, useTripPts, km, fmtKm, fmtMin, fmtAt } from "./RideMap-fix1-mx49-mx61-mx62-or46-or50-mx91-or65.js";
import { useOwLists, OwRideRows } from "./Home-fix1-mx49-mx50-mx61-mx62-or60-mx91.js";
import { useNavPref, NAV_NAME } from "./NavPref-fix1.js";
import { useRouteState, RouteBar, RouteEdit, PickupMove } from "./RouteChange-or10-mx49-mx61-or50-or60-mx91-or62.js";
import { useCarPhotos } from "./CarPhotos-or2.js";
import { owCarPic } from "./PickDriverMap-vid1b-mx61-mx62.js";
import { TipLine, Fit } from "./RideTip-or10-mx74-or25.js";
import { DriverPaid, PayTop } from "./RidePay-or16-mx65-mx67-mx69-or18-mx74-or25-or63-let1.js";
import { b as owPayout } from "./LocalPayout-j9q8ZuPF-pl5-mx40-or63-let1.js";
import { owColourName } from "./owColour-pick2.js";
const first = (p) => String((p && p.label) || "").split(",").slice(0, 2).join(",").trim();
const phaseOf = (r) => (r.status === "in_progress" ? "trip" : r.driver_arrived_at ? "here" : r.driver_on_way_at ? "way" : "wait");
/* mx5 (Max, ONB1): the car belongs to one ride. It is cleared when the ride changes, a late answer for another ride is dropped,
   another ride's car is never returned, and a look-up that fails is remembered as "none" so the screen can say so. */
function useCar(id, on) {
  const [c, set] = R.useState(null);
  R.useEffect(() => {
    set(null);
    if (!on) return; let live = !0;
    const q = (n) => Promise.resolve(SB.rpc(n, { p_request: id })).then((r) => (r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) || null : null), () => null);
    Promise.all([q("ride_booked_car"), q("ride_booked_car_look")]).then(([a, b]) => live && set(a || b ? { ...(a || {}), cls: b && b.vehicle_class, col: (b && b.colour) || (a && a.colour), rid: id } : { rid: id, none: !0 }));
    return () => { live = !1; };
  }, [id, on]);
  return c && c.rid === id ? c : null;
}
/* or3: the ride may be for somebody else; both people see that person's first name */
function useFor(id) {
  const [v, set] = R.useState(null);
  R.useEffect(() => { let live = !0; set(null); Promise.resolve(SB.rpc("ride_request_passenger_for", { p_request: id })).then((r) => { const n = r && !r.error && r.data && r.data.name; live && n && set({ id, n: String(n).trim().split(/\s+/)[0] }); }, () => {}); return () => { live = !1; }; }, [id]);
  return v && v.id === id ? v.n : null;
}
/* or3 (Lee, 25 Dec 10:25 p.m.): Ride details, behind the three dots. It opens the parts this page already has; a row shows only when its part is there. */
const DI = { pin: "M12 21s7-6.200 7-11.500A7 7 0 005 9.500C5 14.800 12 21 12 21z M12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z", money: "M3 7h18v10H3z M12 14.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z", share: "M8.600 13.400l6.800 4M15.400 6.600l-6.800 4M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6z", flag: "M5 21V4h11l-1.500 4L16 12H5", x: "M6 6l12 12M18 6L6 18" };
function Details({ lang: l, ride: r, isRider, dest, at, who, price, onPart, onClose, rs, onEdit }) {
  const T = (a, b) => tr(l, a, b), box = R.useRef(null), [has] = R.useState(() => { const q = (s) => !!document.querySelector(s); return { share: q('[data-ow="trip-share"]'), report: q('[data-ow="ride-report"]'), cancel: q('[data-ow="ride-cancel-link"]') || q('[data-ow="ride-cancel"]') || q('[data-ow="ride-cancel-open"]') }; });
  R.useEffect(() => {
    const pv = document.activeElement, ov = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current && box.current.focus();
    const k = (ev) => { if (ev.key === "Escape") onClose(); if (ev.key === "Tab" && box.current) { const q = [...box.current.querySelectorAll("button")], a = q[0], z = q[q.length - 1]; if (ev.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } } };
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ov; pv && pv.isConnected && pv.focus && pv.focus({ preventScroll: !0 }); };
  }, []);
  const Ico = (d, red) => t.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 42, height: 42, borderRadius: 14, display: "grid", placeItems: "center", background: red ? "rgba(225,29,72,.12)" : "rgba(128,128,128,.15)" }, children: t.jsx("svg", { width: 21, height: 21, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", children: t.jsx("path", { d }) }) });
  const row = (k, d, a, b, on, red, acts) => t.jsxs(on ? "button" : "div", { ...(on ? { type: "button", onClick: on } : {}), "data-ow": "details-" + k, className: on ? "ow-tap" : "", style: { display: "flex", alignItems: "center", gap: 13, width: "100%", minHeight: 60, padding: "8px 4px", border: 0, background: "none", color: red ? "#E11D48" : "inherit", font: "inherit", textAlign: "left" }, children: [Ico(d, red),
    t.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 }, children: a }), b ? t.jsx("span", { style: { display: "block", marginTop: 1, fontSize: 14, fontWeight: 600, opacity: 0.72, lineHeight: 1.3 }, children: b }) : null] }),
    on ? t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.5 }, children: t.jsx("path", { d: "m9 6 6 6-6 6" }) }) : null, acts] }, k);
  const can = !!(rs && rs.can && !(rs.last && rs.last.state === "waiting")), act = (k, d, lab) => t.jsx("button", { type: "button", "data-ow": "details-" + k + "-btn", "aria-label": lab, onClick: () => onEdit(k), className: "ow-tap", style: { flex: "none", width: 46, height: 46, borderRadius: "50%", border: 0, display: "grid", placeItems: "center", background: "rgba(128,128,128,.17)", color: "inherit" }, children: t.jsx("svg", { width: 21, height: 21, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d }) }) }, k);
  return RD.createPortal(t.jsx("div", { "data-ow": "ride-details-back", onClick: onClose, style: { position: "fixed", inset: 0, zIndex: 900, background: "rgba(10,12,16,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, children: t.jsxs("div", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-details-t", "data-ow": "ride-details", onClick: (ev) => ev.stopPropagation(), className: "ow-ride-details", style: { width: "100%", maxWidth: 560, maxHeight: "calc(100% - 40px)", overflowY: "auto", overscrollBehavior: "contain", borderRadius: "28px 28px 0 0", padding: "14px 18px calc(16px + env(safe-area-inset-bottom))", outline: "none", boxShadow: "0 -12px 40px rgba(0,0,0,.3)" }, children: [
    t.jsx("style", { children: ".ow-ride-details{background:#FAFAF8;color:#0B0F1A}.dark .ow-ride-details{background:#181A1F;color:#FAFAF8}.ow-ride-details [data-ow^=details-]+[data-ow^=details-]{border-top:1px solid rgba(128,128,128,.2)!important}" }),
    t.jsx("span", { "aria-hidden": !0, style: { display: "block", width: 40, height: 5, borderRadius: 3, margin: "0 auto 12px", background: "rgba(128,128,128,.4)" } }),
    t.jsx("h2", { id: "ow-details-t", style: { fontSize: 21, fontWeight: 800, letterSpacing: "-.01em", margin: "0 0 6px" }, children: T("Ride details", "Detalles del viaje") }),
    row("dest", DI.pin, first(r.dropoff) || T("Destination", "Destino"), [who ? T("Dropping off {n}", "Llevando a {n}").replace("{n}", who) : "", at ? T("Drop-off at {t}", "Llegada: {t}").replace("{t}", at) : "", rs && isRider && rs.dropoff === "used" ? T("Already changed once", "Ya se cambió una vez") : ""].filter(Boolean).join(" · ") || T("Destination", "Destino"), null, !1, can ? t.jsxs("span", { style: { flex: "none", display: "flex", gap: 6 }, children: [rs.dropoff === "open" ? act("dest", "M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4", T("Change destination", "Cambiar destino")) : null, act("stops", "M12 5v14M5 12h14", T("Add or move a stop", "Agregar o mover una parada"))] }) : null),
    can && rs.pickup === "open" ? row("pickup", DI.flag, T("Move the pickup", "Mover la recogida"), first(r.pickup), () => onEdit("pickup")) : null,
    price ? row("price", DI.money, price, r.payment_rail === "wompi" || r.payment_rail === "card" ? (r.payment_status === "paid" ? T("Paid in the app", "Pagado en la app") : T("Not paid yet", "Aún sin pagar")) : isRider ? T("You pay in the app before the driver sets off", "Usted paga en la app antes de que salga el conductor") : T("The passenger pays in the app before you set off", "El pasajero paga en la app antes de que usted salga")) : null,
    has.share ? row("share", DI.share, T("Share trip", "Compartir el viaje"), T("Someone you trust can follow it on a map", "Alguien de confianza lo sigue en un mapa"), () => onPart('[data-ow="trip-share"]')) : null,
    has.report ? row("report", DI.flag, T("Report a problem", "Reportar un problema"), null, () => onPart('[data-ow="ride-report"]')) : null,
    has.cancel ? row("cancel", DI.x, T("Cancel ride", "Cancelar el viaje"), null, () => onPart("cancel"), !0) : null,
    t.jsx("button", { type: "button", "data-ow": "details-close", onClick: onClose, className: "btn-primary", style: { width: "100%", minHeight: 52, marginTop: 12, fontSize: 16 }, children: T("Close", "Cerrar") }) ] }) }), document.body);
}
function useAwake(on) {
  R.useEffect(() => {
    if (!on || !navigator.wakeLock) return; let k = null, dead = !1;
    const go = () => { document.visibilityState === "visible" && !dead && navigator.wakeLock.request("screen").then((x) => { dead ? x.release() : (k = x); }, () => {}); };
    go(); document.addEventListener("visibilitychange", go);
    return () => { dead = !0; document.removeEventListener("visibilitychange", go); k && k.release().catch(() => {}); };
  }, [on]);
}
/* mx74 (Lee, 26 Dec 2026): "Pickup in" on its own row and the time big under it. Over 5 minutes black, from 5 blue, from 2 red and by the second. It blinks once each time a minute goes. */
function PickupIn({ lang: l, min, near, id }) {
  const T = (a, b) => tr(l, a, b), goal = R.useRef({ id: null, at: 0 }), [, tick] = R.useState(0), want = Date.now() + Math.max(0, min) * 6e4;
  /* a new reading moves the clock only when it is off by more than 20 seconds, so the seconds do not jump */
  if (goal.current.id !== id || Math.abs(goal.current.at - want) > 2e4) goal.current = { id, at: want };
  R.useEffect(() => { const iv = setInterval(() => document.visibilityState === "visible" && tick((x) => x + 1), 1e3); return () => clearInterval(iv); }, []);
  const s = Math.max(0, Math.round((goal.current.at - Date.now()) / 1e3)), red = s <= 120, blue = !red && s <= 300, m = Math.ceil(s / 60), txt = s <= 3 ? T("Now", "Ya") : red ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : fmtMin(m, l);
  return t.jsxs("h1", { "data-ow": "live-title", "data-tone": red ? "red" : blue ? "blue" : "ink", style: { margin: 0, fontWeight: 800 }, children: [
    t.jsx("style", { children: "@keyframes owMinBlink{0%,100%{opacity:1}25%,75%{opacity:.15}50%{opacity:1}}.ow-pkin-blue{color:#2563EB}.dark .ow-pkin-blue{color:#7DB2FF}.ow-pkin-red{color:#E11D48}.dark .ow-pkin-red{color:#FB7185}@media (prefers-reduced-motion:reduce){.ow-pkin{animation:none!important}}" }),
    t.jsx("span", { style: { display: "block", fontSize: 17, lineHeight: 1.2, opacity: 0.85 }, children: near ? T("Almost there", "Ya casi llega") : T("Pickup in", "Recogida en") }),
    t.jsx("span", { "data-ow": "live-min", className: "ow-pkin " + (red ? "ow-pkin-red" : blue ? "ow-pkin-blue" : ""), style: { display: "block", fontSize: 38, lineHeight: 1.08, letterSpacing: "-.03em", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", animation: "owMinBlink .9s ease 1" }, children: txt }, red ? "r" + Math.ceil(s / 60) : m)] });
}
/* or6 (R6): the car, its plate and the PIN, big and together */
const picOf = (c) => { try { const v = owCarPic(c.cls || "comfort", c.col, 270), u = v && v.href; if (typeof u === "string") return u; } catch {} return "/ow-cls-sedan-van1.webp"; };
function CarCard({ lang: l, driver, car, name, pin }) {
  const T = (a, b) => tr(l, a, b), ph = useCarPhotos(driver), out = ph.find((p) => p.kind !== "interior"), [bad, setBad] = R.useState(!1);
  const src = !bad && out ? out.url : picOf(car);
  return t.jsxs("div", { "data-ow": "live-car", style: { display: "flex", alignItems: "center", gap: 14, margin: "12px 0 10px" }, children: [
    t.jsx("div", { style: { flex: "0 0 40%", maxWidth: 170, aspectRatio: "4/3", borderRadius: 18, overflow: "hidden", background: "rgba(128,128,128,.14)", display: "grid", placeItems: "center" }, children: t.jsx("img", { src, alt: T("The car", "El carro"), "data-ow": "live-car-photo", "data-real": out && !bad ? "1" : "0", onError: (e) => { out && !bad ? setBad(!0) : (e.currentTarget.onerror = null, e.currentTarget.src = "/ow-cls-sedan-van1.webp"); }, style: { width: "100%", height: "100%", objectFit: out && !bad ? "cover" : "contain" } }) }),
    t.jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [car.plate ? t.jsx("span", { "data-ow": "live-plate", style: { display: "inline-block", whiteSpace: "nowrap", padding: "5px 12px", borderRadius: 10, background: "#FACC15", color: "#17130F", border: "2px solid #17130F", fontSize: 25, lineHeight: 1.1, fontWeight: 800, letterSpacing: ".05em" }, children: car.plate }) : null, t.jsx("p", { style: { marginTop: 7, fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }, children: name })] })] });
}
export function LiveRide({ ride: r, isRider, lang: l, other: other0, marks, notes, children, openNav, price, reload }) {
  const rs = useRouteState(r, reload), [edit, setEdit] = R.useState("");
  const pax = useFor(r.id), other = !isRider && pax ? pax : other0, [det, setDet] = R.useState(!1);
  const T = (a, b) => tr(l, a, b), ph = phaseOf(r), run = ph !== "wait", [snap, setSnap] = R.useState(run ? "low" : "mid"), [h, setH] = R.useState(300), [rest, setRest] = R.useState(null), go = useGo(), { userId } = useAuth();
  const nk = useNavPref(isRider ? null : userId).k, own = nk === "oneride", [nb, setNb] = R.useState(!1);
  const css = useLiveChrome(run), pts = useTripPts(r), carS = useCar(r.id, !0), car = carS && !carS.none ? carS : null, drv = !isRider;
  R.useEffect(() => { setSnap(run ? "low" : "mid"); }, [ph, r.completion_due_at ? 1 : 0]);
  useAwake(drv && (ph === "way" || ph === "trip"));
  const geo = useMyPos(drv), dp = useDriverPos(r.id, isRider && run), me = drv ? geo.p : dp.p;
  const via = R.useMemo(() => (!pts ? null : ph === "way" ? [pts[0]] : pts.slice(1)), [pts, ph]), nav = useNav({ on: drv && (ph === "way" || ph === "trip"), pos: me, via, lang: l, quiet: !own });
  /* the passenger's lines: from the car to the pickup, then from the car to the end. Read again when the car has moved 200 m. */
  const from = R.useRef(null), need = me && pts && (isRider ? ph === "way" || ph === "trip" : ph === "wait");
  if (need && (!from.current || from.current.ph !== ph || km(from.current.p, me) > 0.2)) from.current = { ph, at: Date.now(), p: { lat: me.lat, lng: me.lng } };
  const rt = useRoute(need && from.current ? [from.current.p, ...(ph === "trip" ? pts.slice(1) : [pts[0]])] : null), whole = useRoute(ph === "wait" ? pts : null);
  /* mx5 (Max, ONB1): no arrival or drop-off time is worked out from a position older than 90 seconds */
  const old = isRider && dp.age > 90 && dp.p, min = old ? null : drv && run ? nav.min : rt.r ? rt.r.min : null, dist = old ? null : drv && run ? nav.km : rt.r ? rt.r.km : null, at = min != null ? T("arrives ", "llega a las ") + fmtAt(Date.now() + min * 6e4, l).replace(/ /g, "\u00a0") : "",
    /* route1: no route from the service: the straight line, called by its name. Never a guess of minutes. */
    air = dist == null && !old && me && pts && (drv && run ? nav.bad : rt.bad) ? (ph === "trip" ? pts.slice(1) : [pts[0]]).reduce((a, p) => ({ p, k: a.k + km(a.p, p) }), { p: me, k: 0 }).k : null, airT = air != null && Number.isFinite(air) ? T("{n} in a straight line", "{n} en línea recta").replace("{n}", fmtKm(air, l).replace(/ /g, "\u00a0")) : "",
    sub = airT || [dist != null ? fmtKm(dist, l) : "", at].filter(Boolean).join(" · ");
  const d = new Date(r.pickup_at), day = d.toLocaleDateString(l === "en" ? "en-US" : l === "co" ? "es-CO" : l, { weekday: "short", day: "numeric", month: "short" });
  let H1, H2, addr = "";
  if (ph === "wait") { H1 = day + ", " + fmtAt(d, l).replace(/\s/g, "\u00a0"); H2 = drv ? T("Pick up {n}", "Recoja a {n}").replace("{n}", other) + (rt.r ? " · " + fmtMin(rt.r.min, l) + " · " + fmtKm(rt.r.km, l) : airT ? " · " + airT : "") : T("{n} is your driver", "{n} es su conductor").replace("{n}", other); addr = first(r.pickup); }
  else if (ph === "way") {
    const near = isRider && dist != null && dist < 0.15;
    H1 = near ? T("Almost there", "Ya casi llega") : min != null ? (isRider ? T("Pickup in {n}", "Recogida en {n}").replace("{n}", fmtMin(min, l)) : fmtMin(min, l)) : T("On the way", "En camino");
    H2 = isRider ? [other, near ? "" : sub].filter(Boolean).join(" · ") : sub || T("Pick up {n}", "Recoja a {n}").replace("{n}", other); addr = (isRider ? T("Meet {n} at ", "Encuentre a {n} en ").replace("{n}", other) : T("Pickup: ", "Recogida: ")) + first(r.pickup);
  } else if (ph === "here") { H1 = drv ? T("You're at the pickup", "Usted está en la recogida") : T("{n} is here", "{n} ya llegó").replace("{n}", other); H2 = drv ? T("Ask {n} for the PIN, then start", "Pídale el PIN a {n} y arranque").replace("{n}", other) : first(r.pickup); }
  else if (isRider && !r.completion_due_at && min != null) { H1 = T("Drop-off at {t}", "Llegada: {t}").replace("{t}", fmtAt(Date.now() + min * 6e4, l).replace(/[  ]/g, " ")); H2 = [fmtMin(min, l), dist != null ? fmtKm(dist, l) : ""].filter(Boolean).join(" · "); addr = (pax ? T("Dropping off {n} at ", "Llevando a {n} a ").replace("{n}", pax) : T("Heading to ", "Rumbo a ")) + first(r.dropoff); }
  else { H1 = r.completion_due_at ? T("Ride ending", "Terminando el viaje") : min != null ? fmtMin(min, l) : T("Ride in progress", "Viaje en curso"); H2 = r.completion_due_at ? "" : sub; addr = (pax ? T("Dropping off {n} at ", "Llevando a {n} a ").replace("{n}", pax) : T("Drop-off: ", "Destino: ")) + first(r.dropoff); }
  /* or3: the bar on the other pages shows these same minutes */
  const goal = min != null && (ph === "way" || ph === "trip") && !r.completion_due_at ? Math.round((Date.now() + min * 6e4) / 3e4) * 3e4 : null;
  R.useEffect(() => { try { goal ? localStorage.setItem("ow-ride-eta", JSON.stringify({ id: r.id, ph, at: goal, t: Date.now() })) : localStorage.removeItem("ow-ride-eta"); } catch {} }, [r.id, ph, goal]);
  const L = useOwLists(drv && run ? userId : null), more = drv && run ? L.req : [];
  R.useEffect(() => { if (!drv || !run) return; const iv = setInterval(() => document.visibilityState === "visible" && L.again(), 12e3); return () => clearInterval(iv); }, [drv, run]);
  const open = (sel) => { if (sel === "cancel") { const b = document.querySelector('[data-ow="ride-cancel-open"]'); b && b.click(); sel = '[data-ow="ride-cancel"],[data-ow="ride-cancel-link"]'; } setSnap("up"); setTimeout(() => { const e = document.querySelector(sel); e && e.scrollIntoView({ block: "center", behavior: "smooth" }); }, 340); };
  const carT = car && isRider && (ph === "way" || ph === "here" || ph === "wait") ? (l === "en" ? [owColourName(l, car.colour), car.make, car.model] : [car.make, car.model, String(owColourName(l, car.colour) || "").toLowerCase()]).filter(Boolean).join(" ") : "", bar = drv && (ph === "way" || ph === "trip") && !r.completion_due_at;
  const card = isRider && car && car.make && (ph === "way" || ph === "here" || ph === "wait");
  const shown = ph === "way" ? pts && [pts[0]] : ph === "here" ? pts && [pts[0]] : ph === "trip" ? pts && pts.slice(1) : pts;
  return t.jsxs("div", { "data-ow": "live-ride", "data-phase": ph, "data-run": run ? "1" : "0", "data-snap": snap, "data-role": isRider ? "p" : "d", "data-small": isRider && ph === "trip" ? "1" : "0", children: [
    css,
    det ? t.jsx(Details, { lang: l, ride: r, isRider, rs, onEdit: (m) => { setDet(!1); setEdit(m); }, dest: first(r.dropoff), who: pax, price, at: ph === "trip" && goal && !old ? fmtAt(goal, l) : null, onClose: () => setDet(!1), onPart: (q) => { setDet(!1); open(q); } }) : null,
    rs && edit === "pickup" ? t.jsx(PickupMove, { lang: l, ride: r, state: rs, reload, onClose: () => setEdit("") }) : rs && edit ? t.jsx(RouteEdit, { lang: l, ride: r, state: rs, mode: edit, scope: userId, onClose: () => setEdit("") }, edit) : null,
    t.jsx("style", { children: '[data-ow=live-ride][data-small="1"] .ow-carm img{scale:.6}[data-ow=live-ride]:not([data-snap=up]) [data-ow=ride-sos]:not([data-open]){display:none}[data-ow=live-ride][data-role=p] [data-ow=ride-nav],[data-ow=live-ride][data-phase=here] [data-ow=ride-nav],[data-ow=live-ride][data-phase=trip] [data-ow=ride-qr-open],[data-ow=live-ride][data-role=p] [data-ow=ride-cancel-open]{display:none!important}[data-ow=live-ride] [data-ow=live-back]{box-shadow:0 0 0 2px rgba(255,255,255,.95),0 10px 26px rgba(0,0,0,.5)!important}.dark [data-ow=live-ride] [data-ow=live-back]{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 10px 26px rgba(0,0,0,.7)!important}' }),
    t.jsx(RideMap, { lang: l, pts: shown, end: ph === "trip", trip: ph === "wait" ? whole.r : ph === "trip" ? (drv ? nav.route : rt.r) : null, pick: ph === "way" ? (drv ? nav.route : rt.r) : ph === "wait" && drv ? rt.r : null, car: me, look: car && car.cls ? { cls: car.cls, col: car.col } : car ? { cls: "comfort", col: car.col } : null, nav: bar && own && me ? "on" : null, pad: { top: run ? (bar ? 70 : 40) : 92, bottom: h }, tagTrip: whole.r ? fmtMin(whole.r.min, l) + " · " + fmtKm(whole.r.km, l) : null, tagPick: ph === "wait" && rt.r ? fmtMin(rt.r.min, l) + " · " + fmtKm(rt.r.km, l) : null, dim: !!old }),
    bar && !own && snap !== "up" ? t.jsxs("button", { type: "button", "data-ow": "live-open-nav", onClick: () => { setNb(!1); Promise.resolve(openNav && openNav(nk)).then((x) => x === "blocked" && setNb(!0)); }, style: { position: "fixed", zIndex: 31, top: "calc(10px + var(--safe-area-inset-top,env(safe-area-inset-top,0px)))", left: 12, right: 12, maxWidth: 536, margin: "0 auto", minHeight: 72, borderRadius: 26, padding: "10px 18px", display: "flex", alignItems: "center", gap: 14, border: 0, textAlign: "left", color: "#fff", background: "linear-gradient(120deg,#0B4F4A,#0F766E)", boxShadow: "0 12px 28px rgba(8,60,56,.42)" }, children: [
      t.jsx("svg", { width: 32, height: 32, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: "M12 2.500l8 18.500-8-4-8 4z" }) }),
      t.jsxs("span", { style: { flex: 1 }, children: [t.jsx("span", { style: { display: "block", fontSize: 20, fontWeight: 800, letterSpacing: "-.01em" }, children: T("Open {n}", "Abrir {n}").replace("{n}", NAV_NAME[nk]) }), t.jsx("span", { role: nb ? "alert" : void 0, style: { display: "block", fontSize: 14.5, fontWeight: 600, opacity: 0.88 }, children: nb ? T("It didn't open. Tap to try again.", "No se abrió. Toque para intentar de nuevo.") : ph === "way" ? T("Directions to the pickup", "Indicaciones a la recogida") : T("Directions to the destination", "Indicaciones al destino") })] }),
    ] }) : bar ? t.jsx(NavBar, { lang: l, nav, wait: geo.err && !me ? T("Turn on your location to get directions.", "Active su ubicación para ver las indicaciones.") : null }) : null,
    run && snap !== "up" ? t.jsx(MapBtn, { ow: "live-back", label: drv ? T("My rides", "Mis viajes") : T("Leave the map", "Salir del mapa"), bottom: h + 14, onClick: () => go(path("oneride", drv ? "/vehicle" : "/drivers")), children: t.jsx("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M15 5l-7 7 7 7" }) }) }) : null,
    run && snap !== "up" ? t.jsx("button", { type: "button", "data-ow": "live-sos", "aria-label": T("Emergency", "Emergencia"), onClick: () => { window.dispatchEvent(new Event("ow-sos")); open('[data-ow="ride-sos"]'); }, style: { position: "fixed", zIndex: 29, bottom: h + 14, left: 78, width: 50, height: 50, borderRadius: "50%", border: "2px solid #E11D48", background: "#fff", color: "#BE123C", fontSize: 14, fontWeight: 900, letterSpacing: ".02em", boxShadow: "0 4px 14px rgba(0,0,0,.28)", transition: "bottom .3s cubic-bezier(.2,.85,.25,1)" }, children: "SOS" }) : null,
    more.length && snap !== "up" ? t.jsx("button", { type: "button", "data-ow": "live-new-req", onClick: () => open('[data-ow="live-more"]'), style: { position: "fixed", zIndex: 29, bottom: h + 74, left: "50%", transform: "translateX(-50%)", minHeight: 46, padding: "0 18px", borderRadius: 99, border: 0, whiteSpace: "nowrap", background: "#5EEAD4", color: "#06201D", fontSize: 15, fontWeight: 800, boxShadow: "0 6px 18px rgba(0,0,0,.28)", transition: "bottom .3s cubic-bezier(.2,.85,.25,1)" }, children: more.length === 1 ? T("1 new request", "1 solicitud nueva") : T("{n} new requests", "{n} solicitudes nuevas").replace("{n}", String(more.length)) }) : null,
    t.jsxs(Sheet, { lang: l, snap, setSnap, top: run ? (bar ? 108 : 40) : 92, nav: run ? 0 : 86, onH: setH, label: T("Your ride", "Su viaje"), peek: t.jsxs("div", { style: { paddingBottom: 6 }, children: [
      notes,
      rs ? t.jsx(RouteBar, { lang: l, state: rs, isRider, other: other0 }) : null,
      t.jsxs("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "0 2px" }, children: [t.jsxs("div", { "aria-live": "polite", style: { minWidth: 0 }, children: [
        isRider && ph === "way" && min != null ? t.jsx(PickupIn, { lang: l, min, near: dist != null && dist < 0.15, id: r.id }) : t.jsx("h1", { "data-ow": "live-title", style: { fontSize: 26, lineHeight: 1.12, fontWeight: 800, letterSpacing: "-.02em" }, children: H1 }),
        H2 ? t.jsx("p", { "data-ow": "live-sub", style: { marginTop: 4, fontSize: 15, fontWeight: 700, opacity: 0.8 }, children: H2 }) : null,
        carT && !card ? t.jsxs("p", { style: { marginTop: 5, fontSize: 15, fontWeight: 600 }, children: [carT, car.plate ? t.jsx("span", { "data-ow": "live-plate", style: { marginLeft: 8, padding: "2px 9px", borderRadius: 7, background: "#FACC15", color: "#17130F", fontWeight: 800, letterSpacing: ".06em" }, children: car.plate }) : null] }) : carS && carS.none && isRider && (ph === "way" || ph === "here" || ph === "wait") ? t.jsx("p", { "data-ow": "live-car-none", style: { marginTop: 5, fontSize: 13.5, opacity: 0.75 }, children: T("Car details unavailable", "Datos del carro no disponibles") }) : null,
        addr ? t.jsx("p", { style: { marginTop: 5, fontSize: 14.5, lineHeight: 1.3, opacity: 0.75 }, children: addr }) : null,
        old ? t.jsx("p", { role: "status", style: { marginTop: 4, fontSize: 13.5, fontWeight: 700, color: "#B45309" }, children: T("Location from {n} min ago", "Ubicación de hace {n} min").replace("{n}", String(Math.max(1, Math.round(dp.age / 60)))) }) : isRider && ph === "way" && !dp.p ? t.jsx("p", { style: { marginTop: 4, fontSize: 13.5, opacity: 0.75 }, children: T("The car shows here once your driver shares their location.", "El carro aparece aquí cuando su conductor comparta su ubicación.") }) : null,
      ] }),
      t.jsxs("div", { style: { flex: "none", display: "flex", gap: 8 }, children: [t.jsx(Link, { to: path("oneride", "/messages"), "data-ow": "live-msg", "aria-label": T("Message {n}", "Escribir a {n}").replace("{n}", other), style: { flex: "none", width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", background: "rgba(128,128,128,.17)" }, children: t.jsx("svg", { width: 23, height: 23, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M20 11.500a8 8 0 01-11.700 7L4 20l1.400-4A8 8 0 1120 11.500z" }) }) }), t.jsx("button", { type: "button", "data-ow": "live-dots", "aria-label": T("Ride details", "Detalles del viaje"), "aria-haspopup": "dialog", onClick: () => setDet(!0), className: "ow-tap", style: { flex: "none", width: 48, height: 48, borderRadius: "50%", border: 0, display: "grid", placeItems: "center", background: "rgba(128,128,128,.17)", color: "inherit" }, children: t.jsx("svg", { width: 23, height: 23, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": !0, children: t.jsx("path", { d: "M5 14a2 2 0 100-4 2 2 0 000 4zM12 14a2 2 0 100-4 2 2 0 000 4zM19 14a2 2 0 100-4 2 2 0 000 4z" }) }) })] })] }),
      isRider ? t.jsx(PayTop, { ride: r, lang: l }) : null,
      card ? t.jsx(CarCard, { lang: l, driver: r.booked_driver_id, car, name: carT }) : null,
      t.jsx(LocHelp, { lang: l, geo: drv ? geo : null }),
      marks(rest),
    ] }), children: [
      more.length ? t.jsx("div", { "data-ow": "live-more", children: t.jsx(OwRideRows, { title: T("Other requests", "Otras solicitudes"), rows: more, lang: l, dataOw: "live-more-rows" }) }) : null,
      t.jsx("div", { ref: setRest }),
      isRider && r.status === "booked" ? t.jsx("button", { type: "button", "data-ow": "live-cancel", onClick: () => open("cancel"), className: "ow-tap", style: { display: "block", width: "100%", minHeight: 54, marginTop: 12, borderRadius: 18, border: "1.5px solid rgba(225,29,72,.6)", background: "none", color: "#E11D48", fontSize: 16, fontWeight: 800 }, children: T("Cancel ride", "Cancelar el viaje") }) : null,
      children,
    ] }),
  ] });
}
/* after the ride, driver side: the money first, then the passenger's stars, then back to the dashboard */
const TAGS = { respectful: ["Respectful", "Respetuoso"], great_conversation: ["Great conversation", "Buena conversación"], left_car_clean: ["Left the car clean", "Dejó el carro limpio"], on_time: ["On time", "Puntual"], rude: ["Rude", "Grosero"], left_mess: ["Left a mess", "Dejó desorden"], changed_plans: ["Changed the plan", "Cambió el plan"], late: ["Late", "Llegó tarde"], other: ["Other", "Otro"] };
const GOOD = ["respectful", "great_conversation", "left_car_clean", "on_time"], BAD = ["late", "rude", "left_mess", "changed_plans", "other"];
export function DriverDone({ ride: r, lang: l, other, money }) {
  const po = owPayout("oneride");
  const T = (a, b) => tr(l, a, b), [pr, setPr] = R.useState(void 0), [st, setSt] = R.useState(0), [tg, setTg] = R.useState([]), [bz, setBz] = R.useState(!1), [er, setEr] = R.useState(!1), lk = R.useRef(!1), go = useGo();
  R.useEffect(() => { let live = !0; Promise.resolve(SB.rpc("my_review_prompts")).then((x) => { if (!live) return; const p = x && !x.error && Array.isArray(x.data) ? x.data.find((q) => q.source_id === r.id) : null; setPr(p || null); }, () => live && setPr(null)); return () => { live = !1; }; }, [r.id]);
  const app = r.payment_rail === "wompi" || r.payment_rail === "card", paid = r.payment_status === "paid", amt = r.driver_amount ?? (app ? null : r.agreed_amount);
  const head = app ? (paid ? T("Payment completed", "Pago completado") : T("Payment pending", "Pago pendiente")) : T("Ride complete", "Viaje terminado"), sub = app ? (r.payout_status === "transferred" ? T("Sent to your account.", "Enviado a su cuenta.") : paid ? T("On its way to your payout account.", "En camino a su cuenta de cobro.") : T("We tell you as soon as it is paid.", "Le avisamos apenas se pague.")) : "";
  const pick = (n) => { setSt(n); setTg((x) => x.filter((k) => (n >= 4 ? GOOD : BAD).includes(k))); setEr(!1); };
  async function done() {
    if (lk.current) return; lk.current = !0; setEr(!1);
    if (pr && st) { setBz(!0); let x; try { x = await SB.rpc("submit_member_review", { p_prompt: pr.prompt_id, p_rating: st, p_tags: tg, p_comment: null }); } catch { x = { error: 1 }; } setBz(!1); if (x && x.error && !/already reviewed/i.test(String(x.error.message || ""))) { lk.current = !1; return setEr(!0); } }
    if (pr) window.owRvSkip = r.id;
    window.dispatchEvent(new Event("ow-review-check"));
    go(path("oneride", "/vehicle"));
  }
  return t.jsxs("section", { "data-ow": "driver-done", className: "card mt-3 !p-5", style: { textAlign: "center" }, children: [
    t.jsx("span", { "aria-hidden": !0, style: { width: 62, height: 62, margin: "2px auto 0", borderRadius: "50%", display: "grid", placeItems: "center", color: "#fff", background: app && !paid ? "linear-gradient(140deg,#B45309,#F59E0B)" : "linear-gradient(140deg,#0B5F58,#15C2B2)" }, children: t.jsx("svg", { width: 32, height: 32, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", children: t.jsx("path", { d: app && !paid ? "M12 7v5.500l3.500 2" : "M5 12.500l4.500 4.500L19 7.500" }) }) }),
    t.jsx("h2", { style: { marginTop: 12, fontSize: 21, fontWeight: 800 }, children: head }),
    amt != null ? t.jsx("p", { "data-ow": "driver-done-amount", style: { letterSpacing: "-.03em", lineHeight: 1.15, display: "flex", justifyContent: "center" }, children: t.jsx(Fit, { b: money(amt), size: 34, min: 16 }) }) : null,
    t.jsx(TipLine, { ride: r, isRider: !1, other, money, lang: l, big: !0 }),
    t.jsx(DriverPaid, { ride: r, lang: l, other, money, daily: !!(po && po.daily) }),
    pr ? t.jsxs("div", { "data-ow": "driver-rate", style: { marginTop: 18, paddingTop: 16, borderTop: "1px solid rgba(128,128,128,.22)" }, children: [
      t.jsx("p", { style: { fontSize: 17, fontWeight: 800 }, children: T("How was {n}?", "¿Cómo fue {n}?").replace("{n}", other) }),
      t.jsx("div", { role: "group", "aria-label": T("Stars", "Estrellas"), style: { display: "flex", justifyContent: "center", gap: 4, marginTop: 8 }, children: [1, 2, 3, 4, 5].map((n) => t.jsx("button", { type: "button", "data-ow": "driver-star-" + n, "aria-pressed": st === n, "aria-label": T("{n} of 5 stars", "{n} de 5 estrellas").replace("{n}", String(n)), onClick: () => pick(n), style: { width: 52, height: 52, border: 0, background: "none", color: st >= n ? "#F5B400" : "rgba(128,128,128,.42)", display: "grid", placeItems: "center" }, children: t.jsx("svg", { width: 38, height: 38, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": !0, children: t.jsx("path", { d: "M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z" }) }) }, n)) }),
      st ? t.jsx("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 10 }, children: (st >= 4 ? GOOD : BAD).map((k) => { const y = tg.includes(k); return t.jsx("button", { type: "button", "aria-pressed": y, "data-ow": "driver-tag-" + k, onClick: () => setTg(y ? tg.filter((q) => q !== k) : [...tg, k]), style: { minHeight: 44, padding: "0 15px", borderRadius: 99, border: 0, fontSize: 14.5, fontWeight: 700, background: y ? "#0F766E" : "rgba(128,128,128,.16)", color: y ? "#fff" : "inherit" }, children: T(...TAGS[k]) }, k); }) }) : null,
    ] }) : null,
    er ? t.jsx("p", { role: "alert", className: "text-rose-600 dark:text-rose-300", style: { marginTop: 10, fontSize: 14, fontWeight: 700 }, children: T("Your review didn't send. Tap Done again.", "Su reseña no se envió. Toque Listo de nuevo.") }) : null,
    t.jsx("button", { type: "button", "data-ow": "driver-done-go", disabled: bz || pr === void 0, onClick: () => void done(), className: "btn-primary disabled:opacity-50", style: { marginTop: 18, width: "100%", minHeight: 52, fontSize: 16.5 }, children: bz ? T("Sending…", "Enviando…") : T("Done", "Listo") }),
  ] });
}
