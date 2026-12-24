/* ob1 (Lee, 23 Dec 21:13): on an Android phone's browser, a small card drops from the top: get the app. One button: it opens the app on this same page when it is installed, and Google Play when it is not. */
try {
  const ua = navigator.userAgent || "", K = "ow.getapp", C = window.Capacitor;
  const app = (C && C.isNativePlatform && C.isNativePlatform()) || (window.__owNativeApp && window.__owNativeApp()) || matchMedia("(display-mode: standalone)").matches;
  let at = 0; try { at = Number(localStorage.getItem(K) || 0); } catch {}
  if (/Android/i.test(ua) && !app && Date.now() - at > 2592e5 && !/^\/(admin|terms|privacy|delete-account)/.test(location.pathname)) setTimeout(() => {
    const es = /^(es|co)/i.test(document.documentElement.lang || navigator.language || ""), T = (a, b) => (es ? b : a), PK = "ai.oneworldlabs.app", PLAY = "https://play.google.com/store/apps/details?id=" + PK;
    const d = document.createElement("div"); d.setAttribute("data-ow", "get-app"); d.setAttribute("role", "region"); d.setAttribute("aria-label", T("Get the app", "Descargar la app"));
    d.style.cssText = "position:fixed;z-index:2147483100;top:calc(8px + env(safe-area-inset-top,0px));left:max(10px,calc(50% - 230px));right:max(10px,calc(50% - 230px));display:flex;align-items:center;gap:11px;padding:10px 6px 10px 12px;border-radius:20px;background:#fff;color:#0B0F1A;box-shadow:0 16px 44px rgba(6,9,16,.32);font-family:Inter,system-ui,sans-serif;transform:translateY(-140%);transition:transform .45s cubic-bezier(.2,.8,.2,1)";
    const im = new Image(42, 42); im.src = "/mark-oneworld.png"; im.alt = ""; im.style.cssText = "width:42px;height:42px;border-radius:12px;flex:none";
    const tx = document.createElement("div"); tx.style.cssText = "flex:1;min-width:0;line-height:1.25";
    const b1 = document.createElement("b"); b1.style.cssText = "display:block;font-size:15px;font-weight:800"; b1.textContent = "One World"; const b2 = document.createElement("span"); b2.style.cssText = "font-size:13px;color:#4A5160"; b2.textContent = T("Free app", "App gratis"); tx.append(b1, b2);
    const go = document.createElement("a"); go.setAttribute("data-ow", "get-app-go"); go.textContent = T("Get the app", "Usar la app"); go.style.cssText = "flex:none;min-height:44px;display:inline-flex;align-items:center;padding:0 15px;border-radius:999px;background:linear-gradient(110deg,#0a5f58,#0e8177);color:#fff;font-size:14.5px;font-weight:800;text-decoration:none";
    const set = () => { go.href = "intent://app.oneworldlabs.ai" + location.pathname + location.search + "#Intent;scheme=https;package=" + PK + ";S.browser_fallback_url=" + encodeURIComponent(PLAY) + ";end"; }; set(); go.addEventListener("pointerdown", set); go.addEventListener("focus", set);
    const x = document.createElement("button"); x.type = "button"; x.setAttribute("data-ow", "get-app-x"); x.setAttribute("aria-label", T("Close", "Cerrar")); x.textContent = "\u00d7"; x.style.cssText = "flex:none;width:44px;height:44px;border:0;background:none;color:#0B0F1A;font-size:24px;line-height:1;padding:0";
    const shut = () => { try { localStorage.setItem(K, String(Date.now())); } catch {} d.style.transform = "translateY(-140%)"; setTimeout(() => d.remove(), 500); }; x.onclick = shut;
    d.append(im, tx, go, x); document.body.append(d); d.offsetHeight; d.style.transform = "none";
  }, 1200);
} catch {}
