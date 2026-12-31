/* go1 (Lee, 24 Dec 2026 10:09): one map and one pull-up sheet for the driver's dashboard, the driver's live ride and the passenger's live ride.
   or65: MapLibre draws the map with OpenFreeMap (no account, no key); Mapbox is only asked for the routes and the turn-by-turn steps. */
import { a as R, j as t, W as tr, s as SB, ez as useTheme } from "./index-DpAwH6VP.js";
import { d as RD } from "./index-DpAwH6VP.js";
import { owCarPic } from "./PickDriverMap-vid1b-mx61-mx62.js";
import { OWGEO } from "./PriceStepper-pin2d-mx49-or50.js";
import { OwLocAsk } from "./OwLoc-upd1-mx91.js";
const KEY = "pk.eyJ1IjoiZnJhemllcmxlZSIsImEiOiJjbXh5dzI4anowM3BmMzB0NjgzbmwzaDZvIn0.8hBcpylnloQUu6XIltStMA";
const isEs = (l) => l === "es" || l === "co";
const RED = "#E11D48";
const num = (v) => (v == null || v === "" ? NaN : Number(v));
/* ---------- points ---------- */
export function rawPt(p) {
  if (!p || typeof p !== "object") return null;
  const s = p.ll && typeof p.ll === "object" ? p.ll : p, lat = num(s.lat), lng = num(s.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng) ? { lat, lng } : null;
}
const geoMem = new Map();
function geoFor(p) {
  const r = rawPt(p);
  if (r) return Promise.resolve(r);
  const k = p && typeof p.label === "string" ? p.label.trim() : "";
  if (!k) return Promise.resolve(null);
  if (!geoMem.has(k)) geoMem.set(k, Promise.resolve().then(() => OWGEO(k, "co")).then((x) => rawPt(x), () => null).then((x) => (x || geoMem.delete(k), x)));
  return geoMem.get(k);
}
/* the ride's start, stops and end as map points; older rides only saved the address */
export function useTripPts(ride) {
  const [v, set] = R.useState(null), id = ride ? ride.id + "|" + [ride.pickup, ...(ride.stops || []), ride.dropoff].map((p) => (p && p.label) || "").join("|") : "";
  R.useEffect(() => {
    if (!ride) return void set(null);
    let on = !0;
    const all = [ride.pickup, ...(ride.stops || []), ride.dropoff], now = all.map(rawPt);
    set(now.every(Boolean) ? { id, pts: now } : null);
    now.every(Boolean) || Promise.all(all.map(geoFor)).then((x) => on && x[0] && x[x.length - 1] && set({ id, pts: x.filter(Boolean) }));
    return () => { on = !1; };
  }, [id]);
  return v && v.id === id ? v.pts : null;
}
export const km = (a, b) => {
  const r = Math.PI / 180, q = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(q)));
};
export const fmtKm = (k, l) => (k == null ? "" : k < 1 ? Math.max(10, Math.round((k * 1000) / 10) * 10) + " m" : k.toLocaleString(isEs(l) ? "es-CO" : "en-US", { maximumFractionDigits: k < 10 ? 1 : 0 }) + " km");
export const fmtMin = (m, l) => (m < 60 ? Math.max(1, Math.round(m)) + " min" : Math.floor(m / 60) + " h" + (Math.round(m % 60) ? " " + Math.round(m % 60) + " min" : ""));
export const fmtAt = (ms, l) => new Date(ms).toLocaleTimeString(isEs(l) ? "es-CO" : "en-US", { hour: "numeric", minute: "2-digit" });
/* ---------- directions ---------- */
const dirMem = new Map();
const LG = { en: "en", co: "es", es: "es", de: "de", ru: "ru", zh: "zh-Hans", pt: "pt-BR" };
export function directions(pts, { steps, lang, fresh, bearing } = {}) {
  const c = pts.map((p) => p.lng.toFixed(5) + "," + p.lat.toFixed(5)).join(";"), k = c + (steps ? "|s" + lang : "");
  const h = dirMem.get(k);
  if (h && !fresh && Date.now() - h.t < 15e4) return h.p;
  const u = "https://api.mapbox.com/directions/v5/mapbox/driving-traffic/" + c + "?geometries=geojson&overview=full&access_token=" + KEY + (steps ? "&steps=true&language=" + (LG[lang] || "en") : "") + (bearing != null ? "&bearings=" + Math.round(bearing) + ",60" + ";".repeat(pts.length - 1) : "");
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 12e3);
  const p = fetch(u, { signal: ac.signal }).then((r) => r.json()).then((d) => {
    const r = d && d.routes && d.routes[0];
    if (!r) throw new Error("no route");
    return shape(r);
  }).finally(() => clearTimeout(tm));
  dirMem.set(k, { t: Date.now(), p });
  p.catch(() => dirMem.delete(k));
  if (dirMem.size > 40) dirMem.delete(dirMem.keys().next().value);
  return p;
}
function shape(r) {
  const co = r.geometry.coordinates, cum = [0];
  for (let i = 1; i < co.length; i++) cum.push(cum[i - 1] + km({ lng: co[i - 1][0], lat: co[i - 1][1] }, { lng: co[i][0], lat: co[i][1] }));
  let at = 0;
  const st = [];
  (r.legs || []).forEach((l) => (l.steps || []).forEach((s) => { st.push({ at, type: s.maneuver.type, mod: s.maneuver.modifier || "", text: s.maneuver.instruction || "", road: s.name || "" }); at += s.distance / 1000; }));
  const k = at ? cum[cum.length - 1] / at : 1;
  st.forEach((s) => (s.at *= k));
  return { co, cum, km: r.distance / 1000, min: r.duration / 60, steps: st };
}
export function useRoute(pts, on = !0) {
  const [v, set] = R.useState({ k: "", r: null, bad: !1 }), k = on && pts && pts.length > 1 ? pts.map((p) => p.lat.toFixed(4) + "," + p.lng.toFixed(4)).join(";") : "";
  R.useEffect(() => {
    if (!k) return;
    let live = !0;
    directions(pts).then((r) => live && set({ k, r, bad: !1 }), () => live && set({ k, r: null, bad: !0 }));
    return () => { live = !1; };
  }, [k]);
  return v.k === k && k ? v : { k, r: null, bad: !1 };
}
/* where on the route is this point */
function along(r, p, from) {
  let best = null;
  const mx = 111.32 * Math.cos((p.lat * Math.PI) / 180), my = 110.54, s0 = Math.max(0, from - 3);
  for (let i = s0; i < r.co.length - 1; i++) {
    const ax = (r.co[i][0] - p.lng) * mx, ay = (r.co[i][1] - p.lat) * my, bx = (r.co[i + 1][0] - p.lng) * mx, by = (r.co[i + 1][1] - p.lat) * my, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0, d = Math.hypot(ax + u * dx, ay + u * dy);
    if (!best || d < best.d - 1e-6) best = { d, i, at: r.cum[i] + u * (r.cum[i + 1] - r.cum[i]) };
    if (best.d < 0.04 && r.cum[i] - r.cum[s0] > 2.5) break;
  }
  return best;
}
/* ---------- where is this phone ---------- */
function nativeGeo() { try { const g = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation; return g && typeof g.watchPosition === "function" ? g : null; } catch { return null; } }
export function useMyPos(on) {
  const [v, set] = R.useState({ p: null, err: 0 }), last = R.useRef(null), [n, again] = R.useState(0);
  R.useEffect(() => {
    if (!on) return;
    let dead = !1, stop = () => {};
    const ok = (g) => {
      if (dead || !g || !g.coords || !Number.isFinite(g.coords.latitude)) return;
      const c = g.coords, q = { lat: c.latitude, lng: c.longitude, acc: c.accuracy || 0, ts: Date.now(), hd: null }, b = last.current, d = b ? km(b, q) * 1000 : 0;
      q.hd = Number.isFinite(c.heading) && c.heading !== null && c.speed > 1 ? c.heading : b && d > 6 ? brg(b, q) : b ? b.hd : null;
      if (b && d < 3 && q.hd === b.hd && q.ts - b.ts < 4e3) return;
      if (!b || d > 6 || q.hd !== b.hd) last.current = q;
      window.owPosNow = { lat: q.lat, lng: q.lng, acc: q.acc, ts: q.ts };
      set({ p: q, err: 0 });
    }, no = (e) => dead || set((x) => ({ p: x.p, err: e && (e.code === 1 || /denied/i.test(String(e.message || ""))) ? 1 : 2 }));
    const g = nativeGeo();
    if (g) {
      let id = null;
      try { g.watchPosition({ enableHighAccuracy: !0, timeout: 2e4, maximumAge: 3e3 }, (p, e) => (e || !p ? no(e) : ok(p))).then((x) => { id = x; dead && g.clearWatch({ id }).catch(() => {}); }, no); } catch (e) { no(e); }
      stop = () => { id != null && g.clearWatch({ id }).catch(() => {}); };
    } else if (navigator.geolocation) {
      const w = navigator.geolocation.watchPosition(ok, no, { enableHighAccuracy: !0, timeout: 2e4, maximumAge: 3e3 });
      stop = () => navigator.geolocation.clearWatch(w);
    } else no({ code: 2 });
    return () => { dead = !0; stop(); };
  }, [on, n]);
  return { ...v, again: () => again((x) => x + 1) };
}
const brg = (a, b) => { const y = b.lat - a.lat, x = (b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180); return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360; };
/* the passenger's view of the driver's phone: read every 5 seconds, newest answer wins, gone after 5 minutes without news */
export function useDriverPos(id, on) {
  const [v, set] = R.useState({ p: null, age: null }), S = R.useRef({ ver: 0, seq: 0, at: 0, skew: 0, row: null, prev: null });
  R.useEffect(() => {
    S.current = { ver: 0, seq: 0, at: 0, skew: 0, row: null, prev: null };
    set({ p: null, age: null });
    if (!id || !on) return;
    let dead = !1;
    const s = S.current, put = () => {
      const r = s.row;
      if (!r) return set({ p: null, age: null });
      const age = Math.max(0, (Date.now() + s.skew - s.at) / 1e3);
      set(age > 300 ? { p: null, age } : { p: r, age });
    }, go = () => {
      if (document.visibilityState === "hidden") return;
      const my = ++s.seq;
      Promise.resolve(SB.rpc("ride_driver_location_get", { p_request: id })).then(({ data, error }) => {
        if (dead || my !== s.seq) return;
        if (error) return put();
        const r = Array.isArray(data) ? data[0] : data, ver = r && r.version != null ? Number(r.version) : null;
        if (ver != null) { if (ver < s.ver) return; s.ver = ver; }
        const q = rawPt(r);
        if (!q) { s.row = null; return put(); }
        const at = Date.parse(r.updated_at), sn = Date.parse(r.server_now);
        if (Number.isFinite(sn)) s.skew = sn - Date.now();
        if (Number.isFinite(at)) { if (at < s.at) return; s.at = at; }
        const b = s.prev;
        q.hd = b && km(b, q) > 0.005 ? brg(b, q) : b ? b.hd : null;
        if (!b || km(b, q) > 0.005) s.prev = q;
        s.row = q; put();
      }, () => dead || put());
    };
    go();
    const iv = setInterval(go, 5e3);
    document.addEventListener("visibilitychange", go); window.addEventListener("online", go);
    return () => { dead = !0; clearInterval(iv); document.removeEventListener("visibilitychange", go); window.removeEventListener("online", go); };
  }, [id, on]);
  return v;
}
/* ---------- the map ---------- */
/* or65: the one place that says where the map comes from. style = OpenFreeMap, osm = the spare when it fails. */
const OW_MAP = { style: (d) => "https://tiles.openfreemap.org/styles/" + (d ? "dark" : "liberty"), osm: "https://tile.openstreetmap.org/{z}/{x}/{y}.png" };
const OSM_BY = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">\u00a9 OpenStreetMap</a>';
const OFM_BY = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">\u00a9 OpenMapTiles</a> ' + OSM_BY;
const stMem = {};
let ofmOff = 0; /* after a failure the spare is used for five minutes */
const osmStyle = (d) => ({ version: 8, sources: { osm: { type: "raster", tiles: [OW_MAP.osm], tileSize: 256, maxzoom: 19, attribution: OSM_BY } }, layers: [{ id: "bg", type: "background", paint: { "background-color": d ? "#141a2a" : "#ECEAE6" } }, { id: "osm", type: "raster", source: "osm", paint: d ? { "raster-brightness-min": 0.88, "raster-brightness-max": 0.08, "raster-hue-rotate": 180, "raster-saturation": -0.4 } : {} }] });
/* their dark map is almost black; these colours keep the streets and names readable at night */
const NIGHT = [[/^background$/, "#1A2030"], [/^water$/, "#14304A"], [/^waterway/, "#1C3D5C"], [/^landuse_residential/, "#1E2536"], [/^(landcover_wood|landuse_park)/, "#1C3431"], [/^building/, "#242C3F"], [/^aeroway-area/, "#20283A"], [/^aeroway-runway/, "#333D54"], [/^aeroway/, "#2B3449"], [/^road_/, "#2B3449"], [/^highway_path/, "#2B3449"], [/^highway_minor/, "#39445C"], [/^highway_major_casing|^highway_motorway_casing/, "#151A28"], [/^highway_major/, "#4C5975"], [/^highway_motorway/, "#66759A"], [/^railway.*dash/, "#1A2030"], [/^railway/, "#3A445B"]];
const night = (x) => { x.layers.forEach((l) => {
  const p = l.paint || (l.paint = {});
  if (l.type === "symbol") { if (p["text-color"]) { p["text-color"] = /^highway/.test(l.id) ? "#A9B5CC" : "#C6CFDF"; p["text-halo-color"] = "#151A28"; p["text-halo-width"] = 1.2; } return; }
  const c = NIGHT.find((n) => n[0].test(l.id)); if (!c || !/^(background|fill|line)$/.test(l.type)) return;
  p[l.type + "-color"] = c[1]; if (p["fill-outline-color"]) p["fill-outline-color"] = "#2C3549";
}); return x; };
function mapStyle(d) {
  if (Date.now() < ofmOff) return Promise.resolve({ src: "osm", style: osmStyle(d) });
  const k = d ? "d" : "l";
  if (!stMem[k]) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 7e3);
    stMem[k] = fetch(OW_MAP.style(d), { signal: ac.signal }).then((r) => { if (!r.ok) throw new Error("style " + r.status); return r.json(); }).then((x) => {
      if (!x || !Array.isArray(x.layers) || !x.sources || !x.sources.openmaptiles) throw new Error("style");
      x.sources.openmaptiles.attribution = OFM_BY;
      return d ? night(x) : x;
    }).finally(() => clearTimeout(tm));
    stMem[k].catch(() => { delete stMem[k]; });
  }
  return stMem[k].then((style) => ({ src: "openmaptiles", style }), () => { if (navigator.onLine !== !1) ofmOff = Date.now() + 3e5; return { src: "osm", style: osmStyle(d) }; });
}
let glP = null;
function loadGl() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (glP) return glP;
  glP = new Promise((ok, no) => {
    if (!document.querySelector('link[href="/ow-mlgl-5242.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/ow-mlgl-5242.css"; document.head.append(l); }
    const s = document.createElement("script"); s.src = "/ow-mlgl-5242.js"; s.onload = () => (window.maplibregl ? ok(window.maplibregl) : no(new Error("gl"))); s.onerror = () => { s.remove(); no(new Error("gl")); };
    document.head.append(s);
  });
  glP.catch(() => { glP = null; });
  return glP;
}
const LINE = (r) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: r ? r.co : [] } });
const CSS = `
.ow-gl .maplibregl-ctrl-bottom-left,.ow-gl .maplibregl-ctrl-bottom-right{bottom:var(--ow-map-b,0px);transition:bottom .28s cubic-bezier(.2,.8,.2,1)}
.ow-gl .maplibregl-ctrl-attrib.maplibregl-ctrl{font-size:10px;line-height:1.5;padding:1px 6px;border-radius:6px 0 0 0;max-width:min(calc(100vw - 162px),166px);text-align:right;background:rgba(255,255,255,.72);color:#333}.ow-gl .maplibregl-ctrl-attrib a{color:inherit;display:inline-block;white-space:nowrap}@media(max-width:345px){.ow-gl .maplibregl-ctrl-attrib.maplibregl-ctrl{font-size:9px;padding:1px 4px}}.dark .ow-gl .maplibregl-ctrl-attrib.maplibregl-ctrl{background:rgba(20,26,42,.72);color:#D7DCE6}.ow-gl .maplibregl-canvas{outline:none}
.ow-gl-off .maplibregl-control-container{display:none}
.ow-pin{width:30px;height:30px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);display:grid;place-items:center;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.32);font:800 13px Inter,system-ui,sans-serif;color:#fff}
.ow-pin i{transform:rotate(45deg);font-style:normal}
.ow-tag{padding:6px 11px;border-radius:99px;font:800 13px/1.1 Inter,system-ui,sans-serif;color:#fff;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.3);border:1.5px solid rgba(255,255,255,.9)}
.ow-me{width:22px;height:22px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 7px rgba(37,99,235,.2),0 2px 6px rgba(0,0,0,.35)}
.ow-carm img{display:block;filter:drop-shadow(0 3px 5px rgba(0,0,0,.38))}`;
/* trip = the ride (solid line, A to B). pick = the way to the passenger (red dots). car = the moving car. nav = follow the car, heading up. */
/* the moving car stays on the drawn way when its phone is within 40 metres of it */
function onWay(c, r) {
  if (!c || !r || !r.co || r.co.length < 2) return c;
  const b = along(r, c, 0);
  if (!b || b.d > 0.04) return c;
  const A = r.co[b.i], B = r.co[b.i + 1], L = r.cum[b.i + 1] - r.cum[b.i], u = L ? Math.max(0, Math.min(1, (b.at - r.cum[b.i]) / L)) : 0, h = L ? brg({ lat: A[1], lng: A[0] }, { lat: B[1], lng: B[0] }) : c.hd;
  return { ...c, lng: A[0] + (B[0] - A[0]) * u, lat: A[1] + (B[1] - A[1]) * u, hd: c.hd == null || Math.abs(((h - c.hd + 540) % 360) - 180) < 50 ? h : c.hd };
}
export function RideMap({ lang, pts, trip, pick, car: car0, look, nav, pad, onReady, tagTrip, tagPick, dim, end, cars, view, onCar, selId }) {
  const car = look ? onWay(car0, pick || trip) : car0;
  const box = R.useRef(null), M = R.useRef(null), [st, setSt] = R.useState("load"), [free, setFree] = R.useState(!1), dark = useTheme().theme === "dark", P = R.useRef({});
  P.current = { pts, trip, pick, car, look, nav, pad, dark, free, tagTrip, tagPick, end, cars, view, onCar, selId };
  const [n, retry] = R.useState(0);
  R.useEffect(() => {
    let dead = !1, map = null, ro = null;
    const tm = setTimeout(() => { M.current || dead || setSt("bad"); }, 2e4);
    const d0 = P.current.dark;
    Promise.all([loadGl(), mapStyle(d0)]).then(([gl, first]) => {
      if (dead || !box.current) return;
      const q = P.current, c = q.car || (q.pts && q.pts[0]) || { lat: 6.2442, lng: -75.5812 };
      map = new gl.Map({ container: box.current, style: first.style, center: [c.lng, c.lat], zoom: q.car || q.pts ? 13.5 : 11, attributionControl: !1, pitchWithRotate: !1, fadeDuration: 0, validateStyle: !1, locale: isEs(lang) ? { "Map.Title": "Mapa", "Marker.Title": "Marcador en el mapa" } : void 0 });
      map.addControl(new gl.AttributionControl({ compact: !1 }), "bottom-right");
      const me = M.current = { gl, map, mk: {}, dark: d0, ok: !1, src: first.src, got: !1, miss: 0, tk: 0 };
      /* no picture yet: first the spare map, and only then the message */
      const watch = () => { clearTimeout(me.tm); me.tm = setTimeout(function f() { if (dead || me.got) return; if (document.hidden) { me.tm = setTimeout(f, 4e3); return; } step(); }, me.src === "osm" ? 14e3 : 9e3); };
      const use = (x) => { me.src = x.src; me.got = !1; me.miss = 0; me.ok = !1; map.setStyle(x.style, { diff: !1 }); watch(); };
      const step = () => {
        if (dead) return;
        if (me.src !== "osm") { if (navigator.onLine !== !1) ofmOff = Date.now() + 3e5; me.tk++; use({ src: "osm", style: osmStyle(me.dark) }); return; }
        clearTimeout(me.tm); me.got || setSt("bad");
      };
      me.put = (d) => { me.dark = d; me.ok = !1; const k = ++me.tk; mapStyle(d).then((x) => { dead || k !== me.tk || use(x); }); };
      map.on("sourcedata", (e) => { if (dead || e.sourceId !== me.src || !e.tile || e.tile.state !== "loaded") return; me.miss = 0; if (me.got) return; me.got = !0; clearTimeout(me.tm); me.ok && setSt("ok"); });
      window.__owGl = map;
      const layers = () => {
        const d = M.current.dark;
        if (map.getSource("trip")) return;
        for (const k of ["trip", "pick"]) map.addSource(k, { type: "geojson", data: LINE(null) });
        const L = { "line-cap": "round", "line-join": "round" }, w = (a, b) => ["interpolate", ["linear"], ["zoom"], 10, a, 17, b];
        map.addLayer({ id: "trip-c", type: "line", source: "trip", layout: L, paint: { "line-color": d ? "#0B0F1A" : "#ffffff", "line-width": w(8, 16) } });
        map.addLayer({ id: "trip-l", type: "line", source: "trip", layout: L, paint: { "line-color": d ? "#2DD4BF" : "#17130F", "line-width": w(4.5, 10) } });
        map.addLayer({ id: "pick-c", type: "line", source: "pick", layout: L, paint: { "line-color": d ? "#0B0F1A" : "#ffffff", "line-width": w(8, 15), "line-opacity": 0.85 } });
        map.addLayer({ id: "pick-l", type: "line", source: "pick", layout: L, paint: { "line-color": d ? "#FB7185" : RED, "line-width": w(5, 9), "line-dasharray": [0.05, 1.7] } });
      };
      map.on("style.load", () => { if (dead) return; layers(); M.current.ok = !0; clearTimeout(tm); setSt("ok"); draw(); frame(!0); onReady && onReady(); });
      map.on("error", (e) => { if (dead || !e || e.sourceId !== me.src || navigator.onLine === !1 && me.got) return; me.miss++; if (!me.got ? !e.tile || me.miss >= 3 : me.src !== "osm" && me.miss >= 8) step(); });
      watch(); P.current.dark !== d0 && me.put(P.current.dark);
      const u = (e) => { if (e && e.originalEvent) setFree(!0); };
      map.on("moveend", () => { P.current.nav || draw(); });
      map.on("dragstart", u); map.on("zoomstart", u); map.on("rotatestart", u);
      ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => map.resize()) : null; ro && ro.observe(box.current);
    }).catch(() => dead || setSt("bad"));
    return () => { dead = !0; clearTimeout(tm); M.current && clearTimeout(M.current.tm); ro && ro.disconnect(); M.current = null; map && map.remove(); };
  }, [n]);
  R.useEffect(() => { const s = M.current; if (!s || s.dark === dark) return; s.put(dark); }, [dark]);
  /* back on line: try again without a tap */
  R.useEffect(() => { if (st !== "bad") return; const f = () => { setSt("load"); retry((x) => x + 1); }; window.addEventListener("online", f); return () => window.removeEventListener("online", f); }, [st]);
  function mark(k, at, make, opt) {
    const s = M.current;
    if (!at) { if (s.mk[k]) { s.mk[k].m.remove(); delete s.mk[k]; } return null; }
    if (!s.mk[k]) { const el = document.createElement("div"); s.mk[k] = { el, m: new s.gl.Marker({ element: el, anchor: "center", ...opt }).setLngLat([at.lng, at.lat]).addTo(s.map) }; }
    s.mk[k].m.setLngLat([at.lng, at.lat]); make(s.mk[k].el);
    return s.mk[k];
  }
  function draw() {
    const s = M.current, q = P.current;
    if (!s || !s.ok) return;
    const set = (k, r) => { const x = s.map.getSource(k); x && x.setData(LINE(r)); };
    set("trip", q.trip); set("pick", q.pick);
    const pin = (tx, bg) => (el) => { el.innerHTML = '<div class="ow-pin" style="background:' + bg + '"><i>' + tx + "</i></div>"; };
    const p = q.pts || [], last = p.length - 1;
    for (let i = 0; i < 8; i++) mark("p" + i, p[i] || null, pin(i === last && (i > 0 || q.end) ? "B" : i === 0 && !q.end ? "A" : String(q.end ? i + 1 : i), i === 0 && !(q.end) ? "#0F766E" : i === last ? "#17130F" : "#6B7280"), { offset: [0, -20] });
    const mid = (r, f) => { if (!r || !r.co.length) return null; const a0 = s.map.project(r.co[0]), a1 = s.map.project(r.co[r.co.length - 1]); if (Math.hypot(a0.x - a1.x, a0.y - a1.y) < 130) return null; const w = r.cum[r.cum.length - 1] * f; let i = r.cum.findIndex((x) => x >= w); i = i < 0 ? 0 : i; return { lng: r.co[i][0], lat: r.co[i][1] }; };
    const tag = (tx, bg) => (el) => { el.innerHTML = ""; const d = document.createElement("div"); d.className = "ow-tag"; d.style.background = bg; d.textContent = tx; el.append(d); };
    mark("tt", q.tagTrip && !q.nav ? mid(q.trip, 0.5) : null, tag(q.tagTrip, "#17130F"));
    mark("tp", q.tagPick && !q.nav ? mid(q.pick, 0.5) : null, tag(q.tagPick, RED));
    /* cars seen by a visitor: tappable */
    if (q.cars) {
      const seen = new Set();
      q.cars.forEach((x) => { const k = "v" + x.id; seen.add(k); const m = mark(k, x, (el) => {
        el.style.zIndex = q.selId === x.id ? 3 : 1;
        const g = x.cls + x.col + (q.selId === x.id); if (el.dataset.k === g) return; el.dataset.k = g; el.dataset.ow = "vis-map-car";
        let v = null; try { v = owCarPic(x.cls, x.col, x.hd || 0); } catch {}
        const bt = document.createElement("button"); bt.type = "button"; bt.setAttribute("aria-label", tr(lang, "Car on the map", "Carro en el mapa"));
        bt.style.cssText = "width:56px;height:56px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:" + (q.selId === x.id ? "rgba(21,194,178,.32);box-shadow:0 0 0 3px #15C2B2" : "transparent");
        bt.innerHTML = v ? '<img alt="" style="width:' + v.w * 1.1 + "px;height:" + v.h * 1.1 + "px;transform:rotate(" + (v.rot || 0) + 'deg)">' : '<span class="ow-me"></span>';
        if (v) bt.firstChild.src = v.href;
        bt.onclick = (e) => { e.stopPropagation(); P.current.onCar && P.current.onCar(x); };
        el.replaceChildren(bt);
      }); });
      Object.keys(s.mk).forEach((k) => { if (k[0] === "v" && !seen.has(k)) { s.mk[k].m.remove(); delete s.mk[k]; } });
    }
    const c = q.car;
    mark("car", c, (el) => {
      el.dataset.ow = "map-car";
      if (!q.look) { el.innerHTML = '<div class="ow-me"></div>'; return; }
      const b = s.map.getBearing(), h = (((c.hd == null ? 0 : c.hd) - b) % 360 + 360) % 360;
      let v = null; try { v = owCarPic(q.look.cls, q.look.col, h); } catch {}
      if (!v) { el.innerHTML = '<div class="ow-me"></div>'; return; }
      const z = q.nav ? 1.75 : 1.35, key = v.href + v.rot + z;
      if (el.dataset.k === key) return;
      el.dataset.k = key; el.className = (el.className.replace(/ ?ow-carm/, "")) + " ow-carm";
      el.innerHTML = '<img alt="" width="' + v.w * z + '" height="' + v.h * z + '" style="width:' + v.w * z + "px;height:" + v.h * z + "px;transform:rotate(" + (v.rot || 0) + 'deg)">';
      el.firstChild.onerror = () => { el.innerHTML = '<div class="ow-me"></div>'; }; el.firstChild.src = v.href;
    });
  }
  function frame(now) {
    const s = M.current, q = P.current;
    if (!s || !s.ok || q.free) return;
    const pd = q.pad || {}, H = s.map.getContainer().clientHeight || 600, top = pd.top || 90, bot = Math.min(pd.bottom || 0, H - top - 120), still = matchMedia("(prefers-reduced-motion: reduce)").matches || now;
    if (q.nav && q.car) {
      s.map.easeTo({ center: [q.car.lng, q.car.lat], zoom: q.nav === "far" ? 14.5 : 16.6, pitch: 48, bearing: q.car.hd == null ? s.map.getBearing() : q.car.hd, padding: { top: top + 90, bottom: bot, left: 0, right: 0 }, duration: still ? 0 : 900, easing: (x) => x });
      return;
    }
    if (q.view) { s.map.easeTo({ center: [q.view.lng, q.view.lat], zoom: q.view.zoom || 12.5, pitch: 0, bearing: 0, padding: { top, bottom: bot, left: 0, right: 0 }, duration: still ? 0 : 650 }); return; }
    const b = new s.gl.LngLatBounds(), ad = (r) => r && r.co.forEach((c) => b.extend(c));
    ad(q.trip); ad(q.pick); (q.pts || []).forEach((p) => b.extend([p.lng, p.lat]));
    if (q.car && (q.pick || !q.pts || !q.trip)) b.extend([q.car.lng, q.car.lat]);
    if (b.isEmpty()) return;
    const w = s.map.getContainer().clientWidth;
    s.map.fitBounds(b, { padding: { top: top + 46, bottom: Math.max(10, bot + ((q.pts || []).length ? 76 : 24)), left: Math.min(52, w / 6), right: Math.min(64, w / 6) }, maxZoom: 15.2, pitch: 0, bearing: 0, duration: still ? 0 : 650 });
  }
  const kP = pts ? pts.map((p) => p.lat.toFixed(5) + p.lng.toFixed(5)).join() : "", carK = car ? car.lat.toFixed(5) + car.lng.toFixed(5) + "|" + car.hd : "";
  R.useEffect(() => { setFree(!1); }, [kP, !!nav]);
  R.useEffect(() => { draw(); }, [kP, trip, pick, carK, look && look.cls, look && look.col, nav, tagTrip, tagPick, free, st, cars, selId]);
  R.useEffect(() => { frame(); }, [kP, trip, pick, nav || (!trip && !pick) ? carK : !!car, nav, pad && pad.top, pad && pad.bottom, free, st, view]);
  const b = (pad && pad.bottom) || 0;
  return t.jsxs("div", { "data-ow": "ride-map", "data-state": st, className: "ow-gl" + (((pad && pad.bottom) || 0) > window.innerHeight * 0.75 ? " ow-gl-off" : ""), style: { position: "fixed", inset: 0, zIndex: 5, background: dark ? "#141a2a" : "#ECEAE6", "--ow-map-b": b + 6 + "px", opacity: dim ? 0.6 : 1 }, children: [
    t.jsx("style", { children: CSS }),
    t.jsx("div", { ref: box, className: "mapboxgl-map", style: { position: "absolute", inset: 0 }, role: "region", "aria-label": tr(lang, "Map", "Mapa") }),
    st === "bad" ? t.jsxs("div", { role: "alert", style: { position: "absolute", zIndex: 6, left: "50%", transform: "translateX(-50%)", width: "min(300px,calc(100vw - 48px))", top: "26%", textAlign: "center", padding: "14px 16px 8px", borderRadius: 20, background: dark ? "#232B3E" : "#fff", color: dark ? "#fff" : "#17130F", boxShadow: "0 10px 26px rgba(0,0,0,.22)" }, children: [t.jsx("p", { className: "text-[15px] font-bold", children: tr(lang, "The map didn't load.", "El mapa no cargó.") }), t.jsx("button", { type: "button", onClick: () => { setSt("load"); retry((x) => x + 1); }, className: "ow-tap mt-2 min-h-[44px] px-4 text-[14.5px] font-bold underline underline-offset-4", children: tr(lang, "Try again", "Intentar de nuevo") })] }) : null,
    free && st === "ok" ? t.jsx("button", { type: "button", "data-ow": "map-recenter", "aria-label": tr(lang, "Center the map", "Centrar el mapa"), onClick: () => setFree(!1), style: { position: "absolute", right: 14, bottom: b + 40, width: 50, height: 50, borderRadius: "50%", display: "grid", placeItems: "center", background: dark ? "#3A3F4A" : "#fff", color: dark ? "#fff" : "#17130F", boxShadow: "0 6px 18px rgba(0,0,0,.28)", border: 0 }, children: t.jsx("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M12 3v3M12 18v3M3 12h3M18 12h3M12 7a5 5 0 100 10 5 5 0 000-10z" }) }) }) : null,
  ] });
}
/* ---------- the sheet: three stops, dragged by the thumb ---------- */
export function Sheet({ lang, snap, setSnap, peek, top, nav, children, onH, label, midK }) {
  const el = R.useRef(null), body = R.useRef(null), pk = R.useRef(null), D = R.useRef(null), dark = useTheme().theme === "dark", [vh, setVh] = R.useState(() => window.innerHeight), [ph, setPh] = R.useState(180), [dy, setDy] = R.useState(null), [kb, setKb] = R.useState(0), foot = nav || 0;
  /* the PIN box stays above the phone's keyboard */
  R.useEffect(() => { const v = window.visualViewport; if (!v) return; const f = () => { const k = Math.round(window.innerHeight - v.height - v.offsetTop); setKb(k > 90 && v.scale < 1.05 ? k : 0); }; v.addEventListener("resize", f); v.addEventListener("scroll", f); return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); }; }, []);
  R.useEffect(() => { const f = () => setVh(window.innerHeight); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  R.useEffect(() => { if (!pk.current || typeof ResizeObserver !== "function") return; const f = () => pk.current && setPh(pk.current.offsetHeight), o = new ResizeObserver(f); o.observe(pk.current); f(); return () => o.disconnect(); }, []);
  const full = vh - top, low = Math.min(full * 0.72, ph + 30 + foot), mid = Math.max(low + 40, Math.min(full - 60, Math.round(vh * (midK || 0.56)))), H = { up: full, mid: Math.min(mid, full), low }, h = dy == null ? H[snap] : Math.max(low * 0.8, Math.min(full, dy));
  const S = R.useRef(null); S.current = { H, snap, full, h };
  R.useEffect(() => { onH && onH(H[snap]); }, [H[snap]]);
  R.useEffect(() => { if (snap !== "up" && body.current) body.current.scrollTop = 0; }, [snap]);
  /* touch: a pull anywhere on the sheet moves it; once it is all the way up, the list scrolls until it is back at its top */
  R.useEffect(() => {
    const e0 = el.current; if (!e0) return;
    const stop = (x) => x.closest && x.closest('[data-ow="ride-slide"],input,textarea,select,[data-nodrag]');
    const down = (y, x, tg) => { D.current = stop(tg) ? null : { y, x, h: S.current.h, on: !1, t: Date.now(), ly: y, v: 0, grab: !!(tg.closest && tg.closest("[data-grab]")), tap: !!(tg.closest && tg.closest('a,button:not([data-ow="sheet-grab"])')) }; };
    const move = (y, x) => {
      const d = D.current; if (!d) return !1;
      const g = y - d.y;
      if (!d.on) {
        const lim = d.tap ? 18 : 7; /* or46: a finger that slips a little on a button still taps it */
        if (Math.abs(g) < lim && Math.abs(x - d.x) < lim) return !1;
        if (Math.abs(x - d.x) > Math.abs(g)) { D.current = null; return !1; }
        const sc = body.current ? body.current.scrollTop : 0;
        if (S.current.snap === "up" && !d.grab && (g < 0 || sc > 1)) { D.current = null; return !1; }
        d.on = !0; d.y = y;
      }
      const n = Date.now(); d.v = (y - d.ly) / Math.max(1, n - d.t); d.t = n; d.ly = y;
      setDy(d.h - (y - d.y)); return !0;
    };
    const up = () => {
      const d = D.current; D.current = null;
      if (!d || !d.on) return;
      const { H } = S.current, cur = d.h - (d.ly - d.y), o = ["low", "mid", "up"]; let to;
      if (Math.abs(d.v) > 0.45) { const c = o.filter((k) => (d.v < 0 ? H[k] > cur - 1 : H[k] < cur + 1)); to = d.v < 0 ? c[0] || "up" : c[c.length - 1] || "low"; }
      else to = o.reduce((a, b) => (Math.abs(H[b] - cur) < Math.abs(H[a] - cur) ? b : a));
      setDy(null); setSnap(to); d.done = 1; e0.dataset.just = String(Date.now());
    };
    const ts = (e) => e.touches.length === 1 && down(e.touches[0].clientY, e.touches[0].clientX, e.target), tm = (e) => { if (move(e.touches[0].clientY, e.touches[0].clientX) && e.cancelable) e.preventDefault(); };
    const md = (e) => { if (e.pointerType === "touch" || e.button || !(e.target.closest && e.target.closest("[data-grab]"))) return; down(e.clientY, e.clientX, e.target); const mm = (q) => move(q.clientY, q.clientX), mu = () => { up(); window.removeEventListener("pointermove", mm); window.removeEventListener("pointerup", mu); }; window.addEventListener("pointermove", mm); window.addEventListener("pointerup", mu); };
    const wh = (e) => { const s = S.current.snap, sc = body.current ? body.current.scrollTop : 0; if (s !== "up" && e.deltaY > 8) setSnap("up"); else if (s === "up" && sc <= 0 && e.deltaY < -30) setSnap("mid"); };
    const cl = (e) => { if (Date.now() - Number(e0.dataset.just || 0) < 250) { e.preventDefault(); e.stopPropagation(); } };
    const fi = (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(checkbox|radio|range)$/.test(e.target.type)) setSnap("up"); };
    e0.addEventListener("touchstart", ts, { passive: !0 }); e0.addEventListener("touchmove", tm, { passive: !1 }); e0.addEventListener("touchend", up); e0.addEventListener("touchcancel", up); e0.addEventListener("pointerdown", md); e0.addEventListener("wheel", wh, { passive: !0 }); e0.addEventListener("click", cl, !0); e0.addEventListener("focusin", fi);
    return () => { e0.removeEventListener("touchstart", ts); e0.removeEventListener("touchmove", tm); e0.removeEventListener("touchend", up); e0.removeEventListener("touchcancel", up); e0.removeEventListener("pointerdown", md); e0.removeEventListener("wheel", wh); e0.removeEventListener("click", cl, !0); e0.removeEventListener("focusin", fi); };
  }, []);
  const next = () => { if (Date.now() - Number((el.current && el.current.dataset.just) || 0) < 250) return; setSnap(snap === "mid" ? "up" : "mid"); };
  return t.jsxs("section", { ref: el, "data-ow": "ow-sheet", "data-snap": snap, "aria-label": label, style: { position: "fixed", zIndex: 30, left: 0, right: 0, bottom: kb, margin: "0 auto", maxWidth: 560, height: full, transform: "translateY(" + Math.round(full - h) + "px)", transition: dy == null ? "transform .3s cubic-bezier(.2,.85,.25,1)" : "none", willChange: "transform", display: "flex", flexDirection: "column", background: dark ? "#121419" : "#F4F4F2", borderRadius: "28px 28px 0 0", boxShadow: "0 -10px 34px rgba(20,16,12," + (dark ? ".6" : ".2") + ")" }, children: [
    t.jsx("button", { type: "button", "data-grab": "", "data-ow": "sheet-grab", "aria-expanded": snap !== "low", "aria-label": snap === "mid" ? tr(lang, "Show everything", "Ver todo") : tr(lang, "Show the map", "Ver el mapa"), onClick: next, style: { flex: "none", height: 30, width: "100%", display: "grid", placeItems: "center", background: "none", border: 0, touchAction: "none", cursor: "grab" }, children: t.jsx("span", { "aria-hidden": !0, style: { width: 46, height: 5, borderRadius: 9, background: dark ? "rgba(255,255,255,.34)" : "rgba(23,19,15,.26)" } }) }),
    t.jsxs("div", { ref: body, "data-ow": "sheet-body", style: { flex: 1, minHeight: 0, overflowY: snap === "up" && dy == null ? "auto" : "hidden", overscrollBehavior: "contain", padding: "0 16px " + (foot + 28) + "px" }, children: [t.jsx("div", { ref: pk, "data-grab": "", style: { touchAction: "none" }, children: peek }), t.jsx("div", { "aria-hidden": snap === "low" || void 0, inert: snap === "low" ? "" : void 0, style: { opacity: snap === "low" && dy == null ? 0 : 1, transition: "opacity .2s" }, children })] }),
  ] });
}
/* ---------- turn by turn ---------- */
const VK = "ow_ride_voice";
export const canTalk = () => { try { return "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function"; } catch { return !1; } };
const voiceOn = () => { try { return localStorage.getItem(VK) !== "0"; } catch { return !0; } };
function talk(x, l) { if (!canTalk() || !voiceOn()) return; try { const u = new SpeechSynthesisUtterance(x); u.lang = { en: "en-US", co: "es-CO", es: "es-ES", de: "de-DE", ru: "ru-RU", zh: "zh-CN", pt: "pt-BR" }[l] || "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} }
export function useNav({ on, pos, via, lang, quiet }) {
  const [r, setR] = R.useState(null), [v, setV] = R.useState(null), S = R.useRef({ i: 0, off: 0, at: 0, busy: !1, said: {}, k: "", seen: 0 }), k = on && via && via.length ? via.map((p) => p.lat.toFixed(5) + "," + p.lng.toFixed(5)).join(";") : "";
  const get = (p, fresh) => {
    const s = S.current; if (s.busy || !k) return; s.busy = !0; s.at = Date.now(); s.q = { lat: p.lat, lng: p.lng };
    const kk = k, left = via.slice(Math.min(s.seen, via.length - 1));
    directions([p, ...left], { steps: !0, lang, fresh, bearing: p.hd }).then((x) => { if (S.current.k !== kk) return; s.i = 0; s.off = 0; s.said = {}; setR(x); setV((o) => ({ ...(o || {}), bad: !1 })); }, () => S.current.k === kk && setV((o) => ({ ...(o || {}), bad: !0 }))).finally(() => { s.busy = !1; });
  };
  R.useEffect(() => { S.current = { i: 0, off: 0, at: 0, busy: !1, said: {}, k, seen: 0 }; setR(null); setV(null); }, [k]);
  R.useEffect(() => {
    if (!k || !pos) return;
    const s = S.current;
    while (s.seen < via.length - 1 && km(pos, via[s.seen]) < 0.07) { s.seen++; s.at = 0; }
    if (!r) { if (Date.now() - s.at > 4e3) get(pos); return; }
    const a = along(r, pos, s.i), slack = Math.max(0.06, Math.min(0.15, (pos.acc || 0) / 700));
    s.off = a.d > slack ? s.off + 1 : 0;
    /* off the line: a new way only once the car has really moved, so a car parked beside the road keeps its first instruction */
    if (s.off >= 2 && Date.now() - s.at > 6e3 && (!s.q || km(s.q, pos) > 0.04)) return get(pos, !0);
    if (Date.now() - s.at > 18e4) get(pos, !0);
    if (s.off && s.i) return;
    if (!s.off) s.i = a.i;
    const T = r.cum[r.cum.length - 1] || 0.001, left = Math.max(0, T - a.at), ix = r.steps.findIndex((x) => x.at > a.at + 0.012), nx = ix < 0 ? r.steps[r.steps.length - 1] : r.steps[ix], to = nx ? Math.max(0, nx.at - a.at) : left;
    setV({ next: nx, to, km: (left * r.km) / T, min: (r.min * left) / T, bad: !1 });
    if (nx && !quiet && voiceOn()) { const near = to < 0.06 ? "n" : to < 0.3 ? "f" : "", key = nx.at + near; if (near && !s.said[key]) { s.said[key] = 1; if (near === "n") s.said[nx.at + "f"] = 1; talk((near === "f" ? tr(lang, "In {n}, ", "En {n}, ").replace("{n}", fmtKm(to, lang).replace(" m", tr(lang, " meters", " metros")).replace(" km", tr(lang, " kilometers", " kilómetros"))) : "") + nx.text, lang); } }
  }, [k, r, pos && pos.ts]);
  return { route: r, ...(v || {}) };
}
const ARW = { straight: ["M12 21V4M5.500 10.500L12 4l6.500 6.500", 0, 1], right: ["M6 21v-8a4 4 0 014-4h9M14 3.500L19.500 9 14 14.500", 0, 1] };
function Arrow({ s }) {
  const m = (s && s.mod) || "", ty = (s && s.type) || "";
  const p = { width: 34, height: 34, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" } };
  if (ty === "arrive") return t.jsx("svg", { ...p, children: t.jsx("path", { d: "M12 21s7-6.300 7-11.500A7 7 0 005 9.500C5 14.700 12 21 12 21zM12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z" }) });
  if (/roundabout|rotary/.test(ty)) return t.jsx("svg", { ...p, children: t.jsx("path", { d: "M12 21v-5M12 16a4.500 4.500 0 110-9 4.500 4.500 0 013.200 7.700M16 9l4-4M20 5h-4M20 5v4" }) });
  if (m === "uturn") return t.jsx("svg", { ...p, children: t.jsx("path", { d: "M7 21V9.500a5 5 0 0110 0V16M13 12.500l4 4 4-4" }) });
  const l = /left/.test(m), sl = /slight/.test(m), sh = /sharp/.test(m), A = !/left|right/.test(m) || sl ? ARW.straight : ARW.right;
  return t.jsx("svg", { ...p, style: { flex: "none", transform: (l && !sl ? "scaleX(-1) " : "") + (sl ? "rotate(" + (l ? -38 : 38) + "deg)" : sh ? "rotate(35deg)" : "") }, children: t.jsx("path", { d: A[0] }) });
}
export function NavBar({ lang, nav, wait, onBack }) {
  const [vo, setVo] = R.useState(voiceOn), n = nav && nav.next;
  const rb = { width: 46, height: 46, borderRadius: "50%", display: "grid", placeItems: "center", flex: "none", border: 0, background: "rgba(255,255,255,.14)", color: "#fff" };
  return t.jsxs("div", { "data-ow": "nav-bar", role: "status", "aria-live": "off", style: { position: "fixed", zIndex: 31, top: "calc(10px + var(--safe-area-inset-top,env(safe-area-inset-top,0px)))", left: 12, right: 12, maxWidth: 536, margin: "0 auto", minHeight: 84, borderRadius: 26, padding: "12px 12px 12px 18px", display: "flex", alignItems: "center", gap: 14, color: "#fff", background: "linear-gradient(120deg,#0B4F4A,#0F766E)", boxShadow: "0 12px 28px rgba(8,60,56,.42)" }, children: [
    n ? t.jsx(Arrow, { s: n }) : null,
    t.jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [
      n ? t.jsx("p", { "data-ow": "nav-dist", style: { fontSize: 24, fontWeight: 800, lineHeight: 1.05, letterSpacing: "-.02em" }, children: fmtKm(nav.to, lang) }) : null,
      t.jsx("p", { "data-ow": "nav-text", style: { fontSize: n ? 15 : 16, fontWeight: 700, lineHeight: 1.25, marginTop: n ? 3 : 0 }, children: n ? n.text : nav && nav.bad ? tr(lang, "For directions, open Waze or Google Maps.", "Para las indicaciones, abre Waze o Google Maps.") : wait || tr(lang, "Finding the best way…", "Buscando la mejor ruta…") }),
    ] }),
    canTalk() ? t.jsx("button", { type: "button", "data-ow": "nav-voice", "aria-pressed": vo, "aria-label": vo ? tr(lang, "Turn voice off", "Apagar la voz") : tr(lang, "Turn voice on", "Encender la voz"), onClick: () => { try { localStorage.setItem(VK, vo ? "0" : "1"); vo && speechSynthesis.cancel(); } catch {} setVo(!vo); }, style: rb, children: t.jsx("svg", { width: 23, height: 23, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" + (vo ? "M15.500 9a4 4 0 010 6M18 6.500a7.500 7.500 0 010 11" : "M16 9.500l5 5M21 9.500l-5 5") }) }) }) : null,
  ] });
}
/* round button that leaves the full-screen ride */
export function MapBtn({ label, onClick, ow, side, bottom, children }) {
  const dark = useTheme().theme === "dark";
  return t.jsx("button", { type: "button", "data-ow": ow, "aria-label": label, onClick, style: { position: "fixed", zIndex: 29, bottom, [side || "left"]: 14, width: 50, height: 50, borderRadius: "50%", display: "grid", placeItems: "center", border: 0, background: dark ? "#3A3F4A" : "#fff", color: dark ? "#fff" : "#17130F", boxShadow: "0 6px 18px rgba(0,0,0,.28)", transition: "bottom .3s cubic-bezier(.2,.85,.25,1)" }, children });
}
/* full-screen ride: the app's header and footer step aside; they come back when this closes */
export function useLiveChrome(on) {
  R.useEffect(() => { if (!on) return; const d = document.documentElement; d.classList.add("ow-ride-live"); return () => d.classList.remove("ow-ride-live"); }, [on]);
  return t.jsx("style", { children: "html.ow-ride-live .ow-reveal,html.ow-ride-live .ow-floating-tabs,html.ow-ride-live [data-ow=ride-sheet]{display:none!important}html.ow-ride-live body{overflow:hidden}" });
}
export function LocHelp({ lang, geo, msg }) {
  if (!geo || geo.p || !geo.err) return null;
  return t.jsx("div", { "data-ow": "map-loc-help", style: { margin: "10px 2px 12px" }, children: t.jsx(OwLocAsk, { lang, onOk: geo.again, msg: msg || tr(lang, "Turn on your location to see the way to your passenger.", "Active su ubicación para ver el camino hasta su pasajero.") }) });
}
/* small window that slides up; Escape, the dark area and the x close it. keep = stays mounted while closed */
export function Pop({ lang, open, onClose, title, keep, ow, children }) {
  const ref = R.useRef(null), dark = useTheme().theme === "dark";
  R.useEffect(() => { if (!open) return; const was = document.activeElement, f = (e) => { if (e.key === "Escape") onClose(); }; document.addEventListener("keydown", f); ref.current && ref.current.focus(); return () => { document.removeEventListener("keydown", f); try { was && was.focus && was.focus(); } catch {} }; }, [open]);
  if (!open && !keep) return null;
  return RD.createPortal(t.jsx("div", { "data-ow": ow, "data-open": open ? "1" : "0", onClick: onClose, style: { position: "fixed", inset: 0, zIndex: 900, display: open ? "flex" : "none", alignItems: "flex-end", justifyContent: "center", background: "rgba(11,15,26,.5)", backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)" }, children: t.jsxs("div", { ref, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": title, onClick: (e) => e.stopPropagation(), style: { width: "100%", maxWidth: 560, maxHeight: "86dvh", overflowY: "auto", overscrollBehavior: "contain", outline: "none", background: dark ? "#121419" : "#F4F4F2", borderRadius: "28px 28px 0 0", padding: "18px 16px calc(24px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))" }, children: [
    t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "0 4px" }, children: [t.jsx("h2", { style: { fontSize: 23, fontWeight: 800, letterSpacing: "-.02em" }, children: title }), t.jsx("button", { type: "button", "data-ow": "pop-close", "aria-label": tr(lang, "Close", "Cerrar"), onClick: onClose, style: { width: 46, height: 46, borderRadius: "50%", border: 0, flex: "none", display: "grid", placeItems: "center", background: "rgba(128,128,128,.16)" }, children: t.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M6 6l12 12M18 6L6 18" }) }) })] }),
    children] }) }), document.body);
}
