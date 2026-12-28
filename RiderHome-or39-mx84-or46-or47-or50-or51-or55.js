/* or34 (Lee, 26 Dec 2026, 10:58 p.m.: he picked version A): the passenger's page is the live map with four buttons (Search, Pick a driver, Broadcast, Sort),
   then her next ride, Book again, Buses and tours, what she spent month by month, her latest rides, Invite friends and Ride settings.
   "See where it went" opens month > driver > ride > receipt; beside the ring stands the MONEY spent with each driver, not a percent.
   Real numbers only: a member with no finished ride sees one honest line, never sample figures. The driver's page is not touched.
   or19 (Lee, 26 Dec 2026, 2:11 p.m.): "If you say you want to ride, then it should bring you to the dashboard." The passenger's home: same look and blocks as the driver's.
   One screen, two reads the app already has: ride_active_for_me (the ride that is on now or next) and ride_my_money_page (her own rides; the numbers come from the server, nothing is guessed).
   Every number carries its unit. Pesos and dollars are never added together. A member with no rides sees the button and one line, no empty boxes. */
import { b as useLang, u as useAuth, f as useLoc, ey as useMode, a as R, j as t, eE as SignIn, aM as Back, b7 as Heading, W as tr, L as Link, y as path, s as SB, X as useNav } from "./index-DpAwH6VP.js";
import { OwRideSettings } from "./RideSettings-or47-or50.js";
import { GlassIcon, SideSwitch } from "./RideGlass-mx84-or46-or50.js";
import OwOne from "./Drivers-or2-mx44-mx49-mx50-mx51-mx55-mx57-mx61-mx62-or34-or46-or50-or51.js";
import { OwMerged } from "./DriversKit-or2-mx49-mx51-mx55-mx57-mx61-mx62-or46-or50-or51.js";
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
/* or34: six calendar months (Bogota), newest last. Spent = rides really paid (in the app, or the driver confirmed), in the month they were paid; one sum per currency. */
export function months(rides, now) {
  const ym = (x) => new Date(new Date(x).getTime() - 5 * 36e5).toISOString().slice(0, 7), base = new Date(new Date(now).getTime() - 5 * 36e5), keys = [];
  for (let k = 5; k >= 0; k--) keys.push(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
  const done = (rides || []).filter((r) => r.me === "rider" && isDone(r)), paid = done.filter((r) => r.word === "app" || r.word === "direct");
  const cnt = {}; paid.forEach((r) => { const c = r.cur || "COP"; cnt[c] = (cnt[c] || 0) + 1; });
  const cur = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || (a < b ? -1 : 1))[0] || "COP";
  return { cur, list: keys.map((key) => { const p = paid.filter((r) => ym(r.paid_at || r.done || r.at) === key), all = done.filter((r) => ym(r.done || r.at) === key);
    const by = new Map(); p.forEach((r) => { const id = r.who || "?", d = by.get(id) || { id, name: r.name || "", photo: r.photo || null, rides: [], sum: {} }; d.rides.push(r); d.sum[r.cur || "COP"] = (d.sum[r.cur || "COP"] || 0) + n(r.fare); d.name = d.name || r.name || ""; d.photo = d.photo || r.photo || null; by.set(id, d); });
    const drivers = [...by.values()].sort((a, b) => (b.sum[cur] || 0) - (a.sum[cur] || 0) || b.rides.length - a.rides.length);
    return { key, spent: sum(p, (r) => n(r.fare)), main: p.filter((r) => (r.cur || "COP") === cur).reduce((a, r) => a + n(r.fare), 0), paid: p.length, rides: all.length, tips: sum(all.filter((r) => r.word !== "refunded"), (r) => n(r.tip)), drivers, list: p.slice().sort((a, b) => new Date(b.paid_at || b.done || b.at) - new Date(a.paid_at || a.done || a.at)) }; }) };
}
/* or39: a friend's code kept from the link (/rides?friend=CODE) is sent once the member is signed in; it is dropped as soon as the server answers, whatever the answer */
const owFriendJoin = (uid) => { try { const c = localStorage.getItem("oneride-friend"); if (!c || !uid || window.__owFJ) return; window.__owFJ = 1;
  Promise.resolve(SB.rpc("ride_friend_join", { p_code: c })).then((r) => { window.__owFJ = 0; if (r && !r.error && r.data) { try { localStorage.removeItem("oneride-friend"); sessionStorage.setItem("oneride-friend-done", c); } catch {} } }, () => { window.__owFJ = 0; }); } catch {} };
const Chev = () => t.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.55 }, children: t.jsx("path", { d: "M9 6l6 6-6 6" }) });
const Face = ({ src, name, s = 46 }) => { const [bad, setBad] = R.useState(!1); return src && !bad ? t.jsx("img", { src, alt: "", width: s, height: s, onError: () => setBad(!0), style: { width: s, height: s, borderRadius: "50%", objectFit: "cover", flex: "none" } }) : t.jsx("span", { "aria-hidden": !0, style: { width: s, height: s, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", fontWeight: 800, fontSize: s * 0.42, background: "rgba(128,128,128,.22)" }, children: (String(name || "?").trim()[0] || "?").toUpperCase() }); };
const withTimeout = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).finally(() => clearTimeout(z)); };
const IC = { search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20.5 20.5 16 16", car: "M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11M4 11h16a1 1 0 0 1 1 1v5H3v-5a1 1 0 0 1 1-1zM5.5 17v1.8M18.5 17v1.8", cast: "M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4M12 11.2v1.6", sort: "M4 7h16M7 12h10M10 17h4", gift: "M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8zM12 8s1.5-4.5 4-3.5S15 8 12 8z", gear: "M4 8h10M18 8h2M4 16h2M10 16h10M16 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", bus: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17H5zM5 11h14M8 17v2M16 17v2M8.5 14h.1M15.5 14h.1" };
const Ic = ({ n: k, s = 24 }) => t.jsx("svg", { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: IC[k] }) });
const COL = ["#0e8177", "#8fd3c9", "#332C26", "#c8c2bb"];
const H = ({ a, to, link, ow }) => t.jsxs("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, flexWrap: "wrap", margin: "20px 4px 8px" }, children: [t.jsx("h2", { style: { margin: 0, fontSize: 17, fontWeight: 800, lineHeight: 1.25 }, children: a }), to ? t.jsx(Link, { to, "data-ow": ow, className: "ow-tap", style: { minHeight: 44, display: "inline-flex", alignItems: "center", fontSize: 14, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, color: "inherit" }, children: link }) : null] });
function Page() {
  const { lang: l } = useLang(), { userId: uid, loading } = useAuth(), loc = useLoc(), nav = useNav(), [, setMode] = useMode(), T = (a, b) => tr(l, a, b);
  const [d, setD] = R.useState(void 0), [now, setNow] = R.useState(void 0), seq = R.useRef(0), [owRS, owSetRS] = R.useState(!1);
  R.useEffect(() => { setMode("rider"); }, []);
  R.useEffect(() => { uid && owFriendJoin(uid); }, [uid]);
  /* or35: the side belongs to the member who chose it */
  R.useEffect(() => { try { const k = "oneride-side:" + uid, m = uid ? localStorage.getItem(k) : null; (m === "driver" || m === "rider") && localStorage.setItem(k, "rider"); } catch {} }, [uid]);
  const load = R.useCallback(() => {
    const q = ++seq.current; setD(void 0);
    /* or20: read every page (500 rides each, 20 pages at most), so the numbers are whole for a heavy rider too */
    (async () => { let all = [], first = null, c = null; for (let k = 0; k < 20; k++) { const r = await withTimeout(SB.rpc("ride_my_money_page", { p_limit: 500, p_at: c ? c.at : null, p_id: c ? c.id : null }), 15e3); if (r.error || !r.data || !Array.isArray(r.data.rides)) throw new Error("read"); first = first || r.data; all = all.concat(r.data.rides); c = r.data.next; if (!c || !c.at || !c.id) break; } return { ...first, rides: all, next: null }; })().then((x) => { q === seq.current && setD(x); }, () => q === seq.current && setD(null));
    withTimeout(SB.rpc("ride_active_for_me"), 12e3).then((r) => { if (q !== seq.current) return; setNow(r && !r.error && r.data && r.data.id ? r.data : null); }, () => q === seq.current && setNow(null));
  }, []);
  R.useEffect(() => { setD(void 0); setNow(void 0); uid && load(); return () => { seq.current++; }; }, [uid]);
  R.useEffect(() => { const f = () => { document.visibilityState === "visible" && uid && d !== void 0 && load(); }; document.addEventListener("visibilitychange", f); window.addEventListener("ow-ride-done", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("ow-ride-done", f); }; }, [uid, d === void 0]);
  if (!loading && !uid) return t.jsx(SignIn, { next: loc.pathname + loc.search });
  const ln = l === "en" ? "en-US" : l === "co" ? "es-CO" : l, nb = (s) => s.replace(/\s/g, "\u00a0");
  const day = (x) => new Date(x).toLocaleDateString(ln, { day: "numeric", month: "short", timeZone: "America/Bogota" }), hour = (x) => nb(new Date(x).toLocaleTimeString(ln, { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" }));
  const mName = (key, long) => { const s = new Date(key + "-15T12:00:00Z").toLocaleDateString(ln, { month: long ? "long" : "short", timeZone: "UTC" }).replace(".", ""); return s.charAt(0).toUpperCase() + (long ? s.slice(1) : s.slice(1, 3)); };
  const F = d ? figures(d.rides, d.now) : null, MM = d ? months(d.rides, d.now) : null, hist = path("oneride", "/history"), self = path("oneride", "/rider");
  const qs = new URLSearchParams(loc.search), view = qs.get("v") === "money" ? "money" : "home", mKey = MM && MM.list.some((x) => x.key === qs.get("m")) ? qs.get("m") : MM ? MM.list[5].key : null, M = MM ? MM.list.find((x) => x.key === mKey) : null, who = qs.get("d");
  const url = (o) => { const x = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => v && x.set(k, v)); const s = x.toString(); return self + (s ? "?" + s : ""); };
  const count = (k, one, many, uno, muchos) => k + "\u00a0" + (k === 1 ? T(one, uno) : T(many, muchos));
  const PAID = { app: T("Paid in the app", "Pagado en la app"), direct: T("Paid directly", "Pagado directo"), said: T("You said you paid", "Usted dijo que pagó"), open: T("Not marked as paid", "Sin marcar como pagado"), refunded: T("Refunded", "Reembolsado") };
  const PHASE = now ? { look: T("Waiting for a driver to answer", "Esperando la respuesta de un conductor"), offer: T("A driver sent you a price", "Un conductor le envió un precio"), wait: T("Booked", "Reservado"), way: T("Your driver is on the way", "Su conductor va en camino"), here: T("Your driver is here", "Su conductor llegó"), trip: T("You are on the ride", "Usted va en el viaje"), ending: T("The ride is ending", "El viaje está terminando") }[now.phase] : "";
  const mine = now && now.role !== "driver" ? now : null, first = (x) => String(x || "").trim().split(/\s+/)[0] || T("Driver", "Conductor");
  const Money = (m, big) => { const k = Object.keys(m).sort((a, b) => (a === (MM && MM.cur) ? -1 : b === (MM && MM.cur) ? 1 : 0)); return (k.length ? k : [MM ? MM.cur : "COP"]).map((c) => t.jsx("span", { style: { display: "block", whiteSpace: "nowrap", fontSize: big ? "clamp(20px, 7.4cqw, 30px)" : void 0 }, children: f1(m[c] || 0, c) }, c)); };
  const Trip = (r) => t.jsxs(Link, { to: path("oneride", "/r/" + r.id), "data-ow": "rh-ride", className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "10px 16px", textDecoration: "none", color: "inherit", minWidth: 0 }, children: [
    t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [
      t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere" }, children: place(r.to) || T("Ride", "Viaje") }),
      t.jsx("span", { style: { display: "block", fontSize: 12.5, opacity: 0.75, lineHeight: 1.3 }, children: day(r.done || r.at) + (r.name ? " · " + first(r.name) : "") })] }),
    t.jsxs("span", { style: { flex: "none", textAlign: "right", maxWidth: "48%" }, children: [
      t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, whiteSpace: "nowrap" }, children: f1(n(r.fare), r.cur) }),
      t.jsx("span", { "data-paid": paidWord(r), style: { display: "block", fontSize: 12, fontWeight: 700, lineHeight: 1.25, color: paidWord(r) === "open" || paidWord(r) === "said" ? "#B45309" : "inherit", opacity: paidWord(r) === "open" || paidWord(r) === "said" ? 1 : 0.72 }, children: PAID[paidWord(r)] })] }),
    t.jsx(Chev, {})] }, r.id);
  const Line = (k) => t.jsx("div", { "aria-hidden": !0, style: { height: 1, margin: "0 16px", background: "rgba(128,128,128,.22)" } }, k);
  const Rows = (a) => a.flatMap((r, i) => [i ? Line("l" + r.id) : null, Trip(r)]);
  const mx = MM ? Math.max(1, ...MM.list.map((x) => x.main)) : 1;
  const Bars = (to) => t.jsx("div", { "data-ow": "rh-bars", role: "group", "aria-label": T("Spent each month", "Gastado cada mes"), style: { display: "grid", gridTemplateColumns: "repeat(6,minmax(0,1fr))", gap: 4, alignItems: "end", marginTop: 14 }, children: MM.list.map((x) => t.jsxs(Link, { to: to(x.key), replace: !0, "data-ow": "rh-bar", "data-m": x.key, "aria-current": x.key === mKey ? "true" : void 0, "aria-label": mName(x.key, !0) + ", " + f1(x.main, MM.cur), style: { display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 6, minHeight: 132, textDecoration: "none", color: "inherit", fontSize: 11.5, minWidth: 0, fontWeight: x.key === mKey ? 800 : 600, opacity: x.key === mKey ? 1 : 0.75 }, children: [
    t.jsx("span", { "aria-hidden": !0, style: { width: "100%", maxWidth: 34, height: Math.round(x.main / mx * 92) + 6, borderRadius: 9, background: x.key === mKey ? "#0e8177" : "rgba(14,129,119,.42)" } }), mName(x.key)] }, x.key)) });
  const Spent = (m) => t.jsxs("div", { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap", containerType: "inline-size" }, children: [
    t.jsxs("span", { style: { minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 13.5, fontWeight: 600, opacity: 0.75 }, children: T("You spent", "Usted gastó") }), t.jsx("span", { "data-ow": "rh-spent", style: { display: "block", fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.15 }, children: Money(m.spent, !0) })] }),
    t.jsxs("span", { style: { textAlign: "right", fontSize: 13, lineHeight: 1.4, opacity: 0.8 }, children: [t.jsx("span", { style: { display: "block", whiteSpace: "nowrap" }, children: count(m.paid, "ride paid", "rides paid", "viaje pagado", "viajes pagados") }), Object.keys(m.tips).length ? t.jsx("span", { style: { display: "block", whiteSpace: "nowrap" }, children: T("Tips ", "Propinas ") + Object.keys(m.tips).sort().map((c) => f1(m.tips[c], c)).join(" + ") }) : null] })] });
  const Loading = d === void 0 ? t.jsx("div", { "data-ow": "rh-loading", className: "card ow-shimmer", style: { marginTop: 12, height: 150 } }) : null;
  const Err = d === null ? t.jsxs("div", { role: "alert", "data-ow": "rh-error", className: "card", style: { marginTop: 12 }, children: [
    t.jsx("p", { style: { fontSize: 14.5, fontWeight: 700, lineHeight: 1.35 }, children: T("Your rides did not load.", "Sus viajes no cargaron.") }),
    t.jsx("button", { type: "button", "data-ow": "rh-retry", onClick: load, className: "ow-tap ow-edge rounded-2xl border font-bold", style: { marginTop: 10, minHeight: 44, padding: "0 18px", fontSize: 14.5 }, children: T("Try again", "Intentar de nuevo") })] }) : null;
  const state = d === void 0 ? "loading" : d === null ? "error" : F.done ? "ready" : "empty";
  /* ---- where the money went: month > driver > ride ---- */
  if (view === "money") {
    const D = M && who ? M.drivers.find((x) => x.id === who) : null, top = M ? M.drivers.slice(0, 3) : [], rest = M ? M.drivers.slice(3) : [], tot = M ? M.main : 0;
    const parts = top.map((x) => ({ id: x.id, name: first(x.name), v: x.sum[MM.cur] || 0, sum: x.sum, n: x.rides.length })).concat(rest.length ? [{ id: "_", name: T("Others", "Otros"), v: rest.reduce((a, x) => a + (x.sum[MM.cur] || 0), 0), sum: rest.reduce((a, x) => { Object.entries(x.sum).forEach(([c, v]) => { a[c] = (a[c] || 0) + v; }); return a; }, {}), n: rest.reduce((a, x) => a + x.rides.length, 0) }] : []);
    let off = 0; const r0 = 48, c0 = 2 * Math.PI * r0;
    return t.jsxs("div", { "data-ow": "rider-home", "data-view": D ? "driver" : "money", "data-state": state, className: "pb-10 lg:mx-auto lg:max-w-[560px]", children: [
      t.jsx(Link, { to: D ? url({ v: "money", m: mKey }) : self, "data-ow": "rh-back", className: "ow-edge ow-tap", style: { display: "inline-flex", alignItems: "center", gap: 4, height: 44, padding: "0 16px 0 10px", borderRadius: 999, borderWidth: 1, fontSize: 14.5, fontWeight: 700, textDecoration: "none", color: "inherit" }, children: "‹ " + T("Back", "Atrás") }),
      t.jsx(Heading, { children: D ? D.name || T("Driver", "Conductor") : T("What you spent", "Lo que gastó") }),
      Loading, Err,
      M && !D ? t.jsxs(R.Fragment, { children: [
        t.jsxs("section", { className: "card", style: { marginTop: 12 }, children: [t.jsx("p", { style: { fontSize: 15, fontWeight: 800, marginBottom: 6 }, children: mName(mKey, !0) }), Spent(M), Bars((k) => url({ v: "money", m: k }))] }),
        M.paid ? t.jsxs("section", { "data-ow": "rh-ring", className: "card", style: { marginTop: 12, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }, children: [
          t.jsx("svg", { width: 120, height: 120, viewBox: "0 0 128 128", role: "img", "aria-label": T("Money by driver", "Dinero por conductor"), style: { flex: "none" }, children: tot > 0 ? parts.map((x, i) => { const f = x.v / tot * c0, e = t.jsx("circle", { cx: 64, cy: 64, r: r0, fill: "none", stroke: COL[i], strokeWidth: 20, strokeDasharray: Math.max(1, f - 2) + " " + c0, strokeDashoffset: -off, transform: "rotate(-90 64 64)" }, x.id); off += f; return e; }) : t.jsx("circle", { cx: 64, cy: 64, r: r0, fill: "none", stroke: "rgba(128,128,128,.3)", strokeWidth: 20 }) }),
          t.jsx("div", { style: { flex: "1 1 9em", minWidth: 0, display: "grid", gap: 8 }, children: parts.map((x, i) => t.jsxs("div", { "data-ow": "rh-ring-row", style: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", fontSize: 14.5, lineHeight: 1.3 }, children: [
            t.jsx("i", { "aria-hidden": !0, style: { width: 11, height: 11, borderRadius: 3, background: COL[i], flex: "none", alignSelf: "center" } }),
            t.jsx("span", { style: { fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }, children: x.name }),
            t.jsx("span", { style: { marginLeft: "auto", fontWeight: 800, whiteSpace: "nowrap" }, children: Object.keys(x.sum).sort().map((c) => f1(x.sum[c], c)).join(" + ") })] }, x.id)) })] }) : t.jsx("p", { "data-ow": "rh-month-empty", style: { margin: "14px 6px 0", fontSize: 14.5, lineHeight: 1.45, opacity: 0.8 }, children: T("No paid rides in this month.", "No hay viajes pagados en este mes.") }),
        M.drivers.length ? t.jsx("section", { "data-ow": "rh-by-driver", className: "card !p-0 overflow-hidden", style: { marginTop: 12 }, children: M.drivers.flatMap((x, i) => [i ? Line("l" + x.id) : null, t.jsxs(Link, { to: url({ v: "money", m: mKey, d: x.id }), "data-ow": "rh-by-row", className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 12, minHeight: 64, padding: "10px 16px", textDecoration: "none", color: "inherit", minWidth: 0 }, children: [
          t.jsx(Face, { src: x.photo, name: x.name }),
          t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere" }, children: x.name || T("Driver", "Conductor") }), t.jsx("span", { style: { display: "block", fontSize: 12.5, opacity: 0.75 }, children: count(x.rides.length, "ride", "rides", "viaje", "viajes") })] }),
          t.jsx("span", { style: { flex: "none", fontSize: 15, fontWeight: 800, textAlign: "right" }, children: Object.keys(x.sum).sort().map((c) => t.jsx("span", { style: { display: "block", whiteSpace: "nowrap" }, children: f1(x.sum[c], c) }, c)) }), t.jsx(Chev, {})] }, x.id)]) }) : null] }) : null,
      M && D ? t.jsxs(R.Fragment, { children: [
        t.jsx("p", { style: { margin: "2px 4px 0", fontSize: 14, opacity: 0.8 }, children: mName(mKey, !0) + ", " + Object.keys(D.sum).sort().map((c) => f1(D.sum[c], c)).join(" + ") }),
        D.id !== "?" ? t.jsx(Link, { to: path("oneride", "/request?to=" + encodeURIComponent(D.id)), "data-ow": "rh-again", className: "btn-primary ow-tap", style: { display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 52, marginTop: 12, fontSize: 16, fontWeight: 800, textDecoration: "none" }, children: T("Book again", "Pedir otra vez") }) : null,
        t.jsx("section", { "data-ow": "rh-driver-rides", className: "card !p-0 overflow-hidden", style: { marginTop: 12 }, children: Rows(D.rides.slice().sort((a, b) => new Date(b.done || b.at) - new Date(a.done || a.at))) })] }) : null] });
  }
  /* ---- home: the map, the four buttons, then her own numbers ---- */
  /* mx84 (Lee, 27 Dec 1:11 p.m.): one glass tile per button, small words, no gray box; the car is the footer's car */
  /* or51 (Lee, 27 Dec 6:55 p.m.): one screen. These four stay; Search turns into a search bar in place of Pick a driver and Broadcast, Sort stays at the end.
     The search box is always in the page (hidden until used) so the tap itself can put the cursor in it and the phone keyboard opens. */
  const Head = (A) => {
    const S = A.mode === "search", cell = { display: "flex", flexDirection: "column", alignItems: "center", gap: 7, width: "100%", padding: "6px 0 4px", borderRadius: 18, background: "none", border: 0, font: "inherit", color: "inherit", fontSize: "clamp(10.8px,3.2vw,12px)", fontWeight: 650, letterSpacing: "-.01em", lineHeight: 1.2, textAlign: "center", minWidth: 0, cursor: "pointer" };
    const Btn = (k, a, i, g, on, o) => t.jsxs("button", { type: "button", "data-ow": "rh-four-" + k, onClick: on, className: "ow-tap", ...(o || {}), style: cell, children: [
      t.jsxs("span", { style: { position: "relative", display: "inline-flex" }, children: [t.jsx(GlassIcon, { n: i, g }),
        k === "sort" && A.fn ? t.jsx("span", { "data-ow": "rh-sort-n", "aria-hidden": !0, style: { position: "absolute", top: -4, right: -4, minWidth: 20, height: 20, padding: "0 5px", borderRadius: 99, background: "#0a7f75", color: "#fff", fontSize: 11.5, fontWeight: 800, display: "grid", placeItems: "center", boxShadow: "0 0 0 2px var(--ow-vis-card,#fff)" }, children: A.fn }) : null] }),
      t.jsx("span", { style: k === "pick" && A.mode === "pick" ? { fontWeight: 800, textDecoration: "underline", textDecorationThickness: 2, textUnderlineOffset: 3 } : void 0, children: a })] }, k);
    const NOTE = { none: T("Fewer than two drivers are near you right now. Pick a driver instead.", "Hay menos de dos conductores cerca ahora. Elija un conductor."), load: T("Loading drivers…", "Cargando conductores…"), err: T("We could not load the drivers. Try again in a moment.", "No pudimos cargar los conductores. Intente de nuevo en un momento.") }[A.note];
    return t.jsxs("div", { "data-ow": "rh-head", "data-mode": A.mode, children: [
      t.jsx("style", { children: "[data-ow=rh-search]::placeholder{color:rgba(255,255,255,.72);opacity:1}[data-ow=rh-four] [data-ow=glass-icon]{border:0!important}[data-ow=rh-four-search] [data-ow=glass-icon]{background:linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 42%,rgba(255,255,255,0) 60%),linear-gradient(135deg,#10B981,#047857)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.22),0 10px 18px -7px #047857D9,0 3px 6px -2px rgba(0,0,0,.28)!important}[data-ow=rh-four-pick] [data-ow=glass-icon]{background:linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 42%,rgba(255,255,255,0) 60%),linear-gradient(135deg,#0EA5E9,#075985)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.22),0 10px 18px -7px #075985D9,0 3px 6px -2px rgba(0,0,0,.28)!important}[data-ow=rh-four-cast] [data-ow=glass-icon]{background:linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 42%,rgba(255,255,255,0) 60%),linear-gradient(135deg,#F97316,#9A3412)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.22),0 10px 18px -7px #9A3412D9,0 3px 6px -2px rgba(0,0,0,.28)!important}[data-ow=rh-four-sort] [data-ow=glass-icon]{background:linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 42%,rgba(255,255,255,0) 60%),linear-gradient(135deg,#8B5CF6,#5B21B6)!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.22),0 10px 18px -7px #5B21B6D9,0 3px 6px -2px rgba(0,0,0,.28)!important}" }),
      t.jsxs("div", { "data-ow": "rh-four", style: { display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 4, marginTop: 2, alignItems: "start" }, children: [
        t.jsxs("div", { style: { gridColumn: S ? "1 / span 3" : "auto", minWidth: 0, position: "relative" }, children: [
          S ? null : Btn("search", T("Search", "Buscar"), "search", "a", () => { try { A.ref.current && A.ref.current.focus({ preventScroll: !0 }); } catch {} A.open("search"); }),
          t.jsxs("label", { "data-ow": "rh-search-bar", "aria-hidden": S ? void 0 : !0, style: S ? { display: "flex", alignItems: "center", gap: 8, height: 56, margin: "6px 6px 0 4px", paddingLeft: 14, borderRadius: 20, color: "#fff", border: "2.5px solid transparent", background: "linear-gradient(180deg,#059669,#065F46) padding-box,linear-gradient(135deg,#34D399,#047857) border-box", boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.35),0 10px 18px -8px #047857D9" } : { position: "absolute", left: 0, top: 0, width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }, children: [
            t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", "aria-hidden": !0, style: { flex: "none", opacity: 0.8 }, children: t.jsx("path", { d: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20.5 20.5 16 16" }) }),
            t.jsx("input", { ref: A.ref, type: "text", inputMode: "search", enterKeyHint: "search", autoComplete: "off", autoCorrect: "off", spellCheck: !1, tabIndex: S ? 0 : -1, value: A.q, maxLength: 60, "data-ow": "rh-search", onChange: (ev) => A.setQ(ev.target.value), onKeyDown: (ev) => { ev.key === "Escape" ? A.shut() : ev.key === "Enter" && ev.currentTarget.blur(); }, "aria-label": T("Search by name or car", "Buscar por nombre o carro"), placeholder: T("Name or car", "Nombre o carro"), style: { flex: 1, minWidth: 0, width: "100%", height: 50, background: "transparent", border: 0, outline: "none", fontSize: 16, fontWeight: 650, color: "#fff", padding: 0 } }),
            t.jsx("button", { type: "button", "data-ow": "rh-search-x", tabIndex: S ? 0 : -1, "aria-label": T("Close search", "Cerrar la búsqueda"), onClick: (ev) => { ev.preventDefault(); A.shut(); }, className: "ow-tap", style: { width: 46, height: 50, flex: "none", border: 0, background: "none", color: "#fff", display: "grid", placeItems: "center", cursor: "pointer" }, children: t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }) })] })] }, "s"),
        S ? null : Btn("pick", T("Drivers", "Conductores"), "car", "c", () => (A.mode === "pick" ? A.shut() : A.open("pick")), { "aria-pressed": A.mode === "pick" }),
        S ? null : Btn("cast", T("Broadcast", "Difundir"), "cast", "b", A.cast),
        Btn("sort", T("Sort", "Ordenar"), "sort", "d", A.sort, { "aria-haspopup": "dialog", "aria-label": T("Sort and filter", "Ordenar y filtrar") + (A.fn ? " (" + A.fn + ")" : ""), style: void 0 })] }),
      NOTE ? t.jsx("p", { "data-ow": "rh-note", role: "status", style: { margin: "8px 6px 0", fontSize: 13.5, fontWeight: 650, lineHeight: 1.35 }, children: NOTE }) : null] });
  };
  const Tile = (to, ow, icon, a, b, extra) => t.jsxs(Link, { to, "data-ow": ow, className: "ow-gl ow-tap", style: { display: "flex", flexDirection: "column", gap: 3, minWidth: 0, minHeight: 112, padding: 14, textDecoration: "none", color: "inherit" }, children: [
    icon, t.jsx("span", { style: { fontSize: 15.5, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: a }), t.jsx("span", { style: { fontSize: 13, opacity: 0.78, lineHeight: 1.3, overflowWrap: "anywhere" }, children: b }), extra || null] });
  const G2 = (kids) => t.jsx("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,8.6em),1fr))", gap: 10, marginTop: 12 }, children: kids });
  const tint = (i, g) => t.jsx("span", { style: { marginBottom: 6 }, children: t.jsx(GlassIcon, { n: i, g, s: 44 }) });
  const last = F && F.drivers[0];
  return t.jsx("div", { "data-ow": "rider-home", "data-view": "home", "data-state": state, children: t.jsx(OwOne, { home: { over: t.jsx(SideSwitch, { lang: l, side: "rider", uid }), head: Head, body: [
    mine ? t.jsxs(Link, { to: path("oneride", "/r/" + mine.id), "data-ow": "rh-now", "data-phase": mine.phase, className: "card ow-tap", style: { display: "flex", alignItems: "center", gap: 12, marginTop: 4, textDecoration: "none", color: "inherit", borderColor: "rgba(13,148,136,.55)", borderWidth: 2, minWidth: 0, flexWrap: "wrap" }, children: [
      t.jsxs("span", { style: { minWidth: 0, flex: "1 1 9em" }, children: [
        t.jsx("span", { style: { display: "block", fontSize: 13, fontWeight: 700, opacity: 0.75, lineHeight: 1.25 }, children: mine.phase === "trip" || mine.phase === "ending" ? T("On now", "En curso") : T("Next ride", "Próximo viaje") + ", " + day(mine.pickup_at) + ", " + hour(mine.pickup_at) }),
        t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 17, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: PHASE }),
        mine.to ? t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, opacity: 0.8, lineHeight: 1.3, overflowWrap: "anywhere" }, children: T("To ", "Hasta ") + mine.to + (mine.name ? " · " + first(mine.name) : "") }) : null] }),
      t.jsx("span", { className: "btn-primary", style: { flex: "none", minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 16px", fontSize: 14.5, whiteSpace: "nowrap" }, children: T("Open", "Abrir") })] }) : null,
    Err,
    /* mx84: "Book a ride" was the same as Pick a driver, so it is gone. Book again stays, only for someone who has ridden. */
    last ? t.jsxs(Link, { to: path("oneride", "/request?to=" + encodeURIComponent(last.id)), "data-ow": "rh-again", className: "ow-gl ow-tap", style: { display: "flex", alignItems: "center", gap: 12, marginTop: 12, padding: "11px 14px", minHeight: 66, textDecoration: "none", color: "inherit", minWidth: 0 }, children: [
      t.jsx(Face, { src: last.photo, name: last.name, s: 44 }),
      t.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [t.jsx("span", { style: { display: "block", fontSize: 15.5, fontWeight: 800, lineHeight: 1.25 }, children: T("Book again", "Pedir otra vez") }), t.jsx("span", { style: { display: "block", fontSize: 13, opacity: 0.78, lineHeight: 1.3, overflowWrap: "anywhere" }, children: first(last.name) + ", " + count(last.rides, "ride together", "rides together", "viaje juntos", "viajes juntos") })] }), t.jsx(Chev, {})] }) : null,
    G2([Tile(path("oneride", "/tours"), "rh-tours", tint("bus", "b"), T("Buses and tours", "Buses y tours"), T("Book a seat", "Reserve un puesto")),
      Tile(hist, "rh-history", tint("hist", "a"), T("Your rides", "Sus viajes"), T("Past rides, drivers, receipts", "Viajes, conductores, recibos")),
      Tile(path("oneride", "/friends"), "rh-invite", tint("gift", "c"), T("Share with friends", "Compartir con amigos"), T("20 rides, 20 dollars", "20 viajes, 20 dólares")),
      /* or47: a small box with her own ride settings, not the long page */
      t.jsxs("button", { type: "button", "data-ow": "rh-settings", "aria-haspopup": "dialog", onClick: () => owSetRS(!0), className: "ow-gl ow-tap", style: { display: "flex", flexDirection: "column", gap: 3, minWidth: 0, minHeight: 112, padding: 14, textAlign: "left", color: "inherit", font: "inherit" }, children: [
        tint("gear", "d"), t.jsx("span", { style: { fontSize: 15.5, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: T("Ride settings", "Ajustes de viaje") }), t.jsx("span", { style: { fontSize: 13, opacity: 0.78, lineHeight: 1.3, overflowWrap: "anywhere" }, children: T("Wait time, temperature, quiet ride", "Espera, temperatura, viaje en silencio") })] })]),
    t.jsx(OwRideSettings, { lang: l, uid, open: owRS, onClose: () => owSetRS(!1) }),
    Loading,
    F && !F.done ? t.jsx("p", { "data-ow": "rh-empty", style: { margin: "16px 6px 0", fontSize: 14.5, lineHeight: 1.45, opacity: 0.8 }, children: F.all ? T("When a ride is finished, what you spent and your drivers show here.", "Cuando termine un viaje, aquí verá lo que gastó y sus conductores.") : T("After your first ride, what you spent and your drivers show here.", "Después de su primer viaje, aquí verá lo que gastó y sus conductores.") }) : null,
    F && F.done && M ? t.jsxs(R.Fragment, { children: [
      t.jsx(H, { a: mName(mKey, !0), to: url({ v: "money", m: mKey }), link: T("See where it went", "Ver en qué se fue"), ow: "rh-money" }),
      t.jsxs("section", { "data-ow": "rh-month", className: "card", children: [Spent(M), Bars((k) => url({ m: k }))] }),
      t.jsx(H, { a: T("Latest rides", "Últimos viajes"), to: hist, link: T("All rides", "Todos los viajes"), ow: "rh-all" }),
      t.jsx("section", { "data-ow": "rh-last", className: "card !p-0 overflow-hidden", children: Rows(F.last.slice(0, 2)) })] }) : null,
    t.jsx("div", { "aria-hidden": !0, style: { height: 112 } })] } }) });
}
export { Page as default };
