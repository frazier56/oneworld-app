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
import "./MoneyInput-D-s1-2zy.js";
import "./MoneyHint-B3ORNHdt.js";
import { pdmUi as OWPDMUI } from "./pdmFlag-pdm4.js";
import { OwPaxFor as OWPAXF } from "./Pax-pax2.js";
import { OwMissedFor as OWMISSF } from "./Alert3Kit-alert3.js";
import { OwDate as OWD, OwCarStatus as OWCS, owToday as OWTD } from "./OwCarKit-ux3.js";
const OwPdmConsent = OWR.lazy(() =>
  import("./PickDriverMap-rider3.js").then(
    (m) => ({ default: m.PdmDriverConsent }),
    () => ({ default: () => null }),
  ),
);
const OwSeatsPrompt = OWR.lazy(() =>
  import("./OwSeats-seats1.js").then(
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
function q() {
  const { lang: a } = v(),
    { userId: i } = N(),
    [n0, m] = w(),
    t = g(async () => (i ? M(i) : null), [i]),
    o = g(async () => (i ? C(i) : null), [i]),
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
    n = OWV || (owCar ? "driver" : "rider"),
    owSync = OWR.useEffect(() => {
      if (!i) return;
      try {
        localStorage.removeItem("oneride-mode-chosen");
      } catch {}
      (OWV || owCar !== void 0) && n !== n0 && m(n);
    }, [i, n, n0, OWV, owCar]),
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
  return e.jsxs("div", {
    className: "pb-10",
    children: [
      e.jsx(k, { children: s(a, "Rides", "Viajes") }),
      e.jsx("button", {
        type: "button",
        "data-ow": "ride-mode-switch",
        onClick: () => {
          const nx = n === "driver" ? "rider" : "driver";
          try {
            OWK && localStorage.setItem(OWK, nx);
          } catch {}
          (owSetB((x) => x + 1), m(nx));
        },
        className:
          "ow-tap mt-1 inline-flex min-h-11 items-center px-1 text-[13.5px] font-bold underline underline-offset-4",
        children:
          n === "driver"
            ? s(a, "Switch to riding", "Cambiar a pasajero")
            : s(a, "Switch to driving", "Cambiar a conducir"),
      }),
      e.jsx(y, {}),
      e.jsxs("div", {
        className:
          "lg:mt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8",
        children: [
          e.jsxs("div", {
            className: "min-w-0",
            children: [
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
              i &&
                e.jsx(d, {
                  to: l("oneride", "/history"),
                  "data-vaia-target": "oneride-history",
                  "data-ow": "rides-see-history",
                  className:
                    "ow-tap mt-2 flex min-h-11 w-fit items-center justify-start px-1 text-left text-[13.5px] font-bold underline underline-offset-4",
                  children: s(a, "See ride history", "Ver historial de viajes"),
                }),
              e.jsxs("div", {
                className: "lg:grid lg:grid-cols-2 lg:gap-4",
                children: [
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
                        e.jsx(d, {
                          to: l("oneride", "/drivers"),
                          "data-vaia-target": "oneride-see-drivers",
                          className:
                            "btn-primary mt-3 block lg:mt-auto w-full text-center",
                          children: s(a, "See drivers", "Ver conductores"),
                        }),
                        OWPDMUI() &&
                          e.jsx(d, {
                            to: l("oneride", "/map"),
                            "data-ow": "pdm-entry",
                            className:
                              "ow-tap ow-edge block w-full rounded-full border px-3 py-3 text-center text-[14px] font-bold",
                            style: { marginTop: 8 },
                            children: s(a, "Pick on map", "Elegir en el mapa"),
                          }),
                      ],
                    }),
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
                            "Riders see your car's make, model and color. Your plate stays private until a ride is accepted.",
                            "Los pasajeros ven la marca, el modelo y el color de su carro. Su placa queda privada hasta que se acepte un viaje.",
                          ),
                        }),
                        e.jsxs(d, {
                          to: l("oneride", "/vehicle"),
                          "data-vaia-target": "oneride-add-car",
                          className:
                            "ow-tap ow-edge mt-3 flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-[14px] font-bold",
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
                    e.jsx(OwRst, { lang: a, userId: i }, "rst" + i),
                    e.jsx(OwPresence, { lang: a, userId: i }, i),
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
                ],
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
      e.jsx("p", { className: "mt-1 break-words text-[13.5px] leading-relaxed opacity-80", children: s(a, "Riders rated your car clean 2 or lower {n} times in 30 days. You cannot go online until OneRide sees the car is fixed.", "Las personas que viajaron calificaron la limpieza de su carro con 2 o menos {n} veces en 30 días. No puede conectarse hasta que OneRide vea que el carro está arreglado.").replace("{n}", String(st.count || 5)) }),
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

function OwPresence({ lang: a, userId: uid }) {
  const R = OWR,
    [ld, setLd] = R.useState("load"),
    [city, setCity] = R.useState(""),
    [on, setOn] = R.useState(!0),
    [away, setAway] = R.useState(""),
    [busy, setBusy] = R.useState(!1),
    [msg, setMsg] = R.useState(null),
    [err, setErr] = R.useState(null),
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
    const c = city.trim();
    if (nx && !c) {
      mark("on");
      return setErr(s(a, "Enter the city where you drive, then go online.", "Escriba la ciudad donde conduce y luego conéctese."));
    }
    (mark("on"), setOn(nx), (lock.current = !0), setBusy(!0), setErr(null), setMsg(null));
    try {
      const r = await OWSB.rpc("ride_presence_set", { p_city: c || null, p_online: !!nx, p_away_until: away || null });
      if (r && r.error) throw r.error;
      setAuto(!1);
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
  return e.jsxs("section", {
    "data-ow": "driver-presence-card",
    className: "card mt-3 !p-4",
    children: [
      e.jsx("h2", {
        className: "text-[16px] font-extrabold",
        children: s(a, "Where you drive", "Dónde conduce usted"),
      }),
      e.jsx("p", {
        className: "mt-1 text-[13.5px] leading-relaxed opacity-70",
        children: s(
          a,
          "Riders see your city. Going away? Set the date you are back.",
          "Los pasajeros ven su ciudad. ¿Se va de viaje? Indique la fecha en que regresa.",
        ),
      }),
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
        : e.jsxs("div", {
            className: "mt-3 space-y-3",
            "aria-busy": ld === "load",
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
                style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 48 },
                children: [
                  e.jsxs("span", {
                    style: { minWidth: 0 },
                    children: [
                      e.jsx("span", { className: "block text-[16px] font-extrabold", "data-ow": "presence-state", children: on ? s(a, "Online", "En línea") : s(a, "Offline", "Desconectado") }),
                      e.jsx("span", { className: "block text-[12.5px] leading-snug opacity-70", children: on ? s(a, "Riders can see you and ask you for rides.", "Los pasajeros pueden verle y pedirle viajes.") : s(a, "Riders do not see you.", "Los pasajeros no le ven.") }),
                    ],
                  }),
                  e.jsx("button", {
                    type: "button",
                    role: "switch",
                    "data-ow": "presence-online",
                    "aria-checked": on,
                    "aria-label": s(a, "Online", "En línea"),
                    disabled: busy || ld === "load",
                    onClick: () => flip(!on),
                    style: { position: "relative", flex: "0 0 auto", width: 44, height: 44, padding: 0, border: 0, background: "transparent", cursor: "pointer" },
                    children: e.jsx("span", {
                      style: { position: "absolute", top: 10.5, left: 4, width: 36, height: 23, borderRadius: 999, background: on ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
                      children: e.jsx("span", { style: { position: "absolute", top: 2.5, left: on ? 15.5 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,.35)", transition: "left .15s" } }),
                    }),
                  }),
                ],
              }),
              e.jsxs("label", {
                className: "block",
                children: [
                  e.jsx("span", {
                    className: "text-[12.5px] font-bold opacity-70",
                    children: s(a, "City", "Ciudad"),
                  }),
                  e.jsx("input", {
                    "data-ow": "presence-city",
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
              err &&
                e.jsx("p", {
                  role: "alert",
                  "data-ow": "presence-error",
                  className:
                    "text-[13px] font-semibold text-red-600 dark:text-red-400",
                  children: err,
                }),
              msg === !0 &&
                e.jsx("p", {
                  role: "status",
                  "data-ow": "presence-saved",
                  className:
                    "text-[13px] font-bold text-teal-deep dark:text-teal",
                  children: s(a, "Saved ✓", "Guardado ✓"),
                }),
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
