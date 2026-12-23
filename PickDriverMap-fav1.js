import { a as R, j as t, b as useLang, u as useAuth, W as tr, s as sb, L as Link, y as lnk, X as useNav } from "./index-DpAwH6VP.js";
import { pdmUi } from "./pdmFlag-pdm4.js";
import { owColourName } from "./owColour-pick2.js";
import { owShort, owUseWaitPref, owRowMin, owWaitOk, owEtaTxt } from "./Rider3Kit-move2.js";
import { Heart as OwHeart, owFavReload } from "./OwFav-fav1.js";
import { pdmUntil, pdmSelWrite, pdmSelClear, pdmIntentWrite, pdmIntentClear } from "./pdmStore-pdm6.js";
export { pdmUi };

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
const rowKey = (r) => r._car ? "c:" + r._car : r.cell_lat + ":" + r.cell_lng + ":" + (r.vehicle_class || "");
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const mk = (n) => (n ? String(n).trim() : "");
const dist = (a, b) => {
  const m = Math.cos((a.lat * Math.PI) / 180);
  return { x: (b.lng - a.lng) * m * 111320, y: (b.lat - a.lat) * 111320 };
};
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
  const z = Math.max(3, Math.min(mb ? 20 : 19, Math.round(Math.log2(156543.03392 * Math.cos((pos.lat * Math.PI) / 180) * k)))) - (mb ? 1 : 0);
  const size = 256 * ((156543.03392 * Math.cos((pos.lat * Math.PI) / 180)) / 2 ** z) * k;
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
  const a = y ? (l === "es" ? y + (y === 1 ? " año" : " años") : y + (y === 1 ? " yr" : " yrs")) : "";
  const b = m ? (l === "es" ? m + (m === 1 ? " mes" : " meses") : m + " mo") : "";
  return [a, b].filter(Boolean).join(" ");
};
const fmtRate = (l, avg, n) => {
  n = Number(n) || 0;
  return n > 0
    ? "\u2605 " + Number(avg).toFixed(1) + " (" + n + (l === "es" ? (n === 1 ? " calificación)" : " calificaciones)") : n === 1 ? " rating)" : " ratings)")
    : tr(l, "No ratings yet", "Sin calificaciones");
};
const fmtMember = (l, y, m) => ((Number(y) || 0) + (Number(m) || 0) === 0 ? tr(l, "New member", "Miembro nuevo") : tr(l, "Member for ", "Miembro hace ") + fmtOnApp(l, y, m));
/*OWSEATS1*/
const seatTxt = (lang, n) => n + (n === 1 ? tr(lang, " seat", " puesto") : tr(lang, " seats", " puestos"));
function SeatIcon() {
  return t.jsx("svg", { width: 14, height: 14, viewBox: "0 0 24 24", "aria-hidden": !0, style: { flex: "none" }, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", children: t.jsx("path", { d: "M7 3h3a2 2 0 0 1 2 2v7h5a3 3 0 0 1 3 3v3H9a3 3 0 0 1-3-3V4a1 1 0 0 1 1-1zM6 21h14" }) });
}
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
    open && t.jsx("div", { role: "listbox", "aria-label": tr(lang, "How many seats do you need", "Cuántos puestos necesita"), "data-ow": "pdm-seat-list", style: { position: "absolute", top: "100%", left: 0, marginTop: 6, width: 190, overflow: "hidden", borderRadius: 20, background: "rgba(250,250,248,.94)", color: "#0B0F1A", border: "1px solid rgba(0,0,0,.12)", boxShadow: "0 8px 24px rgba(0,0,0,.28)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }, children: opts.map((n, i) => t.jsxs("button", { type: "button", role: "option", "aria-selected": need === n, "data-ow": "pdm-seat-opt", "data-n": n, onClick: () => { onNeed(n); setOpen(!1); }, style: { display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 44, padding: "0 16px", fontSize: 15, fontWeight: 600, textAlign: "left", whiteSpace: "nowrap", color: "inherit", background: "transparent", borderTop: i ? "1px solid rgba(0,0,0,.1)" : "none" }, children: [t.jsx("span", { children: lab(n) }), t.jsx("span", { "aria-hidden": "true", style: { width: 18, height: 18, borderRadius: 999, border: "2px solid " + (need === n ? "#14b8a6" : "rgba(0,0,0,.3)"), display: "inline-grid", placeItems: "center" }, children: need === n ? t.jsx("span", { style: { width: 8, height: 8, borderRadius: 999, background: "#14b8a6" } }) : null })] }, n)) }),
  ] });
}
const fmtCar = (c, l) => [c.year, c.make, c.model].filter(Boolean).join(" ") + (c.colour ? " \u00b7 " + owColourName(l, c.colour) : "");
const osc = (l, d) => { const v = d && (d.one_score != null ? d.one_score : d.onescore); return v == null || v === "" ? "" : "OneScore " + Math.round(Number(v)); };
const pubUrl = (p) => {
  if (!p) return "";
  // test-driver photos are hosted with the app itself (fixed folder, fixed name pattern); every other path is a storage path
  if (/^https:\/\/app\.oneworldlabs\.ai\/pdm-test\/[A-Za-z0-9._-]+$/.test(p)) return p;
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
    return g ? { ...g, tag: "l" + g.cut } : { la: Number(row.cell_lat), ln: Number(row.cell_lng), hd: row.heading, tag: "a" + row.cell_lat + ":" + row.cell_lng, run: !1 };
  };
  const stepTo = () => {
    const at = performance.now();
    const g = target();
    let s = S.current;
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
  }, [row._live, row.cell_lat, row.cell_lng, row.heading, old, ghost]);
  if (!S.current) stepTo();
  const s = S.current;
  const q = place(s.la, s.ln, s.tag[0] === "a" ? fx : 0, s.tag[0] === "a" ? fy : 0);
  return t.jsx(Car, { ...rest, ghost, live: s.tag[0] === "l", a: s.a, x: q.x, y: q.y, edge: q.edge, ang: q.ang, heading: s.hd, refId: row.ref, cls: row.vehicle_class, colour: row._colour, label: q.edge ? tr(lang, "Driver off screen. Show on map.", "Conductor fuera de pantalla. Mostrar en el mapa.") : tr(lang, "Driver nearby. Open card.", "Conductor cerca. Abrir tarjeta.") });
}
// keeps the driver's screen on while the car is being shown moving; let go when parked, off or in the background
let owWl = null, owWlWant = !1;
const owAwake = (y) => {
  owWlWant = !!y;
  try {
    if (!y) { const w = owWl; owWl = null; w && w.release && w.release().catch(() => {}); return; }
    if (owWl || !navigator.wakeLock) return;
    owWl = { release: null };
    navigator.wakeLock.request("screen").then((w) => { if (!owWlWant) { owWl = null; return void w.release().catch(() => {}); } owWl = w; w.addEventListener && w.addEventListener("release", () => { if (owWl === w) owWl = null; }); }, () => { owWl = null; });
  } catch { owWl = null; }
};

// One photo gallery for the card and the passport: the list comes from ride_driver_map_photos; with no list (older server, no rows,
// an error) it falls back to the single public photo; a photo that fails to load drops out and the rest stay.
function usePhotos(ref, fallback) {
  const [items, setItems] = R.useState(() => (fallback ? [{ path: fallback, kind: "exterior" }] : []));
  R.useEffect(() => {
    let live = !0;
    setItems(fallback ? [{ path: fallback, kind: "exterior" }] : []);
    try {
      Promise.resolve(sb.rpc("ride_driver_map_photos", { p_ref: ref })).then(
        (r) => {
          if (!live || !r || r.error || !Array.isArray(r.data) || !r.data.length) return;
          const l = r.data.filter((x) => x && typeof x.path === "string" && x.path).slice(0, 6).map((x) => ({ path: x.path, kind: x.kind === "interior" ? "interior" : "exterior" }));
          if (l.length) setItems(l);
        },
        () => {},
      );
    } catch {}
    return () => {
      live = !1;
    };
  }, [ref, fallback]);
  return items;
}
function Gallery({ lang, refId, fallback, h, tapNext }) {
  const items = usePhotos(refId, fallback);
  const [bad, setBad] = R.useState({});
  const [i, setI] = R.useState(0);
  const sw = R.useRef(null);
  R.useEffect(() => {
    setI(0);
  }, [refId]);
  const list = items.map((x) => ({ ...x, url: pubUrl(x.path) })).filter((x) => x.url && !bad[x.url]);
  const n = list.length;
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
          t.jsx("dt", { style: { opacity: 0.7 }, children: tr(lang, "Car checked", "Carro verificado") }),
          t.jsx("dd", { style: { fontWeight: 700 }, children: d.vehicle_verified ? tr(lang, "Yes", "Sí") : tr(lang, "Not yet", "Aún no") }),
        ] }),
        t.jsx(Gallery, { lang, refId: row.ref, fallback: d.public_photo_path, h: 210 }),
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
  const shownKey = R.useRef(null);
  const sw = R.useRef(null);
  // A new ref for the SAME driver (the 30 s refresh mints new refs) refreshes silently: no spinner, no jump.
  const dkey = row.cell_lat + ":" + row.cell_lng + ":" + (row.vehicle_class || "");
  R.useEffect(() => {
    let live = !0;
    if (shownKey.current !== dkey) setSt({ s: "load" });
    const ref = row.ref;
    Promise.resolve(sb.rpc("ride_driver_map_card", { p_ref: ref })).then(
      (r) => {
        if (!live) return;
        const d = first(r && r.data);
        if (r && r.error) setSt({ s: "err" });
        else if (!d || !d.full_name) setSt({ s: "gone" });
        else {
          shownKey.current = dkey;
          onUntil && onUntil(ref, d.shows_until, d.full_name);
          setSt({ s: "ok", d });
        }
      },
      () => live && setSt({ s: "err" }),
    );
    return () => {
      live = !1;
    };
  }, [row.ref]);
  const d = st.d;
  const tall = st.s === "ok" || st.s === "load";
  const arrow = (dir) => {
    const to = idx + dir;
    if (count < 2 || to < 0 || to >= count) return null;
    return t.jsx("button", { type: "button", "data-ow": dir > 0 ? "pdm-next" : "pdm-prev", "aria-label": dir > 0 ? tr(lang, "Next driver", "Siguiente conductor") : tr(lang, "Previous driver", "Conductor anterior"), onClick: () => onStep(dir), style: { position: "absolute", top: 4, [dir > 0 ? "right" : "left"]: 4, width: 44, height: 44, borderRadius: 22, background: "rgba(0,0,0,.45)", color: "#fff", fontSize: 24, lineHeight: 1, zIndex: 2 }, children: dir > 0 ? "\u203a" : "\u2039" });
  };
  return t.jsxs("div", {
    "data-ow": "pdm-card",
    className: "card",
    role: "dialog",
    "aria-label": tr(lang, "Driver", "Conductor"),
    style: { position: "fixed", left: 8, right: 8, bottom: "calc(" + CARD_BOTTOM + "px + env(safe-area-inset-bottom))", zIndex: 110, height: tall ? cardHeight(h) : "auto", overflow: "hidden", padding: "10px 14px 14px", borderRadius: 20, display: "flex", flexDirection: "column", touchAction: "none" },
    onPointerDown: (e) => {
      sw.current = e.target.closest && e.target.closest("button") ? null : { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e) => {
      const g = sw.current;
      sw.current = null;
      if (!g) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onStep(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      sw.current = null;
    },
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
              eta != null && t.jsx("span", { "data-ow": "pdm-eta", style: { fontWeight: 800, color: "#0f9488", whiteSpace: "nowrap" }, children: owEtaTxt(lang, eta) }),
              t.jsx("span", { "data-ow": "pdm-rating", style: { fontWeight: 700 }, children: fmtRate(lang, d.rating_avg, d.rating_count) }),
              osc(lang, d) && t.jsx("span", { "data-ow": "pdm-onescore", style: { fontWeight: 800, color: "#0d9488" }, children: osc(lang, d) }),
            ] }),
            t.jsx("div", { "data-ow": "pdm-member", style: { fontSize: 13, opacity: 0.75, marginTop: 2 }, children: fmtMember(lang, d.on_app_years, d.on_app_months) }),
          ] }),
        ] }),
        t.jsxs("p", { style: { marginTop: 8, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, flex: "none" }, children: [
          t.jsx("svg", { width: 24, height: 38, viewBox: "-14 -22 28 44", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx(CarSprite, { cls: row.vehicle_class, colour: row._colour, sc: 0.78 }) }),
          t.jsx("span", { style: { flex: "1 1 0", minWidth: 0, overflowX: "auto", whiteSpace: "nowrap" }, children: fmtCar(d, lang) }),
          t.jsx(SeatTag, { lang, n: row._seats }),
        ] }),
        t.jsxs("div", { style: { position: "relative", display: "flex", flexDirection: "column", flex: "1 1 0", minHeight: 0 }, children: [
          t.jsx(Gallery, { lang, refId: row.ref, fallback: d.public_photo_path, h: "fill", tapNext: !0 }),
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

export function PdmMapOverlay({ lang, onClose, favOnly }) {
  const nav = useNav();
  const { userId } = useAuth();
  const [gs, setGs] = R.useState("wait");
  const [pos, setPos] = R.useState(null);
  const [vr, setVr] = R.useState(2000);
  const [rows, setRows] = R.useState([]);
  const [fs, setFs] = R.useState("load");
  const [sel, setSel] = R.useState(null);
  const [selUntil, setSelUntil] = R.useState(null);
  const [view, setView] = R.useState("map");
  const [lb, setLb] = R.useState(null);
  const [need, setNeed] = R.useState(0);
  const [favOn, setFavOn] = R.useState(!!favOnly);
  const [favsOk, setFavsOk] = R.useState(!1);
  const [seatsOk, setSeatsOk] = R.useState(!1);
  const ptsRef = R.useRef([]);
  const selKey = R.useRef(null);
  const chBusy = R.useRef(!1);
  const [note, setNote] = R.useState(null);
  const [dim, setDim] = R.useState({ w: 360, h: 640 });
  const [now, setNow] = R.useState(() => Date.now());
  const trk = R.useRef(new Map());
  const [ghosts, setGhosts] = R.useState([]);
  const rowsRef = R.useRef(rows);
  rowsRef.current = rows;
  const seq = R.useRef(0);
  const root = R.useRef(null);
  const box = R.useRef(null);
  const ptr = R.useRef(new Map());
  const pin = R.useRef(null);
  const pend = R.useRef({});
  const rafId = R.useRef(0);
  R.useEffect(() => () => { rafId.current && cancelAnimationFrame(rafId.current); }, []);
  const drag = R.useRef({ moved: !1, sx: 0, sy: 0, ox: 0, oy: 0 });
  const [off, setOff] = R.useState({ x: 0, y: 0 });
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
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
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
      const r = await sb.rpc("ride_driver_map_nearby", { p_lat: pos.lat, p_lng: pos.lng, p_radius_m: lv === "country" ? 8000 : lv, p_scope: lv === "country" ? "country" : "local" });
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
      const at = Date.now();
      const list = Array.isArray(r && r.data) ? r.data : [];
      // seats are optional: if the seats call is missing or fails, no label and no filter
      let sm = null;
      try {
        if (list.length) {
          const sr = await sb.rpc("ride_driver_map_seats", { p_refs: list.map((x) => x.ref) });
          if (sr && !sr.error && Array.isArray(sr.data)) sm = new Map(sr.data.map((s) => [s.ref, s.passenger_seats]));
        } else sm = new Map();
      } catch { sm = null; }
      let lk = null;
      try {
        if (list.length) {
          const kr = await sb.rpc("ride_driver_map_looks", { p_refs: list.map((x) => x.ref) });
          if (kr && !kr.error && Array.isArray(kr.data)) lk = new Map(kr.data.map((s) => [s.ref, s]));
        }
      } catch { lk = null; }
      let fv = null;
      try {
        if (list.length) {
          const fr = await sb.rpc("ride_driver_map_favs", { p_refs: list.map((x) => x.ref) });
          if (fr && !fr.error && Array.isArray(fr.data)) fv = new Set(fr.data.map((s) => (s && s.ref) || s));
        } else fv = new Set();
      } catch { fv = null; }
      const mv = lv === "country" ? null : await owMovesAsk(list.map((x) => x.ref));
      if (my !== seq.current) return;
      const nrows = list.map((x) => { const k = lk && lk.get(x.ref); const m = mv && mv.get(x.ref); m && m.exact && owTrackAdd(trk.current, m.car, m.trail, mv.at); return { ...x, _car: m ? m.car : null, _live: !!(m && m.exact), _until: pdmUntil(at, x.shows_until), _seats: sm && sm.get(x.ref) != null ? Number(sm.get(x.ref)) : null, _colour: k ? k.colour : null, _fav: !!(fv && fv.has(x.ref)), heading: k && k.heading_deg != null ? Number(k.heading_deg) : x.heading }; });
      setFavsOk(!!fv);
      if (sm) setSeatsOk(!0);
      else setSeatsOk(!1);
      if (mv) { const keep = new Set(nrows.map((x) => x._car)); owGone(setGhosts, rowsRef.current.filter((x) => x._car && x._until > at && !keep.has(x._car))); [...trk.current.keys()].forEach((c) => keep.has(c) || setTimeout(() => trk.current.delete(c), 900)); }
      setRows(nrows);
      // every poll mints new refs: keep the open card on the same driver (same cell + class) instead of closing it
      if (selKey.current) {
        const m = nrows.find((x) => rowKey(x) === selKey.current);
        if (m) setSel(m.ref);
      }
      setNow(at);
      setFs("ok");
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
    const first = setTimeout(load, 350);
    const id = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [pos, lv, load]);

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

  const clsMin = (c) => (c === "van" || c === "bus" ? 8 : c === "large_suv" ? 6 : 4);
  const owW = owUseWaitPref();
  const favF = favOn && favsOk;
  const owWOut = !favF && owW && owW.max != null && !owW.all && rows.some((r) => r._until > now && (!seatsOk || need === 0 || (r._seats != null ? r._seats : clsMin(r.vehicle_class)) >= need) && !owWaitOk(owRowMin(pos, r), owW));
  const liveRows = rows.filter((r) => r._until > now && (!favF || r._fav || (r.ref === sel && view !== "map")) && (!seatsOk || need === 0 || (r._seats != null ? r._seats : clsMin(r.vehicle_class)) >= need) && (favF || r.ref === sel || owWaitOk(owRowMin(pos, r), owW)));
  const pickNeed = (n) => { selKey.current = null; setSel(null); setSelUntil(null); setView("map"); setNote(null); setNeed(n); };
  const selRow = sel ? liveRows.find((r) => r.ref === sel) || null : null;
  const cardUntil = selRow ? Math.min(selRow._until, selUntil && selUntil.ref === selRow.ref ? selUntil.at : Infinity) : 0;
  // the picked driver ran out of time: close every layer, keep the map, say so once
  R.useEffect(() => {
    if (sel && (!selRow || cardUntil <= now)) {
      selKey.current = null;
      setSel(null);
      setSelUntil(null);
      setView((v) => (v === "map" ? v : "map"));
      setNote(tr(lang, "That driver is no longer shown. Pick again.", "Ese conductor ya no se muestra. Elija de nuevo."));
    }
  }, [sel, selRow, cardUntil, now, lang]);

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
      if (view !== "map") setView(view === "passport" ? "card" : "map");
      else onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const el = root.current;
    if (!el) return;
    const layer = lb ? el.querySelector('[data-ow="pdm-lightbox"]') || el : view === "map" ? el : el.querySelector('[data-ow="pdm-card"],[data-ow="pdm-passport"]') || el;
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
    setOff({ x: clampO(p.x), y: clampO(p.y - (h / 2 - visCy) / kk) });
  };
  const pick = (r) => {
    setSel(r.ref);
    setSelUntil(null);
    selKey.current = rowKey(r);
    setView("card");
    setNote(null);
    centreOn(r);
  };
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
      setSel(null);
      setView("map");
      return setNote(tr(lang, "That driver is no longer shown. Pick again.", "Ese conductor ya no se muestra. Elija de nuevo."));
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

  const clampV = (v) => Math.min(250000, Math.max(25, v));
  const clampO = (o) => Math.max(-90000, Math.min(90000, o));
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
      const no = { x: clampO(p.ox - ((a.x + b.x) / 2 - p.mx) / p.k), y: clampO(p.oy + ((a.y + b.y) / 2 - p.my) / p.k) };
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
        const no = { x: clampO(g.ox - dx / kRef.current), y: clampO(g.oy + dy / kRef.current) };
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

  const cx = dim.w / 2;
  const cy = dim.h / 2;
  const RP = Math.max(60, Math.min(dim.w, dim.h) / 2 - 18);
  const k = RP / vr;
  kRef.current = k;
  dimRef.current = dim;
  const mlat = pos ? pos.lat + off.y / 111320 : 0;
  const vpos = pos ? { lat: mlat, lng: pos.lng + off.x / (111320 * Math.cos((pos.lat * Math.PI) / 180)) } : null;
  const ux = cx - off.x * k;
  const uy = cy + off.y * k;
  const moved = Math.abs(off.x) > 1 || Math.abs(off.y) > 1;
  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const pts = pos ? liveRows.map((r) => { const g = r._live && owTrackAt(trk.current.get(r._car), Date.now() - OWL_LAG); return { r, ...dist(pos, g ? { lat: g.la, lng: g.ln } : { lat: Number(r.cell_lat), lng: Number(r.cell_lng) }) }; }) : [];
  const cnt = {};
  ptsRef.current = pts;
  // A driver is never hidden because of the zoom: out of view, it becomes an arrow pin on the edge of the map that points at it.
  const yMax = view === "card" ? dim.h - CARD_BOTTOM - cardHeight(dim.h) - 16 : dim.h - 100;
  const xMax = dim.w - 70;
  // live1: a place on the ground to a place on the screen, with the slide and zoom of THIS drawing, so a moving car stays locked to the streets
  const place = (la, ln, fx, fy) => {
    const p = dist(pos, { lat: la, lng: ln });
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
            [1, 2 / 3, 1 / 3].map((f, i) => t.jsxs("g", { children: [
              t.jsx("circle", { cx: ux, cy: uy, r: RP * f, fill: "none", stroke: "rgba(128,128,128,.4)", strokeDasharray: "3 4" }),
              t.jsx("text", { x: ux + 4, y: uy - RP * f + 12, fontSize: 10, fill: "currentColor", opacity: 0.6, children: ringLabel(vr * f) }),
            ] }, i)),
            t.jsx("circle", { cx: ux, cy: uy, r: 7, fill: "#2563eb", stroke: "#fff", strokeWidth: 2 }),
            t.jsx("text", { x: ux, y: uy + 22, fontSize: 10, textAnchor: "middle", fill: "currentColor", children: tr(lang, "You", "Usted") }),
            pos && ghosts.map((g) => t.jsx(LiveCar, { ghost: !0, place, trk, row: g.row, fx: 0, fy: 0, sc: carScale(vr), lang, onPick: () => {} }, "g" + g.row._car)),
            shown.map((p) => t.jsx(LiveCar, { place, trk, row: p.r, fx: p.fx, fy: p.fy, old: p.r._until - now < 25000, sc: carScale(vr), lang, isDrag: () => drag.current.moved, sel: !!(selRow && selRow.ref === p.r.ref), onPick: () => pick(p.r) }, p.r._car || p.r.ref)),
          ],
        }),
      ] }),
      liveRows.length > 0 && t.jsx("ul", { "data-ow": "pdm-list", "aria-label": tr(lang, "Drivers near you", "Conductores cerca de usted"), style: { ...SR, listStyle: "none" }, children: liveRows.map((r, i) => t.jsx("li", { children: t.jsx("button", { type: "button", "data-ow": "pdm-list-item", "data-ref": r.ref, onClick: () => pick(r), children: tr(lang, "Driver " + (i + 1) + ", " + (r.vehicle_class || "regular") + ". Open card.", "Conductor " + (i + 1) + ", " + (r.vehicle_class || "regular") + ". Abrir tarjeta.") }) }, r.ref)) }),
      t.jsxs("div", { "data-ow": "pdm-top", style: { ...bar, zIndex: 4, flexWrap: "wrap", top: "calc(10px + env(safe-area-inset-top))", pointerEvents: "none" }, children: [
        t.jsx("span", { role: "status", "data-ow": "pdm-count", style: { display: "inline-flex", alignItems: "center", minHeight: 44, whiteSpace: "nowrap", padding: "0 clamp(7px,calc(9.7vw - 24px),14px)", fontSize: 13, fontWeight: 700, pointerEvents: "auto", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: fs === "load" ? tr(lang, "Looking…", "Buscando…") : liveRows.length + (liveRows.length === 1 ? tr(lang, " driver", " conductor") : tr(lang, " drivers", " conductores")) + (lv === "country" ? tr(lang, " in your country", " en su país") : "") }),
        view === "map" && seatsOk && t.jsx(SeatFilter, { lang, need, onNeed: pickNeed }),
        view === "map" && favsOk && t.jsx("button", { type: "button", role: "checkbox", "data-ow": "pdm-fav", "aria-checked": favOn, "aria-label": tr(lang, "Only my favorites", "Solo mis favoritos"), onClick: () => { selKey.current = null; setSel(null); setSelUntil(null); setNote(null); setFavOn(!favOn); }, style: { pointerEvents: "auto", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, background: favOn ? "#fff" : "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", borderRadius: 999, boxShadow: "0 1px 4px rgba(0,0,0,.35)" }, children: t.jsx(OwHeart, { on: favOn }) }),
      ] }),
      pos && mb && t.jsx(OwMbCredit, { lang, top: ("calc(60px + env(safe-area-inset-top))") }),
      pos && !mb && t.jsx("a", { href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener noreferrer", "data-ow": "pdm-attrib", "aria-label": "\u00a9 OpenStreetMap contributors", style: { position: "absolute", left: 4, top: "calc(60px + env(safe-area-inset-top))", zIndex: 2, minHeight: 44, display: "flex", alignItems: "center", padding: "0 6px", background: "transparent", color: "#333", textDecoration: "none" }, children: t.jsx("span", { style: { fontSize: 9, lineHeight: 1.2, padding: "1px 5px", borderRadius: 6, background: "rgba(255,255,255,.7)", color: "#333", opacity: 0.85 }, children: "\u00a9 OpenStreetMap contributors" }) }),
      view === "map" && t.jsxs("div", { "data-ow": "pdm-controls", style: { position: "absolute", right: 10, top: "calc(64px + env(safe-area-inset-top))", display: "flex", flexDirection: "column", gap: 8, zIndex: 2 }, children: [
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600, opacity: vr <= 25 ? 0.4 : 1 }, "aria-label": tr(lang, "Zoom in", "Acercar"), disabled: vr <= 25, onClick: () => setVr((v) => clampV(v / 1.7)), "data-ow": "pdm-zin", children: "+" }),
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600, opacity: vr >= 250000 ? 0.4 : 1 }, "aria-label": tr(lang, "Zoom out", "Alejar"), disabled: vr >= 250000, onClick: () => setVr((v) => clampV(v * 1.7)), "data-ow": "pdm-zout", children: "\u2212" }),
        t.jsx("button", { type: "button", className: "ow-tap", style: { width: 48, height: 48, minWidth: 48, padding: 0, borderRadius: "50%", background: "#000", color: "#fff", border: "1px solid rgba(255,255,255,.28)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, lineHeight: 1, fontWeight: 600 }, "aria-label": tr(lang, "Center on my location", "Centrar en mi ubicación"), title: tr(lang, "Center on my location", "Centrar en mi ubicación"), onClick: () => setOff({ x: 0, y: 0 }), "data-ow": "pdm-center", children: t.jsxs("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": !0, children: [t.jsx("circle", { cx: 12, cy: 12, r: 7 }), t.jsx("circle", { cx: 12, cy: 12, r: 2.2, fill: "#fff" }), t.jsx("path", { d: "M12 2v3M12 19v3M2 12h3M19 12h3" })] }) }),
      ] }),
      (gs === "wait" || gs === "denied" || gs === "none" || msg || note || (fs === "ok" && liveRows.length === 0)) && t.jsxs("div", { className: "card", style: { position: "absolute", left: 10, right: 70, top: seatsOk ? "calc(158px + env(safe-area-inset-top))" : "calc(112px + env(safe-area-inset-top))", padding: 10, fontSize: 13.5, zIndex: 2 }, children: [
        gs === "wait" && t.jsx("p", { role: "status", children: tr(lang, "Finding where you are…", "Buscando dónde está…") }),
        (gs === "denied" || gs === "none") && t.jsxs("div", { role: "alert", "data-ow": "pdm-noloc", children: [
          t.jsx("p", { style: { fontWeight: 700 }, children: gs === "none" ? tr(lang, "This device cannot share a location.", "Este dispositivo no puede compartir la ubicación.") : tr(lang, "Allow your location so we can show drivers near you.", "Permita su ubicación para mostrar conductores cerca de usted.") }),
          t.jsx("button", { type: "button", className: "btn-primary", style: { marginTop: 8 }, onClick: locate, children: tr(lang, "Try again", "Intentar de nuevo") }),
        ] }),
        msg && t.jsx("p", { role: "alert", "data-ow": "pdm-msg", style: { fontWeight: 700 }, children: msg }),
        fs === "ok" && liveRows.length === 0 && favF && t.jsxs("p", { "data-ow": "pdm-fav-empty", children: [tr(lang, "None of your favorites are online here. ", "Ninguno de sus favoritos está en línea aquí. "), t.jsx("button", { type: "button", "data-ow": "pdm-fav-all", onClick: () => setFavOn(!1), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 3 }, children: tr(lang, "Show all", "Ver todos") }, "b")] }),
        fs === "ok" && liveRows.length === 0 && !favF && !owWOut && need > 0 && seatsOk && t.jsx("p", { "data-ow": "pdm-empty", children: tr(lang, "No cars with " + (need === 8 ? "8 or more" : need) + " seats nearby. Try fewer seats or zoom out.", "No hay carros con " + (need === 8 ? "8 o más" : need) + " puestos cerca. Pruebe con menos puestos o aleje el mapa.") }),
        fs === "ok" && liveRows.length === 0 && owWOut && t.jsx("p", { "data-ow": "pdm-empty", children: [tr(lang, "No drivers within " + owW.max + " min right now. ", "No hay conductores a " + owW.max + " min o menos ahora. "), t.jsx("button", { type: "button", "data-ow": "pdm-wait-all", onClick: () => owW.setAll(!0), style: { pointerEvents: "auto", minHeight: 44, padding: "0 6px", fontWeight: 800, color: "inherit", background: "none", border: 0, textDecoration: "underline", textUnderlineOffset: 3 }, children: tr(lang, "Show all", "Ver todos") }, "b")] }),
        fs === "ok" && liveRows.length === 0 && !favF && !owWOut && !(need > 0 && seatsOk) && t.jsx("p", { "data-ow": "pdm-empty", children: lv === "country" ? tr(lang, "No drivers online in your country right now.", "No hay conductores en línea en su país ahora.") : tr(lang, "No drivers close by right now. Zoom out to look wider.", "No hay conductores cerca ahora. Aleje para buscar más lejos.") }),
        note && t.jsx("p", { role: "status", "data-ow": "pdm-note-msg", style: { fontWeight: 700 }, children: note }),
      ] }),
      t.jsxs("div", { style: { position: "absolute", left: 10, right: 10, bottom: "calc(10px + env(safe-area-inset-bottom))", zIndex: 2 }, children: [
        t.jsx("p", { "data-ow": "pdm-area-note", style: { textAlign: "center", marginBottom: 6 }, children: t.jsx("span", { style: { display: "inline-block", maxWidth: "100%", textWrap: "balance", fontSize: 12, lineHeight: 1.3, fontWeight: 600, padding: "4px 10px", borderRadius: 12, background: isDark ? "rgba(11,15,26,.88)" : "rgba(255,255,255,.94)", color: isDark ? "#f4f4f5" : "#1f2937", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }, children: liveRows.some((r) => r._live) ? tr(lang, "Moving cars are shown about 15 seconds late. The others show only the area.", "Los carros en movimiento se ven con unos 15 segundos de retraso. Los demás muestran solo la zona.") : tr(lang, "Cars show the area a driver is in, not the exact spot.", "Los carros muestran la zona, no el lugar exacto.") }) }),
        t.jsx("button", { type: "button", className: "btn-primary w-full", "data-ow": "pdm-back-list", onClick: onClose, children: tr(lang, "Back to list", "Volver a la lista") }),
      ] }),
      view === "card" && selRow && t.jsx(MiniCard, { lang, eta: owRowMin(pos, selRow), row: selRow, h: dim.h, idx: liveRows.findIndex((r) => r.ref === selRow.ref), count: liveRows.length, onStep: step, onPhoto: (u, n) => setLb({ url: u, name: n }), onClose: () => { selKey.current = null; setView("map"); }, onExpand: () => setView("passport"), onReserve: choose, onFav: favsOk ? async () => { const ref = selRow.ref, on = !selRow._fav, put = (v) => setRows((o) => o.map((r) => (r.ref === ref ? { ...r, _fav: v } : r))); put(on); try { const r = await sb.rpc("ride_driver_map_fav_set", { p_ref: ref, p_on: on }); if (!r || r.error) throw 1; owFavReload(); } catch { put(!on); setNote(tr(lang, "Not saved. Try again.", "No se guardó. Intente de nuevo.")); } } : null, onUntil: (ref, su, nm) => setSelUntil({ ref, at: pdmUntil(Date.now(), su), name: nm || "" }), onGone: () => { selKey.current = null; setSel(null); setNote(tr(lang, "That driver is no longer available.", "Ese conductor ya no está disponible.")); load(); } }),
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

/* ---------- driver side: consent + foreground heartbeat ---------- */
const devId = () => {
  try {
    let d = localStorage.getItem("ow-pdm-dev");
    if (!d || d.length < 8) {
      d = "w" + Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem("ow-pdm-dev", d);
    }
    return d;
  } catch {
    return "w" + Math.random().toString(16).slice(2).padEnd(16, "0");
  }
};
const SKEW = 2500;
const LIVE_NOTICE = 1;

export function PdmDriverConsent({ lang, userId }) {
  const ck = "ow-pdm-c:" + userId;
  const rd = () => {
    try {
      return localStorage.getItem(ck) === String(NOTICE);
    } catch {
      return !1;
    }
  };
  const [on, setOn] = R.useState(rd);
  const [busy, setBusy] = R.useState(!1);
  const [err, setErr] = R.useState(null);
  const [hb, setHb] = R.useState("idle");
  const lock = R.useRef(!1);
  const [lv, setLv] = R.useState(null); // live1: null = not offered (server not ready), false = off, true = on
  const [lst, setLst] = R.useState("");
  const lvRef = R.useRef(!1);
  lvRef.current = lv === !0;
  // gen: publisher generation. blocked: permission was lost; nothing publishes until the driver taps Start again.
  const S = R.useRef({ lease: null, seq: 0, fix: null, watch: null, timer: null, retry: null, gen: 0, blocked: !1, stops: new Map(), stopTimer: null });

  const flush = R.useCallback(() => {
    const s = S.current;
    clearTimeout(s.stopTimer);
    s.stopTimer = null;
    if (!s.stops.size) return;
    [...s.stops.keys()].forEach((l) => {
      const n = (s.stops.get(l) || 0) + 1;
      s.stops.set(l, n);
      const bad = () => n >= 5 && s.stops.delete(l);
      Promise.resolve(sb.rpc("ride_driver_map_stop", { p_lease: l })).then((r) => (r && r.error ? bad() : s.stops.delete(l)), bad);
    });
    s.stopTimer = setTimeout(flush, 20000);
  }, []);
  const stopLease = R.useCallback(
    (l) => {
      if (!l) return;
      const s = S.current;
      s.stops.set(l, 0);
      Promise.resolve(sb.rpc("ride_driver_map_stop", { p_lease: l })).then(
        (r) => {
          if (r && r.error) {
            clearTimeout(s.stopTimer);
            s.stopTimer = setTimeout(flush, 5000);
          } else s.stops.delete(l);
        },
        () => {
          clearTimeout(s.stopTimer);
          s.stopTimer = setTimeout(flush, 5000);
        },
      );
    },
    [flush],
  );

  // retire the publisher: new generation, no timer, no watch, no retained sample, lease stopped (or queued for stop)
  const stop = R.useCallback(
    (quiet) => {
      const s = S.current;
      s.gen++;
      clearInterval(s.timer);
      clearTimeout(s.retry);
      s.timer = s.retry = null;
      if (s.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(s.watch);
      s.watch = null;
      s.fix = null;
      s.sent = null;
      owAwake(!1);
      setLst("");
      const l = s.lease;
      s.lease = null;
      stopLease(l);
      quiet || setHb("idle");
    },
    [stopLease],
  );

  // permission loss is a state transition, not a status change
  const loss = R.useCallback(
    (why) => {
      const s = S.current;
      s.blocked = !0;
      stop(!0);
      setHb(why === "server" ? "paused" : "denied");
    },
    [stop],
  );

  const start = R.useCallback(
    async (seed) => {
      const s = S.current;
      if (s.blocked && !seed) return;
      stop(!0);
      const my = s.gen;
      flush();
      if (!navigator.geolocation) return setHb("nogps");
      setHb("start");
      s.fix = seed || null;
      try {
        const r = await sb.rpc("ride_driver_map_lease_start", { p_device: devId(), p_mode: "foreground", p_permission: "while_in_use", p_notice_version: NOTICE });
        const o = first(r && r.data);
        if (my !== s.gen) {
          // late reply from a retired publisher: if it opened a lease, close it now
          if (o && o.ok && o.lease_id) stopLease(o.lease_id);
          return;
        }
        if (r && r.error) {
          setHb(kind(r.error) === "disabled" ? "disabled" : "error");
          s.retry = setTimeout(() => my === s.gen && start(), 60000);
          return;
        }
        if (!o || !o.ok) {
          const w = o && o.reason;
          if (w === "no_consent" || w === "no_background_consent") {
            try {
              localStorage.removeItem(ck);
            } catch {}
            setOn(!1);
            return setHb("idle");
          }
          if (w === "disabled") return setHb("disabled");
          if (w === "not_online") {
            setHb("offline");
            s.retry = setTimeout(() => my === s.gen && start(), 45000);
            return;
          }
          if (w === "no_vehicle" || w === "not_eligible") return setHb("noveh");
          setHb("error");
          s.retry = setTimeout(() => my === s.gen && start(), 60000);
          return;
        }
        s.lease = o.lease_id;
        s.seq = Number(o.seq) || 0;
        s.watch = navigator.geolocation.watchPosition(
          (p) => {
            if (my !== s.gen) return;
            const ts = Number(p.timestamp);
            if (lvRef.current && s.fix && Number.isFinite(ts) && ts > 0 && ts <= s.fix.at) return; // an older reading never replaces a newer one
            s.fix = { sp: Number.isFinite(p.coords.speed) && p.coords.speed >= 0 ? p.coords.speed : null, hd: (Number.isFinite(p.coords.heading) && Number(p.coords.speed) > 0.5 ? p.coords.heading : (OWCMP.at && Date.now() - OWCMP.at < 5000 ? OWCMP.h : null)), lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Number.isFinite(ts) && ts > 0 ? Math.min(ts, Date.now() + SKEW) : Date.now() };
          },
          (e) => {
            if (my !== s.gen) return;
            if (e && e.code === 1) loss("os");
            else if (!lvRef.current || !s.fix || Date.now() - s.fix.at > 15000) setHb("gps"); // one missed reading is not a lost signal
          },
          { enableHighAccuracy: !0, maximumAge: lvRef.current ? 2000 : 10000, timeout: 20000 },
        );
        const beat = async () => {
          const f = s.fix;
          if (my !== s.gen || !s.lease || s.blocked) return;
          const live = lvRef.current;
          if (live) {
            // a car standing still: some phones stop reporting, so ask once for a fresh position
            if (f && Date.now() - f.at > 12000 && !s.asking) {
              s.asking = !0;
              navigator.geolocation.getCurrentPosition((p) => { s.asking = !1; if (my === s.gen) s.fix = { hd: null, sp: 0, lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at: Date.now() }; }, () => { s.asking = !1; }, { enableHighAccuracy: !0, maximumAge: 0, timeout: 10000 });
            }
            if (f && s.sent && f.at <= s.sent.at) return Date.now() - f.at > 45000 ? setHb("gps") : void 0;
            // moving: every 4 s. Standing still: every 20 s.
            if (f && s.sent && Date.now() - s.sent.ms < 19500) { const g = dist(s.sent, f); if (Math.hypot(g.x, g.y) < 8) return; }
          }
          if (!f || Date.now() - f.at > 30000) return setHb("gps");
          if (f.acc > 500) return setHb("gps");
          s.seq += 1;
          const lease = s.lease;
          try {
            const args = { p_lease: lease, p_seq: s.seq, p_lat: f.lat, p_lng: f.lng, p_acc_m: Math.max(0, Math.round(f.acc)), p_client_ts: new Date(f.at).toISOString(), p_permission: "while_in_use" };
            let b = null;
            if (live) {
              s.sent = { lat: f.lat, lng: f.lng, at: f.at, ms: Date.now() };
              b = await sb.rpc("ride_driver_map_beat3", { ...args, p_heading_deg: f.hd != null && f.hd >= 0 && f.hd < 360.5 ? f.hd : null, p_speed_mps: f.sp });
              if (my !== s.gen) return;
              if (b && b.error && (b.error.code === "PGRST202" || b.status === 404)) { setLv(null); return; }
              const v = first(b && b.data);
              if (v && !v.ok && (v.reason === "too_fast" || v.reason === "stale_fix" || v.reason === "stale_seq")) return;
              if (v && v.ok) { if (v.live === "off") setLv(!1); setLst(v.live || ""); owAwake(v.live !== "parked" && v.live !== "off"); }
            }
            if (!b && !OWCMP.no && f.hd != null && f.hd >= 0 && f.hd < 360.5) {
              b = await sb.rpc("ride_driver_map_beat2", { ...args, p_heading_deg: f.hd });
              if (b && b.error && (b.error.code === "PGRST202" || b.status === 404)) { OWCMP.no = !0; b = null; }
            }
            if (!b) b = await sb.rpc("ride_driver_map_beat", args);
            if (my !== s.gen) return;
            const q = first(b && b.data);
            if (b && b.error) return setHb("error");
            if (q && q.ok) return setHb("live");
            const w = q && q.reason;
            if (w === "lease_superseded") {
              stop(!0);
              return setHb("other");
            }
            if (w === "permission_changed") return loss("server");
            if (w === "lease_expired" || w === "not_eligible") return void start();
            if (w === "outside_market") return setHb("market");
            setHb("gps");
          } catch {
            my === s.gen && setHb("error");
          }
        };
        s.timer = setInterval(beat, lvRef.current ? 4000 : 20000);
        setTimeout(beat, 2500);
      } catch {
        if (my === s.gen) {
          setHb("error");
          s.retry = setTimeout(() => my === s.gen && start(), 60000);
        }
      }
    },
    [ck, stop, loss, flush, stopLease],
  );

  // explicit Start after a loss: needs consent now, permission now, and a position taken now
  const again = R.useCallback(() => {
    const s = S.current;
    if (!rd() || !navigator.geolocation) return;
    setHb("start");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (!rd()) return setHb("idle");
        const ts = Number(p.timestamp);
        const at = Number.isFinite(ts) && ts > 0 ? Math.min(ts, Date.now() + SKEW) : Date.now();
        s.blocked = !1;
        start({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, at });
      },
      (e) => setHb(e && e.code === 1 ? "denied" : "gps"),
      { enableHighAccuracy: !0, maximumAge: 0, timeout: 20000 },
    );
  }, [ck, start]);

  // live1: did this driver already say yes to being shown moving? The answer lives on the server. An older server has no such column: nothing is offered.
  R.useEffect(() => {
    let live = !0;
    setLv(null);
    if (!on || !userId) return;
    Promise.resolve(sb.from("ride_driver_map_consent").select("accepted_at,live_notice_version,live_accepted_at,live_withdrawn_at").eq("driver_id", userId).maybeSingle()).then((r) => {
      if (!live || !r || r.error) return;
      const c = r.data;
      setLv(!!(c && c.live_notice_version === LIVE_NOTICE && c.live_accepted_at && !c.live_withdrawn_at && Date.parse(c.live_accepted_at) >= Date.parse(c.accepted_at)));
    }, () => {});
    return () => { live = !1; };
  }, [on, userId]);
  const lvWas = R.useRef(!1);
  R.useEffect(() => {
    const y = lv === !0;
    if (y === lvWas.current) return;
    lvWas.current = y;
    if (on && document.visibilityState === "visible" && !S.current.blocked) start();
  }, [lv, on, start]);
  async function flipLive() {
    if (lock.current || lv == null) return;
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    try {
      const want = !lv;
      const r = await sb.rpc("ride_driver_map_live_set", { p_accept: want, p_version: LIVE_NOTICE });
      const o = first(r && r.data);
      if (!r || r.error || !o || !o.ok) throw 0;
      setLv(want);
    } catch {
      setErr(tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    } finally {
      lock.current = !1;
      setBusy(!1);
    }
  }

  // account change: re-read consent for the new account and retire the old publisher
  R.useEffect(() => {
    S.current.blocked = !1;
    setOn(rd());
    setHb("idle");
  }, [ck]);

  R.useEffect(() => {
    if (!on) {
      S.current.blocked = !1;
      return void stop();
    }
    const vis = () => (document.visibilityState === "visible" ? start() : stop());
    const pres = () => document.visibilityState === "visible" && start();
    const net = () => flush();
    let ps = null;
    try {
      navigator.permissions &&
        navigator.permissions.query({ name: "geolocation" }).then((p) => {
          ps = p;
          p.onchange = () => p.state === "denied" && loss("os");
        }, () => {});
    } catch {}
    vis();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("ow-presence-saved", pres);
    window.addEventListener("online", net);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("ow-presence-saved", pres);
      window.removeEventListener("online", net);
      try {
        ps && (ps.onchange = null);
      } catch {}
      stop(!0);
    };
  }, [on, ck, start, stop, loss, flush]);

  async function flip() {
    if (lock.current) return;
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    const want = !on;
    try {
      const r = await sb.rpc("ride_driver_map_consent_set", { p_accept: want, p_notice_version: NOTICE, p_background: !1 });
      const o = first(r && r.data);
      if (r && r.error) throw r.error;
      if (!o || !o.ok) {
        const w = o && o.reason;
        setErr(
          w === "disabled" ? tr(lang, "This is not available yet.", "Esto aún no está disponible.")
          : w === "not_a_driver" ? tr(lang, "Only drivers can turn this on.", "Solo los conductores pueden activarlo.")
          : tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."),
        );
        return;
      }
      try {
        want ? localStorage.setItem(ck, String(NOTICE)) : localStorage.removeItem(ck);
      } catch {}
      if (!want) stop();
      S.current.blocked = !1;
      setOn(want);
    } catch {
      setErr(tr(lang, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    } finally {
      lock.current = !1;
      setBusy(!1);
    }
  }

  const hbTxt = {
    live: tr(lang, "Passengers can see where you are.", "Los pasajeros pueden ver dónde está."),
    start: tr(lang, "Starting…", "Iniciando…"),
    offline: tr(lang, "Turn Online on above to be shown.", "Active En línea arriba para aparecer."),
    gps: tr(lang, "Waiting for a good GPS signal.", "Esperando una buena señal de GPS."),
    denied: tr(lang, "Location was turned off, so passengers no longer see you. Allow it in settings, then tap Start again.", "La ubicación se desactivó, así que los pasajeros ya no lo ven. Permítala en ajustes y toque Iniciar de nuevo."),
    paused: tr(lang, "Passengers no longer see you. Tap Start again to be shown.", "Los pasajeros ya no lo ven. Toque Iniciar de nuevo para aparecer."),
    nogps: tr(lang, "This device cannot share a location.", "Este dispositivo no puede compartir la ubicación."),
    other: tr(lang, "You are shown from another device.", "Aparece desde otro dispositivo."),
    market: tr(lang, "You are outside an open area, so passengers cannot see you.", "Está fuera de una zona abierta, los pasajeros no lo ven."),
    noveh: tr(lang, "Add your car first.", "Primero agregue su carro."),
    disabled: tr(lang, "Not available yet.", "Aún no está disponible."),
    error: tr(lang, "Could not reach the server. Trying again.", "No se pudo conectar. Reintentando."),
    idle: "",
  }[hb];

  const sw = (checked, disabled, onClick, ow, label) =>
    t.jsx("button", { type: "button", role: "switch", "aria-checked": checked, "aria-label": label, disabled, onClick, "data-ow": ow, style: { width: 52, height: 32, borderRadius: 16, flex: "none", position: "relative", border: "1px solid rgba(128,128,128,.5)", background: checked ? "#14b8a6" : "rgba(128,128,128,.25)", opacity: disabled ? 0.55 : 1 }, children: t.jsx("span", { style: { position: "absolute", top: 3, left: checked ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: "#fff", transition: "left .15s" } }) });

  return t.jsxs("section", {
    "data-ow": "pdm-consent",
    className: "card mt-3 !p-4 lg:mt-4",
    children: [
      t.jsx("h2", { style: { fontSize: 16, fontWeight: 800 }, children: tr(lang, "Show me on the passenger map", "Mostrarme en el mapa de pasajeros") }),
      t.jsx("p", { "data-ow": "pdm-notice", style: { marginTop: 4, fontSize: 13.5, lineHeight: 1.5, opacity: 0.8 }, children: tr(lang, "While you are online, people looking for a ride can see roughly where you are. They see the area, not your exact spot, unless you also turn on the second switch below. They see your name and car only when they tap you. Turn this off any time.", "Mientras esté en línea, quienes buscan un viaje pueden ver más o menos dónde está. Ven la zona, no su lugar exacto, a menos que active también el segundo interruptor. Ven su nombre y su carro solo si lo tocan. Puede apagarlo cuando quiera.") }),
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 }, children: [
        t.jsx("span", { style: { fontWeight: 700, fontSize: 14 }, children: on ? tr(lang, "On", "Activado") : tr(lang, "Off", "Apagado") }),
        sw(on, busy, flip, "pdm-consent-switch", tr(lang, "Show me on the passenger map", "Mostrarme en el mapa de pasajeros")),
      ] }),
      on && lv != null && t.jsxs("div", { "data-ow": "pdm-live", style: { marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(128,128,128,.25)" }, children: [
        t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [
          t.jsx("div", { style: { fontWeight: 800, fontSize: 15 }, children: tr(lang, "Show my car moving on the street", "Mostrar mi carro moviéndose por la calle") }),
          sw(lv, busy, flipLive, "pdm-live-switch", tr(lang, "Show my car moving on the street", "Mostrar mi carro moviéndose por la calle")),
        ] }),
        t.jsx("p", { "data-ow": "pdm-live-notice", style: { marginTop: 6, fontSize: 13.5, lineHeight: 1.5, opacity: 0.8 }, children: tr(lang, "If you turn this on, signed-in people looking for a ride see your car on the exact street as you drive, about 15 seconds late. They see only the area near the place where you started today, after you stand still for 2 minutes, and while you are on a ride. When you go offline you disappear.", "Si lo activa, las personas con sesión iniciada que buscan un viaje ven su carro en la calle exacta mientras conduce, con unos 15 segundos de retraso. Ven solo la zona cerca del lugar donde empezó hoy, después de 2 minutos sin moverse y mientras está en un viaje. Al desconectarse, desaparece.") }),
        t.jsx("p", { style: { marginTop: 6, fontSize: 12.5, lineHeight: 1.5, opacity: 0.7 }, children: tr(lang, "We do not save your route. We keep about where you started for up to 15 hours, only to hide it. Your screen stays on while you drive.", "No guardamos su ruta. Guardamos el lugar aproximado donde empezó hasta por 15 horas, solo para ocultarlo. La pantalla queda encendida mientras conduce.") }),
      ] }),
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 }, children: [
        t.jsxs("div", { children: [
          t.jsx("div", { style: { fontWeight: 700, fontSize: 14 }, children: tr(lang, "Also when the app is closed", "También con la app cerrada") }),
          t.jsx("div", { "data-ow": "pdm-bg-note", style: { fontSize: 12.5, opacity: 0.7 }, children: tr(lang, "Needs the phone app. Not available here yet.", "Requiere la app del teléfono. Aún no disponible aquí.") }),
        ] }),
        sw(!1, !0, () => {}, "pdm-bg-switch", tr(lang, "Also when the app is closed", "También con la app cerrada")),
      ] }),
      t.jsx("p", { style: { marginTop: 8, fontSize: 12.5, opacity: 0.7 }, children: tr(lang, "In the browser you are shown only while this screen is open.", "En el navegador aparece solo mientras esta pantalla está abierta.") }),
      on && hbTxt && t.jsx("p", { role: "status", "data-ow": "pdm-status", "data-state": hb, "data-live": lst, style: { marginTop: 8, fontSize: 13.5, fontWeight: 700 }, children: hb === "live" && lv && {
        moving: tr(lang, "Passengers see your car moving.", "Los pasajeros ven su carro en movimiento."),
        near_start: tr(lang, "Passengers see only the area. Your car starts to move on their map about 3 blocks from here.", "Los pasajeros ven solo la zona. Su carro empieza a moverse en el mapa a unas 3 cuadras de aquí."),
        parked: tr(lang, "You are standing still, so passengers see only the area.", "Está quieto, así que los pasajeros ven solo la zona."),
        on_ride: tr(lang, "You are on a ride, so passengers see only the area.", "Está en un viaje, así que los pasajeros ven solo la zona."),
        weak_gps: tr(lang, "GPS is weak here. Your car moves on the map again when it improves.", "El GPS está débil aquí. Su carro vuelve a moverse en el mapa cuando mejore."),
      }[lst] || hbTxt }),
      on && (hb === "denied" || hb === "paused") && t.jsx("button", { type: "button", className: "btn-primary", style: { marginTop: 8 }, onClick: again, "data-ow": "pdm-start", children: tr(lang, "Start again", "Iniciar de nuevo") }),
      err && t.jsx("p", { role: "alert", style: { marginTop: 8, fontSize: 13.5, fontWeight: 700, color: "#dc2626" }, children: err }),
    ],
  });
}

/* life2: compass heading without any permission prompt. iPhone needs a prompt for this, so iPhone uses the GPS course only. */
const OWCMP = { h: null, at: 0, no: !1 };
try {
  if (typeof window !== "undefined" && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") {
    window.addEventListener("deviceorientationabsolute", (ev) => { if (ev && ev.absolute && Number.isFinite(ev.alpha)) { OWCMP.h = (360 - ev.alpha) % 360; OWCMP.at = Date.now(); } }, { passive: !0 });
  }
} catch {}
