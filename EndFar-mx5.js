/* end1 + pen1 (Lee, 24 Dec 2026): a driver may end a ride anywhere, so a passenger is never kept in a car. When he ends
   more than about 200 metres from the drop-off he must say why within 24 hours and the OneRide team decides. Accepted: paid
   for the whole ride. Not accepted, or no reason: not paid for that ride (when it was paid in the app) and his OneScore drops.
   This card is the driver's side of that: the question, then the wait, then the answer. */
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const OPTS = [["rider_asked", "The passenger asked to stop here", "El pasajero pidió parar aquí"], ["destination_changed", "The drop-off changed", "Cambió el destino"], ["road_blocked", "The road was closed or unsafe", "La vía estaba cerrada o era insegura"], ["map_wrong", "The map is wrong", "El mapa está mal"]];
const TONE = { needs_reason: ["rgba(245,158,11,.13)", "rgba(245,158,11,.5)"], review: ["rgba(20,184,166,.12)", "rgba(20,184,166,.45)"], accepted: ["rgba(22,163,74,.13)", "rgba(22,163,74,.5)"], rejected: ["rgba(225,29,72,.1)", "rgba(225,29,72,.45)"] };
/* the ride screen has more than one place that can hold this card; only one of them shows it at a time */
const LIVE = {};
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
export function OwEndFar({ ride, lang }) {
  const on = !!(ride && ride.id && (ride.driver_ended_at || ride.completion_due_at || ride.status === "completed")), own = useOwner(on ? ride.id : null);
  const [st0, setSt] = R.useState(null), [busy, setBusy] = R.useState(""), [bad, setBad] = R.useState(!1), [other, setOther] = R.useState(!1), [note, setNote] = R.useState(""), [n, setN] = R.useState(0), [late, setLate] = R.useState(""), rid = ride && ride.id;
  /* mx5 (Max, ONB1 class): what was read or typed for one ride is never shown on another */
  const st = st0 && st0._rid === rid ? st0 : null;
  R.useEffect(() => { setBusy(""); setBad(!1); setOther(!1); setNote(""); }, [rid]);
  R.useEffect(() => {
    if (!on || !own) return undefined;
    let live = !0;
    Promise.resolve(sb.rpc("ride_end_far_mine", { p_request: ride.id })).then((r) => { live && r && !r.error && r.data && setSt({ ...r.data, _rid: ride.id }); }).catch(() => {});
    return () => { live = !1; };
  }, [on, own, ride && ride.id, ride && ride.status, n]);
  if (!own || !st || !st.far) return null;
  const T = (en, es) => tr(lang, en, es), status = st.status || (st.reason ? "review" : "needs_reason"), paid = !!st.paid_in_app, tone = TONE[status] || TONE.review;
  const m = Number(st.dist_m) || 0, far = m >= 1000 ? String(Math.round(m / 100) / 10).replace(".", lang === "en" ? "." : ",") + " km" : Math.round(m / 10) * 10 + " m";
  const box = { borderRadius: 16, padding: 12, background: tone[0], border: "1px solid " + tone[1] }, big = { fontSize: 14.5, fontWeight: 800, lineHeight: 1.3, margin: 0 }, small = { fontSize: 13.5, lineHeight: 1.35, margin: "6px 0 0", opacity: 0.88 };
  if (status === "review") return h("section", { "data-ow": "end-far", "data-status": status, role: "status", style: box },
    h("p", { style: big }, T("Reason sent.", "Motivo enviado.")),
    h("p", { style: small }, T("The OneRide team decides, usually in 24 to 48 hours.", "El equipo de OneRide decide, normalmente en 24 a 48 horas.") + (paid ? T(" Your pay for this ride waits until then.", " Su pago por este viaje espera hasta entonces.") : "")));
  if (status === "accepted") return h("section", { "data-ow": "end-far", "data-status": status, role: "status", style: box },
    h("p", { style: big }, T("Reason accepted.", "Motivo aceptado.") + (paid ? T(" You are paid for the whole ride.", " Se le paga el viaje completo.") : "")));
  if (status === "rejected") return h("section", { "data-ow": "end-far", "data-status": status, role: "status", style: box },
    h("p", { style: big }, st.auto ? T("You gave no reason in 24 hours for ending this ride early.", "No dio un motivo en 24 horas por terminar este viaje antes.") : T("Your reason for ending this ride early was not accepted.", "Su motivo para terminar este viaje antes no fue aceptado.")),
    h("p", { style: small }, (paid ? T("This ride is not paid. ", "Este viaje no se paga. ") : "") + T("This lowers your OneScore.", "Esto baja su OneScore.")),
    st.decision_note ? h("p", { "data-ow": "end-far-note", style: { ...small, fontWeight: 700, overflowWrap: "anywhere" } }, T("From the team: ", "Del equipo: ") + st.decision_note) : null);
  const send = (k, nt) => {
    if (busy) return;
    setBusy(k); setBad(!1);
    Promise.resolve(sb.rpc("ride_end_far_reason", { p_request: ride.id, p_reason: k, p_note: nt || null })).then((r) => { const d = r && !r.error && r.data; d && (d.ok || d.reason === "already") ? (setOther(!1), setN((x) => x + 1)) : d && d.reason === "expired" ? (setLate(ride.id), setOther(!1), setN((x) => x + 1)) : setBad(!0); }).catch(() => setBad(!0)).finally(() => setBusy(""));
  };
  if (late === rid) return h("section", { "data-ow": "end-far", "data-status": status, "data-late": "1", role: "status", style: box },
    h("p", { style: big }, T("The 24 hours to give a reason have passed.", "Ya pasaron las 24 horas para dar un motivo.")),
    h("p", { style: small }, T("This ride closes as no reason given, which lowers your OneScore.", "Este viaje se cierra como sin motivo, y eso baja su OneScore.") + (paid ? T(" It is not paid.", " No se paga.") : "")));
  const left = st.reason_due_at ? Math.max(0, Math.ceil((Date.parse(st.reason_due_at) - Date.now()) / 36e5)) : null, btn = { minHeight: 46, borderRadius: 14, border: 0, padding: "0 14px", textAlign: "left", fontSize: 14.5, fontWeight: 700, background: "rgba(128,128,128,.16)", color: "inherit" };
  return h("section", { "data-ow": "end-far", "data-status": status, role: "group", "aria-label": T("Why did you end early?", "¿Por qué terminó antes?"), style: box },
    h("p", { style: big }, T("You ended about " + far + " from the drop-off. Why?", "Terminó a unos " + far + " del destino. ¿Por qué?")),
    h("p", { "data-ow": "end-far-rule", style: small }, T("Answer within 24 hours. The OneRide team decides.", "Responda en 24 horas. El equipo de OneRide decide.") + (paid ? T(" Your pay for this ride is on hold until then.", " Su pago por este viaje queda en espera hasta entonces.") : "") + T(" No reason, or one that is not accepted, lowers your OneScore.", " Sin motivo, o con un motivo no aceptado, baja su OneScore.") + (left != null && left <= 23 ? T(" Time left: " + left + " h.", " Le quedan " + left + " h.") : "")),
    h("div", { style: { display: "grid", gap: 8, marginTop: 10 } },
      OPTS.map(([k, en, es]) => h("button", { key: k, type: "button", "data-ow": "end-far-" + k, disabled: !!busy, onClick: () => send(k, null), className: "ow-tap", style: { ...btn, opacity: busy && busy !== k ? 0.55 : 1 } }, busy === k ? "…" : T(en, es))),
      other ? null : h("button", { type: "button", "data-ow": "end-far-other", disabled: !!busy, onClick: () => setOther(!0), className: "ow-tap", style: btn }, T("Something else", "Otra cosa"))),
    other ? h("div", { style: { marginTop: 8 } },
      h("textarea", { "data-ow": "end-far-text", rows: 3, maxLength: 500, value: note, autoFocus: !0, onChange: (ev) => setNote(ev.target.value), "aria-label": T("What happened?", "¿Qué pasó?"), placeholder: T("What happened?", "¿Qué pasó?"), style: { width: "100%", boxSizing: "border-box", borderRadius: 14, border: "1px solid rgba(128,128,128,.4)", padding: "10px 12px", fontSize: 16, lineHeight: 1.35, background: "transparent", color: "inherit" } }),
      h("button", { type: "button", "data-ow": "end-far-send", disabled: !!busy || note.trim().length < 5, onClick: () => send("other", note.trim()), className: "btn-primary", style: { width: "100%", minHeight: 48, marginTop: 8, opacity: note.trim().length < 5 ? 0.5 : 1 } }, busy === "other" ? "…" : T("Send", "Enviar"))) : null,
    bad ? h("p", { role: "alert", style: { ...small, fontWeight: 700, color: "#be123c" } }, T("Could not save. Try again.", "No se pudo guardar. Intente de nuevo.")) : null);
}
