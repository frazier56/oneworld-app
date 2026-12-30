/* mx90 (Lee, 30 Dec 2026, 10:19 a.m.): on Daniela's iPhone "Use current location" did nothing. Reproduced: some browsers (Safari on iPhone before iOS 26, Firefox)
   keep answering "prompt" to navigator.permissions.query for location even after the person allowed it, so every screen that checks again after reading the
   position gave up quietly. A position that really arrived on this page is the proof: after one, "prompt" is read as "granted", until a later read is refused.
   The Android app has its own answer (geo1) and is not touched. */
try {
  const C = window.Capacitor, nat = !!(C && C.isNativePlatform && C.isNativePlatform()), G = navigator.geolocation, P = navigator.permissions;
  if (!nat && G && P && P.query && !window.__owGeo2) {
    window.__owGeo2 = 1;
    let good = 0, honest = 0; /* honest: this browser has said "granted" on this page, so its "prompt" is believed (a real revoke) */
    const yes = (f) => (p) => { good = Date.now(); return f && f(p); }, no = (f) => (e) => { if (e && e.code === 1) good = 0; return f && f(e); };
    const g0 = G.getCurrentPosition.bind(G), w0 = G.watchPosition.bind(G);
    const gp = (a, b, c) => g0(yes(a), no(b), c), wp = (a, b, c) => w0(yes(a), no(b), c);
    try { G.getCurrentPosition = gp; G.watchPosition = wp; } catch {}
    if (G.getCurrentPosition !== gp) { try { Object.defineProperty(G, "getCurrentPosition", { configurable: !0, writable: !0, value: gp }); Object.defineProperty(G, "watchPosition", { configurable: !0, writable: !0, value: wp }); } catch {} }
    if (G.getCurrentPosition === gp) {
      const q0 = P.query.bind(P);
      P.query = async (d) => {
        const r = await q0(d);
        if (d && d.name === "geolocation" && r && r.state === "granted") honest = 1;
        if (!d || d.name !== "geolocation" || !r || r.state !== "prompt" || !good || honest) return r;
        return { name: "geolocation", state: "granted", onchange: null, addEventListener() {}, removeEventListener() {} };
      };
    }
  }
} catch {}
