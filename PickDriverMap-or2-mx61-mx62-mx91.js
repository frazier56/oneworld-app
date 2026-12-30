import { onPresence } from "./OwLive-or2.js";
import { a as R, j as t, b as useLang, u as useAuth, W as tr, s as sb, L as Link, y as lnk, X as useNav } from "./index-DpAwH6VP.js";
import { pdmUi } from "./pdmFlag-pdm4.js";
import { owColourName } from "./owColour-pick2.js";
import { owShort, owUseWaitPref, owRowMin, owWaitOk, owEtaTxt } from "./Rider3Kit-world1.js";
import { Heart as OwHeart, owFavReload } from "./OwFav-fav1.js";
import { pdmUntil, pdmSelWrite, pdmSelClear, pdmIntentWrite, pdmIntentClear } from "./pdmStore-pdm6.js";
import * as LP from "./OwLivePos-map3.js";
import { owRoad, owRoadOn, owSide } from "./OwRoad-mx17.js";
import { OwLocAsk, locMode, locEnable } from "./OwLoc-upd1-mx91.js";
export { pdmUi };

/* med8: the map can open on the city without a location. That centre is never treated as where the person is. */
const MDE = { lat: 6.2323, lng: -75.5786 };
const NOTICE = 1;
const ZOOMS = [500, 1000, 2000, 4000, 8000, "country"];
const W = 360;
const C = 180;
const RP = 150;

const code = (e) => String((e && e.code) || "");
const kind = (e) => {
  const c = code(e);
  if (c === "OW503") return "disabled";
  if (c === "OW422") return "market";
  if (c === "OW429") return "rate";
  if (c === "42501") return "signin";
  return "other";
};
/* mx16 (Lee, 25 Dec 11:50): who the open card belongs to, so the same driver can be found again after the map refreshes.
   Returns the row when the driver is in the fresh list, 0 when they are not, null when it could not be checked. */
const OW_GONE = (lang) => tr(lang, "That driver is no longer online. Pick again.", "Ese conductor ya no está en línea. Elija de nuevo.");
/* mx17 (Max, MX16 hold): only the car key the server gives this viewer says "same driver" from one look at the map to the
   next. A name, a square on the map or a car type never does. With no key we cannot follow the driver: we ask for a new tap. */
const owId = (r) => (r && r._car ? "c:" + r._car : null);
const OW_ASK = (lang) => tr(lang, "The map was updated. Tap the car again.", "El mapa se actualizó. Toque el carro de nuevo.");
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const mk = (n) => (n ? String(n).trim() : "");
const dist = (a, b) => {
  const m = Math.cos((a.lat * Math.PI) / 180);
  return { x: (b.lng - a.lng) * m * 111320, y: (b.lat - a.lat) * 111320 };
};
// world1 (Lee, 23 Dec 21:32): the map works everywhere and zooms out to the whole world. Places are put on screen the way the map tiles are drawn (Mercator),
// measured in ground metres at the place the map was opened, so nothing drifts when you zoom out.
const WR = 6378137, WC = 40075016.7, wm = (la) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, la)) * Math.PI) / 360)) * WR, wi = (y) => (2 * Math.atan(Math.exp(y / WR)) - Math.PI / 2) * 180 / Math.PI;
const wcl = (p) => Math.cos((p.lat * Math.PI) / 180);
const wdist = (a, b) => { const c = wcl(a); return { x: ((((b.lng - a.lng + 540) % 360) + 360) % 360 - 180) / 360 * WC * c, y: (wm(b.lat) - wm(a.lat)) * c }; };
const wback = (a, o) => { const c = wcl(a); return { lat: wi(wm(a.lat) + o.y / c), lng: a.lng + (o.x / c / WC) * 360, ref: a.lat }; };
const wAgo = (l, m) => (m < 60 ? tr(l, m + " min ago", "hace " + m + " min") : tr(l, Math.round(m / 60) + " h ago", "hace " + Math.round(m / 60) + " h"));
const wLand = (l, c) => { try { return new Intl.DisplayNames([(l === "es" || l === "co") ? "es" : "en"], { type: "region" }).of(c) || c; } catch { return c; } };
// ---- map tiles (WEB6). OpenStreetMap standard tiles: no key, nothing secret in the client.
// OSM tile usage policy (operations.osmfoundation.org/policies/tiles): visible attribution is REQUIRED (shown below), a valid Referer is sent
// by the browser, no bulk download or prefetch (only what is on screen), no heavy use. It is a community service with no uptime promise:
// before the launch grows, point PDM_TILE_URL at a paid or self-hosted tile service (one line, same {z}/{x}/{y} pattern).
const PDM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
// ---- map1: Mapbox tiles first, the free OpenStreetMap tiles above as the automatic fallback.
// OW_MB_KEY is Mapbox's PUBLIC browser key (starts with pk.). Any other value = Mapbox off, and the map is exactly the OpenStreetMap map.
// The trial key stops working for the rest of the month when its limit is reached, so ANY failed or stuck Mapbox tile (401, 403, 429, 5xx, no
// network, over 10 s) switches the whole map to OpenStreetMap at once and remembers it on the device: 30 minutes, then 6 hours each time after.
// The streets style: green parks, no hill height lines (map2). Dark uses the same tiles through the same dark filter as before, so green stays green.
const OW_MB_KEY = "pk.eyJ1IjoiZnJhemllcmxlZSIsImEiOiJjbXh5dzI4anowM3BmMzB0NjgzbmwzaDZvIn0.8hBcpylnloQUu6XIltStMA";
const OW_MB_URL = "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/512/{z}/{x}/{y}@2x.webp?access_token=" + OW_MB_KEY;
const OW_MB_MEM = "ow.map.mb.off";
const OW_MB_WAIT = 10000;
let owMbMem = null;
const owMbGet = () => {
  let v = owMbMem;
  try {
    v = JSON.parse(localStorage.getItem(OW_MB_MEM) || "null") || v;
  } catch {}
  return v && typeof v.u === "number" ? v : { u: 0, n: 0 };
};
const owMbPut = (v) => {
  owMbMem = v;
  try {
    v ? localStorage.setItem(OW_MB_MEM, JSON.stringify(v)) : localStorage.removeItem(OW_MB_MEM);
  } catch {}
};
const owMbOk = () => {
  if (!/^pk\./.test(OW_MB_KEY)) return !1;
  const left = owMbGet().u - Date.now();
  return left <= 0 || left > 864e5; // a wrong phone clock never blocks Mapbox for more than a day
};
const owMbFail = () => {
  if (!owMbOk()) return; // several tiles fail at once: count it as one
  const n = (Number(owMbGet().n) || 0) + 1;
  owMbPut({ u: Date.now() + (n === 1 ? 18e5 : 216e5), n });
};
// The tile layer. mb = Mapbox is in use now; onFail switches the map to OpenStreetMap.
function OwTiles({ pos, k, w, h, isDark, mb, onFail }) {
  const list = tilesFor(pos, k, w, h, mb);
  const got = R.useRef(new Set());
  const now = R.useRef(list);
  now.current = list;
  const sig = mb ? list.map((q) => q.key).join() : "";
  // offline: nothing to switch to, and it is not Mapbox's fault, so nothing is remembered
  const bad = () => navigator.onLine !== !1 && onFail();
  const pend = () => now.current.some((q) => !got.current.has(q.key));
  const badRef = R.useRef(bad);
  badRef.current = bad;
  R.useEffect(() => {
    if (!sig || !pend()) return;
    const id = setTimeout(() => pend() && badRef.current(), OW_MB_WAIT);
    return () => clearTimeout(id);
  }, [sig]);
  return t.jsx("g", { "data-ow": "pdm-tiles", "aria-hidden": !0, style: { filter: isDark ? "invert(.92) hue-rotate(180deg) brightness(.85)" : undefined }, children: list.map((q) => t.jsx("image", { href: q.href, x: q.x, y: q.y, width: q.size + 0.5, height: q.size + 0.5, preserveAspectRatio: "none", decoding: "async",
    onLoad: mb ? () => { got.current.add(q.key); owMbGet().n && !pend() && owMbPut(null); } : undefined,
    onError: (e) => { e.currentTarget.style.display = "none"; mb && bad(); } }, q.key)) });
}
// Mapbox asks for its logo and these three links whenever its tiles show.
function OwMbCredit({ lang, top }) {
  const a = (href, txt) => t.jsx("a", { href, target: "_blank", rel: "noopener noreferrer", style: { color: "#333", textDecoration: "none", padding: "1px 0", whiteSpace: "nowrap" }, children: txt }, href);
  return t.jsxs("div", { "data-ow": "pdm-attrib", "data-map": "mapbox", style: { position: "absolute", left: 10, right: 70, top, zIndex: 2, minHeight: 44, display: "flex", alignItems: "center", gap: 6, pointerEvents: "none" }, children: [
    t.jsx("a", { href: "https://www.mapbox.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "Mapbox", style: { flex: "0 0 auto", padding: "12px 0", lineHeight: 0, pointerEvents: "auto" }, children: t.jsx("img", { src: "/ow-mapbox-logo-map1.svg", alt: "", width: 65, height: 17, style: { display: "block", width: 65, height: 17, maxWidth: "none" } }) }),
    t.jsxs("span", { style: { display: "inline-flex", flexWrap: "wrap", columnGap: 6, maxWidth: "max-content", fontSize: 9, lineHeight: 1.25, padding: "2px 5px", borderRadius: 6, background: "rgba(255,255,255,.7)", color: "#333", opacity: 0.85, pointerEvents: "auto" }, children: [
      a("https://www.mapbox.com/about/maps/", "\u00a9 Mapbox"),
      a("https://www.openstreetmap.org/copyright", "\u00a9 OpenStreetMap"),
      a("https://apps.mapbox.com/feedback/", tr(lang, "Improve this map", "Mejorar este mapa")),
    ] }),
  ] });
}
const tileXY = (lat, lng, z) => {
  const n = 2 ** z;
  const r = (lat * Math.PI) / 180;
  return { x: ((lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n };
};
// tiles covering the w x h view centred on `pos`; k = screen px per metre. Returns [] when the numbers are not usable.
const tilesFor = (pos, k, w, h, mb) => {
  if (!pos || !(k > 0) || !(w > 0) || !(h > 0) || Math.abs(pos.lat) > 85) return [];
  const cl = Math.cos(((pos.ref != null ? pos.ref : pos.lat) * Math.PI) / 180);
  const z = Math.max(mb ? 1 : 0, Math.min(mb ? 20 : 19, Math.round(Math.log2(156543.03392 * cl * k)))) - (mb ? 1 : 0);
  const size = 256 * ((156543.03392 * cl) / 2 ** z) * k;
  if (!(size > (mb ? 80 : 40) && size < (mb ? 1800 : 900))) return [];
  const c = tileXY(pos.lat, pos.lng, z);
  const n = 2 ** z;
  const x0 = Math.floor(c.x - w / 2 / size), x1 = Math.floor(c.x + w / 2 / size);
  const y0 = Math.max(0, Math.floor(c.y - h / 2 / size)), y1 = Math.min(n - 1, Math.floor(c.y + h / 2 / size));
  const out = [];
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      if (out.length >= 64) return out;
      const wx = ((tx % n) + n) % n;
      out.push({ key: (mb ? "m" : "") + z + "/" + tx + "/" + ty, href: (mb ? OW_MB_URL : PDM_TILE_URL).replace("{z}", z).replace("{x}", wx).replace("{y}", ty), x: w / 2 + (tx - c.x) * size, y: h / 2 + (ty - c.y) * size, size });
    }
  return out;
};
const fmtOnApp = (l, y, m) => {
  y = Number(y) || 0;
  m = Number(m) || 0;
  if (!y && !m) return tr(l, "Under 1 month", "Menos de 1 mes");
  const a = y ? ((l === "es" || l === "co") ? y + (y === 1 ? " año" : " años") : y + (y === 1 ? " yr" : " yrs")) : "";
  const b = m ? ((l === "es" || l === "co") ? m + (m === 1 ? " mes" : " meses") : m + " mo") : "";
  return [a, b].filter(Boolean).join(" ");
};
const fmtRate = (l, avg, n) => {
  n = Number(n) || 0;
  return n > 0
    ? "\u2605 " + Number(avg).toFixed(1) + " (" + n + ((l === "es" || l === "co") ? (n === 1 ? " calificación)" : " calificaciones)") : n === 1 ? " rating)" : " ratings)")
    : tr(l, "No ratings yet", "Sin calificaciones");
};
const fmtMember = (l, y, m) => ((Number(y) || 0) + (Number(m) || 0) === 0 ? tr(l, "New member", "Miembro nuevo") : tr(l, "Member for ", "Miembro hace ") + fmtOnApp(l, y, m));
/*OWSEATS1*/
const seatTxt = (lang, n) => n + (n === 1 ? tr(lang, " seat", " puesto") : tr(lang, " seats", " puestos"));
function SeatIcon() {
  return t.jsx("svg", { width: 14, height: 14, viewBox: "0 0 24 24", "aria-hidden": !0, style: { flex: "none" }, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", children: t.jsx("path", { d: "M7 3h3a2 2 0 0 1 2 2v7h5a3 3 0 0 1 3 3v3H9a3 3 0 0 1-3-3V4a1 1 0 0 1 1-1zM6 21h14" }) });
}
const owEng = (lang) => tr(lang, "Speaks English", "Habla inglés");
function SeatTag({ lang, n }) {
  if (n == null || !(n >= 1)) return null;
  return t.jsxs("span", { "data-ow": "pdm-seats", style: { display: "inline-flex", alignItems: "center", gap: 4, flex: "none", whiteSpace: "nowrap", fontWeight: 700, fontSize: 13 }, children: [t.jsx(SeatIcon, {}), seatTxt(lang, n)] });
}
const SEAT_CHIPS = [0, 1, 2, 3, 4, 5, 6];
function SeatFilter({ lang, need, onNeed }) {
  const [open, setOpen] = R.useState(!1);
  const opts = [0, 4, 5, 6, 7, 8];
  const lab = (n) => (n === 0 ? tr(lang, "Any", "Todos") : n === 8 ? tr(lang, "8+", "8 o más") : String(n));
  return t.jsxs("div", { "data-ow": "pdm-seatbar", style: { position: "relative", pointerEvents: "auto" }, children: [
    t.jsxs("button", { type: "button", "data-ow": "pdm-seat-select", "aria-haspopup": "listbox", "aria-expanded": open, onClick: () => setOpen(!open), style: { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 clamp(7px,calc(9.7vw - 24px),14px)", fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: [t.jsx(SeatIcon, {}), tr(lang, "Seats", "Puestos") + ": " + lab(need), t.jsx("span", { "aria-hidden": "true", style: { fontSize: 10, opacity: 0.8 }, children: "\u25BE" })] }),
    open && t.jsx("div", { role: "listbox", "aria-label": tr(lang, "How many seats do you need", "Cuántos puestos necesita"), "data-ow": "pdm-seat-list", style: { position: "absolute", top: "100%", left: 0, marginTop: 6, width: 190, overflow: "hidden", borderRadius: 20, background: "#FAFAF8", color: "#0B0F1A", border: "1px solid rgba(0,0,0,.12)", boxShadow: "0 8px 24px rgba(0,0,0,.28)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }, children: opts.map((n, i) => t.jsxs("button", { type: "button", role: "option", "aria-selected": need === n, "data-ow": "pdm-seat-opt", "data-n": n, onClick: () => { onNeed(n); setOpen(!1); }, style: { display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 44, padding: "0 16px", fontSize: 15, fontWeight: 600, textAlign: "left", whiteSpace: "nowrap", color: "inherit", background: "transparent", borderTop: i ? "1px solid rgba(0,0,0,.1)" : "none" }, children: [t.jsx("span", { children: lab(n) }), t.jsx("span", { "aria-hidden": "true", style: { width: 18, height: 18, borderRadius: 999, border: "2px solid " + (need === n ? "#14b8a6" : "rgba(0,0,0,.3)"), display: "inline-grid", placeItems: "center" }, children: need === n ? t.jsx("span", { style: { width: 8, height: 8, borderRadius: 999, background: "#14b8a6" } }) : null })] }, n)) }),
  ] });
}
const fmtCar = (c, l) => [c.year, c.make, c.model].filter(Boolean).join(" ") + (c.colour ? " \u00b7 " + owColourName(l, c.colour) : "");
const osc = (l, d) => { const v = d && (d.one_score != null ? d.one_score : d.onescore); return v == null || v === "" ? "" : "OneScore " + Math.round(Number(v)); };
const pubUrl = (p) => {
  if (!p) return "";
  // test-driver photos are hosted with the app itself (fixed folder, fixed name pattern); every other path is a storage path
  if (/^https:\/\/app\.oneworldlabs\.ai\/pdm-test\/[A-Za-z0-9._-]+$/.test(p)) return p;
  if (/^https:\/\/[^/]+\/storage\/v1\/object\/sign\/ride-vehicle-photos\//.test(p)) return p; /* pho1: a short link to an approved photo */
  try {
    return sb.storage.from("ride-vehicle-public").getPublicUrl(p).data.publicUrl || "";
  } catch {
    return "";
  }
};
const box = { border: "1px solid rgba(128,128,128,.35)", borderRadius: 16 };
const btnLine = "ow-tap ow-edge rounded-full border px-3 py-3 text-[14px] font-bold";

function Photo({ url, name, size, onOpen, lang }) {
  const [bad, setBad] = R.useState(false);
  R.useEffect(() => setBad(false), [url]);
  const ini = (name || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const st = { width: size, height: size, borderRadius: 20, flex: "none", objectFit: "cover", display: "block" };
  if (url && !bad) {
    const im = t.jsx("img", { src: url, alt: "", draggable: !1, style: st, onError: () => setBad(!0), "data-ow": "pdm-photo" });
    if (!onOpen) return im;
    return t.jsx("button", { type: "button", "data-ow": "pdm-photo-open", "aria-label": tr(lang, "Enlarge photo of " + (name || "driver"), "Ampliar foto de " + (name || "conductor")), onClick: () => onOpen(url, name), style: { padding: 0, border: 0, background: "none", flex: "none", borderRadius: 20, width: size, height: size }, children: im });
  }
  return t.jsx("div", { "aria-hidden": !0, style: { ...st, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, background: "rgba(20,184,166,.18)" }, children: ini });
}

function Lightbox({ lang, url, name, onClose }) {
  const y0 = R.useRef(null);
  const ref = R.useRef(null);
  R.useEffect(() => {
    ref.current && ref.current.focus();
  }, []);
  return t.jsxs("div", {
    "data-ow": "pdm-lightbox", role: "dialog", "aria-modal": "true", "aria-label": tr(lang, "Photo of " + (name || "driver"), "Foto de " + (name || "conductor")),
    onClick: onClose,
    onPointerDown: (e) => { y0.current = e.clientY; },
    onPointerUp: (e) => { if (y0.current != null && e.clientY - y0.current > 90) onClose(); y0.current = null; },
    style: { position: "fixed", inset: 0, zIndex: 160, background: "rgba(0,0,0,.93)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, touchAction: "none" },
    children: [
      t.jsx("button", { ref, type: "button", "data-ow": "pdm-lightbox-close", "aria-label": tr(lang, "Close photo", "Cerrar foto"), onClick: (e) => { e.stopPropagation(); onClose(); }, style: { position: "absolute", top: "calc(10px + env(safe-area-inset-top))", right: 10, width: 48, height: 48, borderRadius: 24, background: "rgba(255,255,255,.18)", color: "#fff", fontSize: 28, lineHeight: 1 }, children: "\u00d7" }),
      t.jsx("img", { src: url, alt: name || "", draggable: !1, "data-ow": "pdm-lightbox-img", style: { maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 20 } }),
    ],
  });
}

const SUVS = { small_suv: 1, large_suv: 1, van: 1, bus: 1 };
// car1: angled rear-above car picture (white by day, dark gray at night), nose pointing up, replaces the old drawn top-down sedan/SUV.
// The map already follows the app theme (the "dark" class on the page), so the car follows the same switch and re-renders when it flips.
// SUVs and vans use the same picture a little wider or longer. Drawn in the same -12..12 x -21..21 box so every caller keeps working.
function useOwDark() {
  const get = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const [d, setD] = R.useState(get);
  R.useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const mo = new MutationObserver(() => setD(get()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    setD(get());
    return () => mo.disconnect();
  }, []);
  return d;
}
// color1: the map car is a real picture per car type, colour and direction. Four views (driving away, toward, right, left) picked from the
// heading; no heading keeps the old rear view. An unknown colour draws white. Sizes come from the pictures (240 px = 42 map units).
const OW_CAR_MAN = {"sedan":{"away":[152,240],"toward":[174,240],"east":[240,107],"west":[240,107]},"suv_small":{"away":[172,255],"toward":[179,255],"east":[250,123],"west":[250,123]},"suv_large":{"away":[174,275],"toward":[174,275],"east":[275,137],"west":[275,137]},"van":{"away":[192,290],"toward":[179,290],"east":[290,129],"west":[290,129]}};
const OW_CAR_T = { regular: "sedan", comfort: "sedan", sedan: "sedan", small_suv: "suv_small", large_suv: "suv_large", van: "van", bus: "van" };
const OW_CAR_C = [
  ["white", /blanc|white|perla|pearl/], ["black", /negr|black/], ["silver", /plat|silver/], ["darkgray", /gris|gray|grey|grafit|graphit|charcoal/],
  ["tan", /beige|tan\b|arena|champa|dorad|gold|crema|cream/], ["brown", /caf|marr|brown|chocolate/], ["blue", /azul|blue/], ["red", /roj|red\b|vino|vinotinto/],
  ["yellow", /amarill|yellow/], ["green", /verde|green/],
];
export function owCarColor(txt) {
  const x = String(txt || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!x) return "white";
  for (const [k, re] of OW_CAR_C) if (re.test(x)) return k;
  return "white";
}
export function owCarView(h) {
  const n = Number(h);
  if (h == null || h === "" || !Number.isFinite(n)) return { v: "away", rot: 0 };
  const d = ((n % 360) + 360) % 360;
  const q = Math.round(d / 90) % 4;
  let r = d - q * 90;
  if (r > 180) r -= 360;
  return { v: ["away", "east", "toward", "west"][q], rot: r };
}
export function owCarPic(cls, colour, heading) {
  const tp = OW_CAR_T[cls] || "sedan", vw = owCarView(heading), dm = OW_CAR_MAN[tp][vw.v], k = 42 / 240;
  return { href: "/ow-car-" + tp + "-" + vw.v + "-" + owCarColor(colour) + "-color1.webp", w: dm[0] * k, h: dm[1] * k, rot: vw.rot, type: tp, view: vw.v };
}
export function CarSprite({ cls, heading, sc, colour }) {
  const S = sc || 0.86;
  const dark = useOwDark();
  const p = owCarPic(cls, colour, heading);
  const flat = p.view === "east" || p.view === "west";
  return t.jsxs("g", {
    transform: (p.rot ? "rotate(" + p.rot + ") " : "") + "scale(" + S + ")",
    "data-ow": p.type === "sedan" ? "pdm-sprite-sedan" : "pdm-sprite-suv",
    "data-type": p.type,
    "data-view": p.view,
    "data-colour": owCarColor(colour),
    "data-theme": dark ? "night" : "day",
    "aria-hidden": !0,
    children: [
      t.jsx("ellipse", { cx: 0, cy: flat ? p.h * 0.36 : 1.5, rx: p.w * (flat ? 0.47 : 0.44), ry: flat ? p.h * 0.2 : p.h * 0.46, fill: dark ? "rgba(0,0,0,.45)" : "rgba(15,23,42,.28)" }),
      t.jsx("image", { href: p.href, x: -p.w / 2, y: -p.h / 2, width: p.w, height: p.h, preserveAspectRatio: "xMidYMid meet", decoding: "async" }),
    ],
  });
}

// cars1: marker size follows zoom. vr = view radius in metres. Log-interpolated between 0.7 (vr 25 m, about true road size) and 1.548 (vr >= 2000 m, 2x the old size).
function carScale(vr) {
  const lo = Math.log(25), hi = Math.log(2000);
  const v = Math.log(Math.max(25, Math.min(2000, +vr || 2000)));
  const q = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return 0.7 + (1.548 - 0.7) * q;
}
function Car({ x, y, sel, label, refId, cls, heading, colour, onPick, isDrag, edge, ang, sc, a, live, ghost }) {
  const S = sc || 0.86;
  const hit = Math.max(22, Math.round(21 * S / 0.86)), ring = Math.max(24, Math.round(S * 21 + 6));
  const [foc, setFoc] = R.useState(!1);
  return t.jsxs("g", {
    transform: "translate(" + x + " " + y + ")",
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    "data-ow": "pdm-car",
    "data-ref": refId,
    "data-cls": cls || "regular",
    "data-live": live ? 1 : 0,
    "data-hd": heading == null ? "" : Math.round(heading * 10) / 10,
    opacity: a == null || a >= 1 ? undefined : Math.max(0, Math.round(a * 100) / 100),
    style: { cursor: "pointer", outline: "none", pointerEvents: ghost ? "none" : undefined },
    onClick: () => {
      if (isDrag && isDrag()) return;
      onPick();
    },
    onFocus: () => setFoc(!0),
    onBlur: () => setFoc(!1),
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick();
      }
    },
    children: [
      t.jsx("circle", { r: hit, fill: "transparent" }),
      edge && t.jsx("circle", { r: 15, fill: "#14b8a6", stroke: "#fff", strokeWidth: 3, "data-ow": "pdm-edgepin" }),
      edge && t.jsx("path", { d: "M0,-8 L6.5,5 L0,2 L-6.5,5 Z", fill: "#fff", transform: "rotate(" + ang + ")" }),
      foc && t.jsx("circle", { r: ring + 1, fill: "none", stroke: "#fff", strokeWidth: 5, "data-ow": "pdm-focus" }),
      foc && t.jsx("circle", { r: ring + 1, fill: "none", stroke: "#0f766e", strokeWidth: 3 }),
      sel && t.jsx("circle", { r: ring, fill: "rgba(20,184,166,.2)", stroke: "#fff", strokeWidth: 5 }),
      sel && t.jsx("circle", { r: ring, fill: "none", stroke: "#0d9488", strokeWidth: 3, "data-ow": "pdm-selring" }),
      !edge && t.jsx(CarSprite, { cls, heading, colour, sc: S }),
    ],
  });
}

// ---- live1: cars that move. The server sends the last points of each car that agreed to it (5 s old at least). They are played back 14 s late, on
// a smooth line through the points, facing the way the line goes. No guessing ahead: with no new point the car waits where it was last seen.
const OWL_LAG = 14000;
const OWL_POLL = 4000;
let owMovesNo = !1;
const owMovesAsk = async (refs) => {
  if (owMovesNo || !refs.length) return null;
  const t0 = Date.now();
  try {
    const r = await sb.rpc("ride_driver_map_moves", { p_refs: refs.slice(0, 40) });
    if (!r || r.error || !Array.isArray(r.data)) {
      if (r && ((r.error && r.error.code === "PGRST202") || r.status === 404)) owMovesNo = !0; // older server: the 200 m map, as before
      return null;
    }
    const m = new Map(r.data.map((x) => [x.ref, { car: x.car, exact: !!(x.exact && Array.isArray(x.trail) && x.trail.length), trail: x.trail }]));
    m.at = (t0 + Date.now()) / 2;
    return m;
  } catch {
    return null;
  }
};
const owM = (a, b) => { const d = dist({ lat: a.la, lng: a.ln }, { lat: b.la, lng: b.ln }); return { x: d.x, y: d.y, d: Math.hypot(d.x, d.y) }; };
export const owTrackAdd = (map, car, trail, at) => {
  let p = map.get(car);
  if (!p) map.set(car, (p = []));
  (trail || []).forEach((q) => {
    const n = { la: Number(q[0]), ln: Number(q[1]), hd: q[2] == null ? null : Number(q[2]), t: at - Number(q[3]) * 1000, cut: !1 };
    const z = p[p.length - 1];
    if (!z) return void p.push(n);
    if (n.t <= z.t + 1200) return;
    const g = owM(z, n), gap = n.t - z.t;
    if (g.d < 4) {
      if (gap < 2500) return;
      n.la = z.la; n.ln = z.ln; // standing still: GPS wobble does not shake the car
    } else if (g.d / (gap / 1000) > 60 || (gap > 30000 && g.d > 60)) n.cut = !0; // a jump or a hole: fade out and in, never slide over the houses
    else if (gap > 8000) p.push({ ...z, t: n.t - 4000, m: null });
    p.push(n);
  });
  while (p.length > 3 && p[2].t < at - 60000) p.shift();
};
// speed at a point (metres per second, east and north), fixed the first time it is used so the line never bends under a moving car
const owTan = (p, i) => {
  if (p[i].m) return p[i].m;
  const a = p[i - 1], b = p[i], c = p[i + 1];
  const s = (u, v) => { if (!u || !v || v.cut) return null; const g = owM(u, v), dt = (v.t - u.t) / 1000; return { x: g.x / dt, y: g.y / dt, v: g.d / dt }; };
  const u = s(a, b), w = s(b, c);
  let m;
  if (u && w) {
    const mn = Math.min(u.v, w.v);
    m = { x: (u.x + w.x) / 2, y: (u.y + w.y) / 2 };
    const l = Math.hypot(m.x, m.y), top = 1.5 * mn;
    if (l > top) { const f = l ? top / l : 0; m = { x: m.x * f, y: m.y * f }; }
  } else m = u || w || { x: 0, y: 0 };
  return (p[i].m = { x: m.x, y: m.y });
};
const owDir = (x, y) => ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
export const owTrackAt = (p, T) => {
  if (!p || !p.length) return null;
  let i = p.length - 1;
  while (i > 0 && p[i].t > T) i--;
  let cut = 0;
  for (let j = 1; j <= i; j++) if (p[j].cut) cut = p[j].t;
  const a = p[i], b = p[i + 1];
  const rest = () => {
    for (let j = i; j > 0; j--) { if (p[j].cut) break; const g = owM(p[j - 1], p[j]); if (g.d > 1) { const m = owTan(p, j); return Math.hypot(m.x, m.y) > 0.5 ? owDir(m.x, m.y) : owDir(g.x, g.y); } }
    return a.hd;
  };
  if (T <= a.t || !b || b.cut) return { la: a.la, ln: a.ln, hd: rest(), cut, run: !!b };
  const g = owM(a, b);
  if (g.d < 1) return { la: a.la, ln: a.ln, hd: rest(), cut, run: !0 };
  const h = (b.t - a.t) / 1000, s = (T - a.t) / 1000 / h, m0 = owTan(p, i), m1 = owTan(p, i + 1), s2 = s * s, s3 = s2 * s;
  const f = (m, n, d) => (s3 - 2 * s2 + s) * h * m + (3 * s2 - 2 * s3) * d + (s3 - s2) * h * n;
  const v = (m, n, d) => ((3 * s2 - 4 * s + 1) * h * m + (6 * s - 6 * s2) * d + (3 * s2 - 2 * s) * h * n) / h;
  const x = f(m0.x, m1.x, g.x), y = f(m0.y, m1.y, g.y), vx = v(m0.x, m1.x, g.x), vy = v(m0.y, m1.y, g.y);
  return { la: a.la + y / 111320, ln: a.ln + x / (111320 * Math.cos((a.la * Math.PI) / 180)), hd: Math.hypot(vx, vy) > 0.4 ? owDir(vx, vy) : s < 0.5 ? rest() : owDir(g.x, g.y), cut, run: !0 };
};
const owGone = (set, rows) => rows.length && set((g) => [...g.filter((x) => !rows.some((r) => r._car === x.row._car)), ...rows.map((row) => ({ row, end: Date.now() + 700 }))]);
// One car. A new place it did not drive to (other area, back from the exact street to the area, a GPS hole) is a fade out and in, never a slide.
function LiveCar({ place, trk, row, fx, fy, old, ghost, lang, ...rest }) {
  const S = R.useRef(null);
  const [, tick] = R.useState(0);
  const L = R.useRef(null);
  const target = () => {
    const g = row._live ? owTrackAt(trk.current.get(row._car), Date.now() - OWL_LAG) : null;
    /* fix1 (Lee, 24 Dec): a car that stands still stands on the road. While it drives, its own path is shown. */
    if (g) return { ...g, road: g.run ? null : owRoad(g.la, g.ln), tag: "l" + g.cut };
    const la = Number(row.cell_lat) - fy * 5e-5, ln = Number(row.cell_lng) + fx * 5e-5, q = owRoad(la, ln, 1), tag = "a" + row.cell_lat + ":" + row.cell_lng;
    return q && q.d < 600 ? { la: q.la, ln: q.ln, hd: owSide(q.hd, row.heading), tag: "r" + tag, run: !1 } : { la: Number(row.cell_lat), ln: Number(row.cell_lng), hd: row.heading, tag, run: !1 };
  };
  const [rd, setRd] = R.useState(0), K = R.useRef({ k: 0, x: 0, y: 0, hd: null });
  R.useEffect(() => owRoadOn(() => setRd((x) => x + 1)), []);
  /* eased, so the car rolls to the road and never jumps */
  const settle = (g, dt) => {
    if (g.tag[0] !== "l") return g;
    const c = K.current, q = g.road;
    if (q && q.d < 45) { c.x = q.la - g.la; c.y = q.ln - g.ln; c.hd = owSide(q.hd, g.hd); c.k = Math.min(1, c.k + dt / 1200); } else c.k = Math.max(0, c.k - dt / 1200);
    return c.k ? { ...g, la: g.la + c.x * c.k, ln: g.ln + c.y * c.k, hd: c.k > 0.5 && c.hd != null && !g.run ? c.hd : g.hd } : g;
  };
  const stepTo = () => {
    const at = performance.now();
    let s = S.current;
    const g = settle(target(), s ? Math.min(100, at - s.at) : 1e4);
    if (!s) return (S.current = { ...g, a: 1, at }), g.run;
    const dt = Math.min(100, at - s.at);
    s.at = at;
    if (ghost) return (s.a = Math.max(0, s.a - dt / 450)), s.a > 0;
    if (g.tag !== s.tag) {
      s.a -= dt / 350;
      if (s.a > 0) return !0;
      S.current = s = { ...g, a: 0, at };
      return !0;
    }
    if (g.hd != null && s.hd != null) {
      const d = ((g.hd - s.hd + 540) % 360) - 180, top = dt * 0.36;
      g.hd = (s.hd + Math.max(-top, Math.min(top, d)) + 360) % 360;
    }
    const goal = old ? 0.45 : 1, a = s.a < goal ? Math.min(goal, s.a + dt / 350) : Math.max(goal, s.a - dt / 700);
    S.current = { ...g, a, at };
    return g.run || a !== goal || row._live;
  };
  L.current = stepTo;
  R.useEffect(() => {
    let id = 0, last = 0;
    const f = (n) => {
      if (n - last > 30) { last = n; const more = L.current(); tick((x) => (x + 1) % 1e6); if (!more) return void (id = 0); }
      id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [row._live, row.cell_lat, row.cell_lng, row.heading, old, ghost, rd]);
  if (!S.current) stepTo();
  const s = S.current;
  const q = place(s.la, s.ln, s.tag[0] === "a" ? fx : 0, s.tag[0] === "a" ? fy : 0);
  return t.jsx(Car, { ...rest, ghost, live: s.tag[0] === "l", a: s.a, x: q.x, y: q.y, edge: q.edge, ang: q.ang, heading: s.hd, refId: row.ref, cls: row.vehicle_class, colour: row._colour, label: q.edge ? tr(lang, "Driver off screen. Show on map.", "Conductor fuera de pantalla. Mostrar en el mapa.") : tr(lang, "Driver nearby. Open card.", "Conductor cerca. Abrir tarjeta.") });
}
// One photo gallery for the card and the passport: the list comes from ride_driver_map_photos; with no list (older server, no rows,
// an error) it falls back to the single public photo; a photo that fails to load drops out and the rest stay.
function usePhotos(ref, fallback, ck) {
  /* mx17: a list already fetched for this car (by the car's own id) shows at once; the same pictures are never swapped for
     freshly signed links, so nothing reloads or flickers when the 30-second refresh changes the reference. */
  const base = () => { const e = owPhotoHit(ck); return e ? e.l : fallback ? [{ path: fallback, kind: "exterior" }] : []; };
  const [items, setItems] = R.useState(base);
  R.useEffect(() => {
    let live = !0;
    const e = owPhotoHit(ck);
    setItems((cur) => (e ? (cur === e.l ? cur : e.l) : fallback ? (cur.length === 1 && cur[0].path === fallback ? cur : [{ path: fallback, kind: "exterior" }]) : cur.length ? [] : cur));
    if (!(e && Date.now() - e.at < 3e5)) owPhotoList(ref).then((l) => {
      if (!l) return;
      const o = owPhotoHit(ck);
      if (o && owSameList(o.l, l)) return void (live && setItems(o.l));
      ck && OWPK.set(ck, { l, at: Date.now() });
      live && setItems(l);
    }, () => {});
    return () => {
      live = !1;
    };
  }, [ref, fallback, ck]);
  return items;
}
function Gallery({ lang, refId, fallback, h, tapNext, ck, onN }) {
  const items = usePhotos(refId, fallback, ck);
  const [bad, setBad] = R.useState({});
  const [i, setI] = R.useState(0);
  const sw = R.useRef(null);
  R.useEffect(() => {
    setI(0);
  }, [ck || refId]);
  const list = items.map((x) => ({ ...x, url: pubUrl(x.path) })).filter((x) => x.url && !bad[x.url]);
  const n = list.length;
  R.useEffect(() => { onN && onN(n); }, [n]);
  if (!n) return null;
  const at = Math.min(i, n - 1);
  const cur = list[at];
  const alt = (k) => (k === "interior" ? tr(lang, "The car, inside", "El carro, por dentro") : tr(lang, "The car, outside", "El carro, por fuera"));
  const go = (d) => setI((at + d + n) % n);
  const fill = h === "fill";
  return t.jsxs("div", { "data-ow": "pdm-gallery", "data-n": n, style: fill ? { marginTop: 8, display: "flex", flexDirection: "column", flex: "1 1 0", minHeight: 0 } : { marginTop: 8 }, children: [
    t.jsx("img", {
      key: cur.url, src: cur.url, alt: alt(cur.kind), draggable: !1, "data-ow": "pdm-photo-main",
      style: fill ? { display: "block", width: "100%", flex: "1 1 0", minHeight: 64, height: 0, objectFit: "cover", borderRadius: 12, touchAction: "none" } : { display: "block", width: "100%", height: h, objectFit: "cover", borderRadius: 12, touchAction: "pan-y" },
      onError: () => setBad((b) => ({ ...b, [cur.url]: 1 })),
      onClick: tapNext && n > 1 ? () => go(1) : undefined,
      onPointerDown: tapNext ? undefined : (e) => {
        sw.current = e.clientX;
      },
      onPointerUp: tapNext ? undefined : (e) => {
        if (sw.current != null && n > 1) {
          const dx = e.clientX - sw.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }
        sw.current = null;
      },
      onPointerCancel: () => {
        sw.current = null;
      },
    }),
    n > 1 && t.jsx("div", { style: { display: "flex", gap: 8, marginTop: 8, flex: "none" }, children: list.map((x, j) => t.jsx("button", {
      key: x.url, type: "button", "data-ow": "pdm-thumb", "aria-label": alt(x.kind) + " " + (j + 1) + "/" + n, "aria-current": j === at ? "true" : undefined,
      onClick: () => setI(j),
      style: { padding: 0, minWidth: 64, height: 44, borderRadius: 10, overflow: "hidden", border: j === at ? "2px solid #14b8a6" : "2px solid rgba(128,128,128,.35)", background: "none" },
      children: t.jsx("img", { src: x.url, alt: "", style: { display: "block", width: "100%", height: "100%", objectFit: "cover" }, onError: () => setBad((b) => ({ ...b, [x.url]: 1 })) }),
    }, x.url)) }),
  ] });
}

function Passport({ lang, row, onBack, onPhoto }) {
  const [st, setSt] = R.useState({ s: "load" });
  R.useEffect(() => {
    let live = !0;
    Promise.resolve(sb.rpc("ride_driver_map_profile", { p_ref: row.ref })).then(
      (r) => {
        if (!live) return;
        const d = first(r && r.data);
        if (r && r.error) setSt({ s: "err" });
        else if (!d || !d.full_name) setSt({ s: "gone" });
        else setSt({ s: "ok", d });
      },
      () => live && setSt({ s: "err" }),
    );
    return () => {
      live = !1;
    };
  }, [row.ref]);
  const d = st.d;
  return t.jsxs("div", {
    "data-ow": "pdm-passport",
    className: "card",
    style: { position: "fixed", inset: 0, zIndex: 130, overflowY: "auto", padding: 16, paddingBottom: "calc(24px + env(safe-area-inset-bottom))", borderRadius: 0 },
    children: [
      t.jsx("button", { type: "button", className: btnLine, onClick: onBack, "data-ow": "pdm-passport-back", children: "\u2190 " + tr(lang, "Back to map", "Volver al mapa") }),
      st.s === "load" && t.jsx("p", { role: "status", style: { marginTop: 16, opacity: 0.7 }, children: tr(lang, "Loading…", "Cargando…") }),
      st.s === "err" && t.jsx("p", { role: "alert", style: { marginTop: 16 }, children: tr(lang, "Could not load this passport. Go back and try again.", "No se pudo cargar. Vuelva e intente de nuevo.") }),
      st.s === "gone" && t.jsx("p", { role: "status", style: { marginTop: 16 }, children: tr(lang, "This driver is no longer available.", "Este conductor ya no está disponible.") }),
      st.s === "ok" && t.jsxs("div", { style: { marginTop: 16 }, children: [
        t.jsxs("div", { style: { display: "flex", gap: 14, alignItems: "center" }, children: [
          t.jsx(Photo, { lang, url: d.photo_url, name: d.full_name, size: 76, onOpen: onPhoto }),
          t.jsxs("div", { children: [
            t.jsx("h1", { style: { fontSize: 20, fontWeight: 800 }, children: owShort(d.full_name) }),
            t.jsx("p", { style: { fontSize: 14, marginTop: 2 }, children: fmtRate(lang, d.rating_avg, d.rating_count) }),
            osc(lang, d) && t.jsx("p", { style: { fontSize: 14, fontWeight: 800 }, children: osc(lang, d) }),
          ] }),
        ] }),
        t.jsxs("dl", { style: { marginTop: 16, display: "grid", gridTemplateColumns: "1fr auto", rowGap: 10, fontSize: 14 }, children: [
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Member for", "Miembro hace") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: fmtOnApp(lang, d.on_app_years, d.on_app_months) }),
          d.driving_since && t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Driving since", "Conduce desde") }),
          d.driving_since && t.jsx("dd", { style: { fontWeight: 700 }, children: String(d.driving_since).slice(0, 7) }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Rides completed", "Viajes completados") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: Number(d.rides_completed) || 0 }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Car", "Carro") }),
          t.jsx("dd", { style: { fontWeight: 700, textAlign: "right" }, children: fmtCar(d, lang) }),
          row._seats != null && t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Seats for passengers", "Puestos para pasajeros") }),
          row._seats != null && t.jsx("dd", { style: { fontWeight: 700, textAlign: "right" }, children: seatTxt(lang, row._seats) }),
          row._en && t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Languages", "Idiomas") }),
          row._en && t.jsx("dd", { style: { fontWeight: 700, textAlign: "right" }, children: tr(lang, "English and Spanish", "Inglés y español") }),
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Car checked", "Carro verificado") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: d.vehicle_verified ? tr(lang, "Yes", "Sí") : tr(lang, "Not yet", "Aún no") }),
        ] }),
        t.jsx(Gallery, { lang, refId: row.ref, fallback: d.public_photo_path, h: 210, ck: owCk(row) }),
      ] }),
    ],
  });
}
// Card geometry shared by the card and the map (the map centres the picked car in the band above the card).
const CARD_BOTTOM = 96;
const CARD_TOP_GAP = 140;
const cardHeight = (h) => Math.max(300, Math.min(520, h - CARD_BOTTOM - CARD_TOP_GAP));
function MiniCard({ lang, eta, row, idx, count, onStep, onClose, onExpand, onReserve, onFav, onGone, onUntil, onPhoto, h }) {
  const [st, setSt] = R.useState({ s: "load" });
  const shownKey = R.useRef(null); const sw = R.useRef(null);
  /* dash2 (Lee, 24 Dec 13:06): the card moves with the thumb, slides away, and the next one slides in */
  const cardEl = R.useRef(null), enter = R.useRef(0), busy = R.useRef(!1);
  R.useLayoutEffect(() => { const el = cardEl.current, dir = enter.current; enter.current = 0; busy.current = !1; if (!el) return; if (dir) { const w = el.offsetWidth + 24; el.style.transition = "none"; el.style.transform = "translateX(" + dir * w + "px)"; void el.offsetWidth; el.style.transition = "transform .26s cubic-bezier(.2,.8,.2,1)"; } el.style.transform = "translateX(0)"; }, [row.ref]);
  const slide = (dir) => { const el = cardEl.current, to = idx + dir; if (busy.current || count < 2 || to < 0 || to >= count) return !1; busy.current = !0; if (el) { el.style.transition = "transform .16s ease-in"; el.style.transform = "translateX(" + -dir * (el.offsetWidth + 24) + "px)"; } setTimeout(() => { enter.current = dir; onStep(dir); setTimeout(() => { if (busy.current) { busy.current = !1; enter.current = 0; const x = cardEl.current; if (x) { x.style.transition = "transform .2s"; x.style.transform = "translateX(0)"; } } }, 500); }, el ? 150 : 0); return !0; };
  // A new ref for the SAME driver (the 30 s refresh mints new refs) refreshes silently: no spinner, no jump.
  const dkey = row.cell_lat + ":" + row.cell_lng + ":" + (row.vehicle_class || "");
  R.useEffect(() => {
    let live = !0;
    const ref = row.ref, hit = OWCV.get(ref) || owKeyCard(row);
    if (hit) setSt({ s: "ok", d: hit }); else if (shownKey.current !== dkey) setSt({ s: "load" });
    owCard(ref).then(
      (r) => {
        if (!live) return;
        const d = first(r && r.data);
        if (r && r.error) setSt({ s: "err" });
        else if (!d || !d.full_name) setSt({ s: "gone" });
        else {
          shownKey.current = dkey;
          onUntil && onUntil(ref, d.shows_until, d.full_name);
          owKeep(row, d);
          setSt({ s: "ok", d });
        }
      },
      () => live && setSt({ s: "err" }),
    );
    return () => {
      live = !1;
    };
  }, [row.ref]);
  const d = st.d, [pn, setPn] = R.useState(null);
  const tall = (st.s === "ok" && pn !== 0) || st.s === "load";
  const arrow = (dir) => {
    const to = idx + dir;
    if (count < 2 || to < 0 || to >= count) return null;
    return t.jsx("button", { type: "button", "data-ow": dir > 0 ? "pdm-next" : "pdm-prev", "aria-label": dir > 0 ? tr(lang, "Next driver", "Siguiente conductor") : tr(lang, "Previous driver", "Conductor anterior"), onClick: () => void slide(dir), style: { position: "absolute", top: 4, [dir > 0 ? "right" : "left"]: 4, width: 44, height: 44, borderRadius: 22, background: "rgba(0,0,0,.45)", color: "#fff", fontSize: 24, lineHeight: 1, zIndex: 2 }, children: dir > 0 ? "\u203a" : "\u2039" });
  };
  return t.jsxs("div", {
    ref: cardEl, "data-ow": "pdm-card", className: "card", role: "dialog",
    "aria-label": tr(lang, "Driver", "Conductor"),
    style: { position: "fixed", left: 8, right: 8, bottom: "calc(" + CARD_BOTTOM + "px + env(safe-area-inset-bottom))", zIndex: 110, height: tall ? cardHeight(h) : "auto", overflow: "hidden", padding: "10px 14px 14px", borderRadius: 20, display: "flex", flexDirection: "column", touchAction: "none" },
    onPointerDown: (e) => { sw.current = busy.current || (e.target.closest && e.target.closest("button")) ? null : { x: e.clientX, y: e.clientY, t: Date.now(), lock: null }; },
      onPointerMove: (e) => { const g = sw.current, el = cardEl.current; if (!g || !el) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; g.lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y"; if (g.lock === "x") try { el.setPointerCapture(e.pointerId); } catch (x) {} } if (g.lock !== "x") return; const to = idx + (dx < 0 ? 1 : -1), edge = count < 2 || to < 0 || to >= count; el.style.transition = "none"; el.style.transform = "translateX(" + (edge ? dx * 0.22 : dx) + "px)"; },
      onPointerUp: (e) => { const g = sw.current, el = cardEl.current; sw.current = null; if (!g || !el || g.lock !== "x") return; const dx = e.clientX - g.x, fast = Math.abs(dx) / Math.max(1, Date.now() - g.t) > 0.45; if (!((Math.abs(dx) > el.offsetWidth * 0.22 || (fast && Math.abs(dx) > 24)) && slide(dx < 0 ? 1 : -1))) { el.style.transition = "transform .24s cubic-bezier(.2,.8,.2,1)"; el.style.transform = "translateX(0)"; } },
      onPointerCancel: () => { const el = cardEl.current; sw.current = null; if (el && !busy.current) { el.style.transition = "transform .2s"; el.style.transform = "translateX(0)"; } },
    children: [
      t.jsx("button", { type: "button", "aria-label": tr(lang, "Close", "Cerrar"), onClick: onClose, "data-ow": "pdm-card-close", style: { position: "absolute", top: 4, right: 4, width: 44, height: 44, padding: 0, background: "none", border: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 3 }, children: t.jsx("span", { "aria-hidden": !0, style: { width: 32, height: 32, borderRadius: 16, background: "rgba(128,128,128,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, lineHeight: 1, paddingBottom: 2 }, children: "\u00d7" }) }),
      count > 1 && st.s === "ok" && t.jsx("div", { "data-ow": "pdm-dots", role: "status", "aria-label": tr(lang, "Driver " + (idx + 1) + " of " + count, "Conductor " + (idx + 1) + " de " + count), style: { display: "flex", justifyContent: "center", gap: 6, height: 12, flex: "none" }, children: Array.from({ length: Math.min(count, 8) }, (_, i) => t.jsx("span", { "aria-hidden": !0, style: { width: 7, height: 7, borderRadius: 4, background: i === idx ? "#14b8a6" : "rgba(128,128,128,.45)" } }, i)) }),
      st.s === "load" && t.jsx("p", { role: "status", style: { padding: "8px 4px", opacity: 0.7 }, children: tr(lang, "Loading…", "Cargando…") }),
      st.s === "err" && t.jsxs("div", { role: "alert", children: [
        t.jsx("p", { style: { padding: "8px 4px" }, children: tr(lang, "Could not load this driver.", "No se pudo cargar este conductor.") }),
        t.jsx("button", { type: "button", className: btnLine, onClick: onClose, children: tr(lang, "Back to map", "Volver al mapa") }),
      ] }),
      st.s === "gone" && t.jsxs("div", { role: "status", "data-ow": "pdm-gone", children: [
        t.jsx("p", { style: { padding: "8px 4px", fontWeight: 700 }, children: tr(lang, "This driver is no longer available.", "Este conductor ya no está disponible.") }),
        t.jsx("button", { type: "button", className: btnLine, onClick: () => { onGone(); onClose(); }, children: tr(lang, "Back to map", "Volver al mapa") }),
      ] }),
      st.s === "ok" && t.jsxs("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 0", minHeight: 0 }, children: [
        t.jsxs("div", { style: { display: "flex", gap: 12, alignItems: "flex-start", paddingRight: 44, flex: "none" }, children: [
          t.jsx(Photo, { lang, url: d.photo_url, name: d.full_name, size: 72, onOpen: onPhoto }),
          t.jsxs("div", { style: { minWidth: 0, flex: 1 }, children: [
            t.jsx("div", { "data-ow": "pdm-name", style: { fontSize: 17, fontWeight: 800, lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }, children: owShort(d.full_name) }),
            t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: "2px 10px", alignItems: "center", marginTop: 3, fontSize: 13.5 }, children: [
              row && row._seen != null && t.jsx("span", { "data-ow": "pdm-seen", style: { fontWeight: 700, whiteSpace: "nowrap" }, children: tr(lang, "Online. Area from ", "En línea. Zona de ") + wAgo(lang, row._seen) }),
              eta != null && !(row && row._seen != null) && t.jsx("span", { "data-ow": "pdm-eta", style: { fontWeight: 800, color: "#0f9488", whiteSpace: "nowrap" }, children: owEtaTxt(lang, eta) }),
              t.jsx("span", { "data-ow": "pdm-rating", style: { fontWeight: 700, whiteSpace: "nowrap" }, children: fmtRate(lang, d.rating_avg, d.rating_count) }),
              osc(lang, d) && t.jsx("span", { "data-ow": "pdm-onescore", style: { fontWeight: 800, color: "#0d9488" }, children: osc(lang, d) }),
              row._en && t.jsx("span", { "data-ow": "pdm-english", style: { fontWeight: 800, whiteSpace: "nowrap" }, children: owEng(lang) }),
            ] }),
            (Number(d.on_app_years) || 0) + (Number(d.on_app_months) || 0) === 0 && Number(d.rating_count) > 0 ? null : t.jsx("div", { "data-ow": "pdm-member", style: { fontSize: 13, opacity: 0.75, marginTop: 2 }, children: fmtMember(lang, d.on_app_years, d.on_app_months) }),
          ] }),
        ] }),
        t.jsxs("p", { style: { marginTop: 8, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, flex: "none" }, children: [
          t.jsx("svg", { width: 24, height: 38, viewBox: "-14 -22 28 44", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx(CarSprite, { cls: row.vehicle_class, colour: row._colour, sc: 0.78 }) }),
          t.jsx("span", { "data-ow": "pdm-carname", style: { flex: "1 1 0", minWidth: 0, lineHeight: 1.25, overflowWrap: "anywhere" }, children: fmtCar(d, lang) }),
          t.jsx(SeatTag, { lang, n: row._seats }),
        ] }),
        t.jsxs("div", { style: pn === 0 ? { position: "relative", minHeight: 52, display: "grid", placeItems: "center", marginTop: 8 } : { position: "relative", display: "flex", flexDirection: "column", flex: "1 1 0", minHeight: 0 }, children: [
          t.jsx(Gallery, { lang, refId: row.ref, fallback: d.public_photo_path, h: "fill", tapNext: !0, ck: owCk(row), onN: setPn }),
          pn === 0 && t.jsx("p", { "data-ow": "pdm-nophotos", style: { padding: "0 54px", fontSize: 14, fontWeight: 600, opacity: 0.7, textAlign: "center" }, children: tr(lang, "No car photos yet", "Aún no hay fotos del carro") }),
          arrow(-1),
          arrow(1),
        ] }),
        t.jsxs("div", { style: { display: "flex", gap: 8, marginTop: 10, alignItems: "center", flex: "none" }, children: [
          t.jsx("button", { type: "button", onClick: onExpand, "data-ow": "pdm-expand", style: { minHeight: 44, padding: "0 6px", textDecoration: "underline", textUnderlineOffset: 4, fontWeight: 700, fontSize: 14 }, children: tr(lang, "Expand", "Ampliar") }),
          onFav && t.jsx("button", { type: "button", "data-ow": "pdm-card-fav", "aria-pressed": !!row._fav, "aria-label": row._fav ? tr(lang, "Remove from favorites", "Quitar de favoritos") : tr(lang, "Add to favorites", "Agregar a favoritos"), onClick: onFav, style: { width: 44, height: 44, padding: 0, display: "grid", placeItems: "center", background: "none", border: 0, color: "inherit" }, children: t.jsx(OwHeart, { on: !!row._fav, size: 22 }) }),
          t.jsx("button", { type: "button", className: "btn-primary", style: { flex: 1, minHeight: 48 }, onClick: onReserve, "data-ow": "pdm-reserve-open", children: tr(lang, "Reserve", "Reservar") }),
        ] }),
      ] }),
    ],
  });
}

const LEVELS = [500, 1000, 2000, 4000, 8000];
const lvl = (v) => LEVELS.find((x) => x >= v) || "country";
const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),[tabindex="0"]';
const SR = { position: "absolute", width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };

/* map3 (Lee, 23 Dec 14:15): a driver sees their own car where their phone is, moving with them, and can tell us when something is off.
   Everyone else still gets the general place; this exact one never leaves the phone. */
const owMeAsk = async () => { try { const r = await sb.rpc("ride_driver_map_me"); return r && !r.error && r.data ? r.data : null; } catch { return null; } };
function MyCar({ place, fix, me, sc, lang, onPick, isDrag }) {
  const S = R.useRef(null), [, tick] = R.useState(0);
  R.useEffect(() => {
    const g = { la: fix.lat, ln: fix.lng, hd: fix.hd != null ? fix.hd : S.current ? S.current.hd : me.heading == null ? null : Number(me.heading) }, a = S.current;
    if (!a || Math.hypot(...Object.values(dist({ lat: a.la, lng: a.ln }, { lat: g.la, lng: g.ln }))) > 400) { S.current = g; tick((x) => x + 1); return; }
    let id = 0; const t0 = performance.now(), turn = a.hd == null || g.hd == null ? 0 : ((g.hd - a.hd + 540) % 360) - 180;
    const f = (n) => { const q = Math.min(1, (n - t0) / 1000); S.current = { la: a.la + (g.la - a.la) * q, ln: a.ln + (g.ln - a.ln) * q, hd: g.hd == null ? a.hd : a.hd == null ? g.hd : (a.hd + turn * q + 360) % 360 }; tick((x) => x + 1); if (q < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [fix.lat, fix.lng, fix.hd]);
  const s = S.current || { la: fix.lat, ln: fix.lng, hd: fix.hd }, q = place(s.la, s.ln, 0, 0);
  return t.jsxs("g", { "data-ow": "pdm-mycar", "data-lat": s.la.toFixed(5), "data-lng": s.ln.toFixed(5), children: [
    t.jsx(Car, { x: q.x, y: q.y, edge: q.edge, ang: q.ang, heading: s.hd, refId: "me", cls: me.vehicle_class, colour: me.colour, sc, a: me.shown ? 1 : 0.5, live: !!me.shown, isDrag, onPick, label: tr(lang, "Your car", "Su carro") }),
    !q.edge && t.jsxs("g", { transform: "translate(" + q.x + " " + (q.y + 22 * sc + 9) + ")", style: { pointerEvents: "none" }, children: [t.jsx("rect", { x: -36, y: -11, width: 72, height: 20, rx: 10, fill: "#0a5f58" }), t.jsx("text", { x: 0, y: 3.5, textAnchor: "middle", fontSize: 11.5, fontWeight: 800, fill: "#fff", children: tr(lang, "Your car", "Su carro") })] })] });
}
function MyCarPanel({ lang, me, gs, busy, onAgain, onClose, onReport , onCity }) {
  const go = () => t.jsx("a", { href: "/rides/vehicle/", "data-ow": "pdm-me-go", className: "btn-primary w-full", style: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 46, marginTop: 10, textDecoration: "none" }, children: tr(lang, "Open my driver page", "Abrir mi página de conductor") }),
    w = me.reason, near = me.shown && me.state !== "moving" && me.state !== "on_ride",
    txt = me.shown ? tr(lang, "Passengers see your car on the map.", "Los pasajeros ven su carro en el mapa.")
      : w === "not_online" ? tr(lang, "You are offline, so passengers do not see your car.", "Está desconectado, así que los pasajeros no ven su carro.")
      : w === "no_consent" ? tr(lang, "Turn on Show me on the map to appear.", "Active Mostrarme en el mapa para aparecer.")
      : w === "application_required" ? tr(lang, "Your car shows once your driver profile is approved.", "Su carro aparece cuando aprobemos su perfil de conductor.")
      : w === "licence_expired" ? tr(lang, "Your license has expired. Send the new one to appear.", "Su licencia venció. Envíe la nueva para aparecer.")
      : w === "restricted" || w === "not_eligible" ? tr(lang, "Your driver account is paused, so your car is not shown.", "Su cuenta de conductor está en pausa, así que su carro no aparece.")
      : w === "private_profile" ? tr(lang, "Your profile is private, so your car is not shown.", "Su perfil es privado, así que su carro no aparece.")
      : w === "disabled" ? tr(lang, "The map is not available yet.", "El mapa aún no está disponible.")
      : gs === "denied" ? tr(lang, "Your phone is not sharing its location. Allow it in settings, then try again.", "Su celular no está compartiendo la ubicación. Permítala en ajustes e intente de nuevo.")
      : busy ? tr(lang, "Sending your location…", "Enviando su ubicación…") : tr(lang, "We are not getting your location right now.", "No estamos recibiendo su ubicación ahora.");
  return t.jsxs("section", { "data-ow": "pdm-me", "data-shown": me.shown ? "1" : "0", "data-reason": w || "", className: "card", style: { position: "absolute", left: 10, right: 10, bottom: "calc(70px + env(safe-area-inset-bottom))", zIndex: 5, padding: "14px 16px", margin: 0 }, children: [
    t.jsxs("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }, children: [
      t.jsxs("div", { style: { minWidth: 0 }, children: [t.jsx("h2", { style: { fontSize: 17, fontWeight: 800, lineHeight: 1.2 }, children: me.car || tr(lang, "Your car", "Su carro") }), !(w === "no_location" && !busy && gs !== "ok" && gs !== "wait") && t.jsx("p", { role: "status", style: { fontSize: 14.5, fontWeight: 700, lineHeight: 1.35, marginTop: 4 }, children: txt })] }),
      t.jsx("button", { type: "button", "data-ow": "pdm-me-x", "aria-label": tr(lang, "Close", "Cerrar"), onClick: onClose, style: { width: 44, height: 44, margin: "-10px -12px 0 0", flex: "none", fontSize: 22, background: "none", border: 0, color: "inherit" }, children: "\u00d7" })] }),
    near && t.jsx("p", { style: { fontSize: 13.5, lineHeight: 1.4, marginTop: 6, opacity: 0.8 }, children: tr(lang, "While you are parked or near where you started, they see it within about 200 meters. On the road it follows you, 15 to 30 seconds behind.", "Mientras está parqueado o cerca de donde empezó, lo ven a unos 200 metros. En la vía lo sigue, entre 15 y 30 segundos después.") }),
    !me.shown && (w === "no_location" ? !busy && gs !== "ok" && gs !== "wait" ? t.jsx(OwLocAsk, { lang, onOk: onAgain, city: gs === "denied" && onCity ? { label: tr(lang, "See Medellín", "Ver Medellín"), go: onCity } : null, style: { marginTop: 8 }, msg: tr(lang, "Turn on your location so passengers see your car.", "Active su ubicación para que los pasajeros vean su carro.") }) : !busy && t.jsx("button", { type: "button", "data-ow": "pdm-me-again", className: "btn-primary w-full", style: { minHeight: 46, marginTop: 10 }, onClick: onAgain, children: tr(lang, "Try again", "Intentar de nuevo") }) : w !== "disabled" && go()),
    t.jsx("button", { type: "button", "data-ow": "pdm-me-report", onClick: onReport, style: { minHeight: 44, marginTop: 4, padding: 0, background: "none", border: 0, color: "inherit", fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4 }, children: tr(lang, "My car is not showing right", "Mi carro no aparece bien") })] });
}
function MyCarReport({ lang, info, onClose }) {
  const [k, setK] = R.useState(null), [n, setN] = R.useState(""), [st, setSt] = R.useState(""), lk = R.useRef(!1), box = R.useRef(null);
  R.useEffect(() => { box.current && box.current.focus(); }, []);
  const O = [["missing", tr(lang, "I do not see my car", "No veo mi carro")], ["wrong_place", tr(lang, "It is in the wrong place", "Está en el lugar equivocado")], ["not_moving", tr(lang, "It does not move with me", "No se mueve conmigo")], ["other", tr(lang, "Something else", "Otra cosa")]];
  const send = async () => { if (lk.current || !k) return; lk.current = !0; setSt("busy"); let ok = !1; try { const r = await sb.rpc("ride_map_report", { p_kind: k, p_note: n.trim() || null, p_info: info }); ok = !!(r && !r.error && r.data && r.data.ok); if (r && r.error && r.error.code === "OW429") { lk.current = !1; return setSt("many"); } } catch {} lk.current = !1; setSt(ok ? "done" : "bad"); };
  return t.jsx("div", { style: { position: "absolute", inset: 0, zIndex: 8, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end" }, onClick: (e) => e.target === e.currentTarget && onClose(), children: t.jsxs("section", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "data-ow": "pdm-report", "aria-label": tr(lang, "My car is not showing right", "Mi carro no aparece bien"), className: "card", style: { width: "100%", maxHeight: "88%", overflowY: "auto", margin: 0, borderRadius: "24px 24px 0 0", padding: "18px 18px calc(18px + env(safe-area-inset-bottom))", outline: "none" }, children: st === "done" ? [
    t.jsx("h2", { style: { fontSize: 19, fontWeight: 800 }, children: tr(lang, "Sent", "Enviado") }, "h"), t.jsx("p", { role: "status", "data-ow": "pdm-report-done", style: { fontSize: 15, marginTop: 6 }, children: tr(lang, "We will check your car and answer in your notifications.", "Revisaremos su carro y le responderemos en sus notificaciones.") }, "p"),
    t.jsx("button", { type: "button", className: "btn-primary w-full", style: { minHeight: 50, marginTop: 14 }, onClick: onClose, children: tr(lang, "Close", "Cerrar") }, "b")] : [
    t.jsx("h2", { style: { fontSize: 19, fontWeight: 800 }, children: tr(lang, "What is wrong?", "¿Qué está mal?") }, "h"),
    t.jsx("div", { role: "radiogroup", "aria-label": tr(lang, "What is wrong?", "¿Qué está mal?"), style: { display: "grid", gap: 8, marginTop: 12 }, children: O.map(([v, x]) => t.jsx("button", { type: "button", role: "radio", "aria-checked": k === v, "data-ow": "pdm-report-" + v, onClick: () => setK(v), style: { minHeight: 48, borderRadius: 14, padding: "0 14px", textAlign: "left", fontSize: 15.5, fontWeight: 700, color: k === v ? "#fff" : "inherit", background: k === v ? "#0a5f58" : "rgba(128,128,128,.14)", border: 0 }, children: x }, v)) }, "r"),
    t.jsx("textarea", { rows: 2, maxLength: 600, value: n, "data-ow": "pdm-report-note", onChange: (e) => setN(e.target.value), "aria-label": tr(lang, "Anything else? (optional)", "¿Algo más? (opcional)"), placeholder: tr(lang, "Anything else? (optional)", "¿Algo más? (opcional)"), className: "ow-field block w-full rounded-xl p-3 text-[16px]", style: { marginTop: 10 } }, "t"),
    (st === "bad" || st === "many") && t.jsx("p", { role: "alert", style: { fontSize: 14, fontWeight: 700, color: "#e11d48", marginTop: 8 }, children: st === "many" ? tr(lang, "You already sent several today. We are on it.", "Ya envió varios hoy. Lo estamos revisando.") : tr(lang, "That did not go through. Try again.", "No se pudo enviar. Intente de nuevo.") }, "e"),
    t.jsxs("div", { style: { display: "flex", gap: 8, marginTop: 12 }, children: [t.jsx("button", { type: "button", onClick: onClose, style: { flex: 1, minHeight: 50, borderRadius: 16, border: 0, fontWeight: 700, background: "rgba(128,128,128,.16)", color: "inherit" }, children: tr(lang, "Back", "Volver") }), t.jsx("button", { type: "button", "data-ow": "pdm-report-send", className: "btn-primary disabled:opacity-50", disabled: !k || st === "busy", style: { flex: 1, minHeight: 50 }, onClick: () => void send(), children: st === "busy" ? tr(lang, "Sending…", "Enviando…") : tr(lang, "Send", "Enviar") })] }, "z")] }) });
}
/* mx17 (Lee, 25 Dec 12:17): details and pictures of the cars on screen are ready before the tap.
   OWCK / OWPK are kept by the car's own id ("c:" + id), which stays the same when the 30-second refresh gives every car a new
   reference. Without that id nothing is kept by key: two drivers in one square must never show each other's card. */
const OWCK = new Map(), OWPP = new Map(), OWPK = new Map(), OWIM = new Map();
const owPosGet = () => { try { const j = JSON.parse(sessionStorage.getItem("ow-last-pos") || "null"); return j && Date.now() - j.at < 6e5 && Number.isFinite(j.lat) && Number.isFinite(j.lng) ? { lat: j.lat, lng: j.lng } : null; } catch { return null; } };
const owPosPut = (p) => { try { sessionStorage.setItem("ow-last-pos", JSON.stringify({ lat: p.lat, lng: p.lng, at: Date.now() })); } catch {} return p; };
const owCk = (row) => (row && row._car ? "c:" + row._car : null);
const owKeyCard = (row) => { const e = OWCK.get(owCk(row)); return e && Date.now() - e.at < 6e5 ? e.d : null; };
const owKeep = (row, d) => { const k = owCk(row); k && d && d.full_name && OWCK.set(k, { d, at: Date.now() }); };
const owBase = (p) => String(p || "").split("?")[0];
const owSameList = (a, b) => !!a && !!b && a.length === b.length && a.every((x, i) => owBase(x.path) === owBase(b[i].path) && x.kind === b[i].kind);
const owPhotoHit = (ck) => { const e = ck ? OWPK.get(ck) : null; return e && Date.now() - e.at < 24e5 ? e : null; };
const owPhotoList = (ref) => {
  let q = OWPP.get(ref);
  if (!q) {
    q = Promise.resolve().then(() => sb.rpc("ride_driver_map_photos", { p_ref: ref })).then(async (r) => {
      if (!r || r.error || !Array.isArray(r.data) || !r.data.length) return null;
      let l = r.data.filter((x) => x && typeof x.path === "string" && x.path).slice(0, 8).map((x) => ({ path: x.path, kind: x.kind === "interior" ? "interior" : "exterior" }));
      const own = l.filter((x) => !/^https:/.test(x.path)).map((x) => x.path);
      if (own.length) {
        const g = await sb.storage.from("ride-vehicle-photos").createSignedUrls(own, 3600).catch(() => null), m = new Map(((g && g.data) || []).map((x, k) => [x.path || own[k], x.error ? "" : x.signedUrl]));
        l = l.map((x) => (/^https:/.test(x.path) ? x : { ...x, path: m.get(x.path) || "" })).filter((x) => x.path);
      }
      return l.length ? l : null;
    }).then((l) => { l || OWPP.delete(ref); return l; }, () => { OWPP.delete(ref); return null; });
    OWPP.set(ref, q);
    if (OWPP.size > 60) OWPP.delete(OWPP.keys().next().value);
  }
  return q;
};
const owLean = () => { try { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))); } catch { return !1; } };
const owWarm = (u) => { try { if (!u || OWIM.has(u) || owLean()) return; const im = new Image(); im.decoding = "async"; im.src = u; OWIM.set(u, im); if (OWIM.size > 40) OWIM.delete(OWIM.keys().next().value); } catch {} };
/* mx19 (Max, MX17 hold): the six answers were awaited together, so one slow optional answer kept every car off the map.
   Each has its own time limit now, and the map draws without waiting for the slow ones (see load). An answer that is late
   or failed is "unknown": no label, and the filter that needs it shows as unavailable. */
const OW_OPT_MS = 4000, OW_FIRST_MS = 600, OW_PEND = Symbol("pending");
const owLim = (p, ms) => new Promise((res) => { let d = !1; const t = setTimeout(() => { d || ((d = !0), res(null)); }, ms); Promise.resolve(p).then((v) => { d || ((d = !0), clearTimeout(t), res(v)); }, () => { d || ((d = !0), clearTimeout(t), res(null)); }); });
const owSixStart = (list, country) => {
  const refs = list.map((x) => x.ref);
  const ask = (fn) => (list.length ? owLim(Promise.resolve().then(() => sb.rpc(fn, { p_refs: refs })).then((x) => (x && !x.error && Array.isArray(x.data) ? x.data : null), () => null), OW_OPT_MS) : Promise.resolve(void 0));
  return [ask("ride_driver_map_seats"), ask("ride_driver_map_looks"), ask("ride_driver_map_english"), ask("ride_driver_map_favs"), ask("ride_driver_map_seen"), country ? Promise.resolve(null) : owLim(owMovesAsk(refs), OW_OPT_MS)];
};
/* all six, each within its limit (used by the list fetched ahead of the tap) */
const owSix = (list, country) => Promise.all(owSixStart(list, country));
/* the list the Drivers screen fetched ahead of the tap. Used once, only while its references are still good (they last 90 s),
   only for the same place (150 m) and the same range. */
let OWW = null, OWOPEN = 0, owWarmBusy = !1, owWarmAt = 0;
const owWarmTake = (pos, lv) => { const w = OWW; OWW = null; if (!w || !pos || Date.now() - w.at > 55000 || w.lv !== lv) return null; const d = dist(w.pos, pos); return Math.hypot(d.x, d.y) < 150 ? w : null; };
export const owMapWarm = async () => {
  const pos = owPosGet();
  if (!pos || OWOPEN > 0 || owWarmBusy || Date.now() - owWarmAt < 45000) return !1;
  owWarmBusy = !0; owWarmAt = Date.now();
  try {
    const r = await sb.rpc("ride_driver_map_nearby", { p_lat: pos.lat, p_lng: pos.lng, p_radius_m: 8000, p_scope: "local" });
    if (!r || r.error || !Array.isArray(r.data)) return !1;
    const at = Date.now(), list = r.data, x = await owSix(list, !1), mv = x[5];
    if (OWOPEN > 0) return !1;
    /* Max, MX16 hold: this list is handed to the map and replaced a moment later by a newer look. Only a list with a car key for
       every car can be followed from one look to the next, so only such a list is handed over; otherwise the map asks for itself. */
    OWW = mv && list.every((q) => { const m = mv.get(q.ref); return m && m.car; }) ? { at, pos, lv: 8000, list, x } : null;
    owAhead(list.map((q) => { const m = mv && mv.get(q.ref); return { ...q, _car: m ? m.car : null }; }));
    return !0;
  } catch { return !1; } finally { owWarmBusy = !1; }
};
const owAhead = (rows) => {
  rows.slice(0, 12).forEach((r, i) => {
    if (!r || !r.ref) return;
    const k = owCk(r), kc = k ? OWCK.get(k) : null;
    const pics = (d) => { i < 8 && owWarm(d.photo_url); i < 6 && (owPhotoHit(k) || owWarm(pubUrl(d.public_photo_path))); };
    if (kc && Date.now() - kc.at < 3e5) pics(kc.d);
    else owCard(r.ref).then(() => { const d = OWCV.get(r.ref); if (!d) return; owKeep(r, d); pics(d); }, () => {});
    if (i >= 6 || !k) return;
    const e = owPhotoHit(k);
    if (e && Date.now() - e.at < 3e5) return void owWarm(pubUrl(e.l[0].path));
    owPhotoList(r.ref).then((l) => { if (!l) return; const o = owPhotoHit(k); if (!(o && owSameList(o.l, l))) OWPK.set(k, { l, at: Date.now() }); owWarm(pubUrl(OWPK.get(k).l[0].path)); }, () => {});
  });
  while (OWCK.size > 80) OWCK.delete(OWCK.keys().next().value);
  while (OWPK.size > 80) OWPK.delete(OWPK.keys().next().value);
};
const OWCP = new Map(), OWCV = new Map();
const owCard = (ref) => { let q = OWCP.get(ref); if (!q) { q = Promise.resolve(sb.rpc("ride_driver_map_card", { p_ref: ref })).then((r) => { const d = first(r && r.data); if (r && !r.error && d && d.full_name) OWCV.set(ref, d); else OWCP.delete(ref); return r; }, (e) => { OWCP.delete(ref); throw e; }); OWCP.set(ref, q); if (OWCP.size > 60) { const k = OWCP.keys().next().value; OWCP.delete(k); OWCV.delete(k); } } return q; };
/* or2: the list behind this map may be narrowed (sort box, search). Then only those drivers' cars are drawn. The answer is kept by reference and by
   car key, so a new look every 30 seconds does not blink. */
function owOnly(rows, only) {
  const ok = only ? only.slice().sort().join(",") : null, [ans, setAns] = R.useState(null), refs = rows.map((r) => r.ref).join(","), n = R.useRef(0);
  R.useEffect(() => {
    if (ok === null || !refs) return; const my = ++n.current, ids = ok ? ok.split(",") : [], rs = refs.split(",");
    const put = (set) => { my === n.current && setAns((o) => { const same = o && o.ok === ok; return { ok, bad: !set, refs: set ? new Set([...(same && o.refs ? o.refs : []), ...set]) : same ? o.refs : null, done: new Set(rs) }; }); };
    if (!ids.length) { put([]); return; }
    Promise.resolve(sb.rpc("ride_map_refs_are", { p_refs: rs, p_drivers: ids })).then((r) => put(r && !r.error && Array.isArray(r.data) ? r.data : null), () => put(null));
  }, [ok, refs]);
  const cars = R.useRef({ ok: null, yes: new Set(), no: new Set() });
  if (cars.current.ok !== ok) cars.current = { ok, yes: new Set(), no: new Set() };
  if (ans && ans.ok === ok && ans.refs) rows.forEach((r) => { if (r._car && ans.done.has(r.ref)) { const y = ans.refs.has(r.ref); (y ? cars.current.yes : cars.current.no).add(r._car); (y ? cars.current.no : cars.current.yes).delete(r._car); } });
  if (ok === null) return { on: !1, has: () => !0, wait: !1 };
  const mine = ans && ans.ok === ok ? ans : null;
  return { on: !0, wait: !mine && rows.length > 0, has: (r) => (mine && mine.refs && mine.done.has(r.ref) ? mine.refs.has(r.ref) : r._car && cars.current.yes.has(r._car) ? !0 : !!(mine && mine.bad && !mine.refs)) };
}
export function PdmMapOverlay({ lang, onClose, favOnly, enOnly, mine, focus, waitMax, only }) {
  const nav = useNav();
  const { userId } = useAuth();
  const [me, setMe] = R.useState(null), [fix, setFix] = R.useState(null), [meOn, setMeOn] = R.useState(!!mine), [rep, setRep] = R.useState(!1), [t0] = R.useState(() => Date.now()), meIn = R.useRef(!1);
  const [gs, setGs] = R.useState("wait");
  /* mx17: the place this phone reported in the last 10 minutes is used at once; the fresh answer replaces it only when it is more than 150 m away */
  const [pos, setPos] = R.useState(owPosGet);
  const [vr, setVr] = R.useState(2000);
  const [rows, setRows] = R.useState([]);
  const [fs, setFs] = R.useState("load");
  const [sel, setSel] = R.useState(null);
  const [selUntil, setSelUntil] = R.useState(null);
  const [view, setView] = R.useState("map");
  const [lb, setLb] = R.useState(null);
  const [need, setNeed] = R.useState(0);
  const [favOn, setFavOn] = R.useState(!!favOnly);
  const [enOn, setEnOn] = R.useState(!!enOnly), [enOk, setEnOk] = R.useState(!1);
  const [favsOk, setFavsOk] = R.useState(!1);
  const [seatsOk, setSeatsOk] = R.useState(!1);
  const ptsRef = R.useRef([]);
  const selKey = R.useRef(null);
  const selWho = R.useRef(null), selWait = R.useRef(!1), selFate = R.useRef(null), selAsk = R.useRef(0), lastPoll = R.useRef(0), langR = R.useRef(lang); langR.current = lang;
  /* flt1 (Lee, 24 Dec 2026): the Drivers screen opens this map from a tap on ONE car. That car's driver card opens at once
     (one tap, not two). focus = the area and car type that was tapped; used once, on the first cars that load. */
  const fz = R.useRef(focus && isFinite(focus.lat) && isFinite(focus.lng) ? focus : null), pickRef = R.useRef(null);
  const chBusy = R.useRef(!1);
  const [note, setNote] = R.useState(null);
  const [dim, setDim] = R.useState({ w: 360, h: 640 });
  const [now, setNow] = R.useState(() => Date.now());
  const trk = R.useRef(new Map());
  const [ghosts, setGhosts] = R.useState([]);
  const rowsRef = R.useRef(rows);
  rowsRef.current = rows;
  const seq = R.useRef(0), owRan = R.useRef(!1);
  R.useEffect(() => { OWOPEN++; return () => { OWOPEN = Math.max(0, OWOPEN - 1); }; }, []);
  const root = R.useRef(null);
  const box = R.useRef(null);
  const ptr = R.useRef(new Map());
  const pin = R.useRef(null);
  const pend = R.useRef({});
  const rafId = R.useRef(0);
  R.useEffect(() => () => { rafId.current && cancelAnimationFrame(rafId.current); }, []);
  const drag = R.useRef({ moved: !1, sx: 0, sy: 0, ox: 0, oy: 0 });
  const [off0, setOff] = R.useState({ x: 0, y: 0 });
  let off = off0;
  const [world, setWorld] = R.useState([]);
  const [mb, setMb] = R.useState(owMbOk);
  const offRef = R.useRef(off);
  offRef.current = off;
  const kRef = R.useRef(1);
  const dimRef = R.useRef({ w: 360, h: 640 });
  const vrRef = R.useRef(2000);
  vrRef.current = vr;
  const lv = vr > 8000 ? "country" : 8000; // the query never depends on the zoom inside the local range: zooming in must not drop drivers

  // 1 s clock: expiry is enforced on this tick, not only when the next poll lands
  R.useEffect(() => {
    const id = setInterval(() => { if (ptr.current.size === 0) setNow(Date.now()); }, 1000);
    return () => clearInterval(id);
  }, []);

  // map3: the phone's own place, kept up to date while the map is open, and whether passengers see this driver's car
  R.useEffect(() => {
    if (!userId) return;
    let on = !0;
    const ask = async () => { if (document.visibilityState !== "visible") return; const d = await owMeAsk(); on && d && setMe(d.driver ? d : null); };
    void LP.attach(userId); void ask();
    const f = () => setTimeout(ask, 900), id = setInterval(ask, 12000); LP.P.subs.add(f);
    return () => { on = !1; clearInterval(id); LP.P.subs.delete(f); };
  }, [userId]);
  R.useEffect(() => {
    if (gs !== "ok" || !navigator.geolocation || !navigator.geolocation.watchPosition) return;
    let last = null;
    const id = navigator.geolocation.watchPosition((p) => {
      const c = p.coords; if (!(c.accuracy <= 100) && last) return;
      const n = { lat: c.latitude, lng: c.longitude, hd: null }, d = last ? dist(last, n) : null, g = d ? Math.hypot(d.x, d.y) : 0;
      if (last && g < 4) return; // standing still: GPS wobble does not shake the car
      n.hd = Number.isFinite(c.heading) && c.speed > 1 ? c.heading : g > 12 ? ((Math.atan2(d.x, d.y) * 180) / Math.PI + 360) % 360 : last ? last.hd : null;
      last = n; setFix(n);
    }, () => {}, { enableHighAccuracy: !0, maximumAge: 2000, timeout: 30000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [gs]);
  // opened to look at your own car: close enough to recognise the street
  R.useEffect(() => { if (mine && pos && !meIn.current) { meIn.current = !0; setVr(350); } }, [mine, pos]);

  // initial focus in, and focus back out to whatever opened the map
  R.useEffect(() => {
    const prev = document.activeElement;
    const el = root.current;
    el && el.focus && el.focus();
    return () => {
      try {
        prev && prev.isConnected && prev.focus && prev.focus();
      } catch {}
    };
  }, []);

  const locate = R.useCallback(() => {
    if (!navigator.geolocation) return setGs("none");
    setGs("wait");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const q = owPosPut({ lat: p.coords.latitude, lng: p.coords.longitude });
        setPos((o) => { if (!o) return q; const d = dist(o, q); return Math.hypot(d.x, d.y) < 150 ? o : q; });
        setGs("ok");
      },
      () => setGs("denied"),
      { enableHighAccuracy: !0, timeout: 15000, maximumAge: 20000 },
    );
  }, []);
  R.useEffect(() => {
    locate();
  }, [locate]);
  R.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const f = () => setDim({ w: el.clientWidth || 360, h: el.clientHeight || 640 });
    f();
    let ro;
    try {
      ro = new ResizeObserver(f);
      ro.observe(el);
    } catch {}
    window.addEventListener("resize", f);
    return () => {
      window.removeEventListener("resize", f);
      ro && ro.disconnect();
    };
  }, [gs]);
  R.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // query generation: any scope or position change retires every earlier query and its rows
  R.useEffect(() => {
    seq.current++;
    trk.current.clear();
    setGhosts([]);
    setRows([]);
    setSel(null);
    setSelUntil(null);
    selKey.current = null;
    setView("map");
  }, [pos, lv]);

  const load = R.useCallback(async () => {
    if (!pos) return;
    const my = ++seq.current;
    try {
      /* mx17: the Drivers screen asked for this list a moment ago (owMapWarm): show it now and ask again right behind it */
      const owW = owWarmTake(pos, lv);
      const r = owW ? { data: owW.list } : await sb.rpc("ride_driver_map_nearby", { p_lat: pos.lat, p_lng: pos.lng, p_radius_m: lv === "country" ? 8000 : lv, p_scope: lv === "country" ? "country" : "local" });
      if (my !== seq.current) return;
      if (r && r.error) {
        const k = kind(r.error);
        // a refusal removes what was on the map; an old marker must not outlive the answer that says no
        setRows([]);
        setSel(null);
        setSelUntil(null);
        setView("map");
        setFs(k === "other" ? "err" : k);
        return;
      }
      const at = owW ? owW.at : Date.now();
      const list = Array.isArray(r && r.data) ? r.data : [];
      try { list.slice(0, 8).forEach((x) => x && x.ref && owCard(x.ref).catch(() => {})); } catch {}
      /* mx17 (Lee, 25 Dec 12:17): these six were asked one after another before any car was drawn; now together.
         Each keeps its old rule: seats, English and favourites are optional (a failed call = no label, no filter). */
      /* mx19 (Max, MX17 hold): draw as soon as all six answers are in or OW_FIRST_MS have passed, whichever is first; apply a
         later answer when it comes, only to this same look. While a card is open the first drawing waits for the moving-cars
         answer (it carries the car key the card is followed by), at most OW_OPT_MS. */
      const owCur = owW ? owW.x.slice() : [OW_PEND, OW_PEND, OW_PEND, OW_PEND, OW_PEND, OW_PEND];
      const owPrev = rowsRef.current;
      let owLeft = owW ? 0 : 6, owPainted = !1, owMvSeen = !1, owGraced = !1;
      const owReady = () => owLeft === 0 || (owGraced && (owCur[5] !== OW_PEND || !selKey.current));
      const owPaint = (owFirst) => {
      const [owS, owL, owE, owF, owN, mv] = owCur.map((v) => (v === OW_PEND ? null : v));
      const owMvNew = !!mv && !owMvSeen; mv && (owMvSeen = !0);
      const sm = owS === void 0 ? new Map() : owS ? new Map(owS.map((s) => [s.ref, s.passenger_seats])) : null;
      const lk = owL ? new Map(owL.map((s) => [s.ref, s])) : null;
      const en = owE === void 0 ? new Set() : owE ? new Set(owE.map((s) => (s && s.ref) || s)) : null;
      const fv = owF === void 0 ? new Set() : owF ? new Set(owF.map((s) => (s && s.ref) || s)) : null;
      const sn = owN ? new Map(owN.map((x) => [x.ref, x.mins])) : null;
      if (my !== seq.current) return;
      const nrows = list.map((x) => { const k = lk && lk.get(x.ref); const m = mv && mv.get(x.ref); m && m.exact && owMvNew && owTrackAdd(trk.current, m.car, m.trail, mv.at); return { ...x, _car: m ? m.car : null, _live: !!(m && m.exact), _until: pdmUntil(at, x.shows_until), _seats: sm && sm.get(x.ref) != null ? Number(sm.get(x.ref)) : null, _colour: k ? k.colour : null, _fav: !!(fv && fv.has(x.ref)), _seen: sn && sn.has(x.ref) ? sn.get(x.ref) : null, _en: !!(en && en.has(x.ref)), heading: k && k.heading_deg != null ? Number(k.heading_deg) : x.heading }; });
      if (owFirst || owMvNew) { try { owAhead(nrows); } catch {} }
      setFavsOk(!!fv);
      setEnOk(!!en);
      if (sm) setSeatsOk(!0);
      else setSeatsOk(!1);
      if (mv && owMvNew) { const keep = new Set(nrows.map((x) => x._car)); owGone(setGhosts, owPrev.filter((x) => x._car && x._until > at && !keep.has(x._car))); [...trk.current.keys()].forEach((c) => keep.has(c) || setTimeout(() => trk.current.delete(c), 900)); }
      // every poll mints new refs: keep the open card on the same driver, found by his car key and by nothing else.
      // He is "gone" only when this look gave a key for every car and his is not among them. Otherwise we do not know: ask, claim nothing.
      /* mx19: the decision below is made once, at the first drawing of a look (a selection made on an older look). A later
         answer never resets a selection. A car picked from THIS look before its key was known gets the key the server gives
         for that same reference. */
      if (!owFirst && owMvNew && selKey.current === "?" && selWho.current && selWho.current.ref) { const z = mv.get(selWho.current.ref); z && z.car && (selKey.current = "c:" + z.car); }
      const owK = owFirst ? selKey.current : null; let owM = null, owFate = null;
      if (owK) {
        owM = owK === "?" ? null : nrows.find((x) => owId(x) === owK) || null;
        if (!owM) owFate = owK !== "?" && mv && nrows.every((x) => x._car) ? "gone" : "ask";
      }
      setRows(nrows);
      lastPoll.current = at;
      if (owFirst && owW) setTimeout(() => { my === seq.current && load(); }, 60);
      if (owK) {
        if (selKey.current === owK) {
          if (owM) {
            setSel(owM.ref); selWho.current && (selWho.current.ref = owM.ref);
            if (selWait.current) { selWait.current = !1; setSelUntil(null); setView("card"); setNote(null); }
          } else if (selWait.current) {
            selWait.current = !1; selKey.current = null; selWho.current = null;
            setNote(owFate === "gone" ? OW_GONE(langR.current) : OW_ASK(langR.current));
          } else selFate.current = owFate;
        }
      } else if (owFirst && fz.current && nrows.length) {
        const f = fz.current; fz.current = null;
        const far = (x) => { const a = (x.cell_lat - f.lat) * 111, b = (x.cell_lng - f.lng) * 111 * Math.cos(f.lat * Math.PI / 180); return Math.sqrt(a * a + b * b) + (f.cls && x.vehicle_class && x.vehicle_class !== f.cls ? 0.8 : 0); };
        const m = nrows.slice().sort((a, b) => far(a) - far(b))[0];
        if (m && far(m) < 2.2 && pickRef.current) pickRef.current(m);
      }
      setNow(at);
      setFs("ok");
      };
      if (!owW) {
        await new Promise((go) => {
          let done = !1; const fire = () => { done || ((done = !0), go()); };
          const tm = setTimeout(() => { owGraced = !0; owReady() && fire(); }, OW_FIRST_MS);
          owSixStart(list, lv === "country").forEach((p, i) => p.then((v) => {
            owCur[i] = v; owLeft--;
            if (owPainted) { if (my === seq.current) { try { owPaint(!1); } catch {} } }
            else if (owReady()) { clearTimeout(tm); fire(); }
          }));
        });
        if (my !== seq.current) return;
      }
      owPainted = !0;
      owPaint(!0);
    } catch {
      if (my === seq.current) {
        setRows([]);
        setSel(null);
        setSelUntil(null);
        setView("map");
        setFs("err");
      }
    }
  }, [pos, lv]);
  R.useEffect(() => {
    if (!pos) return;
    setFs("load");
    /* mx17: the first look starts at once; later changes (zoom level, a new place) still wait 350 ms */
    const first = setTimeout(load, owRan.current ? 350 : 0);
    owRan.current = !0;
    const id = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [pos, lv, load]);

  // cars in other countries: to look at, not to choose
  R.useEffect(() => {
    if (!pos || lv !== "country") return;
    let on = !0;
    const go = async () => { if (document.visibilityState !== "visible") return; try { const r = await sb.rpc("ride_driver_map_world", { p_lat: pos.lat, p_lng: pos.lng }); on && r && !r.error && Array.isArray(r.data) && setWorld(r.data.map((x, i) => ({ ...x, ref: "w" + i, _colour: x.colour, _live: !1 }))); } catch {} };
    void go();
    const id = setInterval(go, 60000);
    return () => { on = !1; clearInterval(id); };
  }, [pos, lv]);

  // live1: where the cars already on this map are now. Every 4 s, only while the map is on screen and at least one car is moving. Not a new look.
  R.useEffect(() => {
    if (!pos || lv === "country") return;
    let busy = !1, stop = !1, hold = 0;
    const id = setInterval(async () => {
      const cur = rowsRef.current;
      if (busy || stop || Date.now() < hold || document.visibilityState !== "visible" || !cur.some((r) => r._live)) return;
      busy = !0;
      const my = seq.current;
      const mv = await owMovesAsk(cur.filter((r) => r._car).map((r) => r.ref));
      busy = !1;
      if (stop || my !== seq.current) return;
      if (!mv) return void (hold = Date.now() + 20000);
      mv.forEach((m) => m.exact && owTrackAdd(trk.current, m.car, m.trail, mv.at));
      const lost = cur.filter((r) => r._car && !mv.has(r.ref));
      if (lost.length || cur.some((r) => mv.has(r.ref) && mv.get(r.ref).exact !== r._live)) {
        owGone(setGhosts, lost);
        setRows((o) => o.filter((r) => !r._car || mv.has(r.ref)).map((r) => { const m = mv.get(r.ref); return m && m.exact !== r._live ? { ...r, _live: m.exact } : r; }));
      }
    }, OWL_POLL);
    return () => { stop = !0; clearInterval(id); };
  }, [pos, lv]);
  R.useEffect(() => {
    if (!ghosts.length) return;
    const id = setTimeout(() => setGhosts((g) => g.filter((x) => x.end > Date.now())), 900);
    return () => clearTimeout(id);
  }, [ghosts]);

  const [all, setAll] = R.useState(!1), OL = owOnly(rows, all || mine ? null : only);
  const clsMin = (c) => (c === "van" || c === "bus" ? 8 : c === "large_suv" ? 6 : 4);
  const owW0 = owUseWaitPref(), [owAllX, setOwAllX] = R.useState(!1), owW = waitMax === undefined ? owW0 : { max: waitMax, all: owAllX, setAll: setOwAllX };
  const favF = favOn && favsOk;
  const owWOut = !favF && owW && owW.max != null && !owW.all && rows.some((r) => r._until > now && (!seatsOk || need === 0 || (r._seats != null ? r._seats : clsMin(r.vehicle_class)) >= need) && !owWaitOk(owRowMin(gs === "city" ? null : pos, r), owW));
  const owOneAsk = view === "map" && meOn && !!me && !me.shown && me.reason === "no_location" && gs !== "ok" && !(LP.P.hb !== "denied" && LP.P.hb !== "paused" && Date.now() - t0 < 25000);
  const liveRows = rows.filter((r) => r._until > now && (OL.has(r) || (r.ref === sel && view !== "map")) && (!enOn || !enOk || r._en) && (!favF || r._fav || (r.ref === sel && view !== "map")) && (!seatsOk || need === 0 || (r._seats != null ? r._seats : clsMin(r.vehicle_class)) >= need) && (favF || r.ref === sel || owWaitOk(owRowMin(gs === "city" ? null : pos, r), owW)));
  const pickNeed = (n) => { selKey.current = null; setSel(null); setSelUntil(null); setView("map"); setNote(null); setNeed(n); };
  const selRow = sel ? liveRows.find((r) => r.ref === sel) || null : null;
  const cardUntil = selRow ? Math.min(selRow._until, selUntil && selUntil.ref === selRow.ref ? selUntil.at : Infinity) : 0;
  // the picked driver ran out of time: close every layer, keep the map, say so once
  R.useEffect(() => {
    if (!sel || (selRow && cardUntil > now)) return;
    const raw = rows.find((r) => r.ref === sel), fate = selFate.current; selFate.current = null;
    const shut = (keep) => { keep || (selKey.current = null, selWho.current = null); setSel(null); setSelUntil(null); setView((v) => (v === "map" ? v : "map")); };
    if (fate === "gone") { shut(); setNote(OW_GONE(lang)); return; } // a fresh look at the map did not find this driver
    if (fate === "ask") { shut(); setNote(OW_ASK(lang)); return; } // this look could not tell which car is this driver: ask for a new tap, claim nothing
    if (raw && raw._until > now && !(selUntil && selUntil.ref === sel && selUntil.at <= now)) { shut(); return; } // the passenger's own filter hid the car: close, claim nothing
    if (Date.now() - selAsk.current < 6000) { shut(); return; } // asked a moment ago
    selAsk.current = Date.now(); selWait.current = !0; shut(!0); load(); // only our copy got old (the page sat in the background): look again before saying anything
  }, [sel, selRow, cardUntil, now, lang, rows]);
  // mx16: back from the background, look at the map again at once instead of waiting for the next 30-second turn
  R.useEffect(() => {
    const f = () => { document.visibilityState === "visible" && Date.now() - lastPoll.current > 20000 && load(); };
    let z = 0; const off = onPresence(() => { clearTimeout(z); z = setTimeout(load, Math.max(0, 5000 - (Date.now() - lastPoll.current))); });
    document.addEventListener("visibilitychange", f);
    return () => { document.removeEventListener("visibilitychange", f); off(); clearTimeout(z); };
  }, [load]);

  // focus follows the layer; closing a layer returns to the car that opened it
  R.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const id = requestAnimationFrame(() => {
      if (view === "map") {
        const m = sel && el.querySelector('[data-ref="' + sel + '"]');
        (m || el).focus();
      } else {
        const layer = el.querySelector('[data-ow="pdm-card"],[data-ow="pdm-passport"]');
        const b = layer && layer.querySelector(FOCUSABLE);
        (b || layer || el).focus();
      }
    });
    return () => cancelAnimationFrame(id);
  }, [view]);
  R.useEffect(() => {
    if (fs === "disabled" || fs === "market" || fs === "signin" || fs === "rate" || fs === "err") {
      const el = root.current && root.current.querySelector('[data-ow="pdm-back-list"]');
      el && el.focus();
    }
  }, [fs]);

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (lb) return setLb(null);
      if (rep) return setRep(!1);
      if (view !== "map") setView(view === "passport" ? "card" : "map");
      else onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const el = root.current;
    if (!el) return;
    const layer = lb ? el.querySelector('[data-ow="pdm-lightbox"]') || el : rep ? el.querySelector('[data-ow="pdm-report"]') || el : view === "map" ? el : el.querySelector('[data-ow="pdm-card"],[data-ow="pdm-passport"]') || el;
    const f = [...layer.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null || n.ownerSVGElement);
    if (!f.length) return e.preventDefault();
    const a = document.activeElement;
    const i = f.indexOf(a);
    if (e.shiftKey && (i <= 0 || a === el)) {
      e.preventDefault();
      f[f.length - 1].focus();
    } else if (!e.shiftKey && (i === f.length - 1 || a === el)) {
      e.preventDefault();
      f[0].focus();
    }
  };

  const centreOn = (r) => {
    const p = ptsRef.current.find((q) => q.r.ref === r.ref);
    if (!p) return;
    const h = dimRef.current.h;
    const top = h - CARD_BOTTOM - cardHeight(h);
    const visCy = (64 + top) / 2;
    const kk = kRef.current || 1;
    setOff({ x: p.x, y: p.y - (h / 2 - visCy) / kk });
  };
  const pick = (r) => {
    setSel(r.ref);
    setSelUntil(null);
    selKey.current = owId(r) || "?";
    selWho.current = { name: "", cls: r.vehicle_class || "", lat: r.cell_lat, lng: r.cell_lng, ref: r.ref }; selWait.current = !1; selFate.current = null;
    setView("card");
    setNote(null);
    centreOn(r);
  };
  pickRef.current = pick;
  const step = (d) => {
    const i = liveRows.findIndex((r) => r.ref === sel);
    const r = liveRows[i + d];
    if (i < 0 || !r) return;
    pick(r);
  };
  // pick2: Reserve hands the Request screen the driver, exactly like a pick from the list. No timed hold.
  const choose = async () => {
    if (chBusy.current) return;
    if (!selRow || Date.now() >= cardUntil) {
      // mx16: our copy of this car is old. Look again; the card comes back if the driver is still online
      selAsk.current = Date.now(); selWait.current = !0; setSel(null); setSelUntil(null); setView("map"); setNote(tr(lang, "Updating…", "Actualizando…")); load();
      return;
    }
    chBusy.current = !0;
    try {
      const r = await sb.rpc("ride_driver_map_pick", { p_ref: selRow.ref });
      if (r && r.error) return setNote(tr(lang, "Could not open that driver. Try again.", "No se pudo abrir ese conductor. Intente de nuevo."));
      const id = r && typeof r.data === "string" && /^[0-9a-f-]{36}$/i.test(r.data) ? r.data : null;
      if (!id) {
        selKey.current = null;
        setSel(null);
        setView("map");
        return setNote(tr(lang, "That driver went offline. Pick another driver.", "Ese conductor se desconectó. Elija otro conductor."));
      }
      pdmSelClear(userId);
      pdmIntentClear(userId);
      nav(lnk("oneride", "/request?to=" + id));
    } catch {
      setNote(tr(lang, "Could not open that driver. Try again.", "No se pudo abrir ese conductor. Intente de nuevo."));
    } finally {
      chBusy.current = !1;
    }
  };

  const vMax = () => { const d = dimRef.current, rp = Math.max(60, Math.min(d.w, d.h) / 2 - 18); return pos ? (rp * WC * wcl(pos)) / Math.max(d.w, d.h) : 250000; }; // the whole height of the world on the screen
  const clampV = (v) => Math.min(vMax(), Math.max(25, v));
  const clampXY = (o, v) => { if (!pos) return o; const d = dimRef.current, rp = Math.max(60, Math.min(d.w, d.h) / 2 - 18), c = wcl(pos), half = (WC * c) / 2, hy = Math.max(0, half - ((d.h / 2) * v) / rp), y0 = wm(pos.lat) * c; return { x: Math.max(-half, Math.min(half, o.x)), y: Math.max(-hy, Math.min(hy, y0 + o.y)) - y0 }; };
  // gesture updates are applied at most once per frame; a late frame never replays old input, and a poll landing mid-gesture only adds rows
  const flush = () => {
    rafId.current = 0;
    const p = pend.current;
    pend.current = {};
    if (p.vr != null) setVr(p.vr);
    if (p.off) setOff(p.off);
  };
  const sched = () => { if (!rafId.current) rafId.current = requestAnimationFrame(flush); };
  const cap = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} };
  // one finger or the mouse drags the map; two fingers pinch (and pan with the midpoint). A drag of more than a few pixels is never a tap on a car.
  const down = (e) => {
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.current.size === 1) drag.current = { moved: !1, sx: e.clientX, sy: e.clientY, ox: offRef.current.x, oy: offRef.current.y };
    if (ptr.current.size === 2) {
      drag.current.moved = !0;
      ptr.current.forEach((_, id) => { try { e.currentTarget.setPointerCapture(id); } catch {} });
      const [a, b] = [...ptr.current.values()];
      pin.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, v: vrRef.current, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ox: offRef.current.x, oy: offRef.current.y, k: kRef.current || 1 };
    }
  };
  const move = (e) => {
    if (!ptr.current.has(e.pointerId)) return;
    ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.current.size === 2 && pin.current) {
      const [a, b] = [...ptr.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const p = pin.current;
      const nv = clampV(p.v * (p.d / d));
      const no = clampXY({ x: p.ox - ((a.x + b.x) / 2 - p.mx) / p.k, y: p.oy + ((a.y + b.y) / 2 - p.my) / p.k }, nv);
      vrRef.current = nv;
      offRef.current = no;
      pend.current.vr = nv;
      pend.current.off = no;
      sched();
    } else if (ptr.current.size === 1) {
      const g = drag.current;
      const dx = e.clientX - g.sx;
      const dy = e.clientY - g.sy;
      if (!g.moved && Math.hypot(dx, dy) > 6) {
        g.moved = !0;
        cap(e);
      }
      if (g.moved && kRef.current > 0) {
        const no = clampXY({ x: g.ox - dx / kRef.current, y: g.oy + dy / kRef.current }, vrRef.current);
        offRef.current = no;
        pend.current.off = no;
        sched();
      }
    }
  };
  const up = (e) => {
    ptr.current.delete(e.pointerId);
    if (ptr.current.size < 2) pin.current = null;
    if (ptr.current.size === 1) {
      // one finger left after a pinch: carry on dragging from where it is, without a jump
      const [r] = [...ptr.current.values()];
      drag.current = { moved: !0, sx: r.x, sy: r.y, ox: offRef.current.x, oy: offRef.current.y };
    }
    if (ptr.current.size === 0 && (pend.current.vr != null || pend.current.off)) {
      rafId.current && cancelAnimationFrame(rafId.current);
      flush();
    }
  };
  const wheel = (e) => setVr((v) => clampV(v * Math.exp(e.deltaY * 0.002)));

  if (vr > 8000) { off = clampXY(off0, vr); offRef.current = off; }
  const cx = dim.w / 2;
  const cy = dim.h / 2;
  const RP = Math.max(60, Math.min(dim.w, dim.h) / 2 - 18);
  const k = RP / vr;
  kRef.current = k;
  dimRef.current = dim;
  const vpos = pos ? wback(pos, off) : null;
  const at = pos && fix ? wdist(pos, fix) : { x: 0, y: 0 };
  const ux = cx + (at.x - off.x) * k;
  const uy = cy - (at.y - off.y) * k;
  const moved = Math.abs(off.x - at.x) > 1 || Math.abs(off.y - at.y) > 1;
  const myCar = !!(pos && gs !== "city" && me && (me.shown || me.reason === "no_location"));
  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const pts = pos ? liveRows.map((r) => { const g = r._live && owTrackAt(trk.current.get(r._car), Date.now() - OWL_LAG); return { r, ...wdist(pos, g ? { lat: g.la, lng: g.ln } : { lat: Number(r.cell_lat), lng: Number(r.cell_lng) }) }; }) : [];
  const cnt = {};
  ptsRef.current = pts;
  // A driver is never hidden because of the zoom: out of view, it becomes an arrow pin on the edge of the map that points at it.
  const yMax = view === "card" ? dim.h - CARD_BOTTOM - cardHeight(dim.h) - 16 : dim.h - 100;
  const xMax = dim.w - 70;
  // live1: a place on the ground to a place on the screen, with the slide and zoom of THIS drawing, so a moving car stays locked to the streets
  const place = (la, ln, fx, fy) => {
    const p = wdist(pos, { lat: la, lng: ln });
    const px = cx + (p.x - off.x) * k;
    const py = cy - (p.y - off.y) * k;
    if (px < 4 || px > dim.w - 4 || py < 70 || py > (view === "card" ? yMax : dim.h - 90)) {
      const ex = Math.max(26, Math.min(xMax, px));
      const ey = Math.max(96, Math.min(Math.max(96, yMax - 6), py));
      return { x: ex, y: ey, edge: !0, ang: (Math.atan2(px - ex, ey - py) * 180) / Math.PI };
    }
    return { x: px + fx, y: py + fy };
  };
  const shown = pts.map((p) => {
    if (p.r._live) return { r: p.r, fx: 0, fy: 0 };
    const kk = Math.round(p.x / 100) + ":" + Math.round(p.y / 100);
    const i = (cnt[kk] = (cnt[kk] || 0) + 1) - 1;
    const o = Math.min(i * 7, 16);
    return { r: p.r, fx: Math.cos(i * 2.4) * o, fy: Math.sin(i * 2.4) * o };
  });
  const ringLabel = (m) => (m >= 1000 ? (m / 1000).toFixed(m % 1000 ? 1 : 0) + " km" : Math.round(m) + " m");
  const msg =
    fs === "disabled" ? tr(lang, "The driver map is not available yet.", "El mapa de conductores aún no está disponible.")
    : fs === "market" ? tr(lang, "The driver map is not open in your area yet.", "El mapa de conductores aún no está abierto en su zona.")
    : fs === "rate" ? tr(lang, "Too many looks. Wait a minute and try again.", "Demasiadas consultas. Espere un minuto e intente de nuevo.")
    : fs === "signin" ? tr(lang, "Sign in to see drivers.", "Inicie sesión para ver conductores.")
    : fs === "err" ? tr(lang, "Could not load drivers. Try again.", "No se pudieron cargar los conductores. Intente de nuevo.")
    : null;
  const bar = { position: "absolute", left: 10, right: 10, display: "flex", alignItems: "center", gap: 8, zIndex: 2 };
  return t.jsxs("div", {
    ref: root,
    tabIndex: -1,
    onKeyDown: onKey,
    "data-ow": "pdm-map",
    className: "card",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": tr(lang, "Driver map", "Mapa de conductores"),
    style: { position: "fixed", inset: 0, zIndex: 100, borderRadius: 0, overflow: "hidden", padding: 0, outline: "none" },
    children: [
      t.jsxs("div", { ref: box, style: { position: "absolute", inset: 0, touchAction: "none", cursor: "grab" }, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onWheel: wheel, children: [
        pos && t.jsxs("svg", {
          width: dim.w, height: dim.h, viewBox: "0 0 " + dim.w + " " + dim.h,
          role: "group", "aria-label": tr(lang, "Map of nearby drivers", "Mapa de conductores cercanos"), "data-ow": "pdm-svg", "data-vr": Math.round(vr),
          style: { display: "block", touchAction: "none", background: "rgba(128,128,128,.07)" },
          children: [
            t.jsx(OwTiles, { pos: vpos, k, w: dim.w, h: dim.h, isDark, mb, onFail: () => mb && (owMbFail(), setMb(!1)) }),
            gs !== "city" && vr <= 60000 && [1, 2 / 3, 1 / 3].map((f, i) => t.jsxs("g", { children: [
              t.jsx("circle", { cx: ux, cy: uy, r: RP * f, fill: "none", stroke: "rgba(128,128,128,.4)", strokeDasharray: "3 4" }),
              t.jsx("text", { x: ux + 4, y: uy - RP * f + 12, fontSize: 10, fill: "currentColor", opacity: 0.6, children: ringLabel(vr * f) }),
            ] }, i)),
            gs !== "city" && t.jsx("circle", { "data-ow": "pdm-you", cx: ux, cy: uy, r: 7, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }),
            gs !== "city" && !myCar && t.jsx("text", { x: ux, y: uy + 22, fontSize: 10, textAnchor: "middle", fill: "currentColor", children: tr(lang, "You", "Usted") }),
            pos && lv === "country" && !OL.on && world.map((r, i) => { const same = world.slice(0, i).filter((q) => q.cell_lat === r.cell_lat && q.cell_lng === r.cell_lng).length, o = Math.min(same * 7, 21), q = place(Number(r.cell_lat), Number(r.cell_lng), Math.cos(same * 2.4) * o, Math.sin(same * 2.4) * o); return q.edge ? null : t.jsx(Car, { x: q.x, y: q.y, live: !1, a: 1, heading: null, refId: r.ref, cls: r.vehicle_class, colour: r._colour, sc: carScale(vr) * (vr > 400000 ? 0.55 : 0.75), label: tr(lang, "Car in " + wLand(lang, r.country), "Carro en " + wLand(lang, r.country)), isDrag: () => drag.current.moved, onPick: () => setNote(tr(lang, "This car is in " + wLand(lang, r.country) + ". You can choose drivers in the country you are in.", "Este carro está en " + wLand(lang, r.country) + ". Puede elegir conductores del país donde usted está.")) }, r.ref); }),
            pos && ghosts.map((g) => t.jsx(LiveCar, { ghost: !0, place, trk, row: g.row, fx: 0, fy: 0, sc: carScale(vr) * (vr > 400000 ? 0.55 : vr > 60000 ? 0.75 : 1), lang, onPick: () => {} }, "g" + g.row._car)),
            shown.map((p) => t.jsx(LiveCar, { place, trk, row: p.r, fx: p.fx, fy: p.fy, old: p.r._until - now < 25000, sc: carScale(vr) * (vr > 400000 ? 0.55 : vr > 60000 ? 0.75 : 1), lang, isDrag: () => drag.current.moved, sel: !!(selRow && selRow.ref === p.r.ref), onPick: () => pick(p.r) }, p.r._car || p.r.ref)),
            myCar && t.jsx(MyCar, { place, fix: fix || { lat: pos.lat, lng: pos.lng, hd: null }, me, sc: Math.max(1, carScale(vr)), lang, isDrag: () => drag.current.moved, onPick: () => { setSel(null); selKey.current = null; setView("map"); setMeOn(!0); } }),
          ],
        }),
      ] }),
      liveRows.length > 0 && t.jsx("ul", { "data-ow": "pdm-list", "aria-label": tr(lang, "Drivers near you", "Conductores cerca de usted"), style: { ...SR, listStyle: "none" }, children: liveRows.map((r, i) => t.jsx("li", { children: t.jsx("button", { type: "button", "data-ow": "pdm-list-item", "data-ref": r.ref, onClick: () => pick(r), children: tr(lang, "Driver " + (i + 1) + ", " + (r.vehicle_class || "regular") + ". Open card.", "Conductor " + (i + 1) + ", " + (r.vehicle_class || "regular") + ". Abrir tarjeta.") }) }, r.ref)) }),
      t.jsxs("div", { "data-ow": "pdm-top", style: { ...bar, zIndex: 4, flexWrap: "wrap", top: "calc(10px + env(safe-area-inset-top))", pointerEvents: "none" }, children: [
        pos && t.jsx("span", { role: "status", "data-ow": "pdm-count", style: { display: "inline-flex", alignItems: "center", minHeight: 44, whiteSpace: "nowrap", padding: "0 clamp(7px,calc(9.7vw - 24px),14px)", fontSize: 13, fontWeight: 700, pointerEvents: "auto", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: fs === "load" || OL.wait ? tr(lang, "Looking…", "Buscando…") : liveRows.length + (liveRows.length === 1 ? tr(lang, " driver", " conductor") : tr(lang, " drivers", " conductores")) + (lv === "country" ? tr(lang, " in your country", " en su país") + (world.length && !OL.on ? " · " + (liveRows.length + world.length) + tr(lang, " worldwide", " en el mundo") : "") : "") }),
        view === "map" && OL.on && t.jsxs("button", { type: "button", "data-ow": "pdm-only", "aria-label": tr(lang, "Filter on. Show every driver", "Filtro activo. Ver todos los conductores"), onClick: () => { setNote(null); setAll(!0); }, className: "ow-tap", style: { pointerEvents: "auto", minHeight: 44, display: "inline-flex", alignItems: "center", gap: 6, padding: "0 12px", fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", background: "#fff", color: "#0a5f58", border: "1px solid rgba(0,0,0,.12)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: [tr(lang, "Filter", "Filtro"), t.jsx("span", { "aria-hidden": !0, children: "\u2715" })] }),
        view === "map" && seatsOk && t.jsx(SeatFilter, { lang, need, onNeed: pickNeed }),
        view === "map" && enOk && t.jsx("button", { type: "button", role: "checkbox", "data-ow": "pdm-en", "aria-checked": enOn, "aria-label": tr(lang, "Only drivers who speak English", "Solo conductores que hablan inglés"), onClick: () => { selKey.current = null; setSel(null); setSelUntil(null); setNote(null); setEnOn(!enOn); }, style: { pointerEvents: "auto", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, fontSize: 13.5, fontWeight: 800, background: enOn ? "#fff" : "#000", color: enOn ? "#0a5f58" : "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: tr(lang, "EN", "EN") }),
        view === "map" && favsOk && t.jsx("button", { type: "button", role: "checkbox", "data-ow": "pdm-fav", "aria-checked": favOn, "aria-label": tr(lang, "Only my favorites", "Solo mis favoritos"), onClick: () => { selKey.current = null; setSel(null); setSelUntil(null); setNote(null); setFavOn(!favOn); }, style: { pointerEvents: "auto", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, background: favOn ? "#fff" : "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: t.jsx(OwHeart, { on: favOn }) }),
      ] }),
      pos && mb && t.jsx(OwMbCredit, { lang, top: (lv === "country" ? "calc(108px + env(safe-area-inset-top))" : "calc(60px + env(safe-area-inset-top))") }),
      pos && !mb && t.jsx("a", { href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener noreferrer", "data-ow": "pdm-attrib", "aria-label": "\u00a9 OpenStreetMap contributors", style: { position: "absolute", left: 4, top: "calc(60px + env(safe-area-inset-top))", zIndex: 2, minHeight: 44, display: "flex", alignItems: "center", padding: "0 6px", background: "transparent", color: "#333", textDecoration: "none" }, children: t.jsx("span", { style: { fontSize: 9, lineHeight: 1.2, padding: "1px 5px", borderRadius: 6, background: "rgba(255,255,255,.7)", color: "#333", opacity: 0.85 }, children: "\u00a9 OpenStreetMap contributors" }) }),
      view === "map" && t.jsxs("div", { "data-ow": "pdm-controls", style: { position: "absolute", right: 10, top: "calc(64px + env(safe-area-inset-top))", display: "flex", flexDirection: "column", gap: 8, zIndex: 2 }, children: [
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600, opacity: vr <= 25 ? 0.4 : 1 }, "aria-label": tr(lang, "Zoom in", "Acercar"), disabled: vr <= 25, onClick: () => setVr((v) => clampV(v / 1.7)), "data-ow": "pdm-zin", children: "+" }),
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600, opacity: vr >= vMax() - 1 ? 0.4 : 1 }, "aria-label": tr(lang, "Zoom out", "Alejar"), disabled: vr >= vMax() - 1, onClick: () => setVr((v) => clampV(v * 1.7)), "data-ow": "pdm-zout", children: "\u2212" }),
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600 }, "aria-label": tr(lang, "Center on my location", "Centrar en mi ubicación"), title: tr(lang, "Center on my location", "Centrar en mi ubicación"), onClick: () => (gs === "ok" ? setOff({ x: at.x, y: at.y }) : (setPos(null), setFs("load"), locate())), "data-ow": "pdm-center", children: t.jsxs("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": !0, children: [t.jsx("circle", { cx: 12, cy: 12, r: 7 }), t.jsx("circle", { cx: 12, cy: 12, r: 2.2, fill: "#fff" }), t.jsx("path", { d: "M12 2v3M12 19v3M2 12h3M19 12h3" })] }) }),
      ] }),
      (gs === "wait" || ((gs === "denied" || gs === "none") && !owOneAsk) || msg || note || (fs === "ok" && liveRows.length === 0)) && t.jsxs("div", { className: "card", style: { position: "absolute", left: 10, right: 70, top: seatsOk ? "calc(158px + env(safe-area-inset-top))" : "calc(112px + env(safe-area-inset-top))", padding: 10, fontSize: 13.5, zIndex: 2 }, children: [
        gs === "wait" && t.jsx("p", { role: "status", children: tr(lang, "Finding where you are…", "Buscando dónde está…") }),
        (gs === "denied" || gs === "none") && !owOneAsk && t.jsx("div", { role: "alert", "data-ow": "pdm-noloc", children: t.jsx(OwLocAsk, { lang, onOk: locate, msg: tr(lang, "Turn on your location to see drivers near you.", "Active su ubicación para ver conductores cerca de usted."), city: { label: tr(lang, "See Medellín", "Ver Medellín"), go: () => { setPos(MDE); setVr(4000); setGs("city"); } } }) }),
        msg && t.jsx("p", { role: "alert", "data-ow": "pdm-msg", style: { fontWeight: 700 }, children: msg }),
        fs === "ok" && OL.on && !OL.wait && liveRows.length === 0 && rows.some((r) => r._until > now) && t.jsxs("p", { "data-ow": "pdm-only-empty", children: [tr(lang, "No cars here match your filter. ", "Ningún carro aquí cumple su filtro. "), t.jsx("button", { type: "button", onClick: () => setAll(!0), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 3 }, children: tr(lang, "Show all", "Ver todos") }, "b")] }),
        fs === "ok" && !(OL.on && rows.some((r) => r._until > now)) && liveRows.length === 0 && enOn && enOk && t.jsxs("p", { "data-ow": "pdm-en-empty", children: [tr(lang, "No drivers here who speak English right now. ", "Ningún conductor aquí habla inglés ahora. "), t.jsx("button", { type: "button", onClick: () => setEnOn(!1), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 4 }, children: tr(lang, "Show everyone", "Ver todos") })] }),
        fs === "ok" && !(OL.on && rows.some((r) => r._until > now)) && liveRows.length === 0 && !(enOn && enOk) && favF && t.jsxs("p", { "data-ow": "pdm-fav-empty", children: [tr(lang, "None of your favorites are online here. ", "Ninguno de sus favoritos está en línea aquí. "), t.jsx("button", { type: "button", "data-ow": "pdm-fav-all", onClick: () => setFavOn(!1), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 3 }, children: tr(lang, "Show all", "Ver todos") }, "b")] }),
        fs === "ok" && !(OL.on && rows.some((r) => r._until > now)) && liveRows.length === 0 && !(enOn && enOk) && !favF && !owWOut && need > 0 && seatsOk && t.jsx("p", { "data-ow": "pdm-empty", children: tr(lang, "No cars with " + (need === 8 ? "8 or more" : need) + " seats nearby. Try fewer seats or zoom out.", "No hay carros con " + (need === 8 ? "8 o más" : need) + " puestos cerca. Pruebe con menos puestos o aleje el mapa.") }),
        fs === "ok" && !(OL.on && rows.some((r) => r._until > now)) && liveRows.length === 0 && owWOut && t.jsx("p", { "data-ow": "pdm-empty", children: [tr(lang, "No drivers within " + owW.max + " min right now. ", "No hay conductores a " + owW.max + " min o menos ahora. "), t.jsx("button", { type: "button", "data-ow": "pdm-wait-all", onClick: () => owW.setAll(!0), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 3 }, children: tr(lang, "Show all", "Ver todos") }, "b")] }),
        fs === "ok" && !(OL.on && rows.some((r) => r._until > now)) && liveRows.length === 0 && !(enOn && enOk) && !favF && !owWOut && !(need > 0 && seatsOk) && t.jsx("p", { "data-ow": "pdm-empty", children: lv === "country" ? world.length && vr > 1e6 ? tr(lang, "No drivers in your country yet. These cars are in other countries.", "Aún no hay conductores en su país. Estos carros están en otros países.") : world.length ? tr(lang, "No drivers in your country yet. Zoom out to see cars in other countries.", "Aún no hay conductores en su país. Aleje para ver carros en otros países.") : tr(lang, "No drivers online in your country right now.", "No hay conductores en línea en su país ahora.") : tr(lang, "No drivers close by right now. Zoom out to look wider.", "No hay conductores cerca ahora. Aleje para buscar más lejos.") }),
        note && t.jsx("p", { role: "status", "data-ow": "pdm-note-msg", style: { fontWeight: 700 }, children: typeof note === "string" ? (note.match(/[^.!?\u2026]+[.!?\u2026]*/g) || [note]).map((x) => x.trim()).filter(Boolean).flatMap((x, i) => [i ? " " : "", t.jsx("span", { style: { display: "inline-block", maxWidth: "100%" }, children: x }, i)]) : note }),
      ] }),
      t.jsxs("div", { style: { position: "absolute", left: 10, right: 10, /* mx16: no note any more; on the open map the button sits where the note was */ bottom: view === "map" && !(meOn && me) ? "calc(56px + env(safe-area-inset-bottom))" : "calc(10px + env(safe-area-inset-bottom))", zIndex: 2 }, children: [
        t.jsx("button", { type: "button", className: "btn-primary w-full", "data-ow": "pdm-back-list", onClick: onClose, children: tr(lang, "Back to list", "Volver a la lista") }),
      ] }),
      view === "map" && meOn && me && t.jsx(MyCarPanel, { lang, me, gs, busy: me.reason === "no_location" && LP.P.hb !== "denied" && LP.P.hb !== "paused" && Date.now() - t0 < 25000, onAgain: () => { LP.again(); gs !== "ok" && locate(); }, onCity: () => { setPos(MDE); setVr(4000); setGs("city"); }, onClose: () => setMeOn(!1), onReport: () => setRep(!0) }),
      rep && t.jsx(MyCarReport, { lang, info: { phone: /iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "computer", gps: gs, app: window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? "app" : "browser", status: LP.P.hb }, onClose: () => setRep(!1) }),
      view === "card" && selRow && t.jsx(MiniCard, { lang, eta: owRowMin(gs === "city" ? null : pos, selRow), row: selRow, h: dim.h, idx: liveRows.findIndex((r) => r.ref === selRow.ref), count: liveRows.length, onStep: step, onPhoto: (u, n) => setLb({ url: u, name: n }), onClose: () => { selKey.current = null; setView("map"); }, onExpand: () => setView("passport"), onReserve: choose, onFav: favsOk ? async () => { const ref = selRow.ref, on = !selRow._fav, put = (v) => setRows((o) => o.map((r) => (r.ref === ref ? { ...r, _fav: v } : r))); put(on); try { const r = await sb.rpc("ride_driver_map_fav_set", { p_ref: ref, p_on: on }); if (!r || r.error) throw 1; owFavReload(); } catch { put(!on); setNote(tr(lang, "Not saved. Try again.", "No se guardó. Intente de nuevo.")); } } : null, onUntil: (ref, su, nm) => { setSelUntil({ ref, at: pdmUntil(Date.now(), su), name: nm || "" }); }, onGone: () => { selKey.current = null; setSel(null); setNote(tr(lang, "That driver is no longer available.", "Ese conductor ya no está disponible.")); load(); } }),
      view === "passport" && selRow && t.jsx(Passport, { lang, row: selRow, onBack: () => setView("card"), onPhoto: (u, n) => setLb({ url: u, name: n }) }),
      lb && t.jsx(Lightbox, { lang, url: lb.url, name: lb.name, onClose: () => setLb(null) }),
    ],
  });
}

export default function PickDriverMap() {
  const { lang } = useLang();
  const nav = useNav();
  if (!pdmUi()) return t.jsx("div", { className: "p-4", "data-ow": "pdm-off", children: t.jsx("p", { children: tr(lang, "The driver map is not available yet.", "El mapa de conductores aún no está disponible.") }) });
  return t.jsx(PdmMapOverlay, { lang, onClose: () => nav(lnk("oneride", "/drivers")) });
}

/* ---------- driver side: the switch. The sending itself is in OwLivePos, one for the whole app (bg1) ---------- */
export function PdmDriverConsent({ lang, userId, info: Info }) {
  const [, bump] = R.useState(0), [busy, setBusy] = R.useState(!1), [err, setErr] = R.useState(null), lock = R.useRef(!1);
  R.useEffect(() => { const f = () => bump((x) => x + 1); LP.P.subs.add(f); void LP.attach(userId); return () => { LP.P.subs.delete(f); }; }, [userId]);
  const { hb, lst, lv } = LP.P, mine = LP.P.uid === userId, on = mine && LP.P.on && lv !== !1, bg = LP.P.native || !!LP.bgPlugin(); /* said yes only to the area, long ago: the switch shows off until they turn it on */
  async function flip() {
    if (lock.current || !mine) return;
    lock.current = !0; setBusy(!0); setErr(null);
    try {
      const w = await LP.turn(!on);
      w && setErr(w === "disabled" ? tr(lang, "This is not available yet.", "Esto aún no está disponible.") : w === "not_a_driver" ? tr(lang, "Only drivers can turn this on.", "Solo los conductores pueden activarlo.") : tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    } catch { setErr(tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo.")); }
    lock.current = !1; setBusy(!1);
  }
  const hbTxt = {
    live: tr(lang, "Passengers can see where you are.", "Los pasajeros pueden ver dónde está."),
    start: tr(lang, "Starting…", "Iniciando…"),
    offline: tr(lang, "Turn Online on above to be shown.", "Active En línea arriba para aparecer."),
    gps: tr(lang, "Waiting for a good GPS signal.", "Esperando una buena señal de GPS."),
    denied: tr(lang, "Location was turned off, so passengers no longer see you. ", "La ubicación se desactivó, así que los pasajeros ya no lo ven. "),
    paused: tr(lang, "Your location stopped, so passengers no longer see you.", "Su ubicación se detuvo, así que los pasajeros ya no lo ven."),
    nogps: tr(lang, "This device cannot share a location.", "Este dispositivo no puede compartir la ubicación."),
    other: tr(lang, "You are shown from another device.", "Aparece desde otro dispositivo."),
    market: tr(lang, "We cannot place you on the map here.", "No podemos ubicarlo en el mapa aquí."),
    noveh: tr(lang, "Add your car first.", "Primero agregue su carro."),
    disabled: tr(lang, "Not available yet.", "Aún no está disponible."),
    error: tr(lang, "Could not reach the server. Trying again.", "No se pudo conectar. Reintentando."),
    idle: "",
  }[hb];

  const name = tr(lang, "Show me on the map", "Mostrarme en el mapa"),
    owAsk = hb === "denied" || (locMode() === "old" && ["gps", "paused", "nogps", "start", "error"].includes(hb)), /* an app version without location always says the same thing */
    stTxt = owAsk || hb === "live" || hb === "offline" || hb === "idle" || hb === "start" ? "" : hbTxt,
    lines = [
      tr(lang, "People looking for a ride see your car on the map while you are online.", "Quienes buscan un viaje ven su carro en el mapa mientras usted está en línea."),
      tr(lang, "Your car moves on the map 15 to 30 seconds behind you. It is a general location, not your exact spot.", "Su carro se mueve en el mapa entre 15 y 30 segundos después de usted. Es una ubicación general, no el punto exacto."),
      tr(lang, "They can tap your car to see your details and ask you for a ride.", "Pueden tocar su carro para ver sus datos y pedirle un viaje."),
      tr(lang, "We do not save your route.", "No guardamos su ruta."),
      bg ? tr(lang, "It keeps working with the screen off or in another app. If you turn off your phone, your GPS or this switch, you leave the map.", "Sigue funcionando con la pantalla apagada o en otra app. Si apaga el celular, el GPS o este interruptor, sale del mapa.")
        : tr(lang, "For now, keep One World open on your screen to stay on the map. Any screen of the app works.", "Por ahora, deje One World abierto en la pantalla para seguir en el mapa. Sirve cualquier pantalla de la app."),
    ];
  return t.jsxs("div", {
    "data-ow": "pdm-consent", "data-on": on ? "1" : "0", "data-live": lv === !0 ? "1" : "0", "data-hb": hb, "data-lst": lst,
    className: "mt-3 border-t border-ink/10 pt-3 dark:border-white/15",
    children: [
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, minHeight: 44 }, children: [
        t.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10, minWidth: 0 }, children: [t.jsx("span", { className: "text-[15px] font-bold", children: name }), Info ? t.jsx(Info, { e: lang, ow: "pdm-info", title: name, lines }) : null] }),
        t.jsx("button", { type: "button", role: "switch", "data-ow": "pdm-consent-switch", "aria-checked": on, "aria-label": name, "aria-describedby": "ow-pdm-line", disabled: busy, onClick: flip, style: { position: "relative", flex: "0 0 auto", width: 44, height: 44, padding: 0, border: 0, background: "transparent", opacity: busy ? 0.5 : 1 },
          children: t.jsx("span", { style: { position: "absolute", top: 10.5, right: 2, width: 36, height: 23, borderRadius: 999, background: on ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" }, children: t.jsx("span", { style: { position: "absolute", top: 2.5, left: on ? 15.5 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }) }) }),
      ] }),
      t.jsx("p", { id: "ow-pdm-line", "data-ow": "pdm-notice", className: "text-[13.5px] leading-snug opacity-75", style: { paddingRight: 58 }, children: tr(lang, "People looking for a ride can see your car on the map.", "Quienes buscan un viaje pueden ver su carro en el mapa.") }),
      on && stTxt && t.jsx("p", { role: "status", "data-ow": "pdm-status", "data-state": hb, className: "mt-2 text-[13.5px] font-bold leading-snug", children: stTxt }),
      on && owAsk && t.jsx(OwLocAsk, { lang, onOk: LP.again, style: { marginTop: 8 }, msg: tr(lang, "Turn on your location so passengers see your car.", "Active su ubicación para que los pasajeros vean su carro.") }),
      on && !owAsk && hb === "paused" && t.jsx("button", { type: "button", className: "btn-primary", style: { marginTop: 8 }, onClick: LP.again, "data-ow": "pdm-start", children: tr(lang, "Turn on location", "Activar ubicación") }),
      on && t.jsx("a", { href: "/rides/drivers?map=me", "data-ow": "pdm-see-me", className: "ow-tap text-[14px] font-bold underline underline-offset-4", style: { display: "flex", width: "fit-content", margin: "10px auto 0", alignItems: "center", justifyContent: "center", textAlign: "center", minHeight: 44 }, onClick: (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); history.pushState({}, "", "/rides/drivers?map=me"); dispatchEvent(new PopStateEvent("popstate")); }, children: tr(lang, "See my car on the map", "Ver mi carro en el mapa") }),
      err && t.jsx("p", { role: "alert", style: { marginTop: 8, fontSize: 13.5, fontWeight: 700, color: "#dc2626" }, children: err }),
    ],
  });
}


