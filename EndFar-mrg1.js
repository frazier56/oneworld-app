/* end1 (Lee, 24 Dec 2026): a driver who ended the ride more than about 200 metres from the drop-off is asked what happened.
   It never blocks him and nothing is taken from him; the answer goes to the team with the note the server already left. */
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const OPTS = [["rider_asked", "The passenger asked to stop here", "El pasajero pidió parar aquí"], ["destination_changed", "The drop-off changed", "Cambió el destino"], ["road_blocked", "The road was closed or unsafe", "La vía estaba cerrada o era insegura"], ["map_wrong", "The map is wrong", "El mapa está mal"]];
export function OwEndFar({ ride, lang }) {
  const on = !!(ride && ride.id && (ride.driver_ended_at || ride.completion_due_at));
  const [st, setSt] = R.useState(null), [busy, setBusy] = R.useState(""), [done, setDone] = R.useState(!1), [bad, setBad] = R.useState(!1);
  R.useEffect(() => {
    if (!on) return undefined;
    let live = !0;
    Promise.resolve(sb.rpc("ride_end_far_mine", { p_request: ride.id })).then((r) => { live && r && !r.error && r.data && setSt(r.data); }).catch(() => {});
    return () => { live = !1; };
  }, [on, ride && ride.id]);
  if (done) return h("p", { role: "status", "data-ow": "end-far-done", className: "text-[13.5px] font-bold" }, tr(lang, "Thanks. Your answer was saved.", "Gracias. Su respuesta quedó guardada."));
  if (!st || !st.far || st.reason) return null;
  const m = Number(st.dist_m) || 0, far = m >= 1000 ? String(Math.round(m / 100) / 10).replace(".", lang === "en" ? "." : ",") + " km" : Math.round(m / 10) * 10 + " m";
  const pick = (k) => {
    if (busy) return;
    setBusy(k); setBad(!1);
    Promise.resolve(sb.rpc("ride_end_far_reason", { p_request: ride.id, p_reason: k, p_note: null })).then((r) => { r && !r.error && r.data && (r.data.ok || r.data.reason === "already") ? setDone(!0) : setBad(!0); }).catch(() => setBad(!0)).finally(() => setBusy(""));
  };
  return h("section", { "data-ow": "end-far", role: "group", "aria-label": tr(lang, "What happened?", "¿Qué pasó?"), style: { borderRadius: 16, padding: 12, background: "rgba(245,158,11,.12)", border: "1px solid rgba(245,158,11,.45)" } },
    h("p", { className: "text-[14.5px] font-bold leading-snug" }, tr(lang, "You ended about " + far + " from the drop-off. What happened?", "Terminó a unos " + far + " del destino. ¿Qué pasó?")),
    h("div", { style: { display: "grid", gap: 8, marginTop: 10 } }, OPTS.map(([k, en, es]) => h("button", { key: k, type: "button", "data-ow": "end-far-" + k, disabled: !!busy, "aria-busy": busy === k ? "true" : undefined, onClick: () => pick(k), className: "ow-tap", style: { minHeight: 46, borderRadius: 14, border: 0, padding: "0 14px", textAlign: "left", fontSize: 14.5, fontWeight: 700, color: "inherit", background: "rgba(128,128,128,.16)", opacity: busy && busy !== k ? 0.5 : 1 } }, tr(lang, en, es)))),
    bad ? h("p", { role: "alert", className: "text-[13px] font-bold", style: { marginTop: 8, color: "#e11d48" } }, tr(lang, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo.")) : null,
    h("p", { className: "text-[12.5px] opacity-70", style: { marginTop: 8 } }, tr(lang, "This only helps us review the ride. Nothing is taken from you.", "Esto solo nos ayuda a revisar el viaje. No se le descuenta nada.")));
}
