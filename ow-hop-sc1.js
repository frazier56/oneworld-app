/* sc1 (1 Jan 2027, Lee's order, job B): one shared piece for every link from one app to another.
   hop(to, {fill})  remembers where the person was, carries the data, opens the other app.
   The first time in an app a small card says what it does and offers the way back. The phone's Back does the same.
   HopRow(jsx, props) draws the button, or one chip per choice. No page needs its own copy of any of this. */
const RET = "ow-hop-ret", SEEN = "ow-hop-seen", PAY = "ow-hop-pay", JOB = "oj:contract-form:new", TTL = 30 * 6e4;
const APPS = [
  ["/jobs", "OneJob", "Hire someone, agree on the price and sign the contract.", "Contrate a alguien, acuerde el precio y firme el contrato."],
  ["/pay", "OnePay", "Send money or get paid with a phone number.", "Envíe dinero o cobre con un número de celular."],
  ["/rides", "OneRide", "Book a private driver at a price you both agree on.", "Reserve un conductor privado a un precio que ambos acuerdan."],
  ["/events", "OneEvent", "Host events and sell tickets.", "Organice eventos y venda entradas."],
  ["/rentals", "OneHome", "Rent a place, or rent yours out.", "Arriende un inmueble, o ponga el suyo en arriendo."],
  ["/sales", "OneHome", "Buy a home, or sell yours.", "Compre vivienda, o venda la suya."],
  ["/home", "OneHome", "Rent, buy or sell a home.", "Arriende, compre o venda vivienda."],
  ["/onescore", "OneScore", "One number for your reputation, the same in every app.", "Un solo número para su reputación, igual en todas las apps."],
  ["/business", "One Business", "Your business in one place.", "Su negocio en un solo lugar."],
];
const sg = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch { return null; } };
const ss = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); return !0; } catch { return !1; } };
const appOf = (p) => APPS.find((a) => p === a[0] || p.startsWith(a[0] + "/")) || ["/", "One World", "", ""];
const es = (l) => l === "co" || l === "es";
const idx = () => { try { return Number((history.state || {}).idx) || 0; } catch { return 0; } };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const uidNow = () => { try { const v = JSON.parse(localStorage.getItem("sb-wseblryyqxawvbjmylbo-auth-token") || "null"); return (v && v.user && v.user.id) || ""; } catch { return ""; } };
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== void 0 && v !== null && v !== ""));

/* what was already typed in the other app stays; only the fields we carry are replaced */
function fillJob(f) {
  const old = sg(JOB), fresh = old && old.s && Date.now() - new Date(old.at).getTime() < TTL ? old.s : {};
  const p = f.person, m = f.invite;
  const who = p && p.id ? { selRecipId: p.id, selRecipName: p.name || "", selRecipHasAccount: !0, invMode: !1, invName: "", invEmail: "", invPhone: "" }
    : m ? { selRecipId: null, selRecipName: "", invMode: !0, invName: m.name || "", invEmail: m.email || "", invPhone: m.phone || "", invPhoneValid: !!m.phone } : {};
  return ss(JOB, { at: new Date().toISOString(), v: 1, s: { ...fresh, previewOpen: !1, ...clean({ title: f.title && String(f.title).slice(0, 80), role: f.role || "payer",
    desc: f.desc ? "<p>" + esc(f.desc) + "</p>" : "", date: f.date, sameDay: f.date ? !0 : void 0, building: f.building, address: f.address,
    price: f.price != null && Number(f.price) > 0 ? String(f.price) : "", currency: f.currency }), ...who } });
}
function fillRide(f) {
  const u = f.uid || uidNow(); if (!u) return !1;
  const K = "ow_ride_draft_" + u, old = sg(K), keep = old && Date.now() - old.since < TTL ? old : {};
  const d = { ...keep, since: Date.now(), ...clean({ pu: f.from, dr: f.to, dt: f.date, tm: f.time }) };
  d.gg && typeof d.gg === "object" && (d.gg = { ...d.gg, dr: null, ...(f.from ? { pu: null } : {}) });
  return ss(K, d);
}
const fillPay = (f) => ss(PAY, { at: Date.now(), u: f.uid || uidNow(), f });
/* OnePay reads this once when it opens */
export function takePay(uid) {
  let v = sg(PAY); ss(PAY, null);
  /* coming back from the contract: the payment that was being typed */
  const k = sg(PAY + "-left"); k && ss(PAY + "-left", null);
  if (!v && k && k.p === location.pathname && idx() <= k.i) v = k;
  if (!v) return null;
  return v.f && Date.now() - v.at < TTL && (!v.u || !uid || v.u === uid) ? v.f : null;
}
export const TO = { job: "/jobs/qr?new=1", pay: "/pay?side=pay", ride: "/rides/request", score: "/onescore/score" };
/* OnePay says Coming soon inside the Android app (open list W17c). A link to a closed door is not shown. */
export const payOpen = () => { try { return !(window.__owNativeApp && window.__owNativeApp()); } catch { return !0; } };
let busy = 0, last = null;
/* the part of the page that was scrolled: a sliding sheet keeps its own place, the page keeps its own */
document.addEventListener("click", (e) => { const n = e.target && e.target.closest && e.target.closest('[data-ow^="hop-"]'); last = n && !n.closest('[data-ow="hop-card"]') ? n : null; }, !0);
const scr = (n) => { for (n = n && n.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowY) || n.getAttribute("data-ow") === "sheet-body") return n; return null; };
const inner = () => { const s = last && last.isConnected ? scr(last) : null, w = s && s.closest("[data-snap]"); return s ? { ow: last.getAttribute("data-ow"), y: Math.round(s.scrollTop), snap: w ? w.getAttribute("data-snap") : "" } : null; };
const nav = (to, rep) => {
  const st = { usr: null, key: Math.random().toString(36).slice(2, 10), idx: idx() + (rep ? 0 : 1) };
  history[rep ? "replaceState" : "pushState"](st, "", to); window.dispatchEvent(new PopStateEvent("popstate", { state: st }));
};
export function hop(kind, o = {}) {
  if (Date.now() - busy < 700) return; busy = Date.now();
  const f = o.fill || {};
  kind === "job" ? fillJob(f) : kind === "pay" ? fillPay(f) : kind === "ride" && fillRide(f);
  const to = o.to || TO[kind] || "/";
  /* the form being left says where it must reopen, so Back finds it as it was */
  if (o.backTo) try { history.replaceState(history.state, "", o.backTo); } catch {}
  const here = location.pathname + location.search + location.hash, a = appOf(location.pathname), b = appOf(to.split("?")[0]);
  ss(PAY + "-left", o.keep ? { at: Date.now(), u: uidNow(), f: o.keep, p: location.pathname, i: idx() } : null);
  ss(RET, { path: here, y: Math.round(window.scrollY || 0), i: idx(), from: a[1], at: Date.now(), in: inner() });
  nav(to);
  window.scrollTo(0, 0);
  let first = !0; try { first = !(localStorage.getItem(SEEN) || "").split(",").includes(b[0]); } catch {}
  if (first && a[1] !== b[1]) setTimeout(() => card(o.lang || "en", a, b), 450);
}
export function back() {
  const r = sg(RET); shut();
  if (!r) return history.back();
  const n = r.i - idx();
  n < 0 ? history.go(n) : nav(r.path, !0);
}
let box = null, off = null;
function shut() { off && off(); off = null; box && box.remove(); box = null; }
function card(lang, a, b) {
  shut(); const s = es(lang), T = (x, y) => (s ? y : x);
  if (!location.pathname.startsWith(b[0])) return;
  try { const v = (localStorage.getItem(SEEN) || "").split(",").filter(Boolean); v.includes(b[0]) || localStorage.setItem(SEEN, [...v, b[0]].join(",")); } catch {}
  const dark = document.documentElement.classList.contains("dark"), path = location.pathname;
  box = document.createElement("div"); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", b[1]); box.setAttribute("data-ow", "hop-card");
  box.style.cssText = "position:fixed;left:12px;right:12px;margin:0 auto;max-width:420px;bottom:calc(118px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-height:calc(100dvh - 200px);overflow-y:auto;border-radius:22px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);border:1px solid " + (dark ? "rgba(255,255,255,.16);background:#151A26;color:#fff" : "rgba(11,15,26,.10);background:#fff;color:#0B0F1A");
  const el = (t, css, x) => { const n = document.createElement(t); n.style.cssText = css; x != null && (n.textContent = x); return n; };
  box.append(el("p", "margin:0;font-size:17px;font-weight:800;line-height:1.25", T("You are in ", "Está en ") + b[1]),
    el("p", "margin:4px 0 0;font-size:14.5px;line-height:1.4", s ? b[3] : b[2]),
    el("p", "margin:8px 0 0;font-size:13px;line-height:1.4;opacity:.75", T("The profile button below always opens your own profile.", "El botón de perfil de abajo siempre abre su propio perfil.")));
  const row = el("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:14px");
  const btn = (x, ow, main, fn) => { const n = el("button", "flex:1 1 9em;min-height:46px;border-radius:999px;padding:8px 14px;font:inherit;font-size:14.5px;font-weight:700;line-height:1.2;cursor:pointer;" + (main ? "border:0;background:" + (dark ? "#fff;color:#0B0F1A" : "#0B0F1A;color:#fff") : "background:transparent;color:inherit;border:1.5px solid " + (dark ? "rgba(255,255,255,.35)" : "rgba(11,15,26,.28)")), x); n.type = "button"; n.setAttribute("data-ow", ow); n.onclick = fn; return n; };
  row.append(btn(T("Back to ", "Volver a ") + a[1], "hop-back", !1, back), btn(T("Continue", "Continuar"), "hop-go", !0, shut)); box.append(row);
  document.body.append(box);
  const out = (e) => { box && !box.contains(e.target) && shut(); }, key = (e) => { e.key === "Escape" && shut(); }, app = (p) => (p.startsWith(b[0]) ? 1 : 0);
  const tick = setInterval(() => { app(location.pathname) || shut(); }, 250);
  setTimeout(() => document.addEventListener("pointerdown", out, !0), 0); document.addEventListener("keydown", key);
  off = () => { clearInterval(tick); document.removeEventListener("pointerdown", out, !0); document.removeEventListener("keydown", key); };
}
/* back at the page we came from, by our button or by the phone: same place on the page */
window.addEventListener("popstate", () => {
  const r = sg(RET); if (!r || location.pathname + location.search + location.hash !== r.path || idx() > r.i) return;
  shut(); ss(RET, null);
  let n = 0; const go = () => { if (Math.abs((window.scrollY || 0) - r.y) < 4 || n++ > 40) return; document.documentElement.scrollHeight - innerHeight >= r.y - 4 && window.scrollTo(0, r.y); setTimeout(go, 75); };
  r.y > 0 && setTimeout(go, 60);
  if (!r.in) return;
  let m = 0, pulled = !1; const put = () => {
    if (m++ > 50) return; const n = document.querySelector('[data-ow="' + r.in.ow + '"]'), s = scr(n), w = s && s.closest("[data-snap]");
    if (!s) return void setTimeout(put, 90);
    if (w && r.in.snap && w.getAttribute("data-snap") !== r.in.snap && !pulled) { pulled = !0; const g = w.querySelector('[data-ow="sheet-grab"]'); g && g.click(); return void setTimeout(put, 380); }
    s.scrollTop = r.in.y; Math.abs(s.scrollTop - r.in.y) > 4 && setTimeout(put, 90);
  };
  setTimeout(put, 120);
});
/* the one look for these links. items: [[label, fn], ...]; one item = a button, more = a title with chips */
export function HopRow(j, { title, sub, items, ow }) {
  const one = items.length === 1;
  const chev = j.jsx("span", { "aria-hidden": !0, style: { flex: "none", fontSize: 20, opacity: .45 }, children: "›" });
  const txt = j.jsxs("span", { style: { minWidth: 0, flex: 1, textAlign: "left" }, children: [
    j.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }, children: title }),
    sub ? j.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13, opacity: .72, lineHeight: 1.35, overflowWrap: "anywhere" }, children: sub }) : null] });
  const shell = { borderRadius: 18, padding: "13px 14px", width: "100%", minWidth: 0, border: "1px solid rgba(127,127,127,.32)", color: "inherit", background: "transparent", font: "inherit" };
  return one ? j.jsxs("button", { type: "button", "data-ow": ow, onClick: items[0][1], className: "ow-tap", style: { ...shell, display: "flex", alignItems: "center", gap: 10, minHeight: 56, cursor: "pointer" }, children: [txt, chev] })
    : j.jsxs("section", { "data-ow": ow, style: shell, children: [txt, j.jsx("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }, children: items.map(([l, fn]) => j.jsx("button", { type: "button", onClick: fn, className: "ow-tap", style: { minHeight: 44, borderRadius: 999, padding: "8px 16px", border: "1.5px solid rgba(127,127,127,.5)", background: "transparent", color: "inherit", font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }, children: l }, l)) })] });
}
/* local date and time where the thing happens, and the pickup time some minutes before it */
export function whenAt(iso, tz, minus = 0) {
  if (!iso) return {}; const d = new Date(new Date(iso).getTime() - minus * 6e4); if (isNaN(d)) return {};
  try { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz || void 0, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, past: d.getTime() < Date.now() }; } catch { return tz ? whenAt(iso, "", minus) : {}; }
}
