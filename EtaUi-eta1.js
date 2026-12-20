// OneRide driver accept + ETA dial UI. Every component renders `children` (the existing card)
// whenever the feature is off, unreachable, or anything throws, so the old flow is never lost.
import { a as R, b as useLang, s as sb, W as tr } from "./index-DpAwH6VP.js";
import * as C from "./EtaCore-eta1.js";

const h = R.createElement;
const TEAL = "#14b8a6";
const BTN = "ow-tap ow-edge w-full rounded-xl border text-[14px] font-bold disabled:opacity-50";
const PRI = "btn-primary w-full disabled:opacity-50";
const S48 = { minHeight: 48 };

export const T = {
  accept: ["Accept", "Aceptar"], decline: ["Decline", "Rechazar"],
  now: ["On my way now", "Voy en camino ya"], finishing: ["Finishing a ride", "Terminando un viaje"],
  when: ["When can you get there?", "¿Cuándo puedes llegar?"], send: ["Send ETA", "Enviar tiempo"],
  accepted: ["Accepted, ETA {n} min", "Aceptado, llega en {n} min"],
  acceptD: ["Accept driver", "Aceptar conductor"], declineD: ["Decline driver", "Rechazar conductor"],
  expired: ["Offer expired", "Oferta vencida"], unavailable: ["Driver unavailable", "Conductor no disponible"],
  leave: ["Leave now", "Sal ya"], early: ["Arrive 5 min early", "Llega 5 min antes"],
  min: ["min", "min"], back: ["Back", "Atrás"],
  hint: ["Up to 10 min books right away. Longer goes to the rider, who has 2 minutes to answer.", "Hasta 10 min se reserva de una vez. Más tiempo pasa al pasajero, que tiene 2 minutos para responder."],
  waiting: ["Waiting for the rider", "Esperando al pasajero"], left: ["Time left", "Tiempo restante"],
  booked: ["Booked. ETA {n} min.", "Reservado. Llega en {n} min."],
  declinedR: ["The rider declined. You can still send a message.", "El pasajero rechazó. Aún puedes enviar un mensaje."],
  closed: ["This ride is no longer available.", "Este viaje ya no está disponible."],
  newReq: ["New ride request", "Nueva solicitud de viaje"],
  retry: ["Try again", "Intentar de nuevo"], net: ["Could not reach OneRide.", "No se pudo conectar con OneRide."],
  window: ["Be there up to 5 minutes before pickup. Pickup window is 10 minutes.", "Llega hasta 5 minutos antes de la recogida. La ventana de recogida es de 10 minutos."],
  rem: ["Pickup in {n} min", "Recogida en {n} min"],
  riderTitle: ["{name} can pick you up in {n} min", "{name} puede recogerte en {n} min"],
  dismiss: ["Dismiss", "Cerrar"], dialLabel: ["Minutes until arrival", "Minutos hasta llegar"],
  typed: ["Minutes", "Minutos"], plus: ["Add 5 minutes", "Sumar 5 minutos"], minus: ["Subtract 5 minutes", "Restar 5 minutos"],
  taking: ["Accepted. Next step is payment.", "Aceptado. El siguiente paso es el pago."],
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
    h("svg", { ref, viewBox: "0 0 200 200", width: "100%", style: { maxWidth: 220, touchAction: "none", cursor: "pointer" }, role: "slider", "aria-label": tt(lang, "dialLabel"), "aria-valuemin": 5, "aria-valuemax": 60, "aria-valuenow": value, "aria-valuetext": value + " " + tt(lang, "min"), tabIndex: 0,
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

// ---- driver ----
export function OwEtaDriver({ ride, me, lang, amountKnown, reload, onDecline, busy, children }) {
  const { lang: l0 } = useLang ? useLang() : { lang };
  lang = lang || l0;
  const req = ride && ride.id;
  const isOpenish = ride && (ride.status === "open" || ride.status === "booked");
  const [st, refresh] = usePoll(() => etaClient().myOffer(req), !!req && isOpenish, [req]);
  const [step, setStep] = R.useState("accept"); // accept | how | dial
  const [val, setVal] = R.useState(15);
  const [act, setAct] = R.useState({ busy: false, err: null });
  const reloaded = R.useRef(false);
  const o = st.r && st.r.ok ? st.r.data : null;
  const view = o ? C.driverView(o, !!amountKnown, Date.now()) : "off";
  const unreachable = st.r && !st.r.ok && st.r.kind !== "missing";
  useTick(view === "waiting" || view === "scheduled");
  R.useEffect(() => { if (view === "booked" && !reloaded.current) { reloaded.current = true; reload && reload(); } }, [view]);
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

  const send = async (min, tag) => {
    if (act.busy) return;
    setAct({ busy: true, err: null });
    const r = await etaClient().sendEta(req, min, tag);
    if (r.ok) { setAct({ busy: false, err: null }); refresh(); if (r.data && r.data.result === "booked") { reloaded.current = true; reload && reload(); } return; }
    setAct({ busy: false, err: r.kind }); refresh();
  };
  try {
    if (view === "off" && !unreachable) return children || null;
    if (view === "off" && unreachable && !o) return children || null; // never block the old flow on a failed read
    const card = (inner) => h("section", { "data-ow": "eta-driver", "data-view": view, className: "card mt-3 space-y-3 !p-4", role: "group", "aria-label": tt(lang, "newReq") }, inner);
    const errLine = act.err && act.err !== "missing" ? h("p", { role: "alert", className: "text-[13px] font-bold" }, act.err === "expired" ? tt(lang, "expired") : act.err === "closed" ? tt(lang, "closed") : tt(lang, "net")) : null;
    if (view === "scheduled") {
      return h(R.Fragment, null, card([
        h("p", { key: "t", className: "text-[14px] font-bold" }, tt(lang, "early")),
        h("p", { key: "d", className: "text-[12.5px] leading-snug opacity-70" }, tt(lang, "window")),
        rem ? h("div", { key: "r", role: "status", className: "rounded-xl border border-teal/50 bg-teal/[0.06] p-3 text-[14px] font-bold" }, rem === "leave" ? tt(lang, "leave") : tt(lang, "rem", { n: rem.slice(1) }),
          h("button", { type: "button", onClick: () => setRem(null), className: "ml-3 text-[12.5px] underline", style: { minHeight: 48 } }, tt(lang, "dismiss"))) : null]), children);
    }
    if (view === "booked") return card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "booked", { n: o.eta_min || "" })));
    if (view === "declined") return h(R.Fragment, null, card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "declinedR"))), children);
    if (view === "expired") return h(R.Fragment, null, card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "expired"))), children);
    if (view === "closed") return card(h("p", { role: "status", className: "text-[14px] font-bold" }, tt(lang, "closed")));
    if (view === "waiting") {
      const left = C.secsLeft(o.expires_at, C.makeClock(o.server_now, st.at), Date.now());
      return card([h("p", { key: "a", className: "text-[14px] font-bold" }, tt(lang, "accepted", { n: o.eta_min })),
        h("p", { key: "b", role: "timer", "aria-live": "off", className: "text-[13px] opacity-70" }, tt(lang, "waiting") + " · " + tt(lang, "left") + " " + C.fmtMMSS(left || 0))]);
    }
    // accept / how / dial
    const dis = !!(act.busy || busy);
    if (step === "dial") return card([
      h("p", { key: "t", className: "text-[14px] font-bold" }, tt(lang, "when")),
      h(Dial, { key: "d", value: val, onChange: setVal, lang, disabled: dis }),
      h("p", { key: "h", className: "text-[12.5px] leading-snug opacity-70" }, tt(lang, "hint")),
      errLine,
      h("button", { key: "s", type: "button", disabled: dis, "aria-busy": dis ? "true" : undefined, onClick: () => send(val, "finishing"), className: PRI, style: S48 }, tt(lang, "send") + " · " + val + " " + tt(lang, "min")),
      h("button", { key: "b", type: "button", disabled: dis, onClick: () => setStep("how"), className: BTN, style: S48 }, tt(lang, "back"))]);
    if (step === "how") return card([
      h("button", { key: "n", type: "button", disabled: dis, "aria-busy": dis ? "true" : undefined, onClick: () => send(C.ON_MY_WAY_MIN, null), className: PRI, style: S48 }, tt(lang, "now")),
      h("button", { key: "f", type: "button", disabled: dis, onClick: () => setStep("dial"), className: BTN, style: S48 }, tt(lang, "finishing")),
      errLine,
      h("button", { key: "b", type: "button", disabled: dis, onClick: () => setStep("accept"), className: BTN, style: S48 }, tt(lang, "back"))]);
    return card([
      h("p", { key: "t", className: "text-[14px] font-bold" }, tt(lang, "newReq")),
      errLine,
      h("div", { key: "g", className: "grid grid-cols-2 gap-2" },
        h("button", { type: "button", disabled: dis, onClick: () => setStep("how"), className: PRI, style: S48 }, tt(lang, "accept")),
        h("button", { type: "button", disabled: dis, onClick: () => onDecline && onDecline(), className: BTN, style: S48 }, tt(lang, "decline")))]);
  } catch (e) { return children || null; }
}

// ---- rider ----
export function OwEtaRider({ ride, lang, money, name, reload, children }) {
  const { lang: l0 } = useLang ? useLang() : { lang };
  lang = lang || l0;
  const req = ride && ride.id;
  const [st, refresh] = usePoll(() => etaClient().offers(req), !!req && ride.status === "open", [req]);
  const [act, setAct] = R.useState({ key: null, err: null });
  const d = st.r && st.r.ok ? st.r.data : null;
  const list = d ? C.riderPending(d, Date.now()) : [];
  useTick(list.length > 0);
  const decide = async (driver, accept) => {
    if (act.key) return;
    setAct({ key: driver, err: null });
    const r = await etaClient().decide(req, driver, accept);
    if (r.ok) { setAct({ key: null, err: null }); refresh(); if (accept) reload && reload(); return; }
    setAct({ key: null, err: r.kind }); refresh();
  };
  try {
    if (!list.length) return children || null;
    const clock = C.makeClock(d.server_now, st.at);
    return h(R.Fragment, null,
      list.map((x) => {
        const left = C.secsLeft(x.expires_at, clock, Date.now()) || 0;
        const mine = act.key === x.driver_id;
        return h("section", { key: x.driver_id, "data-ow": "eta-rider", className: "card mt-3 space-y-3 !p-4", role: "group" },
          h("p", { className: "text-[14px] font-bold" }, tt(lang, "riderTitle", { name: name ? name(x.driver_id) : "", n: x.eta_min })),
          x.busy_tag ? h("p", { className: "text-[12.5px] opacity-70" }, tt(lang, "finishing")) : null,
          x.amount != null && money ? h("p", { className: "text-[13px] opacity-70" }, money(x.amount)) : null,
          h("p", { role: "timer", "aria-live": "off", className: "text-[13px] opacity-70" }, tt(lang, "left") + " " + C.fmtMMSS(left)),
          act.err ? h("p", { role: "alert", className: "text-[13px] font-bold" }, act.err === "expired" ? tt(lang, "expired") : act.err === "closed" ? tt(lang, "unavailable") : tt(lang, "net")) : null,
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("button", { type: "button", disabled: !!act.key, "aria-busy": mine ? "true" : undefined, onClick: () => decide(x.driver_id, true), className: PRI, style: S48 }, tt(lang, "acceptD")),
            h("button", { type: "button", disabled: !!act.key, onClick: () => decide(x.driver_id, false), className: BTN, style: S48 }, tt(lang, "declineD"))));
      }), children);
  } catch (e) { return children || null; }
}
