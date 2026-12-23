/* life2: arrival acknowledgement. Both sides get "Slide to complete" at the destination; each sees the other's state.
   Only active on rides the server marked as needing both acknowledgements (arrival gate). Does nothing on other rides. */
import { a as m, j as a, s as S, W as t } from "./index-DpAwH6VP.js";
import { owArrNextSeq as SEQ } from "./RideCancelV2.js";
const one = (r) => (r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) : null);
const uid = () => {
  try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch {}
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/[x8]/g, (c) => { const n = (Math.random() * 16) | 0; return (c === "x" ? n : (n & 3) | 8).toString(16); });
};
const NOGATE = {};
/* [state, refresh]. state is null until known; {gated:false} on normal rides (asked once, then never again). */
export function owUseGate(e) {
  const on = !!e && e.status === "in_progress" && e.completion_gated !== false;
  const id = e ? e.id : null;
  const [g, setG] = m.useState(null), [n, setN] = m.useState(0);
  m.useEffect(() => {
    if (!on || !id) { setG(null); return; }
    if (NOGATE[id]) { setG({ gated: !1 }); return; }
    let dead = !1, tm = null;
    const run = async () => {
      if (dead) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") { tm = setTimeout(run, 6e3); return; }
      try {
        const d = one(await S.rpc("ride_arrival_status", { p_request: id }));
        if (dead) return;
        if (d) { setG(d); if (d.gated === !1) { NOGATE[id] = !0; return; } }
      } catch {}
      tm = setTimeout(run, 6e3);
    };
    run();
    const vis = () => { if (document.visibilityState === "visible") { clearTimeout(tm); run(); } };
    document.addEventListener("visibilitychange", vis);
    return () => { dead = !0; clearTimeout(tm); document.removeEventListener("visibilitychange", vis); };
  }, [on, id, n]);
  return [g, () => setN((x) => x + 1)];
}
/* the driver's phone tells the server where it is, only when location is already allowed (never asks) */
function useReporter(e, o, g, refresh) {
  const rev = m.useRef(0), [loc, setLoc] = m.useState("wait");
  rev.current = g && g.dest_rev != null ? g.dest_rev : 0;
  const live = !o && !!g && g.gated === !0 && !g.completed && !g.held && !g.driver_acked;
  m.useEffect(() => {
    if (!live) return;
    let dead = !1, wid = null, last = 0, busy = !1, was = "";
    const geo = typeof navigator !== "undefined" ? navigator.geolocation : null;
    if (!geo || !navigator.permissions || !navigator.permissions.query) { setLoc("off"); return; }
    const send = async (p) => {
      if (dead || busy || !p || !p.coords) return;
      const now = Date.now();
      if (now - last < 5e3) return;
      const c = p.coords;
      if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude) || !Number.isFinite(c.accuracy)) return;
      const seq = SEQ(e.id);
      if (seq == null) return;
      last = now; busy = !0;
      try {
        const ts = Number(p.timestamp);
        const d = one(await S.rpc("ride_arrival_report", { p_request: e.id, p_dest_rev: rev.current, p_lat: c.latitude, p_lng: c.longitude, p_accuracy_m: c.accuracy,
          p_observed_at: new Date(Number.isFinite(ts) && ts > 0 ? Math.min(ts, now) : now).toISOString(), p_seq: seq }));
        if (dead) return;
        if (d && d.ok) { setLoc(d.status === "arrived" ? "here" : "on"); if (d.status !== was) { was = d.status; refresh(); } }
        else if (d && d.reason === "poor_accuracy") setLoc("weak");
        else if (d && d.reason === "stale_destination") refresh();
        else if (d && d.reason === "not_applicable") refresh();
      } catch {} finally { busy = !1; }
    };
    navigator.permissions.query({ name: "geolocation" }).then((st) => {
      if (dead) return;
      if (!st || st.state !== "granted") { setLoc("off"); return; }
      setLoc("on");
      wid = geo.watchPosition(send, () => { if (!dead) setLoc("weak"); }, { enableHighAccuracy: !0, maximumAge: 5e3, timeout: 2e4 });
    }, () => { if (!dead) setLoc("off"); });
    return () => { dead = !0; if (wid != null) try { geo.clearWatch(wid); } catch {} };
  }, [live, e.id]);
  return loc;
}
const WHY = [
  ["GPS is not working", "El GPS no funciona"],
  ["We stopped where the passenger asked", "Paramos donde se pidió"],
  ["The pin is in the wrong place", "El punto del mapa está mal"],
];
export function OwArrAck({ ride: e, isRider: o, other: i, lang: r, gate: g, refresh, Slide, Bar, stale, onChanged }) {
  const [busy, setBusy] = m.useState(!1), [err, setErr] = m.useState(null), [open, setOpen] = m.useState(null), [why, setWhy] = m.useState(""), [k, setK] = m.useState(0);
  const op = m.useRef({}), lock = m.useRef(!1);
  const loc = useReporter(e, o, g, refresh);
  if (!g || g.gated !== !0 || g.completed) return null;
  const mine = o ? !!g.rider_acked : !!g.driver_acked, theirs = o ? !!g.driver_acked : !!g.rider_acked;
  const here = !!g.arrived && !!g.latch_active;
  const canSlide = !mine && !g.held && (here || (o && theirs));
  const who = i || t(r, "the other person", "la otra persona");
  async function ack(kind, reason) {
    if (lock.current || busy) return;
    const key = kind + "|" + (reason || "");
    if (!op.current[key]) op.current[key] = uid();
    lock.current = !0; setBusy(!0); setErr(null);
    let d = null, fail = !1;
    try {
      const x = await S.rpc("ride_completion_ack", { p_request: e.id, p_op: op.current[key], p_result: kind === "issue" ? "issue" : "ok", p_dest_rev: g.dest_rev,
        p_mode: kind === "verified" ? "verified" : "manual", p_reason: reason || null });
      if (x && x.error) fail = !0; else d = one(x);
    } catch { fail = !0; }
    lock.current = !1; setBusy(!1);
    if (fail || !d) { setErr(t(r, "That did not save. Check your connection and try again.", "No se guardó. Revise su conexión e intente de nuevo.")); setK((x) => x + 1); return; }
    delete op.current[key];
    if (d.ok) { setOpen(null); setWhy(""); refresh(); if (d.status === "completed" || d.status === "held") onChanged(); return; }
    setK((x) => x + 1);
    const w = d.reason;
    if (w === "no_arrival_evidence") setErr(o ? t(r, "The ride is not at the destination yet.", "El viaje aún no llega al destino.") : t(r, "Your phone could not confirm you are at the destination. Use Complete ride below and say why.", "Su teléfono no pudo confirmar que llegó al destino. Use Terminar viaje abajo y diga por qué."));
    else if (w === "stale_destination") { setErr(t(r, "The destination changed. Try again.", "El destino cambió. Intente de nuevo.")); refresh(); }
    else if (w === "reason_required") setErr(t(r, "Say why in a few words.", "Diga por qué en pocas palabras."));
    else if (w === "held") { refresh(); onChanged(); }
    else { refresh(); onChanged(); }
  }
  const row = (lab, done, hook) => a.jsxs("div", { "data-ow": hook, "data-done": done ? "1" : "0", className: "flex min-w-0 items-center justify-between gap-3 py-1.5", children: [
    a.jsx("span", { className: "min-w-0 break-words text-[13px] font-semibold", children: lab }),
    a.jsx("span", { className: "shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold " + (done ? "bg-teal/15 text-teal-deep dark:text-teal" : "bg-black/5 opacity-70 dark:bg-white/10"), children: done ? t(r, "Marked complete", "Marcó terminado") : t(r, "Not yet", "Aún no") }),
  ] });
  let head, sub = null;
  if (g.held) head = null;
  else if (mine && !theirs) { head = t(r, "You marked the ride complete.", "Usted marcó el viaje como terminado."); sub = t(r, "The ride closes when {0} marks it too.", "El viaje se cierra cuando {0} también lo marque.").replace("{0}", who); }
  else if (!mine && theirs) { head = t(r, "{0} marked the ride complete.", "{0} marcó el viaje como terminado.").replace("{0}", who); sub = canSlide ? t(r, "Slide below to complete it.", "Deslice abajo para terminarlo.") : t(r, "Slide to complete appears when your phone confirms you are at the destination.", "Deslice para terminar aparece cuando su teléfono confirme que llegó al destino."); }
  else if (here) { head = t(r, "You are at the destination.", "Llegaron al destino."); sub = t(r, "Both of you slide to complete the ride.", "Ambas personas deslizan para terminar el viaje."); }
  else { head = null; sub = t(r, "At the destination, both of you get Slide to complete.", "Al llegar al destino, ambas personas verán Deslice para terminar."); }
  const weak = !o && !mine && !here && (loc === "off" || loc === "weak");
  return a.jsxs(a.Fragment, { children: [a.jsxs("div", { "data-ow": "arr-ack", "data-state": g.held ? "held" : mine ? "mine" : theirs ? "theirs" : here ? "here" : "going", className: "min-w-0 rounded-2xl border border-black/10 p-3 dark:border-white/10", children: [
    head && a.jsx("p", { className: "break-words text-[14px] font-bold", "aria-live": "polite", children: head }),
    sub && a.jsx("p", { className: "mt-0.5 break-words text-[12.5px] leading-snug opacity-65", children: sub }),
    a.jsxs("div", { className: "mt-2 divide-y divide-black/5 dark:divide-white/10", children: [
      row(t(r, "You", "Usted"), mine, "arr-ack-me"),
      row(who, theirs, "arr-ack-other"),
    ] }),
    weak && a.jsx("p", { "data-ow": "arr-ack-gps", className: "mt-2 break-words text-[12.5px] leading-snug opacity-70", children: loc === "off" ? t(r, "Location is off on this phone, so it cannot confirm the arrival.", "La ubicación está apagada en este teléfono y no puede confirmar la llegada.") : t(r, "The GPS signal is weak right now.", "La señal de GPS está débil ahora.") }),
    err && a.jsx("p", { role: "alert", className: "mt-2 break-words text-[13px] font-bold text-rose-600 dark:text-rose-300", children: err }),
    !o && !mine && !g.held && !canSlide && open !== "manual" && a.jsx("button", { type: "button", "data-ow": "arr-ack-manual", disabled: busy || stale, onClick: () => { setErr(null); setOpen("manual"); }, className: "ow-tap mt-2 min-h-[44px] w-full rounded-xl border border-black/15 text-[14px] font-bold dark:border-white/20 disabled:opacity-50", children: t(r, "Complete ride", "Terminar viaje") }),
    o && !mine && theirs && !g.held && open !== "issue" && a.jsx("button", { type: "button", "data-ow": "arr-ack-issue", disabled: busy || stale, onClick: () => { setErr(null); setOpen("issue"); }, className: "ow-tap mt-2 min-h-[44px] w-full rounded-xl border border-rose-500/50 text-[14px] font-bold text-rose-600 dark:text-rose-300 disabled:opacity-50", children: t(r, "Not completed", "No terminado") }),
    open && !mine && !g.held && a.jsxs("div", { "data-ow": "arr-ack-why", className: "mt-2 space-y-2", children: [
      a.jsx("p", { className: "break-words text-[13px] font-bold", children: open === "manual" ? t(r, "Why are you completing without the slide?", "¿Por qué termina sin deslizar?") : t(r, "What went wrong?", "¿Qué salió mal?") }),
      open === "manual" && a.jsx("div", { className: "flex flex-wrap gap-2", children: WHY.map((w, ix) => { const lab = t(r, w[0], w[1]); return a.jsx("button", { type: "button", "aria-pressed": why === lab, onClick: () => setWhy(lab), className: "ow-tap min-h-[40px] max-w-full break-words rounded-full border px-3 text-left text-[13px] font-semibold " + (why === lab ? "border-teal bg-teal/15" : "border-black/15 dark:border-white/20"), children: lab }, ix); }) }),
      a.jsx("input", { type: "text", value: why, maxLength: 200, onChange: (ev) => setWhy(ev.target.value), "aria-label": t(r, "Reason", "Motivo"), placeholder: t(r, "Reason", "Motivo"), className: "ow-field min-h-[44px] w-full min-w-0 rounded-xl border border-black/15 bg-transparent px-3 text-[14px] dark:border-white/20" }),
      a.jsxs("div", { className: "flex gap-2", children: [
        a.jsx("button", { type: "button", "data-ow": "arr-ack-why-back", disabled: busy, onClick: () => { setOpen(null); setErr(null); }, className: "ow-tap min-h-[44px] flex-1 rounded-xl border border-black/15 text-[14px] font-bold dark:border-white/20", children: t(r, "Back", "Volver") }),
        a.jsx("button", { type: "button", "data-ow": "arr-ack-why-send", disabled: busy || stale || why.trim().length < 3, onClick: () => void ack(open === "manual" ? "manual" : "issue", why.trim()), className: (open === "manual" ? "btn-primary" : "rounded-xl bg-rose-600 text-white") + " ow-tap min-h-[44px] flex-1 text-[14px] font-bold disabled:opacity-50", children: open === "manual" ? t(r, "Complete ride", "Terminar viaje") : t(r, "Send", "Enviar") }),
      ] }),
    ] }),
  ] }),
    canSlide && !open && a.jsx(Bar, { children: a.jsx(Slide, { label: t(r, "Slide to complete", "Deslice para terminar"), busyLabel: t(r, "Completing…", "Terminando…"), busy, ds: stale, sk: e.id + "|ack|" + (o ? "r" : "d") + "|" + k, onDone: () => void ack("verified", null), lang: r }) }),
  ] });
}
