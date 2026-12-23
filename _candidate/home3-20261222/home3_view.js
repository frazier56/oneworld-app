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
    "data-ow": "ride-now",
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
/* A: start page */
function q() {
  const { lang: a } = v(),
    { userId: i } = N(),
    go = OWNAV(),
    side = (() => {
      const x = new URLSearchParams(location.search).get("side");
      return x === "driver" ? "/vehicle" : x === "passenger" || x === "rider" ? "/drivers" : null;
    })();
  OWR.useEffect(() => {
    side && go(l("oneride", side), { replace: !0 });
  }, [side]);
  /* opening OneRide counts as being here for a driver who is online (the 24 hour rule), as it did before */
  OWR.useEffect(() => {
    if (!i || side) return;
    try {
      Promise.resolve(OWSB.rpc("ride_presence_touch")).then(() => {}, () => {});
    } catch {}
  }, [i]);
  const L = useOwLists(side ? null : i),
    drv = useOwDriverSide(side ? null : i, L);
  if (side) return e.jsx("div", { className: "card ow-shimmer mt-3 h-[150px]" });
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
          e.jsx("span", { className: "grid h-10 w-10 shrink-0 place-items-center", children: e.jsx(b, { name: o.ic, size: 34 }) }),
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
      e.jsx(k, { children: s(a, "How a ride works", "Cómo funciona un viaje") }),
      e.jsx("ol", {
        className: "mt-3 px-1",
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
      }),
      e.jsx("div", { className: "mt-2", children: now ? e.jsx(OwNow, now) : e.jsx(OwRidesErr, { a, L }) }),
      e.jsxs("div", {
        className: "space-y-3",
        style: { marginTop: "clamp(16px,3.4vh,32px)" },
        children: [
          pick({ hi: !0, to: "/drivers", ow: "ride-find", va: "oneride-see-drivers", ic: "suv", t: s(a, "Find a ride", "Buscar un viaje"), p: s(a, "Choose your driver on the map or from the list.", "Elija su conductor en el mapa o en la lista.") }),
          pick({ to: "/vehicle", ow: "ride-drive", va: "oneride-add-car", ic: "steering", t: drv ? s(a, "Drive and earn", "Conducir y ganar") : s(a, "Become a driver", "Ser conductor"), p: drv ? s(a, "Go online, answer requests and edit your driver profile.", "Conéctese, responda solicitudes y edite su perfil de conductor.") : s(a, "Set up your driver profile and earn with your car.", "Cree su perfil de conductor y gane con su carro.") }),
        ],
      }),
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
function OwDriverTop({ lang: a, userId: uid, un, car, children }) {
  const L = useOwLists(uid),
    [, m] = w();
  OWR.useEffect(() => {
    m("driver");
  }, []);
  return e.jsx("div", {
    "data-ow": "rides-driver",
    children: e.jsx(OwPresence, {
      lang: a,
      userId: uid,
      un,
      mid: e.jsxs(e.Fragment, {
        children: [
          car && e.jsx(OwRst, { lang: a, userId: uid }, "rst" + uid),
          e.jsx(OwRidesErr, { a, L }),
          L.req.length > 0 && e.jsx(p, { title: s(a, "Requests for you", "Solicitudes para usted"), rows: L.req, lang: a, dataOw: "rides-requests" }),
          L.drv.length > 0 && e.jsx(p, { title: s(a, "Your drives", "Sus viajes como conductor"), rows: L.drv, lang: a, dataOw: "rides-drives" }),
        ],
      }),
      /* the map-sharing card had its place on the old start page; it sits with the city now */
      children: (where) => children(e.jsxs(e.Fragment, { children: [where, car && OWPDMUI() && e.jsx(OWR.Suspense, { fallback: null, children: e.jsx(OwPdmConsent, { lang: a, userId: uid }) })] })),
    }, uid),
  });
}
