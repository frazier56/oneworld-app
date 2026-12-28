// aff1 (Lee, 23 Dec 22:22): one account, one QR code. Name, email and phone come from the account, nobody types them twice.
import { b as Y, u as Q, a as R, j as a, W as t, L as LK, y as PP, s as SB, e9 as TEL } from "./index-DpAwH6VP.js";
import { x as OWX } from "./country-C30ONZn-.js";
import { B as BL } from "./BackLink-CLcv0jle.js";
const ME = "/rides/affiliate/", W3 = "https://www.oneworldlabs.ai", PLAY = "https://play.google.com/store/apps/details?id=ai.oneworldlabs.app";
const P = "btn-primary flex min-h-[48px] w-full items-center justify-center text-center text-[15px]", G = "btn-ghost flex min-h-[48px] w-full items-center justify-center text-center text-[15px]";
const nat = () => { try { return !!(window.__owNativeApp && window.__owNativeApp()) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch { return !1; } };
const wait = (link) => W3 + "/oneridewaitlist/?r=" + link;
const INVK = "ow-aff-inv", invGet = () => { try { const q = new URLSearchParams(window.location.search).get("i"); if (q && /^[a-z2-9]{6}$/i.test(q.trim())) { localStorage.setItem(INVK, q.trim().toLowerCase()); } const v = localStorage.getItem(INVK); return v && /^[a-z2-9]{6}$/.test(v) ? v : null; } catch { return null; } }, invDrop = () => { try { localStorage.removeItem(INVK); } catch {} };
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
  a.jsx("p", { className: "mt-2 text-[15px] leading-snug", children: t(e, "$10 in ride credit for every driver who joins with your QR code and gets approved. $25 more for every 10 drivers.", "US$10 en créditos para viajes por cada conductor que se una con su código QR y sea aprobado. US$25 más por cada 10 conductores.") }),
  a.jsx("p", { className: "mt-2 text-[15px] leading-snug", "data-ow": "aff-if-driver", children: t(e, "Do you drive with OneRide? You get 100,000 pesos instead, paid to your bank account, after they complete 20 paid rides.", "¿Usted conduce con OneRide? En su lugar gana 100.000 pesos, directo a su banco, cuando completen 20 viajes pagados.") }),
  a.jsx("p", { className: "mt-2 text-[13px] leading-snug opacity-75", children: t(e, "Limited time offer.", "Oferta por tiempo limitado.") })] });
/* qr1 (Lee, 24 Dec 2026 12:32): the whole way to a QR code on one page. Nobody has to find Settings or this page again: signing up comes straight back here. */
const Steps = ({ e, at, bare }) => a.jsx("ol", { "data-ow": "aff-steps", "data-at": at, style: { listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 14 }, children: [
  [t(e, "Create your account", "Cree su cuenta"), t(e, "Free, about two minutes.", "Gratis, unos dos minutos.")],
  [t(e, "Request your QR code", "Solicite su código QR"), t(e, "Your name, email and phone are already filled in.", "Su nombre, correo y teléfono ya están puestos.")],
  [t(e, "Share it and earn", "Compártalo y gane"), t(e, "We review your request and alert you when it is ready.", "Revisamos su solicitud y le avisamos cuando esté listo.")],
].map(([h, p], i) => { const ok = i + 1 < at, on = i + 1 === at; return a.jsxs("li", { "aria-current": on ? "step" : void 0, style: { display: "flex", gap: 12, alignItems: "flex-start" }, children: [
  a.jsx("span", { "aria-hidden": !0, className: "text-[14px] font-extrabold", style: { flex: "none", width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", color: ok || on ? "#fff" : "inherit", background: ok ? "#15C2B2" : on ? "linear-gradient(135deg,#0d9488,#0B5F58)" : "rgba(128,128,128,.2)" }, children: ok ? "✓" : i + 1 }),
  a.jsxs("span", { style: { minWidth: 0 }, children: [a.jsxs("b", { className: "text-[15.5px]", style: { display: "block", lineHeight: 1.25, paddingTop: 4 }, children: [h, ok ? a.jsx("span", { className: "sr-only", children: t(e, " (done)", " (listo)") }) : null] }), ok || bare ? null : a.jsx("span", { className: "text-[14px]", style: { display: "block", opacity: .78, lineHeight: 1.35, marginTop: 2 }, children: p })] })] }, i); }) });
function Out({ e }) {
  const app = (() => { try { return window.owIdReturn ? window.owIdReturn.appLink(ME) : null; } catch { return null; } })();
  return a.jsxs("section", { "data-ow": "aff-out", className: "card mt-3 !p-5", children: [
    a.jsx(Steps, { e, at: 1 }),
    a.jsxs("div", { className: "mt-5 space-y-2.5", children: [
      a.jsx(LK, { to: "/join?next=" + encodeURIComponent(ME), "data-ow": "aff-join", className: P, children: t(e, "Create account", "Crear cuenta") }),
      a.jsx(LK, { to: "/signin?next=" + encodeURIComponent(ME), "data-ow": "aff-signin", className: G, children: t(e, "I have an account", "Ya tengo cuenta") }),
      app ? a.jsx("a", { href: app, "data-ow": "aff-app", className: G, children: t(e, "Open the One World app", "Abrir la app One World") }) : null] })] });
}
/* the round button in the middle of the footer, drawn as it looks, so people know how to come back */
const Way = ({ e }) => a.jsxs("div", { "data-ow": "aff-way", style: { display: "flex", alignItems: "center", gap: 12, marginTop: 16, padding: 12, borderRadius: 18, background: "rgba(128,128,128,.11)" }, children: [
  a.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", background: "linear-gradient(#3b3f45,#08090b)", boxShadow: "0 4px 12px rgba(0,0,0,.3)" }, children: a.jsxs("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", children: [a.jsx("path", { d: "M4 16v-4l2-5a2 2 0 0 1 1.9-1.3h8.200A2 2 0 0 1 18 7l2 5v4z" }), a.jsx("path", { d: "M4 12h16" }), a.jsx("circle", { cx: 8, cy: 17, r: 1.6 }), a.jsx("circle", { cx: 16, cy: 17, r: 1.6 })] }) }),
  a.jsx("p", { className: "text-[14px]", style: { lineHeight: 1.4 }, children: t(e, "To come back: tap the middle button at the bottom, then Invite drivers.", "Para volver: toque el botón del centro, abajo, y luego Invitar conductores.") })] });
const tel = (x) => { const m = /^\+57(\d{3})(\d{3})(\d{4})$/.exec(x || ""), u = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(x || ""); return m ? "+57 " + m[1] + " " + m[2] + " " + m[3] : u ? "+1 " + u[1] + " " + u[2] + " " + u[3] : x || ""; };
const when = (e, x) => { try { return new Date(x).toLocaleDateString(e === "en" ? "en-US" : e === "co" || e === "es" ? "es-CO" : e, { day: "numeric", month: "long" }); } catch { return ""; } };
function Ask({ e, d, onDone, inv, onInvGone }) {
  const W = window.owPhone, was = d.request && d.request.phone || d.phone || "", badN = !d.name || /@/.test(d.name);
  const first = R.useMemo(() => { const c = W ? [...W.list].sort((x, y) => y.dial.length - x.dial.length).find((x) => was.startsWith(x.dial)) : null; return { iso: c ? c.iso : W && W.tz() || e === "es" || e === "co" ? "CO" : "US", n: c ? was.slice(c.dial.length) : "" }; }, []);
  const [nm, setNm] = R.useState(badN ? "" : d.name), [iso, setIso] = R.useState(first.iso), [ph, setPh] = R.useState(first.n), [open, setOpen] = R.useState(!was), [bz, setBz] = R.useState(!1), [er, setEr] = R.useState(""), [it, setIt] = R.useState(""), [ct, setCt] = R.useState(""), lk = R.useRef(!1);
  const num = W ? W.n(iso, ph) : ph.replace(/\D/g, ""), okP = W ? W.ok(iso, num) : num.length > 7, full = W ? W.dial(iso) + num : num;
  const go = async () => {
    if (lk.current) return;
    if (badN && nm.trim().split(/\s+/).length < 2) return setEr("name");
    if (open && !okP) return setEr("phone");
    if (inv && !it) return setEr("interest");
    lk.current = !0; setBz(!0); setEr(""); let r;
    try { r = inv ? await SB.rpc("ride_affiliate_invite_use", { p_code: inv, p_name: badN ? nm.trim() : null, p_phone: open ? full : null, p_interest: it, p_city: ct.trim() || null }) : await SB.rpc("ride_affiliate_request", { p_name: badN ? nm.trim() : null, p_phone: open ? full : null }); } catch { r = { error: 1 }; }
    lk.current = !1; setBz(!1); const x = r && !r.error && r.data;
    if (x && x.ok) { inv && invDrop(); try { x.card && window.dispatchEvent(new Event("ow:aff-card")); } catch {} onDone(x); window.scrollTo(0, 0); } else { const w = x ? x.reason : "net"; w === "phone" && setOpen(!0); if (w === "invite") { invDrop(); onInvGone && onInvGone(); } setEr(w); }
  };
  const bad = (k, x) => er === k ? a.jsx("p", { role: "alert", "data-ow": "aff-err", className: "mt-1.5 text-[14px] font-bold text-rose-600 dark:text-rose-300", children: x }) : null;
  const row = (k, v, w, x) => a.jsxs("div", { "data-ow": "aff-me-" + k, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 46, borderBottom: "1px solid rgba(128,128,128,.18)" }, children: [a.jsx("span", { className: "text-[14px]", style: { opacity: .75 }, children: w }), a.jsxs("span", { style: { display: "flex", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", columnGap: 10, minWidth: 0 }, children: [a.jsx("b", { className: "text-[14.5px]", style: k === "phone" ? { whiteSpace: "nowrap" } : { overflowWrap: "anywhere", textAlign: "right" }, children: v }), x || null] })] });
  return a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-request", children: [
    inv ? null : a.jsx(Steps, { e, at: 2 }),
    a.jsx("h2", { className: (inv ? "" : "mt-5 ") + "text-[17px] font-extrabold", children: t(e, "Check your details", "Revise sus datos") }),
    badN ? a.jsxs("div", { className: "mt-3", children: [a.jsx("label", { htmlFor: "aff-name", className: "block text-[14px] font-semibold", children: t(e, "First and last name", "Nombre y apellido") }), a.jsx("input", { id: "aff-name", "data-ow": "aff-name", className: "input mt-1 w-full text-base", autoComplete: "name", maxLength: 60, value: nm, onChange: (x) => { setNm(x.target.value); setEr(""); } })] }) : row("name", d.name, t(e, "Name", "Nombre")),
    bad("name", t(e, "Write your first and last name.", "Escriba su nombre y apellido.")),
    row("email", d.email, t(e, "Email", "Correo")),
    open ? a.jsx("div", { className: "mt-3", "data-ow": "aff-phone", children: a.jsx(TEL, { label: t(e, "Mobile number", "Número de celular"), countryIso: iso, onCountry: (x) => { setIso(x); setEr(""); }, countryLabel: t(e, "Country calling code", "Código de país"), value: ph, placeholder: iso === "CO" ? "300 000 0000" : "", onChange: (x) => { setPh(x); setEr(""); } }) }) : row("phone", tel(was), t(e, "Phone", "Teléfono"), a.jsx("button", { type: "button", "data-ow": "aff-phone-edit", onClick: () => setOpen(!0), className: "ow-tap text-[14px] font-bold underline underline-offset-4", style: { minHeight: 44 }, children: t(e, "Change", "Cambiar") })),
    bad("phone", t(e, "Enter a mobile number we can reach you on.", "Escriba un número de celular donde podamos contactarlo.")),
    inv ? a.jsxs("div", { className: "mt-4", "data-ow": "aff-interest", children: [
      a.jsx("p", { id: "aff-it-l", className: "text-[14px] font-semibold", children: t(e, "What interests you most?", "¿Qué le interesa más?") }),
      a.jsx("div", { role: "radiogroup", "aria-labelledby": "aff-it-l", style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8, marginTop: 8 }, children: [["rides", t(e, "Rides", "Viajes")], ["events", t(e, "Events", "Eventos")], ["driver", t(e, "Driving", "Conducir")], ["affiliate", t(e, "Only affiliate", "Solo afiliado")]].map(([k, w]) => a.jsx("button", { type: "button", role: "radio", "aria-checked": it === k, "data-ow": "aff-it-" + k, onClick: () => { setIt(k); setEr(""); }, className: "ow-tap ow-edge rounded-2xl border-2 text-[14.5px] font-bold", style: { minHeight: 48, padding: "0 8px", background: it === k ? "rgba(20,184,166,.2)" : "transparent", borderColor: it === k ? "#0d9488" : void 0 }, children: w }, k)) }),
      bad("interest", t(e, "Choose one.", "Elija una.")),
      a.jsx("label", { htmlFor: "aff-city", className: "mt-4 block text-[14px] font-semibold", children: t(e, "Your city", "Su ciudad") }),
      a.jsx("input", { id: "aff-city", "data-ow": "aff-city", className: "input mt-1 w-full text-base", autoComplete: "address-level2", maxLength: 60, value: ct, onChange: (x) => setCt(x.target.value) })] }) : null,
    a.jsx("button", { type: "button", disabled: bz, onClick: go, "data-ow": "aff-go", className: P + " mt-5 disabled:opacity-50", children: bz ? t(e, "One moment…", "Un momento…") : inv ? t(e, "Get my QR code", "Obtener mi código QR") : t(e, "Request my QR code", "Solicitar mi código QR") }),
    bad("invite", t(e, "This invite link was already used or is no longer on. You can still request a QR code here.", "Este enlace de invitación ya fue usado o ya no está activo. Igual puede solicitar su código QR aquí.")),
    bad("busy", t(e, "Too many tries. Wait an hour and try again.", "Demasiados intentos. Espere una hora e intente de nuevo.")),
    bad("net", t(e, "It did not go through. Check your internet and try again.", "No se pudo enviar. Revise su internet e intente de nuevo.")),
    bad("many", t(e, "You have asked several times. Write to us in Messages.", "Ya lo pidió varias veces. Escríbanos en Mensajes."))] });
}
const Waiting = ({ e, r }) => a.jsxs("section", { className: "card mt-3 !p-5", "data-ow": "aff-waiting", role: "status", children: [
  a.jsx("h2", { className: "text-[20px] font-extrabold leading-tight", children: t(e, "Request sent", "Solicitud enviada") }),
  a.jsx("p", { className: "mt-2 text-[15px]", style: { lineHeight: 1.45 }, children: t(e, "We are reviewing it. You will get an alert when your QR code is ready.", "La estamos revisando. Le llegará un aviso cuando su código QR esté listo.") }),
  a.jsx("p", { className: "mt-1 text-[14px]", style: { opacity: .75 }, children: t(e, "Sent on ", "Enviada el ") + when(e, r.asked_at) + "." }),
  a.jsx("div", { className: "mt-5", children: a.jsx(Steps, { e, at: 3, bare: !0 }) }), a.jsx(Way, { e })] });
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
  const [d, setD] = R.useState(void 0), live = R.useRef(!0), [inv, setInv] = R.useState(invGet);
  const load = R.useCallback(async () => { let r; try { r = await SB.rpc("ride_affiliate_me"); } catch { r = { error: 1 }; } live.current && setD((o) => (r.error ? o || null : r.data)); }, [uid]);
  R.useEffect(() => { live.current = !0; load(); const f = () => { document.visibilityState === "visible" && load(); }; document.addEventListener("visibilitychange", f); return () => { live.current = !1; document.removeEventListener("visibilitychange", f); }; }, [load]);
  if (d === void 0) return a.jsx("div", { className: "card mt-3 !p-5", role: "status", children: t(e, "Loading…", "Cargando…") });
  if (d === null) return a.jsxs("div", { className: "card mt-3 !p-5", role: "alert", children: [a.jsx("p", { className: "text-[14.5px]", children: t(e, "This did not load. Check your internet.", "No se pudo cargar. Revise su internet.") }), a.jsx("button", { type: "button", onClick: () => { setD(void 0); load(); }, className: P + " mt-3", children: t(e, "Try again", "Intentar de nuevo") })] });
  if (d.card) { inv && invDrop(); }
  if (d.card) return a.jsxs(a.Fragment, { children: [a.jsx(Card, { e, c: d.card, m: d.cash }), d.driver ? a.jsx(Cash, { e, c: d.cash }) : null] });
  const rq = d.request;
  if (d.off) return a.jsx("section", { className: "card mt-3 !p-5", role: "alert", "data-ow": "aff-off", children: a.jsx("p", { className: "text-[15px] font-semibold", children: t(e, "Your QR code is turned off. Write to us in Messages.", "Su código QR está desactivado. Escríbanos en Mensajes.") }) });
  if (rq && rq.status === "pending" && !inv) return a.jsx(Waiting, { e, r: rq });
  return a.jsxs(a.Fragment, { children: [
    rq && rq.status === "declined" ? a.jsxs("section", { role: "status", "data-ow": "aff-declined", className: "card mt-3 !p-5", style: { boxShadow: "inset 0 0 0 1.5px rgba(225,29,72,.45)" }, children: [a.jsx("h2", { className: "text-[17px] font-extrabold text-rose-600 dark:text-rose-300", children: t(e, "Your last request was not approved", "Su última solicitud no fue aprobada") }), rq.note ? a.jsx("p", { className: "mt-1.5 text-[15px]", style: { overflowWrap: "anywhere" }, children: rq.note }) : null, a.jsx("p", { className: "mt-1.5 text-[14px]", style: { opacity: .8 }, children: t(e, "You can ask again below.", "Puede pedirlo de nuevo abajo.") })] }) : a.jsx(d.driver ? Cash : Offer, { e }),
    inv ? a.jsx("p", { "data-ow": "aff-invited", role: "status", className: "card mt-3 !p-4 text-[15px] font-bold", style: { boxShadow: "inset 0 0 0 1.5px rgba(13,148,136,.5)" }, children: t(e, "You are invited. Fill this in and your QR code is ready at once.", "Usted está invitado. Complete esto y su código QR queda listo de inmediato.") }) : null,
    a.jsx(Ask, { e, d, inv, onInvGone: () => setInv(null), onDone: (x) => setD((o) => ({ ...o, card: x.card || null, request: x.request || null })) })] });
}
export default function Affiliate() {
  const { lang: e } = Y(); OWX(e); const { userId: u, loading: ld } = Q(), inv0 = R.useMemo(invGet, []);
  return a.jsxs("div", { className: "mx-auto max-w-lg pb-24", "data-ow": "aff", children: [
    a.jsx("div", { className: "flex", children: a.jsx(BL, { to: PP("oneride", ""), label: t(e, "Back", "Atrás") }) }),
    a.jsx("h1", { className: "mt-1 text-[24px] font-extrabold leading-tight", children: t(e, "Invite drivers", "Invitar conductores") }),
    u ? a.jsx(Mine, { e, uid: u }, u) : ld ? null : a.jsxs(a.Fragment, { children: [inv0 ? a.jsx("p", { "data-ow": "aff-invited", role: "status", className: "card mt-3 !p-4 text-[15px] font-bold", style: { boxShadow: "inset 0 0 0 1.5px rgba(13,148,136,.5)" }, children: t(e, "You are invited. Create your account and your QR code is ready at once.", "Usted está invitado. Cree su cuenta y su código QR queda listo de inmediato.") }) : null, a.jsx(Offer, { e }), a.jsx(Out, { e })] })] });
}
