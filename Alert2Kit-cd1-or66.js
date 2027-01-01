// closed1: one Pick another driver on a closed request, kinder missed wording, trip kept.
// alert2: "Ask to send again", Sent / Delivered / Seen, and the driver's "Missed request" card.
// Everything is best-effort: a missing server function or a failed read shows nothing new and the screen underneath is unchanged.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
import { OwAnsLine as R3Line } from "./Rider3Kit-cd1.js";
import { OwCd } from "./Countdown-cd1.js";
import { owWho as A3who } from "./Alert3Kit-alert3.js";
import { OwPickAnother as C1PA } from "./Closed1Kit-closed1.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
const TEAL = "#14b8a6";
const call = (fn, args) => Promise.race([Promise.resolve(sb.rpc(fn, args)), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 10000))]);
export const owAwRefresh = () => { try { window.dispatchEvent(new Event("ow-aw-refresh")); } catch {} };

/* ---------- rider: Sent / Delivered / Seen for one driver while the request waits ---------- */
export function OwSeenLine({ lang, w }) {
  if (!w) return null;
  const seen = !!w.seen_at, got = seen || !!w.delivered;
  const item = (k, on, en, es) => h("span", { key: k, "data-on": on ? "1" : "0", style: { display: "inline-flex", alignItems: "center", gap: 4, opacity: on ? 1 : 0.45, fontWeight: on ? 800 : 600, color: on ? TEAL : undefined } },
    h("span", { "aria-hidden": "true" }, on ? "✓" : "○"), tr(lang, en, es));
  return h("p", { "data-ow": "answer-track", role: "status", className: "mt-1.5 text-[13px]", style: { ...SCROLL, display: "flex", gap: 12 } },
    item("s", true, "Sent", "Enviada"), item("d", got, "Delivered", "Entregada"), item("v", seen, "Seen", "Vista"));
}
/** after the window closed: saw it and didn't answer, or didn't see it */
export const owMissWhy = (lang, name, w) => {
  const en = name || "Your driver", es = name || "Esa persona";
  return w && w.seen_at ? tr(lang, en + " saw it but didn't answer in time.", es + " la vio pero no respondió a tiempo.") : tr(lang, en + " didn't answer in time.", es + " no respondió a tiempo.");
};
const WHY = {
  taken: ["Another driver already has this ride.", "Este viaje ya quedó con otra persona."],
  closed: ["This request is closed.", "Esta solicitud está cerrada."],
  too_late: ["It is too late to send this one again.", "Ya es tarde para enviarla de nuevo."],
  limit: ["You already have two rides going. Finish or cancel one first.", "Usted ya tiene dos viajes activos. Termine o cancele uno primero."],
  not_missed: ["This request is waiting for an answer.", "Esta solicitud está esperando respuesta."],
  already_asked: ["Already asked once. The passenger decides.", "Ya se pidió una vez. Decide quien pidió el viaje."],
  net: ["That did not go through. Try again.", "No se pudo. Intente de nuevo."],
};
const why = (lang, k) => { const x = WHY[k] || WHY.net; return tr(lang, x[0], x[1]); };

/* ---------- rider: the driver asked for a second chance ---------- */
export function OwResendAsk({ lang, rid, driverId, name }) {
  const [busy, setBusy] = R.useState(false);
  const [msg, setMsg] = R.useState(null);
  const n = name || tr(lang, "Your driver", "Esa persona");
  const go = (yes) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    call("ride_answer_resend_decide", { p_request: rid, p_driver: driverId, p_yes: yes }).then((x) => {
      const d = x && x.data;
      if (x && x.error) setMsg(why(lang, "net"));
      else if (d && d.ok) setMsg(yes ? tr(lang, "Sent again. " + n + " has 90 seconds to answer.", "Enviada de nuevo. " + n + " tiene 90 segundos para responder.") : tr(lang, "Not sent again.", "No se envió de nuevo."));
      else if (d && d.reason !== "already_decided") setMsg(why(lang, d.reason));
      owAwRefresh();
    }).catch(() => setMsg(why(lang, "net"))).finally(() => setBusy(false));
  };
  return h("div", { "data-ow": "resend-ask", role: "group", className: "mt-2 rounded-xl border p-3", style: { borderColor: TEAL } },
    h("p", { className: "text-[14px] font-bold", style: SCROLL }, tr(lang, n + " asks you to send it again", n + " pide que la envíe de nuevo")),
    h("p", { className: "mt-1 text-[12.5px] opacity-70" }, tr(lang, "Send again gives 90 more seconds to answer.", "Enviar de nuevo da 90 segundos más para responder.")),
    msg ? h("p", { role: "status", "data-ow": "resend-msg", className: "mt-2 text-[13px] font-bold" }, msg) : null,
    h("div", { className: "mt-2 grid grid-cols-2 gap-2" },
      h("button", { type: "button", "data-ow": "resend-yes", disabled: busy, "aria-busy": busy ? "true" : undefined, onClick: () => go(true), className: "btn-primary w-full disabled:opacity-50", style: { minHeight: 48 } }, tr(lang, "Send again", "Enviar de nuevo")),
      h("button", { type: "button", "data-ow": "resend-no", disabled: busy, onClick: () => go(false), className: "ow-tap ow-edge w-full rounded-xl border text-[14px] font-bold disabled:opacity-50", style: { minHeight: 48 } }, tr(lang, "No thanks", "No, gracias"))));
}

/* ---------- driver: my own window on this request ---------- */
export function owUseMine(rid, on) {
  const [st, setSt] = R.useState(null);
  R.useEffect(() => {
    if (!rid || !on) { setSt(null); return undefined; }
    let live = true, tm = null, dead = false;
    const go = () => {
      clearTimeout(tm);
      if (dead) return;
      call("ride_answer_windows", { p_request: rid }).then((r) => {
        if (!live) return;
        if (r && r.error) {
          const c = String(r.error.code || "");
          if (c === "PGRST202" || c === "42883" || /Could not find the function/i.test(String(r.error.message || ""))) { dead = true; setSt(null); return; }
          tm = setTimeout(go, 15000); return;
        }
        const d = r && r.data, m = d && Array.isArray(d.drivers) && d.viewer !== "rider" ? d.drivers[0] : null;
        const sn = Date.parse(d && d.server_now);
        setSt(m ? { me: m, riderFirst: d.rider_first || null, status: d.status, open: !!d.resend_open, off: Number.isFinite(sn) ? sn - Date.now() : 0 } : null);
        if (m && (d.status === "open" || d.resend_open)) tm = setTimeout(go, m.expired_at ? 5000 : 10000);
      }).catch(() => { if (live) tm = setTimeout(go, 15000); });
    };
    go();
    const bump = () => go();
    window.addEventListener("ow-aw-refresh", bump);
    return () => { live = false; clearTimeout(tm); window.removeEventListener("ow-aw-refresh", bump); };
  }, [rid, on]);
  return st;
}
/** driver: "Missed request" with "Ask to send again". Shows `children` (the normal request card) whenever the request was not missed.
 * When it was missed the card underneath is hidden: for a request the system closed it would read "the passenger cancelled", which is not what happened. */
export function OwMissed({ ride, lang, reload, riderName, children }) {
  const rid = ride && ride.id, status = ride && ride.status;
  const st = owUseMine(rid, !!rid && (status === "open" || status === "cancelled"));
  const me = st && st.me;
  const [busy, setBusy] = R.useState(false);
  const [msg, setMsg] = R.useState(null);
  const [asked, setAsked] = R.useState(false);
  const was = R.useRef(false);
  const missed = !!(me && me.expired_at);
  R.useEffect(() => {
    // the driver's app opened the request card: that is "Seen"
    if (!me || me.expired_at || me.seen_at || me.state !== "sent") return;
    try { if (document.visibilityState !== "visible") return; } catch {}
    Promise.resolve(sb.rpc("ride_driver_mark_seen", { p_request: rid })).catch(() => {});
  }, [rid, me && me.state, me && me.expired_at, me && me.seen_at]);
  R.useEffect(() => {
    if (missed) { was.current = true; return; }
    if (was.current && me && !me.expired_at) { was.current = false; setMsg(null); setAsked(false); try { reload && reload(); } catch {} }
  }, [missed, me && me.due_at]);
  if (!missed) return h(R.Fragment, null, h(OwReqHead, { lang, st, riderName }), children || null);
  const ask = () => {
    if (busy) return;
    setBusy(true); setMsg(null);
    call("ride_answer_ask_again", { p_request: rid }).then((x) => {
      const d = x && x.data;
      if (x && x.error) setMsg(why(lang, "net"));
      else if (d && d.ok) setAsked(true);
      else setMsg(why(lang, d && d.reason));
      owAwRefresh();
    }).catch(() => setMsg(why(lang, "net"))).finally(() => setBusy(false));
  };
  const rs = me.resend || (asked ? "asked" : null);
  const line = rs === "asked" ? tr(lang, "Asked. You get an alert if it is sent again.", "Pedido hecho. Le llega una alerta si se envía de nuevo.")
    : rs === "no" ? tr(lang, "The passenger chose not to send it again.", "Quien pidió el viaje decidió no enviarlo de nuevo.")
    : rs === "yes" ? tr(lang, "It was sent again once already. This request is closed for you.", "Ya se envió de nuevo una vez. Esta solicitud queda cerrada para usted.")
    : me.can_ask ? null : tr(lang, "This request is closed.", "Esta solicitud está cerrada.");
  return h(R.Fragment, null,
    h("section", { "data-ow": "missed-request", role: "group", className: "card mt-3 space-y-2 !p-4", style: { borderColor: "rgba(225,29,72,.55)" } },
      h("p", { className: "text-[15px] font-bold" }, tr(lang, "Missed request", "Solicitud perdida")),
      h("p", { className: "text-[13.5px] leading-snug opacity-75" }, tr(lang, "The time to answer ran out.", "Se acabó el tiempo para responder.")),
      line ? h("p", { role: "status", "data-ow": "missed-state", className: "text-[13.5px] font-bold leading-snug" }, line) : null,
      msg ? h("p", { role: "alert", "data-ow": "missed-msg", className: "text-[13px] font-bold" }, msg) : null,
      !rs && me.can_ask ? h("button", { type: "button", "data-ow": "missed-ask", disabled: busy, "aria-busy": busy ? "true" : undefined, onClick: ask, className: "btn-primary w-full disabled:opacity-50", style: { minHeight: 48 } }, tr(lang, "Ask to send again", "Pedir reenvío")) : null),
    null);
}

/* ---------- rider + driver: answer windows that keep refreshing while a send-again is still possible ---------- */
let awGone = false;
export function owUseAnsWin2(rid, active) {
  const [st, setSt] = R.useState(null);
  R.useEffect(() => {
    if (!rid || !active || awGone) { setSt(null); return undefined; }
    let on = true, tm = null;
    const go = () => {
      clearTimeout(tm);
      call("ride_answer_windows", { p_request: rid }).then((r) => {
        if (!on) return;
        if (r && r.error) {
          const c = String(r.error.code || "");
          if (c === "PGRST202" || c === "42883" || /Could not find the function/i.test(String(r.error.message || ""))) { awGone = true; setSt(null); return; }
          tm = setTimeout(go, 15000); return;
        }
        const d = r && r.data;
        if (!d || !Array.isArray(d.drivers)) { setSt(null); return; }
        const sn = Date.parse(d.server_now), off = Number.isFinite(sn) ? sn - Date.now() : 0, by = {};
        let any = false, waiting = false;
        for (const x of d.drivers) { if (!x) continue; by[x.driver_id] = x; if (x.due_at || x.expired_at) any = true; if (x.resend === "asked" || x.can_ask) waiting = true; }
        setSt(any ? { by, off, closed: !!d.system_closed, list: d.drivers, status: d.status, open: !!d.resend_open } : null);
        if (d.status === "open" || (d.resend_open && waiting)) tm = setTimeout(go, d.status === "open" ? 10000 : 6000);
      }).catch(() => { if (on) tm = setTimeout(go, 15000); });
    };
    go();
    const bump = () => go();
    window.addEventListener("ow-aw-refresh", bump);
    return () => { on = false; clearTimeout(tm); window.removeEventListener("ow-aw-refresh", bump); };
  }, [rid, active]);
  return st;
}
/** rider, one driver row. Waiting: the countdown (rider3). After the window: why it was missed, the send-again card when the driver asked, Pick another driver. */
export function OwAnsLine2({ lang, aw, rid, driverId, name, onChanged, ride, closed }) {
  const w = aw && aw.by ? aw.by[driverId] : null;
  const was = R.useRef(null);
  R.useEffect(() => {
    // the request came back to life (sent again) or closed: let the screen underneath reload once
    const k = w ? String(!!w.expired_at) + "/" + String(w.resend || "") : null;
    if (was.current !== null && k !== null && was.current !== k) { try { onChanged && onChanged(); } catch {} }
    was.current = k;
  }, [w && w.expired_at, w && w.resend]);
  if (!w) return null;
  if (!w.expired_at) return w.off && w.state === "sent" && !w.answered ? h(R.Fragment, null, h(R3Line, { lang, aw, driverId, name }),
    h("p", { "data-ow": "off-wait", className: "mt-1.5 text-[13px] leading-snug opacity-80" }, tr(lang, (String(name || "").trim().split(/\s+/)[0] || "Your driver") + " is off, so the answer may be late or never come. You can ask someone else too: the first to accept gets the ride.", (String(name || "").trim().split(/\s+/)[0] || "Esa persona") + " no está en línea: la respuesta puede tardar o no llegar. También puede preguntarle a alguien más: quien acepte primero hace el viaje.")),
    h(C1PA, { ride, uid: ride && ride.rider_id, lang, d: "off-ask-other", className: "ow-tap ow-edge mt-2 flex w-full items-center justify-center rounded-xl border text-[14px] font-bold", style: { minHeight: 48 } })) : h(R3Line, { lang, aw, driverId, name });
  return h("div", { "data-ow": "answer-expired", role: "status", className: "mt-2" },
    h("p", { "data-ow": "answer-why", className: "text-[14px] font-bold", style: SCROLL }, owMissWhy(lang, name, w)),
    w.resend === "asked" ? h(OwResendAsk, { lang, rid, driverId, name }) : null,
    w.resend === "no" ? h("p", { className: "mt-1 text-[12.5px] opacity-70" }, tr(lang, "You chose not to send it again.", "Usted decidió no enviarla de nuevo.")) : null,
    // closed request: the one button lives in the "This request was closed." card above, so none here
    closed ? null : h(C1PA, { ride, uid: ride && ride.rider_id, lang, d: "answer-pick-another", className: "ow-tap ow-edge mt-2 flex w-full items-center justify-center rounded-xl border text-[14px] font-bold", style: { minHeight: 48 } }),
    h("p", { "data-ow": "answer-kept", className: "mt-1.5 text-[12.5px] opacity-70" }, tr(lang,
      "Your trip details are kept. " + (name || "Your driver") + " may still write to you, so check Messages.",
      "Los datos de su viaje se conservan. " + (name || "Esa persona") + " aún puede escribirle, así que revise Mensajes.")));
}
/** driver, above the request card while the window is running: who asked and how long there is to answer */
export function OwReqHead({ lang, st, riderName }) {
  const me = st && st.me;
  const live = !!(me && !me.expired_at && me.due_at && !me.answered && me.state === "sent");
  const [, tick] = R.useState(0);
  R.useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [live]);
  if (!live) return null;
  /* cd1 (Lee, 24 Dec 2026): a running clock with tick marks instead of a fixed line */
  const left = (Date.parse(me.due_at) - (Date.now() + (st.off || 0))) / 1000, who = A3who(st.riderFirst, riderName);
  const s = Math.max(0, Math.ceil(left)), mm = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  return h("div", { "data-ow": "request-head", role: "status", className: "card mt-3 !p-3", style: { borderColor: TEAL } },
    h("p", { className: "text-[15px] font-extrabold leading-snug", style: SCROLL }, me.off ? tr(lang, "You are off. " + (who || "A passenger") + " is asking for you.", "Usted no está en línea. " + (who || "Alguien") + " le pide un viaje.") : who ? tr(lang, who + " requested you.", who + " le pidió un viaje.") : tr(lang, "New ride request.", "Nueva solicitud de viaje.")),
    me.off ? h("p", { "data-ow": "off-driver", className: "mt-1 text-[13px] leading-snug opacity-80" }, tr(lang, "If you accept, you go online. If you don't, it never counts against you.", "Si acepta, queda en línea. Si no, nunca cuenta en su contra.")) : null,
    h(OwCd, { d: "request-count", left, total: me.total_sec, min: 30, k: "m:" + me.due_at, className: "mt-1.5",
      text: left > 0 ? tr(lang, "Time left to answer: ", "Tiempo para responder: ") + mm : tr(lang, "Time is up. Checking…", "Se acabó el tiempo. Verificando…") }));
}
