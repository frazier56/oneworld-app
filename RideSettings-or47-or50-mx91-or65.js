/* or47 (Lee, 27 Dec 2026, 4:03 p.m.): "Ride settings" on the passenger page is a small box with the passenger's OWN ride settings only
   (longest wait for a driver, temperature, conversation), not the long settings page. It reads what is saved (ride_prefs_get), and Save writes
   all three together (ride_prefs_save, set1). They are the same saved values the request and ride screens already use.
   Reload: nothing is kept on the phone; the box shows what the server has. A value changed on another screen since it opened is not overwritten:
   the box takes the newer values and says so. */
import { a as R, j as t, W as tr, s as SB, L as Link, y as path } from "./index-DpAwH6VP.js";
import { Pop } from "./RideMap-fix1-mx49-mx61-mx62-or46-or50-mx91-or65.js";
import { CfSlider, cfLevel } from "./OwComfort-comf1.js";
const wait = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).then((r) => { clearTimeout(z); return r; }, (e) => { clearTimeout(z); throw e; }); };
const ETA = [null, 10, 15, 20, 30, 45, 60];
const norm = (d) => ({ eta: [5, 10, 15, 20, 30, 45, 60].includes(d.max_eta_min) ? d.max_eta_min : null, tp: cfLevel(Number(d.comfort_temp_level)), tk: cfLevel(Number(d.comfort_talk_level)), ver: Number(d.comfort_ver != null ? d.comfort_ver : d.ver) || 0 });
export function OwRideSettings({ lang: l, uid, open, onClose }) {
  const T = (a, b) => tr(l, a, b), dk = typeof document !== "undefined" && document.documentElement.classList.contains("dark"), RED = dk ? "#FF9B93" : "#B42318";
  /* st: "load" | "fail" | "ready" */
  const [st, setSt] = R.useState("load"), [v, setV] = R.useState(null), [busy, setBusy] = R.useState(!1), [msg, setMsg] = R.useState(""), seq = R.useRef(0), lock = R.useRef(!1), base = R.useRef(null);
  const load = () => { const q = ++seq.current; setSt("load"); setMsg(""); setBusy(!1); lock.current = !1;
    wait(SB.rpc("ride_prefs_get"), 8e3).then((r) => { if (q !== seq.current) return; const d = r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) : void 0;
      if (d === void 0 || (d !== null && typeof d !== "object")) return setSt("fail"); const n = norm(d || {}); base.current = n; setV(n); setSt("ready"); }, () => { q === seq.current && setSt("fail"); }); };
  R.useEffect(() => { if (open && uid) load(); return () => { seq.current++; }; }, [open, uid]);
  const dirty = v && base.current && (v.eta !== base.current.eta || v.tp !== base.current.tp || v.tk !== base.current.tk);
  const save = async () => { if (lock.current || !v) return; if (!dirty) return onClose(); lock.current = !0; const q = seq.current; setBusy(!0); setMsg("");
    let d = null; try { const r = await wait(SB.rpc("ride_prefs_save", { p_max_eta_min: v.eta, p_temp_level: v.tp, p_talk_level: v.tk, p_base_ver: v.ver }), 2e4); d = r && !r.error ? r.data : null; } catch {}
    if (q !== seq.current) return;
    if (d && d.ok === !0) { lock.current = !1; setBusy(!1); return onClose(!0); }
    if (d && d.ok === !1 && d.reason === "stale") { const n = norm(d); base.current = n; setV(n); setMsg("stale"); }
    else { /* no clear answer: the server's own values decide before Save is offered again */
      let s = null; try { const r = await wait(SB.rpc("ride_prefs_get"), 8e3); s = r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) : null; } catch {}
      if (q !== seq.current) return; const n = s && typeof s === "object" ? norm(s) : null;
      if (n && n.eta === v.eta && n.tp === v.tp && n.tk === v.tk) { lock.current = !1; setBusy(!1); return onClose(!0); }
      setMsg("net"); }
    setBusy(!1); lock.current = !1; };
  const chip = (x) => { const on = v.eta === x; return t.jsx("button", { type: "button", role: "radio", "aria-checked": on, "data-ow": "rs-eta-" + (x || "any"), disabled: busy, onClick: () => { setV({ ...v, eta: x }); setMsg(""); }, className: "ow-tap", style: { minHeight: 44, padding: "0 13px", borderRadius: 999, fontSize: 14, fontWeight: on ? 800 : 600, whiteSpace: "nowrap",
    border: "1.5px solid " + (on ? "#0F766E" : "rgba(128,128,128,.5)"), background: on ? "#0F766E" : "transparent", color: on ? "#fff" : "inherit" }, children: x ? x + " min" : T("No limit", "Sin límite") }, String(x)); };
  return t.jsx(Pop, { lang: l, open, onClose: () => { busy || onClose(); }, title: T("Ride settings", "Ajustes de viaje"), ow: "ride-settings", children: t.jsxs("div", { "data-ow": "rs-body", "data-st": st, "aria-busy": busy, style: { paddingBottom: 4 }, children: [
    st === "load" ? t.jsx("div", { className: "ow-shimmer", "data-ow": "rs-load", style: { height: 220, borderRadius: 16 } }) : null,
    st === "fail" ? t.jsxs("div", { "data-ow": "rs-fail", children: [t.jsx("p", { role: "alert", style: { fontSize: 15, fontWeight: 700, lineHeight: 1.35 }, children: T("Your settings did not load.", "Sus ajustes no cargaron.") }),
      t.jsx("button", { type: "button", "data-ow": "rs-retry", onClick: load, className: "ow-tap ow-edge rounded-xl border px-4 text-[14.5px] font-bold", style: { minHeight: 46, marginTop: 10 }, children: T("Try again", "Intentar de nuevo") })] }) : null,
    st === "ready" && v ? t.jsxs(t.Fragment, { children: [
      t.jsx("p", { style: { fontSize: 13.5, opacity: 0.78, lineHeight: 1.4 }, children: T("Used for every ride you ask for. You can still change them on a ride.", "Se usan en cada viaje que pida. Puede cambiarlos en cada viaje.") }),
      t.jsx("p", { id: "ow-rs-eta", style: { fontSize: 13.5, fontWeight: 700, marginTop: 14 }, children: T("Longest wait for a driver", "Espera máxima por un conductor") }),
      t.jsx("div", { role: "radiogroup", "aria-labelledby": "ow-rs-eta", "data-ow": "rs-eta", style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }, children: (v.eta === 5 ? [null, 5, ...ETA.slice(1)] : ETA).map(chip) }),
      t.jsx(CfSlider, { kind: "temp", value: v.tp, onChange: (x) => { setV({ ...v, tp: x }); setMsg(""); }, lang: l, disabled: busy }),
      t.jsx(CfSlider, { kind: "talk", value: v.tk, onChange: (x) => { setV({ ...v, tk: x }); setMsg(""); }, lang: l, disabled: busy }),
      msg ? t.jsx("p", { "data-ow": "rs-msg", role: "alert", style: { marginTop: 10, fontSize: 13.5, fontWeight: 700, lineHeight: 1.35, color: RED }, children: msg === "stale" ? T("These were changed on another screen. Check them and save again.", "Se cambiaron en otra pantalla. Revíselos y guarde de nuevo.") : T("Not saved. Check your connection and try again.", "No se guardó. Revise su conexión e intente de nuevo.") }) : null,
      t.jsxs("div", { style: { display: "flex", gap: 10, marginTop: 16 }, children: [
        t.jsx("button", { type: "button", "data-ow": "rs-cancel", disabled: busy, onClick: () => onClose(), className: "ow-tap ow-edge rounded-xl border px-4 text-[15px] font-bold", style: { minHeight: 48, flex: "1 1 0" }, children: T("Cancel", "Cancelar") }),
        t.jsx("button", { type: "button", "data-ow": "rs-save", disabled: busy, onClick: save, className: "ow-tap rounded-xl px-4 text-[15px] font-bold", style: { minHeight: 48, flex: "1 1 0", background: busy ? "rgba(128,128,128,.28)" : "#0F766E", color: busy ? "inherit" : "#fff" }, children: busy ? T("Saving…", "Guardando…") : T("Save", "Guardar") })] }),
      t.jsx("div", { style: { textAlign: "center", marginTop: 6 }, children: t.jsx(Link, { to: path("oneride", "/settings"), "data-ow": "rs-all", className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px", fontSize: 13.5, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 4, color: "inherit", opacity: 0.8 }, children: T("All settings", "Todos los ajustes") }) })] }) : null] }) });
}
