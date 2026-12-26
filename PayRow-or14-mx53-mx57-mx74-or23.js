/* or12 (Lee, 26 Dec 2026, 2:17 a.m.: "Think about how Uber does it"): how the ride is paid is settled before the request goes out, in a row right above Send.
   The choice is the passenger's own, kept on the server, and the server copies it onto every request they send. Send stays off until one is picked. */
import { a as R, j as t, W as tr, s as SB, u as useAuth } from "./index-DpAwH6VP.js";
/* The ride-making calls live in four files (plain request, preferred driver, round trip, Broadcast). Rather than touch each one, the shared client's rpc is
   wrapped ONCE here: while a request screen is open and its row has a saved choice, those calls are sent as ride_with_pay(way, function, arguments), which stores
   the way with the ride in the same transaction (pay14b). Dollar requests and calls without a chosen way pass through untouched.
   mx53 (Max, 26 Dec, 5:12 a.m.): once a way is chosen the plain create is never used, because it could store the other way. If the wrapper is not there, nothing is sent and
   the screen says so. The code OWPAYW is not a server answer, so the send keeps its operation ID and asks for its receipt before anything is sent again. */
let MISS = 0;
export const owPayMiss = (e) => (e && e.code === "OWPAYW") || (MISS > 0 && Date.now() - MISS < 15e3 && !!e && e.owRt === "pending");
const gone = (e) => !!e && (/^(PGRST202|PGRST203|42883)$/.test(String(e.code || "")) || /Could not find the function|no_such_call|bad_fn/.test(String(e.message || "")));
const MAKERS = { ride_request_create: 1, ride_request_create_preferred: 1, ride_request_create_rt_v1: 1, ride_broadcast_create: 1, ride_broadcast_create_v2: 1 };
let NOW_WAY = null;
if (!SB.__owPay) { SB.__owPay = 1; const raw = SB.rpc.bind(SB);
  SB.rpc = function (f, a, o) {
    const w = NOW_WAY;
    if (!w || !MAKERS[f] || !a || (a.p_currency && a.p_currency !== "COP")) return raw(f, a, o);
    return Promise.resolve(raw("ride_with_pay", { p_way: w, p_fn: f, p_args: a })).then((x) => { if (!gone(x && x.error)) { MISS = 0; return x; } MISS = Date.now(); return { data: null, error: { code: "OWPAYW", message: "pay_way_unavailable" } }; }); };
}
const rpc = async (f, a) => { const x = await Promise.race([SB.rpc(f, a), new Promise((_, no) => setTimeout(() => no({ message: "timeout" }), 10e3))]); if (x.error) throw x.error; return x.data; };
/* or23 (Lee, 26 Dec 2026, 1:55 p.m.: "Nothing should even start until that payment has been pre-authorized."): the saved way to pay.
   A card or Nequi is saved through Wompi's OWN form (no card number is typed in our screens) before the request goes out, and is charged when a driver accepts.
   Wompi Colombia has no hold, so the screen says "saved", never "pre-authorized". The row shows only when the server says it is needed (ride_source_state.required)
   or this member may save one (can_save); with both off, the screen is exactly what it was. */
const fn = async (body) => { const x = await Promise.race([SB.functions.invoke("ride-source", { body }), new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), 25e3))]);
  if (x.error) { let c = "network"; try { const j = await x.error.context.json(); c = (j && j.error) || c; } catch {} throw { code: c }; } return x.data; };
let WJS = null;
const widget = () => { if (window.WidgetCheckout) return Promise.resolve(); if (WJS) return WJS;
  WJS = new Promise((ok, no) => { const s = document.createElement("script"), z = setTimeout(() => { s.remove(); no({ code: "form_slow" }); }, 10e3); s.src = "https://checkout.wompi.co/widget.js"; s.async = !0;
    s.onload = () => { clearTimeout(z); window.WidgetCheckout ? ok() : no({ code: "form_slow" }); }; s.onerror = () => { clearTimeout(z); s.remove(); no({ code: "form_slow" }); }; document.head.appendChild(s); }).catch((e) => { WJS = null; throw e; });
  return WJS; };
export const srcName = (s, T) => (s.kind === "NEQUI" ? "Nequi" : (s.brand ? s.brand.charAt(0).toUpperCase() + s.brand.slice(1).toLowerCase() : T("Card", "Tarjeta"))) + (s.last_four ? T(" ending ", " terminada en ") + s.last_four : "");
export function usePayRow(l, on) {
  const T = (a, b) => tr(l, a, b), go = R.useRef(null), { userId: uid } = useAuth();
  /* mx74: every peso ride is paid in the app. Rides made while this row is shown carry "app" with them. */
  R.useEffect(() => { NOW_WAY = on ? "app" : null; return () => { NOW_WAY = null; }; }, [on]);
  const [st, setSt] = R.useState(null), [list, setList] = R.useState([]), [open, setOpen] = R.useState(!1), [busy, setBusy] = R.useState(""), [err, setErr] = R.useState(""), [tick, setTick] = R.useState(!1), [links, setLinks] = R.useState(null), seq = R.useRef(0), lock = R.useRef(!1);
  const load = R.useCallback(async () => { const q = ++seq.current; try { const a = await rpc("ride_source_state", {}); const b = a && (a.required || a.can_save) ? await rpc("ride_pay_sources_mine", {}) : []; if (q !== seq.current) return; setSt(a || null); setList(Array.isArray(b) ? b : []); } catch { if (q === seq.current) setSt((v) => v); } }, []);
  R.useEffect(() => { setSt(null); setList([]); if (on && uid) load(); return () => { seq.current++; }; }, [on, uid]);
  R.useEffect(() => { if (!on || !uid) return; const f = () => { document.visibilityState === "visible" && load(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, [on, uid]);
  const show = on && !!st && (st.required || st.can_save), good = list.find((s) => s.status === "available" && !s.test) || null, wait = !good && list.find((s) => s.status === "waiting") || null,
    need = on && !!st && st.required && !st.ready, ready = !need;
  const say = (c) => c === "form_slow" ? T("Wompi's form did not open. Try again.", "El formulario de Wompi no abrió. Intente de nuevo.") : c === "sources_not_open" ? T("Saving a card is not open yet.", "Guardar una tarjeta aún no está disponible.") : c === "source_refused" ? T("Wompi did not accept it. Try another card or Nequi.", "Wompi no la aceptó. Intente con otra tarjeta o Nequi.") : c === "too_many" ? T("You already have five. Remove one first.", "Ya tiene cinco. Quite una primero.") : T("It did not work. Try again.", "No funcionó. Intente de nuevo.");
  const add = async () => { if (lock.current || !tick) return; lock.current = !0; setErr(""); setBusy("open");
    try { const b = links && links.public_key ? links : await fn({ action: "begin" }); setLinks(b); await widget();
      const w = new window.WidgetCheckout({ publicKey: b.public_key, widgetOperation: "tokenize" }); setBusy(""); lock.current = !1;
      w.open(async (res) => { const ps = res && res.payment_source; if (!ps || !ps.token || lock.current) return; lock.current = !0; setBusy("save"); setErr("");
        try { await fn({ action: "save", kind: ps.type === "NEQUI" ? "NEQUI" : "CARD", token: String(ps.token), accepted_terms: !0 }); await load(); setOpen(!1); } catch (e) { setErr(say(e && e.code)); } finally { setBusy(""); lock.current = !1; } });
    } catch (e) { setErr(say(e && e.code)); setBusy(""); lock.current = !1; } };
  const drop = async (id) => { if (lock.current) return; lock.current = !0; setBusy("drop:" + id); setErr(""); try { await fn({ action: "forget", id }); await load(); } catch (e) { setErr(say(e && e.code)); } finally { setBusy(""); lock.current = !1; } };
  const ask = () => { if (!show) return; setOpen(!0); setErr(""); if (!links) fn({ action: "begin" }).then(setLinks, () => {}); };
  const A = { color: "inherit", textDecoration: "underline", textUnderlineOffset: 3, fontWeight: 700 };
  const sheet = open && show ? t.jsx("div", { "data-ow": "src-scrim", className: "fixed inset-0 z-[2000] flex items-end justify-center bg-black/55 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center", onClick: (ev) => { ev.target === ev.currentTarget && !busy && setOpen(!1); }, children:
    t.jsxs("div", { role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-src-t", "data-ow": "src-sheet", className: "max-h-[calc(100svh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl p-4", style: { background: "var(--overlay-bg, #ffffff)", boxShadow: "var(--frostedge), var(--glass-shadow)" }, children: [
      t.jsx("h2", { id: "ow-src-t", style: { fontSize: 18, fontWeight: 800, lineHeight: 1.25, margin: 0 }, children: T("Card or Nequi", "Tarjeta o Nequi") }),
      t.jsx("p", { style: { marginTop: 6, fontSize: 14, lineHeight: 1.4, opacity: 0.8 }, children: T("Saved with Wompi. You pay when a driver accepts.", "Se guarda con Wompi. Usted paga cuando un conductor acepte.") }),
      list.length ? t.jsx("div", { "data-ow": "src-list", style: { marginTop: 12, display: "grid", gap: 8 }, children: list.map((s) => t.jsxs("div", { "data-ow": "src-item", "data-status": s.status, style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, background: "rgba(128,128,128,.13)" }, children: [
        t.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25 }, children: srcName(s, T) }),
          s.status !== "available" || s.test ? t.jsx("span", { style: { display: "block", fontSize: 12.5, fontWeight: 700, color: "#B45309", lineHeight: 1.3 }, children: s.test ? T("Test only", "Solo de prueba") : s.status === "waiting" ? T("Waiting for Nequi to confirm", "Esperando que Nequi confirme") : T("Not accepted", "No aceptada") }) : null] }),
        t.jsx("button", { type: "button", "data-ow": "src-drop", disabled: !!busy, onClick: () => drop(s.id), className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-3 text-[13.5px] font-bold disabled:opacity-50", children: busy === "drop:" + s.id ? T("Removing…", "Quitando…") : T("Remove", "Quitar") })] }, s.id)) }) : null,
      t.jsxs("label", { "data-ow": "src-terms", style: { display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14, fontSize: 13.5, lineHeight: 1.4 }, children: [
        t.jsx("input", { type: "checkbox", checked: tick, onChange: (ev) => setTick(ev.target.checked), style: { width: 22, height: 22, flex: "none", marginTop: 1 } }),
        t.jsxs("span", { children: [T("I accept Wompi's ", "Acepto los "), links && links.terms_url ? t.jsx("a", { href: links.terms_url, target: "_blank", rel: "noopener noreferrer", style: A, children: T("terms", "términos de Wompi") }) : T("terms", "términos de Wompi"), T(" and its ", " y su "), links && links.personal_data_url ? t.jsx("a", { href: links.personal_data_url, target: "_blank", rel: "noopener noreferrer", style: A, children: T("use of my personal data", "tratamiento de mis datos personales") }) : T("use of my personal data", "tratamiento de mis datos personales"), "."] })] }),
      err ? t.jsx("p", { role: "alert", "data-ow": "src-err", style: { marginTop: 10, fontSize: 13.5, fontWeight: 700, color: "#E11D48", lineHeight: 1.35 }, children: err }) : null,
      t.jsx("button", { type: "button", "data-ow": "src-add", disabled: !tick || !!busy, "aria-busy": !!busy, onClick: add, className: "btn-primary mt-3 w-full disabled:opacity-50", style: { minHeight: 50 }, children: busy === "open" ? T("Opening Wompi…", "Abriendo Wompi…") : busy === "save" ? T("Saving…", "Guardando…") : good ? T("Add another", "Agregar otra") : T("Add", "Agregar") }),
      t.jsx("button", { type: "button", "data-ow": "src-close", disabled: !!busy, onClick: () => setOpen(!1), className: "ow-tap ow-edge mt-2 w-full rounded-full border px-3 py-3 text-[14px] font-bold disabled:opacity-50", children: T("Close", "Cerrar") })] }) }) : null;
  const node = on ? t.jsxs("section", { "data-ow": "pay-row", "data-way": "app", "data-src": show ? (good ? "saved" : wait ? "waiting" : "none") : "off", "aria-labelledby": "ow-pay-row-t", className: "mt-4", style: { padding: "12px 14px", borderRadius: 18, background: "rgba(20,184,166,.13)" }, children: [
    t.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }, children: [
      t.jsx("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: "M3 6.500h18v11H3zM3 10h18M6.500 14.500h4" }) }),
      t.jsxs("span", { style: { flex: "1 1 150px", minWidth: 0 }, children: [
        t.jsx("span", { id: "ow-pay-row-t", style: { display: "block", fontSize: 15.5, fontWeight: 800, lineHeight: 1.2 }, children: show && good ? srcName(good, T) : show ? T("Card or Nequi", "Tarjeta o Nequi") : T("You pay in the app", "Usted paga en la app") }),
        t.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, fontWeight: 600, opacity: 0.78, lineHeight: 1.3 }, children: show ? T("You pay when a driver accepts.", "Usted paga cuando un conductor acepte.") : T("Card, Nequi or bank transfer when a driver accepts. The driver sets off once it is paid.", "Tarjeta, Nequi o transferencia cuando un conductor acepte. El conductor sale cuando esté pagado.") })] }),
      show && good ? t.jsx("button", { type: "button", "data-ow": "src-change", onClick: ask, className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-4 text-[14px] font-bold", style: { marginLeft: "auto" }, children: T("Change", "Cambiar") }) : null] }),
    show && !good ? t.jsx("button", { type: "button", "data-ow": "src-open", onClick: ask, className: need ? "btn-primary mt-3 w-full" : "ow-tap ow-edge mt-3 w-full rounded-full border px-3 py-3 text-[14.5px] font-bold", style: { minHeight: 48 }, children: wait ? T("Waiting for Nequi", "Esperando a Nequi") : T("Add", "Agregar") }) : null,
    need ? t.jsx("p", { "data-ow": "src-need", style: { marginTop: 8, fontSize: 13, fontWeight: 700, lineHeight: 1.35 }, children: T("Add one to send your request.", "Agregue una para enviar su solicitud.") }) : null,
    sheet] }) : null;
  return { ok: () => ready, ready, ask, go, node, way: on ? "app" : null, refresh: load };
}
