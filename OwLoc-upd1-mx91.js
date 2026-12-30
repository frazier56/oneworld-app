import { a as R, j as t, W as tr } from "./index-DpAwH6VP.js";
/* med8 (Lee, 23 Dec 16:29): one button that really turns the location on, used by every screen that needs it.
   In the app: asks Android; if Android no longer asks, opens the right settings page; coming back tries again by itself.
   An app version older than 1.3.6 never had the location permission, so it says so and opens the store. */
const cap = () => { try { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() ? c : null; } catch { return null; } };
const has = (m) => { try { const c = cap(), h = c && (c.PluginHeaders || []).find((x) => x.name === "OwSettings"); return !!(h && h.methods.some((x) => x.name === m) && c.Plugins && c.Plugins.OwSettings); } catch { return !1; } };
const pl = () => window.Capacitor.Plugins.OwSettings;
/* upd1: the Update button shows only when Google Play really has the version that reads location (29). */
const inPlay = async () => { try { const r = await fetch("/android-version.json?_=" + Date.now(), { cache: "no-store" }); return r.ok && Number((await r.json()).latest) >= 29; } catch { return !1; } };
export const locMode = () => (!cap() ? "web" : has("locationStatus") ? "app" : /android/i.test(navigator.userAgent) ? "old" : "web");
const status = async () => { try { return await pl().locationStatus(); } catch { return null; } };
const read = () => new Promise((z) => { const t0 = Date.now(); try { navigator.geolocation.getCurrentPosition(() => z({ ok: !0 }), (e) => z({ ok: !1, code: e && e.code, ms: Date.now() - t0 }), { enableHighAccuracy: !0, timeout: 12000, maximumAge: 20000 }); } catch { z({ ok: !1, code: 0, ms: 0 }); } });
/** "ok" = location works now · "settings" = a phone settings page was opened · "steps" = only the person can do it, show how · "no" = they just said no, or no signal */
export async function locEnable() {
  const md = locMode();
  if (md === "old") return "old";
  if (md === "app") {
    const a = await status();
    if (a && !a.gps) { try { await pl().openLocation({ what: "gps" }); return "settings"; } catch {} }
    const r = await read(); if (r.ok) return "ok";
    const b = await status();
    if (b && !b.gps) { try { await pl().openLocation({ what: "gps" }); return "settings"; } catch {} }
    // an answer that comes back at once means Android did not ask: the switch now lives in settings
    if (b && !b.granted && r.ms < 700) { try { await pl().openLocation({ what: "app" }); return "settings"; } catch {} }
    return "no";
  }
  const r = await read(); return r.ok ? "ok" : r.code === 1 ? "steps" : "no";
}
const brw = () => { const u = navigator.userAgent; return /CriOS/.test(u) ? "Chrome" : /EdgiOS/.test(u) ? "Edge" : /FxiOS/.test(u) ? "Firefox" : /OPiOS|OPT\//.test(u) ? "Opera" : /DuckDuckGo/.test(u) ? "DuckDuckGo" : ""; };
/* mx91 (Lee, 30 Dec 11:15): a web page may not open the iPhone settings, so the steps must be exact: they name the browser the person is in and say what to pick. */
export const locSteps = (lang) => { const u = navigator.userAgent, b = brw();
  return /iPhone|iPad/.test(u) ? tr(lang, "Open the iPhone Settings app, then Privacy & Security, then Location Services. Turn it on, tap " + (b || "Safari Websites") + " in the list and choose While Using the App. Come back and tap the button again. If nothing changes, reload this page.", "Abra Configuración del iPhone, luego Privacidad y seguridad, luego Localización. Actívela, toque " + (b || "Sitios web de Safari") + " en la lista y elija Al usar la app. Regrese y toque el botón otra vez. Si nada cambia, recargue esta página.")
    : /Android/.test(u) ? tr(lang, "Tap the icon at the left of the web address, then Permissions, then Location, and allow it.", "Toque el ícono a la izquierda de la dirección web, luego Permisos, luego Ubicación, y permítala.")
    : tr(lang, "Click the icon at the left of the web address and allow Location.", "Haga clic en el ícono a la izquierda de la dirección web y permita Ubicación."); };
/** msg = the sentence for this screen. onOk runs when the location works. city = {label, go} shows a second choice. */
export function OwLocAsk({ lang, msg, onOk, city, style }) {
  const [md] = R.useState(locMode), [st, setSt] = R.useState(""), [gps, setGps] = R.useState(!0), [PUB, setPub] = R.useState(!1), ok = R.useRef(onOk), lk = R.useRef(!1), out = R.useRef(!1); ok.current = onOk;
  R.useEffect(() => {
    let on = !0;
    const look = () => md === "app" && status().then((a) => on && a && setGps(!!a.gps));
    look(); md === "old" && inPlay().then((y) => on && setPub(y));
    const f = () => { if (document.visibilityState !== "visible") return; look(); if (out.current) { out.current = !1; setTimeout(() => on && ok.current && ok.current(), 350); } };
    document.addEventListener("visibilitychange", f);
    return () => { on = !1; document.removeEventListener("visibilitychange", f); };
  }, [md]);
  const go = async () => { if (lk.current) return; lk.current = !0; setSt("busy"); const r = await locEnable(); lk.current = !1; if (r === "ok") { setSt(""); ok.current && ok.current(); } else { if (r === "settings" || r === "steps") out.current = !0; setSt(r); } };
  const btn = { minHeight: 46, padding: "0 18px", fontSize: 15, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center", textDecoration: "none", whiteSpace: "nowrap" };
  return t.jsxs("div", { "data-ow": "loc-ask", "data-mode": md, "data-st": st, style, children: [
    t.jsx("p", { style: { margin: 0, fontSize: 14.5, fontWeight: 700, lineHeight: 1.35, textWrap: "balance" }, children: md === "old" ? tr(lang, ...(PUB ? ["Update One World to use your location.", "Actualice One World para usar su ubicación."] : ["This version of the app cannot read your location yet. The update is on its way to Google Play.", "Esta versión de la app aún no puede leer su ubicación. La actualización va en camino a Google Play."])) : !gps ? tr(lang, "Your phone's location is off.", "La ubicación de su celular está apagada.") : msg }),
    t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }, children: [
      md === "old" ? PUB && t.jsx("a", { href: "https://play.google.com/store/apps/details?id=ai.oneworldlabs.app", target: "_blank", rel: "noopener noreferrer", "data-ow": "loc-update", className: "btn-primary", style: btn, children: tr(lang, "Update the app", "Actualizar la app") })
        : t.jsx("button", { type: "button", "data-ow": "loc-enable", disabled: st === "busy", onClick: go, className: "btn-primary", style: btn, children: st === "busy" ? tr(lang, "One moment…", "Un momento…") : tr(lang, "Enable location", "Activar ubicación") }),
      city && t.jsx("button", { type: "button", "data-ow": "loc-city", onClick: city.go, className: "ow-tap", style: { ...btn, border: 0, borderRadius: 999, background: "rgba(128,134,146,.18)", color: "inherit" }, children: city.label })] }),
    (st === "steps" || st === "no") && t.jsx("p", { role: "status", "data-ow": "loc-steps", style: { margin: "10px 0 0", fontSize: 13.5, lineHeight: 1.4 }, children: st === "steps" ? locSteps(lang) : tr(lang, "We still can't read your location. Check that it is on, then tap the button again.", "Aún no podemos leer su ubicación. Revise que esté activada y toque el botón otra vez.") })] });
}
