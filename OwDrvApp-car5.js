import { a as l, j as a, W as t, s as SB } from "./index-DpAwH6VP.js";
import { OW_DT_VERSION, OW_DT } from "./OwDriverTerms-idc1.js";

/* drv2 (22 Dec 2026, Lee 13:25 and 13:34): one driver application. Fill in -> submit once -> locked while we review -> ask for an edit.
   The server is the only thing that can say "submitted". While its functions are missing (before the migration) the page
   behaves as it did, with no lock and no such claim. */

/* Driver terms (Lee, 22 Dec 14:01: on). Required before Submit. The server's _ride_driver_terms_version() is the switch and the check:
   null = off; otherwise it accepts exactly the version of the text in OwDriverTerms-idc1.js, the one shown here. */
export const OWTERMS = {
  v: OW_DT_VERSION,
  box: [["I have read and accept the ", "OneRide Driver Terms", " and work as an independent subcontractor. My information is true, and my insurance covers carrying paying passengers."], ["Leí y acepto los ", "Términos para conductores de OneRide", " y trabajo como subcontratista independiente. Mi información es verdadera y mi seguro cubre el transporte de pasajeros que pagan."]],
  help: ["Not sure about your insurance? Ask your insurer before you submit.", "¿No está seguro de su seguro? Pregúntele a su aseguradora antes de enviar."],
};
/* The full text over the page. The page underneath stays as it is, so nothing typed is lost. The phone's Back button closes it. */
export function owTermsOpen(es, at) {
  if (document.querySelector('[data-ow="ride-terms-full"]')) return;
  const el = (n, c, x) => { const q = document.createElement(n); c && (q.className = c); x && x.split("**").forEach((s, i) => { if (!s) return; const b = i % 2 ? document.createElement("b") : document.createTextNode(s); i % 2 && (b.textContent = s); q.appendChild(b); }); return q; };
  const back = document.activeElement, root = document.getElementById("root"), box = el("div"), bar = el("div"), x = el("button", "ow-tap"), tx = el("div");
  box.setAttribute("data-ow", "ride-terms-full"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", OWTERMS.box[es ? 1 : 0][1]); box.lang = es ? "es-CO" : "en";
  const dk = document.documentElement.classList.contains("dark");
  box.style.cssText = "position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:" + (dk ? "#0B0F1A;color:#F3F4F6" : "#FAFAF8;color:#111827");
  bar.style.cssText = "position:sticky;top:0;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px;background:inherit;border-bottom:1px solid rgba(128,128,128,.3)";
  x.type = "button"; x.textContent = es ? "Volver" : "Back"; x.setAttribute("data-ow", "ride-terms-close");
  x.style.cssText = "min-height:44px;padding:0 18px;border-radius:14px;border:1.5px solid currentColor;font-weight:800;font-size:15px;background:transparent;color:inherit";
  tx.style.cssText = "max-width:42rem;margin:0 auto;padding:18px 18px calc(env(safe-area-inset-bottom,0px) + 48px);font-size:15.5px;line-height:1.55;overflow-wrap:anywhere";
  let ls = null;
  OW_DT[es ? "es" : "en"].forEach(([k, v]) => {
    if (k === "li" || k === "ol") {
      if (!ls || ls.k !== k) { ls = { k, n: el(k === "ol" ? "ol" : "ul") }; ls.n.style.cssText = "margin:8px 0;padding-left:22px;list-style:" + (k === "ol" ? "decimal" : "disc"); tx.appendChild(ls.n); }
      const i = el("li", "", v); i.style.margin = "5px 0"; ls.n.appendChild(i); return;
    }
    ls = null;
    const n = el(k, "", v); n.style.cssText = k === "h2" ? "font-size:21px;font-weight:800;line-height:1.25;margin:0 0 6px" : k === "h3" ? "font-size:16.5px;font-weight:800;margin:22px 0 6px" : "margin:8px 0"; tx.appendChild(n);
  });
  bar.appendChild(x); box.append(bar, tx);
  let open = !0;
  const shut = () => { if (!open) return; open = !1; removeEventListener("popstate", shut); document.removeEventListener("keydown", key, !0); box.remove(); root && root.removeAttribute("inert"); back && back.focus && back.focus({ preventScroll: !0 }); };
  const leave = () => { history.state && history.state.owTerms ? history.back() : shut(); };
  const key = (q) => { if (q.key === "Escape") { q.stopPropagation(); leave(); } };
  x.onclick = leave;
  try { history.pushState({ ...(history.state || {}), owTerms: 1 }, ""); } catch {}
  addEventListener("popstate", shut); document.addEventListener("keydown", key, !0);
  root && root.setAttribute("inert", ""); document.body.appendChild(box); x.focus({ preventScroll: !0 });
  if (at) { const h = [...tx.children].find((n) => n.textContent.startsWith(at)); h && (box.scrollTop = Math.max(0, h.offsetTop - bar.offsetHeight - 12)); }
}
export const owTermsOn = () => owHas() && !!OWA.s.terms_version;

export const OWA = { s: void 0, at: 0, sentAt: 0, subs: new Set(), uid: null };
export const OWBAD = { on: !1, m: {}, subs: new Set() };
export const OWHC = { v: null, subs: new Set() };
const fire = (x) => x.subs.forEach((f) => { try { f(); } catch {} });
const to = (p, ms) => Promise.race([Promise.resolve(p), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms || 12e3))]);
const gone = (x) => !!x && (["PGRST202", "42883"].includes(String(x.code || "")) || /could not find the function/i.test(String(x.message || "")));
export const owHas = () => !!OWA.s && typeof OWA.s === "object";
export const owLocked = () => owHas() && !!OWA.s.locked;
export const owDraftMode = () => owHas() && !!OWA.s.use_draft;
export const owHcSet = (v) => { if (OWHC.v !== v) { OWHC.v = v; fire(OWHC); } };
export const owBadSet = (on, m) => {
  const k = (x) => Object.keys(x).sort().map((q) => q + x[q]).join("|");
  const nm = m || OWBAD.m, no = on && Object.keys(nm).length > 0;
  if (no === OWBAD.on && k(nm) === k(OWBAD.m)) return;
  OWBAD.on = no; OWBAD.m = nm; fire(OWBAD);
};
let seq = 0;
/* drv3: a saved reply is newer than any read that was already on its way. Before, a read started during Submit could arrive with the old "draft" and the saved answer was dropped, so the first tap looked like nothing happened (Lee, 23 Dec 09:41). */
const putNew = (s, at) => put(s, ++seq, at);
function put(s, my, at) {
  if (my < OWA.my) return; /* an older reply never replaces a newer one */
  OWA.my = my;
  if (s === "unk" && owHas()) return; /* a failed re-read keeps what we knew */
  OWA.s = s; OWA.at = at; fire(OWA);
}
/* object = the server's answer, "none" = no such feature on the server yet, "unk" = could not read */
export async function owAppRead() {
  const my = ++seq, at = Date.now();
  let s = "unk";
  try {
    const r = await to(SB.rpc("ride_app_my"));
    if (r && r.error) s = gone(r.error) ? "none" : "unk";
    else s = r && r.data && typeof r.data === "object" && r.data.status ? r.data : "none";
  } catch {}
  put(s, my, at);
  return s;
}
export function owAppUse(uid) {
  const [, b] = l.useState(0);
  l.useEffect(() => {
    const f = () => b((x) => x + 1);
    OWA.subs.add(f);
    return () => { OWA.subs.delete(f); };
  }, []);
  l.useEffect(() => {
    if (!uid) return;
    if (OWA.uid !== uid) { OWA.uid = uid; OWA.s = void 0; OWA.my = 0; OWA.sentAt = 0; owHcSet(null); owBadSet(!1, {}); }
    /* an approved driver who tapped Edit and left without changing anything finds the page closed again */
    void owAppRead().then((s) => {
      if (s && s.open_pending && s.status === "approved" && s.editing) { const at = Date.now(); to(SB.rpc("ride_app_edit", { p_on: !1 })).then((r) => { r && !r.error && r.data && r.data.status && putNew(r.data, at); }, () => {}); }
    });
    const g = () => document.visibilityState === "visible" && void owAppRead(), h = () => void owAppRead(),
      ev = ["ow:applied", "ow:licence", "ow:hist-decl", "ow:bg-consent", "ow:seats", "ow:car-saved"];
    document.addEventListener("visibilitychange", g);
    ev.forEach((n) => window.addEventListener(n, h));
    return () => { document.removeEventListener("visibilitychange", g); ev.forEach((n) => window.removeEventListener(n, h)); };
  }, [uid]);
  return OWA.s;
}
/* Approved before and now editing: changes wait in a draft on the server, the live car stays as it is. */
export async function owDraftSave(p) {
  const at = Date.now(), r = await to(SB.rpc("ride_app_draft_save", { p }), 2e4);
  if (r && r.error) throw r.error;
  if (!r || !r.data || !r.data.status) throw new Error("no reply");
  putNew(r.data, at);
  return r.data;
}
export function owOver(c, s) {
  if (!c || !s || typeof s !== "object" || !s.use_draft) return c;
  const d = s.draft || {}, x = { ...c, owDraft: !0, owPhotos: Array.isArray(d.photos), owSeats: d.seats || null, owSig: s.version };
  const n = ["year", "make", "model", "colour", "plate"].filter((k) => k in d);
  n.forEach((k) => (x[k] = d[k]));
  if (n.length) x.verified_at = null;
  if (n.some((k) => k !== "colour" && k !== "plate")) { x.vehicle_class = void 0; x.is_luxury = !1; x.owNewCar = !0; }
  return x;
}
export const owLockWord = (e, x) =>
  x && /locked_for_review|use_draft/.test(String(x.message || ""))
    ? t(e, "Tap Change car first.", "Primero toque Cambiar carro.")
    : null;
const K = (u) => "ow-ride-submit-op:" + u;
/* One id per submission, kept until the server confirms, so a double tap or a lost reply is the same submission. */
export async function owAppSubmit(uid, lang) {
  let op = "";
  try { op = sessionStorage.getItem(K(uid)) || ""; } catch {}
  if (!op) { op = crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)); try { sessionStorage.setItem(K(uid), op); } catch {} }
  const done = () => { try { sessionStorage.removeItem(K(uid)); } catch {} };
  const at = Date.now(), v0 = owHas() ? OWA.s.version : null;
  let er = null;
  try {
    const r = await to(SB.rpc("ride_app_submit", { p_op: op, p_terms_version: owTermsOn() ? OWTERMS.v : null, p_terms_lang: owTermsOn() ? lang : null }), 2e4);
    if (r && r.error) er = r.error;
    else if (r && r.data && r.data.ok) { done(); putNew(r.data, at); return { ok: !0 }; }
    else if (r && r.data && Array.isArray(r.data.missing)) { done(); return { missing: r.data.missing }; }
  } catch (x) { er = x; }
  const s = await owAppRead(); /* the reply may be lost while the submission was saved */
  if (s && typeof s === "object" && (s.open_pending ? ["submitted", "approved"].includes(s.status) && s.version !== v0 : s.locked)) { done(); return { ok: !0 }; }
  return { err: !0 };
}
export const owWhen = (e, v) => {
  if (!v) return "";
  const es = e === "es" || e === "co" || /^es/i.test(String(e));
  try { return new Date(v).toLocaleString(es ? "es-CO" : "en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(/^(\d+) de /, "$1 ").replace(/\.$/, ""); } catch { return ""; }
};
const PAGE = '[data-k],[data-ow="ride-app-status"],[data-ow="ride-seats-box"],[data-ow="ride-terms"],[data-ow="ride-car-ac-prompt"],[data-ow="ride-finish-box"],[data-ow="ride-payout-prompt"]{scroll-margin-top:96px}' +
  '[data-sec][data-bad="1"]>[data-k]{margin-top:0}[data-sec][data-bad="1"]{outline:2px solid #e11d48;padding-top:10px}';
const HIDE = '[data-ow="ride-app-lock"][data-on="1"]{opacity:.68}' +
  '[data-ow="ride-app-lock"][data-on="1"] button:not([role="radio"]),[data-ow="ride-app-lock"][data-on="1"] input[type="file"],[data-ow="ride-app-lock"][data-on="1"] label:has(input[type="file"]){display:none!important}' +
  '[data-ow="ride-app-lock"][data-on="1"] input,[data-ow="ride-app-lock"][data-on="1"] textarea{border-style:dashed}';
/* Read-only zone: nothing inside can be focused, tapped or typed into, and its buttons are gone. */
export function OwLock({ on, children }) {
  return a.jsxs("div", { "data-ow": "ride-app-lock", "data-on": on ? "1" : "0", inert: on ? "" : void 0, "aria-disabled": on ? "true" : void 0, children: [on ? a.jsx("style", { children: HIDE }) : null, children] });
}
function useBad() {
  const [, b] = l.useState(0);
  l.useEffect(() => { const f = () => b((x) => x + 1); OWBAD.subs.add(f); return () => { OWBAD.subs.delete(f); }; }, []);
}
/* One section of the page. Red with a short reason only after a submit that found it missing; clears by itself once fixed. */
export function OwSec({ keys, head, children, ow }) {
  useBad();
  const r = OWBAD.on ? keys.map((k) => OWBAD.m[k]).filter(Boolean) : [];
  return a.jsxs("div", {
    "data-ow": ow || "ride-sec", "data-sec": keys[0], "data-bad": r.length ? "1" : "0",
    className: r.length ? "-mx-2 mt-6 rounded-2xl px-2 pb-3" : "",
    children: [
      head,
      r.length ? a.jsx("p", { role: "alert", "data-ow": "ride-sec-why", className: "mt-1 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: r.join(" ") }) : null,
      children,
    ],
  });
}
export function OwTerms({ e, on, onChange, off }) {
  const b = OWTERMS.box[t(e, 0, 1)];
  return a.jsx("div", { className: "mb-4", children: a.jsx(OwSec, {
    keys: ["terms"], ow: "ride-terms",
    head: null,
    children: a.jsxs("div", {
      className: "ow-edge mt-2 rounded-2xl border-2 p-3",
      children: [
        a.jsxs("div", {
          className: "flex min-h-[44px] items-start gap-3",
          children: [
            a.jsx("input", { type: "checkbox", id: "ow-terms", "data-ow": "ride-terms-box", "aria-describedby": "ow-terms-t", "aria-label": b.join(""), checked: !!on, disabled: !!off, onChange: (x) => onChange(x.target.checked), className: "mt-0.5 h-5 w-5 shrink-0 accent-teal" }),
            /* the link is outside every label, so tapping it can never tick the box */
            a.jsxs("p", { id: "ow-terms-t", className: "text-[13.5px] font-semibold leading-snug", children: [
              a.jsx("label", { htmlFor: "ow-terms", className: "cursor-pointer", children: b[0] }),
              a.jsx("a", { href: "#driver-terms", role: "button", "data-ow": "ride-terms-link", onClick: (x) => { x.preventDefault(); x.stopPropagation(); owTermsOpen(t(e, 0, 1) === 1); }, className: "relative font-bold text-teal-deep underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-3 dark:text-teal", style: { fontWeight: 800 }, children: b[1] }),
              a.jsx("label", { htmlFor: "ow-terms", className: "cursor-pointer", children: b[2] }),
            ] }),
          ],
        }),
        a.jsx("p", { className: "mt-2 pl-8 text-[12.5px] leading-snug opacity-75", children: t(e, OWTERMS.help[0], OWTERMS.help[1]) }),
      ],
    }),
  }) });
}
/* appr1 (Lee, 23 Dec 13:56): approved is a stamp. The page is no longer an application; only the car and the city can change. */
export const owActive = () => owHas() && !!OWA.s.active;
export const owChanging = () => owActive() && (OWA.s.status !== "approved" || !!OWA.s.editing);
const days = (v) => (v ? Math.round((Date.parse(v + "T12:00:00-05:00") - Date.now()) / 864e5) : null);
/* a license can be renewed in its last 30 days, or once it has run out */
export const owLicDue = () => { const s = OWA.s, n = owHas() ? days(s.lic_until) : null; return n === null ? null : { days: n, due: n <= 30, out: n < 0, st: s.lic_status }; };
export async function owAppOpen(on) {
  const at = Date.now(), r = await to(SB.rpc(on ? "ride_app_edit" : "ride_app_discard", on ? { p_on: !0 } : void 0), 2e4);
  if (r && r.error) throw r.error;
  if (!r || !r.data || !r.data.status) throw new Error("no reply");
  putNew(r.data, at);
  return r.data;
}
/* car2 (Lee, 23 Dec 16:57): one line. Photo, Approved, date, time and the short time zone. A tap opens the rest. */
const owZone = (v) => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (z === "America/Bogota") return "COT"; const p = (n) => (new Intl.DateTimeFormat("en-US", { timeZoneName: n }).formatToParts(new Date(v)).find((x) => x.type === "timeZoneName") || {}).value || ""; const g = p("shortGeneric"); return /^[A-Z]{2,4}$/.test(g) ? g : p("short"); } catch { return ""; } };
function Approved({ e, me }) {
  const s = OWA.s, L = (x, y) => t(e, x, y), [bad, setBad] = l.useState(!1), [op, setOp] = l.useState(!1), nm = String(s.name || "").trim(), z = owZone(s.approved_at);
  return a.jsxs("section", { "data-ow": "ride-app-status", "data-state": "approved", className: "mt-4 rounded-3xl", style: { color: "#fff", background: "linear-gradient(110deg,#0a5f58,#0e8177)", boxShadow: "0 12px 28px -14px rgba(10,95,88,.9)", padding: "8px 12px" }, children: [
    a.jsxs("button", { type: "button", "data-ow": "ride-approved-line", "aria-expanded": op, onClick: () => setOp(!op), className: "ow-tap", style: { display: "flex", width: "100%", alignItems: "center", gap: 9, minHeight: 48, padding: 0, border: 0, background: "none", color: "inherit", textAlign: "left" }, children: [
      s.photo && !bad ? a.jsx("img", { src: s.photo, alt: "", onError: () => setBad(!0), style: { width: 38, height: 38, borderRadius: 99, objectFit: "cover", flex: "0 0 auto", boxShadow: "0 0 0 2px rgba(255,255,255,.85)" } }) : a.jsx("span", { "aria-hidden": "true", style: { width: 38, height: 38, borderRadius: 99, flex: "0 0 auto", display: "grid", placeItems: "center", fontSize: 17, fontWeight: 800, background: "rgba(255,255,255,.2)", boxShadow: "0 0 0 2px rgba(255,255,255,.85)" }, children: nm[0] || "✓" }),
      a.jsx("span", { role: "status", "data-ow": "ride-approved-stamp", className: "font-bold", style: { flex: 1, minWidth: 0, fontSize: "clamp(12px,3.7vw,14.5px)", lineHeight: 1.2, whiteSpace: "nowrap" }, children: [L("Approved", "Aprobado"), owWhen(e, s.approved_at).replace(/\s?([ap])\.\s?m\.?$/i, " $1. m."), z].filter(Boolean).join(" ") }),
      a.jsx("svg", { "aria-hidden": "true", width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "0 0 auto", transition: "transform .15s", transform: op ? "rotate(180deg)" : "none" }, children: a.jsx("path", { d: "M6 9l6 6 6-6" }) })] }),
    op && a.jsxs("div", { "data-ow": "ride-approved-more", style: { padding: "6px 0 8px" }, children: [
      a.jsx("p", { className: "text-[14px] leading-snug", children: L("You can change your car or your city below at any time. We review a new car before passengers see it.", "Puede cambiar su carro o su ciudad abajo cuando quiera. Revisamos el carro nuevo antes de que lo vean los pasajeros.") }),
      me || null] })] });
}
/* what is already settled. Nothing here can be edited; the permission can be taken back behind the "i". */
export function OwApprovals({ e, bg }) {
  const s = OWA.s, L = (x, y) => t(e, x, y), D = owLicDue(), nm = { uber: "Uber", didi: "DiDi", rappi: "Rappi", indrive: "inDrive" }, ap = String(s.apps || "").split(",").filter(Boolean).map((x) => nm[x] || x),
    day = (v) => { try { return new Date(v + "T12:00:00").toLocaleDateString(t(e, 0, 1) === 1 ? "es-CO" : "en-US", { day: "numeric", month: "short", year: "numeric" }); } catch { return v; } },
    row = (k, x, y, ok = !0) => a.jsxs("li", { "data-ow": "ride-ok-" + k, className: "text-[14.5px] font-bold", style: { display: "flex", alignItems: "center", gap: 8, minHeight: 44 }, children: [a.jsx("span", { "aria-hidden": "true", className: "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white " + (ok ? "bg-teal" : ""), style: ok ? void 0 : { background: "#d97706" }, children: ok ? "✓" : "!" }), a.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [x, y ? a.jsx("span", { className: "text-[13.5px] font-semibold opacity-75", children: " · " + y }) : null] }), a.jsx("span", { className: "sr-only", children: ok ? L("Approved", "Aprobado") : L("In review", "En revisión") })] }, k);
  return a.jsxs("section", { "data-ow": "ride-approvals", className: "card mt-4 !p-4", children: [
    a.jsx("h2", { className: "text-[16px] font-extrabold leading-tight", children: L("Already approved", "Ya aprobado") }),
    a.jsxs("ul", { style: { marginTop: 8 }, children: [row("id", L("ID check", "Identidad")), a.jsx("li", { children: bg }, "bg"),
      row("lic", L("Driver's license", "Licencia de conducción"), s.lic_until ? (D && D.out ? L("expired ", "venció el ") : L("expires ", "vence el ")) + day(s.lic_until) : null, !(D && D.out) && s.lic_status === "approved"),
      ap.length ? row("apps", L("Ride history", "Historial de viajes"), ap.join(", ")) : null] })] });
}
/* the approved car, as passengers see it, and the two things that can be changed */
export function OwCarNow({ e, c, name, type, onChange, busy, err }) {
  const L = (x, y) => t(e, x, y), B = (k, x) => a.jsx("button", { type: "button", "data-ow": "ride-change-" + k, disabled: busy, onClick: () => onChange(k), className: "ow-tap text-[14.5px] font-bold disabled:opacity-50", style: { flex: "1 1 128px", padding: "0 8px", minHeight: 46, borderRadius: 14, background: "rgba(128,128,128,.14)" }, children: x });
  return a.jsxs("section", { "data-ow": "ride-car-now", className: "card mt-4 !p-4", children: [
    a.jsx("h3", { className: "text-[18px] font-extrabold leading-tight", children: name }),
    a.jsx("p", { className: "text-[14px] opacity-75", style: { marginTop: 4 }, children: [c.colour, c.plate ? L("Plate ", "Placa ") + c.plate : null].filter(Boolean).join(" · ") }),
    a.jsx("p", { className: "text-[14.5px] font-bold", style: { marginTop: 8 }, children: [type, c.passenger_seats ? c.passenger_seats + L(" passenger seats", " puestos para pasajeros") : null].filter(Boolean).join(" · ") }),
    err ? a.jsx("p", { role: "alert", "data-ow": "ride-change-err", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: err }) : null,
    a.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }, children: [B("car", L("Change car", "Cambiar carro")), B("seats", L("Change seats", "Cambiar puestos"))] })] });
}
/* Top of the page: where the application stands. Says nothing unless the server said it. */
export function OwAppStatus({ e, me, rn }) {
  return a.jsxs(a.Fragment, { children: [a.jsx("style", { children: PAGE }), a.jsx(Status, { e: e, me: me, rn: rn })] });
}
function Status({ e, me, rn }) {
  const s = OWA.s, [sure, setSure] = l.useState(!1), [op, setOp] = l.useState(!1), [tx, setTx] = l.useState(""), [bz, setBz] = l.useState(!1), [er, setEr] = l.useState(null), lk = l.useRef(!1);
  if (!owHas()) return null;
  const k = s.status, L = (x, y) => t(e, x, y), p = (x, i) => x ? a.jsx("p", { className: "mt-1 text-[14px] leading-snug", children: x }, i) : null;
  const slim = a.jsx("p", { "data-ow": "ride-app-note", className: "mt-3 rounded-2xl px-4 py-3 text-[14px] font-bold leading-snug text-rose-600 dark:text-rose-300", style: { background: "rgba(244,63,94,.13)", border: "1.5px solid rgba(225,29,72,.4)" }, children: L("Changes go live only after you submit and we approve them.", "Los cambios se publican solo después de que usted envíe y nosotros aprobemos.") });
  const box = (id, h, ls, kids) => a.jsxs("section", { role: "status", "data-ow": "ride-app-status", "data-state": id, className: "card mt-4 !p-4", children: [a.jsx("h2", { className: "text-[18px] font-extrabold leading-tight", children: h }), ...ls.map(p), kids || null] });
  async function ask() {
    if (lk.current) return;
    if (tx.trim().length < 3) return setEr(L("Say what you need to change.", "Diga qué necesita cambiar."));
    lk.current = !0; setBz(!0); setEr(null);
    let ok = !1;
    try {
      const at = Date.now(), r = await to(SB.rpc("ride_app_edit_request", { p_reason: tx.trim() }), 2e4);
      if (r && r.data && r.data.status && !r.error) { putNew(r.data, at); ok = r.data.status === "edit_requested"; }
    } catch {}
    if (!ok) { const n = await owAppRead(); ok = n && typeof n === "object" && n.status === "edit_requested"; }
    lk.current = !1; setBz(!1);
    if (ok) { setOp(!1); setTx(""); } else setEr(L("That did not send. Try again.", "No se envió. Intente de nuevo."));
  }
  /* drv4 (Lee, 23 Dec 10:08): nobody asks to edit. Edit opens the page; the pending request stays until something changes, and the next Submit replaces it. */
  async function edit(on) {
    if (lk.current) return;
    lk.current = !0; setBz(!0); setEr(null);
    let good = !1;
    try {
      const at = Date.now(), r = await to(SB.rpc("ride_app_edit", { p_on: on }), 2e4);
      if (r && !r.error && r.data && r.data.status) { putNew(r.data, at); good = !!r.data.editing === on; }
    } catch {}
    if (!good) { const n = await owAppRead(); good = n && typeof n === "object" && (!!n.editing === on || !n.locked === on); }
    lk.current = !1; setBz(!1);
    if (!good) setEr(L("That did not work. Try again.", "No funcionó. Intente de nuevo."));
  }
  if (s.can_edit) {
    /* drv5 (Lee, 23 Dec 10:47): while a request waits the page is simply open, and this says so. Edit exists only on an approved profile. */
    const err = er ? a.jsx("p", { role: "alert", "data-ow": "ride-edit-err", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: er }) : null,
      pink = (id, h, ls, kids) => a.jsxs("section", { role: "status", "data-ow": "ride-app-status", "data-state": id, className: "mt-4 rounded-2xl px-4 py-3 text-rose-600 dark:text-rose-300", style: { background: "rgba(244,63,94,.13)", border: "1.5px solid rgba(225,29,72,.4)" }, children: [a.jsx("h2", { className: "text-[18px] font-extrabold leading-tight", children: h }), ...ls.filter(Boolean).map((x, i) => a.jsx("p", { className: "mt-1 text-[14px] font-semibold leading-snug", children: x }, i)), kids || null] });
    if (s.active) {
      /* one card for the approval, and under it only what is going on with a change */
      const D = owLicDue(), car = !!s.draft, lic = !!D && D.st !== "approved", what = lic && !car ? L("license", "licencia") : L("car", "carro"),
        drop = async () => { if (lk.current) return; lk.current = !0; setBz(!0); setEr(null); let g = !1; try { await owAppOpen(!1); g = !0; } catch { const n = await owAppRead(); g = !!n && n.status === "approved" && !n.editing; } lk.current = !1; setBz(!1); if (g) setSure(!1); if (!g) setEr(L("That did not work. Try again.", "No funcionó. Intente de nuevo.")); },
        dr = s.draft || {}, cn = s.car_now || {}, nmOf = (o) => [o.year, o.make, o.model].filter(Boolean).join(" "), newCar = car ? nmOf({ year: dr.year || cn.year, make: dr.make || cn.make, model: dr.model || cn.model }) : "", oldCar = nmOf(cn),
        same = !!newCar && newCar === oldCar, apOn = owWhen(e, s.approved_at),
        BT = { marginTop: 10, minHeight: 46, width: "100%", borderRadius: 14, background: "rgba(128,128,128,.18)", color: "inherit" },
        keep = (x) => lic && !car ? null : sure
          ? a.jsxs("div", { "data-ow": "ride-change-sure", role: "alert", style: { marginTop: 12 }, children: [
              a.jsx("p", { className: "text-[14.5px] font-bold leading-snug", children: (newCar && !same ? L("Delete the " + newCar + "?", "¿Borrar el " + newCar + "?") : L("Delete these changes?", "¿Borrar estos cambios?")) + (oldCar ? L(" You keep driving with the " + oldCar + ".", " Sigue conduciendo con el " + oldCar + ".") : "") }),
              a.jsxs("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }, children: [
                a.jsx("button", { type: "button", "data-ow": "ride-change-back", disabled: bz, onClick: () => setSure(!1), className: "ow-tap text-[14.5px] font-bold", style: BT, children: L("Go back", "Volver") }),
                a.jsx("button", { type: "button", "data-ow": "ride-change-drop-yes", disabled: bz, "aria-busy": bz, onClick: () => void drop(), className: "ow-tap text-[14.5px] font-bold disabled:opacity-50", style: { ...BT, background: "#c62828", color: "#fff" }, children: bz ? L("Deleting…", "Borrando…") : L("Yes, delete", "Sí, borrar") })] })] })
          : a.jsx("button", { type: "button", "data-ow": "ride-change-drop", onClick: () => { setEr(null); k === "approved" ? void drop() : setSure(!0); }, disabled: bz, className: "ow-tap text-[14.5px] font-bold disabled:opacity-50", style: BT, children: x }),
        note = (id, h, ls, kids) => a.jsxs("section", { role: "status", "data-ow": "ride-change-note", "data-state": id, className: "card mt-4 !p-4", children: [a.jsx("h2", { className: "text-[17px] font-extrabold leading-tight", children: h }), ...ls.filter(Boolean).map(p), kids || null, err] }),
        merged = (id, h, ls, kids) => a.jsxs("section", { role: "status", "data-ow": "ride-change-note", "data-state": id, className: "mt-4 rounded-3xl", style: { padding: "14px 16px", background: document.documentElement.classList.contains("dark") ? (id === "change-declined" ? "rgba(244,63,94,.16)" : "linear-gradient(110deg,rgba(245,158,11,.36),rgba(251,191,36,.2))") : id === "change-declined" ? "#FEE2E2" : "linear-gradient(110deg,#FCD34D,#FEF3C7 70%)", border: "1.5px solid " + (id === "change-declined" ? "rgba(225,29,72,.5)" : "rgba(217,119,6,.6)"), boxShadow: "0 12px 28px -18px rgba(180,83,9,.8)" }, children: [
          a.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [s.photo ? a.jsx("img", { src: s.photo, alt: "", onError: (x) => { x.currentTarget.style.display = "none"; }, style: { width: 40, height: 40, borderRadius: 99, objectFit: "cover", flex: "0 0 auto", boxShadow: "0 0 0 2px rgba(255,255,255,.85)" } }) : null,
            a.jsxs("div", { style: { minWidth: 0 }, children: [a.jsx("h2", { className: "text-[17.5px] font-extrabold leading-tight", children: h }), newCar ? a.jsx("p", { "data-ow": "ride-change-car-name", className: "text-[14.5px] font-bold leading-snug", style: { marginTop: 2, overflowWrap: "anywhere" }, children: newCar }) : null] })] }),
          ...ls.filter(Boolean).map((x, i) => a.jsx("p", { className: "text-[14px] font-semibold leading-snug", style: { marginTop: 8 }, children: x }, i)),
          a.jsx("p", { "data-ow": "ride-change-still", className: "text-[14px] leading-snug", style: { marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(128,128,128,.32)" }, children: (oldCar ? L("Keep driving with your " + oldCar + " until then.", "Mientras tanto siga conduciendo con su " + oldCar + ".") : L("Keep driving with your approved car until then.", "Mientras tanto siga conduciendo con su carro aprobado.")) + (s.approved_at ? L(" It has been approved since ", " Está aprobado desde el ") + apOn + "." : "") }),
          kids || null, err] }),
        rs = (t(e, 0, 1) === 1 ? s.reasons_es : s.reasons) || [],
        n = k === "approved" ? (s.editing ? note("open", rn ? L("Send your new license", "Envíe su licencia nueva") : L("Change your car", "Cambie su carro"), [L("Do it below, then submit it.", "Hágalo abajo y envíelo.")], keep(L("Cancel", "Cancelar"))) : null)
          : k === "edit_granted" ? merged("draft", lic && !car ? L("New license not submitted yet", "Licencia nueva sin enviar") : L("New car not submitted yet", "Carro nuevo sin enviar"), [L("We have not received it. Submit it at the bottom of this page.", "Aún no lo hemos recibido. Envíelo al final de esta página.")], keep(same || !newCar ? L("Delete these changes", "Borrar estos cambios") : L("Delete the new car", "Borrar el carro nuevo")))
          : k === "declined" ? merged("change-declined", lic && !car ? L("New license not approved", "Licencia nueva no aprobada") : L("New car not approved", "Carro nuevo no aprobado"), [...rs.map((r, i) => (rs.length > 1 ? i + 1 + ". " : "") + r.text), s.message, rs.length || s.message ? null : s.note, L("Fix it below and submit again.", "Corríjalo abajo y envíe de nuevo.")], keep(same || !newCar ? L("Delete these changes", "Borrar estos cambios") : L("Delete the new car", "Borrar el carro nuevo")))
          : merged("review", L("New " + what + " in review", (what === "licencia" ? "Licencia nueva" : "Carro nuevo") + " en revisión"), [L("Sent ", "Enviado el ") + owWhen(e, s.submitted_at) + ". " + L("Allow up to 48 hours.", "Puede tardar hasta 48 horas.")], keep(L("Cancel this change", "Cancelar este cambio")));
      return a.jsxs(a.Fragment, { children: [k === "approved" ? a.jsx(Approved, { e, me }) : null, n] });
    }
    if (k === "draft" && s.restart && s.restart.at) return pink("restarted", L("We need a new application", "Necesitamos una solicitud nueva"), [owWhen(e, s.restart.at) + ".", s.restart.msg, L("Fill in the sections below and submit. Your ID check still counts.", "Llene las secciones de abajo y envíe. Su verificación de identidad sigue valiendo.")]);
    if (k === "edit_granted" && s.edit_from) return pink("changing", L("Not submitted yet", "Aún no se ha enviado"), [s.edit_from === "approved"
      ? L("You changed your profile. Submit it below. Your approved profile stays live until we approve the new one.", "Cambió su perfil. Envíelo abajo. Su perfil aprobado sigue activo hasta que aprobemos el nuevo.")
      : L("You made changes. Submit again below. The new request replaces your earlier one.", "Hizo cambios. Envíe de nuevo abajo. La solicitud nueva reemplaza la anterior.")]);
    if (k === "submitted" || k === "edit_requested") return pink("submitted", L("Pending review", "Pendiente de revisión"), [
      s.submitted_at ? L("Submitted ", "Enviado el ") + owWhen(e, s.submitted_at) + "." : null,
      L("Allow up to 48 hours.", "Puede tardar hasta 48 horas."),
      L("To change something, edit it below and submit again. The new request replaces this one.", "Para cambiar algo, edítelo abajo y envíe de nuevo. La solicitud nueva reemplaza esta.")]);
    if (k === "declined") {
      /* rej1 (Lee, 23 Dec 12:18): say it was not approved, why, part by part, and take the driver to the part */
      const rs = (t(e, 0, 1) === 1 ? s.reasons_es : s.reasons) || [], go = (q) => { const x = document.querySelector(q === "bg" ? '[data-ow="ride-bg-consent"]' : '[data-k="' + q + '"]'); x && x.scrollIntoView({ behavior: "smooth", block: "start" }); };
      return pink("declined", L("Not approved", "No aprobada"), [s.declined_at ? owWhen(e, s.declined_at) + "." : null, rs.length || s.message ? null : s.note || L("Check each section below and submit again.", "Revise cada sección de abajo y envíe de nuevo.")],
        a.jsxs(a.Fragment, { children: [
          rs.length ? a.jsx("ul", { "data-ow": "ride-why", className: "mt-3 space-y-2", children: rs.map((r, i) => a.jsx("li", { children: a.jsxs("button", { type: "button", "data-ow": "ride-why-go", "data-key": r.key, onClick: () => go(r.key), className: "text-left text-[14.5px] font-bold leading-snug", style: { display: "flex", width: "100%", minHeight: 48, alignItems: "center", gap: 10, borderRadius: 14, padding: "8px 12px", background: "rgba(225,29,72,.1)" }, children: [a.jsx("span", { style: { minWidth: 0, flex: 1, overflowWrap: "anywhere" }, children: (rs.length > 1 ? i + 1 + ". " : "") + r.text }), a.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 auto", fontSize: 20, lineHeight: 1 }, children: "↓" })] }) }, i)) }) : null,
          s.message ? a.jsxs("p", { "data-ow": "ride-why-msg", className: "mt-3 text-[14px] font-semibold leading-snug", style: { whiteSpace: "pre-line", overflowWrap: "anywhere" }, children: [L("Message from the team: ", "Mensaje del equipo: "), s.message] }) : null,
          a.jsx("p", { className: "mt-3 text-[14px] font-semibold leading-snug", children: rs.length > 1 ? L("Fix these below, then submit again.", "Corrija esto abajo y envíe de nuevo.") : rs.length ? L("Fix this below, then submit again.", "Corríjalo abajo y envíe de nuevo.") : L("When you are ready, submit again below.", "Cuando esté listo, envíe de nuevo abajo.") })] }));
    }
    if (k === "approved") return s.editing
      ? box("editing", L("Editing", "Editando"), [L("Make your changes below and submit. Your approved profile stays live until we approve the new one.", "Haga sus cambios abajo y envíe. Su perfil aprobado sigue activo hasta que aprobemos el nuevo.")])
      : box(k, L("Approved", "Aprobado"), [s.approved_at ? L("Approved ", "Aprobado el ") + owWhen(e, s.approved_at) + "." : null, L("Changes go through a new review.", "Los cambios pasan por una nueva revisión.")], a.jsxs(a.Fragment, { children: [err, a.jsx("button", { type: "button", "data-ow": "ride-edit-open", disabled: bz, "aria-busy": bz, onClick: () => void edit(!0), className: "ow-tap ow-edge mt-3 min-h-[44px] w-full rounded-xl border text-[14.5px] font-bold disabled:opacity-50", children: L("Edit", "Editar") })] }));
  }
  const req = op
    ? a.jsxs("div", { className: "mt-3", children: [
        a.jsx("label", { htmlFor: "ow-edit-why", className: "block text-[14px] font-semibold", children: L("What do you need to change?", "¿Qué necesita cambiar?") }),
        a.jsx("textarea", { id: "ow-edit-why", "data-ow": "ride-edit-why", rows: 2, maxLength: 500, value: tx, disabled: bz, onChange: (x) => { setTx(x.target.value); setEr(null); }, className: "input mt-1.5 min-h-[72px] w-full py-2 text-base" }),
        er ? a.jsx("p", { role: "alert", "data-ow": "ride-edit-err", className: "mt-1 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: er }) : null,
        a.jsxs("div", { className: "mt-2 flex gap-2", children: [
          a.jsx("button", { type: "button", disabled: bz, onClick: () => { setOp(!1); setEr(null); }, className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border text-[14px] font-bold", children: L("Cancel", "Cancelar") }),
          a.jsx("button", { type: "button", "data-ow": "ride-edit-send", disabled: bz, "aria-busy": bz, onClick: () => void ask(), className: "btn-primary min-h-[44px] flex-1 disabled:opacity-50", children: bz ? L("Sending…", "Enviando…") : L("Send request", "Enviar") }),
        ] }),
      ] })
    : a.jsx("button", { type: "button", "data-ow": "ride-edit-open", onClick: () => setOp(!0), className: "ow-tap ow-edge mt-3 min-h-[44px] w-full rounded-xl border text-[14.5px] font-bold", children: L("Request an edit", "Pedir un cambio") });
  const sub = s.submitted_at ? L("Submitted ", "Enviado el ") + owWhen(e, s.submitted_at) + ". " : "", no = s.edit_decided_at && s.note && (k === "submitted" || k === "approved") ? L("Edit request declined: ", "No se aprobó el cambio: ") + s.note : null;
  if (k === "submitted") return box(k, L("Pending review", "Pendiente de revisión"), [sub + L("Allow up to 48 hours.", "Puede tardar hasta 48 horas."), L("No changes while we review.", "No se pueden hacer cambios mientras revisamos."), no], req);
  if (k === "approved") return box(k, L("Approved", "Aprobado"), [L("Your details are locked. To change something, request an edit.", "Sus datos están bloqueados. Para cambiar algo, pida un cambio."), no], req);
  if (k === "edit_requested") return box(k, L("Edit requested", "Cambio solicitado"), [L("Sent ", "Enviado el ") + owWhen(e, s.edit_requested_at) + ".", s.edit_reason ? "“" + s.edit_reason + "”" : null, L("Everything stays locked until we answer.", "Todo sigue bloqueado hasta que respondamos.")]);
  if (k === "declined") return a.jsxs("div", { children: [box(k, L("Needs changes", "Necesita cambios"), [s.note || L("Fix the section below and submit again.", "Corrija la sección de abajo y envíe de nuevo.")]), slim] });
  if (k === "edit_granted") return a.jsxs("div", { children: [box(k, L("You can make changes", "Ya puede hacer cambios"), [s.note, L("Submit again when you finish.", "Envíe de nuevo cuando termine.")]), slim] });
  return slim;
}

/* drv3: scrolls to where the application stands. Tries again once the page has settled, because the locked page is shorter. */
export function owToStatus() {
  const go = (b) => { const x = document.querySelector('[data-ow="ride-app-status"]'); x && x.scrollIntoView({ behavior: b, block: "start" }); return x; };
  setTimeout(() => go("smooth"), 80);
  let mv = !1;
  const st = () => (mv = !0);
  addEventListener("touchstart", st, { passive: !0, once: !0 }); addEventListener("wheel", st, { passive: !0, once: !0 });
  [1100, 2200].forEach((ms) => setTimeout(() => { const x = document.querySelector('[data-ow="ride-app-status"]'); if (x && !mv) { const y = x.getBoundingClientRect().top; (y < 60 || y > 180) && go("smooth"); } }, ms));
}
/* drv3: the end of the page never goes blank after Submit. */
export function OwSent({ e, on }) {
  const s = OWA.s, L = (x, y) => t(e, x, y);
  if (!on && !owLocked()) return null;
  const k = s.status, h = k === "approved" ? L("Approved", "Aprobado") : k === "edit_requested" ? L("Edit requested", "Cambio solicitado") : L("Submitted", "Enviado"),
    b = k === "approved" ? L("Your driver profile is approved.", "Su perfil de conductor está aprobado.") : k === "edit_requested" ? L("We will answer your request here.", "Aquí le respondemos su solicitud.") : L("We're reviewing your profile and car. Allow up to 48 hours.", "Estamos revisando su perfil y su carro. Puede tardar hasta 48 horas.");
  return a.jsxs("section", { role: "status", "data-ow": "ride-sent", "data-state": k, className: "card mt-7 !p-4", children: [
    a.jsxs("div", { className: "flex items-center gap-3", children: [
      a.jsx("span", { "aria-hidden": "true", className: "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal text-[17px] font-extrabold text-white", children: "✓" }),
      a.jsxs("div", { className: "min-w-0", children: [a.jsx("h2", { className: "text-[18px] font-extrabold leading-tight", children: h }), a.jsx("p", { className: "mt-0.5 text-[14px] leading-snug opacity-80", children: b })] }),
    ] }),
    a.jsx("button", { type: "button", "data-ow": "ride-sent-top", onClick: owToStatus, className: "ow-tap ow-edge mt-3 min-h-[44px] w-full rounded-xl border text-[14.5px] font-bold", children: L("See my status", "Ver mi estado") }),
  ] });
}
