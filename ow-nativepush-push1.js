// push1 (21 Dec 2026): ride alerts on the phone's own notifications, from the INSTALLED app.
// Why: the Android app is a Capacitor shell over the live site, and an Android WebView cannot receive web push.
// The installed app gets alerts through Firebase Cloud Messaging instead. This module, only inside the app and
// only when the app carries the push plugin (version 1.3.2 or later):
//   1. creates the "Ride alerts" channel (loud, long vibration, own sound),
//   2. asks the phone's permission once, on a ride screen,
//   3. sends the phone's token to the server (push_device_register), again whenever the member changes,
//   4. opens the ride when a notification is tapped, through the link1 router.
// Older installed apps and every browser: does nothing. Never touches sign-in or payment returns.
(() => {
  if (window.__owNativePush1) return; window.__owNativePush1 = true;
  const URL0 = "https://wseblryyqxawvbjmylbo.supabase.co";
  const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzZWJscnl5cXhhd3Ziam15bGJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NDU4NjksImV4cCI6MjA5MzUyMTg2OX0.y2yfMwSC_eh_jzI5eXsp6qD5zkl0OICtESV070EhRQM";
  const SKEY = "sb-wseblryyqxawvbjmylbo-auth-token";
  const ASKED = "ow_np_asked";
  const DONE = "ow_np_registered"; // "<uid>|<token>" last sent to the server
  const cap = () => { try { return window.Capacitor || null; } catch { return null; } };
  const native = () => { try { const c = cap(); return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch { return false; } };
  const plugin = (n) => { try { const c = cap(); return c && c.isPluginAvailable && c.isPluginAvailable(n) ? c.Plugins[n] : null; } catch { return null; } };
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const status = (s) => { try { window.owNativePush = { state: s, at: Date.now() }; window.dispatchEvent(new CustomEvent("ow:native-push", { detail: s })); } catch {} };

  async function session() {
    let raw = ls.get(SKEY);
    if (!raw) { const P = plugin("Preferences"); if (P) { try { raw = (await P.get({ key: SKEY })).value; } catch {} } }
    try { const j = JSON.parse(raw || "null"); if (j && j.access_token && j.user && j.user.id) return { token: j.access_token, uid: j.user.id }; } catch {}
    return null;
  }
  async function rpc(name, body) {
    const s = await session(); if (!s) throw new Error("signed_out");
    const r = await fetch(URL0 + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + s.token, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error("rpc_" + r.status);
    return r.json().catch(() => null);
  }
  const lang = () => String(document.documentElement.lang || navigator.language || "es-CO");
  const es = () => lang().toLowerCase().startsWith("es");

  function open(url) {
    if (!url) return;
    const abs = /^https?:/i.test(url) ? url : "https://app.oneworldlabs.ai" + (url.charAt(0) === "/" ? url : "/" + url);
    try { if (typeof window.owDeepLinkGo === "function" && window.owDeepLinkGo(abs)) return; } catch {}
    try { const u = new URL(abs); if (u.hostname === location.hostname && (u.pathname + u.search) !== (location.pathname + location.search)) location.assign(u.pathname + u.search + u.hash); } catch {}
  }

  let token = null, busy = false;
  async function sendToken() {
    if (!token || busy) return;
    const s = await session(); if (!s) return;
    if (ls.get(DONE) === s.uid + "|" + token) return;
    busy = true;
    try {
      let ver = null; const A = plugin("App"); if (A && A.getInfo) { try { const i = await A.getInfo(); ver = i && (i.version + " (" + i.build + ")"); } catch {} }
      await rpc("push_device_register", { p_token: token, p_platform: (cap().getPlatform && cap().getPlatform() === "ios") ? "ios" : "android", p_app_version: ver, p_locale: lang(), p_device_name: null });
      ls.set(DONE, s.uid + "|" + token);
      status("on");
    } catch { /* retried on the next screen change */ } finally { busy = false; }
  }

  async function start() {
    if (!native()) return;
    const P = plugin("PushNotifications");
    if (!P) { status("app_update_needed"); return; }
    try {
      await P.createChannel({ id: "ride_alerts", name: es() ? "Alertas de viaje" : "Ride alerts",
        description: es() ? "Solicitudes y avisos de sus viajes" : "Ride requests and trip updates",
        importance: 5, visibility: 1, sound: "ride_alert", vibration: true, lights: true, lightColor: "#14B8A6" });
    } catch {}
    try {
      await P.addListener("registration", (t) => { token = t && t.value; sendToken(); });
      await P.addListener("registrationError", () => status("error"));
      await P.addListener("pushNotificationActionPerformed", (a) => { try { const d = (a && a.notification && a.notification.data) || {}; open(d.url || "/rides"); } catch {} });
      await P.addListener("pushNotificationReceived", () => { /* app is open: the in-app alert card already shows it */ });
    } catch {}
    const maybe = async () => {
      let p = null; try { p = (await P.checkPermissions()).receive; } catch { return; }
      if (p === "granted") { try { await P.register(); } catch {} return; }
      if (p === "denied") { status("blocked"); return; }
      // ask once, when a signed-in member is on a ride screen (the moment alerts matter)
      if (ls.get(ASKED) || location.pathname.indexOf("/rides") !== 0 || !(await session())) return;
      ls.set(ASKED, String(Date.now()));
      try { p = (await P.requestPermissions()).receive; } catch { return; }
      if (p === "granted") { try { await P.register(); } catch {} } else status("blocked");
    };
    maybe();
    // re-check when the member moves between screens or signs in as someone else
    let last = location.pathname;
    setInterval(() => { if (location.pathname !== last) { last = location.pathname; maybe(); } sendToken(); }, 4000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { maybe(); sendToken(); } });
  }
  window.owNativePushAsk = async () => { try { localStorage.removeItem(ASKED); } catch {} const P = plugin("PushNotifications"); if (!P) return "app_update_needed"; try { const p = (await P.requestPermissions()).receive; if (p === "granted") await P.register(); return p; } catch { return "error"; } };
  start();
})();
