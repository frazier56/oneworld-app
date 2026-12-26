/* or19 (Lee, 26 Dec 2026, 2:11 p.m.): "If you say you want to ride, then it should bring you to the dashboard." The passenger's home: same look and blocks as the driver's.
   One screen, two reads the app already has: ride_active_for_me (the ride that is on now or next) and ride_my_money_page (her own rides; the numbers come from the server, nothing is guessed).
   Every number carries its unit. Pesos and dollars are never added together. A member with no rides sees the button and one line, no empty boxes. */
import { b as useLang, u as useAuth, f as useLoc, ey as useMode, a as R, j as t, eE as SignIn, aM as Back, b7 as Heading, W as tr, L as Link, y as path, s as SB } from "./index-DpAwH6VP.js";
import { f as fmt } from "./RideMoney-BpICNL92-mx49.js";
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const f1 = (v, c) => String(fmt(v, c, c === "USD")).replace(/ /g, "\u00a0");
const sum = (rows, f) => { const m = {}; rows.forEach((r) => { const v = f(r); if (v) m[r.cur || "COP"] = (m[r.cur || "COP"] || 0) + v; }); return m; };
/* a number in a box is never cut and never broken in the middle: it gets smaller when it is long */
/* the box is a size container: the number takes its own size, or less when the box is narrow (0.62 em per character, 32 px of padding) */
const size = (z) => "min(1em, calc((100cqw - 32px) / " + (Math.max(z, 4) * 0.62).toFixed(2) + "))";
const Fit = (a) => { const z = Math.max(...a.map((x) => x.length)); return a.map((x) => t.jsx("span", { style: { display: "block", whiteSpace: "nowrap", fontSize: size(z) }, children: x }, x)); };
const Big = (m) => { const k = Object.keys(m).sort(); return Fit((k.length ? k : ["COP"]).map((c) => f1(m[c] || 0, c))); };
const place = (v) => { const o = [], s = new Set(); for (const x of String(v || "").split(",").map((x) => x.trim()).filter(Boolean)) { const k = x.toLowerCase(); if (!s.has(k) && k !== "colombia") { s.add(k); o.push(x); } } return !o.length ? "" : /\d/.test(o[0]) && o[1] && !/\d/.test(o[1]) ? o[0] + ", " + o[1] : o[0]; };
export const isDone = (r) => r.status === "completed";
/* what the passenger reads about the money of one finished ride */
export const paidWord = (r) => (r.word === "refunded" ? "refunded" : r.word === "app" ? "app" : r.word === "direct" ? "direct" : r.word === "said" ? "said" : "open");
/* the numbers of the home, from her rides. now = the server's clock. Month = the calendar month in Bogota time. */
export function figures(rides, now) {
  const mine = (rides || []).filter((r) => r.me === "rider"), done = mine.filter(isDone), ym = (x) => new Date(new Date(x).getTime() - 5 * 36e5).toISOString().slice(0, 7), cur = ym(now);
  /* or20 (Max, 26 Dec): money counts as spent only when it was really paid (in the app, or the driver confirmed it), in the month it was paid. A tip is her choice until it is charged, so it is shown by itself and never inside Spent. */
  const month = done.filter((r) => ym(r.done || r.at) === cur), pay = done.filter((r) => (r.word === "app" || r.word === "direct") && ym(r.paid_at || r.done || r.at) === cur);
  const by = new Map();
  done.forEach((r) => { if (!r.who) return; const d = by.get(r.who) || { id: r.who, name: r.name || "", photo: r.photo || null, rides: 0, last: 0 }; d.rides++; const a = new Date(r.done || r.at).getTime(); if (a > d.last) { d.last = a; d.name = r.name || d.name; d.photo = r.photo || d.photo; } by.set(r.who, d); });
  return { all: mine.length, done: done.length, monthRides: month.length, spent: sum(pay, (r) => n(r.fare)), paidRides: pay.length, tips: sum(month.filter((r) => r.word !== "refunded"), (r) => n(r.tip)), drivers: [...by.values()].sort((a, b) => b.last - a.last), last: done.slice().sort((a, b) => new Date(b.done || b.at) - new Date(a.done || a.at)).slice(0, 3) };
}
const Chev = () => t.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.55 }, children: t.jsx("path", { d: "M9 6l6 6-6 6" }) });
const Face = ({ src, name, s = 46 }) => { const [bad, setBad] = R.useState(!1); return src && !bad ? t.jsx("img", { src, alt: "", width: s, height: s, onError: () => setBad(!0), style: { width: s, height: s, borderRadius: "50%", objectFit: "cover", flex: "none" } }) : t.jsx("span", { "aria-hidden": !0, style: { width: s, height: s, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", fontWeight: 800, fontSize: s * 0.42, background: "rgba(128,128,128,.22)" }, children: (String(name || "?").trim()[0] || "?").toUpperCase() }); };
const H2 = ({ children }) => t.jsx("h2", { style: { margin: "22px 4px 8px", fontSize: 16, fontWeight: 800, lineHeight: 1.25 }, children });
const withTimeout = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).finally(() => clearTimeout(z)); };
function Page() {
  const { lang: l } = useLang(), { userId: uid, loading } = useAuth(), loc = useLoc(), [, setMode] = useMode(), T = (a, b) => tr(l, a, b);
  const [d, setD] = R.useState(void 0), [now, setNow] = R.useState(void 0), seq = R.useRef(0);
  R.useEffect(() => { setMode("rider"); }, []);
  const load = R.useCallback(() => {
    const q = ++seq.current; setD(void 0);
    /* or20: read every page (500 rides each, 20 pages at most), so the numbers are whole for a heavy rider too */
    (async () => { let all = [], first = null, c = null; for (let k = 0; k < 20; k++) { const r = await withTimeout(SB.rpc("ride_my_money_page", { p_limit: 500, p_at: c ? c.at : null, p_id: c ? c.id : null }), 15e3); if (r.error || !r.data || !Array.isArray(r.data.rides)) throw new Error("read"); first = first || r.data; all = all.concat(r.data.rides); c = r.data.next; if (!c || !c.at || !c.id) break; } return { ...first, rides: all, next: null }; })().then((x) => { q === seq.current && setD(x); }, () => q === seq.current && setD(null));
    withTimeout(SB.rpc("ride_active_for_me"), 12e3).then((r) => { if (q !== seq.current) return; setNow(r && !r.error && r.data && r.data.id ? r.data : null); }, () => q === seq.current && setNow(null));
  }, []);
  R.useEffect(() => { setD(void 0); setNow(void 0); uid && load(); return () => { seq.current++; }; }, [uid]);
  /* coming back to the page, or a ride that just ended, reads again */
  R.useEffect(() => { const f = () => { document.visibilityState === "visible" && uid && d !== void 0 && load(); }; document.addEventListener("visibilitychange", f); window.addEventListener("ow-ride-done", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("ow-ride-done", f); }; }, [uid, d === void 0]);
  if (!loading && !uid) return t.jsx(SignIn, { next: loc.pathname + loc.search });
  const ln = l === "en" ? "en-US" : l === "co" ? "es-CO" : l, nb = (s) => s.replace(/\s/g, "\u00a0");
  const day = (x) => new Date(x).toLocaleDateString(ln, { day: "numeric", month: "short", timeZone: "America/Bogota" }), hour = (x) => nb(new Date(x).toLocaleTimeString(ln, { hour: "numeric", minute: "2-digit" }));
  const F = d ? figures(d.rides, d.now) : null, hist = path("oneride", "/history");
  const count = (k, one, many, uno, muchos) => k + "\u00a0" + (k === 1 ? T(one, uno) : T(many, muchos));
  const PAID = { app: T("Paid in the app", "Pagado en la app"), direct: T("Paid directly", "Pagado directo"), said: T("You said you paid", "Usted dijo que pagó"), open: T("Not marked as paid", "Sin marcar como pagado"), refunded: T("Refunded", "Reembolsado") };
  const PHASE = now ? { look: T("Waiting for a driver to answer", "Esperando la respuesta de un conductor"), offer: T("A driver sent you a price", "Un conductor le envió un precio"), wait: T("Booked", "Reservado"), way: T("Your driver is on the way", "Su conductor va en camino"), here: T("Your driver is here", "Su conductor llegó"), trip: T("You are on the ride", "Usted va en el viaje"), ending: T("The ride is ending", "El viaje está terminando") }[now.phase] : "";
  const Box = (k, a, b, sub) => t.jsxs(Link, { to: hist, "data-ow": "rh-box-" + k, className: "card ow-tap !p-0", style: { minWidth: 0, display: "block", textDecoration: "none", color: "inherit", containerType: "inline-size" }, children: [
    t.jsx("p", { style: { padding: "14px 16px 0", fontSize: 13.5, fontWeight: 600, opacity: 0.75, lineHeight: 1.25 }, children: a }),
    t.jsx("p", { style: { padding: "4px 16px " + (sub ? 0 : 14) + "px", fontSize: 21, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.2 }, children: b }),
    sub ? t.jsx("p", { style: { padding: "3px 16px 14px", fontSize: 12.5, opacity: 0.72, lineHeight: 1.3 }, children: sub }) : null] }, k);
  const Row = (to, ow, kids) => t.jsxs(Link, { to, "data-ow": ow, className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "10px 16px", textDecoration: "none", color: "inherit", minWidth: 0 }, children: [...kids, t.jsx(Chev, {})] });
  const Line = () => t.jsx("div", { "aria-hidden": !0, style: { height: 1, margin: "0 16px", background: "rgba(128,128,128,.22)" } });
  const mine = now && now.role !== "driver" ? now : null;
  return t.jsxs("div", { "data-ow": "rider-home", "data-state": d === void 0 ? "loading" : d === null ? "error" : F.all ? "ready" : "empty", className: "pb-10 lg:mx-auto lg:max-w-[560px]", children: [
    t.jsx(Back, {}), t.jsx(Heading, { children: T("Your rides", "Sus viajes") }),
    mine ? t.jsxs(Link, { to: path("oneride", "/r/" + mine.id), "data-ow": "rh-now", "data-phase": mine.phase, className: "card ow-tap", style: { display: "flex", alignItems: "center", gap: 12, marginTop: 12, textDecoration: "none", color: "inherit", borderColor: "rgba(13,148,136,.55)", borderWidth: 2, minWidth: 0 }, children: [
      t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [
        t.jsx("span", { style: { display: "block", fontSize: 13, fontWeight: 700, opacity: 0.75, lineHeight: 1.25 }, children: mine.phase === "trip" || mine.phase === "ending" ? T("On now", "En curso") : T("Your next ride", "Su próximo viaje") + ", " + day(mine.pickup_at) + ", " + hour(mine.pickup_at) }),
        t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 17, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: PHASE }),
        mine.to ? t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, opacity: 0.8, lineHeight: 1.3, overflowWrap: "anywhere" }, children: T("To ", "Hasta ") + mine.to + (mine.name ? " · " + mine.name : "") }) : null] }),
      t.jsx("span", { className: "btn-primary", style: { flex: "none", minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 16px", fontSize: 14.5, whiteSpace: "nowrap" }, children: T("Open", "Abrir") })] }) : null,
    t.jsxs(Link, { to: path("oneride", "/drivers"), "data-ow": "rh-book", className: "btn-primary ow-tap", style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width: "100%", minHeight: 64, marginTop: 12, fontSize: 18, fontWeight: 800, borderRadius: 22, textDecoration: "none" }, children: [T("Book a ride", "Pedir un viaje")] }),
    d === void 0 ? t.jsx("div", { "data-ow": "rh-loading", className: "card ow-shimmer", style: { marginTop: 12, height: 150 } }) : null,
    d === null ? t.jsxs("div", { role: "alert", "data-ow": "rh-error", className: "card", style: { marginTop: 12 }, children: [
      t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }, children: T("Your rides did not load.", "Sus viajes no cargaron.") }),
      t.jsx("button", { type: "button", "data-ow": "rh-retry", onClick: load, className: "ow-tap ow-edge rounded-2xl border font-bold", style: { marginTop: 10, minHeight: 44, padding: "0 18px", fontSize: 14.5 }, children: T("Try again", "Intentar de nuevo") })] }) : null,
    F && !F.done ? t.jsx("p", { "data-ow": "rh-empty", style: { margin: "16px 6px 0", fontSize: 14.5, lineHeight: 1.45, opacity: 0.8 }, children: F.all ? T("When a ride is finished, what you spent and your drivers show here.", "Cuando termine un viaje, aquí verá lo que gastó y sus conductores.") : T("After your first ride, what you spent and your drivers show here.", "Después de su primer viaje, aquí verá lo que gastó y sus conductores.") }) : null,
    F && F.done ? t.jsxs(R.Fragment, { children: [
      t.jsx("div", { "data-ow": "rh-boxes", style: { display: "grid", fontSize: 16, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,8.4em),1fr))", gap: 10, marginTop: 14 }, children: [
        Box("spent", T("Spent this month", "Gastado este mes"), Big(F.spent), T("rides you paid", "viajes que pagó")),
        Box("rides", T("Rides this month", "Viajes este mes"), Fit([count(F.monthRides, "ride", "rides", "viaje", "viajes")]), count(F.done, "in all", "in all", "en total", "en total")),
        Box("tips", T("Tips you chose", "Propinas que eligió"), Big(F.tips), T("this month", "este mes")),
        Box("drivers", T("Your drivers", "Sus conductores"), Fit([count(F.drivers.length, "driver", "drivers", "conductor", "conductores")]))] }),
      d.next ? t.jsx("p", { "data-ow": "rh-partial", style: { margin: "8px 6px 0", fontSize: 12.5, opacity: 0.72, lineHeight: 1.35 }, children: T("Counted from your 500 most recent rides.", "Contado con sus 500 viajes más recientes.") }) : null,
      t.jsx(H2, { children: T("Last rides", "Últimos viajes") }),
      t.jsxs("section", { "data-ow": "rh-last", className: "card !p-0 overflow-hidden", children: [
        ...F.last.flatMap((r, i) => [i ? t.jsx(Line, {}, "l" + r.id) : null, t.jsx(R.Fragment, { children: Row(path("oneride", "/r/" + r.id), "rh-ride", [
          t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [
            t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere" }, children: place(r.to) || T("Ride", "Viaje") }),
            t.jsx("span", { style: { display: "block", fontSize: 12.5, opacity: 0.75, lineHeight: 1.3 }, children: day(r.done || r.at) + (r.name ? " · " + String(r.name).split(" ")[0] : "") })] }, "a"),
          t.jsxs("span", { style: { flex: "none", textAlign: "right", maxWidth: "46%" }, children: [
            t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, whiteSpace: "nowrap" }, children: f1(n(r.fare), r.cur) }),
            t.jsx("span", { "data-paid": paidWord(r), style: { display: "block", fontSize: 12, fontWeight: 700, lineHeight: 1.25, color: paidWord(r) === "open" || paidWord(r) === "said" ? "#B45309" : "inherit", opacity: paidWord(r) === "open" || paidWord(r) === "said" ? 1 : 0.72 }, children: PAID[paidWord(r)] })] }, "b")]) }, r.id)]),
        t.jsx(Line, {}), Row(hist, "rh-all", [t.jsx("span", { style: { flex: 1, fontSize: 14.5, fontWeight: 700 }, children: T("See all rides and receipts", "Ver todos los viajes y recibos") }, "a")])] }),
      F.drivers.length ? t.jsxs(R.Fragment, { children: [
        t.jsx(H2, { children: T("Your drivers", "Sus conductores") }),
        t.jsx("section", { "data-ow": "rh-drivers", className: "card !p-0 overflow-hidden", children: F.drivers.slice(0, 3).flatMap((v, i) => [i ? t.jsx(Line, {}, "l" + v.id) : null,
          t.jsxs("div", { "data-ow": "rh-driver", style: { display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", minWidth: 0, flexWrap: "wrap" }, children: [
            t.jsxs(Link, { to: hist + "?driver=" + encodeURIComponent(v.id), "data-ow": "rh-driver-open", className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 12, flex: "1 1 9em", minWidth: 0, minHeight: 48, textDecoration: "none", color: "inherit" }, children: [
              t.jsx(Face, { src: v.photo, name: v.name }),
              t.jsxs("span", { style: { minWidth: 0 }, children: [
                t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere" }, children: v.name || T("Driver", "Conductor") }),
                t.jsx("span", { style: { display: "block", fontSize: 12.5, opacity: 0.75, lineHeight: 1.3 }, children: count(v.rides, "ride together", "rides together", "viaje juntos", "viajes juntos") })] })] }),
            t.jsx(Link, { to: path("oneride", "/request?to=" + encodeURIComponent(v.id)), "data-ow": "rh-again", className: "ow-tap ow-edge rounded-2xl border font-bold", style: { flex: "none", display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 16px", fontSize: 14, whiteSpace: "nowrap", textDecoration: "none", color: "inherit" }, children: T("Book again", "Pedir otra vez") })] }, v.id)]) }),
        F.drivers.length > 3 ? t.jsx(Link, { to: hist, "data-ow": "rh-drivers-all", className: "ow-tap", style: { display: "inline-flex", alignItems: "center", minHeight: 44, margin: "2px 6px 0", fontSize: 14, fontWeight: 700, textDecoration: "underline", color: "inherit" }, children: T("See all {n} drivers", "Ver los {n} conductores").replace("{n}", String(F.drivers.length)) }) : null] }) : null] }) : null,
    t.jsxs("section", { "data-ow": "rh-links", className: "card !p-0 overflow-hidden", style: { marginTop: 22 }, children: [
      Row(path("oneride", "/alerts"), "rh-alerts", [t.jsx("span", { style: { flex: 1, fontSize: 14.5, fontWeight: 700 }, children: T("Ride alerts", "Alertas de viaje") }, "a")]), t.jsx(Line, {}),
      Row(path("oneride", "/settings"), "rh-settings", [t.jsx("span", { style: { flex: 1, fontSize: 14.5, fontWeight: 700 }, children: T("Settings", "Ajustes") }, "a")])] })] });
}
export { Page as default };
