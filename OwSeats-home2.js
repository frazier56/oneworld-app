/*OWSEATS1 driver-confirmed passenger seats (driver NOT counted). Safe when the server pieces are missing: renders nothing. */
import { a as R, j as t, W as tr, s as sb } from "./index-DpAwH6VP.js";

const sx = { display: "flex", alignItems: "center", justifyContent: "center", gap: 14 };
const noWrapScroll = { overflowX: "auto", whiteSpace: "nowrap", minWidth: 0 };

export function OwSeatsBox({ lang, k, mode, onState, save, over }) {
  // mode "prompt" (driver home): only while unconfirmed. mode "always" (car page): always.
  const [st, setSt] = R.useState({ s: "load" });
  const [n, setN] = R.useState(null);
  const [busy, setBusy] = R.useState(!1);
  const [err, setErr] = R.useState(null);
  const [done, setDone] = R.useState(!1);
  R.useEffect(() => {
    let live = !0;
    setSt({ s: "load" });
    setDone(!1);
    Promise.resolve(sb.rpc("ride_my_vehicle_seats")).then(
      (r) => {
        if (!live) return;
        const d = r && r.data;
        if (!r || r.error || !d || typeof d !== "object" || !d.max_seats) return setSt({ s: "none" });
        /* drv2: over = a draft waiting for approval; its own number, never the live one */
        const have = over && over.have !== void 0 ? over.have : d.confirmed_at && d.passenger_seats ? Number(d.passenger_seats) : null;
        if (over && over.max) d.max_seats = over.max;
        setN(have || Number(d.default_seats) || 4);
        setSt({ s: "ok", d, have });
      },
      () => live && setSt({ s: "none" }),
    );
    return () => {
      live = !1;
    };
  }, [k]);
  const told = st.s === "load" ? "load" : st.s === "none" ? "none" : st.have == null ? "todo" : "done";
  R.useEffect(() => {
    onState && onState(told);
  }, [told]);
  if (st.s !== "ok") return null;
  const { d, have } = st;
  const max = Number(d.max_seats) || 8;
  const dirty = have == null || have !== n;
  if (mode === "prompt" && have != null && !done) return null;
  async function confirm() {
    if (busy) return;
    setBusy(!0);
    setErr(null);
    try {
      const r = save ? await save(n) : await sb.rpc("ride_vehicle_seats_confirm", { p_seats: n });
      if (r && r.error) setErr(/locked_for_review|use_draft/.test(String(r.error.message || "")) ? tr(lang, "Your profile is locked while we review it. Request an edit first.", "Su perfil está bloqueado mientras lo revisamos. Pida un cambio primero.") : tr(lang, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo."));
      else {
        setSt({ s: "ok", d: { ...d, passenger_seats: n, confirmed_at: new Date().toISOString() }, have: n });
        setDone(!0);
      }
    } catch {
      setErr(tr(lang, "Could not save. Try again.", "No se pudo guardar. Intente de nuevo."));
    }
    setBusy(!1);
  }
  const step = (dlt) => {
    setErr(null);
    setDone(!1);
    setN((v) => Math.max(1, Math.min(max, (v || 1) + dlt)));
  };
  const btn = { width: 48, height: 48, minWidth: 48, borderRadius: 14, fontSize: 24, fontWeight: 800, lineHeight: 1, border: 0, background: "rgba(20,184,166,.2)", color: "inherit", display: "flex", alignItems: "center", justifyContent: "center" };
  return t.jsxs("div", { "data-ow": "ride-seats-box", "data-state": have != null && !dirty ? "confirmed" : "todo", style: { marginTop: 12, borderRadius: 16, border: 0, background: "rgba(20,184,166,.10)", padding: "12px" }, children: [
    t.jsx("div", { style: { ...noWrapScroll, fontSize: 15, fontWeight: 800 }, children: have == null ? tr(lang, "Confirm your passenger seats", "Confirme los puestos") : tr(lang, "Passenger seats", "Puestos para pasajeros") }),
    t.jsx("p", { style: { fontSize: 12.5, opacity: 0.7, marginTop: 4, lineHeight: 1.35 }, children: tr(lang, "Count only the seats passengers can use. Do not count yourself. Passengers see this number.", "Cuente solo los puestos que pueden usar los pasajeros. No se cuente a usted. Los pasajeros ven este número.") }),
    t.jsxs("div", { style: { ...sx, marginTop: 10 }, children: [
      t.jsx("button", { type: "button", "data-ow": "ride-seats-minus", "aria-label": tr(lang, "Fewer seats", "Menos puestos"), disabled: n <= 1, onClick: () => step(-1), style: { ...btn, opacity: n <= 1 ? 0.4 : 1 }, children: "\u2212" }),
      t.jsxs("div", { "data-ow": "ride-seats-n", role: "status", "aria-live": "polite", style: { minWidth: 56, textAlign: "center", fontSize: 28, fontWeight: 800 }, children: [n, t.jsx("span", { className: "sr-only", children: " " + (n === 1 ? tr(lang, "passenger seat", "puesto de pasajero") : tr(lang, "passenger seats", "puestos de pasajeros")) })] }),
      t.jsx("button", { type: "button", "data-ow": "ride-seats-plus", "aria-label": tr(lang, "More seats", "Más puestos"), disabled: n >= max, onClick: () => step(1), style: { ...btn, opacity: n >= max ? 0.4 : 1 }, children: "+" }),
    ] }),
    t.jsx("button", { type: "button", "data-ow": "ride-seats-confirm", className: "btn-primary", disabled: busy || !dirty, onClick: confirm, style: { width: "100%", minHeight: 48, marginTop: 12, opacity: !dirty ? 0.7 : 1 }, children: busy ? tr(lang, "Saving…", "Guardando…") : !dirty ? tr(lang, "Confirmed", "Confirmado") + " \u2713" : tr(lang, "Confirm seats", "Confirmar puestos") }),
    err && t.jsx("p", { role: "alert", "data-ow": "ride-seats-err", style: { marginTop: 8, fontSize: 13, fontWeight: 700, color: "#dc2626" }, children: err }),
  ] });
}
export default OwSeatsBox;
