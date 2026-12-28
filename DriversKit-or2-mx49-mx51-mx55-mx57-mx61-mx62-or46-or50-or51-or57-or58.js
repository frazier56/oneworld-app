import { OwRode } from "./RodeWith-mx51-mx55-mx57.js";
/* mrg1 (Lee, 24 Dec 2026): one Drivers screen. The map is behind, the list pulls up over it, the cards are slim and a tap opens
   the driver's passport. One row at the top: search, Broadcast and one filter button. Signed-out people get the same look. */
import { a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
import { onPresence } from "./OwLive-or2.js";
import { RideMap, Sheet, LocHelp, useMyPos, km } from "./RideMap-fix1-mx49-mx61-mx62-or46-or50.js";
import { owRoad, owRoadOn, owSide } from "./OwRoad-mx17.js";
import { owColourName } from "./owColour-pick2.js";
import { owShort } from "./Rider3Kit-world1.js";
const HOME = { lat: 6.2205, lng: -75.5812 };
const SX = { whiteSpace: "nowrap", overflowX: "auto", scrollbarWidth: "none", minWidth: 0 };
const Ic = ({ d, s = 20, w = 2.2, children }) => t.jsxs("svg", { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: [d ? t.jsx("path", { d }) : null, children] });
/* cars by area, the same picture a visitor sees: standing on the nearest road, side by side when they share an area */
/* mx17 (Lee, 25 Dec 12:17): the cars seen in the last 3 minutes show at once while the fresh list loads */
const owCarsGet = (k) => { try { const j = JSON.parse(sessionStorage.getItem("ow-area-cars:" + k) || "null"); return j && Date.now() - j.at < 18e4 && Array.isArray(j.v) && j.v.length ? j.v : null; } catch { return null; } };
const owCarsPut = (k, v) => { try { sessionStorage.setItem("ow-area-cars:" + k, JSON.stringify({ at: Date.now(), v })); } catch {} return v; };
const owSpread = (rows) => { const at = {}; return rows.map((c, i) => { const k = c.cell_lat + "," + c.cell_lng, n = (at[k] = (at[k] || 0) + 1) - 1, a = n * 2.4 + 0.6, d = n ? 0.0045 + 0.0012 * n : 0; return { id: i + k, lat: c.cell_lat + d * Math.sin(a), lng: c.cell_lng + d * Math.cos(a), cl: c.cell_lat, cg: c.cell_lng, cls: c.vehicle_class, col: c.colour, lux: c.is_luxury, hd: (Math.round((c.cell_lat + c.cell_lng) * 100) * 47 + i * 73) % 360 }; }); };
function useAreaCars(only) {
  const ok = only ? only.slice().sort().join(",") : null, [mine, setMine] = R.useState(null);
  const geo = useMyPos(!0), me = geo.p, [cars, setCars] = R.useState(() => owCarsGet("a"));
  /* mx17: the big map starts from this place at once instead of waiting for the phone to report it again */
  R.useEffect(() => { if (me && Number.isFinite(me.lat) && Number.isFinite(me.lng)) try { sessionStorage.setItem("ow-last-pos", JSON.stringify({ lat: me.lat, lng: me.lng, at: Date.now() })); } catch {} }, [me ? me.lat : null, me ? me.lng : null]);
  /* mx17: ahead of the first tap, see owMapWarm in the map file */
  R.useEffect(() => {
    let live = !0, m = null;
    const go = () => { try { live && document.visibilityState === "visible" && m && m.owMapWarm && m.owMapWarm(); } catch {} };
    const t1 = setTimeout(() => import("./PickDriverMap-or2-mx61-mx62.js").then((x) => { m = x; go(); }, () => {}), 1200), iv = setInterval(go, 6e4);
    return () => { live = !1; clearTimeout(t1); clearInterval(iv); };
  }, [!!me]);
  R.useEffect(() => {
    let live = !0;
    const go = () => document.visibilityState === "visible" && Promise.resolve(SB.rpc("ride_visitor_map")).then((r) => {
      if (!live || !r || r.error || !Array.isArray(r.data)) return;
      setCars(owCarsPut("a", owSpread(r.data)));
    }, () => {});
    go(); const iv = setInterval(go, 45e3), off = onPresence(go);
    return () => { live = !1; clearInterval(iv); off(); };
  }, []);
  /* or2 (Lee, 25 Dec 11:24 p.m.): the sort box says one driver, the map shows one car. The server gives the areas of the listed drivers only. */
  R.useEffect(() => {
    if (ok === null) { setMine(null); return; }
    let live = !0; const ids = ok ? ok.split(",") : [];
    const go = () => { if (!ids.length) return setMine({ k: ok, v: [] }); if (document.visibilityState !== "visible") return;
      Promise.resolve(SB.rpc("ride_area_cars", { p_drivers: ids })).then((r) => { if (!live) return; r && !r.error && Array.isArray(r.data) ? setMine({ k: ok, v: owSpread(r.data) }) : setMine((o) => (o && o.k === ok && !o.bad ? o : { k: ok, bad: !0 })); }, () => { live && setMine((o) => (o && o.k === ok && !o.bad ? o : { k: ok, bad: !0 })); }); };
    const z = setTimeout(go, 150), iv = setInterval(go, 45e3), off = onPresence(go);
    return () => { live = !1; clearTimeout(z); clearInterval(iv); off(); };
  }, [ok]);
  const [rd, setRd] = R.useState(0), [late, setLate] = R.useState(!1);
  R.useEffect(() => owRoadOn(() => setRd((x) => x + 1)), []);
  R.useEffect(() => { if (!cars) return; const z = setTimeout(() => setLate(!0), 3e3); return () => clearTimeout(z); }, [!!cars]);
  const narrow = ok !== null && mine && mine.k === ok && !mine.bad, wait = ok !== null && !(mine && mine.k === ok), shown = narrow ? mine.v : wait ? (mine && mine.v) || [] : cars;
  const onMap = R.useMemo(() => (shown || []).map((c) => { const q = owRoad(c.lat, c.lng, 1); return q && q.d < 900 ? { ...c, lat: q.la, lng: q.ln, hd: owSide(q.hd, c.hd) } : q === void 0 && !late ? null : c; }).filter(Boolean), [shown, rd, late]);
  const near = (cars || []).filter((c) => !me || km(me, c) < 40), here = me && cars && cars.length > 0 && !near.length;
  const view = R.useMemo(() => (me && !here ? { lat: me.lat, lng: me.lng, zoom: 12.6 } : { ...HOME, zoom: 11.6 }), [me ? me.lat.toFixed(2) + me.lng.toFixed(2) : "", here]);
  return { geo, me, onMap, view, narrow: narrow || wait };
}
/* mx5 (Max, ONB1): cars on the map carry type and luxury only, so those two choices are applied to the map as well as the list. */
export function owMapKeep(cars, o) { o = o || {}; const cls = o.cls && o.cls.length ? o.cls : null; return cls || o.lux ? cars.filter((c) => (!cls || cls.includes(c.cls)) && (!o.lux || !!c.lux)) : cars; }
export function OwMerged({ lang, peek, children, over, onCar, lim, cls, lux, only, midK, snapK }) {
  const { geo, me, onMap: onMap0, view, narrow } = useAreaCars(only), ck = (cls || []).join(","), onMap = R.useMemo(() => narrow ? onMap0 : owMapKeep(lim != null && me ? onMap0.filter((c) => Math.max(1, Math.round(km(me, { lat: c.cl, lng: c.cg }) * 1.35 / 22 * 60 + 2)) <= lim) : onMap0, { cls: ck ? ck.split(",") : null, lux }), [onMap0, lim, me ? me.lat.toFixed(3) + "," + me.lng.toFixed(3) : "", ck, !!lux, narrow]), [h, setH] = R.useState(340), dn = R.useRef(null);
  const [snap, setSnap0] = R.useState(() => { try { const v = sessionStorage.getItem("ow-drv-snap"); return v === "low" || v === "up" ? v : "mid"; } catch { return "mid"; } });
  const setSnap = (v) => { setSnap0(v); try { typeof v === "string" && sessionStorage.setItem("ow-drv-snap", v); } catch {} };
  R.useEffect(() => { snapK && setSnap("mid"); }, [snapK]);
  return t.jsxs("div", { "data-ow": "drivers-merged", children: [
    t.jsx("style", { children: "[data-ow=drivers-merged]{--ow-vis-card:#fff}.dark [data-ow=drivers-merged]{--ow-vis-card:#1E2026}[data-ow=drivers-merged] [data-ow=driver-slim] span::-webkit-scrollbar{display:none}" }),
    /* flt1 (Lee, 24 Dec 2026): a tap on a car opens that car's driver (one tap). A tap on the map itself slides the list down
       so the map is in view. A drag is not a tap. */
    t.jsx("div", { "data-ow": "drivers-map-tap", style: { display: "contents" },
      onPointerDown: (ev) => { dn.current = { x: ev.clientX, y: ev.clientY, t: Date.now() }; },
      onClick: (ev) => { const p = dn.current; dn.current = null; if (!p || Date.now() - p.t > 700 || Math.abs(ev.clientX - p.x) + Math.abs(ev.clientY - p.y) > 12) return; snap !== "low" && setSnap("low"); },
      children: t.jsx(RideMap, { lang, car: me ? { ...me, hd: null } : null, look: null, cars: onMap, view, selId: null, onCar: (x) => { const c = (x && onMap.find((z) => z.id === x.id)) || x; onCar && onCar(c && c.cl != null ? { lat: c.cl, lng: c.cg, cls: c.cls } : null); }, pad: { top: 92, bottom: h } }) }),
    t.jsxs(Sheet, { lang, snap, setSnap, midK, top: 92, nav: 86, onH: setH, label: tr(lang, "Drivers", "Conductores"), peek: t.jsxs("div", { style: { paddingBottom: 8 }, children: [peek, t.jsx(LocHelp, { lang, geo, msg: tr(lang, "Turn on your location to see the cars near you.", "Active su ubicación para ver los carros cerca de usted.") })] }), children }),
    over || null,
  ] });
}
export function OwTitle({ lang, n, of, onInfo }) {
  return t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, minHeight: 30 }, children: [
    t.jsx("h1", { "data-ow": "drivers-title", style: { fontSize: 20, lineHeight: 1.15, fontWeight: 800, letterSpacing: "-.01em" }, children: tr(lang, "Drivers", "Conductores") }),
    t.jsx("button", { type: "button", "data-ow": "drivers-info", "aria-label": tr(lang, "How it works", "Cómo funciona"), "aria-haspopup": "dialog", onClick: onInfo, className: "ow-tap", style: { width: 44, height: 44, margin: "-9px 0", display: "grid", placeItems: "center", background: "none", border: 0, color: "inherit" },
      children: t.jsx("span", { "aria-hidden": !0, style: { width: 22, height: 22, borderRadius: 11, border: "2px solid currentColor", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800, lineHeight: 1, opacity: 0.62, fontFamily: "Georgia,serif" }, children: "i" }) }),
    n != null ? t.jsx("span", { "data-ow": "drivers-count", "aria-live": "polite", style: { marginLeft: "auto", fontSize: 13.5, fontWeight: 700, opacity: 0.7, whiteSpace: "nowrap" }, "data-of": of != null && of > n ? String(of) : void 0, "aria-label": of != null && of > n ? tr(lang, "{n} of {m} drivers", "{n} de {m} conductores").replace("{n}", String(n)).replace("{m}", String(of)) : void 0, children: of != null && of > n ? tr(lang, "{n} of {m}", "{n} de {m}").replace("{n}", String(n)).replace("{m}", String(of)) : n === 1 ? tr(lang, "1 driver", "1 conductor") : tr(lang, "{n} drivers", "{n} conductores").replace("{n}", String(n)) }) : null,
  ] });
}
/* one row: search box, Broadcast, filter. While somebody types, Broadcast steps aside so the box has room. */
export function OwTools({ lang, q, setQ, inputRef, bn, onBroadcast, fn, onFilter }) {
  const typing = !!(q && q.length), box = { height: 48, borderRadius: 16, border: 0, background: "rgba(128,128,128,.15)", color: "inherit" };
  return t.jsxs("div", { "data-ow": "drivers-tools", style: { display: "flex", alignItems: "center", gap: 8, marginTop: 8 }, children: [
    t.jsxs("label", { style: { ...box, flex: "1 1 0", minWidth: 0, display: "flex", alignItems: "center", gap: 7, paddingLeft: 12, paddingRight: typing ? 0 : 10 }, children: [
      t.jsx("span", { style: { display: "inline-flex", opacity: 0.7 }, children: t.jsx(Ic, { s: 18, d: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20.5 20.5 16 16" }) }),
      t.jsx("input", { ref: inputRef, type: "text", inputMode: "search", enterKeyHint: "search", autoComplete: "off", value: q || "", maxLength: 60, "data-ow": "drivers-search", onChange: (ev) => setQ(ev.target.value), onKeyDown: (ev) => { ev.key === "Escape" ? setQ("") : ev.key === "Enter" && ev.currentTarget.blur(); }, "aria-label": tr(lang, "Search by name or car", "Buscar por nombre o carro"), placeholder: tr(lang, "Search", "Buscar"), style: { flex: 1, minWidth: 0, width: "100%", height: 48, background: "transparent", border: 0, outline: "none", fontSize: 16, fontWeight: 600, color: "inherit", padding: 0 } }),
      typing ? t.jsx("button", { type: "button", "data-ow": "drivers-search-close", "aria-label": tr(lang, "Clear search", "Borrar búsqueda"), onClick: () => setQ(""), className: "ow-tap", style: { width: 44, height: 44, flex: "none", border: 0, background: "none", color: "inherit", display: "grid", placeItems: "center" }, children: t.jsx(Ic, { s: 18, d: "M6 6l12 12M18 6 6 18" }) }) : null,
    ] }),
    !typing && bn > 1 ? t.jsxs("button", { type: "button", "data-ow": "drivers-ask-all", "data-n": bn, onClick: onBroadcast, className: "ow-tap", title: tr(lang, "Ask all nearby drivers at once", "Pedir a todos los conductores cercanos a la vez"), style: { ...box, flex: "none", display: "inline-flex", alignItems: "center", gap: 7, padding: "0 14px", fontSize: 15, fontWeight: 800, background: "linear-gradient(110deg,#0a5f58,#0e8177)", color: "#fff", boxShadow: "0 3px 10px rgba(10,95,88,.28)" }, children: [
      t.jsx(Ic, { s: 19, w: 2.3, d: "M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4", children: t.jsx("circle", { cx: 12, cy: 12, r: 1.6, fill: "currentColor" }) }),
      t.jsx("span", { children: tr(lang, "Broadcast", "Difundir") }) ] }) : null,
    t.jsxs("button", { type: "button", "data-ow": "drivers-sort", "aria-haspopup": "dialog", "aria-label": tr(lang, "Sort and filter", "Ordenar y filtrar") + (fn ? " (" + fn + ")" : ""), onClick: onFilter, className: "ow-tap", style: { ...box, position: "relative", flex: "none", width: 48, padding: 0, display: "grid", placeItems: "center", background: fn ? "rgba(20,184,166,.22)" : box.background }, children: [
      t.jsx(Ic, { d: "M4 6h16M7 12h10M10 18h4" }),
      fn ? t.jsx("span", { "aria-hidden": !0, style: { position: "absolute", top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 99, background: "#0a7f75", color: "#fff", fontSize: 11, fontWeight: 800, display: "grid", placeItems: "center" }, children: fn }) : null ] }),
  ] });
}
/* the slim card: photo, name, car, and one short line to compare by (minutes away, stars). Everything else is in the passport. */
export function OwSlim({ d, lang, eta, me, off, fav, badge, onOpen }) {
  const name = owShort(String(d.full_name || "").trim()) || tr(lang, "Driver", "Conductor");
  const car = [[d.year, d.make, d.model].filter(Boolean).join(" "), d.colour ? owColourName(lang, d.colour) : ""].filter(Boolean).join(" · ");
  const first = me ? tr(lang, "Your car", "Su carro") : off ? tr(lang, "Offline", "Desconectado") : eta != null ? tr(lang, Math.max(1, Math.round(eta)) + " min away", "A " + Math.max(1, Math.round(eta)) + " min") : "";
  const rated = d.ride_reviews > 0 && d.ride_rating != null;
  return t.jsxs("div", { role: "button", tabIndex: 0, "data-ow": "driver-slim", "data-driver": d.driver_id, "aria-label": name, onClick: onOpen, onKeyDown: (ev) => { (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), onOpen()); }, className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 12, background: "var(--ow-vis-card)", borderRadius: 22, padding: 12, boxShadow: "0 4px 16px rgba(0,0,0,.08)", opacity: off ? 0.62 : 1, cursor: "pointer" }, children: [
    d.photo_url ? t.jsx("img", { src: d.photo_url, alt: "", loading: "lazy", width: 56, height: 56, style: { width: 56, height: 56, borderRadius: "50%", objectFit: "cover", flex: "none" } }) : t.jsx("span", { "aria-hidden": !0, style: { width: 56, height: 56, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center", background: "linear-gradient(140deg,#0B5F58,#15C2B2)", color: "#fff", fontSize: 20, fontWeight: 800 }, children: name.charAt(0).toUpperCase() }),
    t.jsxs("span", { style: { minWidth: 0, flex: 1, display: "block" }, children: [
      t.jsxs("span", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 6, rowGap: 1, minWidth: 0 }, children: [
        t.jsx("span", { "data-ow": "driver-name", style: { minWidth: 0, maxWidth: "100%", whiteSpace: "normal", overflowWrap: "anywhere", lineHeight: 1.22, fontSize: 16.5, fontWeight: 800 }, children: name }), badge || null,
        fav ? t.jsx("svg", { width: 15, height: 15, viewBox: "0 0 24 24", fill: "#e11d48", "aria-label": tr(lang, "Favorite", "Favorito"), style: { flex: "none" }, children: t.jsx("path", { d: "M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 5 6.3 5c2.3 0 3.9 1.3 5.7 3.3C13.8 6.3 15.4 5 17.7 5 21 5 23.1 8.3 21.6 11.7 19.5 16.4 12 21 12 21Z" }) }) : null ] }),
      car ? t.jsx("span", { "data-ow": "driver-car", style: { ...SX, display: "block", fontSize: 14.5, opacity: 0.78, lineHeight: 1.3 }, children: car }) : null,
      first || rated ? t.jsxs("span", { "data-ow": "driver-line", style: { ...SX, display: "block", fontSize: 14, fontWeight: 700, lineHeight: 1.4 }, children: [first, first && rated ? " · " : "", rated ? t.jsxs("span", { "data-ow": "driver-rating", children: [t.jsx("span", { style: { color: "#F5B301" }, children: "★" }), " ", Number(d.ride_rating).toFixed(1), " (", d.ride_reviews, ")"] }) : null] }) : null, me ? null : t.jsx(OwRode, { id: d.driver_id, lang }),
    ] }),
    t.jsx(Ic, { s: 20, w: 2.4, d: "M9 6l6 6-6 6" }),
  ] });
}
