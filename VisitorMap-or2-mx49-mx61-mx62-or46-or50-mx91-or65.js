/* vis1 (Lee, 24 Dec 2026 9:35): the car map for somebody without an account. Cars are shown by area (about 1 km), without a name; reserving needs an account.
   Signed-in people get the usual map. */
import { a as R, j as t, W as tr, s as SB, L as Link, y as path, b as useLang, u as useAuth } from "./index-DpAwH6VP.js";
import { onPresence } from "./OwLive-or2.js";
import { RideMap, Sheet, LocHelp, useMyPos, km, fmtKm } from "./RideMap-fix1-mx49-mx61-mx62-or46-or50-mx91-or65.js";
import { l as loadDrivers, owClsName as clsName } from "./data-bus1.js";
import { owColourName } from "./owColour-pick2.js";
import { owRoad, owRoadOn, owSide } from "./OwRoad-mx17.js";
const Picker = R.lazy(() => import("./PickDriverMap-or2-mx61-mx62-mx91.js"));
const HOME = { lat: 6.2205, lng: -75.5812 };
const NEXT = "/rides/drivers";
const join = "/join?next=" + encodeURIComponent(NEXT), signin = "/signin?next=" + encodeURIComponent(NEXT);
export default function RidesMapPage() {
  const { userId, loading } = useAuth();
  if (loading) return null;
  return userId ? t.jsx(R.Suspense, { fallback: null, children: t.jsx(Picker, {}) }) : t.jsx(VisitorMap, {});
}
function Btns({ l }) {
  return t.jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 10 }, children: [
    t.jsx(Link, { to: signin, "data-ow": "vis-signin", className: "btn-ghost text-center text-[15px]", style: { minHeight: 50, display: "grid", placeItems: "center" }, children: tr(l, "Sign in", "Ingresar") }),
    t.jsx(Link, { to: join, "data-ow": "vis-join", className: "btn-primary text-center text-[15px]", style: { minHeight: 50, display: "grid", placeItems: "center" }, children: tr(l, "Create account", "Crear cuenta") }),
  ] });
}
/* mx17 (Lee, 25 Dec 12:17): the cars seen in the last 3 minutes show at once while the fresh list loads */
const owCarsGet = (k) => { try { const j = JSON.parse(sessionStorage.getItem("ow-area-cars:" + k) || "null"); return j && Date.now() - j.at < 18e4 && Array.isArray(j.v) && j.v.length ? j.v : null; } catch { return null; } };
const owCarsPut = (k, v) => { try { sessionStorage.setItem("ow-area-cars:" + k, JSON.stringify({ at: Date.now(), v })); } catch {} return v; };
function VisitorMap() {
  const { lang: l } = useLang(), T = (a, b) => tr(l, a, b);
  const geo = useMyPos(!0), me = geo.p, [cars, setCars] = R.useState(() => owCarsGet("v")), [bad, setBad] = R.useState(!1), [ds, setDs] = R.useState(null), [sel, setSel] = R.useState(null), [snap, setSnap] = R.useState("mid"), [h, setH] = R.useState(340);
  R.useEffect(() => {
    let live = !0;
    const go = () => document.visibilityState === "visible" && Promise.resolve(SB.rpc("ride_visitor_map")).then((r) => {
      if (!live) return;
      if (!r || r.error || !Array.isArray(r.data)) return setBad(!0);
      const at = {}; setBad(!1);
      /* cars of one area stand side by side instead of on top of each other */
      setCars(owCarsPut("v", r.data.map((c, i) => { const k = c.cell_lat + "," + c.cell_lng, n = (at[k] = (at[k] || 0) + 1) - 1, a = n * 2.4 + 0.6, d = n ? 0.0045 + 0.0012 * n : 0; return { id: i + k, lat: c.cell_lat + d * Math.sin(a), lng: c.cell_lng + d * Math.cos(a), cls: c.vehicle_class, col: c.colour, lux: c.is_luxury, hd: (Math.round((c.cell_lat + c.cell_lng) * 100) * 47 + i * 73) % 360 }; })));
    }, () => live && setBad(!0));
    const list = () => Promise.resolve().then(loadDrivers).then((d) => live && setDs(Array.isArray(d) ? d.filter((x) => x.online !== !1) : []), () => live && setDs((o) => o || []));
    go(); list(); const iv = setInterval(go, 45e3), off = onPresence(() => { go(); list(); });
    return () => { live = !1; clearInterval(iv); off(); };
  }, []);
  /* the car stands on the nearest road, facing along it. Until the road is known it is not drawn, at most 3 seconds. */
  const [rd, setRd] = R.useState(0), [late, setLate] = R.useState(!1);
  R.useEffect(() => owRoadOn(() => setRd((x) => x + 1)), []);
  R.useEffect(() => { if (!cars) return; const z = setTimeout(() => setLate(!0), 3e3); return () => clearTimeout(z); }, [!!cars]);
  const onMap = R.useMemo(() => (cars || []).map((c) => { const q = owRoad(c.lat, c.lng, 1); return q && q.d < 900 ? { ...c, lat: q.la, lng: q.ln, hd: owSide(q.hd, c.hd) } : q === void 0 && !late ? null : c; }).filter(Boolean), [cars, rd, late]);
  const near = (cars || []).filter((c) => !me || km(me, c) < 40), here = me && cars && cars.length > 0 && !near.length;
  const view = R.useMemo(() => (me && !here ? { lat: me.lat, lng: me.lng, zoom: 12.6 } : { ...HOME, zoom: 11.6 }), [me ? me.lat.toFixed(2) + me.lng.toFixed(2) : "", here]);
  const pick = (c) => { setSel(c); setSnap("mid"); }, name = (c) => [clsName(l, c.cls), c.col ? owColourName(l, c.col) : ""].filter(Boolean).join(" · ");
  const n = near.length, card = { background: "var(--ow-vis-card)", borderRadius: 22, padding: 16, marginTop: 12, boxShadow: "0 4px 16px rgba(0,0,0,.08)" };
  return t.jsxs("div", { "data-ow": "visitor-map", children: [
    t.jsx("style", { children: "[data-ow=visitor-map]{--ow-vis-card:#fff}.dark [data-ow=visitor-map]{--ow-vis-card:#1E2026}" }),
    t.jsx(RideMap, { lang: l, car: me ? { ...me, hd: null } : null, look: null, cars: onMap, view, selId: sel && sel.id, onCar: pick, pad: { top: 92, bottom: h } }),
    t.jsxs(Sheet, { lang: l, snap, setSnap, top: 92, nav: 86, onH: setH, label: T("Cars near you", "Carros cerca de usted"), peek: t.jsxs("div", { style: { paddingBottom: 6 }, children: [
      t.jsx("h1", { "data-ow": "vis-title", "aria-live": "polite", style: { fontSize: 25, lineHeight: 1.14, fontWeight: 800, letterSpacing: "-.02em" }, children: bad && !cars ? T("The cars didn't load", "Los carros no cargaron") : !cars ? T("Finding cars…", "Buscando carros…") : here ? T("No cars near you yet", "Aún no hay carros cerca de usted") : n === 1 ? T("1 car near you", "1 carro cerca de usted") : n ? (me ? T("{n} cars near you", "{n} carros cerca de usted") : T("{n} cars in Medellín", "{n} carros en Medellín")).replace("{n}", String(n)) : T("No cars on the map right now", "No hay carros en el mapa ahora") }),
      t.jsx("p", { style: { marginTop: 5, fontSize: 15, opacity: 0.78 }, children: here ? T("These are the cars in Medellín.", "Estos son los carros en Medellín.") : n ? T("Tap a car to see it.", "Toque un carro para verlo.") : T("Look at the drivers below.", "Vea los conductores abajo.") }),
      t.jsx(LocHelp, { lang: l, geo, msg: T("Turn on your location to see the cars near you.", "Active su ubicación para ver los carros cerca de usted.") }),
    ] }), children: [
      sel ? t.jsxs("section", { "data-ow": "vis-car", style: { ...card, border: "2px solid #15C2B2" }, children: [
        t.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }, children: [t.jsxs("div", { children: [
          t.jsx("p", { style: { fontSize: 18, fontWeight: 800 }, children: name(sel) }),
          sel.lux ? t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700, marginTop: 2 }, children: T("Luxury", "Lujo") }) : null,
          t.jsx("p", { style: { fontSize: 14.5, opacity: 0.76, marginTop: 3 }, children: me && !here ? T("About {n} from you", "A unos {n} de usted").replace("{n}", fmtKm(Math.max(1, Math.round(km(me, sel))), l)) : T("The spot is approximate", "El lugar es aproximado") }),
        ] }), t.jsx("button", { type: "button", "aria-label": T("Close", "Cerrar"), onClick: () => setSel(null), style: { width: 44, height: 44, flex: "none", borderRadius: "50%", border: 0, background: "rgba(128,128,128,.17)", color: "inherit", fontSize: 22, lineHeight: 1 }, children: "×" })] }),
        t.jsx("p", { style: { fontSize: 15, fontWeight: 700, margin: "12px 0 10px" }, children: T("Create a free account to reserve", "Cree una cuenta gratis para reservar") }),
        t.jsx(Btns, { l }),
      ] }) : null,
      ds && ds.length ? t.jsx("h2", { style: { fontSize: 17, fontWeight: 800, margin: "18px 2px 0" }, children: T("Drivers", "Conductores") }) : null,
      (ds || []).slice(0, 30).map((d) => t.jsxs(Link, { to: path("oneride", "/p/" + d.driver_id), "data-ow": "vis-driver", className: "ow-tap", style: { ...card, marginTop: 10, padding: 12, display: "flex", alignItems: "center", gap: 12 }, children: [
        d.photo_url ? t.jsx("img", { src: d.photo_url, alt: "", loading: "lazy", width: 56, height: 56, style: { width: 56, height: 56, borderRadius: "50%", objectFit: "cover", flex: "none" } }) : t.jsx("span", { "aria-hidden": !0, style: { width: 56, height: 56, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center", background: "linear-gradient(140deg,#0B5F58,#15C2B2)", color: "#fff", fontSize: 20, fontWeight: 800 }, children: String(d.full_name || "?").trim().charAt(0).toUpperCase() }),
        t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [
          t.jsx("span", { style: { display: "block", fontSize: 16.5, fontWeight: 800 }, children: d.full_name }),
          t.jsx("span", { style: { display: "block", fontSize: 14.5, opacity: 0.78, lineHeight: 1.3 }, children: [[d.year, d.make, d.model].filter(Boolean).join(" "), d.colour ? owColourName(l, d.colour) : ""].filter(Boolean).join(" · ") }),
          d.ride_reviews > 0 && d.ride_rating != null ? t.jsxs("span", { style: { display: "block", fontSize: 14.5, fontWeight: 700 }, children: [t.jsx("span", { style: { color: "#F5B301" }, children: "★" }), " ", Number(d.ride_rating).toFixed(1), " (", d.ride_reviews, ")"] }) : null,
        ] }),
        t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.6 }, children: t.jsx("path", { d: "M9 6l6 6-6 6" }) }),
      ] }, d.driver_id)),
      t.jsx("div", { style: { marginTop: 16, paddingBottom: 8 }, children: sel ? null : t.jsx(Btns, { l }) }),
    ] }),
  ] });
}
