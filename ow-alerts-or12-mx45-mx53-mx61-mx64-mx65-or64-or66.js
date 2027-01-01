/* OneRide alerts layer (alert1; alert4: no card on the same ride screen, ride alerts marked read in the bell inbox, longer vibration, chime file, pill buttons, two-line body). Self-contained: in-app ride alerts with vibration and a short sound,
   the "turn on alerts" prompt, phone registration for push, a mute switch and rider quick replies.
   Reads only the signed-in person's own alerts. Changes nothing in the app's own screens. */
(function () {
  if (window.__owAlerts1) return; window.__owAlerts1 = true; window.__owAlerts4 = true; window.__owAlerts5 = true; window.__owAlerts7 = true;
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
  /* alert7: the sign-in is also kept in the site's cookie; without the local copy the person is still signed in */
  function ck() {
    try {
      var all = {}, k = encodeURIComponent(SKEY), out = "", i = 0;
      document.cookie.split("; ").forEach(function (c) { var e = c.indexOf("="); all[c.slice(0, e)] = c.slice(e + 1); });
      if (all[k]) return decodeURIComponent(all[k]);
      while (all[encodeURIComponent(SKEY + "." + i)] != null) { out += decodeURIComponent(all[encodeURIComponent(SKEY + "." + i)]); i++; }
      return out || null;
    } catch (e) { return null; }
  }
  function sess() {
    if (T) return T.session;
    try { var j = JSON.parse(get(SKEY) || ck() || "null"); if (j && j.access_token && j.user && j.user.id) return { token: j.access_token, uid: j.user.id }; } catch (e) {}
    return null;
  }
  function api(path, opt) {
    if (T) return T.api(path, opt);
    var s = sess(); if (!s) return Promise.reject(new Error("signed_out"));
    opt = opt || {};
    return fetch(URL0 + path, { method: opt.method || "GET", headers: Object.assign({ apikey: ANON, Authorization: "Bearer " + s.token, "Content-Type": "application/json" }, opt.prefer ? { Prefer: opt.prefer } : {}), body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) { var er = new Error((j && j.message) || "failed"); er.code = (j && j.code) || ""; er.status = r.status; throw er; } return j; }); });
  }
  // ---------- alert7: the member's sound ----------
  /* Saved on the member's account (notification_preferences) with a copy on this device, so it works offline and at once.
     "dirty" = changed here and not on the account yet; it is sent again until it is. */
  var CH = [["sunrise", "Sunrise", "Amanecer", "/ow-ride-chime.mp3"], ["marimba", "Marimba", "Marimba", "/ow-chime-marimba.mp3"], ["bell", "Bell", "Campana", "/ow-chime-bell.mp3"], ["drops", "Drops", "Gotas", "/ow-chime-drops.mp3"], ["pulse", "Pulse", "Pulso", "/ow-chime-pulse.mp3"]];
  function chOf(k) { for (var i = 0; i < CH.length; i++) if (CH[i][0] === k) return CH[i]; return CH[0]; }
  var PKEY = "ow_alert_pref", saving = false, prefVer = 0, loadedFor = "", okFor = "";
  function pref() {
    var s = sess(), p = null; try { p = JSON.parse(get(PKEY) || "null"); } catch (e) {}
    if (!p || (s && p.uid && p.uid !== s.uid)) p = { chime: "sunrise", vib: true, mute: !p && get("ow_alert_mute") === "1" };
    return { uid: p.uid || (s && s.uid) || "", chime: chOf(p.chime)[0], vib: p.vib !== false, mute: !!p.mute, dirty: !!p.dirty, rq: p.rq !== false, nr: p.nr !== false, of: p.of !== false, qs: hh(p.qs, 22), qe: hh(p.qe, 8), dk: p.dk || {} };
  }
  /* alert9: quiet hours are whole hours; -1 means off. "rq" = alert me for new ride requests. */
  function hh(v, d) { return typeof v === "number" && v >= -1 && v < 24 ? v : d; }
  function hOf(t) { return t == null ? -1 : hh(parseInt(String(t).slice(0, 2), 10), -1); }
  function hTo(h) { return h < 0 ? null : (h < 10 ? "0" : "") + h + ":00"; }
  function putPref(p) { set(PKEY, JSON.stringify(p)); set("ow_alert_mute", p.mute ? "1" : "0"); try { window.dispatchEvent(new Event("ow:alert-pref")); } catch (e) {} drawRow(); }
  window.owAlertPref = pref;
  /* the driver's card uses the same choice; "ready" only after the account answered */
  window.owAlertSet = function (ch) { setPref(ch); };
  window.owAlertReady = function () { var x = sess(); return !!(x && okFor === x.uid); };
  window.owAlertLoad = function () { loadPref(); };
  function tzName() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { return null; } }
  /* mx64 (Max, 26 Dec 2026, 7:51 a.m.): every choice is marked on its own (dk) and only marked choices go up. Nothing goes up before the account's own
     choices have come down; what was tapped meanwhile is kept and laid over them. Everything is tied to the member who was signed in when it started. */
  var FK = { chime: "chime", vib: "vib", mute: "mute", rq: "rq", nr: "nr", of: "of", qs: "q", qe: "q" }, touched = {}, failFor = "";
  function setPref(ch) { var p = pref(), s = sess(); if (!s) return; for (var k in ch) { p[k] = ch[k]; if (FK[k]) { p.dk[FK[k]] = 1; touched[FK[k]] = 1; } } p.uid = s.uid; p.dirty = true; prefVer++; putPref(p); savePref(); }
  function savePref() {
    var s = sess(), p = pref(), v = prefVer; if (!s || saving || !p.dirty || p.uid !== s.uid || okFor !== s.uid) return; saving = true;
    var b = { user_id: s.uid, alert_tz: tzName() }, d = p.dk;
    if (d.chime) b.alert_chime = p.chime; if (d.vib) b.alert_vibrate = p.vib; if (d.mute) b.alert_muted = p.mute;
    if (d.rq) b.ride_requests_alert = p.rq; if (d.nr) b.ride_near_alerts = p.nr; if (d.of) b.ride_off_asks_ok = p.of; if (d.q) { b.push_quiet_hours_start = hTo(p.qs); b.push_quiet_hours_end = hTo(p.qe); }
    api("/rest/v1/notification_preferences?on_conflict=user_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: b })
      .then(function () { saving = false; var n = sess(); if (!n || n.uid !== s.uid) return; if (v !== prefVer) return savePref(); var q = pref(); if (q.uid === s.uid) { q.dirty = false; q.dk = {}; putPref(q); } })
      .catch(function () { saving = false; drawRow(); });
  }
  function loadPref() {
    var s = sess(); if (!s || loadedFor === s.uid) return;
    loadedFor = s.uid; touched = {};
    api("/rest/v1/notification_preferences?select=alert_chime,alert_vibrate,alert_muted,alert_tz,ride_requests_alert,ride_near_alerts,ride_off_asks_ok,push_quiet_hours_start,push_quiet_hours_end&user_id=eq." + s.uid + "&limit=1").then(function (r) {
      var n = sess(); if (!n || n.uid !== s.uid || loadedFor !== s.uid) return;
      if (!Array.isArray(r) && !(r && r.alert_chime)) throw new Error("no answer");
      r = Array.isArray(r) ? r[0] : r; okFor = s.uid; failFor = ""; try { setTimeout(function () { window.dispatchEvent(new Event("ow:alert-pref")); }, 0); } catch (e) {}
      var was = pref(), mine = was.uid === s.uid, k = mine ? was.dk : {}, own = function (f, a, b) { return mine && (k[f] || touched[f]) ? a : b; };
      if (r && r.alert_chime) {
        putPref({ uid: s.uid, chime: own("chime", was.chime, chOf(r.alert_chime)[0]), vib: own("vib", was.vib, r.alert_vibrate !== false), mute: own("mute", was.mute, !!r.alert_muted), dirty: mine && was.dirty, dk: k, rq: own("rq", was.rq, r.ride_requests_alert !== false), nr: own("nr", was.nr, r.ride_near_alerts !== false), of: own("of", was.of, r.ride_off_asks_ok !== false), qs: own("q", was.qs, "push_quiet_hours_start" in r ? hOf(r.push_quiet_hours_start) : 22), qe: own("q", was.qe, "push_quiet_hours_end" in r ? hOf(r.push_quiet_hours_end) : 8) });
        /* someone who had muted this device before sounds were saved stays muted */
        if (!get("ow_alert_pref_m")) { set("ow_alert_pref_m", "1"); if (was.mute && !r.alert_muted && !k.mute && !touched.mute) setPref({ mute: true }); }
        else if (r.alert_tz !== tzName() && perm() === "granted" && !viewAs()) setPref({});
      } else if (was.mute && !was.dirty) setPref({ mute: true });
      savePref(); drawRow();
    }).catch(function () { var n = sess(); if (n && n.uid === s.uid) { failFor = s.uid; drawRow(); } setTimeout(function () { if (loadedFor === s.uid && okFor !== s.uid) loadedFor = ""; }, 20000); });
  }
  setInterval(function () { loadPref(); if (pref().dirty) savePref(); }, 15000);
  /* alert8: an admin's own id is kept under this key too; only a different id means acting as someone else */
  function viewAs() { try { var k = sessionStorage.getItem("ow_real_admin_id"); if (!k) return false; var t = JSON.parse(localStorage.getItem("sb-wseblryyqxawvbjmylbo-auth-token") || "null"); return !(t && t.user && t.user.id === k); } catch (e) { return true; } }
  function muted() { return pref().mute; }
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
    ".owal-note{font-size:13px;color:#9AA4B2;margin-top:8px}.owal-note.owal-red{color:#FDA4AF;font-weight:700}.owal-cd{display:flex;gap:3px;height:8px;margin-top:6px}.owal-cd span{flex:1 1 0;min-width:0;border-radius:2px;background:rgba(255,255,255,.22);transition:background-color .35s ease}.owal-act{max-height:calc(100vh - 24px);overflow-y:auto;-webkit-overflow-scrolling:touch}.owal-act [hidden]{display:none!important}.owal-ph{flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:linear-gradient(140deg,#0B5F58,#15C2B2);color:#fff;font-size:18px;font-weight:800;display:grid;place-items:center;overflow:hidden}.owal-ph img{width:100%;height:100%;object-fit:cover;display:block}.owal-ab{margin-top:10px;display:grid;gap:5px}.owal-abr{display:flex;align-items:center;gap:8px;min-width:0;font-size:14px;color:#E5E7EB}.owal-abr .owal-l{flex:1 1 auto;min-width:0}.owal-pin{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:#fff;color:#000;font-size:11px;font-weight:800;display:grid;place-items:center}.owal-trip{margin-top:8px;font-size:15px;font-weight:700}.owal-car{margin-top:8px;font-size:14.5px;color:#E5E7EB}.owal-price{margin-top:10px;display:flex;align-items:center;gap:10px}.owal-pm{flex:0 0 auto;width:60px;height:50px;border-radius:16px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;font-size:28px;font-weight:700;line-height:1;cursor:pointer;padding:0}.owal-pm:disabled{opacity:.35}.owal-amt{flex:1 1 auto;min-width:0;text-align:center;font-size:24px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}.owal-was{display:block;font-size:13px;font-weight:600;color:#9AA4B2;letter-spacing:0}.owal-hint{margin-top:4px;text-align:center;font-size:12.5px;color:#9AA4B2;white-space:pre-line}.owal-hint.owal-red{color:#FDA4AF;font-weight:700}.owal-hd{margin:0 0 6px;font-size:11.5px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#9AA4B2}.owal-kind{margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}.owal-pillw{position:relative;display:inline-flex;align-items:center;justify-content:center}.owal-pill{position:relative;z-index:1;display:inline-block;padding:7px 22px;border-radius:999px;font-size:14px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#fff;white-space:nowrap;border:1px solid rgba(255,255,255,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -4px 7px rgba(0,0,0,.38),0 5px 12px rgba(0,0,0,.5);text-shadow:0 1px 1px rgba(0,0,0,.5);animation:owal-blink 1.1s ease-in-out infinite}.owal-pill.owal-bc{background:linear-gradient(180deg,#D42A2A 0%,#8E1016 52%,#5A090D 100%)}.owal-pill.owal-vip{background:linear-gradient(180deg,#E8862A 0%,#B8560E 52%,#8A3E07 100%)}@keyframes owal-blink{0%,100%{opacity:1}50%{opacity:.5}}.owal-wave{position:absolute;top:50%;width:20px;height:32px;margin-top:-16px;border-radius:50%;border:3px solid transparent;opacity:0;pointer-events:none}.owal-wave.r{left:calc(100% - 6px);border-right-color:#F0676D;animation:owal-wr 1.5s ease-out infinite}.owal-wave.l{right:calc(100% - 6px);border-left-color:#F0676D;animation:owal-wl 1.5s ease-out infinite}.owal-wave.d2{animation-delay:.38s}.owal-wave.d3{animation-delay:.76s}@keyframes owal-wr{0%{opacity:.95;transform:translateX(0) scale(.7)}100%{opacity:0;transform:translateX(22px) scale(1.25)}}@keyframes owal-wl{0%{opacity:.95;transform:translateX(0) scale(.7)}100%{opacity:0;transform:translateX(-22px) scale(1.25)}}.owal-kt{font-size:12.5px;font-weight:700;color:#E5E7EB}.owal-2nd{font-size:12px;font-weight:900;letter-spacing:.04em;color:#FCD34D}@media (prefers-reduced-motion:reduce){.owal-pill,.owal-wave{animation:none}.owal-wave{opacity:.55}}.owal-acts{margin-top:10px;display:flex;gap:8px}.owal-acts .owal-ghost{flex:1 1 0;min-width:0;min-height:48px;padding:0 10px}.owal-acts .owal-btn{flex:1.7 1 0;min-width:0;min-height:48px;padding:0 10px}.owal-acts button:disabled{opacity:.5}.owal-more{display:block;margin:6px auto 0;background:none;border:0;color:#C9D1DC;font-size:13.5px;font-weight:700;padding:9px 16px;cursor:pointer}.owal-map{margin-top:2px}.owal-map img{display:block;width:100%;height:auto;aspect-ratio:400/190;border-radius:14px;background:#15181d}.owal-full{margin-top:8px;font-size:13.5px;line-height:1.35;color:#E5E7EB}.owal-full b{color:#fff}" +
    "#owal-set{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:2147482000;display:flex;justify-content:center;pointer-events:none;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    "#owal-set .owal-card{border-color:rgba(255,255,255,.16)}" +
    /* steps2: the turn-on prompt sits above the tab bar, so it never covers a page title or the steps header. */
    "#owal-ask{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:2147482500;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}#owal-ask .owal-card{max-height:calc(100vh - 230px);overflow-y:auto;-webkit-overflow-scrolling:touch}" +
    /* prompt1: a permission card shows its whole message (it was cut to two lines mid-sentence). */
    "#owal-ask .owal-b{max-height:none;overflow:visible}" +
    /* drv1 (Lee, 22 Dec 2026): white pill with black text on pure black, no teal, the buttons centred as a pair. */
    /* pay6: a prompt waits behind an open sheet and comes back when it closes. */
      "body:has([aria-modal=\"true\"]) #owal-ask,body:has([role=\"dialog\"]) #owal-ask,body:has([aria-modal=\"true\"]) [data-ow-nudge],body:has([role=\"dialog\"]) [data-ow-nudge]{visibility:hidden!important}" +
      "html[data-ow-update] #owal-ask{display:none!important}#owal-ask .owal-dot{display:none}#owal-ask .owal-row>:first-child,#owal-set .owal-row>:first-child{margin-left:auto}#owal-ask .owal-row>:last-child,#owal-set .owal-row>:last-child{margin-right:auto}";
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
  var bufs = {}, loading = {}, playing = null;
  function loadChime(k) {
    if (bufs[k]) return Promise.resolve(bufs[k]); if (!actx || !window.fetch) return Promise.reject(new Error("no_audio"));
    if (!loading[k]) loading[k] = fetch(chOf(k)[3]).then(function (r) { if (!r.ok) throw new Error("missing"); return r.arrayBuffer(); }).then(function (b) {
      return new Promise(function (ok, no) { var p = actx.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
    }).then(function (buf) { bufs[k] = buf; return buf; }).catch(function (e) { delete loading[k]; throw e; });
    return loading[k];
  }
  window.addEventListener("pointerdown", function () { setTimeout(function () { loadChime(pref().chime).catch(function () {}); }, 0); }, { passive: true });
  function beeps() {
    [0, 0.18].forEach(function (off, i) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = i ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, actx.currentTime + off); g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + off + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + off + 0.16);
      o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + off); o.stop(actx.currentTime + off + 0.18);
    });
  }
  function play(k) {
    if (!actx || actx.state === "closed") return;
    if (bufs[k]) {
      try { if (playing) playing.stop(); } catch (e) {}
      var src = actx.createBufferSource(), g0 = actx.createGain(); g0.gain.value = 0.9; src.buffer = bufs[k]; src.connect(g0); g0.connect(actx.destination); src.start(); playing = src;
      (window.__owPlayed = window.__owPlayed || []).push(k); if (window.__owPlayed.length > 20) window.__owPlayed.shift();
      return;
    }
    beeps();
  }
  function shake() { try { if (navigator.vibrate) navigator.vibrate([450, 180, 450]); } catch (e) {} }
  function buzz() {
    var p = pref();
    if (p.vib) shake(); /* two long pulses */
    if (p.mute) return;
    try { if (!actx || actx.state !== "running") return; if (!bufs[p.chime]) loadChime(p.chime).catch(function () {}); play(p.chime); } catch (e) {}
  }
  /* tap to hear: waits for the sound to load, whatever the mute switch says; only the last one tapped plays */
  var wantPlay = "";
  function hear(k) { unlock(); wantPlay = k; loadChime(k).then(function () { if (wantPlay === k) play(k); }).catch(function () { if (wantPlay === k) try { beeps(); } catch (e) {} }); }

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
    var x = el("button", "owal-x", "\u00d7"); x.setAttribute("aria-label", tx("Close", "Cerrar")); x.addEventListener("click", function () { close(); if (opts.onClose) opts.onClose(); }); if (!opts.must) top.appendChild(x);
    c.appendChild(top);
    var row = null, note = null;
    function close() { if (c.parentNode) c.parentNode.removeChild(c); }
    var h = { el: c, close: close,
      buttons: function (list) { if (!row) { row = el("div", "owal-row"); c.appendChild(row); } row.textContent = ""; list.forEach(function (b) { var e = el("button", b.cls || "owal-chip", b.label); e.addEventListener("click", function () { b.on(e, h); }); row.appendChild(e); }); return h; },
      note: function (t) { if (!note) { note = el("div", "owal-note"); c.appendChild(note); } note.textContent = t; return h; } };
    (opts.into || wrap).appendChild(c);
    for (var pl = wrap.querySelectorAll(".owal-card:not(.owal-act)"), pi = 0; pl.length - pi > 3; pi++) wrap.removeChild(pl[pi]);
    if (opts.ttl) setTimeout(close, opts.ttl);
    return h;
  }


  // ---------- act1 (Lee, 24 Dec 2026): decide on the card itself ----------
  /* A new request shows the driver everything needed and takes the answer right there: no second screen while the clock runs.
     A driver's counter offer does the same for the passenger, two cards at a time. Whatever cannot be loaded falls back to the plain card. */
  var MBT = "pk.eyJ1IjoiZnJhemllcmxlZSIsImEiOiJjbXh5dzI4anowM3BmMzB0NjgzbmwzaDZvIn0.8hBcpylnloQUu6XIltStMA";
  function money(a, cur) { a = Number(a) || 0; cur = cur || "COP"; try { if (cur === "COP") return "$ " + Math.round(a).toLocaleString("es-CO"); return new Intl.NumberFormat(es() ? "es-CO" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(a); } catch (e) { return String(a); } }
  function stepOf(b, cur) { var n = cur === "COP" ? [1e3, 2e3, 5e3, 1e4, 2e4, 5e4] : [0.5, 1, 2, 5, 10, 20, 50], s = n[0]; for (var i = 0; i < n.length; i++) if (n[i] <= b * 0.125) s = n[i]; return s; }
  function pt(p) { return p && p.lat != null && p.lng != null && isFinite(Number(p.lat)) && isFinite(Number(p.lng)) ? { lat: Number(p.lat), lng: Number(p.lng) } : null; }
  function hav(a, b) { var r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lng - a.lng) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function lbl(p) { return String((p && (p.label || p.address || p.name)) || "").trim(); }
  function shortLbl(p) { return lbl(p).split(",").slice(0, 2).join(",").trim(); }
  function tripTx(km, min, est) { var k = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10; return (est ? tx("About ", "Unos ") : "") + String(k).replace(".", es() ? "," : ".") + " km \u00b7 " + Math.max(1, Math.round(min)) + " min"; }
  function route(A, B) {
    if (!window.fetch) return Promise.resolve(null);
    return Promise.race([
      fetch("https://api.mapbox.com/directions/v5/mapbox/driving/" + A.lng + "," + A.lat + ";" + B.lng + "," + B.lat + "?overview=false&access_token=" + MBT).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { var x = j && j.routes && j.routes[0]; return x && x.distance > 0 ? { km: x.distance / 1000, min: x.duration / 60 } : null; }).catch(function () { return null; }),
      new Promise(function (z) { setTimeout(function () { z(null); }, 4000); })
    ]);
  }
  function face(node, url, name) { node.textContent = String(name || "?").trim().charAt(0).toUpperCase() || "?"; if (!url) return; var im = document.createElement("img"); im.alt = ""; im.onload = function () { node.textContent = ""; node.appendChild(im); }; im.src = url; }
  function ticks(c) { var b = el("div", "owal-cd"); b.setAttribute("aria-hidden", "true"); for (var i = 0; i < 18; i++) b.appendChild(document.createElement("span")); c.appendChild(b); return b; }
  function tickDraw(bar, note, s, tot) {
    var f = Math.max(0, Math.min(1, s / tot)), on = Math.ceil(f * 18 - 1e-9), stage = f > 0.5 ? "green" : f > 0.22 ? "yellow" : "red", col = stage === "green" ? "#22c55e" : stage === "yellow" ? "#f59e0b" : "#fb7185";
    bar.setAttribute("data-on", String(on)); bar.setAttribute("data-stage", stage);
    for (var q = 0; q < 18; q++) bar.children[q].style.background = q < on ? col : "";
    note.className = "owal-note" + (stage === "red" ? " owal-red" : "");
  }
  function shell(kind, label) { mount(); var c = el("div", "owal-card owal-act"); c.setAttribute("data-ow", kind); c.setAttribute("role", "group"); c.setAttribute("aria-label", label); return c; }
  function head(c, title, sub, onOpen, onX) {
    var top = el("div", "owal-top"), ph = el("span", "owal-ph"), main = el("div", "owal-main"), t1 = el("div", "owal-t", title), t2 = el("div", "owal-b owal-l", sub);
    main.appendChild(t1); main.appendChild(t2); if (onOpen) main.addEventListener("click", onOpen);
    var x = el("button", "owal-x", "\u00d7"); x.setAttribute("aria-label", tx("Close", "Cerrar")); x.addEventListener("click", onX);
    top.appendChild(ph); top.appendChild(main); top.appendChild(x); c.appendChild(top);
    return { ph: ph, t1: t1, t2: t2 };
  }
  function moreBtn(c, label, key, fill) {
    var more = el("button", "owal-more"), box = el("div", "owal-map"), done = false; box.hidden = true; more.setAttribute("data-ow", key); more.setAttribute("aria-expanded", "false"); more.textContent = label + " \u25BE";
    more.addEventListener("click", function () { var o = box.hidden; box.hidden = !o; more.setAttribute("aria-expanded", String(o)); more.textContent = label + (o ? " \u25B4" : " \u25BE"); if (o && !done) { done = true; fill(box); } });
    c.appendChild(more); c.appendChild(box); return { more: more, box: box };
  }
  function actDriver(n, rid, open, plain) {
    var fell = false, fall = function () { if (!fell) { fell = true; plain(); } }, tm = setTimeout(fall, 3000), u0 = (sess() || {}).uid, bp = owBcRead(rid);
    Promise.all([
      api("/rest/v1/ride_requests?id=eq." + rid + "&select=id,rider_id,pickup,dropoff,pickup_at,created_at,price_mode,currency,status"),
      api("/rest/v1/rpc/ride_money_for_me", { method: "POST", body: { p_rides: [rid] } }).catch(function () { return []; }),
      owWin(rid),
      api("/rest/v1/rpc/ride_counter_range", { method: "POST", body: { p_request: rid } }).catch(function () { return null; })
    ]).then(function (a) {
      clearTimeout(tm); if (fell) return;
      /* before booking a driver is not shown the money row; the price is the middle of the range he may counter in (half to one and a half times) */
      var q = a[0] && a[0][0], m = a[1] && a[1][0], w = a[2], d = w && w.drivers && w.drivers[0], rg0 = a[3], amt = m && Number(m.offer_amount) > 0 ? Number(m.offer_amount) : rg0 && Number(rg0.min) > 0 && Number(rg0.max) > 0 ? (Number(rg0.min) + Number(rg0.max)) / 2 : 0;
      if (!q || !w) return fall();
      if (q.status !== "open" || w.status !== "open" || !d || d.expired_at || d.answered) { markRead([n.id]); return; }
      if (q.price_mode === "offer") { if (!(amt > 0)) return fall(); drvCard(n, rid, open, q, amt, w, d, a[3], false); return; }
      /* mx23: the price for his car has its own clock (6 s), so a slow read is not replaced by the plain alert */
      return bp.then(function (b) {
        if ((sess() || {}).uid !== u0) return;
        if (b.k === "ordinary") return fall();
        if (b.k === "ok") drvCard(n, rid, open, q, b.base, w, d, b.bc, true);
        else drvCard(n, rid, open, q, 0, w, d, null, true, true);
      });
    }).catch(function () { clearTimeout(tm); fall(); });
  }
  /* mx23 (Max, QA-MX22): one typed answer. ok = a price; ordinary = not a Broadcast; none = no price for his car, no answer or an error.
     mx22 (Lee, 4:51 p.m.): sent the new way (auto) he may go down to the least the server gives; an older Broadcast keeps our price as the least. */
  function owBcRead(rid) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res({ k: "none" }); }, 6000);
      owBcOffer(rid, 2).then(function (o) {
        clearTimeout(t); var b = o ? Number(o.base) : 0;
        if (o && o.kind === "ordinary") return res({ k: "ordinary" });
        if (!o || o.available === false || !(b > 0) || !(Number(o.max) >= b)) return res({ k: "none" });
        var au = o.auto === true, mn = Number(o.min);
        res({ k: "ok", base: b, bc: { min: au && mn > 0 && mn <= b ? mn : b, max: Number(o.max), auto: au, round: Number(o.round) || 1 } });
      });
    });
  }
  function owBcOffer(rid, left) {
    return api("/rest/v1/rpc/ride_broadcast_offer", { method: "POST", body: { p_request: rid } }).catch(function () {
      if (left > 0) return new Promise(function (z) { setTimeout(z, 350); }).then(function () { return owBcOffer(rid, left - 1); });
      return null;
    });
  }
  function drvCard(n, rid, open, q, amt, w, d, rg, bc, bad) {
    var loading = false;
    var cur = q.currency || "COP", A = pt(q.pickup), B = pt(q.dropoff), st = stepOf(amt, cur), lo = rg && Number(rg.min) > 0 ? Number(rg.min) : amt * 0.5, hi = rg && Number(rg.max) > 0 ? Number(rg.max) : amt * 1.5, val = amt, busy = false, iv = null, unsure = null, ver = null, last = null;
    var c = shell("req-card", tx("New request", "Nueva solicitud")), auto = !!(bc && rg && rg.auto === true);
    /* mx22 (Lee, 4:33 p.m.): a steady header, then who and when, then the blinking pill */
    var hd0 = el("div", "owal-hd", tx("New request", "Nueva solicitud")); hd0.setAttribute("data-ow", "req-hd"); c.appendChild(hd0);
    var close = function () { clearInterval(iv); if (c.parentNode) c.parentNode.removeChild(c); };
    var nm = w.rider_first || "", asap = Date.parse(q.pickup_at) - Date.parse(q.created_at) <= 30 * 60000;
    var hd = head(c, nm ? tx(nm + " wants a ride", nm + " pide un viaje") : tx("New ride request", "Nueva solicitud de viaje"),
      asap ? tx("As soon as possible", "Lo antes posible") : new Date(q.pickup_at).toLocaleString(es() ? "es-CO" : "en-US", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
      function () { close(); open(); }, close);
    face(hd.ph, null, nm);
    api("/rest/v1/profiles?id=eq." + q.rider_id + "&select=full_name,photo_url").then(function (p) { p = p && p[0]; if (!p) return; var f = nm || String(p.full_name || "").trim().split(/\s+/)[0]; if (!nm && f) hd.t1.textContent = tx(f + " wants a ride", f + " pide un viaje"); face(hd.ph, p.photo_url, f); }).catch(function () {});
    var secs0 = Number(d.total_sec) > 0 ? Math.round(Number(d.total_sec)) : (bc ? 30 : 90);
    var kr = el("div", "owal-kind"); kr.setAttribute("data-ow", "req-kind"); kr.setAttribute("data-kind", bc ? "broadcast" : "vip");
    var pw = el("span", "owal-pillw"), pl = el("span", "owal-pill " + (bc ? "owal-bc" : "owal-vip"), bc ? tx("Broadcast", "Difusi\u00f3n") : "VIP"); pl.setAttribute("data-ow", "req-pill");
    if (bc) ["l d3", "l d2", "l", "r", "r d2", "r d3"].forEach(function (k9) { var wv = el("span", "owal-wave " + k9); wv.setAttribute("aria-hidden", "true"); pw.appendChild(wv); });
    pw.appendChild(pl); kr.appendChild(pw);
    var kt = el("span", "owal-kt", bc ? tx("Respond within " + secs0 + " seconds", "Responda en " + secs0 + " segundos") : tx("You have " + secs0 + " seconds", "Tiene " + secs0 + " segundos")); kt.setAttribute("data-ow", "req-kind-text"); kr.appendChild(kt);
    if (bc && rg && Number(rg.round) === 2) { var k2 = el("span", "owal-2nd", tx("Second chance", "Segunda oportunidad")); k2.setAttribute("data-ow", "req-second"); kr.appendChild(k2); }
    c.appendChild(kr);
    var ab = el("div", "owal-ab"); ab.setAttribute("data-ow", "req-ab");
    [["A", q.pickup], ["B", q.dropoff]].forEach(function (z) { var r = el("div", "owal-abr"); r.appendChild(el("span", "owal-pin", z[0])); r.appendChild(el("span", "owal-l", shortLbl(z[1]))); ab.appendChild(r); });
    c.appendChild(ab);
    var tr = el("div", "owal-trip"); tr.setAttribute("data-ow", "req-trip"); c.appendChild(tr);
    if (A && B) { var k0 = hav(A, B) * 1.35; tr.textContent = tripTx(k0, k0 / 24 * 60, true); route(A, B).then(function (r) { if (r) tr.textContent = tripTx(r.km, r.min, false); }); } else tr.hidden = true;
    var pr = el("div", "owal-price"), minus = el("button", "owal-pm", "\u2212"), plus = el("button", "owal-pm", "+"), av = el("div", "owal-amt");
    minus.setAttribute("aria-label", tx("Lower the price", "Bajar el precio")); plus.setAttribute("aria-label", tx("Raise the price", "Subir el precio")); minus.setAttribute("data-ow", "req-minus"); plus.setAttribute("data-ow", "req-plus"); av.setAttribute("data-ow", "req-amt"); av.setAttribute("aria-live", "polite");
    pr.appendChild(minus); pr.appendChild(av); pr.appendChild(plus); c.appendChild(pr);
    var hint = el("div", "owal-hint"); c.appendChild(hint);
    if (cur === "COP") { var payl = el("div", "owal-hint", tx("Paid in the app or directly to you.", "Le pagan en la app o directamente a usted.")); payl.setAttribute("data-ow", "req-payline"); payl.style.fontWeight = "700"; c.appendChild(payl);
      /* or12: the word the passenger chose for this request */
      try { api("/rest/v1/rpc/ride_pay_choice_for", { method: "POST", body: { p_requests: [rid] } }).then(function (m) { var w = m && m[rid]; if (w === "app") payl.textContent = tx("Pays in the app.", "Paga en la app."); else if (w === "direct") payl.textContent = tx("Pays you directly: cash, Nequi or transfer.", "Le paga directamente: efectivo, Nequi o transferencia."); payl.setAttribute("data-way", w || ""); }, function () {}); } catch (e) {} }
    var acts = el("div", "owal-acts"), no = el("button", "owal-ghost", tx("Decline", "Rechazar")), yes = el("button", "owal-btn"); no.setAttribute("data-ow", "req-decline"); yes.setAttribute("data-ow", "req-answer");
    acts.appendChild(no); acts.appendChild(yes); c.appendChild(acts);
    var note = el("div", "owal-note"); c.appendChild(note); var bar = ticks(c); bar.hidden = true; note.hidden = true;
    var mo = moreBtn(c, tx("Map", "Mapa"), "req-more", function (box) {
      if (A && B) { var im = document.createElement("img"); im.alt = tx("Map with the pick-up and the drop-off", "Mapa con la recogida y el destino"); im.src = "https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/pin-s-a+14b8a6(" + A.lng + "," + A.lat + "),pin-s-b+ffffff(" + B.lng + "," + B.lat + ")/auto/400x190@2x?padding=44&access_token=" + MBT; box.appendChild(im); }
      var fl = el("div", "owal-full"); [["A", q.pickup], ["B", q.dropoff]].forEach(function (z) { var r = el("div", ""); var b = document.createElement("b"); b.textContent = z[0] + "  "; r.appendChild(b); r.appendChild(document.createTextNode(lbl(z[1]))); fl.appendChild(r); }); box.appendChild(fl);
    });
    function paint(msg, calm) {
      if (bad && !unsure) { /* mx23: no price, so nothing to accept: Retry, or Decline */
        pr.hidden = true; pr.style.display = "none"; no.disabled = busy || loading; yes.disabled = busy || loading; yes.setAttribute("data-ow", "req-retry"); yes.setAttribute("data-kind", "retry");
        yes.textContent = loading ? tx("Loading", "Cargando") : tx("Retry", "Reintentar"); hint.className = "owal-hint" + (msg && !calm ? " owal-red" : ""); hint.textContent = msg || tx("We could not load your price.", "No pudimos cargar su precio."); return;
      }
      var same = Math.abs(val - amt) < 1e-6, low = auto && !same && val < amt; av.textContent = money(val, cur);
      yes.textContent = same ? tx("Accept", "Aceptar") : low ? tx("Accept ", "Aceptar ") + money(val, cur) : tx("Request ", "Pedir ") + money(val, cur); yes.setAttribute("data-kind", same ? "accept" : low ? "lower" : "counter");
      minus.disabled = busy || val - st < lo - 1e-6; plus.disabled = busy || val + st > hi + 1e-6; no.disabled = busy; yes.disabled = busy;
      if (unsure) { yes.textContent = tx("Check again", "Verificar de nuevo"); yes.setAttribute("data-kind", "check"); minus.disabled = plus.disabled = no.disabled = true; }
      hint.className = "owal-hint" + (msg && !calm ? " owal-red" : ""); hint.textContent = msg || (same ? (bc ? tx("Our price for your car", "Nuestro precio para su carro") : tx("The passenger's price", "Precio del pasajero")) : (bc ? (low ? tx("Lower price. The ride is yours at once.", "Precio m\u00e1s bajo. El viaje es suyo de inmediato.") : auto ? tx("Higher price. The passenger must accept.", "Precio m\u00e1s alto. El pasajero debe aceptar.") : tx("Your price. The passenger picks.", "Su precio. El pasajero elige.")) : (val > amt ? money(val - amt, cur) + tx(" more than the passenger's price. The passenger must accept.", " m\u00e1s que el precio del pasajero. El pasajero debe aceptar.") : money(amt - val, cur) + tx(" less than the passenger's price. One counter offer only.", " menos que el precio del pasajero. Una sola contraoferta."))));
    }
    minus.addEventListener("click", function () { val = Math.max(lo, val - st); paint(); });
    plus.addEventListener("click", function () { val = Math.min(hi, val + st); paint(); });
    function end(text, ms, then) { clearInterval(iv); bar.hidden = true; acts.hidden = true; pr.hidden = true; hint.hidden = true; mo.more.hidden = true; mo.box.hidden = true; note.hidden = false; note.className = "owal-note"; note.textContent = text; setTimeout(function () { close(); if (then) then(); }, ms); }
    /* mx5 (Max, MRG1 item 3): an answer the phone could not confirm is never guessed and never blindly sent again.
       rec() reads what the server holds for this driver and this request; settle() shows that. */
    function owTO(p, ms) { return new Promise(function (res, rej) { var t = setTimeout(function () { rej(new Error("timeout")); }, ms); p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); }); }); }
    function rec() {
      var s = sess(); if (!s) return Promise.resolve({ k: "unknown" });
      /* mx6 (Max): each read has its own time limit and its own failure, and the driver's own row is settled first.
         won, lost and withdrawn are final without the ride read. The ride read is only waited for while his own answer
         is still open or cannot be read, and then it settles booked by me, taken and closed on its own.
         mx7 (ORD1): the own row also brings the answer number (v) and the id and result of the last answer applied
         (op, res). If those columns are not there (ORD1 undone) it reads without them and remembers that (rec.old). */
      var sel = "/rest/v1/ride_request_drivers?request_id=eq." + rid + "&driver_id=eq." + s.uid + "&select=state,quote_amount";
      var own = owTO(api(sel + (rec.old ? "" : ",resp_v,resp_op,resp_res")), 8000).catch(function (e) { /* mx9 (Max): only the database saying the column is not there (42703 naming resp_) counts as ORD1 undone */ if (rec.old || !(e && e.code === "42703" && /resp_/.test(String(e.message || "")))) throw e; rec.old = true; return owTO(api(sel), 8000); }).then(function (a) { return (a && a[0]) || null; }, function () { return null; });
      var ride = owTO(api("/rest/v1/ride_requests?id=eq." + rid + "&select=status,booked_driver_id"), 8000).then(function (a) { return (a && a[0]) || null; }, function () { return null; });
      return own.then(function (m) {
        var out = function (x) { x.v = m && m.resp_v != null ? Number(m.resp_v) : null; x.op = (m && m.resp_op) || null; x.res = (m && m.resp_res) || null; return x; };
        if (m && m.state === "won") return out({ k: "mine" }); if (m && m.state === "lost") return out({ k: "taken" }); if (m && m.state === "withdrawn") return out({ k: "closed" });
        return ride.then(function (q) {
          if (q && (q.status === "booked" || q.status === "in_progress" || q.status === "completed")) return out({ k: q.booked_driver_id === s.uid ? "mine" : "taken" });
          if (q && q.status !== "open") return out({ k: "closed" });
          if (!m || !q) return out({ k: "unknown" });
          return out({ k: m.state === "quoted" ? "quoted" : m.state === "declined" ? "declined" : "open", amt: m.quote_amount == null ? null : Number(m.quote_amount) });
        });
      }).catch(function () { return { k: "unknown" }; });
    }
    /* mx7 (Max, ORD1): what settle() does with the record.
       - his own tap is the one on record, or the record already says what this tap asked for: that result stands.
       - the record holds another answer of his: it is shown, and changing it takes a new, deliberate tap. Nothing is
         replaced silently. On a Broadcast (one answer only) the card closes with what is on record.
       - still unanswered after a refusal for an old number: the request itself changed, so the tap is sent once more
         with the number just read. After an unclear result: "Try again" is safe now, because the server takes only
         one of two answers that carry the same number. */
    function settle(action, amount, x, why) {
      /* mx9 (Max, MX8 note): the card's number (ver) and the number an unclear tap was sent with (last.v) are never
         moved by a read alone. They change only when the record is shown to the driver and the unclear tap is given up. */
      var mine = !!(last && x.op && x.op === last.id), want = action === "accept" ? amt : amount;
      /* mx13 (Max, MX12 hold), mx14: the shared list of unfinished answers. This tap comes off when the record shows it
         (his id), the server refused it for an old number, or the record stands at a HIGHER number than it was sent
         with (a lower number is an old read and proves nothing). When the record shows the ride taken, closed or his, his other answers sent with a LOWER number than the
         record's come off too; answers at the record's number or above stay (mx14, Max's MX13 hold). */
      var Q = owUn();
      if (last && (mine || why === "stale" || (x.v != null && last.v != null && x.v > last.v))) Q.del(last.id);
      if (x.k === "mine" || x.k === "taken" || x.k === "closed") Q.clear(x.v);
      if (x.k === "mine") { unsure = null; last = null; markRead([n.id]); if (c.parentNode) { end(tx("Accepted. Opening your ride\u2026", "Aceptado. Abriendo su viaje\u2026"), 700, open); } else open(); return; }
      if (!c.parentNode) return;
      if (x.k === "taken") { unsure = null; last = null; markRead([n.id]); end(tx("Another driver took this ride.", "Otro conductor tom\u00f3 este viaje."), 2600); return; }
      if (x.k === "closed") { unsure = null; last = null; markRead([n.id]); end(tx("This request is no longer open.", "Esta solicitud ya no est\u00e1 abierta."), 2600); return; }
      if (x.k === "quoted" && ((mine && x.res === "quoted") || (action !== "decline" && x.amt != null && Math.abs(x.amt - want) < 0.005))) { unsure = null; last = null; markRead([n.id]); end(tx("Sent. Waiting for the passenger.", "Enviado. Esperando al pasajero."), 3000); return; }
      if (x.k === "declined" && (action === "decline" || (mine && x.res === "declined"))) { unsure = null; last = null; markRead([n.id]); close(); return; }
      if (x.k === "unknown") { unsure = { a: action, m: amount }; busy = false; paint(tx("Could not confirm. Check again.", "No se pudo confirmar. Verifique de nuevo.")); return; }
      if (x.k === "quoted") {
        var pz = x.amt != null ? money(x.amt, cur) : "";
        unsure = null; last = null;
        if (why === "answered") { markRead([n.id]); end(tx("Your price of " + pz + " is already with the passenger.", "Su precio de " + pz + " ya est\u00e1 con el pasajero."), 3000); return; }
        if (x.v != null) ver = x.v;
        busy = false; paint(action === "decline" ? tx("Your price of " + pz + " went through.\nDecline again to withdraw it.", "Su precio de " + pz + " s\u00ed se envi\u00f3.\nRechace de nuevo para retirarlo.") : tx("Your price of " + pz + " went through.\nSend again to change it.", "Su precio de " + pz + " s\u00ed se envi\u00f3.\nEnv\u00ede de nuevo para cambiarlo."), 1); return;
      }
      if (x.k === "declined") { unsure = null; last = null; if (x.v != null) ver = x.v; busy = false; paint(tx("Your decline went through.\nAnswer again to change it.", "Su rechazo s\u00ed se envi\u00f3.\nResponda de nuevo para cambiarlo."), 1); return; }
      /* still unanswered. Refused for an old number: that tap is finished and can never land; the request changed, so
         he is told and his next tap is a new answer with the number now on record. It is not sent again by itself. */
      if (why === "stale") { unsure = null; last = null; if (x.v != null) ver = x.v; busy = false; paint(tx("This request changed.\nTap again to answer.", "Esta solicitud cambi\u00f3.\nToque de nuevo para responder."), 1); return; }
      /* unclear result: the same tap may be sent again, exactly as first sent (same id, same number).
         mx10 (Max): worded as not confirmed; the card cannot know that it failed. */
      unsure = null; busy = false; paint(tx("Not confirmed. Try again.", "Sin confirmar. Intente de nuevo."));
    }
    /* mx13 (Max, MX12 hold): ONE list of unfinished answers shared with the request page and the arrival-time card: a
       plain object on the page, ride -> id -> {d: driver or null, a: action, p: what it carried, v: number sent with}.
       Another driver's entries do not count; an entry or a caller that does not know its driver counts for everyone. */
    function owUn() {
      var U = globalThis.__owUnf || (globalThis.__owUnf = {}), me = null;
      try { var s9 = typeof sess === "function" ? sess() : null; me = (s9 && s9.uid) || null; } catch (e) {}
      var same = function (z) { return z.d == null || me == null || z.d === me; };
      var tidy = function () { var z = U[rid], e = true; if (z) { for (var k in z) e = false; if (e) delete U[rid]; } };
      return {
        any: function (not) { var z = U[rid]; if (z) for (var k in z) if (k !== not && same(z[k])) return true; return false; },
        add: function (id, a, p, v) { (U[rid] || (U[rid] = {}))[id] = { d: me, a: a, p: p, v: v }; },
        del: function (id) { var z = U[rid]; if (z) { delete z[id]; tidy(); } },
        /* mx14: only answers of this same driver sent with a number LESS than V (the record's number); nothing when V is
           not known. An entry of another driver, or of an unknown one when this driver is known, is never cleared here. */
        clear: function (V) { var z = U[rid]; if (z && typeof V === "number" && V === V) { for (var k in z) if (z[k].d === me && typeof z[k].v === "number" && z[k].v < V) delete z[k]; tidy(); } }
      };
    }
    function check() { if (busy || !unsure) return; busy = true; paint(tx("Checking\u2026", "Verificando\u2026"), 1); var u = unsure; rec().then(function (x) { settle(u.a, u.m, x); }); }
    function opId() { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (ch) { var k = Number(ch); return (k ^ (Math.floor(Math.random() * 16) & (15 >> (k / 4)))).toString(16); }); }
    function send(action, amount) {
      if (busy) return; busy = true; paint();
      var old = !!rec.old, Q = owUn();
      /* the same tap repeated after an unclear result: it keeps its id and the number it was first sent with */
      var keep = last && last.a === action && last.m === amount ? last : null;
      /* a new answer needs the number of what this card shows; with no number, nothing goes out */
      var first = old || keep || ver != null ? Promise.resolve(null) : rec().then(function (x) { old = !!rec.old; return x; });
      first.then(function (x) {
        /* mx12 (Max, MX11 note), mx13: while any answer of his for this ride that went out with an id is unfinished,
           the old unversioned call is never used: a missing number or a missing call says nothing about what that tap
           did. The record is read and shown instead; only the record or the server finishes that tap. */
        if (old && Q.any()) { paint(tx("Checking\u2026", "Verificando\u2026"), 1); rec().then(function (x2) { settle(action, amount, x2); }); return; }
        if (!old && !keep && ver == null) {
          /* mx8 (Max): read just now. Unanswered: this is the number for what the card shows, go on. Anything else on
             record (his own earlier answer, taken, closed): show it, send nothing. Unreadable: say so, send nothing. */
          if (x && x.k === "open" && x.v != null) ver = x.v;
          else if (x && x.k !== "open" && x.k !== "unknown") { settle(action, amount, x); return; }
          else { busy = false; paint(tx("No connection. Try again.", "Sin conexi\u00f3n. Intente de nuevo.")); return; }
        }
        if (!keep) last = { a: action, m: amount, id: opId(), v: ver };
        var body = { p_request: rid, p_action: action, p_amount: amount, p_text: null };
        if (!old) { body.p_expect = last.v != null ? last.v : ver; body.p_op = last.id; Q.add(last.id, action, amount, body.p_expect); /* on the shared list before it is sent */ }
        owTO(api("/rest/v1/rpc/" + (old ? "ride_driver_respond" : "ride_driver_respond2"), { method: "POST", body: body }), 12000).then(function (r) {
          var res = old ? r : r && r.result;
          /* mx6 (Max): only an answer the app recognises counts as sent. Anything else is checked against the record.
             mx7: so is a repeated tap whose first result no longer matches where the record stands now. */
          var fits = old || !r || !r.replay || (res === "booked" && r.state === "won") || (res === "quoted" && (r.state === "quoted" || r.state === "won")) || (res === "declined" && r.state === "declined");
          if ((res !== "booked" && res !== "quoted" && res !== "declined") || !fits) { paint(tx("Checking\u2026", "Verificando\u2026"), 1); rec().then(function (x2) { settle(action, amount, x2); }); return; }
          /* a result finishes its own tap; a first-time result that names the record's number also finishes his answers
             sent with a lower number (mx14, Max's MX13 hold) */
          if (!old && last) { Q.del(last.id); if (!(r && r.replay)) Q.clear(r && typeof r.v === "number" ? r.v : NaN); }
          unsure = null; last = null; markRead([n.id]);
          if (res === "booked") end(tx("Accepted. Opening your ride\u2026", "Aceptado. Abriendo su viaje\u2026"), 700, open);
          else if (res === "quoted") end(tx("Sent. Waiting for the passenger.", "Enviado. Esperando al pasajero."), 3000);
          else close();
        }).catch(function (e) {
          var m = String((e && e.message) || "");
          /* mx9 (Max): only a confirmed missing call (PGRST202) uses the old one; never a timeout, a network or a permission error */
          if (!old && e && e.code === "PGRST202") {
            /* mx12 (Max, MX11 note): a missing call proves only that THIS copy did not run. A first tap with nothing
               unfinished before it uses the old call. A repeated tap, or a tap made while an earlier one is unfinished,
               never does: the record is read and shown instead. */
            if (!keep && !Q.any(last && last.id)) { if (last) Q.del(last.id); last = null; rec.old = true; busy = false; send(action, amount); return; }
            paint(tx("Checking\u2026", "Verificando\u2026"), 1); rec().then(function (x2) { settle(action, amount, x2); }); return;
          }
          /* mx13: a known refusal from the server finishes this tap on the shared list */
          if (!old && last && e && /^(55000|22023|42501|02000|OW410|P0001|23\d{3})$/.test(String(e.code || ""))) Q.del(last.id);
          if (/arrival time/i.test(m)) { busy = false; close(); open(); return; }
          if (/time has passed|not sent to you|request expired/i.test(m)) { busy = false; end(tx("This request is no longer open.", "Esta solicitud ya no est\u00e1 abierta."), 2600); return; }
          if (/50 percent|name a price|send your price|car type/i.test(m)) { last = null; busy = false; paint(/50 percent/i.test(m) ? tx("That price is outside the limit.", "Ese precio est\u00e1 fuera del l\u00edmite.") : tx("Could not send. Try again.", "No se pudo enviar. Intente de nuevo.")); return; }
          var why = /out of date/i.test(m) ? "stale" : /already answered/i.test(m) ? "answered" : undefined;
          paint(tx("Checking\u2026", "Verificando\u2026"), 1); rec().then(function (x2) { settle(action, amount, x2, why); });
        });
      });
    }
    yes.addEventListener("click", function () { if (unsure) { check(); return; } if (bad) { retry(); return; } Math.abs(val - amt) < 1e-6 ? send("accept", null) : send("quote", val); });
    no.addEventListener("click", function () { send("decline", null); });
    function retry() {
      if (busy || loading) return; loading = true; paint(); var u1 = (sess() || {}).uid;
      owBcRead(rid).then(function (b) {
        if (!c.parentNode || busy || (sess() || {}).uid !== u1) return; loading = false;
        if (b.k === "ok") { close(); drvCard(n, rid, open, q, b.base, w, d, b.bc, true); return; }
        if (b.k === "ordinary") { close(); open(); return; }
        paint();
      });
    }
    paint();
    /* mx8 (Max): the number is taken only while the record is unanswered, which is what this card shows. If his answer is
       already on record, the first tap shows it instead of replacing it. */
    rec().then(function (x) { if (x.k === "open" && x.v != null && ver == null) ver = x.v; });
    var ms = owLeft(d, w);
    if (ms <= 0 && d.due_at) { markRead([n.id]); return; }
    wrap.appendChild(c);
    if ((ms > 0 && ms <= 125000) || ms !== ms) {
      var tot = Number(d.total_sec) > 0 ? Number(d.total_sec) : Math.max(30, Math.ceil((ms || 90000) / 1000)), fin = owMono() + ms; owOnResume(c, function () { var run = function () { var t6 = null, w6 = new Promise(function (z, no) { t6 = setTimeout(function () { no(new Error("timeout")); }, 6000); }); Promise.race([owWin(rid), w6]).then(function (j2) { clearTimeout(t6); var d2 = j2 && j2.drivers && j2.drivers[0]; if (!c.parentNode) return; if (!j2 || !d2) throw new Error("empty"); c.__rf = 0; if (j2.status !== "open" || d2.expired_at || d2.answered) { close(); return; } var m2 = owLeft(d2, j2); if (m2 !== m2) { fin = NaN; tick(); return; } if (!(m2 > 0)) { close(); return; } fin = owMono() + m2; tick(); }).catch(function () { clearTimeout(t6); if (!c.parentNode) return; c.__rf = (c.__rf || 0) + 1; if (c.__rf >= 2) { fin = NaN; tick(); } else setTimeout(run, 1500); }); }; run(); });
      var tick = function () { var s = Math.ceil((fin - owMono()) / 1000); if (!c.parentNode) { clearInterval(iv); return; } if (fin !== fin) { if (bar.hidden && acts.hidden) return; note.hidden = false; bar.hidden = true; note.style.whiteSpace = "pre-line"; note.textContent = tx("Time left unavailable.\nYou can still answer.", "Tiempo restante no disponible.\nA\u00fan puede responder."); return; } if (s <= 0) { close(); return; } if (bar.hidden && acts.hidden) return; note.hidden = false; bar.hidden = false; note.textContent = tx("Answer in " + s + " s", "Responda en " + s + " s"); tickDraw(bar, note, s, tot); };
      iv = setInterval(tick, 1000); tick();
      if (ms !== ms) owKick(c);
    }
  }
  /* bc5 (Max, 24 Dec 2026): one deadline helper for both cards. The time left is counted from the moment the request LEFT this phone, on the
     monotonic clock, so a slow answer or a wrong phone clock can never lengthen the window. The server still decides every answer. */
  function owMono() { try { return performance.now(); } catch (e) { return Date.now(); } }
  function owWin(rid) { var t0 = owMono(); return api("/rest/v1/rpc/ride_answer_windows", { method: "POST", body: { p_request: rid } }).then(function (j) { if (j && typeof j === "object") j.__t0 = t0; return j; }); }
  function owWinTry(rid, left) { return owWin(rid).then(function (j) { if (!j) throw new Error("empty"); return j; }).catch(function (e) { if (left > 0) return new Promise(function (z) { setTimeout(z, 1500); }).then(function () { return owWinTry(rid, left - 1); }); throw e; }); }
  function owLeft(d, w) { if (!d || !d.due_at || !w || !w.server_now) return NaN; var ms = Date.parse(d.due_at) - Date.parse(w.server_now); if (!isFinite(ms)) return NaN; return ms - Math.max(0, owMono() - (typeof w.__t0 === "number" ? w.__t0 : owMono())); }
  var OWRES = [];
  function owOnResume(node, fn) { OWRES.push({ n: node, f: fn }); }
  function owKick(node) { OWRES.forEach(function (x) { if (x.n === node) { try { x.f(); } catch (e) {} } }); }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState !== "visible") return; OWRES = OWRES.filter(function (x) { return x.n && x.n.parentNode; }); OWRES.forEach(function (x) { try { x.f(); } catch (e) {} }); });
  var QSEEN = {}, QWAIT = [];
  function pump() { while (QWAIT.length && wrap.querySelectorAll("[data-ow=quote-card]").length < 2) QWAIT.shift()(); }
  var COL_ES = { white: "Blanco", black: "Negro", silver: "Plata", grey: "Gris", gray: "Gris", red: "Rojo", blue: "Azul", green: "Verde", yellow: "Amarillo", brown: "Caf\u00e9", beige: "Beige", orange: "Naranja", gold: "Dorado" };
  function colour(v) { v = String(v || "").trim(); if (!v) return ""; var k = v.toLowerCase(); return es() && COL_ES[k] ? COL_ES[k] : v.charAt(0).toUpperCase() + v.slice(1); }
  function actQuote(n, rid, open, plain) {
    var fell = false, fall = function () { if (!fell) { fell = true; plain(); } }, tm = setTimeout(fall, 3000);
    Promise.all([
      api("/rest/v1/rpc/ride_rider_replies", { method: "POST", body: { p_request: rid } }),
      api("/rest/v1/rpc/ride_rider_driver_cards", { method: "POST", body: { p_request: rid } }).catch(function () { return []; }),
      api("/rest/v1/rpc/ride_money_for_me", { method: "POST", body: { p_rides: [rid] } }).catch(function () { return []; }),
      api("/rest/v1/ride_requests?id=eq." + rid + "&select=id,pickup,currency,status")
    ]).then(function (a) {
      clearTimeout(tm); if (fell) return;
      var q = a[3] && a[3][0], m = a[2] && a[2][0], cards = a[1] || [], reps = (a[0] || []).filter(function (r) { return r && r.state === "quoted" && Number(r.quote_amount) > 0; });
      if (!q) return fall();
      if (q.status !== "open" || !reps.length) { markRead([n.id]); return; }
      reps.forEach(function (r) {
        var k = rid + ":" + r.driver_id + ":" + r.quote_amount; if (QSEEN[k]) return; QSEEN[k] = 1;
        var dc = cards.filter(function (x) { return x && x.driver_id === r.driver_id; })[0] || {};
        QWAIT.push(function () { quoteCard(n, rid, open, q, m ? Number(m.offer_amount) : 0, r, dc); });
      });
      pump();
    }).catch(function () { clearTimeout(tm); fall(); });
  }
  function quoteCard(n, rid, open, q, was, r, dc) {
    var cur = q.currency || "COP", amt = Number(r.quote_amount), busy = false, nm = String(dc.full_name || "").replace(/\s+Test\b.*$/, "").trim();
    /* mx18: with no price of the passenger's own (a Broadcast, or "ask for prices") this is the driver's price, not a counter offer */
    var qt = was > 0 ? tx("Counter offer", "Contraoferta") : tx("Driver's price", "Precio del conductor");
    var c = shell("quote-card", qt);
    var close = function () { if (c.parentNode) c.parentNode.removeChild(c); pump(); };
    var hd = head(c, qt, nm || tx("Your driver", "Su conductor"), function () { close(); open(); }, close);
    face(hd.ph, dc.photo_url, nm);
    /* mx18 (Lee: "check the car type and the price to accept"): the car type comes first */
    var ck = { comfort: ["Sedan", "Sed\u00e1n"], regular: ["Sedan", "Sed\u00e1n"], small_suv: ["SUV", "SUV"], large_suv: ["Large SUV", "SUV grande"], van: ["Van", "Van"], bus: ["Bus", "Bus"] }[dc.vehicle_class];
    var cls = ck ? (dc.is_luxury ? tx("Luxury " + ck[0].replace(/^(Sedan|Large|Van|Bus)/, function (z) { return z.toLowerCase(); }), ck[1] + " de lujo") : tx(ck[0], ck[1])) : "";
    var car = [cls, [dc.year, dc.make, dc.model].filter(Boolean).join(" "), colour(dc.colour)].filter(Boolean).join(" \u00b7 ");
    if (car) { var cl = el("div", "owal-car owal-l", car); cl.setAttribute("data-ow", "quote-car"); c.appendChild(cl); }
    var pr = el("div", "owal-price"), av = el("div", "owal-amt"); av.setAttribute("data-ow", "quote-amt");
    if (was > 0 && Math.abs(was - amt) > 1e-6) { var ws = el("span", "owal-was"); ws.setAttribute("data-ow", "quote-was"); ws.appendChild(document.createTextNode(tx("Your price ", "Su precio "))); var st = document.createElement("s"); st.textContent = money(was, cur); ws.appendChild(st); av.appendChild(ws); }
    av.appendChild(document.createTextNode(money(amt, cur))); pr.appendChild(av); c.appendChild(pr);
    var hint = el("div", "owal-hint", tx("This is the driver's final price.", "Este es el precio final del conductor.")); c.appendChild(hint);
    var acts = el("div", "owal-acts"), no = el("button", "owal-ghost", tx("Decline", "Rechazar")), yes = el("button", "owal-btn", tx("Accept ", "Aceptar ") + money(amt, cur)); no.setAttribute("data-ow", "quote-decline"); yes.setAttribute("data-ow", "quote-accept");
    acts.appendChild(no); acts.appendChild(yes); c.appendChild(acts);
    var note = el("div", "owal-note"); note.hidden = true; c.appendChild(note);
    var mo = moreBtn(c, tx("More", "M\u00e1s"), "quote-more", function (box) {
      var fl = el("div", "owal-full"); fl.setAttribute("data-ow", "quote-far"); fl.textContent = tx("Checking how far away\u2026", "Viendo qu\u00e9 tan lejos est\u00e1\u2026"); box.appendChild(fl);
      var P = pt(q.pickup), fin = function (t) { fl.textContent = t; };
      if (!P) return fin(dc.online ? tx("Online now.", "En l\u00ednea ahora.") : tx("Not online right now.", "No est\u00e1 en l\u00ednea ahora."));
      api("/rest/v1/rpc/ride_driver_wait_list", { method: "POST", body: { p_lat: P.lat, p_lng: P.lng } }).then(function (l) {
        var x = (l || []).filter(function (z) { return z && z.driver_id === r.driver_id; })[0], mn = x && Number(x.eta_min);
        fin(isFinite(mn) && mn >= 0 && x.eta_min != null ? tx("About " + Math.max(1, Math.round(mn)) + " min from your pick-up.", "A unos " + Math.max(1, Math.round(mn)) + " min de su recogida.") : dc.online ? tx("Online now.", "En l\u00ednea ahora.") : tx("Not online right now.", "No est\u00e1 en l\u00ednea ahora."));
      }).catch(function () { fin(dc.online ? tx("Online now.", "En l\u00ednea ahora.") : tx("Not online right now.", "No est\u00e1 en l\u00ednea ahora.")); });
    });
    function end(text, ms, then) { acts.hidden = true; hint.hidden = true; mo.more.hidden = true; mo.box.hidden = true; note.hidden = false; note.textContent = text; setTimeout(function () { close(); if (then) then(); }, ms); }
    function send(path, body, okTx, then) {
      if (busy) return; busy = true; no.disabled = yes.disabled = true;
      api("/rest/v1/rpc/" + path, { method: "POST", body: body }).then(function () { markRead([n.id]); okTx ? end(okTx, 700, then) : close(); }).catch(function (e) {
        busy = false; no.disabled = yes.disabled = false; var m = String((e && e.message) || "");
        if (/no longer open|has not sent a price|no price to decline|time has passed/i.test(m)) { end(tx("This offer is no longer open.", "Esta oferta ya no est\u00e1 abierta."), 2600); return; }
        hint.className = "owal-hint owal-red"; hint.textContent = tx("Could not send. Try again.", "No se pudo enviar. Intente de nuevo.");
      });
    }
    yes.addEventListener("click", function () { send("ride_rider_accept", { p_request: rid, p_driver: r.driver_id, p_text: null }, tx("Reserved. Opening your ride\u2026", "Reservado. Abriendo su viaje\u2026"), open); });
    no.addEventListener("click", function () { send("ride_rider_quote_decline", { p_request: rid, p_driver: r.driver_id }, null); });
    wrap.appendChild(c);
  }

  var RIDER_REPLY_ON = { ride_on_the_way: 1, ride_near_5: 1, ride_near_2: 1, ride_arriving: 1, ride_at_pickup: 1, ride_arrived: 1, ride_waiting_2: 1 };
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
    /* alert9: the driver keeps new ride requests quiet; it stays unread in the bell and in their requests */
    if (n.type === "ride_request" && !pref().rq) return;
    recent[dk] = now;
    var url = n.action_url || "/rides", rid = rideId(n);
    var open = function () { markRead([n.id]); go(url); };
    var plain = function () {
    var h = card({ title: side(n.title), body: side(n.body), ttl: n.type === "ride_request" ? 120000 : 45000, onOpen: open });
    if (n.type === "ride_request") {
      h.buttons([{ label: tx("Open request", "Abrir solicitud"), cls: "owal-btn", on: function () { h.close(); open(); } }]);
      /* bc2 (Lee, 24 Dec 2026): the card counts down and leaves the screen when the time to answer is over, as the request does */
      if (rid) owWinTry(rid, 2).then(function (j) {
        var d = j && j.drivers && j.drivers[0];
        if (!j || !h.el.parentNode) return;
        if (j.status !== "open" || (d && d.expired_at)) { h.close(); return; }
        if (d && d.answered) { h.close(); return; }
        if (!d || !d.due_at) return;
        var ms = owLeft(d, j);
        if (ms <= 0) { h.close(); return; }
        if (ms > 125000) return;
        /* cd1 (Lee, 24 Dec 2026): tick marks under the number. They empty from the right: green, then yellow, then red. */
        var tot = Number(d.total_sec) > 0 ? Number(d.total_sec) : Math.max(30, Math.ceil((ms || 90000) / 1000)), bar = null, N = 18;
        var end = owMono() + ms, iv = null;
        owOnResume(h.el, function () { var run = function () { var t6 = null, w6 = new Promise(function (z, no) { t6 = setTimeout(function () { no(new Error("timeout")); }, 6000); }); Promise.race([owWin(rid), w6]).then(function (j2) { clearTimeout(t6); var d2 = j2 && j2.drivers && j2.drivers[0]; if (!h.el.parentNode) return; if (!j2 || !d2) throw new Error("empty"); h.el.__rf = 0; if (j2.status !== "open" || d2.expired_at || d2.answered) { clearInterval(iv); h.close(); return; } var m2 = owLeft(d2, j2); if (m2 !== m2) { end = NaN; tick(); return; } if (!(m2 > 0)) { clearInterval(iv); h.close(); return; } end = owMono() + m2; tick(); }).catch(function () { clearTimeout(t6); if (!h.el.parentNode) return; h.el.__rf = (h.el.__rf || 0) + 1; if (h.el.__rf >= 2) { end = NaN; tick(); } else setTimeout(run, 1500); }); }; run(); });
        var tick = function () {
          var s = Math.ceil((end - owMono()) / 1000);
          if (!h.el.parentNode) { clearInterval(iv); return; }
          if (end !== end) { h.note(tx("Time left unavailable. Open the request to answer.", "Tiempo restante no disponible. Abra la solicitud para responder.")); if (bar) bar.style.display = "none"; return; }
          if (s <= 0) { clearInterval(iv); h.close(); return; }
          if (bar) bar.style.display = "";
          h.note(tx("Answer in " + s + " s", "Responda en " + s + " s"));
          var f = Math.max(0, Math.min(1, s / tot)), on = Math.ceil(f * N - 1e-9), stage = f > 0.5 ? "green" : f > 0.22 ? "yellow" : "red", col = stage === "green" ? "#22c55e" : stage === "yellow" ? "#f59e0b" : "#fb7185";
          if (!bar) { bar = el("div", "owal-cd"); bar.setAttribute("aria-hidden", "true"); for (var i = 0; i < N; i++) bar.appendChild(document.createElement("span")); h.el.appendChild(bar); }
          bar.setAttribute("data-on", String(on)); bar.setAttribute("data-stage", stage);
          for (var q = 0; q < N; q++) bar.children[q].style.background = q < on ? col : "";
          var nt = h.el.querySelector(".owal-note"); if (nt) nt.className = "owal-note" + (stage === "red" ? " owal-red" : "");
        };
        iv = setInterval(tick, 1000); tick();
        if (ms !== ms) owKick(h.el);
      }).catch(function () { try { h.el.parentNode && h.note(tx("Time left unavailable. Open the request to answer.", "Tiempo restante no disponible. Abra la solicitud para responder.")); } catch (e) {} });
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
    };
    /* act1: a new request (driver) and a counter offer (passenger) are answered on the card itself */
    if (n.type === "ride_request" && rid) actDriver(n, rid, open, plain);
    else if (n.type === "ride_quote" && rid) actQuote(n, rid, open, plain);
    else plain();
    buzz();
  }

  // ---------- polling the person's own ride alerts ----------
  var since = new Date(Date.now() - 20000).toISOString(), seen = {}, busy = false, timer = null;
  function poll() {
    /* alert7: only the signed-in member's own. An admin may read everyone's notices, so without this filter an admin
       saw other people's ride alerts. The answer is dropped if someone else signed in meanwhile. */
    var s = sess(); if (busy || !s) return; busy = true;
    api("/rest/v1/notifications?select=id,type,title,body,action_url,metadata,created_at&user_id=eq." + s.uid + "&or=(type.like.ride_*,type.like.oneride_*)&created_at=gt." + encodeURIComponent(since) + "&order=created_at.asc&limit=10")
      .then(function (rows) {
        var ids = [], n0 = sess(); if (!n0 || n0.uid !== s.uid) return;
        (rows || []).forEach(function (n) { if (seen[n.id]) return; seen[n.id] = 1; if (n.created_at > since) since = n.created_at; ids.push(n.id); showAlert(n); });
        if (ids.length) api("/rest/v1/rpc/ride_alert_ack", { method: "POST", body: { p_ids: ids } }).catch(function () {});
      }).catch(function () {}).then(function () { busy = false; });
  }
  function schedule() { clearInterval(timer); timer = setInterval(poll, document.visibilityState === "visible" ? 8000 : 30000); }
  document.addEventListener("visibilitychange", function () { schedule(); if (document.visibilityState === "visible") poll(); });

  /* alert7: a message, booking, contract, job, event or money alert that reached this device while One World is open.
     The phone shows nothing by itself then, so this card is the only one. Ride alerts already have theirs (poll). */
  function showIn(d) {
    if (!d || !d.id || !d.title || d.kind === "ride" || seen[d.id] || !sess()) return; seen[d.id] = 1;
    var url = String(d.url || "/"); try { var u = new URL(url, location.origin); if (u.origin !== location.origin) return; url = u.pathname + u.search + u.hash; } catch (e) { return; }
    if (document.visibilityState === "visible" && location.pathname.replace(/\/$/, "") === url.split(/[?#]/)[0].replace(/\/$/, "")) return;
    card({ title: side(d.title), body: side(d.body), ttl: 12000, onOpen: function () { if (d.kind !== "message") markRead([d.id]); go(url); } });
    buzz(); try { window.dispatchEvent(new Event("ow-notifications-changed")); } catch (e) {}
  }
  window.addEventListener("ow:alert-in", function (e) { showIn(e.detail); });

  // ---------- turning alerts on ----------
  /* alert5: inside the installed app (Capacitor) the phone's own permission is asked through the push plugin
     (window.owNativePushAsk from the native push module), never through the browser API, which the app's WebView lacks. */
  function inApp() { if (T && "native" in T) return !!T.native; try { var c = window.Capacitor; return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } }
  function npState() { if (T && "npState" in T) return T.npState; try { return window.owNativePush && window.owNativePush.state; } catch (e) { return null; } }
  function hasPush() { if (inApp()) return npState() !== "app_update_needed"; return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function perm() {
    if (inApp()) { var n = npState(); return n === "on" || n === "granted" ? "granted" : n === "blocked" ? "denied" : "default"; }
    return T && T.permission ? T.permission : ("Notification" in window ? Notification.permission : "unsupported");
  }
  function iosBrowserTab() { var ua = navigator.userAgent || ""; return /iPhone|iPad|iPod/.test(ua) && !(navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)); }
  function b64(s) { var p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function ab(buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function register() {
    if (inApp()) return Promise.resolve(perm() === "granted"); /* the native module registers the phone itself */
    if (!hasPush() || perm() !== "granted" || !sess()) return Promise.resolve(false);
    return fetch(URL0 + "/functions/v1/ride-alert-push").then(function (r) { return r.json(); }).then(function (k) {
      if (!k || !k.publicKey) return false;
      return navigator.serviceWorker.register("/ow-push-sw.js", { scope: "/" }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) { return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.publicKey) }); });
      }).then(function (sub) {
        var j = sub.toJSON(); subEp = sub.endpoint;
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
    askBox.style.visibility = document.querySelector('[aria-modal="true"],[role="dialog"]') || (oldApp() && onRide()) ? "hidden" : "";
    if (asking && asking.soft && appNudge()) { try { asking.close(); } catch (e) {} reserve(0); return; }
    /* prompt1: one prompt at a time. A blocked, update or iPhone card wins over the app's own notifications nudge,
       which is hidden while ours is open and comes back when ours closes. */
    hideNudges(!!(asking && !asking.soft && askBox.children.length));
    var top = window.innerHeight, list = [document.getElementById("owal-set")].concat([].slice.call(document.querySelectorAll("[data-ow-nudge]")));
    list.forEach(function (n) { if (!n || !n.offsetHeight) return; var r = n.getBoundingClientRect(); if (r.height && r.top > window.innerHeight * 0.3 && r.top < top) top = r.top; });
    if (oldApp()) [].slice.call(document.querySelectorAll("nav,[role=navigation],[class*=floating-tabs]")).forEach(function (n) { var r = n.getBoundingClientRect(); if (r.width && r.height && r.height < 140 && r.top > window.innerHeight * 0.6 && r.top < top && getComputedStyle(n).visibility !== "hidden") top = r.top; });
    var want = top < window.innerHeight ? Math.round(window.innerHeight - top + 8) + "px" : "";
    if (askBox.style.bottom !== want) askBox.style.bottom = want;
    /* prompt1: reserve room under the page so the last cards of a list can scroll above the prompt. */
    reserve(askBox.children.length ? askBox.offsetHeight : 0);
  }
  function hideNudges(on) {
    [].slice.call(document.querySelectorAll("[data-ow-nudge]:not([data-ow-nudge=update])")).forEach(function (n) {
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
  function oldApp() { return inApp() && npState() === "app_update_needed"; }
  function onRide() { return /^\/rides\/r(\/|$)/.test(location.pathname); }
  function askSheet(force) {
    if (oldApp() && onRide()) return; /* or64 */
    if (asking || !sess() || (!force && (inSetup() || /\/settings\/?$/.test(location.pathname)))) return; /* alert7: Settings has its own line for this */
    var p = perm(), last = +(get("ow_alert_ask") || 0);
    if (p === "granted") return; /* alert7: keepOn() registers on every open */
    if (!force && !oldApp() && Date.now() - last < 3 * 864e5) return;
    /* alert2: one permission card, not two. The app's own notifications card asks for the same permission, so ours waits. */
    var hard = p === "denied" || (inApp() && npState() === "app_update_needed") || (!inApp() && iosBrowserTab() && !hasPush());
    if (!force && !hard && appNudge()) { clearTimeout(nudgeWait); nudgeWait = setTimeout(function () { if (location.pathname.indexOf("/rides") === 0) askSheet(false); }, 6000); return; }
    var done = function () { set("ow_alert_ask", String(Date.now())); asking = null; };
    if (inApp() && npState() === "app_update_needed") {
      asking = card({ must: true, into: askInto(), title: tx("Update One World to get ride alerts", "Actualice One World para recibir alertas de viaje"), body: tx("This version of the app can't show alerts on your phone outside the app. Update it in Google Play.", "Esta versión de la aplicación no puede mostrar alertas en su celular fuera de la aplicación. Actualícela en Google Play."), onClose: done });
      asking.buttons([{ label: tx("Open Google Play", "Abrir Google Play"), cls: "owal-btn", on: function () { try { if (T && T.openUrl) T.openUrl(PLAY); else location.href = PLAY; } catch (e) {} } }]); return;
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

  // ---------- alert7: "Alert sound" inside the app's own Settings list ----------
  /* The Settings page leaves an empty box, [data-ow="alert-sound"], in its Notifications section; this fills it.
     It replaces the floating card that used to sit over the bottom of Settings. */
  var rowEl = null, rowSig = "", nst = null, nstAt = 0, nstBusy = false;
  function look() {
    if (!inApp() || nstBusy || !window.owNativeStatus || Date.now() - nstAt < 3000) return; nstBusy = true;
    window.owNativeStatus().then(function (r) { nst = r; }).catch(function () {}).then(function () { nstBusy = false; nstAt = Date.now(); drawRow(); });
  }
  function drawTick() {
    var e = document.querySelector('[data-ow="alert-sound"]'); if (e !== rowEl) { rowEl = e; rowSig = ""; if (e) { nstAt = 0; loadPref(); } }
    if (!e) return; look(); drawRow();
  }
  var drv = {}, drvBusy = false;
  function isDrv() {
    var s = sess(); if (!s) return false; if (s.uid in drv) return drv[s.uid]; if (drvBusy) return false; drvBusy = true;
    api("/rest/v1/ride_vehicles?select=id&owner_id=eq." + s.uid + "&limit=1").then(function (r) { drv[s.uid] = !!(r && (r.id || r[0])); }).catch(function () { drv[s.uid] = false; }).then(function () { drvBusy = false; rowSig = ""; drawRow(); });
    return false;
  }
  function sw(label, on, key, cb) {
    var r = el("div", "flex items-center justify-between gap-3 py-1.5"); r.appendChild(el("span", "font-medium", label));
    var b = el("button", "ow-tap relative shrink-0 rounded-full transition " + (on ? "bg-teal" : "bg-ink/20 dark:bg-white/20"));
    b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", on ? "true" : "false"); b.setAttribute("aria-label", label); b.setAttribute("data-k", key);
    b.style.cssText = "width:36px;min-width:36px;height:23px;flex-shrink:0"; var k = el("span", "absolute rounded-full bg-white shadow"); k.style.cssText = "top:2.5px;width:18px;height:18px;left:" + (on ? "15.5px" : "2.5px"); b.appendChild(k);
    b.addEventListener("click", cb); r.appendChild(b); return r;
  }
  function small(t, key) { var p = el("p", "text-[12px] leading-snug", t); p.style.cssText = "margin:2px 0 6px;opacity:.75"; if (key) p.setAttribute("data-k", key); return p; }
  function pill(label, key, cb) { var b = el("button", "ow-edge shrink-0 rounded-lg border px-3 py-1.5 text-[13px] font-semibold", label); b.type = "button"; b.setAttribute("data-k", key); b.style.minHeight = "36px"; b.addEventListener("click", cb); return b; }
  function line(label, right) { var r = el("div", "flex items-center justify-between gap-3 py-1.5"); r.appendChild(el("span", "font-medium", label)); if (right) r.appendChild(right); return r; }
  function good(t, key) { var x = el("span", "text-[13px] font-semibold text-teal", t); if (key) x.setAttribute("data-k", key); return x; }
  var qOpen = "";
  function hTxt(h) { var n = h % 12 || 12, am = h < 12; return es() ? n + (am ? " a. m." : " p. m.") : n + (am ? " AM" : " PM"); }
  function drawQuiet(p) {
    var on = p.qs >= 0 && p.qe >= 0 && p.qs !== p.qe;
    rowEl.appendChild(sw(tx("Quiet hours", "Horas de silencio"), on, "quiet", function () { qOpen = ""; setPref(on ? { qs: -1, qe: -1 } : { qs: 22, qe: 8 }); }));
    if (!on) { rowEl.appendChild(small(tx("Off. Alerts reach you at any time.", "Desactivadas. Las alertas le llegan a cualquier hora."), "quiet-note")); return; }
    var bar = el("div", "flex flex-wrap items-center gap-2 py-1"); bar.setAttribute("data-k", "quiet-bar");
    [["qs", tx("From", "Desde"), p.qs], ["qe", tx("To", "Hasta"), p.qe]].forEach(function (x) {
      var b = pill(x[1] + " " + hTxt(x[2]), x[0], function () { qOpen = qOpen === x[0] ? "" : x[0]; drawRow(); });
      b.style.cssText += ";flex:1 1 auto;min-height:44px;white-space:nowrap"; b.setAttribute("aria-expanded", qOpen === x[0] ? "true" : "false"); if (qOpen === x[0]) b.style.boxShadow = "inset 0 0 0 2px var(--teal,#15C2B2)"; bar.appendChild(b);
    });
    rowEl.appendChild(bar);
    if (qOpen) {
      var g = el("div", "py-1"), key = qOpen, other = key === "qs" ? p.qe : p.qs; g.setAttribute("role", "radiogroup"); g.setAttribute("data-k", "quiet-grid"); g.setAttribute("aria-label", key === "qs" ? tx("From", "Desde") : tx("To", "Hasta")); g.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:6px";
      for (var h = 0; h < 24; h++) (function (h) {
        var me = p[key] === h, b = pill(hTxt(h), "h" + h, function () { var c = {}; c[key] = h; qOpen = ""; setPref(c); });
        b.style.cssText += ";min-height:44px;padding:0 2px;white-space:nowrap"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", me ? "true" : "false"); if (me) { b.style.background = "var(--teal,#15C2B2)"; b.style.color = "#06231f"; } if (h === other) { b.disabled = true; b.style.opacity = ".35"; } g.appendChild(b);
      })(h);
      rowEl.appendChild(g);
    }
    rowEl.appendChild(small(tx("Every day. Messages, bookings and payments wait until " + hTxt(p.qe) + ". Ride alerts still come through.", "Todos los días. Los mensajes, reservas y pagos esperan hasta " + (p.qe % 12 === 1 ? "la " : "las ") + hTxt(p.qe) + " Las alertas de viaje sí le llegan."), "quiet-note"));
  }
  function drawRow() {
    if (!rowEl || !rowEl.isConnected) return;
    var p = pref(), app = inApp(), st = npState(), canVib = app || !!navigator.vibrate;
    var su = sess(), wait = !!(su && okFor !== su.uid), lost = wait && failFor === su.uid; if (lost) wait = false; if (wait) rowEl.setAttribute("inert", ""); else rowEl.removeAttribute("inert"); rowEl.style.opacity = wait ? ".5" : "";
    var sig = JSON.stringify([lost, location.pathname.indexOf("/rides") === 0, p, app, st, nst, es(), saving, canVib, qOpen]); if (sig === rowSig) return; rowSig = sig;
    var f = document.activeElement && rowEl.contains(document.activeElement) ? document.activeElement.getAttribute("data-k") : null;
    rowEl.textContent = "";
    if (lost) {
      rowEl.appendChild(small(tx("We couldn't load your alert choices. They are safe in your account.", "No pudimos cargar sus preferencias de alertas. Están guardadas en su cuenta."), "lost"));
      var lw = el("div", "py-1.5"); lw.appendChild(pill(tx("Try again", "Intentar de nuevo"), "retry", function () { failFor = ""; loadedFor = ""; loadPref(); drawRow(); })); rowEl.appendChild(lw); return;
    }
    if (app) {
      if (st === "app_update_needed") {
        rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), pill(tx("Open Google Play", "Abrir Google Play"), "play", function () { try { if (T && T.openUrl) T.openUrl(PLAY); else location.href = PLAY; } catch (e) {} })));
        rowEl.appendChild(small(tx("This version of the app can only alert you while it is open. Update it in Google Play.", "Esta versión de la aplicación solo le avisa mientras está abierta. Actualícela en Google Play."), "state"));
      } else if (nst && nst.granted) {
        /* alert8: "On" only once the server has this phone; permission alone is not enough */
        if (st === "on") rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), good(tx("On", "Activadas"), "state")));
        else {
          rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), el("span", "text-[13px] font-semibold", tx("Connecting", "Conectando"))));
          rowEl.appendChild(small(tx("Keep the app open with internet. This changes to On when your phone is connected.", "Deje la aplicación abierta y con internet. Dirá Activadas cuando su celular quede conectado."), "state"));
        }
        if (nst.popup === true && !(p.mute && nst.build < 28)) rowEl.appendChild(line(tx("Pop up over other apps", "Aparecer sobre otras aplicaciones"), good(tx("On", "Activado"), "popup")));
        else if (nst.popup === false && !(p.mute && nst.build < 28)) {
          rowEl.appendChild(line(tx("Pop up over other apps", "Aparecer sobre otras aplicaciones"), nst.canOpen ? pill(tx("Open settings", "Abrir ajustes"), "open", function () { nstAt = 0; window.owNativeOpen(true); }) : el("span", "text-[13px] font-semibold", tx("Off", "Desactivado"))));
          rowEl.appendChild(small(nst.canOpen ? tx("It's off on this phone. On the next screen, turn on “Show as pop-up” or “Pop on screen”.", "Está desactivado en este celular. En la siguiente pantalla, active “Mostrar como emergente” o “Mostrar en pantalla”.")
            : tx("Your phone has this off. Open its Settings, then Notifications, One World, Alerts, and turn on “Show as pop-up”.", "Su celular lo tiene desactivado. Abra Ajustes, luego Notificaciones, One World, Alertas, y active “Mostrar como emergente”."), "popup"));
        }
      } else if (nst && (st === "blocked")) {
        rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), nst.canOpen ? pill(tx("Open settings", "Abrir ajustes"), "open", function () { nstAt = 0; window.owNativeOpen(false); }) : el("span", "text-[13px] font-semibold", tx("Blocked", "Bloqueadas"))));
        rowEl.appendChild(small(nst.canOpen ? tx("They are blocked on this phone. Allow them on the next screen.", "Están bloqueadas en este celular. Permítalas en la siguiente pantalla.") : tx("Open your phone's Settings, then Apps, One World, Notifications, and allow them.", "Abra Ajustes en su celular, luego Aplicaciones, One World, Notificaciones, y permítalas."), "state"));
      } else if (nst) {
        rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), pill(tx("Turn on", "Activar"), "ask", function () { if (window.owNativePushAsk) window.owNativePushAsk().then(function () { nstAt = 0; look(); }); })));
      }
    }
    var ti = el("div", "font-medium", tx("Alert sound", "Sonido de las alertas")); ti.id = "ow-as-t"; ti.style.paddingTop = "6px"; rowEl.appendChild(ti);
    rowEl.appendChild(small(tx("Tap one to hear it and choose it.", "Toque uno para oírlo y elegirlo.")));
    var g = el("div"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-labelledby", "ow-as-t");
    CH.forEach(function (c, i) {
      var on = c[0] === p.chime, b = el("button", "ow-tap flex w-full items-center justify-between rounded-xl px-1 font-medium"); b.type = "button";
      b.style.cssText = "min-height:44px;text-align:left"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; b.setAttribute("data-k", "ch-" + c[0]);
      b.appendChild(el("span", "", es() ? c[2] : c[1]));
      var d = el("span", on ? "bg-teal" : ""); d.setAttribute("aria-hidden", "true"); d.style.cssText = "width:20px;height:20px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;font-size:13px;line-height:1;" + (on ? "color:#fff" : "border:2px solid currentColor;opacity:.35"); if (on) d.textContent = "✓"; b.appendChild(d);
      var pick = function (k) { hear(k); if (pref().chime !== k) setPref({ chime: k }); };
      b.addEventListener("click", function () { b.focus(); pick(c[0]); });
      b.addEventListener("keydown", function (e) { var s = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!s) return; e.preventDefault(); pick(CH[(i + s + CH.length) % CH.length][0]); var n = rowEl.querySelector('[aria-checked="true"][role="radio"]'); if (n) n.focus(); });
      g.appendChild(b);
    });
    rowEl.appendChild(g);
    if (canVib) rowEl.appendChild(sw(tx("Vibrate", "Vibrar"), p.vib, "vib", function () { var v = !pref().vib; setPref({ vib: v }); if (v) shake(); }));
    rowEl.appendChild(sw(tx("Mute alert sounds", "Silenciar las alertas"), p.mute, "mute", function () { setPref({ mute: !pref().mute }); }));
    if (!app) rowEl.appendChild(small(tx("This sound plays while One World is open. When it's closed, your browser uses your phone's or computer's own sound.", "Este sonido suena mientras One World está abierto. Si está cerrado, el navegador usa el sonido propio de su celular o computador."), "where"));
    else if (nst && nst.granted && nst.build < 28) {
      if (p.mute) rowEl.appendChild(small(tx("While the app is closed, muted alerts go to your notification list without popping up.", "Con la aplicación cerrada, las alertas silenciadas llegan a su lista de notificaciones sin aparecer en pantalla."), "where"));
      else if (p.chime !== "sunrise") rowEl.appendChild(small(tx("While the app is closed, this version plays Sunrise. The next app update plays the sound you choose.", "Con la aplicación cerrada, esta versión suena con Amanecer. La próxima actualización de la aplicación usa el sonido que elija."), "where"));
    }
    /* mx61: only in OneRide Settings. "At the pickup" always comes, so nobody misses the car */
    if (location.pathname.indexOf("/rides") === 0) {
      rowEl.appendChild(sw(tx("Tell me when my driver is close", "Avisarme cuando mi conductor esté cerca"), p.nr, "near", function () { setPref({ nr: !pref().nr }); }));
      rowEl.appendChild(small(p.nr ? tx("At 5 minutes, at 2 minutes and when arriving.", "A 5 minutos, a 2 minutos y al llegar.") : tx("We only tell you when your driver is at the pickup.", "Solo le avisamos cuando su conductor esté en la recogida."), "near-note"));
      /* off1 (Lee, 31 Dec 2026): only for people with a car in OneRide */
      if (isDrv()) {
        rowEl.appendChild(sw(tx("Ask me even when I'm off", "Preguntarme aunque no esté en línea"), p.of, "offask", function () { setPref({ of: !pref().of }); }));
        rowEl.appendChild(small(p.of ? tx("A passenger who wants you can still notify you. Your quiet hours are respected.", "Quien quiera viajar con usted puede avisarle. Se respetan sus horas de silencio.") : tx("Nobody can notify you while you are off.", "Nadie puede avisarle mientras no esté en línea."), "offask-note"));
      }
    }
    drawQuiet(p);
    if (p.dirty && !saving) rowEl.appendChild(small(tx("Saved on this device. We'll save it to your account when the connection is back.", "Guardado en este dispositivo. Lo guardaremos en su cuenta cuando vuelva la conexión."), "unsaved"));
    var t = el("div", "py-1.5"); t.appendChild(pill(tx("Test alert", "Probar alerta"), "test", function () { unlock(); var go_ = function () { card({ title: tx("This is how an alert looks", "Así se ve una alerta"), ttl: 4000 }); buzz(); }; loadChime(pref().chime).then(go_, go_); })); rowEl.appendChild(t);
    if (f) { var a = rowEl.querySelector('[data-k="' + f + '"]'); if (a) a.focus({ preventScroll: true }); }
  }
  // ---------- route watch ----------
  var lastPath = "";
  function tickRoute() {
    if (location.pathname === lastPath) return; lastPath = location.pathname;
    var rm = /^\/rides\/r\/([0-9a-f-]{36})/i.exec(lastPath), s0 = sess();
    if (rm && s0) api("/rest/v1/notifications?user_id=eq." + s0.uid + "&read_at=is.null&type=like.ride_*&action_url=eq." + encodeURIComponent("/rides/r/" + rm[1]), { method: "PATCH", body: { read_at: new Date().toISOString() } })
      .then(function () { try { window.dispatchEvent(new Event("ow-notifications-changed")); } catch (e) {} }).catch(function () {});
    if (lastPath.indexOf("/rides") === 0) setTimeout(function () { if (location.pathname.indexOf("/rides") === 0) askSheet(false); }, 2500);
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.owAlertOpen) go(e.data.owAlertOpen); if (e.data && e.data.owAlertIn) showIn(e.data.owAlertIn); });
  window.__owAlertsShow = T ? showAlert : undefined; if (T) T.chimeReady = function () { return !!bufs[pref().chime]; };
  /* alert5: when the member signs out (or another member signs in) on this browser, turn off this browser's push for the
     member who left, so their alerts stop reaching a phone they no longer use. Reads the stored session only; the
     sign-in code is not touched. Uses the departing member's last access token, still valid for its remaining minutes. */
  /* alert7: a session missing for a moment is not a sign-out: it counts after 8 seconds, or when the page closes meanwhile.
     And while signed in with permission, this browser is registered again on every open, so it heals by itself. */
  var lastS = null, missAt = 0, subEp = null, regFor = "", regAt = 0, regTry = 1;
  function left(gone, keep) {
    var s = sess(); lastS = null; missAt = 0; regFor = ""; set("ow_alert_reg", "0"); loadedFor = ""; okFor = ""; failFor = "";
    if (T && T.onSignedOut) T.onSignedOut(gone);
    if (inApp() || T || !("serviceWorker" in navigator)) return;
    var off = function (ep) { return fetch(URL0 + "/rest/v1/rpc/web_push_unsubscribe", { method: "POST", keepalive: !!keep, headers: { apikey: ANON, Authorization: "Bearer " + gone.token, "Content-Type": "application/json" }, body: JSON.stringify({ p_endpoint: ep }) }); };
    if (keep) { if (subEp) try { off(subEp).catch(function () {}); } catch (e) {} return; }
    navigator.serviceWorker.getRegistration("/").then(function (reg) { return reg && reg.pushManager.getSubscription(); }).then(function (sub) {
      if (sub) return off(sub.endpoint).then(function () { if (!s && !sess()) return sub.unsubscribe(); });
    }).catch(function () {});
  }
  function watchSignOut() {
    if (viewAs()) return;
    var s = sess();
    if (s) { missAt = 0; if (lastS && lastS.uid !== s.uid) left(lastS); lastS = { uid: s.uid, token: s.token }; return; }
    if (!lastS) return;
    if (!missAt) { missAt = Date.now(); return; }
    if (Date.now() - missAt >= 8000) left(lastS);
  }
  window.addEventListener("pagehide", function () { if (missAt && lastS && !viewAs()) left(lastS, true); });
  function keepOn() {
    var s = sess(); if (!s || inApp() || T || viewAs() || perm() !== "granted" || regFor === s.uid || Date.now() - regAt < 60000 * regTry) return;
    regAt = Date.now(); register().then(function (ok) { if (ok) { regFor = s.uid; regTry = 1; } else regTry = Math.min(regTry * 2, 30); });
  }
  setInterval(keepOn, 4000);
  function start() { mount(); schedule(); poll(); setInterval(tickRoute, 700); tickRoute(); watchSignOut(); setInterval(watchSignOut, 1500); loadPref(); keepOn(); setInterval(drawTick, 400); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
