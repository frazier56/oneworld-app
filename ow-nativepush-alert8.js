// push1 (21 Dec 2026), alert5, alert7 (22 Dec 2026): alerts on the phone's own notifications, from the INSTALLED app.
// The Android app is a shell over the live site and an Android WebView cannot receive web push, so the installed app
// uses Firebase Cloud Messaging. Older installed apps without the push plugin, and every browser: this does nothing.
// alert7:
//  (a) heals: the phone is registered again on every open, every return to the app and every 6 hours, whatever this page
//      remembers, so a phone marked off by the server (or by an earlier sign-out) comes back by itself;
//  (b) a session that is missing for a moment is not a sign-out. Only a session still missing after 8 seconds is
//      (or the page closing while it is missing). An admin's "view as" never moves the phone to the member being viewed;
//  (c) the chosen sound: on Android it belongs to the channel, so the channel for the chosen sound is created here;
//  (d) an alert that arrives while the app is open becomes the in-app card, never a second phone notification.
// Sign-in code is not touched.
(() => {
  if (window.__owNativePush1) return; window.__owNativePush1 = true; window.__owNativePush5 = true; window.__owNativePush7 = true;
  const URL0 = "https://wseblryyqxawvbjmylbo.supabase.co";
  const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzZWJscnl5cXhhd3Ziam15bGJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NDU4NjksImV4cCI6MjA5MzUyMTg2OX0.y2yfMwSC_eh_jzI5eXsp6qD5zkl0OICtESV070EhRQM";
  const SKEY = "sb-wseblryyqxawvbjmylbo-auth-token";
  const ASKED = "ow_np_asked";
  const DONE = "ow_np_registered"; // "<uid>|<token>": which member this phone was last registered for
  const LEFT = "ow_np_left";         // the page closed during a sign-out: check on the next open that the phone was turned off
  const NEW_APP = 28;              // Android 1.3.5 (28): carries the four new sounds and the silent pop-up channel
  const GONE_MS = 8000, AGAIN_MS = 6 * 36e5, RESUME_MS = 30000;
  const cap = () => { try { return window.Capacitor || null; } catch { return null; } };
  const native = () => { try { const c = cap(); return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch { return false; } };
  const plugin = (n) => { try { const c = cap(); return c && c.isPluginAvailable && c.isPluginAvailable(n) ? c.Plugins[n] : null; } catch { return null; } };
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
  const status = (s) => { try { window.owNativePush = { state: s, at: Date.now() }; window.dispatchEvent(new CustomEvent("ow:native-push", { detail: s })); } catch {} };
  /* alert8: an admin's own id is kept under this key too; only a different id means acting as someone else */
  const viewAs = () => { try { var k = sessionStorage.getItem("ow_real_admin_id"); if (!k) return false; var t = JSON.parse(localStorage.getItem("sb-wseblryyqxawvbjmylbo-auth-token") || "null"); return !(t && t.user && t.user.id === k); } catch { return true; } };
  const lang = () => String(document.documentElement.lang || navigator.language || "es-CO");
  const es = () => lang().toLowerCase().startsWith("es");

  async function session() {
    let raw = ls.get(SKEY);
    if (!raw) { const P = plugin("Preferences"); if (P) { try { raw = (await P.get({ key: SKEY })).value; } catch {} } }
    try { const j = JSON.parse(raw || "null"); if (j && j.access_token && j.user && j.user.id) return { token: j.access_token, uid: j.user.id }; } catch {}
    return null;
  }
  const call = (name, body, s, keep) => fetch(URL0 + "/rest/v1/rpc/" + name, { method: "POST", keepalive: !!keep, headers: { apikey: ANON, Authorization: "Bearer " + s.token, "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => { if (!r.ok) throw new Error("rpc_" + r.status); });

  function open(url) {
    if (!url) return;
    const abs = /^https?:/i.test(url) ? url : "https://app.oneworldlabs.ai" + (url.charAt(0) === "/" ? url : "/" + url);
    try { if (typeof window.owDeepLinkGo === "function" && window.owDeepLinkGo(abs)) return; } catch {}
    try { const u = new URL(abs); if (u.hostname === location.hostname && (u.pathname + u.search) !== (location.pathname + location.search)) location.assign(u.pathname + u.search + u.hash); } catch {}
  }

  // ---------- app version ----------
  let ver = null, build = 0;
  async function version() {
    if (ver) return ver;
    const A = plugin("App"); if (A && A.getInfo) { try { const i = await A.getInfo(); if (i) { ver = i.version + " (" + i.build + ")"; build = Number(i.build) || 0; } } catch {} }
    return ver;
  }

  // ---------- channels ----------
  const NAMES = { sunrise: ["Sunrise", "Amanecer"], marimba: ["Marimba", "Marimba"], bell: ["Bell", "Campana"], drops: ["Drops", "Gotas"], pulse: ["Pulse", "Pulso"] };
  /* Must match channelFor() in the ride-alert-push function. */
  function owAlertChannel(p, b) {
    const nv = p.vib === false ? "_nv" : "", neu = b >= NEW_APP;
    if (p.mute) return neu ? "ow_silent" + nv : "ow_quiet";
    return neu && p.chime && p.chime !== "sunrise" && NAMES[p.chime] ? "ow_" + p.chime + nv : "ride_alerts" + nv;
  }
  const ALL = ["ride_alerts_nv", "ow_quiet", "ow_silent", "ow_silent_nv"].concat(...["marimba", "bell", "drops", "pulse"].map((k) => ["ow_" + k, "ow_" + k + "_nv"]));
  const pref = () => { try { return (window.owAlertPref && window.owAlertPref()) || {}; } catch { return {}; } };
  let chanRun = Promise.resolve();
  function channels() { chanRun = chanRun.then(channels_, channels_); return chanRun; }
  async function channels_() {
    const P = plugin("PushNotifications"); if (!P || !P.createChannel) return;
    await version();
    const p = pref(), id = owAlertChannel(p, build), vib = p.vib !== false, S = plugin("OwSettings");
    const text = es() ? "Viajes, mensajes, reservas y otros avisos" : "Rides, messages, bookings and other notices";
    const make = (cid, name, sound, v, imp) => P.createChannel({ id: cid, name, description: text, importance: imp, visibility: 1, ...(sound ? { sound } : {}), vibration: v, lights: true, lightColor: "#FFFFFF" });
    const word = es() ? "Alertas" : "Alerts";
    try { await make("ride_alerts", word, "ride_alert", true, 5); } catch {} // always there: Android falls back to it
    try {
      if (id === "ow_silent" || id === "ow_silent_nv") { if (S && S.silentChannel) await S.silentChannel({ id, name: word + (es() ? ": sin sonido" : ": no sound"), description: text, vibrate: vib }); }
      else if (id === "ow_quiet") await make(id, word + (es() ? ": en silencio" : ": silent"), null, false, 2);
      else if (id === "ride_alerts_nv") await make(id, word + (es() ? ": sin vibración" : ": no vibration"), "ride_alert", false, 5);
      else if (id !== "ride_alerts") await make(id, word + ": " + NAMES[p.chime][es() ? 1 : 0], "ow_" + p.chime, vib, 5);
    } catch {}
    // one choice at a time in the phone's own list
    try { const have = ((await P.listChannels()).channels || []).map((c) => c.id); for (const c of have) if (c !== id && ALL.includes(c)) await P.deleteChannel({ id: c }); } catch {}
  }

  // ---------- registering ----------
  let token = null, busy = false, sentFor = "", sentAt = 0, last = null, missingAt = 0;
  async function sendToken(force) {
    if (!token || busy || viewAs()) return;
    const s = await session(); if (!s) return;
    const key = s.uid + "|" + token;
    if (sentFor === key && !force && Date.now() - sentAt < AGAIN_MS) return;
    if (force && sentFor === key && Date.now() - sentAt < RESUME_MS) return;
    busy = true;
    try {
      const v = await version();
      await call("push_device_register", { p_token: token, p_platform: (cap().getPlatform && cap().getPlatform() === "ios") ? "ios" : "android", p_app_version: v, p_locale: lang(), p_device_name: null }, s);
      sentFor = key; sentAt = Date.now(); ls.set(DONE, key); ls.del(LEFT); status("on");
    } catch { /* tried again in 4 seconds */ } finally { busy = false; }
  }
  function forget(gone, keep) {
    const done = ls.get(DONE) || "", tok = done.indexOf(gone.uid + "|") === 0 ? done.slice(gone.uid.length + 1) : token;
    // cleared first: a page that closes half way must not leave a note saying "already registered"
    ls.del(DONE); sentFor = ""; missingAt = 0; last = null;
    if (tok) return call("push_device_unregister", { p_token: tok }, gone, keep).catch(() => {});
  }
  async function watch() {
    if (viewAs()) return;
    const s = await session();
    if (s) {
      missingAt = 0;
      if (last && last.uid !== s.uid) { const g = last; await forget(g); status("switched"); last = s; sendToken(); return; }
      last = s; return;
    }
    if (!last) return;
    if (!missingAt) { missingAt = Date.now(); return; }
    if (Date.now() - missingAt >= GONE_MS) { forget(last); status("signed_out"); }
  }

  async function start() {
    if (!native()) return;
    const P = plugin("PushNotifications");
    if (!P) { status("app_update_needed"); return; }
    await version();
    const on = async (n, f) => { try { await P.addListener(n, f); } catch {} };
    await on("registration", (t) => { token = t && t.value; sendToken(true); });
    await on("registrationError", () => { if (!token) status("error"); });
    await on("pushNotificationActionPerformed", (a) => { try { const d = (a && a.notification && a.notification.data) || {}; open(d.url || "/"); } catch {} });
    await on("pushNotificationReceived", (n) => {
      // the app is open: Android shows nothing by itself; the in-app card shows it (ride alerts already have theirs)
      try { const d = (n && n.data) || {}; if (d.kind && d.kind !== "ride") window.dispatchEvent(new CustomEvent("ow:alert-in", { detail: { id: d.id, title: n.title, body: n.body, url: d.url, kind: d.kind, tag: d.tag } })); } catch {}
    });
    let askedAt = 0;
    const maybe = async () => {
      let p = null; try { p = (await P.checkPermissions()).receive; } catch { return; }
      if (p === "granted") { askedAt = Date.now(); if (!(window.owNativePush && window.owNativePush.state === "on")) status("granted"); try { await P.register(); } catch {} return; }
      status(p === "denied" ? "blocked" : "ask"); // the alerts card asks, after explaining why
    };
    last = await session();
    channels(); maybe();
    /* signed out and the page closed before the server heard it: drop this phone's address itself (no sign-in needed) */
    if (!last && (ls.get(DONE) || ls.get(LEFT))) setTimeout(async () => { if (viewAs() || await session() || !(ls.get(DONE) || ls.get(LEFT))) return; try { await P.unregister(); } catch {} ls.del(DONE); ls.del(LEFT); token = null; sentFor = ""; }, GONE_MS + 2000);
    window.addEventListener("ow:alert-pref", () => channels());
    let path = location.pathname;
    setInterval(() => {
      if (location.pathname !== path) { path = location.pathname; if (!token) maybe(); }
      else if (!token && askedAt && Date.now() - askedAt > 15000) maybe(); // no token came back: ask again
      sendToken();
    }, 4000);
    setInterval(watch, 1500);
    const back = () => { if (document.visibilityState !== "visible") return; maybe(); sendToken(true); };
    document.addEventListener("visibilitychange", back);
    const A = plugin("App"); if (A && A.addListener) { try { A.addListener("resume", back); } catch {} }
    window.addEventListener("pagehide", () => { if (missingAt && last && !viewAs()) { ls.set(LEFT, "1"); forget(last, true); } });
  }

  // ---------- for Settings ----------
  /** {granted, popup: true|false|null (unknown), canOpen, build} */
  window.owNativeStatus = async () => {
    const P = plugin("PushNotifications"), S = plugin("OwSettings"), r = { granted: false, popup: null, canOpen: !!(S && S.openNotifications), build: 0 };
    if (!P) return r;
    await version(); r.build = build;
    try { r.granted = (await P.checkPermissions()).receive === "granted"; } catch {}
    if (!r.granted) return r;
    await chanRun.catch(() => {});
    const id = owAlertChannel(pref(), build);
    try {
      if (S && S.status) { const x = await S.status({ id }); if (x && x.enabled === false) r.granted = false; if (x && typeof x.popup === "boolean") r.popup = x.popup; }
      else { const c = ((await P.listChannels()).channels || []).find((k) => k.id === id); if (c) r.popup = Number(c.importance) >= 4; }
    } catch {}
    return r;
  };
  window.owNativeOpen = (channel) => { const S = plugin("OwSettings"); try { return S ? Promise.resolve(S.openNotifications(channel ? { id: owAlertChannel(pref(), build) } : {})).catch(() => {}) : Promise.resolve(); } catch { return Promise.resolve(); } };
  window.owNativePushAsk = async () => { ls.set(ASKED, String(Date.now())); const P = plugin("PushNotifications"); if (!P) { status("app_update_needed"); return "app_update_needed"; } try { const p = (await P.requestPermissions()).receive; if (p === "granted") { await P.register(); status("on"); } else status("blocked"); return p; } catch { return "error"; } };
  start();
})();
