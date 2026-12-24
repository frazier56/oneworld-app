// aff1 (Lee, 23 Dec 22:22): one account, one QR code. Name, email and phone come from the account, nobody types them twice.
import { b as Y, u as Q, a as R, j as a, W as t, L as LK, y as PP, s as SB } from "./index-DpAwH6VP.js";
import { x as OWX } from "./country-C30ONZn-.js";
import { B as BL } from "./BackLink-CLcv0jle.js";
const ME = "/rides/affiliate/", W3 = "https://www.oneworldlabs.ai", PLAY = "https://play.google.com/store/apps/details?id=ai.oneworldlabs.app";
const P = "btn-primary flex min-h-[48px] w-full items-center justify-center text-center text-[15px]", G = "btn-ghost flex min-h-[48px] w-full items-center justify-center text-center text-[15px]";
const nat = () => { try { return !!(window.__owNativeApp && window.__owNativeApp()) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch { return !1; } };
const wait = (link) => W3 + "/oneridewaitlist/?r=" + link;
let lib = null;
const qrLib = () => (window.qrcode ? Promise.resolve() : lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/onerideqr/qr.js"; s.onload = ok; s.onerror = () => { lib = null; no(new Error("qr")); }; document.head.append(s); })));
function draw(url) {
  const q = window.qrcode(0, "M"); q.addData(url); q.make();
  const n = q.getModuleCount(), k = 24, o = 4 * k, c = document.createElement("canvas"); c.width = c.height = n * k + 2 * o;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#0B0F1A";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) q.isDark(y, x) && g.fillRect(o + x * k, o + y * k, k, k);
  return c.toDataURL("image/png");
}
const cop = (e, n) => Number(n || 0).toLocaleString(e === "en" ? "en-US" : "es-CO");
const Cash = ({ e, c }) => a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-cash", children: [
  a.jsx("h2", { className: "text-[20px] font-extrabold leading-tight", children: t(e, "Driver referral bonus", "Bono por referir conductores") }),
  a.jsx("p", { className: "mt-2 text-[15px] leading-snug", children: t(e, "Refer a driver and get 100,000 pesos, paid to your bank account, after they complete 20 paid rides.", "Refiera a un conductor y gane 100.000 pesos, directo a su banco, cuando complete 20 viajes pagados.") }),
  c && c.people.length ? a.jsx("div", { "data-ow": "aff-cash-people", className: "mt-3", children: c.people.map((p, i) => a.jsxs("div", { style: { padding: "10px 0", borderTop: "1px solid rgba(128,128,128,.2)" }, children: [
    a.jsxs("div", { className: "text-[14.5px]", style: { display: "flex", justifyContent: "space-between", gap: 12 }, children: [a.jsx("b", { style: { overflowWrap: "anywhere" }, children: p.name || t(e, "Driver", "Conductor") }), a.jsx("span", { className: "font-semibold tabular-nums", style: { whiteSpace: "nowrap" }, children: p.paid ? t(e, "Paid", "Pagado") : p.done ? t(e, "Earned", "Ganado") : p.rides + " / " + c.need + t(e, " rides", " viajes") })] }),
    a.jsx("div", { "aria-hidden": !0, style: { height: 6, borderRadius: 99, marginTop: 7, background: "rgba(128,128,128,.2)", overflow: "hidden" }, children: a.jsx("div", { style: { height: "100%", borderRadius: 99, width: (p.done ? 100 : p.rides / c.need * 100) + "%", background: "linear-gradient(90deg,#0d9488,#14b8a6)" } }) })] }, i)) }) : null,
  a.jsx("p", { className: "mt-2 text-[13px] leading-snug opacity-75", children: t(e, "Limited time offer.", "Oferta por tiempo limitado.") })] });
const Offer = ({ e }) => a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-offer", children: [
  a.jsx("h2", { className: "text-[20px] font-extrabold leading-tight", children: t(e, "Get your QR code and earn", "Obtenga su código QR y gane") }),
  a.jsx("p", { className: "mt-2 text-[15px] leading-snug", children: t(e, "10 dollars in ride credit for every driver who joins with your QR code and gets approved. 25 dollars more for every 10 drivers.", "10 dólares en créditos para viajes por cada conductor que se una con su código QR y sea aprobado. 25 dólares más por cada 10 conductores.") }),
  a.jsx("p", { className: "mt-2 text-[15px] leading-snug", "data-ow": "aff-if-driver", children: t(e, "Do you drive with OneRide? You get 100,000 pesos instead, paid to your bank account, after they complete 20 paid rides.", "¿Usted conduce con OneRide? En su lugar gana 100.000 pesos, directo a su banco, cuando completen 20 viajes pagados.") }),
  a.jsx("p", { className: "mt-2 text-[13px] leading-snug opacity-75", children: t(e, "Everyone has their own QR code, so we know who invited each driver. Limited time offer.", "Cada persona tiene su propio código QR, así sabemos quién invitó a cada conductor. Oferta por tiempo limitado.") })] });
function Out({ e }) {
  const app = (() => { try { return window.owIdReturn ? window.owIdReturn.appLink(ME) : null; } catch { return null; } })();
  return a.jsxs("section", { "data-ow": "aff-out", className: "card mt-3 !p-5", children: [
    a.jsx("p", { className: "text-[14.5px] leading-snug", children: t(e, "Your QR code belongs to your One World account. Create it once and you come right back here.", "Su código QR pertenece a su cuenta de One World. Créela una vez y vuelve directo aquí.") }),
    a.jsxs("div", { className: "mt-4 space-y-2.5", children: [
      a.jsx(LK, { to: "/join?next=" + encodeURIComponent(ME), "data-ow": "aff-join", className: P, children: t(e, "Create account", "Crear cuenta") }),
      a.jsx(LK, { to: "/signin?next=" + encodeURIComponent(ME), "data-ow": "aff-signin", className: G, children: t(e, "Sign in", "Ingresar") }),
      app ? a.jsx("a", { href: app, "data-ow": "aff-app", className: G, children: t(e, "Open the One World app", "Abrir la app One World") }) : null] })] });
}
export function film(l, T) {
  if (document.querySelector("[data-ow=film]")) return;
  let cur = l; const F = W3 + "/earn/oneride", back = document.activeElement, o = document.createElement("div"), v = document.createElement("video"), x = document.createElement("button"), ov = document.body.style.overflow;
  o.setAttribute("data-ow", "film"); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", T("OneRide video", "Video de OneRide"));
  o.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#06080d;color:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)";
  x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", T("Close", "Cerrar")); x.style.cssText = "flex:none;width:48px;height:48px;border-radius:999px;background:rgba(255,255,255,.14);color:#fff;font-size:26px;line-height:1";
  v.controls = !0; v.playsInline = !0; v.setAttribute("playsinline", ""); v.preload = "auto"; v.style.cssText = "flex:1;min-height:0;width:100%;object-fit:contain;background:#06080d";
  v.onerror = () => { if (v.src.endsWith("-es.mp4")) set("en", !0); };
  const bar = document.createElement("div"), pick = document.createElement("div"), bs = [["en", "English"], ["es", "Español"]].map(([k, n]) => { const b = document.createElement("button"); b.type = "button"; b.lang = k; b.textContent = n; b.setAttribute("data-ow", "film-" + k); b.onclick = () => { if (cur !== k) set(k, !0); }; pick.append(b); return b; });
  bar.style.cssText = "flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 8px 8px 14px"; pick.setAttribute("role", "group"); pick.setAttribute("aria-label", T("Video language", "Idioma del video")); pick.style.cssText = "display:flex;gap:4px;padding:3px;border-radius:999px;background:rgba(255,255,255,.14)";
  const set = (k, go) => { cur = k; bs.forEach((b) => { const on = b.lang === k; b.setAttribute("aria-pressed", on); b.style.cssText = "min-height:44px;padding:0 18px;border-radius:999px;font-weight:700;font-size:15px;color:" + (on ? "#06201d" : "#fff") + ";background:" + (on ? "#5EEAD4" : "transparent"); }); v.poster = F + (k === "es" ? "-es.jpg" : ".jpg"); v.src = F + (k === "es" ? "-es.mp4" : ".mp4"); go && v.play().catch(() => {}); };
  const end = () => { document.removeEventListener("keydown", key, !0); window.removeEventListener("popstate", end); v.onerror = null; v.pause(); v.removeAttribute("src"); v.load(); document.body.style.overflow = ov; o.remove(); back && back.isConnected && back.focus && back.focus(); };
  const key = (k) => { if (k.key === "Escape") { k.stopPropagation(); end(); } else if (k.key === "Tab") { const L = [...bs, x, v], i = L.indexOf(document.activeElement); k.preventDefault(); L[(i + (k.shiftKey ? -1 : 1) + L.length) % L.length].focus(); } };
  x.onclick = end; document.addEventListener("keydown", key, !0); window.addEventListener("popstate", end); bar.append(pick, x); o.append(bar, v); set(l); document.body.appendChild(o); document.body.style.overflow = "hidden"; x.focus(); v.play().catch(() => {});
}
function Card({ e, c, m }) {
  const [img, setImg] = R.useState(""), [cp, setCp] = R.useState(!1), l = e === "en" ? "en" : "es";
  R.useEffect(() => { let on = !0; qrLib().then(() => { on && setImg(draw(wait(c.code))); }).catch(() => {}); return () => { on = !1; }; }, [c.code]);
  const share = async () => {
    const text = t(e, "Drivers: scan or tap to join the OneRide wait list.", "Conductores: escaneen o toquen para unirse a la lista de espera de OneRide.");
    if (navigator.share) { try { await navigator.share({ text, url: wait(c.code) }); return; } catch (x) { if (x && x.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(wait(c.code)); setCp(!0); setTimeout(() => setCp(!1), 2000); } catch { window.location.href = "https://wa.me/?text=" + encodeURIComponent(text + " " + wait(c.code)); }
  };
  const n = (k, v, w) => a.jsxs("div", { "data-ow": "aff-" + k, style: { borderRadius: 16, padding: "10px 6px", textAlign: "center", background: "rgba(20,184,166,.12)" }, children: [a.jsx("b", { className: "text-[20px] font-black tabular-nums", style: { display: "block" }, children: v }), a.jsx("span", { className: "text-[12.5px] font-semibold", style: { opacity: .8 }, children: w })] });
  const SQ = { minHeight: 64, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "8px 10px", background: "rgba(128,128,128,.13)", lineHeight: 1.2 }, sq = "ow-tap text-[14.5px] font-bold";
  return a.jsxs(a.Fragment, { children: [
    a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-card", children: [
      a.jsx("h2", { className: "text-[19px] font-extrabold leading-tight", style: { textAlign: "center", overflowWrap: "anywhere" }, children: c.name }),
      a.jsx("div", { style: { background: "#fff", borderRadius: 22, padding: 6, margin: "12px auto 0", maxWidth: 300, aspectRatio: "1", boxShadow: "0 10px 30px rgba(0,0,0,.14)" }, children: img ? a.jsx("img", { src: img, "data-ow": "aff-qr", alt: t(e, "Your OneRide QR code", "Su código QR de OneRide"), style: { width: "100%", display: "block" } }) : null }),
      a.jsx("p", { className: "mt-3 text-[14px] font-semibold", style: { textAlign: "center" }, children: t(e, "Drivers scan this to join the wait list.", "Los conductores escanean esto para unirse a la lista.") }),
      a.jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }, children: [
        a.jsx("button", { type: "button", onClick: share, "data-ow": "aff-share", className: sq, style: SQ, children: cp ? t(e, "Link copied", "Enlace copiado") : t(e, "Share QR code", "Compartir código QR") }),
        a.jsx("button", { type: "button", onClick: () => film(e === "es" || e === "co" ? "es" : "en", (x, y) => t(e, x, y)), "data-ow": "aff-video", className: sq, style: SQ, children: t(e, "Watch video", "Ver video") })] })] }),
    a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-stats", children: [
      a.jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [n("scans", c.scans || 0, t(e, "Scans", "Escaneos")), n("joined", c.joined, t(e, "On the list", "En la lista")), n("approved", c.approved, t(e, "Approved", "Aprobados")), m ? n("earned", cop(e, m.earned), t(e, "Pesos earned", "Pesos ganados")) : n("earned", "$" + Number(c.earned), t(e, "Ride credit", "Créditos"))] }),
      m ? null : a.jsx("p", { className: "mt-3 text-[13px] leading-snug opacity-75", children: t(e, "Your credit is recorded now. You can use it once payments open in the app.", "Sus créditos quedan registrados. Los usa cuando abran los pagos en la app.") })] }),
    !nat() && /Android/.test(navigator.userAgent) ? a.jsx("a", { href: PLAY, "data-ow": "aff-install", className: G + " mt-3", children: t(e, "Install the app", "Instalar la app") }) : null] });
}
function Mine({ e, uid }) {
  const [d, setD] = R.useState(void 0), [bz, setBz] = R.useState(!1), [er, setEr] = R.useState(""), lk = R.useRef(!1), live = R.useRef(!0);
  const load = R.useCallback(async () => { let r; try { r = await SB.rpc("ride_affiliate_me"); } catch { r = { error: 1 }; } live.current && setD((o) => (r.error ? o || null : r.data)); }, [uid]);
  R.useEffect(() => { live.current = !0; load(); const f = () => { document.visibilityState === "visible" && load(); }; document.addEventListener("visibilitychange", f); return () => { live.current = !1; document.removeEventListener("visibilitychange", f); }; }, [load]);
  const go = async () => {
    if (lk.current) return; lk.current = !0; setBz(!0); setEr(""); let r; try { r = await SB.rpc("ride_affiliate_request"); } catch { r = { error: 1 }; }
    lk.current = !1; if (!live.current) return; setBz(!1); const x = r && !r.error && r.data;
    if (x && x.ok) { setD((o) => ({ ...o, card: x.card })); window.scrollTo(0, 0); } else setEr(x ? x.reason : "net");
  };
  if (d === void 0) return a.jsx("div", { className: "card mt-3 !p-5", role: "status", children: t(e, "Loading…", "Cargando…") });
  if (d === null) return a.jsxs("div", { className: "card mt-3 !p-5", role: "alert", children: [a.jsx("p", { className: "text-[14.5px]", children: t(e, "This did not load. Check your internet.", "No se pudo cargar. Revise su internet.") }), a.jsx("button", { type: "button", onClick: () => { setD(void 0); load(); }, className: P + " mt-3", children: t(e, "Try again", "Intentar de nuevo") })] });
  if (d.card) return a.jsxs(a.Fragment, { children: [a.jsx(Card, { e, c: d.card, m: d.cash }), d.driver ? a.jsx(Cash, { e, c: d.cash }) : null] });
  const need = !d.name || /@/.test(d.name) || !d.phone, row = (k, v, w) => a.jsxs("div", { "data-ow": "aff-me-" + k, style: { display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderBottom: "1px solid rgba(128,128,128,.18)" }, children: [a.jsx("span", { className: "text-[14px]", style: { opacity: .75 }, children: w }), a.jsx("b", { className: "text-[14.5px]", style: { overflowWrap: "anywhere", textAlign: "right" }, children: v || t(e, "Missing", "Falta") })] });
  const off = d.off || er === "off";
  return a.jsxs(a.Fragment, { children: [a.jsx(d.driver ? Cash : Offer, { e }), a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-request", children: [
    row("name", d.name, t(e, "Name", "Nombre")), row("email", d.email, t(e, "Email", "Correo")), row("phone", d.phone, t(e, "Phone", "Teléfono")),
    off ? a.jsx("p", { role: "alert", className: "mt-3 text-[14px] font-semibold", children: t(e, "Your QR code is turned off. Write to support.", "Su código QR está desactivado. Escriba a soporte.") }) : need || er === "name" || er === "phone"
      ? a.jsxs(a.Fragment, { children: [a.jsx("p", { className: "mt-3 text-[14px]", children: t(e, "Add what is missing in Settings, then come back.", "Agregue lo que falta en Configuración y vuelva.") }), a.jsx(LK, { to: PP("oneride", "/settings"), "data-ow": "aff-settings", className: P + " mt-3", children: t(e, "Open Settings", "Abrir Configuración") })] })
      : a.jsx("button", { type: "button", disabled: bz, onClick: go, "data-ow": "aff-go", className: P + " mt-4", children: bz ? t(e, "One moment…", "Un momento…") : t(e, "Request my QR code", "Solicitar mi código QR") }),
    er === "net" ? a.jsx("p", { role: "alert", className: "mt-2 text-[13.5px] font-semibold text-rose-600 dark:text-rose-300", children: t(e, "It did not go through. Check your internet and try again.", "No se pudo enviar. Revise su internet e intente de nuevo.") }) : null] })] });
}
export default function Affiliate() {
  const { lang: e } = Y(); OWX(e); const { userId: u, loading: ld } = Q();
  return a.jsxs("div", { className: "mx-auto max-w-lg pb-24", "data-ow": "aff", children: [
    a.jsx("div", { className: "flex", children: a.jsx(BL, { to: PP("oneride", ""), label: t(e, "Back", "Atrás") }) }),
    a.jsx("h1", { className: "mt-1 text-[24px] font-extrabold leading-tight", children: t(e, "Affiliates", "Afiliados") }),
    u ? a.jsx(Mine, { e, uid: u }, u) : ld ? null : a.jsxs(a.Fragment, { children: [a.jsx(Offer, { e }), a.jsx(Out, { e })] })] });
}
