// link1 (21 Dec 2026): a tapped One World link opens ITS page inside the installed app.
// Why: the Android app claims every app.oneworldlabs.ai link and loads the live site, but the only
// "appUrlOpen" listener in the shell belongs to the sign-in / payment browser return, so a tapped link
// (for example /rides/vehicle/) just opened the app on whatever screen it was on, usually the home feed.
// This module ONLY routes ordinary same-host page links. It never touches a sign-in or payment return:
// any link carrying those parameters is left to the existing handler. Browser (non-native) = no-op.
(() => {
  const HOSTS = ["app.oneworldlabs.ai"];
  const SEEN = "ow:deeplink-launch-handled";
  // Parameters owned by the sign-in / payment return flows. A link with any of these is not ours.
  const OWNED = ["code", "access_token", "refresh_token", "provider_token", "token_hash", "token", "error",
    "error_code", "error_description", "state", "session_id", "payment_intent", "payment_intent_client_secret",
    "setup_intent", "setup_intent_client_secret", "redirect_status", "checkout", "oauth", "ow_auth", "auth_return"];
  const cap = () => { try { return window.Capacitor || null; } catch { return null; } };
  const isNative = () => { try { const c = cap(); return !!(c && typeof c.isNativePlatform === "function" && c.isNativePlatform()); } catch { return false; } };
  const norm = (p) => { const s = String(p || "/").replace(/\/+$/, ""); return s === "" ? "/" : s; };
  const target = (raw) => {
    let u;
    try { u = new URL(String(raw || "")); } catch { return null; }
    if (u.protocol !== "https:") return null;
    if (HOSTS.indexOf(u.hostname) < 0 && u.hostname !== window.location.hostname) return null;
    let hp;
    try { hp = new URLSearchParams(u.hash.replace(/^#/, "")); } catch { hp = new URLSearchParams(); }
    for (const k of OWNED) if (u.searchParams.has(k) || hp.has(k)) return null;
    if (/^\/(auth|signin|sign-in|login|reset)(\/|$)/i.test(u.pathname)) return null;
    if (norm(u.pathname) === "/" && !u.search) return null; // plain "open the app": stay where the member is
    return u.pathname + u.search + u.hash;
  };
  const go = (raw) => {
    const t = target(raw);
    if (!t) return false;
    const here = window.location;
    let tu;
    try { tu = new URL(t, here.origin); } catch { return false; }
    if (norm(tu.pathname) === norm(here.pathname) && tu.search === here.search) return false;
    try { window.dispatchEvent(new CustomEvent("ow:deeplink", { detail: { to: t } })); } catch {}
    here.assign(t);
    return true;
  };
  const start = async () => {
    if (!isNative()) return;
    const app = (() => { try { return cap().Plugins && cap().Plugins.App; } catch { return null; } })();
    if (!app) return;
    try {
      if (typeof app.addListener === "function") {
        await Promise.resolve(app.addListener("appUrlOpen", (ev) => { try { go(ev && ev.url); } catch {} }));
      }
    } catch {}
    try {
      if (typeof app.getLaunchUrl === "function") {
        const r = await app.getLaunchUrl();
        const url = r && r.url;
        if (!url) return;
        // The launch link stays the same for the life of the app process, and this page can reload
        // (updates, in-app navigations). Act on it once per app session so it never pulls the member back.
        let seen = null;
        try { seen = sessionStorage.getItem(SEEN); } catch {}
        if (seen === url) return;
        try { sessionStorage.setItem(SEEN, url); } catch { return; }
        go(url);
      }
    } catch {}
  };
  // push1: the phone-notification module opens a tapped ride through this same router.
  try { window.owDeepLinkGo = go; } catch {}
  start();
})();
