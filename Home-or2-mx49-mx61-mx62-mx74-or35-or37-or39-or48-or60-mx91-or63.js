import "./OwLive-or2.js";
import { OwCalButton as OWCALB } from "./OwCal-sched1.js";
import { OwCardAsk as OWCARD } from "./OwCard-or63.js";
import { OwDriverGate as OWDG } from "./DriverRules-or1-mx74.js";
import { TL as OWCITY,
  b as v,
  u as N,
  ey as w,
  l as g,
  W as s,
  j as e,
  b7 as k,
  aM as y,
  L as d,
  y as l,
  dh as b,
  a as OWR,
  s as OWSB,
  X as OWNAV,
} from "./index-DpAwH6VP.js";
import { u as S } from "./RideMoney-BpICNL92-mx49.js";
import { OWMq as OWMQ } from "./OwMarquee-map2-or60.js";
import { g as M, m as C, i as j, owMM as OWMM } from "./data-i6rylKAl.js";
import "./MoneyInput-D-s1-2zy-mx49.js";
import "./MoneyHint-B3ORNHdt.js";
import { pdmUi as OWPDMUI } from "./pdmFlag-pdm4.js";
import { OwPaxFor as OWPAXF } from "./Pax-pax2.js";
import { OwMissedFor as OWMISSF } from "./Alert3Kit-alert3.js";
import { OwInfoBtn as OWINFO } from "./OwInfo-drv5.js";
import { OwDate as OWD, owToday as OWTD } from "./OwCarKit-ux3.js";
const OwPdmConsent = OWR.lazy(() =>
  import("./PickDriverMap-or2-mx61-mx62-mx91.js").then(
    (m) => ({ default: m.PdmDriverConsent }),
    () => ({ default: () => null }),
  ),
);
const OWNOWMS = 3 * 36e5;
/* pho1 (Lee, 23 Dec 19:48): passengers can sort by who speaks English. The driver says so here, once. */
function OwEnglish({ lang: a }) {
  const [on, setOn] = OWR.useState(null),
    [er, setEr] = OWR.useState(!1),
    [bz, setBz] = OWR.useState(!1);
  OWR.useEffect(() => {
    let k = !0;
    Promise.resolve(OWSB.rpc("ride_english_my")).then((r) => k && (r && !r.error && r.data ? setOn(r.data.english === !0) : setEr(!0)), () => k && setEr(!0));
    return () => {
      k = !1;
    };
  }, []);
  const go = async () => {
    if (bz || on === null) return;
    const w = !on;
    setBz(!0);
    setEr(!1);
    setOn(w);
    let r;
    try {
      r = await OWSB.rpc("ride_english_set", { p_on: w });
    } catch {
      r = { error: 1 };
    }
    setBz(!1);
    if (!r || r.error) {
      setOn(!w);
      setEr(!0);
    }
  };
  if (on === null) return null;
  return e.jsxs("div", { "data-ow": "driver-english", className: "card mt-4 !p-4", children: [
    e.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, minHeight: 44 }, children: [
      e.jsxs("span", { style: { minWidth: 0 }, children: [
        e.jsx("span", { className: "block text-[16px] font-extrabold leading-tight", children: s(a, "I speak English", "Hablo inglés") }),
        e.jsx("span", { className: "mt-1 block text-[13.5px] leading-snug opacity-75", children: s(a, "Passengers can look for drivers who do.", "Los pasajeros pueden buscar conductores que lo hablen.") }),
      ] }),
      e.jsx("button", { type: "button", role: "switch", "data-ow": "driver-english-switch", "aria-checked": on, "aria-label": s(a, "I speak English", "Hablo inglés"), onClick: () => void go(), style: { position: "relative", flex: "0 0 auto", width: 44, height: 44, padding: 0, border: 0, background: "transparent" }, children: e.jsx("span", { style: { position: "absolute", top: 10.5, right: 2, width: 36, height: 23, borderRadius: 999, background: on ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" }, children: e.jsx("span", { style: { position: "absolute", top: 2.5, left: on ? 15.5 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }) }) }),
    ] }),
    er ? e.jsx("p", { role: "alert", className: "mt-1 text-[13px] font-bold text-rose-600 dark:text-rose-300", children: s(a, "That did not save. Try again.", "No se guardó. Intente de nuevo.") }) : null,
  ] });
}
/* Lee 22 Dec 22:45: right under Online, the driver chooses whether new requests ring. Same setting as the alerts file, saved on the account. */
function OwRideAlerts({ lang: a }) {
  const [, bump] = OWR.useState(0);
  OWR.useEffect(() => {
    const f = () => bump((x) => x + 1),
      go = () => window.owAlertLoad && window.owAlertLoad();
    go();
    window.addEventListener("ow:alert-pref", f);
    const t = setInterval(() => {
      window.owAlertReady && window.owAlertReady() ? (f(), clearInterval(t)) : go();
    }, 1500);
    return () => {
      clearInterval(t);
      window.removeEventListener("ow:alert-pref", f);
    };
  }, []);
  const ok = !!(window.owAlertReady && window.owAlertReady() && window.owAlertPref && window.owAlertSet),
    p = ok ? window.owAlertPref() : null,
    on = p ? p.rq : !0;
  return e.jsxs("div", {
    "data-ow": "driver-ride-alerts",
    className: "mt-3 border-t border-ink/10 pt-3 dark:border-white/15",
    children: [
      e.jsxs("div", {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, minHeight: 44 },
        children: [
          e.jsx("span", { className: "text-[15px] font-bold", children: s(a, "Alert me for new rides", "Avisarme de viajes nuevos") }),
          e.jsx("button", {
            type: "button",
            role: "switch",
            "data-ow": "driver-ride-alerts-switch",
            "aria-checked": on,
            "aria-label": s(a, "Alert me for new rides", "Avisarme de viajes nuevos"),
            disabled: !ok,
            onClick: () => window.owAlertSet({ rq: !on }),
            style: { position: "relative", flex: "0 0 auto", width: 44, height: 44, padding: 0, border: 0, background: "transparent", opacity: ok ? 1 : 0.4 },
            children: e.jsx("span", {
              style: { position: "absolute", top: 10.5, right: 2, width: 36, height: 23, borderRadius: 999, background: on ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
              children: e.jsx("span", { style: { position: "absolute", top: 2.5, left: on ? 15.5 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }),
            }),
          }),
        ],
      }),
      !on &&
        e.jsx("p", { "data-ow": "driver-ride-alerts-note", className: "text-[13px] leading-snug opacity-75", children: s(a, "You're still online. New requests won't alert you, so open OneRide to see them.", "Sigue en línea. Las solicitudes nuevas no le avisarán; abra OneRide para verlas.") }),
      p && p.dirty && e.jsx("p", { role: "status", className: "text-[12.5px] leading-snug opacity-75", children: s(a, "Saving…", "Guardando…") }),
    ],
  });
}
function owKind(r) {
  const st = r.status,
    t = new Date(r.pickup_at).getTime(),
    now = Date.now();
  if (st === "in_progress") return "active";
  if (st !== "open" && st !== "booked") return null;
  if (!Number.isFinite(t)) return "active";
  if (st === "open" && t < now) return null;
  if (st === "booked" && t < now - 12 * 36e5) return null;
  return t > now + OWNOWMS ? "reserved" : "active";
}
function owChip(r, n) {
  const k = owKind(r);
  if (r.status === "open")
    return { t: s(n, "Pending", "Pendiente"), c: "pending" };
  if (r.status === "booked")
    return k === "reserved"
      ? { t: s(n, "Reserved", "Reservado"), c: "reserved" }
      : { t: s(n, "Active", "Activo"), c: "active" };
  if (r.status === "in_progress")
    return {
      t: r.completion_held_at ? s(n, "On hold", "En espera") : s(n, "In progress", "En curso"),
      c: "active",
    };
  if (r.status === "completed") return { t: s(n, "Completed", "Completado"), c: "reserved" };
  if (r.status === "cancelled") return { t: s(n, "Cancelled", "Cancelado"), c: "reserved" };
  return { t: s(n, "Pending", "Pendiente"), c: "pending" };
}
/* the member's rides, kept on screen when a refresh fails; read again when the app comes back to the front */
function useOwRides(uid) {
  const [st, set] = OWR.useState({ u: null, s: "load", v: null }),
    seq = OWR.useRef(0),
    read = OWR.useCallback(() => {
      if (!uid) return;
      const my = ++seq.current;
      Promise.race([
        Promise.resolve().then(() => C(uid)),
        new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 12000)),
      ]).then(
        (v) => my === seq.current && set({ u: uid, s: "ok", v }),
        () => my === seq.current && set((p0) => ({ u: uid, s: "err", v: p0.u === uid ? p0.v : null })),
      );
    }, [uid]);
  OWR.useEffect(() => {
    set({ u: uid || null, s: "load", v: null });
    if (!uid) return;
    read();
    const go = () => document.visibilityState === "visible" && read();
    document.addEventListener("visibilitychange", go);
    return () => {
      seq.current++;
      document.removeEventListener("visibilitychange", go);
    };
  }, [uid, read]);
  return [st.u === (uid || null) ? st : { u: uid, s: "load", v: null }, read];
}
/* no car yet: has this member started the driver side anyway? (online before, or part of the application is in) */
function useOwStarted(uid, ask) {
  const [st, set] = OWR.useState({ u: null, v: null });
  OWR.useEffect(() => {
    if (!uid || !ask) return;
    let live = !0;
    const pr = (q) => Promise.race([Promise.resolve(q).catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 8000))]);
    Promise.all([
      pr(OWSB.from("ride_driver_presence").select("online").eq("driver_id", uid).maybeSingle()),
      pr(OWSB.rpc("ride_app_my")),
    ]).then(([a, b]) => {
      if (!live) return;
      const row = a && !a.error && a.data,
        app = b && !b.error && b.data,
        miss = app && Array.isArray(app.missing) ? app.missing : null;
      set({ u: uid, v: !!row || !!(app && app.status && app.status !== "draft") || !!(miss && ["lic", "bg", "hist"].some((k) => !miss.includes(k))) });
    });
    return () => {
      live = !1;
    };
  }, [uid, ask]);
  return st.u === uid ? st.v : null;
}
/* home3 (Lee, 22 Dec 2026 17:48): three screens.
   A  /rides          start page: how a ride works, then find a ride or drive.
   B  /rides/drivers  passenger page: rides, step 1, the map, the list.
   C  /rides/vehicle  driver page: online switch, requests, driver profile. */
const OWLNK = (c) => "ow-tap flex min-h-11 w-fit items-center px-1 text-left text-[13.5px] font-bold underline underline-offset-4 " + (c || "");
/* the member's rides, sorted by who has to do what */
function useOwLists(uid) {
  const [rd, again] = useOwRides(uid),
    o = rd.v || {},
    at = (x, y) => new Date(x.pickup_at).getTime() - new Date(y.pickup_at).getTime(),
    me = o.forMe || [],
    ask = (o.asked || []).filter((r) => !j(r) && owKind(r) !== null);
  return {
    s: rd.s,
    again,
    req: me.filter((r) => r.status === "open" && !j(r) && ["sent", "quoted"].includes(r.myState)),
    drv: me.filter((r) => r.myState === "won" && (r.status === "booked" || r.status === "in_progress")),
    act: ask.filter((r) => owKind(r) === "active").sort(at),
    resv: ask.filter((r) => owKind(r) === "reserved").sort(at),
  };
}
const owReqTx = (a, k) =>
    k === 1
      ? s(a, "1 ride request is waiting for your answer.", "1 solicitud de viaje espera su respuesta.")
      : s(a, "{n} ride requests are waiting for your answer.", "{n} solicitudes de viaje esperan su respuesta.").replace("{n}", String(k)),
  owPaxTx = (a, L) =>
    L.act.some((r) => r.status !== "open")
      ? s(a, "You have an active ride as a passenger.", "Tiene un viaje activo como pasajero.")
      : L.act.length
        ? s(a, "Your ride request as a passenger is still open.", "Su solicitud como pasajero sigue abierta.")
        : s(a, "You have a reserved ride as a passenger.", "Tiene un viaje reservado como pasajero.");
/* one line that says something is waiting, and goes there */
function OwNow({ to, text, hot, n }) {
  return e.jsxs(d, {
    to,
    "data-ow": "ride-now", "data-hot": hot ? "1" : void 0,
    className: "ow-tap mt-3 flex w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-[14px] font-bold",
    style: { minHeight: 48, background: hot ? "rgba(220,38,38,.1)" : "rgba(20,184,166,.14)" },
    children: [
      e.jsx("span", { className: "min-w-0 py-2 leading-snug", children: text }),
      e.jsx("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, className: "shrink-0", children: e.jsx("path", { d: "M9 5l7 7-7 7" }) }),
    ],
  });
}
function OwRidesErr({ a, L }) {
  return L.s !== "err"
    ? null
    : e.jsxs("div", {
        role: "alert",
        "data-ow": "rides-load-error",
        className: "card mt-3 flex items-center justify-between gap-3 !p-3",
        children: [
          e.jsx("p", { className: "min-w-0 text-[13.5px] font-bold leading-snug", children: s(a, "Your rides didn't load.", "Sus viajes no cargaron.") }),
          e.jsx("button", { type: "button", onClick: L.again, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[13.5px] font-bold", children: s(a, "Try again", "Intentar de nuevo") }),
        ],
      });
}
const owOne = (rows, page) => (rows.length === 1 ? l("oneride", "/r/" + rows[0].id) : l("oneride", page));
/* has this member a driver side? The last answer is kept so the wording does not change while it loads. */
function useOwDriverSide(uid, L) {
  const [st, set] = OWR.useState({ u: null, v: void 0 });
  OWR.useEffect(() => {
    if (!uid) return;
    let live = !0;
    Promise.race([M(uid), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 12000))]).then(
      (v) => live && set({ u: uid, v: !!v }),
      () => {},
    );
    return () => {
      live = !1;
    };
  }, [uid]);
  const car = st.u === uid ? st.v : void 0,
    K = "oneride-driver-side:" + uid,
    begun = useOwStarted(uid, car === !1);
  let v = car || L.req.length || L.drv.length || begun ? !0 : car === !1 && begun === !1 ? !1 : null;
  if (!uid) return !1;
  try {
    if (v === null) v = localStorage.getItem(K) !== "0";
    else localStorage.setItem(K, v ? "1" : "0");
  } catch {}
  return v !== !1;
}
/* or39: a friend's code kept from the link (/rides?friend=CODE) is sent once the member is signed in; it is dropped as soon as the server answers, whatever the answer */
const owFriendJoin = (uid) => { try { const c = localStorage.getItem("oneride-friend"); if (!c || !uid || window.__owFJ) return; window.__owFJ = 1;
  Promise.resolve(OWSB.rpc("ride_friend_join", { p_code: c })).then((r) => { window.__owFJ = 0; if (r && !r.error && r.data) { try { localStorage.removeItem("oneride-friend"); sessionStorage.setItem("oneride-friend-done", c); } catch {} } }, () => { window.__owFJ = 0; }); } catch {} };
/* A: start page */
function q() {
  const { lang: a } = v(),
    { userId: i } = N(),
    go = OWNAV(),
    [how, setHow] = OWR.useState(!1),
    side = (() => {
      const x = new URLSearchParams(location.search).get("side");
      return x === "driver" ? "/vehicle" : x === "passenger" || x === "rider" ? "/drivers" : null;
    })(),
    /* or35: the side this member saved on this phone. Nothing saved, saved by another member, a visitor, or ?pick=1: the first page asks. */
    [, owSetSide] = w(),
    owPick = new URLSearchParams(location.search).get("pick") === "1",
    owFr = (() => { try { const c = new URLSearchParams(location.search).get("friend"); c && /^[A-Za-z0-9]{6,16}$/.test(c) && sessionStorage.getItem("oneride-friend-done") !== c && localStorage.setItem("oneride-friend", c);  /* the address keeps ?friend= while he reads the page: a code already answered is not kept again */ } catch {} return null; })(),
    owSaved = (() => {
      if (!i || side || owPick) return null;
      try {
        /* or37: the side is the member's own (oneride-side:<id>); the shell's shared key is never read as his choice, and the old mark alone means unknown */
        const m = localStorage.getItem("oneride-side:" + i);
        return m === "driver" || m === "rider" ? m : null;
      } catch { return null; }
    })(),
    [owAsk, owSetAsk] = OWR.useState(!1),
    owChoose = (m) => { try { i && localStorage.setItem("oneride-side:" + i, m); } catch {} try { owSetSide(m); } catch {} };
  OWR.useEffect(() => { i && owFriendJoin(i); }, [i]);
  OWR.useEffect(() => {
    if (!owSaved || owAsk) return;
    let liveQ = !0;
    const to = (m) => { if (!liveQ) return; liveQ = !1; /* the shell follows this member; an online driver is sent to Drive, his saved side stays */ try { owSetSide(m); } catch {} go(l("oneride", m === "driver" ? "/vehicle" : "/rider"), { replace: !0 }); };
    if (owSaved === "driver") { to("driver"); return; }
    /* a driver who is online opens on Drive, even if he last looked at the passenger side; only a known driver waits for that answer, 2 seconds at most */
    let known = !1;
    try { known = localStorage.getItem("oneride-driver-side:" + i) === "1"; } catch {}
    if (!known) { to("rider"); return; }
    const z = setTimeout(() => to("rider"), 2000);
    try { Promise.resolve(OWSB.rpc("ride_presence_touch")).then((r) => { clearTimeout(z); to(r && !r.error && r.data && r.data.online === !0 ? "driver" : "rider"); }, () => { clearTimeout(z); to("rider"); }); } catch { clearTimeout(z); to("rider"); }
    return () => { liveQ = !1; clearTimeout(z); };
  }, [owSaved, i]);
  OWR.useEffect(() => {
    side && go(l("oneride", side), { replace: !0 });
  }, [side]);
  /* opening OneRide counts as being here for a driver who is online (the 24 hour rule), as it did before */
  OWR.useEffect(() => {
    if (!i || side || owSaved) return;
    try {
      Promise.resolve(OWSB.rpc("ride_presence_touch")).then(() => {}, () => {});
    } catch {}
  }, [i]);
  const L = useOwLists(side || owSaved ? null : i),
    drv = useOwDriverSide(side || owSaved ? null : i, L);
  if (side || owSaved) return e.jsx("div", { "data-ow": "rides-start-go", className: "card ow-shimmer mt-3 h-[150px]" });
  const owBig = (o) =>
      e.jsxs(d, {
        to: l("oneride", o.to), "data-ow": o.ow, "data-vaia-target": o.va, onClick: () => owChoose(o.m),
        className: "ow-tap block w-full text-left transition active:scale-[.98]",
        style: { position: "relative", overflow: "hidden", borderRadius: 24, padding: "18px 18px 16px", minHeight: "clamp(132px,21vh,168px)", color: "#fff", textDecoration: "none", background: o.m === "rider" ? "linear-gradient(125deg,#0a5f58,#14a394)" : "linear-gradient(125deg,#241E19,#54483f)", boxShadow: "0 16px 28px -18px rgba(0,0,0,.55)" },
        children: [
          e.jsx("span", { className: "block font-black leading-tight", style: { fontSize: 22, overflowWrap: "anywhere" }, children: o.t }),
          e.jsx("span", { className: "mt-1 block font-semibold leading-snug", style: { fontSize: 14.5, color: "rgba(255,255,255,.94)", maxWidth: "19em", overflowWrap: "anywhere" }, children: o.p }),
          e.jsx("img", { src: o.img, alt: "", width: 128, height: 64, loading: "eager", onError: (x) => { x.currentTarget.style.display = "none"; }, style: { display: "block", width: 128, height: 64, objectFit: "contain", margin: "8px 0 0 auto", pointerEvents: "none" } }),
        ],
      }),
    owSmall = (o) =>
      e.jsxs(d, {
        to: l("oneride", o.to), "data-ow": o.ow, "data-vaia-target": o.va,
        className: "card ow-tap",
        style: { display: "flex", flexDirection: "column", gap: 4, minWidth: 0, minHeight: 112, textDecoration: "none", color: "inherit" },
        children: [
          e.jsx("span", { "aria-hidden": !0, style: { width: 44, height: 44, borderRadius: 14, display: "grid", placeItems: "center", background: "#0e8177", color: "#fff", marginBottom: 4 }, children: e.jsx("svg", { viewBox: "0 0 24 24", width: 25, height: 25, fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round", children: e.jsx("path", { d: o.ic }) }) }),
          e.jsx("span", { style: { fontSize: 15.5, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: o.t }),
          e.jsx("span", { style: { fontSize: 13, opacity: 0.78, lineHeight: 1.3, overflowWrap: "anywhere" }, children: o.p }),
        ],
      });
  const live = L.drv.filter((r) => owKind(r) === "active"),
    now = L.req.length
      ? { to: owOne(L.req, "/vehicle"), text: owReqTx(a, L.req.length), hot: !0 }
      : live.length
        ? { to: owOne(live, "/vehicle"), text: s(a, "You have a ride to drive.", "Tiene un viaje para conducir.") }
        : L.act.length
          ? { to: owOne(L.act, "/drivers"), text: owPaxTx(a, L) }
          : null,
    pick = (o) =>
      e.jsxs(d, {
        to: l("oneride", o.to),
        "data-ow": o.ow,
        "data-vaia-target": o.va,
        className: "ow-tap flex w-full items-center gap-4 rounded-[22px] px-5 text-left transition active:scale-[.98] " + (o.hi ? "btn-primary !justify-start" : "ow-edge border-2 bg-white/60 dark:bg-white/5"),
        style: { minHeight: "clamp(84px,15.5vh,136px)" },
        children: [
          e.jsx("span", { className: "grid h-10 w-10 shrink-0 place-items-center", children: o.ic === "bus" ? e.jsx("svg", { viewBox: "0 0 24 24", width: 34, height: 34, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: e.jsx("path", { d: "M4 6.5A2.5 2.5 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500V17H4V6.500ZM4 12h16M12 4v8M6.500 17v2.500M17.500 17v2.500M7.500 14.500h.01M16.500 14.500h.01M2.500 8.500v2.500M21.500 8.500v2.500" }) }) : e.jsx(b, { name: o.ic, size: 34 }) }),
          e.jsxs("span", {
            className: "min-w-0 flex-1 py-3",
            children: [e.jsx("span", { className: "block text-[20px] font-black leading-tight", children: o.t }), e.jsx("span", { className: "mt-1 block text-[13.5px] font-semibold leading-snug " + (o.hi ? "" : "opacity-70"), children: o.p })],
          }),
        ],
      });
  return e.jsxs("div", {
    "data-ow": "rides-start",
    className: "pb-10 lg:mx-auto lg:max-w-[560px]",
    children: [
      e.jsx(y, {}),
      e.jsx(k, { children: s(a, "How will you use OneRide?", "¿Cómo va a usar OneRide?") }),
      e.jsx("p", { "data-ow": "ride-ask-once", style: { margin: "2px 2px 0", fontSize: 14.5, lineHeight: 1.4, opacity: 0.8 }, children: s(a, "We ask one time. You can switch later.", "Se lo preguntamos una sola vez. Puede cambiar después.") }),
      e.jsx("div", { className: "mt-2", children: now ? e.jsx(OwNow, now) : e.jsx(OwRidesErr, { a, L }) }),
      e.jsxs("div", {
        style: { display: "grid", gap: 12, marginTop: "clamp(10px,2vh,18px)" },
        children: [
          owBig({ m: "rider", to: !i ? "/map" : "/rider", ow: "ride-find", va: "oneride-see-drivers", img: "/ow-car-suv_small-east-white-color1.webp", t: s(a, "I need a ride", "Necesito un viaje"), p: s(a, "Pick your driver and your car", "Elija su conductor y su carro") }),
          owBig({ m: "driver", to: "/vehicle", ow: "ride-drive", va: "oneride-add-car", img: "/ow-car-suv_large-east-black-color1.webp", t: s(a, "I drive", "Yo conduzco"), p: s(a, "You keep 80 percent of every ride", "Usted se queda con el 80 por ciento de cada viaje") }),
          e.jsxs("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,8.6em),1fr))", gap: 10 }, children: [
            owSmall({ to: "/friends", ow: "ride-invite", va: "oneride-affiliate", ic: "M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8zM12 8s1.5-4.5 4-3.5S15 8 12 8z", t: s(a, "Share with friends", "Compartir con amigos"), p: s(a, "20 rides, 20 dollars", "20 viajes, 20 dólares") }),
            owSmall({ to: "/tours", ow: "ride-tours", va: "oneride-tours", ic: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17H5zM5 11h14M8 17v2M16 17v2M8.5 14h.1M15.5 14h.1", t: s(a, "Buses and tours", "Buses y tours"), p: s(a, "Book a seat", "Reserve un puesto") }),
          ] }),
        ],
      }),
      e.jsxs("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 26, marginTop: 14 }, children: [
        e.jsxs("button", { type: "button", "data-ow": "ride-how-fold", "aria-expanded": how, "aria-controls": "ow-ride-how", onClick: () => setHow(!how), className: "ow-tap text-[15px] font-bold", style: { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 48 }, children: [s(a, "How a ride works", "Cómo funciona un viaje"), e.jsx("svg", { "aria-hidden": !0, width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "none", opacity: .65, transition: "transform .18s", transform: how ? "rotate(180deg)" : "none" }, children: e.jsx("path", { d: "M6 9l6 6 6-6" }) })] }),
        e.jsxs("button", { type: "button", "data-ow": "ride-film", onClick: () => { import("./Affiliate-str1.js").then((m) => m.film(a === "es" || a === "co" ? "es" : "en", (x, y) => s(a, x, y))).catch(() => {}); }, className: "ow-tap text-[15px] font-bold", style: { display: "inline-flex", alignItems: "center", gap: 7, minHeight: 48 }, children: [e.jsx("svg", { "aria-hidden": !0, width: 18, height: 18, viewBox: "0 0 24 24", fill: "currentColor", style: { flex: "none", opacity: .8 }, children: e.jsx("path", { d: "M8 5.5v13l10.5-6.5z" }) }), s(a, "Watch video", "Ver video")] }),
      ] }),
      how ? e.jsx("ol", {
        id: "ow-ride-how", className: "mt-2 px-1",
        style: { display: "grid", gap: "clamp(12px,2.6vh,24px)" },
        "data-ow": "ride-how",
        children: [
          s(a, "Choose a driver and send your stops, time and offer.", "Elija un conductor y envíe sus paradas, la hora y su oferta."),
          s(a, "The driver accepts or counters. You agree on the price before the ride.", "El conductor acepta o contraoferta. Ustedes acuerdan el precio antes del viaje."),
          s(a, "Your driver marks On the way, Arrived, Started and Completed, so you always know where things stand.", "Su conductor marca En camino, Llegué, Iniciado y Terminado, para que usted siempre sepa cómo va."),
        ].map((x, n) =>
          e.jsxs("li", {
            className: "flex items-start gap-3",
            children: [
              e.jsx("span", { className: "grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-black text-white dark:bg-brand-light dark:text-ink", children: n + 1 }),
              e.jsx("span", { className: "leading-snug", style: { fontSize: "clamp(14px,4.2vw,17px)", paddingTop: 1 }, children: x }),
            ],
          }, n),
        ),
      }) : null,
    ],
  });
}
/* B: the member's active and reserved rides, which had their place on the old start page */
function OwPaxRides({ lang: a, uid, L }) {
  const [, m] = w();
  OWR.useEffect(() => {
    m("rider");
  }, []);
  return e.jsxs("div", {
    "data-ow": "rides-passenger",
    children: [
      e.jsx(OwRidesErr, { a, L }),
      L.act.length > 0 && e.jsx(p, { title: s(a, "Active rides", "Viajes activos"), rows: L.act, lang: a, dataOw: "rides-active" }),
      L.resv.length > 0 && e.jsx(p, { title: s(a, "Reserved", "Reservados"), rows: L.resv, lang: a, dataOw: "rides-reserved" }),
    ],
  });
}
const OwHistLink = ({ lang: a }) =>
  e.jsx(d, { to: l("oneride", "/history"), "data-vaia-target": "oneride-history", "data-ow": "rides-see-history", className: OWLNK("mt-2"), children: s(a, "See ride history", "Ver historial de viajes") });
/* C: the top of the driver page. children(where) gets the city and away date, which belong to the driver profile. */
function OwDriverTop({ lang: a, userId: uid, un, car, dash, bare, children }) {
  const L = useOwLists(uid),
    [, m] = w();
  OWR.useEffect(() => {
    m("driver");
  }, []);
  return e.jsx("div", {
    "data-ow": "rides-driver",
    children: e.jsx(OwPresence, { lang: a, userId: uid, un, bare, dash: dash ? (x) => dash({ ...x, L, rst: e.jsxs(e.Fragment, { children: [e.jsx(OWDG, { lang: a }, "dg" + uid), e.jsx(OwRst, { lang: a, userId: uid }, "rst" + uid), e.jsx(OWCARD, { lang: a, dashed: !0, ok: !(un === "draft" || un === "review" || un === "wait") }, "or63card" + uid)] }) }) : null,
      pdm: car && un !== "draft" && un !== "review" && OWPDMUI(),
      mid: e.jsxs(e.Fragment, {
        children: [
          e.jsx(OWDG, { lang: a }, "dg" + uid),
          e.jsx(OwRst, { lang: a, userId: uid }, "rst" + uid),
          e.jsx(OwRidesErr, { a, L }),
          L.req.length > 0 && e.jsx(p, { title: s(a, "Requests for you", "Solicitudes para usted"), rows: L.req, lang: a, dataOw: "rides-requests" }),
          L.drv.length > 0 && e.jsx(p, { title: s(a, "Your drives", "Sus viajes como conductor"), rows: L.drv, lang: a, dataOw: "rides-drives" }),
        ],
      }),
      children: (where) => children(e.jsxs(e.Fragment, { children: [where] })),
    }, uid),
  });
}
/* life2: the driver sees why rides are paused and can send new car photos. Shows nothing unless the server says this driver is paused. */
let OWRSTNO = !1;
const OWRSTMSG = (a) => s(a, "Your rides are paused. The reason is below.", "Sus viajes están en pausa. El motivo está abajo.");
function OwRst({ lang: a, userId: uid }) {
  const R = OWR,
    [st, setSt] = R.useState(null),
    [open, setOpen] = R.useState(!1),
    [files, setFiles] = R.useState([]),
    [note, setNote] = R.useState(""),
    [busy, setBusy] = R.useState(!1),
    [err, setErr] = R.useState(null),
    lock = R.useRef(!1);
  const load = R.useCallback(async () => {
    if (OWRSTNO || !uid) return;
    try {
      const r = await OWSB.rpc("ride_restriction_mine");
      if (r && r.error) { OWRSTNO = !0; return; }
      setSt((r && r.data) || null);
    } catch {}
  }, [uid]);
  R.useEffect(() => { void load(); }, [load]);
  R.useEffect(() => { const f = () => void load(); window.addEventListener("ow-presence-saved", f); return () => window.removeEventListener("ow-presence-saved", f); }, [load]);
  if (!st || !st.restricted) return null;
  async function send() {
    if (lock.current || busy) return;
    if (files.length < 2 || files.length > 6) return setErr(s(a, "Choose 2 to 6 photos.", "Elija de 2 a 6 fotos."));
    if (files.some((f) => f.size > 10 * 1024 * 1024)) return setErr(s(a, "A photo is too big. Maximum 10 MB each.", "Una foto es muy grande. Máximo 10 MB cada una."));
    lock.current = !0; setBusy(!0); setErr(null);
    try {
      const paths = [], t0 = Date.now();
      for (let ix = 0; ix < files.length; ix++) {
        const f = files[ix], nm = String(f.name || "photo.jpg").replace(/[^A-Za-z0-9._-]/g, "_").slice(-40);
        const p = uid + "/fix-" + t0 + "-" + ix + "-" + nm;
        const up = await OWSB.storage.from("ride-driver-records").upload(p, f, { contentType: f.type || "image/jpeg", upsert: !1 });
        if (up.error) throw up.error;
        paths.push(p);
      }
      const r = await OWSB.rpc("ride_restriction_fix_submit", { p_paths: paths, p_note: note.trim() || null });
      if (r && r.error) throw r.error;
      if (r && r.data && r.data.ok === !1) throw new Error(r.data.reason || "no");
      setOpen(!1); setFiles([]); setNote(""); await load();
    } catch {
      setErr(s(a, "The photos did not send. Try again.", "Las fotos no se enviaron. Intente de nuevo."));
    } finally { lock.current = !1; setBusy(!1); }
  }
  const sent = st.status === "fix_submitted", std = st.kind === "standards", fix = !std || st.reason === "car",
    why = { background: s(a, "background check", "revisión de antecedentes"), license: s(a, "driver's license", "licencia de conducción"), car: s(a, "condition of the car", "estado del carro"), conduct: s(a, "treatment of passengers", "trato a los pasajeros"), documents: s(a, "documents", "documentos") }[st.reason] || s(a, "OneRide standards", "estándares de OneRide");
  return e.jsxs("section", {
    "data-ow": "driver-restricted", "data-state": sent ? "sent" : "active", role: "status",
    className: "card mt-3 min-w-0 !p-4", style: { borderColor: "rgba(245,158,11,.55)" },
    children: [
      e.jsx("h2", { className: "break-words text-[16px] font-extrabold", children: s(a, "Rides are paused", "Viajes en pausa") }),
      e.jsx("p", { className: "mt-1 break-words text-[13.5px] leading-relaxed opacity-80", children: std ? s(a, "Reason: ", "Motivo: ") + why + ". " + s(a, "To appeal, write to support@oneworldlabs.ai.", "Para apelar, escriba a support@oneworldlabs.ai.") : s(a, "Passengers rated your car clean 2 or lower {n} times in 30 days. You cannot go online until OneRide sees the car is fixed.", "Las personas que viajaron calificaron la limpieza de su carro con 2 o menos {n} veces en 30 días. No puede conectarse hasta que OneRide vea que el carro está arreglado.").replace("{n}", String(st.count || 5)) }),
      st.admin_note ? e.jsx("p", { "data-ow": "driver-restricted-note", className: "mt-2 break-words rounded-xl bg-black/5 px-3 py-2 text-[13px] font-semibold dark:bg-white/10", children: (std ? "" : s(a, "OneRide asks: ", "OneRide pide: ")) + st.admin_note }) : null,
      sent ? e.jsx("p", { "data-ow": "driver-restricted-sent", className: "mt-2 break-words text-[13.5px] font-bold", children: s(a, "Photos sent. OneRide is reviewing them.", "Fotos enviadas. OneRide las está revisando.") }) : null,
      fix && !sent && !open ? e.jsx("button", { type: "button", "data-ow": "driver-restricted-fix", onClick: () => { setErr(null); setOpen(!0); }, className: "btn-primary mt-3 min-h-[44px] w-full", children: s(a, "Show it's fixed", "Mostrar que está arreglado") }) : null,
      !sent && open ? e.jsxs("div", { "data-ow": "driver-restricted-form", className: "mt-3 space-y-2", children: [
        e.jsx("p", { className: "break-words text-[13px] font-bold", children: s(a, "Send 2 to 6 new photos of the car, inside and outside.", "Envíe de 2 a 6 fotos nuevas del carro, por dentro y por fuera.") }),
        e.jsx("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/heic", multiple: !0, "aria-label": s(a, "Car photos", "Fotos del carro"), onChange: (ev) => setFiles(Array.from(ev.target.files || []).slice(0, 6)), className: "block w-full min-w-0 text-[13px]" }),
        files.length ? e.jsx("p", { className: "text-[12.5px] opacity-70", children: s(a, "{n} photos chosen", "{n} fotos elegidas").replace("{n}", String(files.length)) }) : null,
        e.jsx("input", { type: "text", value: note, maxLength: 400, onChange: (ev) => setNote(ev.target.value), "aria-label": s(a, "What you fixed", "Qué arregló"), placeholder: s(a, "What you fixed", "Qué arregló"), className: "ow-field min-h-[44px] w-full min-w-0 rounded-xl px-3 text-[14px]" }),
        e.jsx("button", { type: "button", "data-ow": "driver-restricted-send", disabled: busy || files.length < 2, onClick: () => void send(), className: "btn-primary min-h-[44px] w-full disabled:opacity-50", children: busy ? s(a, "Sending…", "Enviando…") : s(a, "Send photos", "Enviar fotos") }),
      ] }) : null,
      err ? e.jsx("p", { role: "alert", className: "mt-2 break-words text-[13px] font-bold text-rose-600 dark:text-rose-300", children: err }) : null,
    ],
  });
}

/* the city people know it by: "Medellín, Antioquia, Colombia" is saved as "Medellín", like every driver card shows it */
const OWCT = (x) => String(x || "").split(",")[0].trim();
function OwPresence({ lang: a, userId: uid, un, pdm, mid, dash, bare, children }) {
  const R = OWR,
    [more, setMore] = R.useState(!1),
    [ld, setLd] = R.useState("load"),
    [city, setCity] = R.useState(""),
    [on, setOn] = R.useState(!0),
    [prof, setProf] = R.useState(""),
    [sv, setSv] = R.useState(""),
    [ed, setEd] = R.useState(!1),
    [busy, setBusy] = R.useState(!1),
    [msg, setMsg] = R.useState(null),
    [err, setErr0] = R.useState(null),
    [errAt, setErrAt] = R.useState("where"),
    [okAt, setOkAt] = R.useState("where"),
    [none, setNone] = R.useState(!1),
    atR = R.useRef("where"),
    cityR = R.useRef(null),
    setErr = (v, at) => {
      (setErrAt(at || atR.current), setErr0(v));
    },
    [n, setN] = R.useState(0),
    [auto, setAuto] = R.useState(!1),
    touched = R.useRef({}),
    cur = R.useRef({}),
    lock = R.useRef(!1),
    seq = R.useRef(0),
    tm = R.useRef(0);
  R.useEffect(() => {
    if (!uid) return;
    const my = ++seq.current;
    let live = !0;
    setLd("load");
    try {
      Promise.resolve(OWSB.rpc("ride_presence_touch")).then(() => {}, () => {});
    } catch {}
    Promise.resolve(
      OWSB.from("ride_driver_presence")
        .select("city, online, away_until, auto_off_at")
        .eq("driver_id", uid)
        .maybeSingle(),
    )
      .then((r) => {
        if (!live || my !== seq.current) return;
        if (r && r.error) {
          setLd("err");
          return;
        }
        const d = r && r.data;
        setNone(!d);
        if (d) {
          setAuto(!!d.auto_off_at && d.online === !1);
          (touched.current.city || setCity(d.city || ""),
            touched.current.on || setOn(d.online !== !1),
            setSv((d.city || "").trim()));
        }
        setLd("ok");
      })
      .catch(() => {
        live && my === seq.current && setLd("err");
      });
    return () => {
      live = !1;
    };
  }, [uid, n]);
  /* appr1: the approval ended while this page is open (permission withdrawn, started over). The server already took them offline: show it. */
  const wasUn = R.useRef(void 0);
  R.useEffect(() => { const w = wasUn.current; wasUn.current = un || null; if (w === null && un) { touched.current.on = !1; setN((x) => x + 1); } }, [un]);
  /* drv3: the city chosen at sign-up, offered for one-tap confirmation */
  R.useEffect(() => {
    if (!uid) return;
    let live = !0;
    Promise.resolve(OWSB.from("profiles").select("location").eq("id", uid).maybeSingle()).then((r) => {
      live && r && !r.error && r.data && setProf(String(r.data.location || "").trim());
    }, () => {});
    return () => {
      live = !1;
    };
  }, [uid]);
  /* or1: signed. The red line that sent him to the rules has done its job. */
  R.useEffect(() => { const f = () => setErr(null); window.addEventListener("ow-driver-rules-signed", f); return () => window.removeEventListener("ow-driver-rules-signed", f); }, []);
  R.useEffect(() => () => clearTimeout(tm.current), []);
  const today = (() => {
    const d = new Date();
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  })();
  cur.current = { city, on };
  const on0 = on && !none,
    off = (un === "draft" || un === "review") && !on0; /* application not in yet. Whoever is online can always go offline. */
  const mark = (k) => {
    ((touched.current[k] = !0), setMsg(null), setErr(null));
  };
  async function save(pick) {
    if (lock.current || busy) return;
    if (typeof pick === "string") (setCity(pick), (cur.current.city = pick));
    ((atR.current = "where"), setOkAt("where"));
    setMsg(null);
    const c = OWCT(typeof pick === "string" ? pick : city),
      onv = off ? !1 : !!on;
    if ((on || off) && !c)
      return setErr(
        s(
          a,
          "Enter the city where you drive.",
          "Escriba la ciudad donde conduce.",
        ),
      );
    ((lock.current = !0), setBusy(!0), setErr(null));
    try {
      const r = await OWSB.rpc("ride_presence_set", {
        p_city: c || null,
        p_online: onv,
        p_away_until: null,
      });
      if (r && r.error) throw r.error;
      setAuto(!1);
      setNone(!1);
      setOn(onv);
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      {
        const k = cur.current,
          same =
            OWCT(k.city) === c && !!k.on === !!on;
        (setSv(c), same && (setEd(!1), setCity(c)));
        (setMsg(same ? !0 : "stale"),
          clearTimeout(tm.current),
          same && (tm.current = setTimeout(() => setMsg(null), 4e3)));
      }
    } catch (bgx) {
      /* pen1 (Lee, 24 Dec 2026): an approved driver signs the driver rules before going online; the refusal opens them */
      if (bgx && /driver_rules_required/.test(String(bgx.message || ""))) { try { window.dispatchEvent(new Event("ow-driver-rules")); } catch {} return setErr(s(a, "Read and sign the driver rules first.", "Primero lea y firme las reglas del conductor.")); }
      if (bgx && /driver_restricted/.test(String(bgx.message || ""))) return setErr(OWRSTMSG(a));
      if (bgx && /application_required/.test(String(bgx.message || ""))) return setErr(s(a, "You can go online once we approve your driver profile.", "Podrá conectarse cuando aprobemos su perfil de conductor."));
      if (bgx && /licence_expired/.test(String(bgx.message || ""))) return setErr(s(a, "Your license has expired. Send the new one below.", "Su licencia venció. Envíe la nueva abajo."));
      if (bgx && /background_check_required/.test(String(bgx.message || ""))) {
        return setErr(
          s(
            a,
            "Not approved yet. Send your police record in My car and wait for approval before going online.",
            "Aún no está aprobado. Envíe sus antecedentes judiciales en Mi carro y espere la aprobación para conectarse.",
          ),
        );
      }
      setErr(
        s(
          a,
          "That did not save. Try again.",
          "No se guardó. Intente de nuevo.",
        ),
      );
    } finally {
      ((lock.current = !1), setBusy(!1));
    }
  }
  async function flip(nx) {
    if (lock.current || busy || (off && nx)) return;
    ((atR.current = "on"), setOkAt("on"));
    const c = OWCT(city) || OWCT(prof);
    if (nx && !c) {
      mark("on");
      return setErr(s(a, "Enter the city where you drive, then go online.", "Escriba la ciudad donde conduce y luego conéctese."), "both");
    }
    (mark("on"), setOn(nx), (lock.current = !0), setBusy(!0), setErr(null), setMsg(null));
    try {
      const r = await OWSB.rpc("ride_presence_set", { p_city: c || null, p_online: !!nx, p_away_until: null });
      if (r && r.error) throw r.error;
      setAuto(!1);
      setNone(!1);
      c && (setSv(c), ed || setCity(c));
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      (setMsg(!0), clearTimeout(tm.current), (tm.current = setTimeout(() => setMsg(null), 4e3)));
    } catch (bgx) {
      setOn(!nx);
      /* pen1 (Lee, 24 Dec 2026): an approved driver signs the driver rules before going online; the refusal opens them */
      if (bgx && /driver_rules_required/.test(String(bgx.message || ""))) { try { window.dispatchEvent(new Event("ow-driver-rules")); } catch {} return setErr(s(a, "Read and sign the driver rules first.", "Primero lea y firme las reglas del conductor.")); }
      if (bgx && /driver_restricted/.test(String(bgx.message || ""))) return setErr(OWRSTMSG(a));
      if (bgx && /application_required/.test(String(bgx.message || ""))) return setErr(s(a, "You can go online once we approve your driver profile.", "Podrá conectarse cuando aprobemos su perfil de conductor."));
      if (bgx && /licence_expired/.test(String(bgx.message || ""))) return setErr(s(a, "Your license has expired. Send the new one below.", "Su licencia venció. Envíe la nueva abajo."));
      if (bgx && /background_check_required/.test(String(bgx.message || "")))
        return setErr(s(a, "Not approved yet. Send your police record in My car and wait for approval before going online.", "Aún no está aprobado. Envíe sus antecedentes judiciales en Mi carro y espere la aprobación para conectarse."));
      setErr(s(a, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    } finally {
      ((lock.current = !1), setBusy(!1));
    }
  }
  const eP = (at) =>
      err && (errAt === at || errAt === "both")
        ? e.jsx("p", { role: "alert", "data-ow": "presence-error", className: "mt-2 text-[13px] font-semibold text-red-600 dark:text-red-400", children: err })
        : null,
    okP = (at) =>
      msg === !0 && okAt === at
        ? e.jsx("p", { role: "status", "data-ow": "presence-saved", className: "mt-2 text-[13px] font-bold text-teal-deep dark:text-teal", children: s(a, "Saved ✓", "Guardado ✓") })
        : null,
    wait = ld === "load" || un === "wait",
    needCity = !wait && ld !== "err" && !off && !on0 && !city.trim() && !prof,
    shown = on0; /* never saved before: not online yet, whatever the form starts with */
  const OWWHERE = e.jsxs("section", {
            "data-ow": "driver-presence-card",
            ref: cityR,
            tabIndex: -1,
            style: { outline: "none", scrollMarginTop: 96 },
            children: [
              e.jsxs("div", {
                className: "card mt-4 !p-4",
                "aria-busy": wait,
                children: [
              e.jsx("h3", { className: "text-[16px] font-extrabold leading-tight", children: s(a, "Main city where you drive", "Ciudad principal donde conduce") }),
              wait
                ? e.jsx("p", { className: "mt-2 text-[14px] opacity-60", children: "\u00a0" })
                : ed || (!sv && !prof)
                  ? e.jsxs("div", { "data-ow": "presence-city", className: "mt-3", children: [
                      e.jsx(OWCITY, { value: city, placeholder: s(a, "Start typing a city", "Escriba una ciudad"), onChange: (q) => (mark("city"), setCity(q)) }),
                      e.jsxs("div", { className: "mt-3 flex gap-2", children: [
                        sv || prof ? e.jsx("button", { type: "button", "data-ow": "presence-city-cancel", disabled: busy, onClick: () => (setErr(null), setEd(!1), setCity(sv)), className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border text-[14.5px] font-bold", children: s(a, "Cancel", "Cancelar") }) : null,
                        e.jsx("button", { type: "button", "data-ow": "presence-save", disabled: busy, onClick: () => void save(), className: "btn-primary min-h-[44px] flex-1 disabled:opacity-50", children: busy ? s(a, "Saving…", "Guardando…") : s(a, "Save city", "Guardar ciudad") }),
                      ] }),
                    ] })
                  : sv
                    ? e.jsxs("div", { "data-ow": "presence-city-saved", className: "mt-1 flex items-center justify-between gap-3", children: [
                        e.jsx("p", { className: "min-w-0 text-[17px] font-bold", children: sv }),
                        e.jsx("button", { type: "button", "data-ow": "presence-city-change", onClick: () => (setCity(""), setEd(!0)), className: "ow-tap ow-edge min-h-[44px] shrink-0 rounded-xl border px-4 text-[14px] font-bold", children: s(a, "Change", "Cambiar") }),
                      ] })
                    : e.jsxs("div", { "data-ow": "presence-city-ask", children: [
                        e.jsxs("p", { className: "mt-1.5 text-[14px] leading-snug", children: [s(a, "You chose ", "Al registrarse eligió "), e.jsx("b", { children: prof }), s(a, " when you signed up. Is this where you drive most?", ". ¿Es donde más conduce?")] }),
                        e.jsxs("div", { className: "mt-3 flex gap-2", children: [
                          e.jsx("button", { type: "button", "data-ow": "presence-city-change", disabled: busy, onClick: () => (setCity(""), setEd(!0)), className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border text-[14.5px] font-bold", children: s(a, "Change", "Cambiar") }),
                          e.jsx("button", { type: "button", "data-ow": "presence-city-yes", disabled: busy, onClick: () => void save(prof), className: "btn-primary min-h-[44px] flex-1 disabled:opacity-50", children: busy ? s(a, "Saving…", "Guardando…") : s(a, "Yes", "Sí") }),
                        ] }),
                      ] }),
              eP("where"),
              okP("where"),
              msg === "stale" &&
                e.jsx("p", {
                  role: "status",
                  "data-ow": "presence-stale",
                  className: "text-[13px] font-semibold opacity-80",
                  children: s(
                    a,
                    "That saved your earlier entry. You changed it since. Tap Save again.",
                    "Se guardó su entrada anterior. Usted la cambió después. Toque Guardar de nuevo.",
                  ),
                }),
                ],
              }),
              uid && e.jsx(OwEnglish, { lang: a }),
            ],
          });
  const owWhere = (f) => f(ld === "err"
        ? null
        : OWWHERE);
  if (bare && ld !== "err") return children ? children(null) : null; if (dash && ld !== "err") return dash({
      on: shown && !wait,
      wait,
      sw: e.jsx("button", { type: "button", role: "switch", "data-ow": "presence-online", "aria-checked": shown, "aria-label": s(a, "Online", "En línea"), disabled: busy || wait || off, onClick: () => flip(!shown), style: { position: "relative", flex: "0 0 auto", width: 68, height: 48, padding: 0, border: 0, background: "transparent", opacity: wait || off ? 0.4 : 1 }, children: e.jsx("span", { style: { position: "absolute", top: 5, left: 2, width: 64, height: 38, borderRadius: 999, background: shown && !wait ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" }, children: e.jsx("span", { style: { position: "absolute", top: 3, left: shown && !wait ? 29 : 3, width: 32, height: 32, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.35)", transition: "left .15s" } }) }) }),
      alerts: e.jsxs(e.Fragment, { children: [auto && !off && !shown ? e.jsx("p", { role: "alert", "data-ow": "presence-auto-off", className: "text-[14px] font-bold leading-snug", style: { padding: "2px 2px 6px" }, children: s(a, "You were set to offline. Turn it on to get rides again.", "Quedó desconectado. Actívelo para recibir viajes de nuevo.") }) : null, eP("on")] }),
      more: e.jsxs(e.Fragment, { children: [e.jsx(OwRideAlerts, { lang: a }), pdm && e.jsx(OWR.Suspense, { fallback: null, children: e.jsx(OwPdmConsent, { lang: a, userId: uid, info: OWINFO }) })] }),
      where: owWhere((w) => w),
      cal: e.jsx(OWCALB, { lang: a }),
    });
  return e.jsxs(e.Fragment, {
    children: [
      /* or62: Android 1.3.8, approved drivers, asked once: allow the ride request card on top of other apps */
      e.jsx(OWCARD, { lang: a, ok: !(un === "draft" || un === "review" || un === "wait") }),
      /* fix1 (Lee): nobody can go online with an application, so the switch waits for the approval */
      (un === "draft" || un === "review" || un === "wait") && ld !== "err" ? null : e.jsxs("section", {
        "data-ow": "driver-online-card",
        className: "card mt-3 !p-4",
        "aria-busy": wait,
        style: !wait && ld !== "err" && shown ? { boxShadow: "inset 0 0 0 2px var(--teal,#15C2B2)" } : void 0,
        children: [
          ld === "err"
            ? e.jsxs("div", {
            role: "alert",
            "data-ow": "presence-load-error",
            className: "mt-3",
            children: [
              e.jsx("p", {
                className: "text-[13px] font-bold",
                children: s(
                  a,
                  "We could not load your settings.",
                  "No pudimos cargar sus ajustes.",
                ),
              }),
              e.jsx("button", {
                type: "button",
                onClick: () => setN((x) => x + 1),
                className:
                  "ow-tap ow-edge mt-2 rounded-xl border px-4 py-2 text-[13.5px] font-bold",
                children: s(a, "Try again", "Intentar de nuevo"),
              }),
            ],
          })
            : e.jsxs(e.Fragment, {
                children: [
              auto && !off &&
                e.jsxs("div", {
                  role: "alert",
                  "data-ow": "presence-auto-off",
                  className: "rounded-2xl border-2 p-3",
                  style: { borderColor: "rgba(245,158,11,.6)", background: "rgba(245,158,11,.1)" },
                  children: [
                    e.jsxs("p", { className: "text-[13.5px] leading-snug", children: [e.jsx("span", { className: "block font-bold", children: s(a, "You were set to offline.", "Quedó desconectado.") }), e.jsx("span", { className: "block", children: s(a, "Tap to go back online.", "Toque para volver a conectarse.") })] }),
                    e.jsx("button", { type: "button", "data-ow": "presence-back-online", disabled: busy, onClick: () => flip(!0), className: "btn-primary mt-2 block w-full text-center", children: s(a, "Go online", "Conectarme") }),
                  ],
                }),
                  e.jsxs("div", {
                    "data-ow": "presence-online-row",
                    style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, minHeight: 60 },
                    children: [
                      e.jsxs(!wait && shown ? "button" : "span", {
                        ...(!wait && shown ? { type: "button", "data-ow": "online-fold", "aria-expanded": more, "aria-controls": "ow-online-more", onClick: () => setMore(!more) } : {}),
                        style: { minWidth: 0, flex: "1 1 auto", textAlign: "left", minHeight: 60 },
                        children: [
                          e.jsxs("span", { className: "text-[22px] font-extrabold leading-tight", style: { display: "flex", alignItems: "center", gap: 8 }, children: [e.jsx("span", { "data-ow": "presence-state", children: wait ? s(a, "Checking…", "Revisando…") : shown ? s(a, "Online", "En línea") : s(a, "Offline", "Desconectado") }), !wait && shown ? e.jsx("svg", { "aria-hidden": !0, width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "none", opacity: .65, transition: "transform .18s", transform: more ? "rotate(180deg)" : "none" }, children: e.jsx("path", { d: "M6 9l6 6 6-6" }) }) : null] }),
                          e.jsx("span", { className: "mt-1 block text-[13.5px] leading-snug opacity-75", "data-ow": "presence-line", children: wait ? "\u00a0" : off ? un === "review" ? s(a, "You can go online as soon as we approve you.", "Podrá conectarse cuando lo aprobemos.") : s(a, "Not available yet. Finish your driver application below, then you can go online.", "Aún no disponible. Termine su solicitud de conductor abajo y luego podrá conectarse.") : none ? s(a, "Turn this on when you are ready to drive.", "Actívelo cuando esté listo para conducir.") : on ? s(a, "Passengers can see you and ask you for rides.", "Los pasajeros pueden verlo y pedirle viajes.") : s(a, "Passengers can't see you.", "Los pasajeros no lo ven.") }),
                        ],
                      }),
                      e.jsx("button", {
                        type: "button",
                        role: "switch",
                        "data-ow": "presence-online",
                        "aria-checked": shown,
                        "aria-label": s(a, "Online", "En línea"),
                        disabled: busy || wait || off,
                        "data-off": off ? "1" : void 0,
                        onClick: () => flip(!shown),
                        style: { position: "relative", flex: "0 0 auto", width: 64, height: 48, padding: 0, border: 0, background: "transparent", cursor: off ? "not-allowed" : "pointer", opacity: wait || off ? 0.4 : 1 },
                        children: e.jsx("span", {
                          style: { position: "absolute", top: 6, left: 2, width: 60, height: 36, borderRadius: 999, background: shown && !wait ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
                          children: e.jsx("span", { style: { position: "absolute", top: 3, left: shown && !wait ? 27 : 3, width: 30, height: 30, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }),
                        }),
                      }),
                    ],
                  }),
                  /* drv5: the map switch belongs to being online and appears only then */
                  !wait && shown && e.jsxs("div", { id: "ow-online-more", "data-ow": "online-more", "data-open": more ? "1" : "0", children: [e.jsx("style", { children: '[data-ow="online-more"][data-open="0"]:not(:has([role="alert"])){display:none}' }), e.jsx(OwRideAlerts, { lang: a }), pdm && e.jsx(OWR.Suspense, { fallback: null, children: e.jsx(OwPdmConsent, { lang: a, userId: uid, info: OWINFO }) })] }),
                  eP("on"),
                  okP("on"),
                  needCity &&
                    e.jsx("button", {
                      type: "button",
                      "data-ow": "presence-go-city",
                      onClick: () => {
                        const q = cityR.current;
                        q && (q.scrollIntoView({ block: "center" }), q.focus({ preventScroll: !0 }));
                      },
                      className: OWLNK("text-teal-deep dark:text-teal"),
                      children: s(a, "Add your city", "Agregar su ciudad"),
                    }),
                ],
              }),
        ],
      }),
      !off && uid && e.jsx(OWCALB, { lang: a }),
      mid,
      owWhere(children),
    ],
  });
}
function p({ title: a, rows: i, lang: n, dataOw: owDo }) {
  const m = S();
  return e.jsxs("section", {
    className: "mt-4",
    "data-ow": owDo || void 0,
    children: [
      e.jsx(y, {}),
      e.jsx("h2", {
        className:
          "px-1 text-[13px] font-extrabold uppercase tracking-wide opacity-60",
        children: a,
      }),
      e.jsx("div", {
        className: "mt-2 space-y-2",
        children: i.map((t) => {
          const o = new Date(t.pickup_at).toLocaleString(
              n === "en" ? "en" : n === "co" ? "es-CO" : n,
              {
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              },
            ),
            OWm = OWMM(t),
            OWch = owChip(t, n),
            OWu = OWm.unavailable && OWm.needsMoney,
            c = OWu
              ? null
              : t.status === "cancelled"
                ? null
                : (t.driver_amount ?? t.agreed_amount ?? t.offer_amount);
          return e.jsxs(
            d,
            {
              to: l("oneride", `/r/${t.id}`),
              className: "card ow-tap block !p-3",
              children: [
                e.jsxs("div", {
                  className: "flex items-center justify-between gap-3",
                  children: [
                    e.jsx(OWMQ, {
                      d: "ride-row-title",
                      k: t.id,
                      s: { minWidth: 0, flex: "1 1 0%", fontSize: 14, fontWeight: 700 },
                      c: t.pickup.label + " → " + t.dropoff.label,
                    }),
                    e.jsx("span", {
                        "data-ow": "ride-chip",
                        className:
                          "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide " +
                          (OWch.c === "pending"
                            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                            : OWch.c === "reserved"
                              ? "bg-ink/10 text-ink dark:bg-white/15 dark:text-white"
                              : "bg-teal/15 text-teal-deep dark:text-teal"),
                        children: OWch.t,
                      }),
                  ],
                }),
                e.jsxs("p", {
                  className: "mt-0.5 text-[12.5px] opacity-65",
                  children: [
                    o,
                    OWu
                      ? " · " +
                        s(n, "Amount unavailable", "Monto no disponible")
                      : c != null
                        ? ` · ${m(c, t.currency)}`
                        : "",
                  ],
                }),
                t.status === "open" || t.status === "booked" || t.status === "in_progress"
                  ? e.jsx(OWPAXF, { id: t.id, status: t.status, lang: n, block: true })
                  : null,
                t.status === "open"
                  ? e.jsx(OWMISSF, { id: t.id, lang: n, block: true })
                  : null,
              ],
            },
            t.id,
          );
        }),
      }),
    ],
  });
}
export { q as default, p as OwRideRows, useOwLists, OwPaxRides, OwHistLink, OwDriverTop };
