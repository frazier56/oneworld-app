/* end1 + pen1 (Lee, 24 Dec 2026): a driver may end a ride anywhere, so a passenger is never kept in a car. When he ends
   more than about 200 metres from the drop-off he must say why within 24 hours. mx74 (Lee, 26 Dec 2026): both people are asked,
   each without seeing the other's answer. Same story: closed and paid. Different: the OneRide team decides and the pay waits.
   The card is a bright yellow, and the countdown of the ride sits inside it. */
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const OPTS = [["rider_asked", "The passenger asked to stop here", "El pasajero pidió parar aquí"], ["destination_changed", "The drop-off changed", "Cambió el destino"], ["road_blocked", "The road was closed or unsafe", "La vía estaba cerrada o era insegura"], ["map_wrong", "The map is wrong", "El mapa está mal"]];
/* or24 (Lee, 26 Dec 2026, 3:40 p.m.): "that doesn't necessarily mean the driver gets paid. It depends on the reason ... Do you wish to get paid".
   The driver picks his reason, then answers "Do you ask to be paid for this ride?" under it, and sends both together. His own decision to end it needs a short note, and No is marked. */
const OPTS2 = [...OPTS, ["driver_ended", "I decided to end the ride", "Yo decidí terminar el viaje"]];
const ROPTS = [["asked", "I asked to stop here", "Yo pedí parar aquí"], ["changed", "The drop-off changed", "Cambió el destino"], ["there", "This is where I was going", "Aquí era a donde iba"], ["road", "The road was closed or unsafe", "La vía estaba cerrada o era insegura"], ["driver", "The driver decided to end it", "El conductor decidió terminarlo"]];
/* one yellow for every "we need your answer" card in the app */
export const OW_ASK = { borderRadius: 22, padding: 14, color: "#231B00", background: "linear-gradient(115deg,#FFC61A 0%,#FFDC5E 48%,#FFF0B3 100%)", boxShadow: "0 8px 22px rgba(190,140,0,.26)" };
const TONE = { review: "rgba(20,184,166,.14)", accepted: "rgba(22,163,74,.14)", rejected: "rgba(225,29,72,.11)", conflict: "rgba(128,128,128,.15)" };
const LIVE = {};
/* mx92: the state of the question, for the money line on the same page */
const HOLD = {}, HL = new Set();
const pub = (id, v) => { if (id && HOLD[id] !== v) { HOLD[id] = v; HL.forEach((f) => { try { f(); } catch {} }); } };
export function useEndFarHold(id) { const [, k] = R.useState(0); R.useEffect(() => { const f = () => k((x) => x + 1); HL.add(f); return () => { HL.delete(f); }; }, []); return id ? HOLD[id] || "" : ""; }
function useOwner(id) {
  const me = R.useRef({}), [own, setOwn] = R.useState(!1);
  R.useEffect(() => {
    if (!id) { setOwn(!1); return undefined; }
    const claim = () => { if (!LIVE[id]) LIVE[id] = me.current; setOwn(LIVE[id] === me.current); };
    claim(); window.addEventListener("ow-endfar", claim);
    return () => { window.removeEventListener("ow-endfar", claim); if (LIVE[id] === me.current) { delete LIVE[id]; try { window.dispatchEvent(new Event("ow-endfar")); } catch {} } };
  }, [id]);
  return own;
}
const farText = (m, en) => (m >= 1000 ? String(Math.round(m / 100) / 10).replace(".", en ? "." : ",") + " km" : Math.round(m / 10) * 10 + " m");
const big = { fontSize: 17, fontWeight: 800, lineHeight: 1.25, margin: 0, letterSpacing: "-.01em" }, small = { fontSize: 13.5, lineHeight: 1.4, margin: "5px 0 0", fontWeight: 600, opacity: 0.82 };
const Arrow = () => h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.55 } }, h("path", { d: "m9 6 6 6-6 6" }));
const rowBtn = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: 52, borderRadius: 16, border: 0, padding: "8px 14px", textAlign: "left", fontSize: 15, fontWeight: 700, lineHeight: 1.25, background: "rgba(255,255,255,.94)", color: "#231B00", boxShadow: "0 2px 8px rgba(120,88,0,.16)" };
/* the question itself, the same for the driver and the passenger */
function Ask({ T, d, who, title, rule, opts, busy, bad, head, send, pay }) {
  const [other, setOther] = R.useState(!1), [note, setNote] = R.useState(""), [sel, setSel] = R.useState(""), [want, setWant] = R.useState(null), box = R.useRef(null);
  const see = (always) => { const el = box.current; if (!el) return; try { const r = el.getBoundingClientRect(), vh = window.innerHeight || 700; if (always || r.top > vh - 260 || r.top < 70 || r.bottom > vh - 90) el.scrollIntoView({ block: r.height < vh - 220 ? "center" : "start", behavior: "smooth" }); } catch {} };
  R.useEffect(() => { const z = setTimeout(() => see(!1), 450); return () => clearTimeout(z); }, []);
  R.useEffect(() => { if (!sel) return undefined; const z = setTimeout(() => see(!1), 60); return () => clearTimeout(z); }, [sel]);
  if (pay) {
    const needNote = sel === "other" || sel === "driver_ended", okNote = !needNote || note.trim().length >= 5, can = !!sel && want !== null && okNote && !busy;
    const pick = (k) => { if (busy) return; setSel(k); if (k === "driver_ended") setWant(!1); };
    const yn = (v, a, b2) => h("button", { type: "button", role: "radio", "aria-checked": want === v, "data-ow": d + "-pay-" + (v ? "yes" : "no"), disabled: !!busy, onClick: () => setWant(v), className: "ow-tap", style: { minHeight: 50, borderRadius: 16, border: want === v ? "2px solid #0F766E" : "2px solid transparent", fontSize: 16, fontWeight: 800, background: want === v ? "#0F766E" : "rgba(255,255,255,.94)", color: want === v ? "#fff" : "#231B00", boxShadow: "0 2px 8px rgba(120,88,0,.16)" } }, T(a, b2));
    return h("section", { ref: box, "data-ow": d, "data-status": "needs_reason", role: "group", "aria-label": title, style: { ...OW_ASK, scrollMarginTop: 96, scrollMarginBottom: 110 } },
      head ? h("div", { "data-ow": d + "-clock", style: { margin: "0 0 12px", padding: "10px 12px 12px", borderRadius: 16, background: "rgba(255,255,255,.94)", color: "#231B00" } }, head) : null,
      h("p", { style: big }, title), h("p", { "data-ow": d + "-rule", style: small }, rule),
      h("div", { role: "radiogroup", "aria-label": title, style: { display: "grid", gap: 8, marginTop: 12 } },
        [...opts, ["other", "Something else", "Otra cosa"]].filter(([k]) => !sel || k === sel).map(([k, en, es]) => h("button", { key: k, type: "button", role: "radio", "aria-checked": sel === k, "data-ow": d + "-" + k, disabled: !!busy, onClick: () => pick(k), className: "ow-tap", style: { ...rowBtn, border: sel === k ? "2px solid #0F766E" : "2px solid transparent", background: sel === k ? "#fff" : rowBtn.background } }, h("span", null, T(en, es)),
          sel === k ? h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#0F766E", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" } }, h("path", { d: "M5 12.5l4.5 4.5L19 7.5" })) : h(Arrow)))),
      sel ? h("button", { type: "button", "data-ow": d + "-change", disabled: !!busy, onClick: () => { setSel(""); setWant(null); }, className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, marginTop: 2, padding: "0 4px", border: 0, background: "transparent", color: "#231B00", fontSize: 14, fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 4 } }, T("Change reason", "Cambiar motivo")) : null,
      needNote ? h("textarea", { "data-ow": d + "-text", rows: 3, maxLength: 500, value: note, onChange: (ev) => setNote(ev.target.value), "aria-label": T("What happened?", "¿Qué pasó?"), placeholder: T("What happened? A short note.", "¿Qué pasó? Una nota corta."), style: { width: "100%", boxSizing: "border-box", marginTop: 8, borderRadius: 16, border: "1px solid rgba(120,88,0,.4)", padding: "10px 12px", fontSize: 16, lineHeight: 1.35, background: "rgba(255,255,255,.94)", color: "#231B00", resize: "none" } }) : null,
      sel ? h("div", { "data-ow": d + "-pay", style: { marginTop: 6 } },
        h("p", { id: d + "-pay-q", style: { ...big, fontSize: 16 } }, T("Do you ask to be paid for this ride?", "¿Pide que se le pague este viaje?")),
        h("div", { role: "radiogroup", "aria-labelledby": d + "-pay-q", style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 } }, yn(!0, "Yes", "Sí"), yn(!1, "No", "No")),
        want === !1 ? h("p", { "data-ow": d + "-pay-hint", style: small }, T("No pay for this ride. Your OneScore is not touched. It closes now.", "Sin pago por este viaje. Su OneScore no cambia. Se cierra ya."))
          : want === !0 && sel === "driver_ended" ? h("p", { "data-ow": d + "-pay-hint", style: small }, T("Ending it yourself is not paid by the rule. The team reads your note and decides.", "Si usted lo termina, por regla no se paga. El equipo lee su nota y decide."))
          : want === !0 ? h("p", { "data-ow": d + "-pay-hint", style: small }, T("Paid when the passenger gives the same reason. If not, the team decides.", "Se paga si el pasajero da el mismo motivo. Si no, decide el equipo.")) : null) : null,
      sel ? h("button", { type: "button", "data-ow": d + "-send", disabled: !can, "aria-busy": !!busy, onClick: () => can && send(sel, needNote ? note.trim() : null, want), className: "btn-primary", style: { width: "100%", minHeight: 50, marginTop: 12, opacity: can ? 1 : 0.5 } }, busy ? "…" : T("Send", "Enviar")) : null,
      bad ? h("p", { role: "alert", style: { ...small, opacity: 1, fontWeight: 800, color: "#9F1239" } }, T("Could not save. Try again.", "No se pudo guardar. Intente de nuevo.")) : null);
  }
  return h("section", { ref: box, "data-ow": d, "data-status": "needs_reason", role: "group", "aria-label": title, style: { ...OW_ASK, scrollMarginTop: 96, scrollMarginBottom: 110 } },
    head ? h("div", { "data-ow": d + "-clock", style: { margin: "0 0 12px", padding: "10px 12px 12px", borderRadius: 16, background: "rgba(255,255,255,.94)", color: "#231B00" } }, head) : null,
    h("p", { style: big }, title), h("p", { "data-ow": d + "-rule", style: small }, rule),
    h("div", { style: { display: "grid", gap: 8, marginTop: 12 } },
      opts.map(([k, en, es]) => h("button", { key: k, type: "button", "data-ow": d + "-" + k, disabled: !!busy, onClick: () => send(k, null), className: "ow-tap", style: { ...rowBtn, opacity: busy && busy !== k ? 0.55 : 1 } }, h("span", null, busy === k ? "…" : T(en, es)), h(Arrow))),
      other ? null : h("button", { type: "button", "data-ow": d + "-other", disabled: !!busy, onClick: () => setOther(!0), className: "ow-tap", style: rowBtn }, h("span", null, T("Something else", "Otra cosa")), h(Arrow))),
    other ? h("div", { style: { marginTop: 8 } },
      h("textarea", { "data-ow": d + "-text", rows: 3, maxLength: 500, value: note, autoFocus: !0, onChange: (ev) => setNote(ev.target.value), "aria-label": T("What happened?", "¿Qué pasó?"), placeholder: T("What happened?", "¿Qué pasó?"), style: { width: "100%", boxSizing: "border-box", borderRadius: 16, border: "1px solid rgba(120,88,0,.4)", padding: "10px 12px", fontSize: 16, lineHeight: 1.35, background: "rgba(255,255,255,.94)", color: "#231B00", resize: "none" } }),
      h("button", { type: "button", "data-ow": d + "-send", disabled: !!busy || note.trim().length < 5, onClick: () => send("other", note.trim()), className: "btn-primary", style: { width: "100%", minHeight: 50, marginTop: 8, opacity: note.trim().length < 5 ? 0.5 : 1 } }, busy === "other" ? "…" : T("Send", "Enviar"))) : null,
    bad ? h("p", { role: "alert", style: { ...small, opacity: 1, fontWeight: 800, color: "#9F1239" } }, T("Could not save. Try again.", "No se pudo guardar. Intente de nuevo.")) : null);
}
const Say = ({ d, st, tone, a, b, c }) => h("section", { "data-ow": d, "data-status": st, role: "status", style: { borderRadius: 18, padding: "12px 14px", background: tone } }, h("p", { style: { ...big, fontSize: 15.5 } }, a), b ? h("p", { style: small }, b) : null, c);
export function OwEndFar({ ride, lang, head }) {
  const on = !!(ride && ride.id && (ride.driver_ended_at || ride.completion_due_at || ride.status === "completed")), own = useOwner(on ? ride.id : null);
  const [st0, setSt] = R.useState(null), [busy, setBusy] = R.useState(""), [bad, setBad] = R.useState(!1), [n, setN] = R.useState(0), [late, setLate] = R.useState(""), rid = ride && ride.id;
  /* mx5 (Max, ONB1 class): what was read or typed for one ride is never shown on another */
  const st = st0 && st0._rid === rid ? st0 : null;
  R.useEffect(() => { setBusy(""); setBad(!1); }, [rid]);
  R.useEffect(() => {
    if (!on || !own) return undefined;
    let live = !0;
    Promise.resolve(sb.rpc("ride_end_far_mine", { p_request: ride.id })).then((r) => { live && r && !r.error && r.data && setSt({ ...r.data, _rid: ride.id }); }).catch(() => {});
    return () => { live = !1; };
  }, [on, own, ride && ride.id, ride && ride.status, n]);
  R.useEffect(() => { if (rid && own && st) pub(rid, st.far ? (st.waived ? "waived" : st.status || (st.reason ? "review" : "needs_reason")) : "none"); }, [rid, own, st]);
  if (!own || !st || !st.far) return head || null;
  const T = (en, es) => tr(lang, en, es), status = st.status || (st.reason ? "review" : "needs_reason"), paid = !!st.paid_in_app, far = farText(Number(st.dist_m) || 0, lang === "en"), D = "end-far";
  const out = (x) => (head ? h(R.Fragment, null, head, h("div", { style: { height: 12 } }), x) : x);
  if (late === rid) return out(h(Say, { d: D, st: status, tone: TONE.rejected, a: T("The 24 hours to give a reason have passed.", "Ya pasaron las 24 horas para dar un motivo."), b: T("This ride closes as no reason given, which lowers your OneScore.", "Este viaje se cierra como sin motivo, y eso baja su OneScore.") + (paid ? T(" It is not paid.", " No se paga.") : "") }));
  if (status === "rejected" && st.waived) return out(h(Say, { d: D, st: "waived", tone: TONE.conflict, a: T("Closed. This ride is not paid.", "Cerrado. Este viaje no se paga."), b: T("You asked not to be paid. Your OneScore is not touched.", "Usted pidió que no se le pague. Su OneScore no cambia.") }));
  if (status === "review" && st.driver_side) return out(h(Say, { d: D, st: "driver_side", tone: TONE.review, a: T("Sent to the OneRide team.", "Enviado al equipo de OneRide."), b: T("Ending it yourself is not paid by the rule. The team reads your note and decides, usually in 24 to 48 hours.", "Si usted lo termina, por regla no se paga. El equipo lee su nota y decide, normalmente en 24 a 48 horas.") }));
  if (status === "review") return out(st.conflict
    ? h(Say, { d: D, st: "conflict", tone: TONE.conflict, a: T("The two answers don't match.", "Las dos respuestas no coinciden."), b: T("The OneRide team reviews the ride, usually in 24 to 48 hours.", "El equipo de OneRide revisa el viaje, normalmente en 24 a 48 horas.") + (paid ? T(" Your pay for this ride waits until then.", " Su pago por este viaje espera hasta entonces.") : "") })
    : h(Say, { d: D, st: status, tone: TONE.review, a: T("Reason sent.", "Motivo enviado."), b: T("We asked the passenger too. If you both say the same, it closes by itself.", "También le preguntamos al pasajero. Si los dos dicen lo mismo, se cierra solo.") + (paid ? T(" Your pay for this ride waits until then.", " Su pago por este viaje espera hasta entonces.") : "") }));
  if (status === "accepted") return out(h(Say, { d: D, st: status, tone: TONE.accepted, a: T("Reason accepted.", "Motivo aceptado.") + (paid ? T(" You are paid for the whole ride.", " Se le paga el viaje completo.") : "") }));
  if (status === "rejected") return out(h(Say, { d: D, st: status, tone: TONE.rejected, a: st.auto ? T("You gave no reason in 24 hours for ending this ride early.", "No dio un motivo en 24 horas por terminar este viaje antes.") : T("Your reason for ending this ride early was not accepted.", "Su motivo para terminar este viaje antes no fue aceptado."), b: (paid ? T("This ride is not paid. ", "Este viaje no se paga. ") : "") + T("This lowers your OneScore.", "Esto baja su OneScore."),
    c: st.decision_note ? h("p", { "data-ow": "end-far-note", style: { ...small, fontWeight: 700, overflowWrap: "anywhere" } }, T("From the team: ", "Del equipo: ") + st.decision_note) : null }));
  const askPay = st.ask_pay === !0;
  const send = (k, nt, want) => {
    if (busy) return;
    setBusy(k); setBad(!1);
    Promise.resolve(sb.rpc("ride_end_far_reason", askPay ? { p_request: ride.id, p_reason: k, p_note: nt || null, p_wants_pay: want !== !1 } : { p_request: ride.id, p_reason: k, p_note: nt || null })).then((r) => { const d = r && !r.error && r.data; d && (d.ok || d.reason === "already") ? setN((x) => x + 1) : d && d.reason === "expired" ? (setLate(ride.id), setN((x) => x + 1)) : setBad(!0); }).catch(() => setBad(!0)).finally(() => setBusy(""));
  };
  const left = st.reason_due_at ? Math.max(0, Math.ceil((Date.parse(st.reason_due_at) - Date.now()) / 36e5)) : null;
  return h(Ask, { key: rid, T, d: D, head, busy, bad, send, pay: askPay, opts: askPay ? OPTS2 : OPTS, title: T("You ended " + far + " before the drop-off. Why?", "Terminó " + far + " antes del destino. ¿Por qué?"),
    rule: (askPay ? T("Pick the reason, then say if you ask to be paid.", "Elija el motivo y diga si pide que se le pague.") : T("The passenger gets the same question. Answers that match close it.", "Al pasajero le preguntamos lo mismo. Si coinciden, se cierra.")) + T(" No answer in 24 hours lowers your OneScore.", " Sin respuesta en 24 horas, baja su OneScore.") + (left != null && left <= 23 ? T(" Time left: " + left + " h.", " Le quedan " + left + " h.") : "") });
}
/* the passenger's side of the same question */
export function OwEndFarRider({ ride, lang }) {
  const rid = ride && ride.id, on = !!(rid && (ride.driver_ended_at || ride.status === "completed")), own = useOwner(on ? rid + ":p" : null), [st0, setSt] = R.useState(null), [busy, setBusy] = R.useState(""), [bad, setBad] = R.useState(!1), [n, setN] = R.useState(0), st = st0 && st0._rid === rid ? st0 : null;
  R.useEffect(() => { setBusy(""); setBad(!1); }, [rid]);
  /* or28: one loader. q guards a late answer (another ride, an older call); fly keeps it to one request at a time; a 12 s limit frees it if the line hangs. */
  const seq = R.useRef(0), fly = R.useRef(!1), tries = R.useRef(0), miss = R.useRef(0), [lost, setLost] = R.useState(!1), [tk, setTk] = R.useState(0);
  const pull = R.useCallback(() => { if (!on || !own || fly.current) return Promise.resolve(); const q = ++seq.current, id = rid; fly.current = !0;
    /* or30: a call that runs out of time is cancelled for real; a failed call is counted so the first load can be tried again */
    const ac = typeof AbortController === "function" ? new AbortController() : null, b = sb.rpc("ride_end_far_rider", { p_request: id }); ac && b && typeof b.abortSignal === "function" && b.abortSignal(ac.signal);
    let z = 0; const bad = () => { if (q === seq.current) miss.current++; };
    return Promise.race([Promise.resolve(b), new Promise((_, no) => { z = setTimeout(() => { try { ac && ac.abort(); } catch {} no(new Error("timeout")); }, 12e3); })])
      .then((r) => { if (q !== seq.current) return; if (r && !r.error && r.data) { miss.current = 0; setLost(!1); setSt({ ...r.data, _rid: id }); } else bad(); }).catch(bad).finally(() => { clearTimeout(z); if (q === seq.current) { fly.current = !1; setTk((x) => x + 1); } }); }, [on, own, rid]);
  R.useEffect(() => { if (!on || !own) return undefined; tries.current = 0; miss.current = 0; setLost(!1); pull(); return () => { seq.current++; fly.current = !1; }; }, [on, own, rid, ride && ride.status, n]);
  R.useEffect(() => { if (!on || !own || st || !miss.current) return undefined; if (miss.current > 5) { setLost(!0); return undefined; } const z = setTimeout(pull, [5, 15, 30, 60, 120][miss.current - 1] * 1e3); return () => clearTimeout(z); }, [on, own, rid, !!st, tk]);
  const moving = !!st && st.result === "refund" && (st.refund === "checking" || st.refund === "pending"), settled = !!st && (!st.far || (!!st.closed && !moving));
  R.useEffect(() => { if (!on || !own || !moving || tries.current >= 40) return undefined; const z = setTimeout(() => { tries.current++; pull(); }, [15, 30, 60, 120][Math.min(tries.current, 3)] * 1e3); return () => clearTimeout(z); }, [on, own, rid, moving, tk]);
  R.useEffect(() => { if (!on || !own || settled) return undefined; const f = () => { document.visibilityState === "visible" && pull(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, [on, own, rid, settled, pull]);
  if (own && !st && lost) return h("div", { "data-ow": "end-far-p-retry", className: "mt-3 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3", style: { background: "rgba(128,128,128,.12)" } },
    h("span", { style: { flex: "1 1 150px", minWidth: 0, fontSize: 13.5, lineHeight: 1.35, opacity: 0.8 } }, tr(lang, "We could not load how this ride ended.", "No pudimos cargar cómo terminó este viaje.")),
    h("button", { type: "button", "data-ow": "end-far-p-again", onClick: () => { miss.current = 0; setLost(!1); pull(); }, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[13.5px] font-bold" }, tr(lang, "Try again", "Reintentar")));
  if (!own || !st || !st.far) return null;
  const T = (en, es) => tr(lang, en, es), D = "end-far-p", far = farText(Number(st.dist_m) || 0, lang === "en");
  if (st.result === "refund") return h(Say, { d: D, st: "refund", tone: TONE.accepted, a: T("Your driver ended the ride early and is not paid for it.", "Su conductor terminó el viaje antes y no cobra."), b: st.refund === "done" ? T("Your money was refunded.", "Su dinero fue reembolsado.") : st.refund === "pending" ? T("Your refund is on its way. You get all of it back.", "Su reembolso va en camino. Le devolvemos todo.") : st.refund === "checking" ? T("We are checking your payment. If money was taken, you get all of it back.", "Estamos revisando su pago. Si se cobró, le devolvemos todo.") : st.paid_in_app ? T("Your money comes back in full.", "Le devolvemos todo su dinero.") : T("You owe nothing.", "Usted no debe nada.") });
  if (st.mine) return h(Say, { d: D, st: st.conflict ? "conflict" : "sent", tone: st.conflict ? TONE.conflict : TONE.review, a: T("Thank you. We have your answer.", "Gracias. Ya tenemos su respuesta."), b: st.conflict ? T("The OneRide team reviews this ride and writes to you in the app.", "El equipo de OneRide revisa este viaje y le escribe en la app.") : null });
  if (!st.open) return null;
  const send = (k, nt) => { if (busy) return; setBusy(k); setBad(!1); Promise.resolve(sb.rpc("ride_end_far_rider_say", { p_request: rid, p_reason: k, p_note: nt || null })).then((r) => { const d = r && !r.error && r.data; d && (d.ok || d.reason === "already" || d.reason === "expired") ? setN((x) => x + 1) : setBad(!0); }).catch(() => setBad(!0)).finally(() => setBusy("")); };
  return h(Ask, { key: rid, T, d: D, busy, bad, send, opts: ROPTS, title: T("Your ride ended " + far + " before the drop-off. Why?", "Su viaje terminó " + far + " antes del destino. ¿Por qué?"), rule: T("The driver gets the same question and does not see your answer.", "Al conductor le preguntamos lo mismo y no ve su respuesta.") });
}
