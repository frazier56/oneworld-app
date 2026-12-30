/* or62 (Lee, 30 Dec 2026, "build a new version for Google"): Android 1.3.8 can draw a ride request as a card on top of other apps,
   but only after the driver turns on the phone's own "Display over other apps" switch for One World.
   OwCardAsk: on the driver's page, asked once (Allow / Not now). OwCardRow: one row in Settings, on a phone a driver has used.
   Both show nothing on the web, on iPhone and on app versions before 1.3.8. Nothing is saved on the server: the answer is read
   from the phone each time the page is shown. */
import { a as R, j as t, W as tr } from "./index-DpAwH6VP.js";
const cap = () => { try { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() ? c : null; } catch { return null; } };
const has = (m) => { try { const c = cap(), h = c && (c.PluginHeaders || []).find((x) => x.name === "OwSettings"); return !!(h && h.methods.some((x) => x.name === m) && c.Plugins && c.Plugins.OwSettings); } catch { return !1; } };
const pl = () => window.Capacitor.Plugins.OwSettings;
/** "none" (this app or phone cannot do it) | "on" | "off" */
export const cardState = async () => { if (!has("overlayStatus") || !has("openOverlay")) return "none"; try { const r = await pl().overlayStatus(); return !r || !r.supported ? "none" : r.granted ? "on" : "off"; } catch { return "none"; } };
const ASKED = "ow:card:asked", DRV = "ow:card:driver";
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const example = async (lang) => { const es = tr(lang, "en", "es") === "es"; if (!has("overlayTest")) return !1;
  try { const r = await pl().overlayTest({ title: es ? "Nueva solicitud de viaje" : "New ride request",
      body: es ? "18.000 COP \u00b7 Ejemplo\nRecogida: Parque Lleras, El Poblado\nDestino: Aeropuerto Jos\u00e9 Mar\u00eda C\u00f3rdova\nLo antes posible" : "18,000 COP \u00b7 Example\nPickup: Parque Lleras, El Poblado\nDrop-off: Aeropuerto Jos\u00e9 Mar\u00eda C\u00f3rdova\nAs soon as possible",
      url: "/rides", open_label: es ? "Abrir solicitud" : "Open request", close_label: es ? "Ahora no" : "Not now", tag: "ride_request:example", seconds: 12 }); return !!(r && r.shown); } catch { return !1; } };
const allow = () => { try { Promise.resolve(pl().openOverlay()).catch(() => {}); } catch {} };
function useCard() {
  const [st, setSt] = R.useState(""), seq = R.useRef(0);
  const look = () => { const q = ++seq.current; cardState().then((x) => { q === seq.current && setSt(x); }, () => { q === seq.current && setSt("none"); }); };
  R.useEffect(() => { look(); const f = () => { document.visibilityState === "visible" && look(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f);
    return () => { seq.current++; document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, []);
  return [st, look];
}
const soft = { minHeight: 46, width: "100%", borderRadius: 14, padding: "0 10px", whiteSpace: "nowrap", fontSize: 14, fontWeight: 800, background: "rgba(128,128,128,.14)" };
const main = { minHeight: 46, width: "100%", fontSize: 14, padding: "0 10px", whiteSpace: "nowrap" };
const failLine = (T) => t.jsx("p", { role: "alert", "data-ow": "card-fail", style: { margin: "8px 0 0", fontSize: 13.5, fontWeight: 700, lineHeight: 1.35 }, children: T("The example did not show. Check that the switch is on.", "El ejemplo no apareci\u00f3. Revise que el interruptor est\u00e9 activado.") });
export function OwCardAsk({ lang, ok = !0, dashed = !1 }) {
  const T = (a, b) => tr(lang, a, b), [st] = useCard(), [hid, setHid] = R.useState(() => !!ls.get(ASKED)), seen = R.useRef(!1), [ex, setEx] = R.useState("");
  R.useEffect(() => { ok && (st === "on" || st === "off") && ls.set(DRV, "1"); st === "on" && seen.current && ls.set(ASKED, String(Date.now())); }, [ok, st]);
  if (!ok || hid) return null;
  if (st === "off") seen.current = !0;
  if (st !== "off" && !(st === "on" && seen.current)) return null;
  const on = st === "on", close = () => { ls.set(ASKED, String(Date.now())); setHid(!0); }, show = async () => { setEx("go"); setEx((await example(lang)) ? "" : "fail"); };
  return t.jsxs("section", { "data-ow": "card-ask", "data-st": st, className: dashed ? "ow-dash-card" : "card mt-3 !p-4", style: dashed ? { padding: "14px 16px", marginTop: 10 } : void 0, children: [
    t.jsx("h3", { style: { margin: 0, fontSize: 17, fontWeight: 800, lineHeight: 1.25 }, children: on ? T("Done. Requests will show on top.", "Listo. Las solicitudes se ver\u00e1n encima.") : T("See ride requests over other apps", "Vea las solicitudes encima de otras apps") }),
    t.jsx("p", { style: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.4, opacity: 0.8 }, children: on ? T("Tap the example to see the card.", "Toque el ejemplo para ver la tarjeta.") : T("Price, pickup and drop-off show on top of Maps or WhatsApp. Tap Allow, then turn on One World.", "El precio, la recogida y el destino aparecen encima de Maps o WhatsApp. Toque Permitir y active One World.") }),
    ex === "fail" ? failLine(T) : null,
    t.jsx("div", { style: { display: "grid", gridTemplateColumns: on ? "minmax(0,2fr) minmax(0,3fr)" : "minmax(0,1fr) minmax(0,1fr)", gap: 8, marginTop: 12 }, children: on
      ? [t.jsx("button", { type: "button", "data-ow": "card-close", onClick: close, style: soft, children: T("Close", "Cerrar") }, "c"), t.jsx("button", { type: "button", "data-ow": "card-example", disabled: ex === "go", onClick: show, className: "btn-primary text-center", style: main, children: T("See an example", "Ver un ejemplo") }, "x")]
      : [t.jsx("button", { type: "button", "data-ow": "card-later", onClick: close, style: soft, children: T("Not now", "Ahora no") }, "n"), t.jsx("button", { type: "button", "data-ow": "card-allow", onClick: allow, className: "btn-primary text-center", style: main, children: T("Allow", "Permitir") }, "a")] })] });
}
export function OwCardRow({ lang }) {
  const T = (a, b) => tr(lang, a, b), [st] = useCard(), [ex, setEx] = R.useState("");
  if ((st !== "on" && st !== "off") || !ls.get(DRV)) return null;
  const on = st === "on", show = async () => { setEx("go"); setEx((await example(lang)) ? "" : "fail"); };
  return t.jsxs("div", { "data-ow": "set-card", "data-st": st, style: { paddingBottom: 6 }, children: [
    t.jsxs("div", { className: "flex items-center justify-between gap-3 py-1.5", children: [
      t.jsx("span", { className: "font-medium", children: T("Floating ride card", "Tarjeta flotante") }),
      t.jsx("span", { "data-ow": "set-card-state", role: "status", style: { fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", color: on ? (typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "#5EEAD4" : "#0F766E") : "inherit", opacity: on ? 1 : 0.75 }, children: on ? T("On", "Activada") : T("Off", "Apagada") })] }),
    t.jsx("p", { "data-ow": "set-card-note", style: { margin: 0, fontSize: 13, lineHeight: 1.4, opacity: 0.7 }, children: on ? T("New ride requests show on top of other apps. To turn it off, use your phone's settings.", "Las solicitudes nuevas aparecen encima de otras apps. Para apagarla, use la configuraci\u00f3n de su celular.") : T("Turn it on to see new ride requests on top of Maps, WhatsApp or any app.", "Act\u00edvela para ver las solicitudes nuevas encima de Maps, WhatsApp o cualquier app.") }),
    ex === "fail" ? failLine(T) : null,
    on ? t.jsx("button", { type: "button", "data-ow": "set-card-example", disabled: ex === "go", onClick: show, style: { ...soft, marginTop: 8 }, children: T("See an example", "Ver un ejemplo") })
       : t.jsx("button", { type: "button", "data-ow": "set-card-allow", onClick: allow, className: "btn-primary text-center", style: { ...main, marginTop: 8 }, children: T("Allow", "Permitir") })] });
}
