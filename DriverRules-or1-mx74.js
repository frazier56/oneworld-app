/* pen1 (Lee, 24 Dec 2026): the driver rules. When a driver is approved he reads each rule, ticks "I agree" on every one and
   signs his name with his finger. Tapping the signature box turns the screen sideways and gives him the whole screen to
   sign; OK brings the screen back. He cannot go online until it is signed (the server refuses, see ride_presence_set).
   The same small gate also reminds him of a ride he ended early that still needs his reason.
   The rule texts and RULES_VERSION change together and must match _ride_driver_rules_version() on the server. */
import { a as R, d as RD, s as sb, W as tr, L as Link, y as path, u as useOneId } from "./index-DpAwH6VP.js";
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

/* One draft for the whole app, outside React: a screen that is drawn again, or a page that reloads, finds everything where the driver left it.
   Kept two hours, per member and per version of the rules. The strokes of the signature stay in memory only. */
const KEY = "ow_rules_draft", WEL = "ow_rules_welcome", subs = new Set();
const fresh = () => ({ me: "", v: "", open: !1, pad: !1, ok: {}, name: "", sig: null, strokes: null, busy: !1, err: "", sent: !1, welcome: !1 });
let D = fresh();
const store = {
  put(p) {
    D = { ...D, ...p };
    try { window.__owEd = !!D.open; } catch {}
    try { D.me && (D.open || D.sent) ? sessionStorage.setItem(KEY, JSON.stringify({ me: D.me, v: D.v, at: Date.now(), open: D.open, ok: D.ok, name: D.name, sent: D.sent })) : sessionStorage.removeItem(KEY); } catch {}
    subs.forEach((f) => f());
  },
  /* another member on the same phone starts clean */
  load(me) {
    if (!me || D.me === me) return;
    D = { ...fresh(), me };
    try { const x = JSON.parse(sessionStorage.getItem(KEY) || "null"); x && x.me === me && Date.now() - x.at < 72e5 && (D = { ...D, v: x.v, open: !!x.open, ok: x.ok || {}, name: x.name || "", sent: !!x.sent }); } catch {}
    try { const w = JSON.parse(sessionStorage.getItem(WEL) || "null"); w && w.me === me && Date.now() - w.at < 6e5 && (D = { ...D, welcome: !0, open: !1, sent: !1 }); } catch {}
    try { window.__owEd = !!D.open; } catch {}
    subs.forEach((f) => f());
  },
  done() {
    try { sessionStorage.setItem(WEL, JSON.stringify({ me: D.me, at: Date.now() })); } catch {}
    store.put({ ...fresh(), me: D.me, welcome: !0 });
    try { window.dispatchEvent(new Event("ow-driver-rules-signed")); } catch {}
  },
};
const useDraft = () => { const [, f] = R.useState(0); R.useEffect(() => { const g = () => f((x) => x + 1); subs.add(g); g(); return () => { subs.delete(g); }; }, []); return D; };

/* Sending lives here too, so the answer is not lost with the screen. The server keeps one signature per version: sent twice is still one. */
function sendSigned(lang, st, ids, sig) {
  if (D.busy) return;
  const T = (en, es) => tr(lang, en, es), me = D.me, again = T("Could not save. Check your connection and try again.", "No se pudo guardar. Revise su conexión e intente de nuevo.");
  store.put({ busy: !0, err: "", sent: !0 });
  const late = new Promise((r) => setTimeout(() => r({ error: { message: "late" } }), 2e4));
  Promise.race([Promise.resolve(sb.rpc("ride_driver_rules_sign", { p_version: st.version, p_lang: lang === "en" ? "en" : "es", p_agreed: ids, p_name: D.name.trim(), p_signature: sig.d, p_ua: String(navigator.userAgent || "").slice(0, 300) })), late]).catch(() => null).then((r) => {
    if (D.me !== me) return;
    if (r && !r.error && r.data && r.data.ok) return store.done();
    const m = String((r && r.error && r.error.message) || ""), no = /rules_changed|signature_required|name_required|not_an_approved_driver/.test(m);
    store.put({ busy: !1, sent: !no && D.sent, sig: /signature_required/.test(m) ? null : D.sig, err: /rules_changed/.test(m) ? T("The rules were updated. Close this and open it again.", "Las reglas se actualizaron. Cierre y abra de nuevo.") : /signature_required/.test(m) ? T("Sign your full name again.", "Firme su nombre completo otra vez.") : /name_required/.test(m) ? T("Type your full name.", "Escriba su nombre completo.") : /not_an_approved_driver/.test(m) ? T("You can sign once your driver profile is approved.", "Podrá firmar cuando aprobemos su perfil de conductor.") : again });
  });
}

/* The signing pad: always the whole screen, always sideways. Held upright, the pad is drawn turned a quarter and the driver turns the phone.
   It never asks the phone for full screen or for a turn: in the Android app that drew the line a quarter inch off the finger and could throw the page away.
   Every size and every touch is measured on the pad itself, never on the window. */
function SignPad({ lang, onOk, onCancel }) {
  const T = (en, es) => tr(lang, en, es), root = R.useRef(null), cv = R.useRef(null), S = R.useRef(D.strokes || { strokes: [], cur: null, id: null, cw: 0, ch: 0 });
  D.strokes = S.current;
  const [vp, setVp] = R.useState({ vw: window.innerWidth, vh: window.innerHeight }), [n, setN] = R.useState(() => S.current.strokes.reduce((a, s) => a + Math.max(0, s.length - 1), 0)), [warn, setWarn] = R.useState(!1);
  const port = vp.vh > vp.vw, W = port ? vp.vh : vp.vw, H = port ? vp.vw : vp.vh, BAR = 60, cw = Math.max(200, W - 24), ch = Math.max(120, H - BAR - 14);
  /* the screen changed size (keyboard, bars, a turn): what is already signed stays and is fitted to the new pad */
  { const q = S.current; if (q.cw && (q.cw !== cw || q.ch !== ch)) { const k = Math.min(cw / q.cw, ch / q.ch); q.strokes = q.strokes.map((s) => s.map((p) => [p[0] * k, p[1] * k])); q.cur = null; q.id = null; } q.cw = cw; q.ch = ch; }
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
    const f = () => { const e = root.current; if (!e) return; const vw = e.clientWidth, vh = e.clientHeight; vw && vh && setVp((o) => (o.vw === vw && o.vh === vh ? o : { vw, vh })); };
    try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch {}
    f(); let ro = null; try { ro = new ResizeObserver(f); ro.observe(root.current); } catch {}
    window.addEventListener("resize", f); window.addEventListener("orientationchange", f);
    const pv = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { ro && ro.disconnect(); window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); document.body.style.overflow = pv; };
  }, []);
  R.useEffect(paint);
  /* where the finger is on the canvas as it is really drawn on the glass */
  const at = (ev) => { const r = cv.current.getBoundingClientRect(), x = port ? (ev.clientY - r.top) * cw / r.height : (ev.clientX - r.left) * cw / r.width, y = port ? (r.right - ev.clientX) * ch / r.width : (ev.clientY - r.top) * ch / r.height; return [Math.max(0, Math.min(cw, x)), Math.max(0, Math.min(ch, y))]; };
  const count = () => S.current.strokes.reduce((a, s) => a + Math.max(0, s.length - 1), 0);
  const down = (ev) => { ev.preventDefault(); if (S.current.cur) return; S.current.id = ev.pointerId; try { cv.current.setPointerCapture(ev.pointerId); } catch {} S.current.cur = [at(ev)]; setWarn(!1); };
  const move = (ev) => { const s = S.current.cur; if (!s || ev.pointerId !== S.current.id) return; ev.preventDefault(); const p = at(ev), q = s[s.length - 1]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 2.5) return; s.push(p); paint(); };
  const up = (ev) => { const s = S.current.cur; if (!s || (ev && ev.pointerId !== S.current.id)) return; S.current.cur = null; s.length > 1 && S.current.strokes.push(s); setN(count()); };
  const clear = () => { S.current.strokes = []; S.current.cur = null; setN(0); setWarn(!1); paint(); };
  const ok = () => {
    const k = 1000 / cw, out = []; let L = 0, lo = 1e9, hi = -1e9;
    S.current.strokes.forEach((s) => { let px = null; s.forEach((p, i) => { const x = Math.round(p[0] * k), y = Math.round(p[1] * k); if (px && i < s.length - 1 && Math.abs(x - px[0]) + Math.abs(y - px[1]) < 4) return; out.push((px ? "L" : "M") + x + " " + y); px && L++; px = [x, y]; lo = Math.min(lo, x); hi = Math.max(hi, x); }); });
    let d = out.join(" ");
    if (L < 12 || hi - lo < 120) { setWarn(!0); return; }
    while (d.length > 19000) { const a = d.split(" L"); d = a.filter((_, i) => i === 0 || i % 2 === 1 || i === a.length - 1).join(" L"); }
    onOk({ d, w: 1000, h: Math.round(1000 * ch / cw) });
  };
  const btn = (k, label, on, pri, dis) => h("button", { type: "button", "data-ow": k, onClick: on, disabled: !!dis, className: "ow-tap", style: { minHeight: 44, minWidth: 64, padding: "0 16px", borderRadius: 14, border: 0, fontSize: 15.5, fontWeight: 800, whiteSpace: "nowrap", color: pri ? "#fff" : "#0B0F1A", background: pri ? TEAL : "rgba(11,15,26,.1)", opacity: dis ? 0.45 : 1 } }, label);
  return h("div", { ref: root, "data-ow": "sign-pad", "data-turned": port ? "css" : "screen", role: "dialog", "aria-modal": "true", "aria-label": T("Sign your name", "Firme su nombre"), style: { position: "fixed", inset: 0, zIndex: 960, background: "#fff", touchAction: "none", overflow: "hidden" } },
    h("div", { "data-ow": "sign-pad-turn", style: { position: "absolute", top: 0, left: 0, width: W, height: H, transformOrigin: "top left", transform: port ? "rotate(90deg) translateY(-100%)" : "none", color: "#0B0F1A", background: "#fff" } },
      h("div", { style: { height: BAR, display: "flex", alignItems: "center", gap: 8, padding: "0 12px", boxSizing: "border-box" } },
        h("b", { style: { fontSize: 16.5, fontWeight: 800, flex: "1 1 auto", minWidth: 0, whiteSpace: "nowrap", overflow: "hidden" } }, warn ? T("Sign your name across the line.", "Firme su nombre sobre la línea.") : T("Sign with your finger", "Firme con el dedo")),
        btn("sign-clear", T("Clear", "Borrar"), clear, !1, !n),
        btn("sign-cancel", T("Cancel", "Cancelar"), onCancel, !1),
        btn("sign-ok", "OK", ok, !0, n < 12)),
      h("canvas", { ref: cv, "data-ow": "sign-canvas", onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, style: { display: "block", width: cw, height: ch, margin: "0 12px", borderRadius: 16, outline: "1.5px dashed rgba(11,15,26,.35)", outlineOffset: -1.5, background: "#fff", touchAction: "none" } })));
}

function Rules({ lang, st, onClose }) {
  const T = (en, es) => tr(lang, en, es), ids = Array.isArray(st.ids) && st.ids.length ? st.ids : RULES.map((r) => r[0]), list = ids.map((id) => RULES.find((r) => r[0] === id)).filter(Boolean), stale = list.length !== ids.length || st.version !== RULES_VERSION;
  const { ok, name, sig, pad, busy, err } = useDraft(), box = R.useRef(null);
  R.useEffect(() => { D.v !== st.version && store.put({ v: st.version, ...(D.v ? { ok: {}, sig: null, strokes: null } : {}) }); }, [st.version]);
  R.useEffect(() => {
    const pv = document.body.style.overflow; document.body.style.overflow = "hidden";
    const k = (ev) => { ev.key === "Escape" && !pad && onClose(); }; document.addEventListener("keydown", k);
    return () => { document.body.style.overflow = pv; document.removeEventListener("keydown", k); };
  }, [pad]);
  const n = list.filter((r) => ok[r[0]]).length, all = n === list.length, named = name.trim().length >= 3 && /\p{L}/u.test(name), ready = all && named && !!sig && !stale;
  const miss = [all ? null : T("tick every rule", "marque cada regla"), named ? null : T("type your name", "escriba su nombre"), sig ? null : T("sign", "firme")].filter(Boolean);
  const send = () => { ready && !busy && sendSigned(lang, st, ids, sig); };
  /* OK on the pad is the last step when the rest is done: it saves at once. Otherwise the page says what is missing. */
  const signed = (x) => { store.put({ sig: x, pad: !1, err: "" }); all && named && !stale && sendSigned(lang, st, ids, x); };
  const card = { background: "var(--owr-card)", borderRadius: 18, padding: 14, marginTop: 10, boxShadow: "0 1px 3px rgba(0,0,0,.08)" };
  const head = h("div", { style: { flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "calc(10px + env(safe-area-inset-top)) 10px 8px 18px" } },
    h("h2", { style: { fontSize: 20, fontWeight: 800, margin: 0, lineHeight: 1.2 } }, T("OneRide driver rules", "Reglas del conductor")),
    h("button", { type: "button", "data-ow": "rules-x", "aria-label": T("Close", "Cerrar"), onClick: onClose, className: "ow-tap", style: { width: 44, height: 44, flex: "none", border: 0, borderRadius: 22, background: "rgba(128,128,128,.16)", color: "inherit", display: "grid", placeItems: "center" } },
      h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0 }, h("path", { d: "M6 6l12 12M18 6 6 18" }))));
  return h("div", { "data-ow": "rules-screen", role: "dialog", "aria-modal": "true", "aria-label": T("OneRide driver rules", "Reglas del conductor"), style: { position: "fixed", inset: 0, zIndex: 950, display: "flex", flexDirection: "column" } },
    h("style", null, CSS), head,
    h("div", { ref: box, "data-ow": "rules-body", style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: "0 16px 18px" } },
      h("div", { style: { maxWidth: 560, margin: "0 auto" } },
        h("p", { style: { fontSize: 15, lineHeight: 1.4, margin: "2px 2px 4px", opacity: 0.85 } }, T("Read each rule and tick I agree. Then sign at the bottom.", "Lea cada regla y marque Acepto. Luego firme abajo.")),
        stale ? h("p", { role: "alert", style: { ...card, fontWeight: 700 } }, T("The rules were updated. Close the app and open it again.", "Las reglas se actualizaron. Cierre la app y ábrala de nuevo.")) : null,
        list.map(([id, ten, tes, en, es], i) => { const on = !!ok[id]; return h("section", { key: id, "data-ow": "rule-" + id, style: card },
          h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, i + 1 + ". " + T(ten, tes)),
          h("p", { style: { fontSize: 15, lineHeight: 1.45, margin: "6px 0 12px" } }, T(en, es)),
          h("button", { type: "button", role: "checkbox", "aria-checked": on, "data-ow": "rule-agree-" + id, onClick: () => store.put({ ok: { ...D.ok, [id]: !D.ok[id] } }), className: "ow-tap", style: { minHeight: 46, display: "inline-flex", alignItems: "center", gap: 10, padding: "0 16px 0 12px", borderRadius: 14, border: 0, fontSize: 15.5, fontWeight: 800, color: on ? "#fff" : "inherit", background: on ? TEAL : "rgba(128,128,128,.16)" } },
            h("span", { "aria-hidden": !0, style: { width: 24, height: 24, borderRadius: 7, display: "grid", placeItems: "center", fontSize: 16, lineHeight: 1, background: on ? "rgba(255,255,255,.22)" : "transparent", border: on ? "0" : "2px solid currentColor", boxSizing: "border-box" } }, on ? "\u2713" : ""),
            T("I agree", "Acepto"))); }),
        h("section", { "data-ow": "rules-sign", style: card },
          h("b", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, T("Sign", "Firme")),
          h("p", { style: { fontSize: 15, lineHeight: 1.45, margin: "6px 0 12px" } }, T("I have read these rules and I agree to follow them.", "Leí estas reglas y acepto cumplirlas.")),
          h("label", { style: { display: "block", fontSize: 13.5, fontWeight: 700, opacity: 0.8 } }, T("Your full name", "Su nombre completo"),
            h("input", { type: "text", "data-ow": "rules-name", value: name, maxLength: 120, autoComplete: "name", autoCapitalize: "words", onChange: (ev) => store.put({ name: ev.target.value }), style: { display: "block", width: "100%", boxSizing: "border-box", height: 50, marginTop: 6, padding: "0 14px", borderRadius: 14, border: "1px solid var(--owr-line)", background: "transparent", color: "inherit", fontSize: 16, fontWeight: 600 } })),
          h("span", { style: { display: "block", fontSize: 13.5, fontWeight: 700, opacity: 0.8, marginTop: 14 } }, T("Your signature", "Su firma")),
          h("button", { type: "button", "data-ow": "rules-sign-box", "data-signed": sig ? "1" : "0", disabled: busy, onClick: () => store.put({ pad: !0, strokes: null }), className: "ow-tap", "aria-label": sig ? T("Sign again", "Firmar de nuevo") : T("Tap here to sign", "Toque aquí para firmar"), style: { display: "grid", placeItems: "center", width: "100%", height: 118, marginTop: 6, padding: 6, borderRadius: 16, border: sig ? "1.5px solid rgba(20,184,166,.7)" : "1.5px dashed var(--owr-line)", background: "#fff", color: "#0B0F1A", boxSizing: "border-box" } },
            sig ? h("svg", { viewBox: "0 0 " + sig.w + " " + sig.h, preserveAspectRatio: "xMidYMid meet", style: { width: "100%", height: "100%" }, "aria-hidden": !0 }, h("path", { d: sig.d, fill: "none", stroke: "#0B0F1A", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" }))
              : h("span", { style: { textAlign: "center", lineHeight: 1.35 } }, h("b", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, T("Tap here to sign", "Toque aquí para firmar")), h("span", { style: { display: "block", fontSize: 13.5, opacity: 0.7 } }, T("Then turn your phone sideways.", "Luego gire el teléfono de lado.")))),
          sig ? h("p", { style: { fontSize: 13.5, margin: "6px 2px 0", opacity: 0.75 } }, T("Tap the box to sign again.", "Toque el recuadro para firmar de nuevo.")) : null))),
    h("div", { "data-ow": "rules-foot", style: { flex: "none", padding: "10px 16px calc(12px + var(--ow-sab,env(safe-area-inset-bottom)))", boxShadow: "0 -1px 0 rgba(128,128,128,.25)" } },
      h("div", { style: { maxWidth: 560, margin: "0 auto" } },
        err ? h("p", { role: "alert", "data-ow": "rules-err", style: { fontSize: 14, fontWeight: 700, margin: "0 2px 8px", color: "#e11d48" } }, err) : h("p", { "data-ow": "rules-left", "aria-live": "polite", style: { fontSize: 13.5, fontWeight: 700, margin: "0 2px 8px", opacity: 0.8 } }, n + T(" of ", " de ") + list.length + T(" agreed", " aceptadas") + (miss.length ? ". " + T("Still to do: ", "Falta: ") + miss.join(", ") + "." : ".")),
        h("button", { type: "button", "data-ow": "rules-send", disabled: !ready || busy, onClick: send, className: "btn-primary", style: { width: "100%", minHeight: 52, opacity: ready ? 1 : 0.5 } }, busy ? T("Saving\u2026", "Guardando\u2026") : T("Sign and continue", "Firmar y continuar")))),
    pad ? RD.createPortal(h(SignPad, { lang, onOk: signed, onCancel: () => store.put({ pad: !1, strokes: null }) }), document.body) : null);
}

/* Lee, 25 Dec 2026, 11:45 p.m.: the driver finishes the rules, is welcomed, and Continue takes him to the switch. */
function Welcome({ lang }) {
  const T = (en, es) => tr(lang, en, es);
  R.useEffect(() => { const pv = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = pv; }; }, []);
  const go = () => { try { sessionStorage.removeItem(WEL); } catch {} store.put({ welcome: !1 }); toSwitch(12); };
  return h("div", { "data-ow": "rules-screen", role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-welcome-t", style: { position: "fixed", inset: 0, zIndex: 950, display: "flex", flexDirection: "column", overflowY: "auto" } }, h("style", null, CSS),
    h("div", { "data-ow": "rules-done", role: "status", style: { flex: "1 0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, maxWidth: 440, width: "100%", margin: "0 auto", boxSizing: "border-box", padding: "calc(24px + env(safe-area-inset-top)) 24px 16px", textAlign: "center" } },
      h("span", { "aria-hidden": !0, style: { width: 84, height: 84, borderRadius: 42, display: "grid", placeItems: "center", background: TEAL, color: "#fff" } }, h("svg", { width: 42, height: 42, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" }, h("path", { d: "m5 12.5 4.5 4.5L19 7.5" }))),
      h("h2", { id: "ow-welcome-t", style: { fontSize: 26, fontWeight: 800, lineHeight: 1.15, margin: "4px 0 0", textWrap: "balance" } }, T("Congratulations! Welcome to OneRide", "¡Felicitaciones! Le damos la bienvenida a OneRide")),
      h("p", { style: { fontSize: 17, lineHeight: 1.45, margin: 0, textWrap: "pretty" } }, T("You finished the driver rules. You are now an official OneRide driver.", "Completó las reglas del conductor. Ya hace parte oficial de los conductores de OneRide.")),
      h("p", { style: { fontSize: 17, lineHeight: 1.45, margin: 0, textWrap: "pretty" } }, T("Tap Continue, then turn on the Online switch to start driving.", "Toque Continuar y luego active el interruptor En línea para empezar a manejar.")),
      h("p", { style: { fontSize: 15.5, lineHeight: 1.45, margin: 0, opacity: 0.8, textWrap: "pretty" } }, T("You are well on your way to making additional income for yourself and your family.", "Va por buen camino para generar ingresos adicionales para usted y su familia."))),
    h("div", { style: { flex: "none", padding: "10px 16px calc(16px + var(--ow-sab,env(safe-area-inset-bottom)))" } },
      h("button", { type: "button", "data-ow": "rules-finish", autoFocus: !0, onClick: go, className: "btn-primary", style: { display: "block", width: "100%", maxWidth: 440, minHeight: 54, margin: "0 auto" } }, T("Continue", "Continuar"))));
}
/* Show the switch, do not press it: going online is the driver's own choice. */
function toSwitch(tries) {
  const e = document.querySelector('[data-ow="presence-online"]');
  if (!e || e.disabled) { tries > 0 && setTimeout(() => toSwitch(tries - 1), 250); return; }
  try {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    e.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); e.focus({ preventScroll: !0 });
    e.style.borderRadius = "24px"; e.setAttribute("data-ow-glow", "1");
    const a = e.animate(calm ? [{ boxShadow: "0 0 0 4px rgba(21,194,178,.9)" }, { boxShadow: "0 0 0 4px rgba(21,194,178,.9)" }] : [{ boxShadow: "0 0 0 0 rgba(21,194,178,.95)" }, { boxShadow: "0 0 0 14px rgba(21,194,178,0)" }], { duration: calm ? 6e3 : 1200, iterations: calm ? 1 : 5 });
    a.onfinish = () => e.removeAttribute("data-ow-glow");
  } catch {}
}

let OWNER = null;
/* Mounted on the driver's home. Shows nothing unless there is something to do. */
export function OwDriverGate({ lang }) {
  const T = (en, es) => tr(lang, en, es), me = R.useRef({}), [own, setOwn] = R.useState(!1), [st, setSt] = R.useState(null), [ee, setEe] = R.useState([]), [bad, setBad] = R.useState(!1), [n, setN] = R.useState(0), { userId } = useOneId(), { open, welcome } = useDraft(), setOpen = (v) => store.put({ open: v });
  R.useEffect(() => { store.load(userId); }, [userId]);
  R.useEffect(() => { if (!OWNER) { OWNER = me.current; setOwn(!0); } return () => { if (OWNER === me.current) OWNER = null; }; }, []);
  R.useEffect(() => {
    if (!own) return undefined;
    let live = !0;
    Promise.resolve(sb.rpc("ride_driver_rules_state")).then((r) => {
      if (!live) return; if (!r || r.error || !r.data) return setBad(!0);
      setBad(!1); setSt(r.data);
      /* the signature reached us but the answer never reached him */
      r.data.signed && D.sent && !D.busy && store.done(); r.data.signed && D.open && !D.sent && setOpen(!1);
    }).catch(() => { live && setBad(!0); });
    Promise.resolve(sb.rpc("ride_early_ends_mine")).then((r) => { live && r && !r.error && Array.isArray(r.data) && setEe(r.data); }).catch(() => {});
    return () => { live = !1; };
  }, [own, n]);
  R.useEffect(() => {
    if (!own) return undefined;
    const f = () => { setOpen(!0); setN((x) => x + 1); };
    window.addEventListener("ow-driver-rules", f); const g = () => setN((x) => x + 1); window.addEventListener("ow-driver-rules-signed", g);
    try { new URLSearchParams(window.location.search).get("rules") === "1" && setOpen(!0); } catch {}
    return () => { window.removeEventListener("ow-driver-rules", f); window.removeEventListener("ow-driver-rules-signed", g); };
  }, [own]);
  if (!own) return null;
  const need = !!(st && st.needed), todo = ee.filter((x) => x && x.status === "needs_reason");
  const card = { borderRadius: 22, padding: 14, marginBottom: 10, color: "#231B00", background: "linear-gradient(115deg,#FFC61A 0%,#FFDC5E 48%,#FFF0B3 100%)", boxShadow: "0 8px 22px rgba(190,140,0,.26)" };
  return h(R.Fragment, null,
    need ? h("section", { "data-ow": "driver-rules-card", style: card },
      h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, T("Sign the driver rules to go online", "Firme las reglas del conductor para conectarse")),
      h("p", { style: { fontSize: 14, lineHeight: 1.4, margin: "6px 0 12px", opacity: 0.88 } }, T("Ten short rules. Tick each one, then sign. About two minutes.", "Diez reglas cortas. Marque cada una y firme. Unos dos minutos.")),
      h("button", { type: "button", "data-ow": "driver-rules-open", onClick: () => setOpen(!0), className: "btn-primary", style: { width: "100%", minHeight: 48 } }, T("Read and sign", "Leer y firmar"))) : null,
    todo.map((x) => h("section", { key: x.ride_id, "data-ow": "early-end-card", style: card },
      h("b", { style: { display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 } }, T("A ride you ended early needs your reason", "Un viaje que terminó antes necesita su motivo")),
      h("p", { style: { fontSize: 14, lineHeight: 1.4, margin: "6px 0 12px", opacity: 0.88 } }, T("Answer within 24 hours. No reason lowers your OneScore.", "Responda en 24 horas. Sin motivo, baja su OneScore.")),
      h(Link, { to: path("oneride", "/r/" + x.ride_id), "data-ow": "early-end-open", className: "btn-primary", style: { display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 48, boxSizing: "border-box" } }, T("Give your reason", "Dar su motivo")))),
    welcome ? RD.createPortal(h(Welcome, { lang }), document.body)
      : open && st && !st.signed && need ? RD.createPortal(h(Rules, { lang, st, onClose: () => store.put({ open: !1, pad: !1, err: "" }) }), document.body)
      : open && !st && bad ? h("div", { role: "alert", "data-ow": "rules-load-failed", style: card }, h("b", { style: { display: "block", fontSize: 15.5, marginBottom: 10 } }, T("The driver rules didn't load.", "Las reglas del conductor no cargaron.")), h("button", { type: "button", onClick: () => { setBad(!1); setN((x) => x + 1); }, className: "btn-primary", style: { width: "100%", minHeight: 48 } }, T("Try again", "Intentar de nuevo"))) : null);
}
