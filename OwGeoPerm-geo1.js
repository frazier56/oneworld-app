/* geo1 (Lee, 23 Dec 20:14): "Use current location" did nothing in the installed app. Android's web view answers "denied" to
   navigator.permissions.query for location even when the person allowed it, so every screen that asked first gave up. The map worked because it never asks.
   Inside the app the real answer comes from Android. "prompt" means: go ahead, Android will ask. Browsers are untouched. */
try {
  const C = window.Capacitor, P = navigator.permissions;
  if (C && C.isNativePlatform && C.isNativePlatform() && /android/i.test(navigator.userAgent) && P && P.query) {
    const q0 = P.query.bind(P),
      has = () => { const h = (C.PluginHeaders || []).find((x) => x.name === "OwSettings"); return !!(h && h.methods.some((x) => x.name === "locationStatus") && C.Plugins && C.Plugins.OwSettings); };
    P.query = async (d) => {
      if (!d || d.name !== "geolocation" || !has()) return q0(d);
      let g = !1;
      try { g = !!(await C.Plugins.OwSettings.locationStatus()).granted; } catch {}
      return { name: "geolocation", state: g ? "granted" : "prompt", onchange: null, addEventListener() {}, removeEventListener() {} };
    };
  }
} catch {}
