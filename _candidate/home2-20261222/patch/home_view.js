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
