import {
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
} from "./index-DpAwH6VP.js";
import { u as S } from "./RideMoney-BpICNL92.js";
import { OWMq as OWMQ } from "./OwMarquee-map2.js";
import { g as M, m as C, i as j, owMM as OWMM } from "./data-i6rylKAl.js";
import { a as OWSEG } from "./FormKit-CdaQpvDx.js";
import "./MoneyInput-D-s1-2zy.js";
import "./MoneyHint-B3ORNHdt.js";
import { pdmUi as OWPDMUI } from "./pdmFlag-pdm4.js";
import { OwPaxFor as OWPAXF } from "./Pax-pax2.js";
import { OwMissedFor as OWMISSF } from "./Alert3Kit-alert3.js";
import { OwDate as OWD, OwCarStatus as OWCS, owToday as OWTD } from "./OwCarKit-ux3.js";
const OwPdmConsent = OWR.lazy(() =>
  import("./PickDriverMap-home2.js").then(
    (m) => ({ default: m.PdmDriverConsent }),
    () => ({ default: () => null }),
  ),
);
const OwSeatsPrompt = OWR.lazy(() =>
  import("./OwSeats-home2.js").then(
    (m) => ({ default: m.OwSeatsBox }),
    () => ({ default: () => null }),
  ),
);
const OWNOWMS = 3 * 36e5;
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
/* home2: one page, two sides. A passenger sees passenger things, a driver sees driver things.
   The switch shows only to somebody who has a driver side; whatever is waiting on the other side is always named. */
function OwSides({ a, n, wait, line, hot, onPick }) {
  const lab = (v, t) =>
    e.jsxs("span", {
      className: "inline-flex items-center justify-center gap-2",
      style: { minHeight: 24 },
      children: [
        t,
        wait && v !== n
          ? e.jsx("span", {
              "data-ow": "side-count",
              "aria-label": s(a, "{n} waiting", "{n} en espera").replace("{n}", String(wait)),
              className: "grid place-items-center rounded-full text-[11.5px] font-extrabold text-white",
              style: { background: hot ? "#dc2626" : "#0f766e", minWidth: 20, height: 20, padding: "0 6px" },
              children: wait > 9 ? "9+" : wait,
            })
          : null,
      ],
    });
  return e.jsxs("div", {
    className: "mt-2",
    "data-ow": "ride-side",
    "data-side": n === "driver" ? "driver" : "passenger",
    children: [
      e.jsx(OWSEG, {
        value: n,
        onChange: onPick,
        options: [
          { value: "rider", label: lab("rider", s(a, "Passenger", "Pasajero")) },
          { value: "driver", label: lab("driver", s(a, "Driver", "Conductor")) },
        ],
      }),
      line
        ? e.jsxs("button", {
            type: "button",
            "data-ow": "side-waiting",
            onClick: () => onPick(n === "driver" ? "rider" : "driver"),
            className: "ow-tap mt-2 flex w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-[13.5px] font-bold",
            style: { minHeight: 44, background: hot ? "rgba(220,38,38,.1)" : "rgba(20,184,166,.14)" },
            children: [
              e.jsx("span", { className: "min-w-0 py-2 leading-snug", children: line }),
              e.jsx("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, className: "shrink-0", children: e.jsx("path", { d: "M9 5l7 7-7 7" }) }),
            ],
          })
        : null,
    ],
  });
}
/* which side a link asks for: /rides?side=driver or ?side=passenger, or the side of the ride that was just open */
let OWHNT = { v: null, t: 0 }; /* the page can mount twice while the app starts: the same answer for a few seconds */
function owSideHint() {
  let v = null;
  try {
    v = new URLSearchParams(location.search).get("side");
  } catch {}
  if (v !== "driver" && v !== "passenger" && v !== "rider") {
    try {
      v = sessionStorage.getItem("ow-ride-side");
      sessionStorage.removeItem("ow-ride-side");
    } catch {}
    if (v) OWHNT = { v, t: Date.now() };
    else if (Date.now() - OWHNT.t < 8000) v = OWHNT.v;
  }
  return v === "driver" ? "driver" : v === "passenger" || v === "rider" ? "rider" : null;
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
function q() {
  const { lang: a } = v(),
    { userId: i } = N(),
    [n0, m] = w(),
    t = g(async () => (i ? M(i) : null), [i]),
    [OWRD, owRdAgain] = useOwRides(i),
    o = OWRD.v,
    [owHint, owSetHint] = OWR.useState(owSideHint),
    owAuto = OWR.useRef({ u: null, v: null }),
    [owBump, owSetB] = OWR.useState(0),
    [OWCX, owSetCx] = OWR.useState({ u: null, s: "load", v: null }),
    owCxSeq = OWR.useRef(0),
    owCxUid = OWR.useRef(null),
    owCxRead = OWR.useCallback(
      (uid, soft) => {
        if (!uid) return;
        const my = ++owCxSeq.current;
        Promise.race([
          M(uid),
          new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 12000)),
        ]).then(
          (v) => {
            if (my !== owCxSeq.current || owCxUid.current !== uid) return;
            owSetCx(v ? { u: uid, s: "found", v } : { u: uid, s: "empty", v: null });
          },
          () => {
            if (my !== owCxSeq.current || owCxUid.current !== uid) return;
            /* existence and availability are separate: a settled answer (found OR empty) for this owner survives a failed refresh.
               Only an owner with no settled answer yet is "err", and only then may the legacy read stand in. */
            owSetCx((p) =>
              p.u === uid && (p.s === "found" || p.s === "empty")
                ? { u: uid, s: p.s, v: p.v, stale: !0 }
                : { u: uid, s: "err", v: null },
            );
          },
        );
      },
      [],
    ),
    owCxSync = OWR.useEffect(() => {
      owCxUid.current = i || null;
      owCxSeq.current++;
      owSetCx({ u: i || null, s: "load", v: null });
      if (!i) return;
      owCxRead(i);
      const go = () => {
        if (document.visibilityState === "visible") owCxRead(i, !0);
      };
      document.addEventListener("visibilitychange", go);
      window.addEventListener("focus", go);
      return () => {
        owCxUid.current = null;
        owCxSeq.current++;
        document.removeEventListener("visibilitychange", go);
        window.removeEventListener("focus", go);
      };
    }, [i, owCxRead]),
    OWK = i ? "oneride-mode-chosen:" + i : null,
    OWV = (() => {
      try {
        const v = OWK && localStorage.getItem(OWK);
        return v === "driver" || v === "rider" ? v : null;
      } catch {
        return null;
      }
    })(),
    owCar = OWCX.u === i && (OWCX.s === "found" || OWCX.s === "empty") ? OWCX.v : t,
    c = ((o == null ? void 0 : o.forMe) ?? []).filter(
      (r) =>
        r.status === "open" && !j(r) && ["sent", "quoted"].includes(r.myState),
    ),
    owAsk = ((o == null ? void 0 : o.asked) ?? []).filter(
      (r) => !j(r) && owKind(r) !== null,
    ),
    owByTime = (a, b) =>
      new Date(a.pickup_at).getTime() - new Date(b.pickup_at).getTime(),
    owActive = owAsk.filter((r) => owKind(r) === "active").sort(owByTime),
    owResv = owAsk.filter((r) => owKind(r) === "reserved").sort(owByTime),
    x = ((o == null ? void 0 : o.forMe) ?? []).filter(
      (r) =>
        r.myState === "won" &&
        (r.status === "booked" || r.status === "in_progress"),
    ),
    owNoCar = OWCX.u === i && OWCX.s === "empty",
    owStart = useOwStarted(i, owNoCar),
    owHasDrv = !!i && (!!owCar || OWV === "driver" || owHint === "driver" || c.length > 0 || x.length > 0 || owStart === !0),
    owPaxLive = owActive.length > 0,
    owCarSet = OWCX.u === i && OWCX.s !== "load",
    owSettled = !i || (owCarSet && OWRD.s !== "load" && (!owNoCar || owStart !== null)),
    owPick = (() => {
      if (!i) return "rider";
      if (owHint) return owHint;
      if (OWV) return OWV;
      if (owAuto.current.u === i) return owAuto.current.v;
      return owHasDrv && !owPaxLive ? "driver" : "rider";
    })(),
    owReady = !i || !!owHint || !!OWV || owSettled || owAuto.current.u === i,
    owLatch = OWR.useEffect(() => {
      if (i && owSettled && !OWV && !owHint && owAuto.current.u !== i) owAuto.current = { u: i, v: owPick };
    }),
    n = owHasDrv ? owPick : "rider",
    owSync = OWR.useEffect(() => {
      if (!i) return;
      try {
        localStorage.removeItem("oneride-mode-chosen");
      } catch {}
      owReady && n !== n0 && m(n);
    }, [i, n, n0, owReady]),
    owGo = (nx) => {
      if (nx === n) return;
      try {
        OWK && localStorage.setItem(OWK, nx);
      } catch {}
      ((OWHNT = { v: null, t: 0 }), owSetHint(null), owSetB((z) => z + 1), m(nx));
    },
    owWait = !owHasDrv ? 0 : n === "driver" ? owActive.length + owResv.length : c.length + x.length,
    owLine = !owWait
      ? null
      : n === "driver"
        ? owActive.some((r) => r.status !== "open")
          ? s(a, "You have an active ride as a passenger.", "Tiene un viaje activo como pasajero.")
          : owActive.length
            ? s(a, "Your ride request as a passenger is still open.", "Su solicitud como pasajero sigue abierta.")
            : s(a, "You have a reserved ride as a passenger.", "Tiene un viaje reservado como pasajero.")
        : c.length
          ? c.length === 1
            ? s(a, "1 ride request is waiting for your answer.", "1 solicitud de viaje espera su respuesta.")
            : s(a, "{n} ride requests are waiting for your answer.", "{n} solicitudes de viaje esperan su respuesta.").replace("{n}", String(c.length))
          : s(a, "You have a ride to drive.", "Tiene un viaje para conducir."),
    owHist =
      i &&
      e.jsx(d, {
        to: l("oneride", "/history"),
        "data-vaia-target": "oneride-history",
        "data-ow": "rides-see-history",
        className: "ow-tap mt-2 flex min-h-11 w-fit items-center justify-start px-1 text-left text-[13.5px] font-bold underline underline-offset-4",
        children: s(a, "See ride history", "Ver historial de viajes"),
      }),
    f = [
      s(
        a,
        "You ask a driver, with your stops and time.",
        "Usted le pide a un conductor, con sus paradas y la hora.",
      ),
      s(
        a,
        "You pick a driver and send a suggested offer. The driver can accept or counter.",
        "Usted elige un conductor y envía una oferta sugerida. El conductor puede aceptarla o contraofertar.",
      ),
      s(
        a,
        "You accept it, and the ride is a contract.",
        "Usted lo acepta y el viaje queda como contrato.",
      ),
      s(
        a,
        "Your driver marks On the way and Arrived, then starts the ride once you're in the car.",
        "Su conductor marca En camino y Llegué, y luego inicia el viaje cuando usted esté en el carro.",
      ),
      s(
        a,
        "Your driver marks Completed. You have a minute to tap Not completed if something went wrong.",
        "Su conductor marca Terminado. Usted tiene un minuto para tocar No terminado si algo salió mal.",
      ),
    ];
  const owErr =
    i && OWRD.s === "err"
      ? e.jsxs("div", {
          role: "alert",
          "data-ow": "rides-load-error",
          className: "card mt-3 flex items-center justify-between gap-3 !p-3",
          children: [
            e.jsx("p", { className: "min-w-0 text-[13.5px] font-bold leading-snug", children: s(a, "Your rides didn't load.", "Sus viajes no cargaron.") }),
            e.jsx("button", { type: "button", onClick: owRdAgain, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[13.5px] font-bold", children: s(a, "Try again", "Intentar de nuevo") }),
          ],
        })
      : null;
  return e.jsxs("div", {
    className: "pb-10",
    children: [
      e.jsx(k, { children: s(a, "Rides", "Viajes") }),
      e.jsx(y, {}),
      owReady && owHasDrv && e.jsx(OwSides, { a, n, wait: owWait, line: owLine, hot: n !== "driver" && c.length > 0, onPick: owGo }),
      !owReady
        ? e.jsxs("div", { "data-ow": "rides-loading", "aria-busy": !0, className: "mt-3 space-y-3", children: [e.jsx("div", { className: "card ow-shimmer h-[48px]" }), e.jsx("div", { className: "card ow-shimmer h-[150px]" }), e.jsx("div", { className: "card ow-shimmer h-[150px]" })] })
        : n === "driver"
          ? e.jsxs("div", {
              "data-ow": "rides-driver",
              className: "lg:mx-auto lg:max-w-[720px]",
              children: [
                e.jsx(OwPresence, {
                  lang: a,
                  userId: i,
                  noCar: owNoCar,
                  mid: e.jsxs(e.Fragment, {
                    children: [
                      owCar && e.jsx(OwRst, { lang: a, userId: i }, "rst" + i),
                      owErr,
              n === "driver" &&
                c.length > 0 &&
                e.jsx(p, {
                  title: s(a, "Requests for you", "Solicitudes para usted"),
                  rows: c,
                  lang: a,
                }),
              n === "driver" &&
                x.length > 0 &&
                e.jsx(p, {
                  title: s(a, "Your drives", "Sus viajes como conductor"),
                  rows: x,
                  lang: a,
                }),
                    ],
                  }),
                }, i),
                  n === "driver" &&
                    e.jsxs("section", {
                      className: "card mt-3 !p-4 lg:mt-4 lg:flex lg:flex-col",
                      children: [
                        e.jsx("h2", {
                          className: "text-[16px] font-extrabold",
                          children: s(
                            a,
                            "Drive with OneRide",
                            "Conduzca con OneRide",
                          ),
                        }),
                        e.jsx("p", {
                          className:
                            "mt-1 text-[13.5px] leading-relaxed opacity-70",
                          children: s(
                            a,
                            "Passengers see your car's make, model and color. Your plate stays private until a ride is accepted.",
                            "Los pasajeros ven la marca, el modelo y el color de su carro. Su placa queda privada hasta que se acepte un viaje.",
                          ),
                        }),
                        e.jsxs(d, {
                          to: l("oneride", "/vehicle"),
                          "data-vaia-target": "oneride-add-car",
                          className:
                            "ow-tap ow-edge mt-3 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[14px] font-bold",
                          children: [
                            e.jsx(b, { name: "keys", className: "h-4 w-4" }),
                            OWCX.u === i && OWCX.s === "empty"
                              ? s(a, "Add my car", "Agregar mi carro")
                              : s(a, "Driver profile setup", "Configuración del perfil de conductor"),
                          ],
                        }),
                        i &&
                          e.jsx(
                            OWCS,
                            {
                              lang: a,
                              vehicle: OWCX.u === i ? OWCX.v : null,
                              auth: OWCX.u === i ? OWCX.s : "load",
                              onRetry: () => owCxRead(i),
                              hideNone: !0,
                              dataOw: "ride-car-status",
                            },
                            (OWCX.v && OWCX.v.id) || "none",
                          ),
                      ],
                    }),
                  n === "driver" &&
                    i &&
                    owCar &&
                    e.jsx(OWR.Suspense, {
                      fallback: null,
                      children: e.jsx(OwSeatsPrompt, { lang: a, k: i, mode: "prompt" }),
                    }),
                  n === "driver" &&
                    i &&
                    owCar &&
                    OWPDMUI() &&
                    e.jsx(OWR.Suspense, {
                      fallback: null,
                      children: e.jsx(OwPdmConsent, { lang: a, userId: i }),
                    }),
                owHist,
              ],
            })
          : e.jsxs("div", {
              "data-ow": "rides-passenger",
              className: "lg:mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8",
              children: [
                e.jsxs("div", {
                  className: "min-w-0",
                  children: [
                    owErr,
              n !== "driver" &&
                owActive.length > 0 &&
                e.jsx(p, {
                  title: s(a, "Active rides", "Viajes activos"),
                  rows: owActive,
                  lang: a,
                  dataOw: "rides-active",
                }),
              n !== "driver" &&
                owResv.length > 0 &&
                e.jsx(p, {
                  title: s(a, "Reserved", "Reservados"),
                  rows: owResv,
                  lang: a,
                  dataOw: "rides-reserved",
                }),
                  n !== "driver" &&
                    owActive.length === 0 &&
                    e.jsxs("section", {
                      "data-ow": "need-a-ride",
                      className: "card mt-4 !p-4 lg:flex lg:flex-col",
                      children: [
                        e.jsx("h2", {
                          className: "text-[16px] font-extrabold",
                          children: s(a, "Need a ride?", "¿Necesita un viaje?"),
                        }),
                        e.jsx("p", {
                          className:
                            "mt-1 text-[13.5px] leading-relaxed opacity-70",
                          children: s(
                            a,
                            "Pick a driver and send your stops, time and a suggested offer. The driver can accept or counter.",
                            "Elija un conductor y envíe sus paradas, la hora y una oferta sugerida. El conductor puede aceptarla o contraofertar.",
                          ),
                        }),
                        OWPDMUI() &&
                          e.jsx(d, {
                            to: l("oneride", "/map"),
                            "data-ow": "pdm-entry",
                            className: "btn-primary mt-3 flex w-full items-center justify-center text-center lg:mt-auto",
                            style: { minHeight: 48 },
                            children: s(a, "Pick on map", "Elegir en el mapa"),
                          }),
                        e.jsx(d, {
                          to: l("oneride", "/drivers"),
                          "data-vaia-target": "oneride-see-drivers",
                          "data-ow": "ride-see-list",
                          className: OWPDMUI()
                            ? "btn-ghost ow-tap mt-2 flex w-full items-center justify-center text-center"
                            : "btn-primary mt-3 flex w-full items-center justify-center text-center lg:mt-auto",
                          style: { minHeight: 48 },
                          children: s(a, "See the list", "Ver la lista"),
                        }),
                      ],
                    }),
                    owHist,
                    !owHasDrv &&
                      e.jsx(d, {
                        to: l("oneride", "/vehicle"),
                        "data-vaia-target": "oneride-add-car",
                        "data-ow": "ride-become-driver",
                        className: "ow-tap flex min-h-11 w-fit items-center px-1 text-left text-[13.5px] font-semibold opacity-75",
                        children: s(a, "Have a car? Drive with OneRide", "¿Tiene carro? Conduzca con OneRide"),
                      }),
                  ],
                }),
          e.jsxs("section", {
            className: "mt-5 lg:sticky lg:top-6 lg:mt-4",
            children: [
              e.jsx("h2", {
                className:
                  "px-1 text-[13px] font-extrabold uppercase tracking-wide opacity-60",
                children: s(a, "How a ride works", "Cómo funciona un viaje"),
              }),
              e.jsx("ol", {
                className: "card mt-2 space-y-3 !p-4",
                children: f.map((r, h) =>
                  e.jsxs(
                    "li",
                    {
                      className: "flex items-start gap-3",
                      children: [
                        e.jsx("span", {
                          className:
                            "grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-black text-white dark:bg-brand-light dark:text-ink",
                          children: h + 1,
                        }),
                        e.jsx("span", {
                          className: "pt-0.5 text-[13.5px] leading-snug",
                          children: r,
                        }),
                      ],
                    },
                    h,
                  ),
                ),
              }),
            ],
          }),
              ],
            }),
    ],
  });
}
/* life2: the driver sees why rides are paused and can send new car photos. Shows nothing unless the server says this driver is paused. */
let OWRSTNO = !1;
const OWRSTMSG = (a) => s(a, "Rides are paused for your car. Send new photos below to go online again.", "Los viajes están en pausa por su carro. Envíe fotos nuevas abajo para volver a conectarse.");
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
  const sent = st.status === "fix_submitted";
  return e.jsxs("section", {
    "data-ow": "driver-restricted", "data-state": sent ? "sent" : "active", role: "status",
    className: "card mt-3 min-w-0 !p-4", style: { borderColor: "rgba(245,158,11,.55)" },
    children: [
      e.jsx("h2", { className: "break-words text-[16px] font-extrabold", children: s(a, "Rides are paused", "Viajes en pausa") }),
      e.jsx("p", { className: "mt-1 break-words text-[13.5px] leading-relaxed opacity-80", children: s(a, "Passengers rated your car clean 2 or lower {n} times in 30 days. You cannot go online until OneRide sees the car is fixed.", "Las personas que viajaron calificaron la limpieza de su carro con 2 o menos {n} veces en 30 días. No puede conectarse hasta que OneRide vea que el carro está arreglado.").replace("{n}", String(st.count || 5)) }),
      st.admin_note ? e.jsx("p", { "data-ow": "driver-restricted-note", className: "mt-2 break-words rounded-xl bg-black/5 px-3 py-2 text-[13px] font-semibold dark:bg-white/10", children: s(a, "OneRide asks: ", "OneRide pide: ") + st.admin_note }) : null,
      sent ? e.jsx("p", { "data-ow": "driver-restricted-sent", className: "mt-2 break-words text-[13.5px] font-bold", children: s(a, "Photos sent. OneRide is reviewing them.", "Fotos enviadas. OneRide las está revisando.") }) : null,
      !sent && !open ? e.jsx("button", { type: "button", "data-ow": "driver-restricted-fix", onClick: () => { setErr(null); setOpen(!0); }, className: "btn-primary mt-3 min-h-[44px] w-full", children: s(a, "Show it's fixed", "Mostrar que está arreglado") }) : null,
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

function OwPresence({ lang: a, userId: uid, noCar, mid }) {
  const R = OWR,
    [ld, setLd] = R.useState("load"),
    [city, setCity] = R.useState(""),
    [on, setOn] = R.useState(!0),
    [away, setAway] = R.useState(""),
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
            touched.current.away ||
              setAway(d.away_until ? String(d.away_until).slice(0, 10) : ""));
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
  cur.current = { city, on, away };
  const mark = (k) => {
    ((touched.current[k] = !0), setMsg(null), setErr(null));
  };
  async function save() {
    if (lock.current || busy) return;
    ((atR.current = "where"), setOkAt("where"));
    setMsg(null);
    const c = city.trim();
    if (on && !c)
      return setErr(
        s(
          a,
          "Enter the city where you drive.",
          "Escriba la ciudad donde conduce.",
        ),
      );
    if (away && away < OWTD())
      return setErr(
        s(a, "Pick a date from today on.", "Elija una fecha desde hoy."),
      );
    ((lock.current = !0), setBusy(!0), setErr(null));
    try {
      const r = await OWSB.rpc("ride_presence_set", {
        p_city: c || null,
        p_online: !!on,
        p_away_until: away || null,
      });
      if (r && r.error) throw r.error;
      setAuto(!1);
      setNone(!1);
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      {
        const k = cur.current,
          same =
            (k.city || "").trim() === c &&
            !!k.on === !!on &&
            (k.away || "") === (away || "");
        (setMsg(same ? !0 : "stale"),
          clearTimeout(tm.current),
          same && (tm.current = setTimeout(() => setMsg(null), 4e3)));
      }
    } catch (bgx) {
      if (bgx && /driver_restricted/.test(String(bgx.message || ""))) return setErr(OWRSTMSG(a));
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
    if (lock.current || busy) return;
    ((atR.current = "on"), setOkAt("on"));
    const c = city.trim();
    if (nx && !c) {
      mark("on");
      setTimeout(() => {
        const q = cityR.current;
        q && (q.focus({ preventScroll: !0 }), q.scrollIntoView({ block: "center" }));
      }, 0);
      return setErr(s(a, "Enter the city where you drive, then go online.", "Escriba la ciudad donde conduce y luego conéctese."), "both");
    }
    (mark("on"), setOn(nx), (lock.current = !0), setBusy(!0), setErr(null), setMsg(null));
    try {
      const r = await OWSB.rpc("ride_presence_set", { p_city: c || null, p_online: !!nx, p_away_until: away || null });
      if (r && r.error) throw r.error;
      setAuto(!1);
      setNone(!1);
      try {
        window.dispatchEvent(new Event("ow-presence-saved"));
      } catch {}
      (setMsg(!0), clearTimeout(tm.current), (tm.current = setTimeout(() => setMsg(null), 4e3)));
    } catch (bgx) {
      setOn(!nx);
      if (bgx && /driver_restricted/.test(String(bgx.message || ""))) return setErr(OWRSTMSG(a));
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
    wait = ld === "load",
    shown = on && !none; /* never saved before: not online yet, whatever the form starts with */
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs("section", {
        "data-ow": "driver-online-card",
        className: "card mt-3 !p-4",
        "aria-busy": wait,
        style: !wait && ld !== "err" && shown && !noCar ? { boxShadow: "inset 0 0 0 2px var(--teal,#15C2B2)" } : void 0,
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
              auto &&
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
                      e.jsxs("span", {
                        style: { minWidth: 0 },
                        children: [
                          e.jsx("span", { className: "block text-[22px] font-extrabold leading-tight", "data-ow": "presence-state", children: wait ? s(a, "Checking…", "Revisando…") : shown ? s(a, "Online", "En línea") : s(a, "Offline", "Desconectado") }),
                          e.jsx("span", { className: "mt-1 block text-[13.5px] leading-snug opacity-75", "data-ow": "presence-line", children: wait ? "\u00a0" : noCar ? s(a, "Add your car so passengers can see you.", "Agregue su carro para que los pasajeros lo vean.") : none ? s(a, "Enter your city below and tap Save to go online.", "Escriba su ciudad abajo y toque Guardar para conectarse.") : on ? s(a, "Passengers can see you and ask you for rides.", "Los pasajeros pueden verlo y pedirle viajes.") : s(a, "Passengers can't see you.", "Los pasajeros no lo ven.") }),
                        ],
                      }),
                      e.jsx("button", {
                        type: "button",
                        role: "switch",
                        "data-ow": "presence-online",
                        "aria-checked": shown,
                        "aria-label": s(a, "Online", "En línea"),
                        disabled: busy || wait,
                        onClick: () => flip(!shown),
                        style: { position: "relative", flex: "0 0 auto", width: 64, height: 48, padding: 0, border: 0, background: "transparent", cursor: "pointer", opacity: wait ? 0.4 : 1 },
                        children: e.jsx("span", {
                          style: { position: "absolute", top: 6, left: 2, width: 60, height: 36, borderRadius: 999, background: shown && !wait ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
                          children: e.jsx("span", { style: { position: "absolute", top: 3, left: shown && !wait ? 27 : 3, width: 30, height: 30, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .15s" } }),
                        }),
                      }),
                    ],
                  }),
                  eP("on"),
                  okP("on"),
                ],
              }),
        ],
      }),
      mid,
      ld === "err"
        ? null
        : e.jsxs("section", {
            "data-ow": "driver-presence-card",
            className: "card mt-3 !p-4",
            children: [
              e.jsx("h2", { className: "text-[16px] font-extrabold", children: s(a, "Where you drive", "Dónde conduce usted") }),
              e.jsx("p", { className: "mt-1 text-[13.5px] leading-relaxed opacity-70", children: s(a, "Passengers see your city. Going away? Set the date you are back.", "Los pasajeros ven su ciudad. ¿Se va de viaje? Indique la fecha en que regresa.") }),
              e.jsxs("div", {
                className: "mt-3 space-y-3",
                "aria-busy": wait,
                children: [
              e.jsxs("label", {
                className: "block",
                children: [
                  e.jsx("span", {
                    className: "text-[12.5px] font-bold opacity-70",
                    children: s(a, "City", "Ciudad"),
                  }),
                  e.jsx("input", {
                    "data-ow": "presence-city",
                    ref: cityR,
                    className: "input mt-1",
                    value: city,
                    maxLength: 80,
                    autoComplete: "address-level2",
                    onChange: (q) => {
                      (mark("city"), setCity(q.target.value));
                    },
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "block",
                children: [
                  e.jsx("span", {
                    className: "text-[12.5px] font-bold opacity-70",
                    children: s(
                      a,
                      "Away until (optional)",
                      "Fuera hasta (opcional)",
                    ),
                  }),
                  e.jsx(OWD, {
                    lang: a,
                    dataOw: "presence-away",
                    min: "today",
                    clearable: !0,
                    value: away,
                    title: s(a, "Away until", "Fuera hasta"),
                    onChange: (q) => {
                      (mark("away"), setAway(q));
                    },
                  }),
                ],
              }),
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
              e.jsx("button", {
                type: "button",
                "data-ow": "presence-save",
                disabled: busy || ld === "load",
                onClick: save,
                className: "btn-primary block w-full text-center",
                children: busy
                  ? s(a, "Saving…", "Guardando…")
                  : s(a, "Save", "Guardar"),
              }),
                ],
              }),
            ],
          }),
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
export { q as default };
