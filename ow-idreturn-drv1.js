// ret1 (22 Dec 2026): the ID check brings the person back to where they started.
// Why: in the installed app the check opened the phone's web browser and the provider sent people back to
// app.oneworldlabs.ai INSIDE that browser, where they are not signed in. The car list, Save car and the page
// theme all broke from there.
// Now, only in the installed Android app: the check opens in the in-app browser tab, the provider returns to
// /id-return/, and that page opens the app through its own link (ai.oneworldlabs.app://auth/id-return?next=...).
// The link carries ONE thing: a same-site path. Never a code, token or session. Sign-in handling is not touched:
// its listener ignores this link (no pending attempt, no code), and this module ignores every other link.
(() => {
  if (window.owIdReturn) return;
  const HOST = "app.oneworldlabs.ai", SCHEME = "ai.oneworldlabs.app:", PAGE = "/id-return/", MARK = "ow:id-return", SEEN = "ow:id-return-launch";
  const cap = () => { try { return window.Capacitor || null; } catch { return null; } };
  const native = () => { try { const c = cap(); return !!(c && c.isNativePlatform && c.isNativePlatform() && c.getPlatform() === "android"); } catch { return false; } };
  const plug = (n) => { try { const c = cap(); return (c && c.Plugins && c.Plugins[n]) || null; } catch { return null; } };
  const canTab = () => { const b = plug("Browser"); return native() && !!(b && typeof b.open === "function"); };
  const safe = (p) => {
    try {
      if (typeof p !== "string" || p[0] !== "/" || p[1] === "/" || p.length > 260 || /[\\\u0000-\u0020]/.test(p)) return "/rides/vehicle/";
      const u = new URL(p, "https://" + HOST);
      if (u.hostname !== HOST || /^\/(signin|signup|join|reset|auth|id-return)(\/|$)/i.test(u.pathname)) return "/rides/vehicle/";
      return u.pathname + u.search;
    } catch { return "/rides/vehicle/"; }
  };
  const norm = (p) => String(p || "/").replace(/\/+$/, "") || "/";
  const mark = () => { try { sessionStorage.setItem(MARK, String(Date.now())); } catch {} };
  const closeTab = () => { try { const b = plug("Browser"); if (b && b.close) Promise.resolve(b.close()).catch(() => {}); } catch {} };
  // Bring the next open step into view once the ID card knows where it stands.
  let timer = 0;
  const settle = () => {
    let at = 0; try { at = +(sessionStorage.getItem(MARK) || 0); } catch {}
    if (!at || Date.now() - at > 120000 || norm(location.pathname) !== "/rides/vehicle") return;
    clearInterval(timer); let n = 0;
    timer = setInterval(() => {
      const id = document.querySelector('[data-ow="ride-driver-id"]'), st = id && id.getAttribute("data-state");
      const sent = st === "pending" || st === "held" || st === "verified";
      if (++n > 40) { clearInterval(timer); try { sessionStorage.removeItem(MARK); } catch {} return; }
      if (!id || st === "loading" || (!sent && n < 12)) return;
      clearInterval(timer); try { sessionStorage.removeItem(MARK); } catch {}
      const open = [...document.querySelectorAll('[data-ow="ride-step-state"][data-state="todo"],[data-ow="ride-step-state"][data-state="redo"]')].map((x) => x.closest('[data-ow^="ride-step-"]:not([data-ow="ride-step-state"])')).find((x) => x && x.offsetParent && x.getAttribute("data-ow") !== "ride-step-1");
      const to = sent ? open || document.querySelector('[data-ow="ride-step-bg"]') || id : id;
      to.style.scrollMarginTop = "96px"; to.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 500);
  };
  const arrive = (next) => {
    const to = safe(next); mark(); closeTab();
    if (norm(to.split("?")[0]) === norm(location.pathname)) { try { window.dispatchEvent(new Event("focus")); } catch {} settle(); return true; }
    location.assign(to); return true;
  };
  const handle = (raw) => {
    let u; try { u = new URL(String(raw || "")); } catch { return false; }
    if (u.protocol === "https:" && u.hostname === HOST) { if (norm(u.pathname) !== "/id-return") return false; }
    else if (!(u.protocol === SCHEME && u.host === "auth" && norm(u.pathname) === "/id-return")) return false;
    return arrive(u.searchParams.get("next"));
  };
  window.owIdReturn = {
    safe,
    // What the provider is told to come back to.
    path: (p, lang) => (canTab() ? PAGE + "?lang=" + (/^(es|co)/i.test(lang || "") ? "es" : "en") + "&next=" + encodeURIComponent(safe(p)) : p),
    // true = opened in the in-app tab; false = the caller opens it the old way.
    open: (url) => {
      if (!canTab()) return false;
      try { Promise.resolve(plug("Browser").open({ url, toolbarColor: "#FAFAF8" })).catch(() => { location.assign(url); }); return true; } catch { return false; }
    },
    // The link a phone browser uses to open the installed app. null when there is no such app to open.
    appLink: (p) => (/Android/i.test(navigator.userAgent) && !/; wv\)/.test(navigator.userAgent) && !native()
      ? "intent://auth/id-return?next=" + encodeURIComponent(safe(p)) + "#Intent;scheme=ai.oneworldlabs.app;package=ai.oneworldlabs.app;end" : null),
    fromCheck: () => { try { return /(^|\.)(veriff|truora)\.(com|me)$/i.test(new URL(document.referrer).hostname); } catch { return false; } },
  };
  if (native()) {
    const app = plug("App");
    try { if (app && app.addListener) Promise.resolve(app.addListener("appUrlOpen", (e) => { try { handle(e && e.url); } catch {} })).catch(() => {}); } catch {}
    // The phone may close the app while the camera is open: the same link then starts it fresh. Act on it once.
    try {
      if (app && app.getLaunchUrl) Promise.resolve(app.getLaunchUrl()).then((r) => {
        const url = r && r.url; if (!url || !/id-return/.test(url)) return;
        try { if (sessionStorage.getItem(SEEN) === url) return; sessionStorage.setItem(SEEN, url); } catch { return; }
        handle(url);
      }).catch(() => {});
    } catch {}
  }
  settle();
})();
