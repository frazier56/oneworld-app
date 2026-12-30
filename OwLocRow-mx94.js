/* mx94 (Lee, 30 Dec 2026, 11:12 a.m.): "in the settings your location button should be in your settings also".
   One row in Settings, every app: says whether One World can read the location right now, and when it cannot, the same
   Enable location button the ride form uses (OwLocAsk: asks the phone, opens the right phone settings page in the app,
   shows exact steps on the web). Nothing is stored; the answer is read from the phone each time the page is shown. */
import { a as R, j as t, W as tr } from "./index-DpAwH6VP.js";
import { OwLocAsk, locMode } from "./OwLoc-upd1-mx91.js";
const appStatus = async () => { try { return await window.Capacitor.Plugins.OwSettings.locationStatus(); } catch { return null; } };
const webStatus = async () => { try { if (!("geolocation" in navigator)) return "none"; if (!navigator.permissions || !navigator.permissions.query) return "ask"; const p = await navigator.permissions.query({ name: "geolocation" }); return p.state === "granted" ? "on" : p.state === "denied" ? "off" : "ask"; } catch { return "ask"; } };
/** "on" | "off" (refused, or the phone's location is off) | "ask" (never asked) | "none" (this device has no location) | "old" (app too old) */
const read = async () => { const md = locMode(); if (md === "old") return "old"; if (md === "app") { const a = await appStatus(); return !a ? "ask" : a.granted && a.gps ? "on" : "off"; } return webStatus(); };
export function OwLocRow({ lang }) {
  const T = (a, b) => tr(lang, a, b), [st, setSt] = R.useState(""), seq = R.useRef(0);
  const look = () => { const q = ++seq.current; read().then((x) => { q === seq.current && setSt(x); }, () => { q === seq.current && setSt("ask"); }); };
  R.useEffect(() => { look(); const f = () => { document.visibilityState === "visible" && look(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f);
    return () => { seq.current++; document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, []);
  const on = st === "on", word = on ? T("On", "Activada") : st === "" ? "" : st === "none" ? T("Not available", "No disponible") : T("Off", "Apagada");
  return t.jsxs("div", { "data-ow": "set-loc", "data-st": st, children: [
    t.jsxs("div", { className: "flex items-center justify-between gap-3 py-1.5", children: [
      t.jsx("span", { className: "font-medium", children: T("Location", "Ubicación") }),
      t.jsx("span", { "data-ow": "set-loc-state", role: "status", style: { fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", color: on ? (typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "#5EEAD4" : "#0F766E") : "inherit", opacity: on ? 1 : 0.75 }, children: word })] }),
    on ? t.jsx("p", { "data-ow": "set-loc-note", style: { margin: 0, fontSize: 13, lineHeight: 1.4, opacity: 0.7 }, children: T("One World can use your location while it is open. To turn it off, use your phone's settings.", "One World puede usar su ubicación mientras está abierto. Para apagarla, use la configuración de su celular.") })
      : st === "none" ? t.jsx("p", { "data-ow": "set-loc-note", style: { margin: 0, fontSize: 13, lineHeight: 1.4, opacity: 0.7 }, children: T("This device cannot share a location.", "Este dispositivo no puede compartir ubicación.") })
      : st === "" ? null
      : t.jsx(OwLocAsk, { lang, msg: T("Turn it on to find drivers, pickups and places near you.", "Actívela para encontrar conductores, recogidas y lugares cerca de usted."), onOk: look, style: { padding: "2px 0 6px" } })] });
}
