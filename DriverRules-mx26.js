/* pen1 (Lee, 24 Dec 2026): the driver rules. When a driver is approved he reads each rule, ticks "I agree" on every one and
   signs his name with his finger. Tapping the signature box turns the screen sideways and gives him the whole screen to
   sign; OK brings the screen back. He cannot go online until it is signed (the server refuses, see ride_presence_set).
   The same small gate also reminds him of a ride he ended early that still needs his reason.
   The rule texts and RULES_VERSION change together and must match _ride_driver_rules_version() on the server. */
import { a as R, d as RD, s as sb, W as tr, L as Link, y as path } from "./index-DpAwH6VP.js";
const h = R.createElement;
export const RULES_VERSION = "ORR-2026-12-25-v2";
const RULES = [
  ["answer", "Answer in time", "Responda a tiempo", "There are two kinds of request. A VIP request is sent only to you: you have 90 seconds to answer. A Broadcast is sent to several drivers at once: you have 30 seconds. You always have three choices: accept, change the price, or decline. In a Broadcast, the ride is yours at once if you accept or offer a lower price. A higher price is a counter offer, and the passenger must accept it. If you don't answer in time, the request closes for you. Ignore two requests in a row and other drivers are asked before you in a Broadcast. Answer your next request and you move back up.", "Hay dos tipos de solicitud. La solicitud VIP se envía solo a usted: tiene 90 segundos para responder. La Difusión se envía a varios conductores a la vez: tiene 30 segundos. Siempre tiene tres opciones: aceptar, cambiar el precio o rechazar. En una Difusión, el viaje es suyo de inmediato si acepta u ofrece un precio más bajo. Un precio más alto es una contraoferta y el pasajero debe aceptarla. Si no responde a tiempo, la solicitud se cierra para usted. Si ignora dos solicitudes seguidas, en una Difusión se les pregunta primero a otros conductores. Responda la siguiente y vuelve a subir en la lista."],
  ["arrive", "Arrive on time", "Llegue a tiempo", "For a ride right now, go straight to the pickup as soon as you accept. For a ride booked for later, be at the pickup at the booked time. If you don't show up, the passenger can cancel at no cost, and it lowers your OneScore™.", "Si el viaje es para ya, vaya directo a la recogida apenas acepte. Si el viaje es programado, esté en la recogida a la hora acordada. Si no llega, el pasajero puede cancelar sin costo y eso baja su OneScore™."],
  ["finish", "Finish the ride", "Termine el viaje", "Take the passenger all the way to the drop-off. If you end a ride early, the app asks you why, and you have 24 hours to answer. The OneRide team decides, usually in 24 to 48 hours. Reason accepted: you are paid for the whole ride. Reason not accepted, or no reason: you are not paid for that ride when it was paid in the app, and it lowers your OneScore™.", "Lleve al pasajero hasta el destino. Si termina un viaje antes, la app le pregunta por qué y tiene 24 horas para responder. El equipo de OneRide decide, normalmente en 24 a 48 horas. Motivo aceptado: se le paga el viaje completo. Motivo no aceptado, o sin motivo: no se le paga ese viaje cuando se pagó en la app, y eso baja su OneScore™."],
  ["cancel", "Don't cancel", "No cancele", "Accept only rides you can do. Once you accept, the passenger stops looking for another driver and counts on you. If you cancel after accepting, the passenger is left without a ride, it counts against you, and it lowers your OneScore™.", "Acepte solo los viajes que sí puede hacer. Cuando usted acepta, el pasajero deja de buscar otro conductor y cuenta con usted. Si cancela después de aceptar, el pasajero se queda sin viaje, eso cuenta en su contra y baja su OneScore™."],
  ["pay", "Price and payment", "Precio y pago", "The price of the ride is the one in the app. If you want a different price, send a counter offer before you accept. Once the ride is accepted, the price is final: never ask the passenger for more money. On a ride paid in the app, the payment goes through the app, so never ask for cash.", "El precio del viaje es el de la app. Si quiere otro precio, envíe una contraoferta antes de aceptar. Cuando el viaje queda aceptado, el precio es definitivo: nunca le pida más dinero al pasajero. En un viaje pagado en la app, el pago se hace por la app: nunca pida efectivo."],
  ["car", "Your car", "Su carro", "Passengers choose you by the car they see in the app, so drive only the car you registered, clean and in good condition. Keep your license, insurance and papers up to date. When your license expires, the app sets you to offline until you send the new one.", "Los pasajeros lo eligen por el carro que ven en la app: maneje solo el carro que registró, limpio y en buen estado. Mantenga su licencia, seguro y papeles al día. Cuando su licencia vence, la app lo deja desconectado hasta que envíe la nueva."],
  ["respect", "Respect", "Respeto", "Treat every passenger with respect. No harassment, no discrimination, no alcohol or drugs, and follow the traffic rules. Breaking this rule can pause or end your access to OneRide.", "Trate a cada pasajero con respeto. Sin acoso, sin discriminación, sin alcohol ni drogas, y cumpla las normas de tránsito. Incumplir esta regla puede pausar o terminar su acceso a OneRide."],
  ["location", "Location", "Ubicación", "Keep your location on while you are online and during every ride. It is how nearby passengers find you on the map, and how your passenger follows you on the way to the pickup and during the ride. If the app cannot reach your phone, you are set to offline until you come back.", "Mantenga su ubicación activa mientras esté conectado y durante cada viaje. Así lo encuentran en el mapa los pasajeros cercanos, y así su pasajero lo sigue en camino a la recogida y durante el viaje. Si la app no logra comunicarse con su teléfono, usted queda desconectado hasta que vuelva."],
  ["account", "Your account", "Su cuenta", "Your account is only yours. The passenger agreed to ride with you: your name, your photo and your car. Never let another person drive with your account. If someone else drives with it, your access to OneRide can end.", "Su cuenta es solo suya. El pasajero aceptó viajar con usted: su nombre, su foto y su carro. Nunca deje que otra persona maneje con su cuenta. Si otra persona maneja con ella, su acceso a OneRide puede terminar."],
  ["consequences", "If you break the rules", "Si incumple las reglas", "Each rule says what happens when it is broken. In short: breaking these rules lowers your OneScore™, which passengers see when they choose a driver. It can also cost you the pay for a ride, and it can pause or end your access to OneRide.", "Cada regla dice qué pasa cuando se incumple. En resumen: incumplir estas reglas baja su OneScore™, que los pasajeros ven al elegir conductor. También puede costarle el pago de un viaje y puede pausar o terminar su acceso a OneRide."],
];
const CSS = "[data-ow=rules-screen]{background:#FAFAF8;color:#0B0F1A;--owr-card:#fff;--owr-line:rgba(11,15,26,.14)}.dark [data-ow=rules-screen]{background:#08090B;color:#FAFAF8;--owr-card:#1E2026;--owr-line:rgba(250,250,248,.18)}[data-ow=rules-screen] input::placeholder{color:currentColor;opacity:.5}";
const TEAL = "linear-gradient(110deg,#0a5f58,#0e8177)";

function goLandscape() {
  try {
    const el = document.documentElement, p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : null;
    Promise.resolve(p).then(() => screen.orientation && screen.orientation.lock ? screen.orientation.lock("landscape") : null).catch(() => {});
  } catch {}
}
function leaveLandscape() {
  try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch {}
  try { document.fullscreenElement && document.exitFullscreen && Promise.resolve(document.exitFullscreen()).catch(() => {}); } catch {}
}

/* The signing pad: always the whole screen, always sideways. Where the phone itself turns (the app asks it to), the pad
   simply fills it. Where it does not, the pad is drawn turned a quarter so the driver turns the phone. */
function SignPad({ lang, onOk, onCancel }) {
  const T = (en, es) => tr(lang, en, es), cv = R.useRef(null), S = R.useRef({ strokes: [], cur: null });
  const size = () => ({ vw: window.innerWidth, vh: window.innerHeight }), [vp, setVp] = R.useState(size), [n, setN] = R.useState(0), [warn, setWarn] = R.useState(!1);
  const port = vp.vh > vp.vw, W = port ? vp.vh : vp.vw, H = port ? vp.vw : vp.vh, BAR = 60, cw = Math.max(200, W - 24), ch = Math.max(120, H - BAR - 14);
  const paint = () => {
    const c = cv.current; if (!c) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), g = c.getContext("2d");
    if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch);
    g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(22, ch * 0.74); g.lineTo(cw - 22, ch * 0.74); g.stroke();
    g.fillStyle = "rgba(0,0,0,.4)"; g.font = "700 22px system-ui,sans-serif"; g.fillText("\u2715", 22, ch * 0.74 - 10);
    g.strokeStyle = "#0B0F1A"; g.lineWidth = 2.8; g.lineCap = "round"; g.lineJoin = "round";
    S.current.strokes.concat(S.current.cur ? [S.current.cur] : []).forEach((s) => { if (s.length < 2) return; g.beginPath(); g.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) g.lineTo(s[i][0], s[i][1]); g.stroke(); });
  };
  R.useEffect(() => {
    const f = () => { S.current = { strokes: [], cur: null }; setN(0); setWarn(!1); setVp(size()); };
    window.addEventListener("resize", f); window.addEventListener("orientationchange", f);
    const pv = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); document.body.style.overflow = pv; };
  }, []);
  R.useEffect(paint);
  const at = (ev) => { const c = cv.current, x = port ? ev.clientY : ev.clientX, y = port ? vp.vw - ev.clientX : ev.clientY; return [Math.max(0, Math.min(cw, x - c.offsetLeft)), Math.max(0, Math.min(ch, y - c.offsetTop))]; };
  const count = () => S.current.strokes.reduce((a, s) => a + Math.max(0, s.length - 1), 0);
  const down = (ev) => { ev.preventDefault(); try { cv.current.setPointerCapture(ev.pointerId); } catch {} S.current.cur = [at(ev)]; setWarn(!1); };
  const move = (ev) => { const s = S.current.cur; if (!s) return; ev.preventDefault(); const p = at(ev), q = s[s.length - 1]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 2.5) return; s.push(p); paint(); };
  const up = () => { const s = S.current.cur; if (!s) return; S.current.cur = null; s.length > 1 && S.current.strokes.push(s); setN(count()); };
  const clear = () => { S.current = { strokes: [], cur: null }; setN(0); setWarn(!1); paint(); };
  const ok = () => {
    const k = 1000 / cw, out = []; let L = 0, lo = 1e9, hi = -1e9;
    S.current.strokes.forEach((s) => { let px = null; s.forEach((p, i) => { const x = Math.round(p[0] * k), y = Math.round(p[1] * k); if (px && i < s.length - 1 && Math.abs(x - px[0]) + Math.abs(y - px[1]) < 4) return; out.push((px ? "L" : "M") + x + " " + y); px && L++; px = [x, y]; lo = Math.min(lo, x); hi = Math.max(hi, x); }); });
    let d = out.join(" ");
    if (L < 12 || hi - lo < 120) { setWarn(!0); return; }
    while (d.length > 19000) { const a = d.split(" L"); d = a.filter((_, i) => i === 0 || i % 2 === 1 || i === a.length - 1).join(" L"); }
    leaveLandscape(); onOk({ d, w: 1000, h: Math.round(1000 * ch / cw) });
  };
  const btn = (k, label, on, pri, dis) => h("button", { type: "button", "data-ow": k, onClick: on, disabled: !!dis, className: "ow-tap", style: { minHeight: 44, minWidth: 64, padding: "0 16px", borderRadius: 14, border: 0, fontSize: 15.5, fontWeight: 800, whiteSpace: "nowrap", color: pri ? "#fff" : "#0B0F1A", background: pri ? TEAL : "rgba(11,15,26,.1)", opacity: dis ? 0.45 : 1 } }, label);
  return h("div", { "data-ow": "sign-pad", "data-turned": port ? "css" : "screen", role: "dialog", "aria-modal": "true", "aria-label": T("Sign your name", "Firme su nombre"), style: { position: "fixed", inset: 0, zIndex: 960, background: "#fff", touchAction: "none", overflow: "hidden" } },
    h("div", { "data-ow": "sign-pad-turn", style: { position: "absolute", top: 0, left: 0, width: W, height: H, transformOrigin: "top left", transform: port ? "rotate(90deg) translateY(-100%)" : "none", color: "#0B0F1A", background: "#fff" } },
      h("div", { style: { height: BAR, display: "flex", alignItems: "center", gap: 8, padding: "0 12px", boxSizing: "border-box" } },
        h("b", { style: { fontSize: 16.5, fontWeight: 800, flex: "1 1 auto", minWidth: 0, whiteSpace: "nowrap", overflow: "hidden" } }, warn ? T("Sign your name across the line.", "Firme su nombre sobre la línea.") : T("Sign with your finger", "Firme con el dedo")),
        btn("sign-clear", T("Clear", "Borrar"), clear, !1, !n),
        btn("sign-cancel", T("Cancel", "Cancelar"), () => { leaveLandscape(); onCancel(); }, !1),
        btn("sign-ok", "OK", ok, !0, n < 12)),
      h("canvas", { ref: cv, "data-ow": "sign-canvas", onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, style: { display: "block", width: cw, height: ch, margin: "0 12px", borderRadius: 16, border: "1.5px dashed rgba(11,15,26,.35)", background: "#fff", touchAction: "none", boxSizing: "border-box" } })));
}

function Rules({ lang, st, onClose, onSigned }) {
  const T = (en, es) => tr(lang, en, es), ids = Array.isArray(st.ids) && st.ids.length ? st.ids : RULES.map((r) => r[0]), list = ids.map((id) => RULES.find((r) => r[0] === id)).filter(Boolean), stale = list.length !== ids.length || st.version !== RULES_VERSION;
  const [ok, setOk] = R.useState({}), [name, setName] = R.useState(""), [sig, setSig] = R.useState(null), [pad, setPad] = R.useState(!1), [busy, setBusy] = R.useState(!1), [err, setErr] = R.useState(""), [fin, setFin] = R.useState(!1), box = R.useRef(null);
  R.useEffect(() => {
    const pv = document.body.style.overflow; document.body.style.overflow = "hidden";
    const k = (ev) => { ev.key === "Escape" && !pad && onClose(); }; document.addEventListener("keydown", k);
    return () => { document.body.style.overflow = pv; document.removeEventListener("keydown", k); };
  }, [pad]);
  const n = list.filter((r) => ok[r[0]]).length, all = n === list.length, named = name.trim().length >= 3 && /\p{L}/u.test(name), ready = all && named && !!sig && !stale;
  const miss = [all ? null : T("tick every rule", "marque cada regla"), named ? null : T("type your name", "escriba su nombre"), sig ? null : T("sign", "firme")].filter(Boolean);
  const send = () => {
    if (!ready || busy) return;
    setBusy(!0); setErr("");
    Promise.resolve(sb.rpc("ride_driver_rules_sign", { p_version: st.version, p_lang: lang === "en" ? "en" : "es", p_agreed: ids, p_name: name.trim(), p_signature: sig.d, p_ua: String(navigator.userAgent || "").slice(0, 300) })).then((r) => {
      if (r && !r.error && r.data && r.data.ok) { setFin(!0); return; }
      const m = String((r && r.error && r.error.message) || "");
      setErr(/rules_changed/.test(m) ? T("The rules were updated. Close this and open it again.", "Las reglas se actualizaron. Cierre y abra de nuevo.") : /signature_required/.test(m) ? T("Sign your full name again.", "Firme su nombre completo otra vez.") : /name_required/.test(m) ? T("Type your full name.", "Escriba su nombre completo.") : /not_an_approved_driver/.test(m) ? T("You can sign once your driver profile is approved.", "Podrá firmar cuando aprobemos su perfil de conductor.") : T("Could not save. Try again.", "No se pudo guardar. Intente de nuevo."));
    }).catch(() => setErr(T("Could not save. Try again.", "No se pudo guardar. Intente de nuevo."))).finally(() => setBusy(!1));
  };
  const card = { background: "var(--owr-card)", borderRadius: 18, padding: 14, marginTop: 10, boxShadow: "0 1px 3px rgba(0,0,0,.08)" };
  const head = h("div", { style: { flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "calc(10px + env(safe-area-inset-top)) 10px 8px 18px" } },
    h("h2", { style: { fontSize: 20, fontWeight: 800, margin: 0, lineHeight: 1.2 } }, T("OneRide driver rules", "Reglas del conductor")),
    h("button", { type: "button", "data-ow": "rules-x", "aria-label": T("Close", "Cerrar"), onClick: onClose, className: "ow-tap", style: { width: 44, height: 44, flex: "none", border: 0, borderRadius: 22, background: "rgba(128,128,128,.16)", color: "inherit", display: "grid", placeItems: "center" } },
      h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0 }, h("path", { d: "M6 6l12 12M18 6 6 18" }))));
  if (fin) return h("div", { "data-ow": "rules-screen", role: "dialog", "aria-modal": "true", style: { position: "fixed", inset: 0, zIndex: 950, display: "flex", flexDirection: "column" } }, h("style", null, CSS), head,
    h("div", { "data-ow": "rules-done", role: "status", style: { flex: "1 1 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 24, textAlign: "center" } },
      h("span", { "aria-hidden": !0, style: { width: 72, height: 72, borderRadius: 36, display: "grid", placeItems: "center", background: TEAL, color: "#fff", fontSize: 36, fontWeight: 800 } }, "\u2713"),
      h("b", { style: { fontSize: 20, fontWeight: 800 } }, T("Signed. You can go online now.", "Firmado. Ya puede conectarse.")),
      h("button", { type: "button", "data-ow": "rules-finish", autoFocus: !0, onClick: onSigned, className: "btn-primary", style: { minHeight: 50, minWidth: 180, marginTop: 6 } }, T("Done", "Listo"))));
  return h("div", { "data-ow": "rules-screen", role: "dialog", "aria-modal": "true", "aria-label": T("OneRide driver rules", "Reglas del conductor"), style: { position: "fixed", inset: 0, zIndex: 950, display: "flex", flexDirection: "column" } },
    h("style", null, CSS), head,
    h("div", { ref: box, "data-ow": "rules-body", style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: "0 16px 18px" } },
      h("div", { style: { maxWidth: 560, margin: "0 auto" } },
        h("p", { style: { fontSize: 15, lineHeight: 1.4, margin: "2px 2px 4px", opacity: 0.85 } }, T("Read each rule and tick I agree. Then sign at the bottom.", "Lea cada regla y marque Acepto. Luego firme abajo.")),
        stale ? h("p", { role: "alert", style: { ...card, fontWeight: 700 } }, T("The rules were updated. Close the app and open it again.", "Las reglas se actualizaron. Cierre la app y ábrala de nuevo.")) : null,
        list.map(([id, ten, tes, en, es], i) => { const on = !!ok[id]; return h("section", { key: id, "data-ow": "rule-" + id, style: card },
          h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, i + 1 + ". " + T(ten, tes)),
          h("p", { style: { fontSize: 15, lineHeight: 1.45, margin: "6px 0 12px" } }, T(en, es)),
          h("button", { type: "button", role: "checkbox", "aria-checked": on, "data-ow": "rule-agree-" + id, onClick: () => setOk((o) => ({ ...o, [id]: !o[id] })), className: "ow-tap", style: { minHeight: 46, display: "inline-flex", alignItems: "center", gap: 10, padding: "0 16px 0 12px", borderRadius: 14, border: 0, fontSize: 15.5, fontWeight: 800, color: on ? "#fff" : "inherit", background: on ? TEAL : "rgba(128,128,128,.16)" } },
            h("span", { "aria-hidden": !0, style: { width: 24, height: 24, borderRadius: 7, display: "grid", placeItems: "center", fontSize: 16, lineHeight: 1, background: on ? "rgba(255,255,255,.22)" : "transparent", border: on ? "0" : "2px solid currentColor", boxSizing: "border-box" } }, on ? "\u2713" : ""),
            T("I agree", "Acepto"))); }),
        h("section", { "data-ow": "rules-sign", style: card },
          h("b", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, T("Sign", "Firme")),
          h("p", { style: { fontSize: 15, lineHeight: 1.45, margin: "6px 0 12px" } }, T("I have read these rules and I agree to follow them.", "Leí estas reglas y acepto cumplirlas.")),
          h("label", { style: { display: "block", fontSize: 13.5, fontWeight: 700, opacity: 0.8 } }, T("Your full name", "Su nombre completo"),
            h("input", { type: "text", "data-ow": "rules-name", value: name, maxLength: 120, autoComplete: "name", autoCapitalize: "words", onChange: (ev) => setName(ev.target.value), style: { display: "block", width: "100%", boxSizing: "border-box", height: 50, marginTop: 6, padding: "0 14px", borderRadius: 14, border: "1px solid var(--owr-line)", background: "transparent", color: "inherit", fontSize: 16, fontWeight: 600 } })),
          h("span", { style: { display: "block", fontSize: 13.5, fontWeight: 700, opacity: 0.8, marginTop: 14 } }, T("Your signature", "Su firma")),
          h("button", { type: "button", "data-ow": "rules-sign-box", "data-signed": sig ? "1" : "0", onClick: () => { goLandscape(); setPad(!0); }, className: "ow-tap", "aria-label": sig ? T("Sign again", "Firmar de nuevo") : T("Tap here to sign", "Toque aquí para firmar"), style: { display: "grid", placeItems: "center", width: "100%", height: 118, marginTop: 6, padding: 6, borderRadius: 16, border: sig ? "1.5px solid rgba(20,184,166,.7)" : "1.5px dashed var(--owr-line)", background: "#fff", color: "#0B0F1A", boxSizing: "border-box" } },
            sig ? h("svg", { viewBox: "0 0 " + sig.w + " " + sig.h, preserveAspectRatio: "xMidYMid meet", style: { width: "100%", height: "100%" }, "aria-hidden": !0 }, h("path", { d: sig.d, fill: "none", stroke: "#0B0F1A", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" }))
              : h("span", { style: { textAlign: "center", lineHeight: 1.35 } }, h("b", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, T("Tap here to sign", "Toque aquí para firmar")), h("span", { style: { display: "block", fontSize: 13.5, opacity: 0.7 } }, T("The screen turns sideways so you have room.", "La pantalla se pone de lado para que tenga espacio.")))),
          sig ? h("p", { style: { fontSize: 13.5, margin: "6px 2px 0", opacity: 0.75 } }, T("Tap the box to sign again.", "Toque el recuadro para firmar de nuevo.")) : null))),
    h("div", { "data-ow": "rules-foot", style: { flex: "none", padding: "10px 16px calc(12px + var(--ow-sab,env(safe-area-inset-bottom)))", boxShadow: "0 -1px 0 rgba(128,128,128,.25)" } },
      h("div", { style: { maxWidth: 560, margin: "0 auto" } },
        err ? h("p", { role: "alert", "data-ow": "rules-err", style: { fontSize: 14, fontWeight: 700, margin: "0 2px 8px", color: "#e11d48" } }, err) : h("p", { "data-ow": "rules-left", "aria-live": "polite", style: { fontSize: 13.5, fontWeight: 700, margin: "0 2px 8px", opacity: 0.8 } }, n + T(" of ", " de ") + list.length + T(" agreed", " aceptadas") + (miss.length ? ". " + T("Still to do: ", "Falta: ") + miss.join(", ") + "." : ".")),
        h("button", { type: "button", "data-ow": "rules-send", disabled: !ready || busy, onClick: send, className: "btn-primary", style: { width: "100%", minHeight: 52, opacity: ready ? 1 : 0.5 } }, busy ? "\u2026" : T("Sign and continue", "Firmar y continuar")))),
    pad ? RD.createPortal(h(SignPad, { lang, onOk: (s) => { setSig(s); setPad(!1); setErr(""); }, onCancel: () => setPad(!1) }), document.body) : null);
}

let OWNER = null;
/* Mounted on the driver's home. Shows nothing unless there is something to do. */
export function OwDriverGate({ lang }) {
  const T = (en, es) => tr(lang, en, es), me = R.useRef({}), [own, setOwn] = R.useState(!1), [st, setSt] = R.useState(null), [ee, setEe] = R.useState([]), [open, setOpen] = R.useState(!1), [n, setN] = R.useState(0);
  R.useEffect(() => { if (!OWNER) { OWNER = me.current; setOwn(!0); } return () => { if (OWNER === me.current) OWNER = null; }; }, []);
  R.useEffect(() => {
    if (!own) return undefined;
    let live = !0;
    Promise.resolve(sb.rpc("ride_driver_rules_state")).then((r) => { live && r && !r.error && r.data && setSt(r.data); }).catch(() => {});
    Promise.resolve(sb.rpc("ride_early_ends_mine")).then((r) => { live && r && !r.error && Array.isArray(r.data) && setEe(r.data); }).catch(() => {});
    return () => { live = !1; };
  }, [own, n]);
  R.useEffect(() => {
    if (!own) return undefined;
    const f = () => { setOpen(!0); setN((x) => x + 1); };
    window.addEventListener("ow-driver-rules", f);
    try { new URLSearchParams(window.location.search).get("rules") === "1" && setOpen(!0); } catch {}
    return () => window.removeEventListener("ow-driver-rules", f);
  }, [own]);
  if (!own) return null;
  const need = !!(st && st.needed), todo = ee.filter((x) => x && x.status === "needs_reason");
  const card = { borderRadius: 16, padding: 14, marginBottom: 10, background: "rgba(245,158,11,.13)", border: "1px solid rgba(245,158,11,.5)" };
  return h(R.Fragment, null,
    need ? h("section", { "data-ow": "driver-rules-card", style: card },
      h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, T("Sign the driver rules to go online", "Firme las reglas del conductor para conectarse")),
      h("p", { style: { fontSize: 14, lineHeight: 1.4, margin: "6px 0 12px", opacity: 0.88 } }, T("Ten short rules. Tick each one, then sign. About two minutes.", "Diez reglas cortas. Marque cada una y firme. Unos dos minutos.")),
      h("button", { type: "button", "data-ow": "driver-rules-open", onClick: () => setOpen(!0), className: "btn-primary", style: { width: "100%", minHeight: 48 } }, T("Read and sign", "Leer y firmar"))) : null,
    todo.map((x) => h("section", { key: x.ride_id, "data-ow": "early-end-card", style: card },
      h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, T("A ride you ended early needs your reason", "Un viaje que terminó antes necesita su motivo")),
      h("p", { style: { fontSize: 14, lineHeight: 1.4, margin: "6px 0 12px", opacity: 0.88 } }, T("Answer within 24 hours. No reason lowers your OneScore.", "Responda en 24 horas. Sin motivo, baja su OneScore.")),
      h(Link, { to: path("oneride", "/r/" + x.ride_id), "data-ow": "early-end-open", className: "btn-primary", style: { display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 48, boxSizing: "border-box" } }, T("Give your reason", "Dar su motivo")))),
    open && st && !st.signed && need ? RD.createPortal(h(Rules, { lang, st, onClose: () => setOpen(!1), onSigned: () => { setOpen(!1); setN((x) => x + 1); try { window.dispatchEvent(new Event("ow-driver-rules-signed")); } catch {} } }), document.body) : null);
}
