/* v4, 28 Dec 2026 (or44): an approved driver signs the current driver terms on his own page.
   It READS the server first (ride_driver_terms_state). While that function does not exist it shows NOTHING, and the same on any error,
   a slow answer (8 s), an odd answer, terms switched off, or already signed. The words of the tick box and the full text are the ones the application
   already uses (same file, same version), so a driver signs exactly what a new driver signs.
   If the server's version is not the text this app carries, nothing can be signed here: one sentence and a Reload button (the newer app carries the text).
   Accept: once. A lost answer is read back from the server before anything is offered again. Nothing is stored on the phone. Screen only. */
import { a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
import { OW_DT_VERSION } from "./OwDriverTerms-v4.js";
import { OWTERMS, owTermsOpen } from "./OwDrvApp-fix1-v4.js";
const wait = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).then((r) => { clearTimeout(z); return r; }, (e) => { clearTimeout(z); throw e; }); };
const uuid = () => { try { return crypto.randomUUID(); } catch { return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (Math.random() * 16) >> (c / 4)).toString(16)); } };
const read = () => wait(SB.rpc("ride_driver_terms_state"), 8e3).then((r) => { const d = r && !r.error ? r.data : null; return d && typeof d === "object" && typeof d.accepted === "boolean" ? d : null; }, () => null);
export function OwDriverSign({ lang: l, uid, onOpen, onDone }) {
  const T = (a, b) => tr(l, a, b), es = T(0, 1) === 1;
  /* m: null nothing | "sign" | "old" (another version than this app's text) | "done" */
  const [m, setM] = R.useState(null), [on, setOn] = R.useState(!1), [busy, setBusy] = R.useState(!1), [err, setErr] = R.useState(!1), [prev, setPrev] = R.useState(!1), seq = R.useRef(0), op = R.useRef(null), lock = R.useRef(!1);
  const place = (d) => !d || d.accepted || !d.current ? null : d.current === OW_DT_VERSION ? "sign" : "old";
  R.useEffect(() => { const q = ++seq.current; setM(null); setOn(!1); setBusy(!1); setErr(!1); op.current = null; lock.current = !1; if (!uid) return;
    read().then((d) => { if (q !== seq.current) return; setPrev(!!(d && d.last)); setM(place(d)); });
    return () => { seq.current++; }; }, [uid]);
  R.useEffect(() => { onOpen && onOpen(m === "sign" || m === "old"); return () => { onOpen && onOpen(!1); }; }, [m]);
  const go = async () => { if (lock.current || !on) return; lock.current = !0; const q = seq.current; setBusy(!0); setErr(!1); op.current = op.current || uuid();
    let d = null, bad = !1;
    try { const r = await wait(SB.rpc("ride_driver_terms_accept", { p_version: OW_DT_VERSION, p_lang: es ? "es" : "en", p_op: op.current }), 2e4); r && !r.error ? d = r.data : bad = !0; } catch { bad = !0; }
    if (q !== seq.current) return;
    if (d && d.ok === !0) { setM("done"); onDone && onDone(); }
    else if (d && d.ok === !1 && d.reason === "version") setM("old");
    else { /* no clear answer: ask the server what it has before offering the button again */
      const s = await read(); if (q !== seq.current) return;
      if (s && s.accepted) { setM("done"); onDone && onDone(); } else { s && place(s) === "old" ? setM("old") : setErr(!0); } }
    setBusy(!1); lock.current = !1; };
  if (!m) return null;
  const card = { marginTop: 12, overflow: "hidden", border: "1.5px solid rgba(138,82,0,.45)" }, b = OWTERMS.box[es ? 1 : 0];
  if (m === "done") return t.jsx("section", { "data-ow": "driver-sign", role: "status", className: "ow-dash-card", style: { ...card, border: "1.5px solid rgba(13,148,136,.55)" }, children:
    t.jsx("p", { "data-ow": "ds-done", style: { padding: "12px 14px", fontSize: 15, fontWeight: 800, lineHeight: 1.3 }, children: T("Driver terms signed.", "Términos para conductores firmados.") }) });
  if (m === "old") return t.jsxs("section", { "data-ow": "driver-sign", role: "status", className: "ow-dash-card", style: card, children: [
    t.jsx("p", { style: { padding: "12px 14px 4px", fontSize: 15.5, fontWeight: 800, lineHeight: 1.3 }, children: T("New driver terms", "Nuevos términos para conductores") }),
    t.jsxs("div", { "data-ow": "ds-old", style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 12px", padding: "6px 14px 12px" }, children: [
      t.jsx("p", { style: { flex: "1 1 9em", minWidth: 0, fontSize: 14.5, lineHeight: 1.35 }, children: T("Reload the app to read and sign them.", "Recargue la app para leerlos y firmarlos.") }),
      t.jsx("button", { type: "button", "data-ow": "ds-reload", onClick: () => location.reload(), className: "ow-tap ow-edge rounded-xl border px-4 text-[14px] font-bold", style: { minHeight: 44, flex: "none" }, children: T("Reload", "Recargar") })] })] });
  return t.jsxs("section", { "data-ow": "driver-sign", className: "ow-dash-card", style: card, "aria-busy": busy, children: [
    t.jsx("p", { style: { padding: "12px 14px 2px", fontSize: 15.5, fontWeight: 800, lineHeight: 1.3 }, children: prev ? T("New driver terms", "Nuevos términos para conductores") : T("Sign the driver terms", "Firme los términos para conductores") }),
    prev ? t.jsx("p", { "data-ow": "ds-new", style: { padding: "2px 14px 2px", fontSize: 14, lineHeight: 1.4 }, children: T("They apply to you from 12 January 2027. Rides in Colombia are paid in the app. Tips are yours. We keep the route of a ride for 30 days.", "Le aplican desde el 12 de enero de 2027. Los viajes en Colombia se pagan en la app. Las propinas son suyas. Guardamos la ruta de un viaje por 30 días.") }) : null,
    t.jsxs("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, padding: "8px 14px 4px", minHeight: 44 }, children: [
      t.jsx("input", { type: "checkbox", id: "ow-ds-box", "data-ow": "ds-box", "aria-label": b.join(""), checked: on, disabled: busy, onChange: (x) => { setOn(x.target.checked); setErr(!1); }, className: "mt-0.5 h-5 w-5 shrink-0 accent-teal" }),
      /* the link is outside every label, so opening the text never ticks the box */
      t.jsxs("p", { style: { minWidth: 0, fontSize: 13.5, fontWeight: 600, lineHeight: 1.4, overflowWrap: "anywhere" }, children: [
        t.jsx("label", { htmlFor: "ow-ds-box", className: "cursor-pointer", children: b[0] }),
        t.jsx("a", { href: "#driver-terms", role: "button", "data-ow": "ds-link", onClick: (x) => { x.preventDefault(); x.stopPropagation(); owTermsOpen(es); }, className: "relative font-bold text-teal-deep underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-3 dark:text-teal", style: { fontWeight: 800 }, children: b[1] }),
        t.jsx("label", { htmlFor: "ow-ds-box", className: "cursor-pointer", children: b[2] })] })] }),
    err ? t.jsx("p", { "data-ow": "ds-err", role: "alert", style: { padding: "4px 14px 0", fontSize: 13.5, fontWeight: 700, lineHeight: 1.35, color: document.documentElement.classList.contains("dark") ? "#FF9B93" : "#B42318" }, children: T("Not saved. Check your connection and try again.", "No se guardó. Revise su conexión e intente de nuevo.") }) : null,
    t.jsx("div", { style: { padding: "10px 14px 14px" }, children:
      t.jsx("button", { type: "button", "data-ow": "ds-go", disabled: !on || busy, onClick: go, className: "ow-tap rounded-xl px-5 text-[15px] font-bold", style: { minHeight: 46, width: "100%", background: !on || busy ? "rgba(128,128,128,.28)" : "#0F766E", color: !on || busy ? "inherit" : "#fff", opacity: !on || busy ? .75 : 1 }, children: busy ? T("Saving…", "Guardando…") : T("Accept", "Aceptar") }) })] });
}
