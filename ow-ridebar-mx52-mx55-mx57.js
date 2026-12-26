/* Ride bar (Lee, 25 Dec 2026, 10:05 p.m.): "if they're just on the app but they're on the wrong screen... like a little shortcut."
   mx52 (Lee, 26 Dec, 1:28 a.m.: "It should remain closer towards the top of the screen. And it needs to be more noticeable"): right under the header, dark on light pages, light on dark ones, with the word Open.
   One slim bar on every page while a ride is asked for, accepted or under way. A tap goes back to the ride.
   Not on the ride's own page, not on sign-in, not behind an open sheet, not while somebody is typing. Reads the member's own ride and nothing else. */
import { s as sb } from "./index-DpAwH6VP.js";
if (!window.__owRideBar) {
  window.__owRideBar = 1;
  const es = () => (document.documentElement.lang || navigator.language || "en").toLowerCase().startsWith("es"), T = (a, b) => (es() ? b : a);
  const OFF = /^\/(signin|signup|login|register|reset|forgot|welcome|onboarding|setup|oauth|auth|tour|t)(\/|$)/, TESTFAST = window.__owRideBarFast || 1;
  let me = null, ride = null, okAt = 0, busy = !1, next = 0, seq = 0, path = "", shown = "";
  const css = document.createElement("style");
  css.textContent = `#ow-ridebar{position:fixed;left:0;right:0;top:var(--owrb-top,78px);z-index:39;transition:top .2s ease-out;display:flex;justify-content:center;padding:0 12px;pointer-events:none}
#ow-ridebar[hidden]{display:none}
#ow-ridebar a{pointer-events:auto;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;max-width:536px;min-height:60px;padding:7px 14px 7px 10px;border-radius:20px;text-decoration:none;color:#fff;background:linear-gradient(100deg,#0B4F49 0%,#17130F 62%);border:1px solid rgba(255,255,255,.18);box-shadow:0 10px 26px rgba(11,15,26,.34);font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:owrb .25s ease-out;touch-action:manipulation}
.dark #ow-ridebar a{color:#0B0F1A;background:linear-gradient(100deg,#8FE3D9 0%,#F7F7F5 60%);border-color:rgba(255,255,255,.5);box-shadow:0 10px 26px rgba(0,0,0,.6)}
#ow-ridebar img{flex:none;width:58px;height:34px;object-fit:contain}
#ow-ridebar .rb-t{flex:1 1 auto;min-width:0}
#ow-ridebar b{display:block;font-size:15.5px;font-weight:800;line-height:1.2}
#ow-ridebar small{display:block;margin-top:1px;font-size:13px;font-weight:600;line-height:1.25;opacity:.86;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
#ow-ridebar small::-webkit-scrollbar{display:none}
#ow-ridebar .rb-go{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;font-size:14px;font-weight:800;background:#fff;color:#17130F;white-space:nowrap}
.dark #ow-ridebar .rb-go{background:#17130F;color:#fff}
#ow-ridebar .rb-look img{animation:owrb2 1.6s ease-in-out infinite}
#ow-ridebar a:focus-visible{outline:3px solid #15C2B2;outline-offset:2px}
@keyframes owrb{from{transform:translateY(-14px);opacity:0}to{transform:none;opacity:1}}@keyframes owrb2{0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}}
@media (prefers-reduced-motion:reduce){#ow-ridebar a,#ow-ridebar .rb-look img{animation:none}}
body:has([aria-modal="true"]) #ow-ridebar,body:has([role="dialog"]) #ow-ridebar{display:none}
html.ow-ridebar-on.ow-ridebar-pad main{padding-top:var(--owrb-pad,0px)!important}
html.ow-ridebar-on [data-ow="ride-now"]:not([data-hot]){display:none}`;
  document.head.appendChild(css);
  const box = document.createElement("div"); box.id = "ow-ridebar"; box.hidden = !0;
  const COL = [[/blanc|white/, "white"], [/negr|black/, "black"], [/oscuro|dark/, "darkgray"], [/gris|gr[ae]y|plat|silver/, "silver"], [/azul|blue/, "blue"], [/roj|red|vino|wine/, "red"], [/verd|green/, "green"], [/amar|yellow/, "yellow"], [/caf|marr|brown/, "brown"], [/beige|aren|tan|dora|gold|champ/, "tan"]];
  const pic = (r) => {
    const c = r.cls || "comfort", s = String(r.colour || "").toLowerCase(), k = (COL.find((x) => x[0].test(s)) || [0, "white"])[1];
    if (c === "bus") return "/ow-cls-bus-flt2.webp";
    return "/ow-car-" + (c === "van" ? "van" : c === "large_suv" ? "suv_large" : c === "small_suv" ? "suv_small" : "sedan") + "-west-" + k + "-color1.webp";
  };
  const time = (d) => new Date(d).toLocaleTimeString(es() ? "es-CO" : "en-US", { hour: "numeric", minute: "2-digit" }).replace(/[\s\u202f]/g, "\u00a0");
  /* the ride page works its minutes out on the road and leaves them here, so the bar and the page say the same */
  const eta = (r) => {
    try { const e = JSON.parse(localStorage.getItem("ow-ride-eta") || "null"); if (e && e.id === r.id && e.ph === r.phase && Date.now() - e.t < 3e5) return e.at; } catch {}
    return r.at ? new Date(r.at).getTime() + (r.skew || 0) : null;
  };
  const say = (r) => {
    const at = eta(r), m = at ? Math.round((at - Date.now()) / 6e4) : null, n = r.name || "", drv = r.role === "driver", who = r.for || n, min = m == null ? "" : m + "\u00a0min";
    if (r.phase === "look") return [T("Looking for a driver", "Buscando conductor"), n ? T("Waiting for " + n + " to answer", "Esperando la respuesta de " + n) : T("We tell you as soon as one accepts", "Le avisamos apenas uno acepte")];
    if (r.phase === "offer") return [T("A driver sent you a price", "Un conductor le envió un precio"), T("Tap to see it", "Toque para verlo")];
    if (r.phase === "wait") return [r.soon ? T("Your ride is accepted", "Su viaje fue aceptado") : T("Pickup at " + time(r.pickup_at), "Recogida a las " + time(r.pickup_at)), drv ? T("Pick up " + who, "Recoja a " + who) : n ? T(n + " is your driver", n + " es su conductor") : ""];
    if (r.phase === "way") return drv ? [m != null && m > 0 ? T("Pick up " + who + " in " + min, "Recoja a " + who + " en " + min) : T("Pick up " + who, "Recoja a " + who), r.from] : [m == null ? T("Your driver is on the way", "Su conductor va en camino") : m <= 1 ? T("Arriving now", "Ya casi llega") : T("Pickup in " + min, "Recogida en " + min), n ? T(n + " is on the way", n + " va en camino") : ""];
    if (r.phase === "here") return drv ? [T("You are at the pickup", "Usted está en la recogida"), T("Ask " + who + " for the PIN", "Pídale el PIN a " + who)] : [T("Your driver is here", "Su conductor ya llegó"), n ? T(n + " needs your PIN", n + " necesita su PIN") : T("Give your PIN", "Dé su PIN")];
    if (r.phase === "ending") return [T("Ride ending", "Terminando el viaje"), r.to];
    return [at && m > 0 ? T("Drop-off at " + time(at), "Llegada a las " + time(at)) : T("Ride in progress", "Viaje en curso"), r.for ? T("Dropping off " + r.for, "Llevando a " + r.for) : r.to ? T("Heading to " + r.to, "Rumbo a " + r.to) : ""];
  };
  const typing = () => { const e = document.activeElement; return !!(e && (/^(input|textarea|select)$/i.test(e.tagName) && !/^(checkbox|radio|button|range)$/i.test(e.type || "") || e.isContentEditable)); };
  const own = () => ride && location.pathname.replace(/\/+$/, "") === "/rides/r/" + ride.id;
  /* Its place: right under the header, wherever the header ends on this page. The page's own content moves down by the bar's height; a page that is a full map or a film keeps its place and the bar floats over it. */
  let topPx = -1, padPx = -1, noH = 0, seen = null; const RO = typeof ResizeObserver === "function" ? new ResizeObserver(() => lift()) : null;
  const lift = () => {
    if (box.hidden) { padPx !== 0 && (padPx = 0, document.documentElement.style.setProperty("--owrb-pad", "0px")); return; }
    let t = 0, hd = null; for (const h of document.querySelectorAll("header")) { const r = h.getBoundingClientRect(), c = getComputedStyle(h); if (r.height > 20 && r.height < 160 && r.top > -10 && r.top < 60 && c.visibility !== "hidden" && c.opacity !== "0" && r.width > innerWidth * 0.5 && r.bottom > t) { t = r.bottom; hd = h; } }
    if (hd !== seen && RO) { RO.disconnect(); hd && RO.observe(hd); seen = hd; }
    /* no header yet: a page that is still opening. Wait up to a second for it, unseen; a page without one gets the bar at the top edge. */
    if (!t) { noH = noH || Date.now(); if (Date.now() - noH < 1000) { box.style.visibility = "hidden"; setTimeout(lift, 50); return; } } else noH = 0;
    box.style.visibility = "";
    const y = Math.round(t ? t + 6 : 12); if (y !== topPx) { topPx = y; document.documentElement.style.setProperty("--owrb-top", t ? y + "px" : "calc(env(safe-area-inset-top,0px) + 12px)"); }
    const m = document.querySelector("main"), full = !m || /^\/(feed(\/.*)?)?$/.test(location.pathname) || !!document.querySelector('[data-ow="ow-sheet"],[data-ow="world-feed"],.mapboxgl-map') || m.getBoundingClientRect().height <= innerHeight + 4 && getComputedStyle(m).overflow === "hidden", old = padPx > 0 ? padPx - (box.offsetHeight + 8) : null;
    const base = m && padPx <= 0 ? parseFloat(getComputedStyle(m).paddingTop) || 0 : old == null ? 0 : old, want = full ? 0 : Math.round(base + box.offsetHeight + 8);
    if (want !== padPx) { padPx = want; document.documentElement.classList.toggle("ow-ridebar-pad", want > 0); document.documentElement.style.setProperty("--owrb-pad", want + "px"); }
  };
  const draw = () => { draw1(); lift(); };
  const draw1 = () => {
    if (!box.isConnected && document.body) document.body.appendChild(box);
    const on = !!(me && ride && Date.now() - okAt < 18e4 && !own() && !OFF.test(location.pathname) && !typing());
    if (box.hidden === on) box.hidden = !on; document.documentElement.classList.toggle("ow-ridebar-on", on);
    if (!on) return;
    const [a, b] = say(ride), k = [ride.id, ride.phase, a, b, pic(ride)].join("|"); if (k === shown && box.firstChild) return; shown = k;
    const l = document.createElement("a"); l.href = "/rides/r/" + ride.id; l.setAttribute("data-ow", "ride-bar"); l.setAttribute("data-phase", ride.phase); l.className = ride.phase === "look" ? "rb-look" : "";
    l.setAttribute("aria-label", T("Back to your ride. ", "Volver a su viaje. ") + a + (b ? ". " + b : ""));
    const i = document.createElement("img"); i.src = pic(ride); i.alt = ""; i.onerror = () => { i.onerror = null; i.src = "/ow-cls-sedan-van1.webp"; };
    const t = document.createElement("span"); t.className = "rb-t"; const h = document.createElement("b"); h.textContent = a; t.appendChild(h); if (b) { const s = document.createElement("small"); s.textContent = b; t.appendChild(s); }
    const g = document.createElement("span"); g.className = "rb-go"; g.textContent = T("Open", "Abrir"); l.append(i, t, g);
    l.onclick = (ev) => { if (ev.metaKey || ev.ctrlKey || ev.button) return; ev.preventDefault(); try { history.pushState({}, "", l.getAttribute("href")); window.dispatchEvent(new PopStateEvent("popstate")); } catch { location.href = l.href; } draw(); };
    if (box.firstChild) l.style.animation = "none";
    box.replaceChildren(l);
  };
  const ask = async () => {
    if (busy || !me || document.visibilityState !== "visible") return; busy = !0; const my = ++seq, who = me;
    let r = null; try { r = await Promise.race([sb.rpc("ride_active_for_me"), new Promise((z) => setTimeout(() => z(null), 12e3))]); } catch {}
    busy = !1; if (my !== seq || who !== me) return;
    /* a failed read says nothing: keep what we had, at most three minutes */
    if (r && !r.error) { const was = ride, now = r.data && r.data.id ? r.data.id : null; if (was && was.id !== now && (was.phase === "trip" || was.phase === "ending")) try { window.dispatchEvent(new Event("ow-ride-done")); } catch {} ride = r.data && r.data.id ? { ...r.data, skew: r.data.now ? Date.now() - new Date(r.data.now).getTime() : 0 } : null; okAt = Date.now(); }
    next = Date.now() + (ride || /^\/rides/.test(location.pathname) ? 15e3 : 6e4) / TESTFAST; draw();
  };
  const who = (id) => { if (id === me) return; me = id; seq++; busy = !1; ride = null; shown = ""; box.replaceChildren(); draw(); id && ask(); };
  try { sb.auth.getSession().then((x) => who((x && x.data && x.data.session && x.data.session.user.id) || null), () => {}); sb.auth.onAuthStateChange((_e, s) => who((s && s.user && s.user.id) || null)); } catch {}
  document.addEventListener("visibilitychange", () => { document.visibilityState === "visible" && ask(); });
  document.addEventListener("focusin", draw); document.addEventListener("focusout", () => setTimeout(draw, 60));
  window.addEventListener("ow-ride-changed", () => ask());
  setInterval(() => {
    const p = location.pathname; if (p !== path) { const left = /^\/rides\/(r|request)/.test(path); path = p; noH = 0; left && ask(); }
    Date.now() > next && ask(); draw();
  }, 700);
}
