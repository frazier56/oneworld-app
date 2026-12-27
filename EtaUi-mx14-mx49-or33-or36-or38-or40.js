// life1: quick replies on the request card (accept with the estimated time, busy, new price) and the answer-by clock.
// OneRide driver accept + ETA + one counter price (eta2). Every component renders `children`
// (the existing card) whenever the feature is off, unreachable, or anything throws, so the old
// flow is never lost. Rules (Lee, 20 Dec 2026): the driver sees the trip, how far the pickup is
// and how long the rider will wait; ETA within that wait at the same price books at once;
// otherwise the rider has 90 seconds to accept, and no answer means declined (server timer).
import { a as R, b as useLang, s as sb, W as tr } from "./index-DpAwH6VP.js";
import * as C from "./EtaCore-mx14-or33-or36.js";
import { owUseAnsWin as owUAW, owAnsMine as owAM } from "./Rider3Kit-cd1.js";
import { OwCd } from "./Countdown-cd1.js";
import { OwCounterInput } from "./ReplyUi-reply1-mx49.js";

const h = R.createElement;
const TEAL = "#14b8a6";
const BTN = "ow-tap ow-edge w-full rounded-xl border text-[14px] font-bold disabled:opacity-50";
const PRI = "btn-primary w-full disabled:opacity-50";
const S48 = { minHeight: 48 };
const SCROLL = { overflowX: "auto", whiteSpace: "nowrap", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };

export const T = {
  accept: ["Accept", "Aceptar"], decline: ["Decline", "Rechazar"],
  quick: ["Quick replies", "Respuestas rápidas"], qBusy: ["Busy", "No puedo"], qPrice: ["New price", "Otro precio"],
  ansIn: ["Answer within {t}", "Responda en {t}"],
  when: ["When can you get there?", "¿Cuándo puede llegar?"],
  min: ["min", "min"], back: ["Back", "Atrás"],
  newReq: ["New ride request", "Nueva solicitud de viaje"],
  pickup: ["Pickup", "Recogida"], dropoff: ["Drop-off", "Destino"],
  trip: ["Trip", "Viaje"], price: ["Price", "Precio"],
  youAre: ["You are about {m} min ({k} km) from the pickup.", "Usted está a unos {m} min ({k} km) de la recogida."],
  noPos: ["We can't see your location. Set your arrival time yourself.", "No vemos su ubicación. Ponga usted su tiempo de llegada."],
  finding: ["Checking how far the pickup is…", "Revisando qué tan lejos está la recogida…"],
  wait: ["Passenger will wait up to {n} min", "Le esperan hasta {n} min"],
  waitAny: ["Passenger has no time limit", "Sin límite de tiempo de espera"],
  willBook: ["Within the passenger's wait. The ride is yours as soon as you accept.", "Dentro de la espera pedida. El viaje es suyo apenas acepte."],
  willAskEta: ["Longer than the passenger's wait. The passenger has 90 seconds to accept.", "Más que la espera pedida. Quien viaja tiene 90 segundos para aceptar."],
  willAskPrice: ["Your new price goes to the passenger, who has 90 seconds to accept.", "Su precio nuevo le llega a quien viaja, que tiene 90 segundos para aceptar."],
  change: ["Change price", "Cambiar precio"], keep: ["Keep price", "Mantener precio"],
  yourPrice: ["Your price", "Su precio"], once: ["One new price only.", "Un solo precio nuevo."],
  badPrice: ["Stay within 50 percent of the ride price.", "Manténgase dentro del 50 por ciento del precio del viaje."],
  sendBook: ["Accept · {n} min", "Aceptar · {n} min"],
  sendAsk: ["Send · {n} min", "Enviar · {n} min"],
  sent: ["Sent: {n} min", "Enviado: {n} min"],
  waiting: ["Waiting for the passenger", "Esperando respuesta"], left: ["Time left", "Tiempo restante"],
  booked: ["The ride is yours. Be there in {n} min.", "El viaje es suyo. Llegue en {n} min."],
  declinedR: ["Passenger declined. This request is closed for you.", "Quien viaja no aceptó. Esta solicitud queda cerrada para usted."],
  expiredD: ["The passenger did not answer in 90 seconds. This request is closed for you.", "No hubo respuesta en 90 segundos. Esta solicitud queda cerrada para usted."],
  expired: ["Offer expired", "Oferta vencida"], unavailable: ["Driver unavailable", "Conductor no disponible"],
  closed: ["This ride is no longer available.", "Este viaje ya no está disponible."],
  stale: ["This request changed. Check it.", "Esta solicitud cambió. Revísela."],
  unsure: ["Not confirmed. Try again.", "Sin confirmar. Intente de nuevo."],
  retry: ["Try again", "Intentar de nuevo"], net: ["Could not reach OneRide.", "No se pudo conectar con OneRide."],
  leave: ["Leave now", "Salga ya"], early: ["Arrive 5 min early", "Llegue 5 min antes"],
  window: ["Be there up to 5 minutes before pickup. Pickup window is 10 minutes.", "Llegue hasta 5 minutos antes de la recogida. La ventana de recogida es de 10 minutos."],
  rem: ["Pickup in {n} min", "Recogida en {n} min"],
  dismiss: ["Dismiss", "Cerrar"], dialLabel: ["Minutes until arrival", "Minutos hasta llegar"],
  typed: ["Minutes", "Minutos"], plus: ["Add 5 minutes", "Sumar 5 minutos"], minus: ["Subtract 5 minutes", "Restar 5 minutos"],
  riderTitle: ["{name} can be there in {n} min", "{name} puede llegar en {n} min"],
  riderTitleAnon: ["Your driver can be there in {n} min", "Pueden llegar por usted en {n} min"],
  overWait: ["Longer than your {n} min wait.", "Más que su espera de {n} min."],
  newPrice: ["New price: {a}", "Precio nuevo: {a}"], was: ["Was {a}", "Antes {a}"],
  answerIn: ["Answer in", "Responda en"],
  autoNote: ["No answer means declined.", "Sin respuesta se rechaza."],
  goneExpired: ["No answer in 90 seconds, so {name}'s offer was declined. Your trip details are kept.", "No hubo respuesta en 90 segundos y la oferta de {name} quedó rechazada. Los datos de su viaje se conservan."],
  goneDeclined: ["You declined {name}'s offer. Your trip details are kept.", "Usted rechazó la oferta de {name}. Los datos de su viaje se conservan."],
  another: ["Pick another driver", "Elegir de nuevo"],
  theDriver: ["the driver", "quien conduce"],
};
export const tt = (lang, k, p) => {
  let s = tr(lang, T[k][0], T[k][1]);
  if (p) for (const x in p) s = s.split("{" + x + "}").join(String(p[x]));
  return s;
};

const rpc = (name, args) => Promise.resolve(sb.rpc(name, args)).then((r) => r);
let _client = null;
export const etaClient = () => _client || (_client = C.makeEtaClient({ rpc }));
export const _setClientForTests = (c) => { _client = c; };

// ---- hooks ----
function usePoll(fetchFn, active, deps) {
  const [st, setSt] = R.useState({ r: null, at: 0, n: 0 });
  const pRef = R.useRef(null);
  R.useEffect(() => {
    if (!active) return undefined;
    const p = C.makePoller(fetchFn, (r) => setSt((s) => ({ r, at: Date.now(), n: s.n + 1 })), { visible: () => typeof document === "undefined" || document.visibilityState !== "hidden" });
    pRef.current = p; p.start();
    const vis = () => { if (document.visibilityState === "visible") p.refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); p.stop(); pRef.current = null; };
  }, [active, ...deps]);
  return [st, () => pRef.current && pRef.current.refresh()];
}
function useTick(on) {
  const [, set] = R.useState(0);
  R.useEffect(() => { if (!on) return undefined; const i = setInterval(() => set((x) => x + 1), 1000); return () => clearInterval(i); }, [on]);
}
/** the driver's own position, asked once and only while the accept card is showing */
function useMyPos(on) {
  const [p, setP] = R.useState({ s: "idle", ll: null });
  R.useEffect(() => {
    if (!on || p.s !== "idle") return undefined;
    let live = true;
    const done = (v) => { if (live) setP(v); };
    try {
      if (typeof navigator === "undefined" || !navigator.geolocation) { done({ s: "none", ll: null }); return undefined; }
      setP({ s: "asking", ll: null });
      const t = setTimeout(() => done({ s: "none", ll: null }), 9000);
      navigator.geolocation.getCurrentPosition(
        (g) => { clearTimeout(t); done({ s: "ok", ll: { lat: g.coords.latitude, lng: g.coords.longitude } }); },
        () => { clearTimeout(t); done({ s: "none", ll: null }); },
        { enableHighAccuracy: false, maximumAge: 60000, timeout: 8000 });
      return () => { live = false; clearTimeout(t); };
    } catch (e) { done({ s: "none", ll: null }); return undefined; }
  }, [on]);
  return p;
}

// ---- dial ----
export function Dial({ value, onChange, lang, disabled }) {
  const ref = R.useRef(null);
  const [typed, setTyped] = R.useState(String(value));
  R.useEffect(() => { setTyped(String(value)); }, [value]);
  const fromPtr = (e) => {
    const el = ref.current; if (!el) return;
    const b = el.getBoundingClientRect();
    const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
    onChange(C.angleToMin((Math.atan2(dx, -dy) * 180) / Math.PI));
  };
  const ang = C.minToAngle(value), rad = ((ang - 90) * Math.PI) / 180;
  const kx = 100 + 80 * Math.cos(rad), ky = 100 + 80 * Math.sin(rad);
  const arc = value >= 60 ? "M100 20 A80 80 0 1 1 99.99 20" : "M100 20 A80 80 0 " + (ang > 180 ? 1 : 0) + " 1 " + kx.toFixed(2) + " " + ky.toFixed(2);
  const commit = () => { const n = C.parseTyped(typed); if (n) onChange(n); else setTyped(String(value)); };
  const step = (d) => !disabled && onChange(C.stepDial(value, d));
  return h("div", { "data-ow": "eta-dial", className: "flex flex-col items-center gap-2" },
    h("svg", { ref, viewBox: "0 0 200 200", width: "100%", style: { maxWidth: 190, touchAction: "none", cursor: "pointer" }, role: "slider", "aria-label": tt(lang, "dialLabel"), "aria-valuemin": 5, "aria-valuemax": 60, "aria-valuenow": value, "aria-valuetext": value + " " + tt(lang, "min"), tabIndex: 0,
      onPointerDown: (e) => { if (disabled) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} fromPtr(e); },
      onPointerMove: (e) => { if (!disabled && e.buttons) fromPtr(e); },
      onKeyDown: (e) => { if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); step(-1); } } },
      h("circle", { cx: 100, cy: 100, r: 80, fill: "none", stroke: "currentColor", strokeOpacity: 0.15, strokeWidth: 14 }),
      h("path", { d: arc, fill: "none", stroke: TEAL, strokeWidth: 14, strokeLinecap: "round" }),
      h("circle", { cx: kx, cy: ky, r: 13, fill: TEAL, stroke: "#fff", strokeWidth: 3 }),
      h("text", { x: 100, y: 108, textAnchor: "middle", fontSize: 40, fontWeight: 800, fill: "currentColor" }, value),
      h("text", { x: 100, y: 130, textAnchor: "middle", fontSize: 14, fill: "currentColor", opacity: 0.6 }, tt(lang, "min"))),
    h("div", { className: "flex items-center gap-2" },
      h("button", { type: "button", "aria-label": tt(lang, "minus"), disabled, onClick: () => step(-1), className: "ow-tap ow-edge rounded-xl border text-[20px] font-bold", style: { width: 48, height: 48 } }, "−"),
      h("input", { "aria-label": tt(lang, "typed"), inputMode: "numeric", pattern: "[0-9]*", disabled, value: typed, onChange: (e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 3)), onBlur: commit, onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }, className: "rounded-xl border bg-transparent text-center text-[16px] font-bold", style: { width: 72, height: 48 } }),
      h("button", { type: "button", "aria-label": tt(lang, "plus"), disabled, onClick: () => step(1), className: "ow-tap ow-edge rounded-xl border text-[20px] font-bold", style: { width: 48, height: 48 } }, "+")));
}

const row = (k, label, value, strong) => h("div", { key: k, className: "flex items-baseline gap-3 text-[13.5px]" },
  h("span", { className: "shrink-0 opacity-60", style: { width: 76 } }, label),
  h("span", { className: "min-w-0 flex-1 " + (strong ? "font-bold" : "font-semibold"), style: SCROLL }, value));
const fmtKm = (lang, km) => { try { return Number(km).toLocaleString(lang === "en" ? "en" : "es-CO", { maximumFractionDigits: 1 }); } catch (e) { return String(km); } };

// ---- driver ----
export function OwEtaDriver({ ride, me, lang, amountKnown, reload, onDecline, busy, route, money, children }) {
  let l0; try { l0 = useLang().lang; } catch (e) { l0 = undefined; } // outside the app shell (tests) the prop is used
  lang = lang || l0 || "en";
  const req = ride && ride.id;
  const isOpenish = ride && (ride.status === "open" || ride.status === "booked");
  const [st, refresh] = usePoll(() => etaClient().myOffer(req), !!req && isOpenish, [req]);
  const [step, setStep] = R.useState("accept"); // accept | answer
  /* or40: the driver's own share from the server, shown before he answers; nothing when it cannot be read */
  const [keepPct, setKeepPct] = R.useState(null);
  R.useEffect(() => { let on = true; try { Promise.resolve(sb.rpc("ride_my_keep")).then((q) => { if (!on) return; const k = q && !q.error && q.data ? Math.round(Number(q.data.keep) * 100) : NaN; setKeepPct(k >= 50 && k <= 99 ? k : null); }, () => { on && setKeepPct(null); }); } catch (e) { setKeepPct(null); } return () => { on = false; }; }, [me && me.driver_id]);
  const [val, setVal] = R.useState(null);
  const [touched, setTouched] = R.useState(false);
  const [priceOpen, setPriceOpen] = R.useState(false);
  const [priceTxt, setPriceTxt] = R.useState("");
  const [act, setAct] = R.useState({ busy: false, err: null });
  const reloaded = R.useRef(false);
  const o = st.r && st.r.ok ? st.r.data : null;
  const view = o ? C.driverView(o, !!amountKnown, Date.now()) : "off";
  const unreachable = st.r && !st.r.ok && st.r.kind !== "missing";
  useTick(view === "waiting" || view === "scheduled");
  R.useEffect(() => { if (view === "booked" && !reloaded.current) { reloaded.current = true; reload && reload(); } }, [view]);
  const pos = useMyPos(view === "accept");
  const owAW = owUAW(ride && ride.id, view === "accept");
  const ansBy = owAM(owAW) || (o && (o.answer_due_at || o.answer_expires_at || o.driver_expires_at || o.answer_by)) || (ride && (ride.answer_expires_at || ride.answer_by)) || null; // life1: shown once the server sends it
  useTick(!!ansBy && view === "accept");
  const est = pos.s === "ok" ? C.pickupEstimate(pos.ll, ride && ride.pickup) : null;
  R.useEffect(() => { if (!touched && est) setVal(est.dial); }, [est && est.dial, touched]);
  const dialVal = val == null ? (est ? est.dial : 15) : val;
  const [rem, setRem] = R.useState(null);
  const pickup = (o && o.pickup_at) || (ride && ride.pickup_at);
  R.useEffect(() => {
    if (view !== "scheduled" || !pickup) return undefined;
    let store; try { store = C.makeFiredStore(window.localStorage, req); } catch (e) { store = C.makeFiredStore(null, req); }
    const run = () => {
      const due = C.dueReminders(pickup, Date.now(), store);
      if (due.length) { for (const k of C.REMIND_MIN.map((m) => "r" + m).concat("leave")) if (Date.now() >= (k === "leave" ? C.leaveNowAt(Date.parse(pickup), 0) : Date.parse(pickup) - Number(k.slice(1)) * 60000)) store.add(k); setRem(due[0]); C.pushHook({}, { k: due[0] }); }
    };
    run(); const i = setInterval(run, 30000); return () => clearInterval(i);
  }, [view, pickup, req]);

  const base = o && o.base_amount != null ? Number(o.base_amount) : (ride && ride.price_mode === "offer" ? Number(ride.offer_amount) : null);
  const cc = priceOpen ? C.counterCheck(priceTxt, base) : { ok: true, amount: null, changed: false };
  const maxWait = o ? o.max_wait_min : null;
  const outcome = C.sendOutcome(dialVal, maxWait, cc.changed);
  const m$ = (a) => (money && a != null ? money(a) : a != null ? String(a) : "");
  const send = async () => {
    if (act.busy || !cc.ok) return;
    setAct({ busy: true, err: null });
    const r = await etaClient().sendEta(req, dialVal, null, cc.changed ? cc.amount : null, o ? o.resp_v : undefined, me && me.driver_id); /* mx11: with the number read with this offer */
    if (r.ok) { setAct({ busy: false, err: null }); refresh(); if (r.data && r.data.result === "booked") { reloaded.current = true; reload && reload(); } return; }
    setAct({ busy: false, err: r.kind }); refresh();
  };
  const qLock = R.useRef(false);
  const quickGo = async () => { if (qLock.current) return; qLock.current = true; try { await send(); } finally { setTimeout(() => { qLock.current = false; }, 1500); } };
  const quickBusy = async () => {
    if (act.busy) return;
    setAct({ busy: true, err: null });
    try {
      /* mx11: the busy decline goes out with its id and the number read with this offer (same rules as the answer) */
      const x = await etaClient().busy(req, o ? o.resp_v : undefined, me && me.driver_id);
      if (!x || !x.ok) { setAct({ busy: false, err: x && (x.kind === "stale" || x.kind === "unsure" || x.kind === "closed" || x.kind === "expired") ? x.kind : "net" }); refresh(); return; }
      setAct({ busy: false, err: null }); refresh(); reload && reload();
    } catch (e) { setAct({ busy: false, err: "net" }); refresh(); }
  };
  try {
    if (view === "off" && !unreachable) return children || null;
    if (view === "off" && unreachable && !o) return children || null; // never block the old flow on a failed read
    const card = (inner) => h("section", { "data-ow": "eta-driver", "data-view": view, className: "card mt-3 space-y-3 !p-4", role: "group", "aria-label": tt(lang, "newReq") }, inner);
    const es0 = lang !== "en", errLine = act.err === "terms" || act.err === "payout" ? h("div", { key: "err" }, h("p", { role: "alert", className: "text-[13.5px] font-bold text-rose-600 dark:text-rose-300" }, act.err === "terms" ? (es0 ? "Firme primero las reglas del conductor." : "Sign the driver terms first.") : (es0 ? "Agregue primero su cuenta de pago." : "Add your payout account first.")), h("a", { href: act.err === "terms" ? "/rides" : "/rides/payout", "data-ow": "take-" + (act.err === "terms" ? "terms" : "pay"), className: "btn-primary mt-2 inline-flex items-center justify-center whitespace-nowrap !px-5 text-[14.5px]", style: { minHeight: 48, textDecoration: "none" } }, act.err === "terms" ? (es0 ? "Firmar reglas" : "Sign terms") : (es0 ? "Agregar cuenta" : "Add account"))) : act.err && act.err !== "missing" ? h("p", { key: "err", role: "alert", className: "text-[13px] font-bold" }, act.err === "expired" ? tt(lang, "expired") : act.err === "closed" ? tt(lang, "closed") : act.err === "stale" ? tt(lang, "stale") : act.err === "unsure" ? tt(lang, "unsure") : tt(lang, "net")) : null;
    if (view === "scheduled") {
      return h(R.Fragment, null, card([
        h("p", { key: "t", className: "text-[14px] font-bold" }, tt(lang, "early")),
        h("p", { key: "d", className: "text-[12.5px] leading-snug opacity-70" }, tt(lang, "window")),
        rem ? h("div", { key: "r", role: "status", className: "rounded-xl border border-teal/50 bg-teal/[0.06] p-3 text-[14px] font-bold" }, rem === "leave" ? tt(lang, "leave") : tt(lang, "rem", { n: rem.slice(1) }),
          h("button", { type: "button", onClick: () => setRem(null), className: "ml-3 text-[12.5px] underline", style: { minHeight: 48 } }, tt(lang, "dismiss"))) : null]), children);
    }
    // booked: keep the ride controls (on the way, PIN, cancel) that live in the existing card
    if (view === "booked") return h(R.Fragment, null, card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "booked", { n: o.eta_min || "" }))), children);
    if (view === "declined") return card(h("p", { role: "status", className: "text-[14px] font-bold leading-snug" }, tt(lang, "declinedR")));
    if (view === "expired") return card(h("p", { role: "status", className: "text-[14px] font-bold leading-snug" }, tt(lang, "expiredD")));
    if (view === "closed") return card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "closed")));
    if (view === "waiting") {
      const left = C.secsLeft(o.expires_at, C.makeClock(o.server_now, st.at), Date.now());
      const amt = o.eta_amount != null ? o.eta_amount : base;
      return card([h("p", { key: "a", className: "text-[14px] font-bold" }, tt(lang, "sent", { n: o.eta_min }) + (amt != null ? " · " + m$(amt) : "")),
        h(OwCd, { key: "b", d: "eta-wait-count", left: left || 0, min: 90, k: "ew:" + o.expires_at, textClass: "text-[13px] opacity-70", text: tt(lang, "waiting") + " · " + tt(lang, "left") + " " + C.fmtMMSS(left || 0) })]);
    }
    const dis = !!(act.busy || busy);
    const pk = ride && ride.pickup && ride.pickup.label, dp = ride && ride.dropoff && ride.dropoff.label;
    const tripTxt = route && Number.isFinite(Number(route.minutes)) && Number.isFinite(Number(route.km)) ? Math.round(Number(route.minutes)) + " " + tt(lang, "min") + " · " + fmtKm(lang, route.km) + " km" : null;
    const summary = [
      h("p", { key: "t", className: "text-[14px] font-bold" }, tt(lang, "newReq")),
      h("div", { key: "s", "data-ow": "eta-summary", className: "space-y-1.5" },
        pk ? row("p", tt(lang, "pickup"), pk) : null,
        dp ? row("d", tt(lang, "dropoff"), dp) : null,
        tripTxt ? row("r", tt(lang, "trip"), tripTxt) : null,
        base != null ? row("m", tt(lang, "price"), m$(base), true) : null),
      keepPct ? h("p", { key: "kp", "data-ow": "driver-keep", className: "text-[13px] font-bold leading-snug" }, lang !== "en" ? "Usted se queda con el " + keepPct + " por ciento de este viaje." : "You keep " + keepPct + " percent of this ride.") : null,
      h("p", { key: "far", "data-ow": "eta-far", className: "text-[13.5px] font-semibold leading-snug" },
        est ? tt(lang, "youAre", { m: est.min, k: fmtKm(lang, est.km) }) : pos.s === "asking" || pos.s === "idle" ? tt(lang, "finding") : tt(lang, "noPos")),
      h("p", { key: "w", "data-ow": "eta-wait", className: "inline-block rounded-full border border-teal/50 bg-teal/[0.08] px-3 py-1 text-[13px] font-bold" },
        maxWait == null ? tt(lang, "waitAny") : tt(lang, "wait", { n: maxWait })),
    ];
    if (step === "answer") return card([
      ...summary,
      h("p", { key: "q", className: "pt-1 text-[14px] font-bold" }, tt(lang, "when")),
      h(Dial, { key: "dial", value: dialVal, onChange: (v) => { setTouched(true); setVal(v); }, lang, disabled: dis }),
      priceOpen
        ? h("div", { key: "pr", "data-ow": "eta-counter" },
            h("p", { className: "mb-1.5 text-[13px] font-semibold opacity-70" }, tt(lang, "yourPrice") + " · " + tt(lang, "once")),
            h(OwCounterInput, { value: priceTxt, onChange: setPriceTxt, currency: ride.currency, ariaLabel: tt(lang, "yourPrice"), lang }),
            !cc.ok ? h("p", { role: "alert", className: "mt-1.5 text-[12.5px] font-bold" }, tt(lang, "badPrice")) : null,
            h("button", { type: "button", disabled: dis, onClick: () => { setPriceOpen(false); setPriceTxt(""); }, className: "mt-1 text-[13px] font-semibold underline", style: { minHeight: 44 } }, tt(lang, "keep")))
        : h("button", { key: "pc", type: "button", disabled: dis, onClick: () => { setPriceOpen(true); setPriceTxt(base != null ? String(Math.round(base)) : ""); }, className: "text-[13px] font-semibold underline", style: { minHeight: 44 } }, tt(lang, "change")),
      h("p", { key: "h", "data-ow": "eta-outcome", "data-outcome": outcome, className: "text-[12.5px] leading-snug opacity-70" },
        cc.changed ? tt(lang, "willAskPrice") : outcome === "book" ? tt(lang, "willBook") : tt(lang, "willAskEta")),
      errLine,
      h("button", { key: "s", type: "button", disabled: dis || !cc.ok, "aria-busy": act.busy ? "true" : undefined, onClick: send, className: PRI, style: S48 },
        tt(lang, outcome === "book" ? "sendBook" : "sendAsk", { n: dialVal }) + (cc.changed && cc.ok ? " · " + m$(cc.amount) : "")),
      h("button", { key: "b", type: "button", disabled: dis, onClick: () => setStep("accept"), className: BTN, style: S48 }, tt(lang, "back"))]);
    const ansLeft = ansBy ? C.secsLeft(ansBy, C.makeClock(o && o.server_now, st.at), Date.now()) : null;
    const Q = "ow-tap ow-edge rounded-xl border font-bold disabled:opacity-50";
    const QS = { minHeight: 52, padding: "6px 4px", fontSize: 13.5, lineHeight: 1.2, textAlign: "center", width: "100%", minWidth: 0 };
    return card([
      ...summary,
      ansLeft != null ? h("p", { key: "ab", "data-ow": "eta-answer-by", role: "timer", "aria-live": "off", className: "text-[13px] font-bold" }, tt(lang, "ansIn", { t: C.fmtMMSS(Math.max(0, ansLeft)) })) : null,
      errLine,
      h("div", { key: "q", "data-ow": "eta-quick" },
        h("p", { className: "mb-1.5 text-[12.5px] font-semibold opacity-70" }, tt(lang, "quick")),
        h("div", { className: "grid grid-cols-3 gap-2" },
          h("button", { type: "button", "data-ow": "eta-quick-go", disabled: dis, "aria-busy": act.busy ? "true" : undefined, onClick: quickGo, className: Q, style: { ...QS, borderColor: TEAL } },
            h("span", { style: { display: "block" } }, tt(lang, "accept")), h("span", { style: { display: "block", fontSize: 12.5, opacity: 0.8 } }, dialVal + " " + tt(lang, "min"))),
          h("button", { type: "button", "data-ow": "eta-quick-busy", disabled: dis, onClick: quickBusy, className: Q, style: QS }, tt(lang, "qBusy")),
          h("button", { type: "button", "data-ow": "eta-quick-price", disabled: dis, onClick: () => { setStep("answer"); setPriceOpen(true); setPriceTxt(base != null ? String(Math.round(base)) : ""); }, className: Q, style: QS }, tt(lang, "qPrice")))),
      h("div", { key: "g", className: "grid grid-cols-2 gap-2" },
        h("button", { type: "button", disabled: dis, onClick: () => setStep("answer"), className: PRI, style: S48 }, tt(lang, "accept")),
        h("button", { type: "button", disabled: dis, onClick: () => onDecline && onDecline(), className: BTN, style: S48 }, tt(lang, "decline")))]);
  } catch (e) { return children || null; }
}

// ---- rider ----
export function OwEtaRider({ ride, lang, money, name, reload, children }) {
  let l0; try { l0 = useLang().lang; } catch (e) { l0 = undefined; } // outside the app shell (tests) the prop is used
  lang = lang || l0 || "en";
  const req = ride && ride.id;
  const [st, refresh] = usePoll(() => etaClient().offers(req), !!req && ride.status === "open", [req]);
  const [act, setAct] = R.useState({ key: null, err: null });
  const d = st.r && st.r.ok ? st.r.data : null;
  const list = d ? C.riderPending(d, Date.now()) : [];
  const gone = d ? C.riderClosed(d).filter((g) => !list.some((x) => x.driver_id === g.driver_id)) : [];
  useTick(list.length > 0);
  const nm = (id) => { let s = ""; try { s = name ? name(id) : ""; } catch (e) {} return s || tt(lang, "theDriver"); };
  const decide = async (driver, accept) => {
    if (act.key) return;
    setAct({ key: driver, err: null });
    const r = await etaClient().decide(req, driver, accept);
    if (r.ok) { setAct({ key: null, err: null }); refresh(); if (accept) reload && reload(); return; }
    setAct({ key: null, err: r.kind }); refresh();
  };
  try {
    if (!list.length && !gone.length) return children || null;
    const clock = d ? C.makeClock(d.server_now, st.at) : null;
    return h(R.Fragment, null,
      list.map((x) => {
        const left = C.secsLeft(x.expires_at, clock, Date.now()) || 0;
        const mine = act.key === x.driver_id;
        let who = ""; try { who = name ? name(x.driver_id) : ""; } catch (e) {}
        return h("section", { key: x.driver_id, "data-ow": "eta-rider", className: "card mt-3 space-y-2.5 !p-4", role: "group", style: { borderColor: TEAL } },
          h("p", { className: "text-[16px] font-extrabold leading-snug" }, who ? tt(lang, "riderTitle", { name: who, n: x.eta_min }) : tt(lang, "riderTitleAnon", { n: x.eta_min })),
          x.over_wait && d.max_wait_min != null ? h("p", { "data-ow": "eta-over", className: "text-[13px] font-semibold opacity-75" }, tt(lang, "overWait", { n: d.max_wait_min })) : null,
          x.countered && money
            ? h("p", { "data-ow": "eta-newprice", className: "text-[14px] font-bold" }, tt(lang, "newPrice", { a: money(x.amount) }),
                x.base_amount != null ? h("span", { className: "ml-2 text-[12.5px] font-semibold opacity-60", style: { textDecoration: "line-through" } }, tt(lang, "was", { a: money(x.base_amount) })) : null)
            : x.amount != null && money ? h("p", { className: "text-[13px] opacity-70" }, money(x.amount)) : null,
          h(OwCd, { d: "eta-count", left, min: 90, k: "er:" + x.driver_id + ":" + x.expires_at,
            text: tt(lang, "answerIn") + " " + C.fmtMMSS(left) }),
          h("p", { "data-ow": "eta-auto-note", className: "text-[12.5px] font-semibold leading-snug opacity-70", style: { marginTop: 4, overflowWrap: "anywhere" } }, tt(lang, "autoNote")),
          act.err ? h("p", { role: "alert", "data-ow": act.err === "notready" ? "eta-not-ready" : undefined, className: "text-[13px] font-bold" }, act.err === "notready" ? (lang !== "en" ? "Este conductor no puede tomar el viaje ahora. Elija otra oferta." : "This driver cannot take the ride now. Pick another offer.") : act.err === "expired" ? tt(lang, "expired") : act.err === "closed" ? tt(lang, "unavailable") : tt(lang, "net")) : null,
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("button", { type: "button", disabled: !!act.key, "aria-busy": mine ? "true" : undefined, onClick: () => decide(x.driver_id, true), className: PRI, style: S48 }, tt(lang, "accept")),
            h("button", { type: "button", disabled: !!act.key, onClick: () => decide(x.driver_id, false), className: BTN, style: S48 }, tt(lang, "decline"))));
      }),
      gone.slice(0, 2).map((g) => h("section", { key: "g" + g.driver_id, "data-ow": "eta-gone", "data-why": g.why, className: "card mt-3 space-y-2.5 !p-4", role: "status" },
        h("p", { className: "text-[14px] font-bold leading-snug" }, tt(lang, g.why === "declined" ? "goneDeclined" : "goneExpired", { name: nm(g.driver_id) })),
        h("a", { href: "/rides/drivers", className: BTN + " flex items-center justify-center", style: S48 }, tt(lang, "another")))),
      children);
  } catch (e) { return children || null; }
}
