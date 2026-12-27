/* or27 + or29 (Lee, 26 Dec 2026, 6:44 p.m.: "what happened to our wallet?"): ONE wallet. The card or Nequi saved for Colombia lives in the Wallet page:
   the saved one with its last four and a Default mark, Remove, and Add with Wompi's tick box right there, so one tap opens Wompi.
   The card number is typed only in Wompi's own form. Wompi's form has no language setting, so in English one line says the next screen is in Spanish.
   Shown only when the server says this member may save one (ride_source_state.can_save or required). */
import { a as R, j as t, W as tr, s as SB, u as useAuth } from "./index-DpAwH6VP.js";
const rpc = async (f, a) => { const x = await Promise.race([SB.rpc(f, a), new Promise((_, no) => setTimeout(() => no({ message: "timeout" }), 10e3))]); if (x.error) throw x.error; return x.data; };
const fn = async (body) => { const x = await Promise.race([SB.functions.invoke("ride-source", { body }), new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), 25e3))]);
  if (x.error) { let c = "network"; try { const j = await x.error.context.json(); c = (j && j.error) || c; } catch {} throw { code: c }; } return x.data; };
let WJS = null;
const widget = () => { if (window.WidgetCheckout) return Promise.resolve(); if (WJS) return WJS;
  WJS = new Promise((ok, no) => { const s = document.createElement("script"), z = setTimeout(() => { s.remove(); no({ code: "form_slow" }); }, 10e3); s.src = "https://checkout.wompi.co/widget.js"; s.async = !0;
    s.onload = () => { clearTimeout(z); window.WidgetCheckout ? ok() : no({ code: "form_slow" }); }; s.onerror = () => { clearTimeout(z); s.remove(); no({ code: "form_slow" }); }; document.head.appendChild(s); }).catch((e) => { WJS = null; throw e; });
  return WJS; };
const name = (s, T) => (s.kind === "NEQUI" ? "Nequi" : (s.brand ? s.brand.charAt(0).toUpperCase() + s.brand.slice(1).toLowerCase() : T("Card", "Tarjeta"))) + (s.last_four ? T(" ending ", " terminada en ") + s.last_four : "");
export function OwCoPay({ lang, onBack, backLabel }) {
  const T = (a, b) => tr(lang, a, b), { userId: uid } = useAuth();
  const [st, setSt] = R.useState(null), [list, setList] = R.useState([]), [busy, setBusy] = R.useState(""), [err, setErr] = R.useState(""), [tick, setTick] = R.useState(!1), [links, setLinks] = R.useState(null), [fresh, setFresh] = R.useState(""), seq = R.useRef(0), lock = R.useRef(!1), ids = R.useRef(null), att = R.useRef(null), nAtt = R.useRef(0), me = R.useRef(uid), watch = R.useRef(0);
  me.current = uid;
  /* or29 (Max HOLD OR27): ONE attempt at a time, bound to the member who started it. It is held from the tap until Wompi's window closes or the save ends, and only
     that same attempt can free it. Wompi's widget has no "closed" callback, so the window node this attempt added is watched (it gets the attribute hidden when closed).
     A late or second answer, or an answer after the member changed, is dropped: nothing is saved under another account. */
  const free = (a) => { if (att.current !== a) return; att.current = null; lock.current = !1; clearInterval(watch.current); setBusy(""); };
  R.useEffect(() => () => { att.current = null; lock.current = !1; clearInterval(watch.current); }, [uid]);
  const shown = !!uid && !!st && !!(st.required || st.can_save);
  R.useEffect(() => { if (!shown) return undefined; window.__owCoShown = (window.__owCoShown || 0) + 1; window.dispatchEvent(new Event("ow-co-pay")); return () => { window.__owCoShown = Math.max(0, (window.__owCoShown || 1) - 1); window.dispatchEvent(new Event("ow-co-pay")); }; }, [shown]);
  const load = R.useCallback(async (mark) => { const q = ++seq.current; try { const a = await rpc("ride_source_state", {}); const b = a && (a.required || a.can_save) ? await rpc("ride_pay_sources_mine", {}) : []; if (q !== seq.current) return;
      const L = Array.isArray(b) ? b : []; if (mark && ids.current) { const n = L.find((s) => !ids.current[s.id]); n && setFresh(n.id); } ids.current = Object.fromEntries(L.map((s) => [s.id, 1])); setSt(a || null); setList(L); try { window.dispatchEvent(new Event("ow-co-pay-list")); } catch {} } catch { if (q === seq.current && !ids.current) { setSt(null); setList([]); } } }, []);
  R.useEffect(() => { setSt(null); setList([]); setErr(""); setTick(!1); setFresh(""); setBusy(""); ids.current = null; if (uid) { load(); fn({ action: "begin" }).then((b) => setLinks(b), () => {}); } return () => { seq.current++; }; }, [uid]);
  R.useEffect(() => { if (!uid) return; const f = () => { document.visibilityState === "visible" && load(); }; document.addEventListener("visibilitychange", f); window.addEventListener("focus", f); return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("focus", f); }; }, [uid]);
  if (!shown) return null;
  const good = list.find((s) => s.status === "available" && !s.test) || null;
  const say = (c) => c === "form_slow" ? T("Wompi's form did not open. Try again.", "El formulario de Wompi no abrió. Intente de nuevo.") : c === "sources_not_open" ? T("Saving a card is not open yet.", "Guardar una tarjeta aún no está disponible.") : c === "source_refused" ? T("Wompi did not accept it. Try another card or Nequi.", "Wompi no lo aceptó. Pruebe otra tarjeta o Nequi.") : c === "terms_required" ? T("Tick the box first.", "Marque la casilla primero.") : T("That did not go through. Try again.", "No se pudo. Intente de nuevo.");
  const add = async () => { if (lock.current || att.current || !tick) return; const a = { id: ++nAtt.current, uid, done: !1 }; att.current = a; lock.current = !0; setErr(""); setBusy("open");
    try { const b = links && links.public_key ? links : await fn({ action: "begin" }); if (att.current !== a || me.current !== a.uid) return; setLinks(b); await widget(); if (att.current !== a || me.current !== a.uid) return;
      /* or31 (Max HOLD OR29): Wompi makes a NEW window node for every attempt and only hides the old ones. The nodes that exist before this attempt are noted,
         so the watcher below follows the node THIS attempt added, never an old hidden one. */
      const before = new Set(document.querySelectorAll(".waybox-modal"));
      const w = new window.WidgetCheckout({ publicKey: b.public_key, widgetOperation: "tokenize" }); setBusy("wompi");
      w.open(async (res) => { const ps = res && res.payment_source; if (!ps || !ps.token || att.current !== a || a.done || me.current !== a.uid) return; a.done = !0; clearInterval(watch.current); setBusy("save"); setErr("");
        try { await fn({ action: "save", kind: ps.type === "NEQUI" ? "NEQUI" : "CARD", token: String(ps.token), accepted_terms: !0 }); if (att.current === a && me.current === a.uid) { await load(!0); setTick(!1); } }
        catch (e) { if (att.current === a) { setErr(e && e.code === "timeout" ? T("We could not confirm the save. Check the list before you try again.", "No pudimos confirmar. Revise la lista antes de intentar de nuevo.") : say(e && e.code)); load(!0); } } finally { free(a); } });
      /* closed without an answer (Esc, the X, "back to the shop"): free the attempt so Add works again */
      let mine = null; const t0 = Date.now(); clearInterval(watch.current);
      watch.current = setInterval(() => { if (att.current !== a) { clearInterval(watch.current); return; } if (a.done) return;
        if (!mine) { mine = [...document.querySelectorAll(".waybox-modal")].find((m) => !before.has(m)) || null; if (!mine) { if (Date.now() - t0 > 4e3) free(a); return; } }
        /* held for as long as this attempt's own window is on the page and not hidden: no timer frees a visible window */
        if (!mine.isConnected || mine.hasAttribute("hidden")) free(a); }, 400);
    } catch (e) { if (att.current === a) { setErr(say(e && e.code)); free(a); } } };
  const drop = async (id) => { if (lock.current || att.current) return; const who = uid; lock.current = !0; setBusy("drop:" + id); setErr(""); try { await fn({ action: "forget", id }); await load(); } catch (e) { me.current === who && setErr(say(e && e.code)); } finally { if (me.current === who && !att.current) { setBusy(""); lock.current = !1; } } };
  const A = { color: "inherit", textDecoration: "underline", textUnderlineOffset: 3, fontWeight: 700 }, pill = (bg, fg, txt) => t.jsx("span", { style: { display: "inline-block", marginTop: 3, padding: "2px 8px", borderRadius: 999, background: bg, color: fg, fontSize: 12, fontWeight: 800, lineHeight: 1.4 }, children: txt });
  return t.jsxs("section", { "data-ow": "co-pay", "aria-labelledby": "ow-co-pay-t", className: "mt-4", children: [
    t.jsx("p", { id: "ow-co-pay-t", className: "px-1 text-[11px] font-bold uppercase tracking-[0.08em] opacity-45", children: T("Colombia · card or Nequi", "Colombia · tarjeta o Nequi") }),
    t.jsxs("div", { className: "mt-2 rounded-2xl p-3", style: { background: "rgba(128,128,128,.11)" }, children: [
      t.jsx("p", { style: { fontSize: 13.5, lineHeight: 1.4, opacity: 0.8, margin: 0 }, children: T("For rides in pesos. Saved with Wompi. You pay when a driver accepts.", "Para viajes en pesos. Se guarda con Wompi. Usted paga cuando un conductor acepte.") }),
      list.length ? t.jsx("div", { "data-ow": "co-list", style: { marginTop: 10, display: "grid", gap: 8 }, children: list.map((s) => t.jsxs("div", { "data-ow": "co-item", "data-status": s.status, "data-new": fresh === s.id ? "1" : "0", style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 12px", borderRadius: 14, background: "var(--overlay-bg, rgba(255,255,255,.7))", outline: fresh === s.id ? "2px solid #0D9488" : "none" }, children: [
        t.jsxs("span", { style: { flex: "1 1 96px", minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25 }, children: name(s, T) }),
          s.test ? pill("rgba(180,83,9,.16)", "#B45309", T("Test only", "Solo de prueba")) : s.status === "waiting" ? pill("rgba(180,83,9,.16)", "#B45309", T("Waiting for Nequi", "Esperando a Nequi")) : s.status !== "available" ? pill("rgba(225,29,72,.14)", "#E11D48", T("Not accepted", "No aceptada")) : good && good.id === s.id ? pill("rgba(13,148,136,.18)", "#0F766E", fresh === s.id ? T("Saved · Default", "Guardada · Principal") : T("Default", "Principal")) : null] }),
        t.jsx("button", { type: "button", "data-ow": "co-drop", disabled: !!busy, onClick: () => drop(s.id), className: "ow-tap ow-edge min-h-11 shrink-0 rounded-xl border px-3 text-[13.5px] font-bold disabled:opacity-50", style: { marginLeft: "auto" }, children: busy === "drop:" + s.id ? T("Removing…", "Quitando…") : T("Remove", "Quitar") })] }, s.id)) }) : null,
      onBack && good ? t.jsx("button", { type: "button", "data-ow": "co-back", onClick: onBack, className: "btn-primary mt-3 w-full", style: { minHeight: 50 }, children: backLabel || T("Back to your request", "Volver a su solicitud") }) : null,
      t.jsxs("label", { "data-ow": "co-terms", style: { display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14, fontSize: 13.5, lineHeight: 1.4 }, children: [
        t.jsx("input", { type: "checkbox", checked: tick, onChange: (ev) => setTick(ev.target.checked), style: { width: 22, height: 22, flex: "none", marginTop: 1 } }),
        t.jsxs("span", { children: [T("I accept Wompi's ", "Acepto los "), links && links.terms_url ? t.jsx("a", { href: links.terms_url, target: "_blank", rel: "noopener noreferrer", style: A, children: T("terms", "términos de Wompi") }) : T("terms", "términos de Wompi"), T(" and its ", " y su "), links && links.personal_data_url ? t.jsx("a", { href: links.personal_data_url, target: "_blank", rel: "noopener noreferrer", style: A, children: T("use of my personal data", "tratamiento de mis datos personales") }) : T("use of my personal data", "tratamiento de mis datos personales"), "."] })] }),
      err ? t.jsx("p", { role: "alert", "data-ow": "co-err", style: { marginTop: 10, fontSize: 13.5, fontWeight: 700, color: "#E11D48", lineHeight: 1.35 }, children: err }) : null,
      t.jsx("button", { type: "button", "data-ow": "co-add", disabled: !tick || !!busy, "aria-busy": !!busy, onClick: add, className: (onBack && good ? "ow-tap ow-edge rounded-full border px-3 text-[14.5px] font-bold" : "btn-primary") + " mt-3 w-full disabled:opacity-50", style: { minHeight: 50 }, children: busy === "open" ? T("Opening Wompi…", "Abriendo Wompi…") : busy === "wompi" ? T("Wompi is open", "Wompi está abierto") : busy === "save" ? T("Saving…", "Guardando…") : good ? T("Add another", "Agregar otra") : T("Add", "Agregar") }),
      tr(lang, "en", "es") === "en" ? t.jsx("p", { "data-ow": "co-lang", style: { marginTop: 8, fontSize: 12.5, lineHeight: 1.35, opacity: 0.7 }, children: "The next screen is from Wompi and is in Spanish." }) : null] })] });
}
