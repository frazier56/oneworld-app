/* OneRide alerts layer (alert1; alert4: no card on the same ride screen, ride alerts marked read in the bell inbox, longer vibration, chime file, pill buttons, two-line body). Self-contained: in-app ride alerts with vibration and a short sound,
   the "turn on alerts" prompt, phone registration for push, a mute switch and rider quick replies.
   Reads only the signed-in person's own alerts. Changes nothing in the app's own screens. */
(function () {
  if (window.__owAlerts1) return; window.__owAlerts1 = true; window.__owAlerts4 = true; window.__owAlerts5 = true;
  var URL0 = "https://wseblryyqxawvbjmylbo.supabase.co";
  var PLAY = "https://play.google.com/store/apps/details?id=ai.oneworldlabs.app";
  var ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzZWJscnl5cXhhd3Ziam15bGJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NDU4NjksImV4cCI6MjA5MzUyMTg2OX0.y2yfMwSC_eh_jzI5eXsp6qD5zkl0OICtESV070EhRQM";
  var SKEY = "sb-wseblryyqxawvbjmylbo-auth-token";
  var T = window.__owAlertsTest || null; // test hook only; never set in production
  var LS = window.localStorage;
  function es() { var l = (document.documentElement.lang || navigator.language || "en").toLowerCase(); return l.indexOf("es") === 0; }
  function tx(en, sp) { return es() ? sp : en; }
  function side(t) { var p = String(t || "").split(" \u00b7 "); return p.length === 2 ? (es() ? p[1] : p[0]) : String(t || ""); }
  function get(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function sess() {
    if (T) return T.session;
    try { var j = JSON.parse(get(SKEY) || "null"); if (j && j.access_token && j.user && j.user.id) return { token: j.access_token, uid: j.user.id }; } catch (e) {}
    return null;
  }
  function api(path, opt) {
    if (T) return T.api(path, opt);
    var s = sess(); if (!s) return Promise.reject(new Error("signed_out"));
    opt = opt || {};
    return fetch(URL0 + path, { method: opt.method || "GET", headers: { apikey: ANON, Authorization: "Bearer " + s.token, "Content-Type": "application/json" }, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw new Error((j && j.message) || "failed"); return j; }); });
  }
  function muted() { return get("ow_alert_mute") === "1"; }
  function go(url) { try { history.pushState({}, "", url); window.dispatchEvent(new PopStateEvent("popstate")); } catch (e) { location.href = url; } }

  // ---------- styles ----------
  var css = document.createElement("style");
  css.textContent =
    "#owal-wrap{position:fixed;left:0;right:0;top:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 10px 0;pointer-events:none;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    ".owal-card{pointer-events:auto;box-sizing:border-box;width:100%;max-width:430px;background:#000;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:26px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.38);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);animation:owal-in .22s ease-out}" +
    "@keyframes owal-in{from{transform:translateY(-14px);opacity:0}to{transform:none;opacity:1}}" +
    ".owal-top{display:flex;align-items:flex-start;gap:10px}.owal-dot{flex:0 0 auto;width:10px;height:10px;border-radius:50%;background:#fff;margin-top:6px}" +
    ".owal-main{flex:1 1 auto;min-width:0;cursor:pointer}.owal-t{font-size:16px;font-weight:700;line-height:1.25}" +
    ".owal-b{font-size:14px;line-height:1.35;color:#C9D1DC;margin-top:3px;max-height:2.75em;overflow-y:auto;overflow-wrap:anywhere}.owal-l{display:block;white-space:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none}.owal-l::-webkit-scrollbar{display:none}.owal-b.owal-two{max-height:none;overflow:visible}" +
    ".owal-x{flex:0 0 auto;background:none;border:0;color:#9AA4B2;font-size:22px;line-height:1;padding:2px 4px;cursor:pointer}" +
    ".owal-row{display:flex;gap:8px;margin-top:10px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.owal-row::-webkit-scrollbar{display:none}" +
    ".owal-chip{flex:0 0 auto;white-space:nowrap;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);color:#fff;font-size:14px;font-weight:600;padding:9px 13px;cursor:pointer}" +
    ".owal-chip.owal-warn{border-color:rgba(248,113,113,.6);background:rgba(248,113,113,.12);color:#FECACA}" +
    ".owal-btn{border-radius:999px;border:0;background:#fff;color:#000;font-size:15px;font-weight:700;padding:11px 20px;cursor:pointer;white-space:nowrap}" +
    ".owal-ghost{border-radius:999px;border:1px solid rgba(255,255,255,.45);background:none;color:#fff;font-size:15px;font-weight:600;padding:11px 20px;cursor:pointer;white-space:nowrap}" +
    ".owal-note{font-size:13px;color:#9AA4B2;margin-top:8px}" +
    "#owal-set{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:2147482000;display:flex;justify-content:center;pointer-events:none;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    "#owal-set .owal-card{border-color:rgba(255,255,255,.16)}" +
    /* steps2: the turn-on prompt sits above the tab bar, so it never covers a page title or the steps header. */
    "#owal-ask{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:2147482500;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}#owal-ask .owal-card{max-height:calc(100vh - 230px);overflow-y:auto;-webkit-overflow-scrolling:touch}" +
    /* prompt1: a permission card shows its whole message (it was cut to two lines mid-sentence). */
    "#owal-ask .owal-b{max-height:none;overflow:visible}" +
    /* drv1 (Lee, 22 Dec 2026): white pill with black text on pure black, no teal, the buttons centred as a pair. */
    "#owal-ask .owal-dot{display:none}#owal-ask .owal-row>:first-child,#owal-set .owal-row>:first-child{margin-left:auto}#owal-ask .owal-row>:last-child,#owal-set .owal-row>:last-child{margin-right:auto}";
  document.head.appendChild(css);
  var wrap = document.createElement("div"); wrap.id = "owal-wrap"; wrap.setAttribute("aria-live", "polite");
  function mount() { if (!wrap.parentNode && document.body) document.body.appendChild(wrap); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---------- sound + vibration ----------
  var actx = null;
  function unlock() { try { if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } if (actx && actx.state === "suspended") actx.resume(); } catch (e) {} }
  window.addEventListener("pointerdown", unlock, { passive: true });
  /* alert4: the chime is a small file made for One World (three rising notes, about one second, no outside audio).
     It is decoded once into the audio context unlocked by the first tap; the old two beeps stay as the fallback. */
  var chime = null, chimeLoading = false;
  function loadChime() {
    if (chime || chimeLoading || !actx || !window.fetch) return; chimeLoading = true;
    fetch("/ow-ride-chime.mp3").then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      return new Promise(function (ok, no) { var p = actx.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
    }).then(function (buf) { chime = buf; }).catch(function () { chimeLoading = false; });
  }
  window.addEventListener("pointerdown", function () { setTimeout(loadChime, 0); }, { passive: true });
  function buzz() {
    if (muted()) return;
    /* about twice as long as before: two long pulses */
    try { if (navigator.vibrate) navigator.vibrate([450, 180, 450]); } catch (e) {}
    try {
      if (!actx || actx.state !== "running") return;
      if (chime) { var src = actx.createBufferSource(), g0 = actx.createGain(); g0.gain.value = 0.9; src.buffer = chime; src.connect(g0); g0.connect(actx.destination); src.start(); return; }
      loadChime();
      [0, 0.18].forEach(function (off, i) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = "sine"; o.frequency.value = i ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, actx.currentTime + off); g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + off + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + off + 0.16);
        o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + off); o.stop(actx.currentTime + off + 0.18);
      });
    } catch (e) {}
  }

  // ---------- cards ----------
  /* alert4: never more than two lines. "Ride request \u00b7 As soon as possible \u00b7 <address>" becomes line 1 = what and when,
     line 2 = the place, each scrolling sideways when it does not fit (Lee's rule: no cut-off with dots). Plain sentences keep
     wrapping but stop at two lines and scroll inside the card. */
  /* alert4: the request text is written in the rider's language; show its fixed words in the reader's language. */
  function owRB(t,es){var P=[["Ride request","Solicitud de viaje"],["Return ride request","Solicitud de viaje de regreso"],["As soon as possible","Lo antes posible"]];return String(t||"").split(" \u00b7 ").map(function(x){for(var i=0;i<P.length;i++){if(x===P[i][0]||x===P[i][1])return es?P[i][1]:P[i][0]}var m=/^(\d+) (stops|paradas)$/.exec(x);if(m)return m[1]+(es?" paradas":" stops");m=/^(Round trip total|Total ida y vuelta) (.*)$/.exec(x);if(m)return (es?"Total ida y vuelta ":"Round trip total ")+m[2];return x}).join(" \u00b7 ")}
  function bodyEl(t) {
    t = owRB(t, es());
    var parts = String(t).split(" \u00b7 ");
    if (parts.length < 3) return el("div", "owal-b", t);
    var b = el("div", "owal-b owal-two");
    b.appendChild(el("span", "owal-l", parts.slice(0, 2).join(" \u00b7 ")));
    b.appendChild(el("span", "owal-l", parts.slice(2).join(" \u00b7 ")));
    return b;
  }
  function card(opts) {
    mount();
    var c = el("div", "owal-card"); c.setAttribute("role", "status");
    var top = el("div", "owal-top"); top.appendChild(el("span", "owal-dot"));
    var main = el("div", "owal-main"); main.appendChild(el("div", "owal-t", opts.title)); if (opts.body) main.appendChild(bodyEl(opts.body));
    if (opts.onOpen) main.addEventListener("click", function () { close(); opts.onOpen(); });
    top.appendChild(main);
    var x = el("button", "owal-x", "\u00d7"); x.setAttribute("aria-label", tx("Close", "Cerrar")); x.addEventListener("click", function () { close(); if (opts.onClose) opts.onClose(); }); top.appendChild(x);
    c.appendChild(top);
    var row = null, note = null;
    function close() { if (c.parentNode) c.parentNode.removeChild(c); }
    var h = { el: c, close: close,
      buttons: function (list) { if (!row) { row = el("div", "owal-row"); c.appendChild(row); } row.textContent = ""; list.forEach(function (b) { var e = el("button", b.cls || "owal-chip", b.label); e.addEventListener("click", function () { b.on(e, h); }); row.appendChild(e); }); return h; },
      note: function (t) { if (!note) { note = el("div", "owal-note"); c.appendChild(note); } note.textContent = t; return h; } };
    (opts.into || wrap).appendChild(c);
    while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
    if (opts.ttl) setTimeout(close, opts.ttl);
    return h;
  }

  var RIDER_REPLY_ON = { ride_on_the_way: 1, ride_near_5: 1, ride_near_2: 1, ride_arrived: 1, ride_waiting_2: 1 };
  function rideId(n) { var m = /\/rides\/r\/([0-9a-f-]{36})/i.exec(n.action_url || ""); return m ? m[1] : (n.metadata && n.metadata.ride_request_id) || null; }
  /* alert4: the bell inbox reads the same notifications. Opening the ride from the card, or simply being on that
     ride's screen, marks it read there, so the bell count matches what the person has already seen. */
  function markRead(ids) {
    ids = (ids || []).filter(Boolean); var s = sess(); if (!ids.length || !s) return;
    api("/rest/v1/notifications?user_id=eq." + s.uid + "&read_at=is.null&id=in.(" + ids.join(",") + ")", { method: "PATCH", body: { read_at: new Date().toISOString() } })
      .then(function () { try { window.dispatchEvent(new Event("ow-notifications-changed")); } catch (e) {} }).catch(function () {});
  }
  function onRideNow(n) {
    var rid = rideId(n); if (!rid) return false;
    var m = /^\/rides\/r\/([0-9a-f-]{36})/i.exec(location.pathname);
    return !!(m && m[1].toLowerCase() === String(rid).toLowerCase() && document.visibilityState === "visible");
  }
  var DUP_MS = 30000, recent = {};
  function normT(v) { try { return (typeof v === "string" ? v : JSON.stringify(v || "")).toLowerCase().replace(/\s+/g, " ").trim(); } catch (e) { return ""; } }
  function semKey(n) { return [String(rideId(n) || "").toLowerCase(), n.type || "", normT(n.title), normT(n.body)].join("|"); }
  function showAlert(n) {
    /* alert4: already looking at this ride, so the screen itself shows the change. No card, no sound. */
    if (onRideNow(n)) { markRead([n.id]); return; }
    /* alert6 (Max HOLD 21 Dec): two notification ids carrying the same ride, type, title and body inside 30 s
       were two cards and two buzzes. Same content inside the window now shows once; the repeat id is still
       acked by poll() and marked read here so the bell matches. */
    var dk = semKey(n), now = Date.now();
    Object.keys(recent).forEach(function (k) { if (now - recent[k] > DUP_MS) delete recent[k]; });
    if (recent[dk]) { markRead([n.id]); return; }
    recent[dk] = now;
    var url = n.action_url || "/rides", rid = rideId(n);
    var open = function () { markRead([n.id]); go(url); };
    var h = card({ title: side(n.title), body: side(n.body), ttl: n.type === "ride_request" ? 120000 : 45000, onOpen: open });
    if (n.type === "ride_request") {
      h.buttons([{ label: tx("Open request", "Abrir solicitud"), cls: "owal-btn", on: function () { h.close(); open(); } }]);
    } else if (RIDER_REPLY_ON[n.type] && rid) {
      var send = function (code) { return function (btn) {
        btn.disabled = true;
        api("/rest/v1/rpc/ride_rider_quick_reply", { method: "POST", body: { p_request: rid, p_code: code } }).then(function (r) {
          if (r && r.ok) { h.buttons([]); h.note(tx("Sent to your driver.", "Mensaje enviado.")); setTimeout(h.close, 2500); }
          else { btn.disabled = false; h.note(r && r.reason === "slow_down" ? tx("Too many messages. Wait a moment.", "Muchos mensajes. Espere un momento.") : tx("This ride is no longer waiting for pickup.", "Este viaje ya no está esperando recogida.")); }
        }).catch(function () { btn.disabled = false; h.note(tx("Could not send. Try again.", "No se pudo enviar. Intente de nuevo.")); });
      }; };
      h.buttons([
        { label: tx("I'll be right there", "Ya voy"), on: send("coming") },
        { label: tx("I'm here", "Ya estoy aquí"), on: send("here") },
        { label: tx("Give me 2 minutes", "Deme 2 minutos"), on: send("wait2") },
        { label: tx("Give me 5 minutes", "Deme 5 minutos"), on: send("wait5") },
        { label: tx("Sorry, I have to cancel", "Lo siento, debo cancelar"), cls: "owal-chip owal-warn", on: function () { h.close(); markRead([n.id]); go(url + (url.indexOf("?") < 0 ? "?" : "&") + "owcancel=1"); } }
      ]);
    }
    buzz();
  }

  // ---------- polling the person's own ride alerts ----------
  var since = new Date(Date.now() - 20000).toISOString(), seen = {}, busy = false, timer = null;
  function poll() {
    if (busy || !sess()) return; busy = true;
    api("/rest/v1/notifications?select=id,type,title,body,action_url,metadata,created_at&type=like.ride_*&created_at=gt." + encodeURIComponent(since) + "&order=created_at.asc&limit=10")
      .then(function (rows) {
        var ids = [];
        (rows || []).forEach(function (n) { if (seen[n.id]) return; seen[n.id] = 1; if (n.created_at > since) since = n.created_at; ids.push(n.id); showAlert(n); });
        if (ids.length) api("/rest/v1/rpc/ride_alert_ack", { method: "POST", body: { p_ids: ids } }).catch(function () {});
      }).catch(function () {}).then(function () { busy = false; });
  }
  function schedule() { clearInterval(timer); timer = setInterval(poll, document.visibilityState === "visible" ? 8000 : 30000); }
  document.addEventListener("visibilitychange", function () { schedule(); if (document.visibilityState === "visible") poll(); });

  // ---------- turning alerts on ----------
  /* alert5: inside the installed app (Capacitor) the phone's own permission is asked through the push plugin
     (window.owNativePushAsk from the native push module), never through the browser API, which the app's WebView lacks. */
  function inApp() { if (T && "native" in T) return !!T.native; try { var c = window.Capacitor; return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } }
  function npState() { if (T && "npState" in T) return T.npState; try { return window.owNativePush && window.owNativePush.state; } catch (e) { return null; } }
  function hasPush() { if (inApp()) return npState() !== "app_update_needed"; return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function perm() {
    if (inApp()) { var n = npState(); return n === "on" ? "granted" : n === "blocked" ? "denied" : "default"; }
    return T && T.permission ? T.permission : ("Notification" in window ? Notification.permission : "unsupported");
  }
  function iosBrowserTab() { var ua = navigator.userAgent || ""; return /iPhone|iPad|iPod/.test(ua) && !(navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)); }
  function b64(s) { var p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function ab(buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function register() {
    if (inApp()) return Promise.resolve(npState() === "on"); /* the native module registers the phone itself */
    if (!hasPush() || perm() !== "granted" || !sess()) return Promise.resolve(false);
    return fetch(URL0 + "/functions/v1/ride-alert-push").then(function (r) { return r.json(); }).then(function (k) {
      if (!k || !k.publicKey) return false;
      return navigator.serviceWorker.register("/ow-push-sw.js", { scope: "/" }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) { return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.publicKey) }); });
      }).then(function (sub) {
        var j = sub.toJSON();
        return api("/rest/v1/rpc/web_push_subscribe", { method: "POST", body: { p_endpoint: sub.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_user_agent: (navigator.userAgent || "").slice(0, 200), p_locale: es() ? "es-CO" : "en" } }).then(function () { set("ow_alert_reg", String(Date.now())); return true; });
      });
    }).catch(function () { return false; });
  }
  var asking = null, askBox = null, askTick = 0;
  function askInto() {
    if (!askBox) { askBox = document.createElement("div"); askBox.id = "owal-ask"; askBox.setAttribute("aria-live", "polite"); }
    if (!askBox.parentNode && document.body) document.body.appendChild(askBox);
    askPlace();
    if (!askTick) askTick = setInterval(function () { if (!askBox || !askBox.children.length) { hideNudges(false); reserve(0); clearInterval(askTick); askTick = 0; return; } askPlace(); }, 400);
    return askBox;
  }
  /* Sits above the tab bar, and above the Settings status card or any app nudge already at the bottom, so two cards never overlap. */
  function askPlace() {
    if (!askBox) return;
    if (asking && asking.soft && appNudge()) { try { asking.close(); } catch (e) {} reserve(0); return; }
    /* prompt1: one prompt at a time. A blocked, update or iPhone card wins over the app's own notifications nudge,
       which is hidden while ours is open and comes back when ours closes. */
    hideNudges(!!(asking && !asking.soft && askBox.children.length));
    var top = window.innerHeight, list = [document.getElementById("owal-set")].concat([].slice.call(document.querySelectorAll("[data-ow-nudge]")));
    list.forEach(function (n) { if (!n || !n.offsetHeight) return; var r = n.getBoundingClientRect(); if (r.height && r.top > window.innerHeight * 0.3 && r.top < top) top = r.top; });
    var want = top < window.innerHeight ? Math.round(window.innerHeight - top + 8) + "px" : "";
    if (askBox.style.bottom !== want) askBox.style.bottom = want;
    /* prompt1: reserve room under the page so the last cards of a list can scroll above the prompt. */
    reserve(askBox.children.length ? askBox.offsetHeight : 0);
  }
  function hideNudges(on) {
    [].slice.call(document.querySelectorAll("[data-ow-nudge]")).forEach(function (n) {
      if (on) { if (n.style.display !== "none") { n.setAttribute("data-owal-hid", "1"); n.style.display = "none"; } }
      else if (n.getAttribute("data-owal-hid")) { n.removeAttribute("data-owal-hid"); n.style.display = ""; }
    });
  }
  /* The page scrolls inside the app's main column (its height is fixed), so the room is added to the bottom of main. */
  var resv = null, resvEl = null;
  function reserve(h) {
    var m = document.querySelector("main") || document.body; if (!m) return;
    if (resvEl && resvEl !== m) { resvEl.style.paddingBottom = resv; resv = null; resvEl = null; }
    if (h > 0) {
      if (resv === null) { resv = m.style.paddingBottom || ""; resvEl = m; m.style.paddingBottom = ""; m.__owBase = parseFloat(getComputedStyle(m).paddingBottom) || 0; }
      var v = Math.round(m.__owBase + h + 16) + "px"; if (m.style.paddingBottom !== v) m.style.paddingBottom = v;
    } else if (resv !== null) { m.style.paddingBottom = resv; resv = null; resvEl = null; }
  }
  /* prompt1: the app's own notifications nudge also sits over the list, so the same room is kept while it is showing. */
  setInterval(function () {
    if (askBox && askBox.children.length) return;
    var n = null; try { n = document.querySelector('[data-ow-nudge]:not([data-owal-hid])'); } catch (e) {}
    reserve(n && n.offsetHeight ? n.offsetHeight : 0);
  }, 700);
  var nudgeWait = 0;
  function appNudge() { try { var n = document.querySelector('[data-ow-nudge="notifications"]'); return !!(n && n.offsetHeight); } catch (e) { return false; } }
  /* drv1: never over the driver setup steps. It waits until the application is sent, or the person leaves the page. */
  function inSetup() { return /^\/rides\/vehicle(\/|$)/.test(location.pathname) && !document.querySelector('[data-ow="ride-apply-sent"]'); }
  setInterval(function () {
    if (!/^\/rides\/vehicle(\/|$)/.test(location.pathname)) return;
    if (inSetup()) { if (asking) { try { asking.close(); } catch (e) {} asking = null; reserve(0); } } else askSheet(false);
  }, 2500);
  function askSheet(force) {
    if (asking || !sess() || (!force && inSetup())) return;
    var p = perm(), last = +(get("ow_alert_ask") || 0);
    if (p === "granted") { if (Date.now() - +(get("ow_alert_reg") || 0) > 864e5) register(); return; }
    if (!force && Date.now() - last < 3 * 864e5) return;
    /* alert2: one permission card, not two. The app's own notifications card asks for the same permission, so ours waits. */
    var hard = p === "denied" || (inApp() && npState() === "app_update_needed") || (!inApp() && iosBrowserTab() && !hasPush());
    if (!force && !hard && appNudge()) { clearTimeout(nudgeWait); nudgeWait = setTimeout(function () { if (location.pathname.indexOf("/rides") === 0) askSheet(false); }, 6000); return; }
    var done = function () { set("ow_alert_ask", String(Date.now())); asking = null; };
    if (inApp() && npState() === "app_update_needed") {
      asking = card({ into: askInto(), title: tx("Update One World to get ride alerts", "Actualice One World para recibir alertas de viaje"), body: tx("This version of the app can't show alerts on your phone outside the app. Update it in Google Play.", "Esta versión de la aplicación no puede mostrar alertas en su celular fuera de la aplicación. Actualícela en Google Play."), onClose: done });
      asking.buttons([{ label: tx("Open Google Play", "Abrir Google Play"), cls: "owal-btn", on: function (b, h) { h.close(); done(); try { if (T && T.openUrl) T.openUrl(PLAY); else location.href = PLAY; } catch (e) {} } },
        { label: tx("Not now", "Ahora no"), cls: "owal-ghost", on: function (b, h) { h.close(); done(); } }]); return;
    }
    if (!inApp() && iosBrowserTab() && !hasPush()) {
      asking = card({ into: askInto(), title: tx("Get ride alerts on this iPhone", "Reciba alertas de viaje en este iPhone"), body: tx("Tap Share, then Add to Home Screen. Open One World from the new icon and turn on alerts.", "Toque Compartir y luego Agregar a inicio. Abra One World desde el ícono nuevo y active las alertas."), onClose: done });
      asking.buttons([{ label: tx("OK", "Listo"), cls: "owal-btn", on: function (b, h) { h.close(); done(); } }]); return;
    }
    if (p === "unsupported" || !hasPush()) return;
    if (p === "denied") {
      asking = card({ into: askInto(), title: tx("Ride alerts are blocked", "Las alertas de viaje están bloqueadas"), body: inApp() ? tx("Open your phone's Settings, then Apps, One World, Notifications, and allow them.", "Abra Ajustes en su celular, luego Aplicaciones, One World, Notificaciones, y permítalas.") : tx("Tap the lock next to the web address, then set Notifications to Allow.", "Toque el candado junto a la dirección web y ponga Notificaciones en Permitir."), onClose: done });
      asking.buttons([{ label: tx("OK", "Listo"), cls: "owal-btn", on: function (b, h) { h.close(); done(); } }]); return;
    }
    asking = card({ into: askInto(), title: tx("Turn on ride alerts", "Active las alertas de viaje"), body: tx("Know the moment a ride is requested, accepted, on the way or waiting. Your phone will ask you to allow it.", "Entérese al instante cuando pidan, acepten, vaya en camino o esté esperando un viaje. Su celular le pedirá permiso."), onClose: done });
    asking.soft = !force;
    asking.buttons([
      { label: tx("Turn on alerts", "Activar alertas"), cls: "owal-btn", on: function (b, h) {
          var q; try { q = inApp() ? (typeof window.owNativePushAsk === "function" ? window.owNativePushAsk() : Promise.resolve("app_update_needed")) : (T && T.request ? T.request() : Notification.requestPermission()); } catch (e) { q = Promise.resolve("default"); }
          Promise.resolve(q).then(function (res) { h.close(); done();
            if (res === "granted") register().then(function () { card({ title: tx("Ride alerts are on", "Las alertas de viaje están activas"), ttl: 3500 }); });
          }); } },
      { label: tx("Not now", "Ahora no"), cls: "owal-ghost", on: function (b, h) { h.close(); done(); } }
    ]);
  }

  // ---------- alert status on Settings ----------
  var setBox = null;
  function settingsCard() {
    var on = location.pathname === "/settings" && !!sess();
    if (!on) { if (setBox && setBox.parentNode) setBox.parentNode.removeChild(setBox); setBox = null; return; }
    if (setBox) return;
    setBox = document.createElement("div"); setBox.id = "owal-set"; document.body.appendChild(setBox);
    var draw = function () {
      setBox.textContent = "";
      var p = perm(), state = p === "granted" ? tx("On", "Activas") : p === "denied" ? tx("Blocked on this phone", "Bloqueadas en este celular") : tx("Off", "Apagadas");
      var h = card({ into: setBox, title: tx("Ride alerts: ", "Alertas de viaje: ") + state, body: muted() ? tx("Sound and vibration are off.", "Sonido y vibración apagados.") : tx("Sound and vibration are on.", "Sonido y vibración activos."), onClose: function () { set("ow_alert_sethide", String(Date.now())); } });
      var list = [{ label: muted() ? tx("Sound on", "Activar sonido") : tx("Mute", "Silenciar"), cls: "owal-ghost", on: function () { set("ow_alert_mute", muted() ? "0" : "1"); draw(); } }];
      if (p !== "granted") list.unshift({ label: tx("Turn on alerts", "Activar alertas"), cls: "owal-btn", on: function () { askSheet(true); } });
      else list.push({ label: tx("Test alert", "Probar alerta"), cls: "owal-ghost", on: function () { card({ title: tx("This is how a ride alert looks", "Así se ve una alerta de viaje"), ttl: 4000 }); buzz(); } });
      h.buttons(list);
    };
    if (Date.now() - +(get("ow_alert_sethide") || 0) < 600000) { setBox.parentNode.removeChild(setBox); setBox = null; return; }
    draw();
  }

  // ---------- route watch ----------
  var lastPath = "";
  function tickRoute() {
    if (location.pathname === lastPath) return; lastPath = location.pathname;
    settingsCard();
    var rm = /^\/rides\/r\/([0-9a-f-]{36})/i.exec(lastPath), s0 = sess();
    if (rm && s0) api("/rest/v1/notifications?user_id=eq." + s0.uid + "&read_at=is.null&type=like.ride_*&action_url=eq." + encodeURIComponent("/rides/r/" + rm[1]), { method: "PATCH", body: { read_at: new Date().toISOString() } })
      .then(function () { try { window.dispatchEvent(new Event("ow-notifications-changed")); } catch (e) {} }).catch(function () {});
    if (lastPath.indexOf("/rides") === 0) setTimeout(function () { if (location.pathname.indexOf("/rides") === 0) askSheet(false); }, 2500);
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.owAlertOpen) go(e.data.owAlertOpen); });
  window.__owAlertsShow = T ? showAlert : undefined; if (T) T.chimeReady = function () { return !!chime; };
  /* alert5: when the member signs out (or another member signs in) on this browser, turn off this browser's push for the
     member who left, so their alerts stop reaching a phone they no longer use. Reads the stored session only; the
     sign-in code is not touched. Uses the departing member's last access token, still valid for its remaining minutes. */
  var lastS = null;
  function watchSignOut() {
    var s = sess();
    if (lastS && (!s || s.uid !== lastS.uid)) {
      var gone = lastS;
      if (!inApp() && "serviceWorker" in navigator && !T) {
        navigator.serviceWorker.getRegistration("/").then(function (reg) { return reg && reg.pushManager.getSubscription(); }).then(function (sub) {
          if (!sub) return;
          return fetch(URL0 + "/rest/v1/rpc/web_push_unsubscribe", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + gone.token, "Content-Type": "application/json" }, body: JSON.stringify({ p_endpoint: sub.endpoint }) })
            .then(function () { if (!s) return sub.unsubscribe(); });
        }).catch(function () {});
      }
      if (T && T.onSignedOut) T.onSignedOut(gone);
      set("ow_alert_reg", "0");
    }
    lastS = s ? { uid: s.uid, token: s.token } : null;
  }
  function start() { mount(); schedule(); poll(); setInterval(tickRoute, 700); tickRoute(); watchSignOut(); setInterval(watchSignOut, 1500); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
