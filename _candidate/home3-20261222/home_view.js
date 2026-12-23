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
