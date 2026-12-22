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
  function sw(label, on, key, cb) {
    var r = el("div", "flex items-center justify-between py-1.5"); r.appendChild(el("span", "font-medium", label));
    var b = el("button", "ow-tap relative shrink-0 rounded-full transition " + (on ? "bg-teal" : "bg-ink/20 dark:bg-white/20"));
    b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", on ? "true" : "false"); b.setAttribute("aria-label", label); b.setAttribute("data-k", key);
    b.style.cssText = "width:36px;min-width:36px;height:23px;flex-shrink:0"; var k = el("span", "absolute rounded-full bg-white shadow"); k.style.cssText = "top:2.5px;width:18px;height:18px;left:" + (on ? "15.5px" : "2.5px"); b.appendChild(k);
    b.addEventListener("click", cb); r.appendChild(b); return r;
  }
  function small(t, key) { var p = el("p", "text-[12px] leading-snug", t); p.style.cssText = "margin:2px 0 6px;opacity:.75"; if (key) p.setAttribute("data-k", key); return p; }
  function pill(label, key, cb) { var b = el("button", "ow-edge shrink-0 rounded-lg border px-3 py-1.5 text-[13px] font-semibold", label); b.type = "button"; b.setAttribute("data-k", key); b.style.minHeight = "36px"; b.addEventListener("click", cb); return b; }
  function line(label, right) { var r = el("div", "flex items-center justify-between gap-3 py-1.5"); r.appendChild(el("span", "font-medium", label)); if (right) r.appendChild(right); return r; }
  function good(t, key) { var x = el("span", "text-[13px] font-semibold text-teal", t); if (key) x.setAttribute("data-k", key); return x; }
  function drawRow() {
    if (!rowEl || !rowEl.isConnected) return;
    var p = pref(), app = inApp(), st = npState(), canVib = app || !!navigator.vibrate;
    var sig = JSON.stringify([p, app, st, nst, es(), saving, canVib]); if (sig === rowSig) return; rowSig = sig;
    var f = document.activeElement && rowEl.contains(document.activeElement) ? document.activeElement.getAttribute("data-k") : null;
    rowEl.textContent = "";
    if (app) {
      if (st === "app_update_needed") {
        rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), pill(tx("Open Google Play", "Abrir Google Play"), "play", function () { try { if (T && T.openUrl) T.openUrl(PLAY); else location.href = PLAY; } catch (e) {} })));
        rowEl.appendChild(small(tx("This version of the app can only alert you while it is open. Update it in Google Play.", "Esta versión de la aplicación solo le avisa mientras está abierta. Actualícela en Google Play."), "state"));
      } else if (nst && nst.granted) {
        rowEl.appendChild(line(tx("Alerts on this phone", "Alertas en este celular"), good(tx("On", "Activadas"), "state")));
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
    if (p.dirty && !saving) rowEl.appendChild(small(tx("Saved on this device. We'll save it to your account when the connection is back.", "Guardado en este dispositivo. Lo guardaremos en su cuenta cuando vuelva la conexión."), "unsaved"));
    var t = el("div", "py-1.5"); t.appendChild(pill(tx("Test alert", "Probar alerta"), "test", function () { unlock(); var go_ = function () { card({ title: tx("This is how an alert looks", "Así se ve una alerta"), ttl: 4000 }); buzz(); }; loadChime(pref().chime).then(go_, go_); })); rowEl.appendChild(t);
    if (f) { var a = rowEl.querySelector('[data-k="' + f + '"]'); if (a) a.focus({ preventScroll: true }); }
  }
