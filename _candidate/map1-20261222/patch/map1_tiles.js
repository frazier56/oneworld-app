const PDM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
// ---- map1: Mapbox tiles first, the free OpenStreetMap tiles above as the automatic fallback.
// OW_MB_KEY is Mapbox's PUBLIC browser key (starts with pk.). Any other value = Mapbox off, and the map is exactly the OpenStreetMap map.
// The trial key stops working for the rest of the month when its limit is reached, so ANY failed or stuck Mapbox tile (401, 403, 429, 5xx, no
// network, over 10 s) switches the whole map to OpenStreetMap at once and remembers it on the device: 30 minutes, then 6 hours each time after.
// The outdoors style draws parks and woods in clear green. Dark uses the same tiles through the same dark filter as before, so green stays green.
const OW_MB_KEY = "PK_PLACEHOLDER";
const OW_MB_URL = "https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/tiles/512/{z}/{x}/{y}@2x.webp?access_token=" + OW_MB_KEY;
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
  const a = (href, txt) => t.jsx("a", { href, target: "_blank", rel: "noopener noreferrer", style: { color: "#333", textDecoration: "none", padding: "4px 0", whiteSpace: "nowrap" }, children: txt }, href);
  return t.jsxs("div", { "data-ow": "pdm-attrib", "data-map": "mapbox", style: { position: "absolute", left: 10, right: 70, top, zIndex: 2, minHeight: 44, display: "flex", alignItems: "center", gap: 6, pointerEvents: "none" }, children: [
    t.jsx("a", { href: "https://www.mapbox.com/", target: "_blank", rel: "noopener noreferrer", "aria-label": "Mapbox", style: { flex: "0 0 auto", padding: "12px 0", lineHeight: 0, pointerEvents: "auto" }, children: t.jsx("img", { src: "/ow-mapbox-logo-map1.svg", alt: "", width: 65, height: 17, style: { display: "block", width: 65, height: 17, maxWidth: "none" } }) }),
    t.jsxs("span", { style: { display: "inline-flex", flexWrap: "wrap", columnGap: 6, fontSize: 9, lineHeight: 1.2, padding: "0 5px", borderRadius: 6, background: "rgba(255,255,255,.7)", color: "#333", opacity: 0.85, pointerEvents: "auto" }, children: [
      a("https://www.mapbox.com/about/maps/", "\u00a9 Mapbox"),
      a("https://www.openstreetmap.org/copyright", "\u00a9 OpenStreetMap"),
      a("https://apps.mapbox.com/feedback/", tr(lang, "Improve this map", "Mejorar este mapa")),
    ] }),
  ] });
}
