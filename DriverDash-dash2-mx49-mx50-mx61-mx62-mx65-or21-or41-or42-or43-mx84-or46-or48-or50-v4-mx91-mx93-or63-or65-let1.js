/* go1 (Lee, 24 Dec 2026): the approved driver's dashboard. Map on top, one sheet over it: Online, Requests and Bookings, notices, four boxes. */
import { a as R, j as t, W as tr, s as SB, L as Link, y as path, X as useNav } from "./index-DpAwH6VP.js";
import { SideSwitch } from "./RideGlass-mx84-or46-or50.js";
import { RideMap, Sheet, Pop, LocHelp, useMyPos, useRoute, useTripPts, km, fmtKm, fmtMin, fmtAt } from "./RideMap-fix1-mx49-mx61-mx62-or46-or50-mx91-or65.js";
import { u as useMoney } from "./RideMoney-BpICNL92-mx49.js";
import { owMM as MM, I as histLoad } from "./data-i6rylKAl.js";
import { NavPrefCard } from "./NavPref-fix1.js";
import { OwPaxFor } from "./Pax-pax2.js";
import { OwDriverMoney } from "./DriverMoney-or42-or48-or50-mx93-or63-let1.js";
import { OwDriverReady } from "./DriverReady-v4.js";
import { OwDriverSign } from "./DriverSign-v4.js";
import { OwMissedFor } from "./Alert3Kit-alert3.js";
const NOW = 45 * 6e4;
const isNow = (r) => r.status === "in_progress" || !!r.driver_on_way_at || new Date(r.pickup_at).getTime() - Date.now() < NOW;
const short = (p) => { const x = String((p && p.label) || "").split(",").map((v) => v.trim()).filter(Boolean); return !x.length ? "" : /\d/.test(x[0]) && x[1] && !/\d/.test(x[1]) ? x[0] + ", " + x[1] : x[0]; };
const ICON = { hist: "M12 7.500V12l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0", ok: "M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6zM9 12l2.200 2.200L15.500 10", car: "M7.6 7.5h8.2c.5 0 .9.2 1.2.6l2.3 3 2.3.5c.8.2 1.4.9 1.4 1.7V16M12.4 16h4.4M21.2 16h.8M8 16.2a2.2 2.2 0 0 0 4.4 0M16.8 16.2a2.2 2.2 0 0 0 4.4 0M1 9.5h3.4M1.8 12h2.6M2.6 14.5h1.8", pay: "M3 9.500L12 4l9 5.500M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18", set: "M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h9M17 17h3M15 15v4" };
const Ic = ({ d, s = 25 }) => t.jsx("svg", { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d }) });
const CARD = "ow-dash-card", CSS = `
.ow-dash-card{background:#fff;border-radius:24px;box-shadow:0 10px 24px -14px rgba(42,36,32,.3)}
.dark .ow-dash-card{background:#1E2026;box-shadow:none}
[data-ow=dash-pop-set] [data-ow=driver-ride-alerts]{border-top:0!important;margin-top:0!important;padding-top:6px!important}[data-ow=ow-sheet]{--ow-red:#E11D48}.dark [data-ow=ow-sheet]{--ow-red:#FB7185}
.ow-dash-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:22px;background:rgba(23,19,15,.07)}
.dark .ow-dash-tabs{background:rgba(255,255,255,.08)}
.ow-dash-tabs button{min-height:50px;border:0;border-radius:18px;background:none;color:inherit;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:9px}
.ow-dash-tabs button[aria-selected=true]{background:#2A2420;color:#fff}.dark .ow-dash-tabs button[aria-selected=true]{background:#F4F4F2;color:#17130F}
.ow-dash-n{min-width:24px;height:24px;padding:0 7px;border-radius:99px;font-size:14px;font-weight:800;display:grid;place-items:center;background:rgba(128,128,128,.28)}
.ow-dash-n[data-hot="1"]{background:#15C2B2;color:#06201D}
[data-ow=ow-sheet][data-snap=low] [data-hide-low]{display:none!important}`;
export function DriverDash({ lang: l, uid, L, on, wait, sw, alerts, more, where, cal, car, look, notices, ok, okNode, onCar, rst }) {
  const T = (a, b) => tr(l, a, b), [snap, setSnap] = R.useState(() => { try { return sessionStorage.getItem("ow-dash-snap") === "up" ? "up" : "mid"; } catch (x) { return "mid"; } }), nav = useNav(), [hOpen, setHOpen] = R.useState(!1), [hist, setHist] = R.useState(void 0), hEl = R.useRef(null), [tab, setTab] = R.useState(null), [sel, setSel] = R.useState(null), [pop, setPop] = R.useState(null), [h, setH] = R.useState(400), [nOpen, setNOpen] = R.useState(!1), [names, setNames] = R.useState({}), [offer, setOffer] = R.useState({}), [bank, setBank] = R.useState(void 0), money = useMoney(), geo = useMyPos(on && !wait), me = geo.p, [, tick] = R.useState(0);
  /* dash2 (Lee, 24 Dec 13:06): coming back from another screen lands on the dashboard exactly as it was left */
  R.useEffect(() => { try { sessionStorage.setItem("ow-dash-snap", snap); } catch (x) {} }, [snap]);
  const loadHist = () => { setHist(void 0); Promise.resolve(histLoad(uid)).then((x) => setHist([...((x && x.drove) || [])].sort((p, q) => new Date(q.pickup_at) - new Date(p.pickup_at))), () => setHist(null)); };
  R.useEffect(() => { if (!hOpen) return; hist === void 0 && loadHist(); const z = setTimeout(() => { try { hEl.current && hEl.current.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (x) {} }, 120); return () => clearTimeout(z); }, [hOpen, hist]);
  /* new requests come in by themselves while the page is open */
  R.useEffect(() => { const f = () => document.visibilityState === "visible" && (L.again(), tick((x) => x + 1)), iv = setInterval(f, 8e3); window.addEventListener("focus", f); return () => { clearInterval(iv); window.removeEventListener("focus", f); }; }, [uid]);
  R.useEffect(() => { let live = !0; Promise.resolve(SB.rpc("my_local_payout")).then((r) => { const d = r && r.data, x = Array.isArray(d) ? d[0] : d; live && r && !r.error && setBank(x && (x.last4 || x.bank_name || x.kind) ? x : null); }, () => {}); return () => { live = !1; }; }, [pop]);
  const ids = [...new Set([...L.req, ...L.drv].map((r) => r.rider_id))].filter((x) => x && !(x in names)).join(",");
  R.useEffect(() => { if (!ids) return; let live = !0; Promise.resolve(SB.from("profiles").select("id, full_name").in("id", ids.split(","))).then((r) => { if (!live || !r || r.error) return; const o = {}; (r.data || []).forEach((p) => { const w = String(p.full_name || "").trim().split(/\s+/); o[p.id] = w[0] || ""; /* or43: first name only */ }); setNames((x) => ({ ...x, ...o })); }, () => {}); return () => { live = !1; }; }, [ids]);
  /* what the driver receives for an open request: the server works it out per request */
  const oids = L.req.map((r) => r.id).filter((x) => !(x in offer)).join(",");
  const far = (r) => { const a = r.pickup, p = a && (a.ll || a); return me && p && p.lat != null ? km(me, { lat: +p.lat, lng: +p.lng }) : 999; }, at = (r) => new Date(r.pickup_at).getTime(),
    req = [...L.req].sort((a, b) => (isNow(a) ? 0 : 1) - (isNow(b) ? 0 : 1) || (isNow(a) && isNow(b) && Math.abs(far(a) - far(b)) > 0.3 ? far(a) - far(b) : at(a) - at(b))),
    drv = [...L.drv].sort((a, b) => (a.status === "in_progress" ? -1 : b.status === "in_progress" ? 1 : at(a) - at(b))),
    going = drv.find((r) => r.status === "in_progress" || r.driver_on_way_at);
  const cur = tab || (going || (!req.length && drv.length) ? "book" : "req"), rows = cur === "req" ? req : drv, S = rows.find((r) => r.id === sel) || rows[0] || null;
  /* a request nobody has seen yet opens on the map right away */
  const seen = R.useRef(null), rk = req.map((r) => r.id).join();
  R.useEffect(() => { if (L.s === "load") return; const b = seen.current, nw = b && req.find((r) => !b.has(r.id)); seen.current = new Set([...(b || []), ...req.map((r) => r.id)]); if (nw && !going) { setTab("req"); setSel(nw.id); snap === "up" || setSnap("mid"); } }, [rk, L.s]);
  const pts = useTripPts(S), trip = useRoute(pts), wantPick = !!(S && me && pts && (cur === "book" || isNow(S)) && S.status !== "in_progress"),
    from = R.useRef(null);
  if (wantPick && (!from.current || from.current.id !== S.id || km(from.current.p, me) > 0.15)) from.current = { id: S.id, p: { lat: me.lat, lng: me.lng } };
  const pick = useRoute(wantPick ? [from.current.p, pts[0]] : null), tM = trip.r && fmtMin(trip.r.min, l) + " · " + fmtKm(trip.r.km, l), pM = pick.r && fmtMin(pick.r.min, l) + " · " + fmtKm(pick.r.km, l);
  const when = (r) => { if (r.status === "in_progress") return T("In progress", "En curso"); if (r.driver_on_way_at) return r.driver_arrived_at ? T("You have arrived", "Usted llegó") : T("On the way", "En camino"); const d = new Date(r.pickup_at), n = new Date(), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((day(d) - day(n)) / 864e5), c = fmtAt(d, l); return d - n < 15 * 6e4 ? T("Now", "Ahora") : k <= 0 ? T("Today, ", "Hoy, ") + c : k === 1 ? T("Tomorrow, ", "Mañana, ") + c : d.toLocaleDateString(l === "en" ? "en-US" : l === "co" ? "es-CO" : l, { weekday: "short", day: "numeric", month: "short" }) + ", " + c; };
  const Row = (r, i) => {
    const on1 = S && r.id === S.id, m = MM(r), amt = m.unavailable && m.needsMoney ? null : r.driver_amount ?? offer[r.id] ?? (r.status === "open" ? null : r.agreed_amount), a = names[r.rider_id];
    const act = cur === "req" ? T("Answer", "Responder") : r.status === "in_progress" || r.driver_on_way_at ? T("Continue", "Continuar") : at(r) - Date.now() < 3 * 36e5 ? T("Start", "Empezar") : T("Details", "Detalles");
    return t.jsxs("div", { "data-ow": "dash-ride", "data-on": on1 ? "1" : "0", ...(on1 ? {} : { "data-hide-low": "" }), className: CARD, style: { padding: "15px 16px", boxShadow: on1 ? "inset 0 0 0 2px #14B8A6, 0 10px 24px -14px rgba(42,36,32,.3)" : void 0 }, children: [
      t.jsxs("button", { type: "button", "aria-pressed": on1, onClick: () => { setSel(r.id); snap === "up" && setSnap("mid"); }, style: { display: "block", width: "100%", textAlign: "left", background: "none", border: 0, color: "inherit" }, children: [
        t.jsx("span", { "data-ow": "dash-when", className: "text-teal-deep dark:text-teal", style: { display: "block", fontSize: 14, fontWeight: 700, lineHeight: 1.3 }, children: when(r) }), amt != null ? ((mm) => t.jsxs("span", { "data-ow": "dash-amt", style: { display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 7, marginTop: 3, minWidth: 0 }, children: [t.jsx("span", { style: { fontSize: 20, fontWeight: 800, letterSpacing: "-.02em", whiteSpace: "nowrap" }, children: mm[0] }), mm[1] ? t.jsx("span", { style: { fontSize: 14, fontWeight: 700, opacity: 0.72, whiteSpace: "nowrap" }, children: mm[1] }) : null] }))(String(money(amt, r.currency)).split(/\s+(?=\(?≈)/)) : null,
        t.jsx("span", { style: { display: "block", marginTop: 5, fontSize: 16.5, fontWeight: 700, lineHeight: 1.28 }, children: short(r.pickup) + T(" to ", " a ") + short(r.dropoff) }),
        a || on1 ? t.jsx("span", { style: { display: "block", marginTop: 4, fontSize: 14, opacity: 0.72 }, children: [a, on1 && tM ? T("trip ", "viaje ") + tM : ""].filter(Boolean).join(" · ") }) : null,
        on1 && wantPick ? t.jsxs("span", { "data-ow": "dash-pick", style: { display: "flex", alignItems: "center", gap: 8, marginTop: 7, fontSize: 14.5, fontWeight: 700, color: "var(--ow-red)" }, children: [t.jsx("span", { "aria-hidden": !0, style: { width: 24, borderTop: "4px dotted currentColor", flex: "none" } }), pM ? T("Pickup: ", "Recogida: ") + pM : pick.bad ? T("Pickup time not available", "Tiempo de recogida no disponible") : T("Finding the way…", "Buscando el camino…")] }) : null,
      ] }),
      t.jsx(OwPaxFor, { id: r.id, status: r.status, lang: l, block: !0 }), r.status === "open" ? t.jsx(OwMissedFor, { id: r.id, lang: l, block: !0 }) : null,
      on1 ? t.jsx(Link, { to: path("oneride", "/r/" + r.id), "data-ow": "dash-ride-go", className: "btn-primary", style: { marginTop: 12, minHeight: 50, display: "flex", alignItems: "center", justifyContent: "center", width: "100%", fontSize: 16 }, children: act }) : null,
    ] }, r.id);
  };
  const Tab = (k, x, n) => t.jsxs("button", { type: "button", role: "tab", "data-ow": "dash-tab-" + k, "aria-selected": cur === k, onClick: () => { setTab(k); setSel(null); snap === "low" && setSnap("mid"); }, children: [x, t.jsx("span", { className: "ow-dash-n", "data-hot": n && k === "req" ? "1" : "0", children: n })] });
  const [owNR, owSetNR] = R.useState(!1), [owSG, owSetSG] = R.useState(!1), [owSK, owSetSK] = R.useState(0); const NT = [...(bank === null && !owNR ? [{ k: "pay", t: T("Add bank info to get paid", "Agregue su cuenta para cobrar"), go: () => nav(path("oneride", "/payout")) }] : []), ...notices.map((n) => ({ ...n, go: n.go || (() => setPop("ok")) }))], n0 = NT[0];
  const box = (k, nm, sub, d) => t.jsxs("button", { type: "button", "data-ow": "dash-box-" + k, onClick: () => (k === "car" && onCar ? onCar() : k === "pay" ? nav(path("oneride", "/payout")) : setPop(k)), className: CARD + " ow-tap", style: { display: "flex", alignItems: "center", gap: 12, minHeight: 84, padding: "0 12px 0 14px", border: 0, textAlign: "left", color: "inherit", minWidth: 0 }, children: [t.jsx(Ic, { d }), t.jsxs("span", { style: { minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: "clamp(13.5px,4.2vw,16px)", fontWeight: 700 }, children: nm }), t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, lineHeight: 1.25, opacity: 0.72 }, children: sub })] })] });
  const foot = 86, top = 92;
  return t.jsxs("div", { "data-ow": "driver-dash", children: [
    t.jsx("style", { children: CSS }),
    t.jsx(RideMap, { lang: l, pts, trip: trip.r, pick: wantPick ? pick.r : null, car: me, look: car ? look : null, pad: { top, bottom: h }, tagTrip: tM, tagPick: wantPick ? pM : null }),
    t.jsx(SideSwitch, { lang: l, side: "driver", uid }),
    t.jsxs(Sheet, { lang: l, snap, setSnap, top, nav: foot, onH: setH, label: T("Your rides", "Sus viajes"), peek: t.jsxs("div", { children: [
      t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 50, padding: "0 2px" }, children: [t.jsx("h1", { "data-ow": "presence-state", style: { fontSize: 27, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-.02em" }, children: wait ? T("Checking…", "Revisando…") : on ? T("Online", "En línea") : T("Offline", "Desconectado") }), sw] }),
      alerts,
      t.jsxs("div", { role: "tablist", "data-hide-low": "", className: "ow-dash-tabs", style: { marginTop: 8 }, children: [Tab("req", T("Requests", "Solicitudes"), req.length), Tab("book", T("Bookings", "Reservas"), drv.length)] }),
      S ? t.jsx("div", { style: { marginTop: 10 }, children: Row(S) }) : null,
    ] }), children: [
      t.jsx(LocHelp, { lang: l, geo }),
      rst,
      S ? null : L.s === "load" ? t.jsx("div", { className: CARD + " ow-shimmer", style: { height: 96, marginTop: 10 } }) : L.s === "err" ? t.jsxs("div", { role: "alert", className: CARD, style: { marginTop: 10, padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [t.jsx("p", { style: { fontSize: 15, fontWeight: 700 }, children: T("Your rides didn't load.", "Sus viajes no cargaron.") }), t.jsx("button", { type: "button", onClick: L.again, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[14px] font-bold", children: T("Try again", "Intentar de nuevo") })] }) : t.jsxs("div", { "data-ow": "dash-empty", className: CARD, style: { marginTop: 10, padding: "20px 18px", textAlign: "center" }, children: [t.jsx("p", { style: { fontSize: 17, fontWeight: 800 }, children: cur === "req" ? T("No requests right now", "Sin solicitudes por ahora") : T("No bookings yet", "Aún no hay reservas") }), t.jsx("p", { style: { marginTop: 4, fontSize: 14.5, opacity: 0.72 }, children: cur !== "req" ? T("Rides you accept show here.", "Los viajes que acepte aparecen aquí.") : on ? T("New ones open here by themselves.", "Las nuevas se abren aquí solas.") : T("Go online to receive them.", "Conéctese para recibirlas.") })] }),
      t.jsx("div", { style: { display: "grid", gap: 10, marginTop: 10 }, children: rows.filter((r) => !S || r.id !== S.id).map(Row) }),
      n0 ? t.jsxs("div", { "data-ow": "dash-notices", style: { marginTop: 12, borderRadius: 22, background: "#FBE7C0", color: "#4E2F00", overflow: "hidden" }, children: [
        t.jsxs("button", { type: "button", "aria-expanded": NT.length > 1 ? nOpen : void 0, onClick: () => (NT.length > 1 ? setNOpen(!nOpen) : n0.go()), style: { width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "6px 16px", background: "none", border: 0, color: "inherit", textAlign: "left" }, children: [t.jsx("span", { style: { width: 28, height: 28, borderRadius: "50%", background: "#8A5200", color: "#fff", fontSize: 15, fontWeight: 800, display: "grid", placeItems: "center", flex: "none" }, children: NT.length }), t.jsx("span", { style: { flex: 1, fontSize: 15.5, fontWeight: 700 }, children: NT.length > 1 ? T("Notices", "Avisos") : n0.t }), t.jsx("span", { "aria-hidden": !0, style: { display: "grid", transition: "transform .18s", transform: NT.length > 1 ? "rotate(" + (nOpen ? -90 : 90) + "deg)" : "none" }, children: t.jsx(Ic, { d: "M9 6l6 6-6 6", s: 20 }) })] }),
        NT.length > 1 && nOpen ? NT.map((n) => t.jsxs("button", { type: "button", onClick: n.go, style: { width: "100%", minHeight: 50, padding: "4px 16px 4px 56px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "none", border: 0, borderTop: "1px solid rgba(138,82,0,.22)", color: "inherit", textAlign: "left", fontSize: 15, fontWeight: 600 }, children: [n.t, t.jsx(Ic, { d: "M9 6l6 6-6 6", s: 18 })] }, n.k)) : null,
      ] }) : null,
      t.jsx(OwDriverReady, { lang: l, uid, bank, onPay: owSetNR, sign: owSG, tick: owSK }),
      t.jsx(OwDriverSign, { lang: l, uid, onOpen: owSetSG, onDone: () => owSetSK((n) => n + 1) }),
      t.jsxs("div", { style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 12 }, children: [
        box("ok", T("Approval", "Aprobación"), ok ? T("All checks done", "Todo aprobado") : T("Check it now", "Revíselo ahora"), ICON.ok), box("car", T("My car", "Mi carro"), car, ICON.car),
        box("pay", T("Payout", "Cobro"), bank ? (bank.kind === "nequi" ? "Nequi" : bank.bank_name || T("Bank account", "Cuenta bancaria")) : bank === null ? T("Not set", "Sin configurar") : "\u00a0", ICON.pay), box("set", T("Settings", "Ajustes"), T("City and alerts", "Ciudad y avisos"), ICON.set),
      ] }),
      t.jsx(OwDriverMoney, { lang: l, uid }),
      /* dash2 (Lee): Ride history is a row you can tap; the rides open right below it */
      t.jsxs("div", { ref: hEl, "data-ow": "dash-history", className: CARD, style: { marginTop: 10, overflow: "hidden" }, children: [
        t.jsxs("button", { type: "button", "data-ow": "rides-see-history", "aria-expanded": hOpen, onClick: () => { hOpen || setSnap("up"); setHOpen(!hOpen); }, className: "ow-tap", style: { width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 64, padding: "0 14px", background: "none", border: 0, color: "inherit", textAlign: "left" }, children: [t.jsx(Ic, { d: ICON.hist }), t.jsx("span", { style: { flex: 1, fontSize: 16, fontWeight: 700 }, children: T("Ride history", "Historial de viajes") }), t.jsx("span", { "aria-hidden": !0, style: { display: "grid", transition: "transform .18s", transform: "rotate(" + (hOpen ? -90 : 90) + "deg)", opacity: 0.7 }, children: t.jsx(Ic, { d: "M9 6l6 6-6 6", s: 20 }) })] }),
        !hOpen ? null : hist === void 0 ? t.jsx("div", { style: { padding: "0 14px 14px" }, children: t.jsx("div", { className: "ow-shimmer", style: { height: 58, borderRadius: 14 } }) })
          : hist === null ? t.jsxs("div", { role: "alert", style: { padding: "2px 14px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }, children: [t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700 }, children: T("Your history didn't load.", "Su historial no cargó.") }), t.jsx("button", { type: "button", onClick: loadHist, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[14px] font-bold", children: T("Try again", "Intentar de nuevo") })] })
          : !hist.length ? t.jsx("p", { "data-ow": "dash-hist-empty", style: { padding: "0 16px 18px", fontSize: 14.5, lineHeight: 1.3, opacity: 0.72 }, children: T("No rides yet. Finished rides show here.", "Aún no hay viajes. Los viajes terminados aparecen aquí.") })
          : [...hist.slice(0, 5).map((r) => { const dt = new Date(r.pickup_at), st = r.status === "completed" ? T("Completed", "Terminado") : r.status === "cancelled" ? T("Cancelled", "Cancelado") : null; return t.jsxs(Link, { to: path("oneride", "/r/" + r.id), "data-ow": "dash-hist-row", className: "ow-tap", style: { display: "block", padding: "12px 16px", borderTop: "1px solid rgba(128,128,128,.2)", color: "inherit" }, children: [
              t.jsxs("span", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }, children: [t.jsx("span", { style: { fontSize: 13.5, fontWeight: 700, opacity: 0.72 }, children: [dt.toLocaleDateString(l === "en" ? "en-US" : l === "co" ? "es-CO" : l, { day: "numeric", month: "short" }) + ", " + fmtAt(dt, l), st].filter(Boolean).join(" · ") }), r.driver_amount != null && r.status === "completed" ? t.jsx("span", { style: { fontSize: 15.5, fontWeight: 800, whiteSpace: "nowrap" }, children: money(r.driver_amount, r.currency) }) : null] }),
              t.jsx("span", { style: { display: "block", marginTop: 3, fontSize: 15, fontWeight: 700, lineHeight: 1.28 }, children: short(r.pickup) + T(" to ", " a ") + short(r.dropoff) })] }, r.id); }),
            hist.length ? t.jsx(Link, { to: path("oneride", "/history"), "data-ow": "dash-hist-all", className: "ow-tap", style: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 50, borderTop: "1px solid rgba(128,128,128,.2)", fontSize: 15, fontWeight: 700, color: "inherit" }, children: T("See all and your money", "Ver todo y su dinero") }, "all") : null],
      ] }),
    ] }),
    t.jsx(Pop, { lang: l, ow: "dash-pop-ok", open: pop === "ok", onClose: () => setPop(null), title: T("Approval", "Aprobación"), children: okNode }),
    /* stays alive while closed: the map switch inside keeps the driver's place up to date */
    t.jsxs(Pop, { lang: l, ow: "dash-pop-set", keep: !0, open: pop === "set", onClose: () => setPop(null), title: T("Settings", "Ajustes"), children: [on ? t.jsx("section", { className: "card mt-4 !px-4 !pb-3 !pt-1", children: more }) : null, t.jsx(NavPrefCard, { lang: l, uid: uid }), where, cal] }),
  ] });
}
