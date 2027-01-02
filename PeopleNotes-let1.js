// people2 (Lee, 31 Dec 2026): what Lee knows about a driver, kept with that driver. Admin only; the server checks every call.
import { a as R, j as t, s as sb } from "./index-DpAwH6VP.js";
const call = (fn, a, ms = 15000) => Promise.race([Promise.resolve(sb.rpc(fn, a)), new Promise((z) => setTimeout(() => z({ error: { message: "timeout" } }), ms))]).catch(() => ({ error: { message: "net" } }));
const lim = (p, ms) => Promise.race([Promise.resolve(p), new Promise((_, no) => setTimeout(() => no(new Error("slow")), ms))]);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
const B = "ride-people-photos", btn = (k, x) => ({ minHeight: 46, flex: "1 1 auto", padding: "0 14px", borderRadius: 14, fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", justifyContent: "center", ...(k === "main" ? { background: "#0F766E", color: "#fff" } : { background: "rgba(128,128,128,.14)" }), ...x });
const err = (x) => t.jsx("p", { role: "alert", "data-ow": "pn-err", style: { margin: "8px 0 0", fontSize: 14, fontWeight: 800, color: "var(--ow-adm-red)" }, children: x });
/* a smaller copy made on the phone: lighter to send, and the place where the photo was taken is not in it */
async function shrink(f) {
  const u = URL.createObjectURL(f);
  try {
    const im = await lim(new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = () => n(new Error("image")); i.src = u; }), 15000);
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((y, n) => c.toBlob((b) => (b ? y(b) : n(new Error("image"))), "image/jpeg", 0.85));
  } finally { URL.revokeObjectURL(u); }
}
function Photo({ T, row, onRow, make }) {
  const [u, setU] = R.useState(void 0), [bz, setBz] = R.useState(!1), [e, setE] = R.useState(""), [ask, setAsk] = R.useState(!1), [n, again] = R.useState(0), inp = R.useRef(null), lock = R.useRef(!1), path = row && row.photo_path;
  R.useEffect(() => { let on = !0; setU(void 0); if (path) lim(sb.storage.from(B).createSignedUrl(path, 3600), 12000).then((x) => on && setU((x && x.data && x.data.signedUrl) || null), () => on && setU(null)); return () => { on = !1; }; }, [path, n]);
  const put = async (f) => {
    if (!f || lock.current) return; lock.current = !0; setBz(!0); setE("");
    try {
      const blob = await shrink(f), r0 = row || (await make()); if (!r0) throw new Error("note");
      const p = r0.id + "/" + uid() + ".jpg", up = await lim(sb.storage.from(B).upload(p, blob, { contentType: "image/jpeg" }), 45000); if (up.error) throw up.error;
      const r = await call("admin_ride_note_photo", { p_id: r0.id, p_path: p }); if (r.error) { sb.storage.from(B).remove([p]).catch(() => {}); throw r.error; }
      onRow(r.data.row); r.data.old && Promise.resolve(sb.storage.from(B).remove([r.data.old])).catch(() => {});
    } catch (x) { setE(x && x.message === "image" ? T("This file is not a photo we can read.", "No pudimos leer esa foto.") : T("The photo was not saved. Try again.", "La foto no se guardó. Intente de nuevo.")); }
    lock.current = !1; setBz(!1);
  };
  const off = async () => { if (lock.current) return; lock.current = !0; setBz(!0); setE(""); const r = await call("admin_ride_note_photo", { p_id: row.id, p_path: null });
    if (r.error) setE(T("Not removed. Try again.", "No se quitó. Intente de nuevo.")); else { onRow(r.data.row); r.data.old && Promise.resolve(sb.storage.from(B).remove([r.data.old])).catch(() => {}); } lock.current = !1; setBz(!1); setAsk(!1); };
  return t.jsxs("div", { "data-ow": "pn-photo", style: { marginTop: 10 }, children: [
    path ? t.jsx("div", { style: { width: 132, height: 132, borderRadius: 18, overflow: "hidden", background: "rgba(128,128,128,.14)", display: "grid", placeItems: "center" }, children: u ? t.jsx("a", { href: u, target: "_blank", rel: "noreferrer noopener", children: t.jsx("img", { src: u, alt: T("Photo of this person", "Foto de esta persona"), onError: () => setU(null), style: { width: 132, height: 132, objectFit: "cover", display: "block" } }) }) : u === null ? t.jsx("button", { type: "button", "data-ow": "pn-photo-again", onClick: () => again((x) => x + 1), style: { minHeight: 46, padding: 8, fontSize: 13, fontWeight: 800 }, children: T("Photo did not load. Try again", "La foto no cargó. Reintentar") }) : null }) : null,
    t.jsx("p", { style: { margin: path ? "8px 0 0" : 0, fontSize: 13.5, lineHeight: 1.35, opacity: 0.8 }, children: T("Ask the person first.", "Pídale permiso primero.") }),
    t.jsx("input", { ref: inp, type: "file", accept: "image/*", capture: "environment", hidden: !0, "data-ow": "pn-file", onChange: (ev) => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; put(f); } }),
    t.jsx("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }, children: ask ? [t.jsx("button", { type: "button", onClick: () => setAsk(!1), style: btn(), children: T("Back", "Volver") }, "b"), t.jsx("button", { type: "button", "data-ow": "pn-photo-off", disabled: bz, onClick: off, style: btn("", { color: "var(--ow-adm-red)" }), children: T("Yes, remove photo", "Sí, quitar foto") }, "y")]
      : [t.jsx("button", { type: "button", "data-ow": "pn-take", disabled: bz, "aria-busy": bz || void 0, onClick: () => inp.current && inp.current.click(), style: btn(), children: bz ? T("Saving…", "Guardando…") : path ? T("Take another", "Tomar otra") : T("Take photo", "Tomar foto") }, "t"), path ? t.jsx("button", { type: "button", disabled: bz, onClick: () => setAsk(!0), style: btn(), children: T("Remove photo", "Quitar foto") }, "r") : null] }),
    e ? err(e) : null] });
}
/** note + photo of one person. row = what the server has (or null). Typing survives a failed save and a reload. */
export function OwPersonNote({ T, row: row0, name, waitlist, user, onRow }) {
  const key = "ow:pn:" + (waitlist || user || (row0 && row0.id)), read = () => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const [row, setRow] = R.useState(row0 || null), [d, setD] = R.useState(read), [bz, setBz] = R.useState(!1), [e, setE] = R.useState(""), [newer, setNewer] = R.useState(null), lock = R.useRef(!1), box = R.useRef(null);
  R.useEffect(() => { if (row0 && (!row || row0.updated_at >= row.updated_at)) setRow(row0); }, [row0]);
  const open = d !== null, txt = (row && row.note) || "";
  const type = (v) => { setD(v); try { v === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, v); } catch {} };
  const take = (r) => { setRow(r); onRow && onRow(r); };
  const put = (note, seen) => call("admin_ride_note_put", { p_note: note, p_name: name || "", p_id: row ? row.id : null, p_waitlist: row ? null : waitlist || null, p_user: row ? null : user || null, p_seen: seen });
  const save = async (seen) => {
    if (lock.current) return; lock.current = !0; setBz(!0); setE("");
    const r = await put(d, seen), x = r && !r.error && r.data;
    if (x && x.ok) { take(x.row); type(null); setNewer(null); } else if (x && x.reason === "changed") { take(x.row); setNewer(x.row); } else setE(T("Not saved. Your words are still here. Try again.", "No se guardó. Su texto sigue aquí. Intente de nuevo."));
    lock.current = !1; setBz(!1);
  };
  const make = async () => { const r = await put("", null), x = r && !r.error && r.data; if (!x || !x.row) return null; take(x.row); return x.row; };
  return t.jsxs("div", { "data-ow": "pn", style: { marginTop: 10, padding: 12, borderRadius: 16, background: "rgba(128,128,128,.08)" }, children: [
    open ? t.jsxs(R.Fragment, { children: [
      t.jsxs("label", { style: { display: "block", fontSize: 13.5, fontWeight: 800 }, children: [T("Private note", "Nota privada"), t.jsx("textarea", { ref: box, "data-ow": "pn-text", rows: 4, maxLength: 2000, value: d, onChange: (ev) => type(ev.target.value), className: "input w-full text-base", style: { marginTop: 6, width: "100%" } })] }),
      t.jsx("p", { style: { margin: "6px 0 0", fontSize: 13, lineHeight: 1.35, opacity: 0.8 }, children: T("Only facts for work. Never race, health, religion or family matters.", "Solo datos del trabajo. Nunca raza, salud, religión ni asuntos de familia.") }),
      newer ? t.jsxs("div", { role: "alert", "data-ow": "pn-newer", style: { marginTop: 8, padding: 10, borderRadius: 12, background: "rgba(245,158,11,.16)", fontSize: 14, lineHeight: 1.4 }, children: [t.jsx("b", { children: T("This note was changed somewhere else. It now says:", "Esta nota se cambió en otro lugar. Ahora dice:") }), t.jsx("p", { style: { margin: "4px 0 0", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }, children: newer.note || T("(empty)", "(vacía)") })] }) : null,
      e ? err(e) : null,
      t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }, children: [
        t.jsx("button", { type: "button", "data-ow": "pn-cancel", disabled: bz, onClick: () => { type(null); setE(""); setNewer(null); }, style: btn(), children: newer ? T("Keep the other one", "Dejar la otra") : T("Cancel", "Cancelar") }),
        t.jsx("button", { type: "button", "data-ow": "pn-save", disabled: bz, "aria-busy": bz || void 0, onClick: () => save(newer ? newer.updated_at : row ? row.updated_at : null), style: btn("main"), children: bz ? T("Saving…", "Guardando…") : newer ? T("Save mine", "Guardar la mía") : T("Save", "Guardar") })] })] })
    : t.jsxs("button", { type: "button", "data-ow": "pn-open", onClick: () => { type(txt); setTimeout(() => box.current && box.current.focus(), 30); }, style: { display: "block", width: "100%", minHeight: 46, textAlign: "left" }, children: [
        t.jsx("span", { style: { display: "block", fontSize: 13.5, fontWeight: 800 }, children: txt ? T("Private note", "Nota privada") : T("Add a private note", "Agregar nota privada") }),
        txt ? t.jsx("span", { "data-ow": "pn-note", style: { display: "block", marginTop: 3, fontSize: 14.5, lineHeight: 1.4, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }, children: txt }) : null] }),
    t.jsx(Photo, { T, row, onRow: take, make })] });
}
/** people Lee met who have no number yet */
export function OwNoNumber({ T, rows, onRow, again }) {
  if (!rows.length) return null;
  return t.jsxs("section", { className: "card p-4", "data-ow": "no-number", children: [t.jsx("h4", { className: "text-[17px] font-black", children: T("Number missing", "Falta el número") + " (" + rows.length + ")" }), rows.map((r) => t.jsx(NoNum, { T, r, onRow, again }, r.id))] });
}
function NoNum({ T, r, onRow, again }) {
  const [v, setV] = R.useState(""), [bz, setBz] = R.useState(!1), [e, setE] = R.useState(""), lock = R.useRef(!1);
  const go = async () => { if (lock.current) return; lock.current = !0; setBz(!0); setE(""); const x = await call("admin_ride_note_number", { p_id: r.id, p_phone: v }), m = x && x.error && (x.error.message || ""); lock.current = !1; setBz(!1);
    if (m) return setE(m === "phone" ? T("Check the number. Outside Colombia, start with + and the country code.", "Revise el número. Fuera de Colombia, empiece con + y el código del país.") : m === "taken" ? T("That number is already on the list.", "Ese número ya está en la lista.") : T("Not saved. Try again.", "No se guardó. Intente de nuevo.")); again(); };
  return t.jsxs("div", { "data-ow": "no-number-row", style: { marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(128,128,128,.22)" }, children: [t.jsx("b", { className: "text-[15.5px]", style: { overflowWrap: "anywhere" }, children: r.name }),
    t.jsxs("form", { onSubmit: (ev) => { ev.preventDefault(); go(); }, style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }, children: [t.jsx("input", { "data-ow": "nn-input", type: "tel", inputMode: "tel", autoComplete: "off", value: v, onChange: (ev) => setV(ev.target.value), "aria-label": T("WhatsApp number of ", "WhatsApp de ") + r.name, placeholder: T("WhatsApp number", "Número de WhatsApp"), className: "input text-base", style: { flex: "1 1 170px", minWidth: 0, minHeight: 46 } }), t.jsx("button", { type: "submit", "data-ow": "nn-save", disabled: bz || !v.trim(), style: btn("main", { flex: "0 1 auto", opacity: bz || !v.trim() ? 0.55 : 1 }), children: bz ? T("Saving…", "Guardando…") : T("Add number", "Agregar número") })] }),
    e ? err(e) : null, t.jsx(OwPersonNote, { T, row: r, name: r.name, onRow })] });
}
export const EN = "Hi {name}, it's Lee, the founder of OneRide. Driver sign-up is ready!\n\nThis is just a heads-up, so you know what to have ready. The app will walk you through every step.\n\n1. Create your profile (about 1 minute)\n2. Submit your driver application (it opens right after)\n\nHave these ready:\n• Your ID and your driver's license\n• Photos of your car, outside and inside\n• A photo of your license plate\n• Your bank account or Nequi, so we can pay you\n\nWe normally answer within 48 hours.\n\nStart here: https://app.oneworldlabs.ai/rides/vehicle/\n\nAny questions? Reply here and you reach me directly. If you don't want these messages, just tell me.";
export const ES = "Hola {name}, soy Lee, el fundador de OneRide. ¡Ya puede registrarse como conductor!\n\nEsto es solo un aviso para que sepa qué tener a la mano. La app lo guía en cada paso.\n\n1. Cree su perfil (más o menos 1 minuto)\n2. Envíe su solicitud de conductor (se abre enseguida)\n\nTenga listo:\n• Su cédula y su licencia de conducción\n• Fotos del carro, por fuera y por dentro\n• Una foto de la placa\n• Su cuenta bancaria o Nequi, para poderle pagar\n\nNormalmente respondemos en menos de 48 horas.\n\nEmpiece aquí: https://app.oneworldlabs.ai/rides/vehicle/\n\n¿Tiene preguntas? Respóndame por aquí y le contesto yo mismo. Si no quiere estos mensajes, me dice y ya.";
const fill = (x, p) => x.replace(/\{name\}/g, String(p.name || "").trim().split(/\s+/)[0] || "");
/** one message to everyone: WhatsApp opens one person at a time, the text already written. Nothing is sent by itself. */
export function OwBlast({ T, people }) {
  const DK = "ow:blast", dr = () => { try { return JSON.parse(sessionStorage.getItem(DK) || "null"); } catch { return null; } };
  const [b, setB] = R.useState(void 0), [st, setSt] = R.useState(""), [id, setId] = R.useState(""), [en, setEn] = R.useState(EN), [es, setEs] = R.useState(ES), [off, setOff] = R.useState({}), [bz, setBz] = R.useState(!1), [e, setE] = R.useState(""), [mk, setMk] = R.useState({}), lock = R.useRef(!1);
  const load = () => call("admin_ride_blast", {}).then((r) => setB(r && !r.error && r.data ? r.data : null)); R.useEffect(() => { load(); const x = dr(); if (x) { setId(x.id); setEn(x.en); setEs(x.es); setOff(x.off || {}); setSt("edit"); } }, []);
  R.useEffect(() => { try { st === "edit" ? sessionStorage.setItem(DK, JSON.stringify({ id, en, es, off })) : st && sessionStorage.removeItem(DK); } catch {} }, [st, id, en, es, off]);
  const ppl = people.filter((p) => p.whatsapp), sel = ppl.filter((p) => !off[p.id]), bp = (b && b.people) || {}, list = b && b.id ? ppl.filter((p) => p.id in bp) : [], done = (p) => (p.id in mk ? mk[p.id] : !!bp[p.id]), left = list.filter((p) => !done(p)).length;
  const fresh = () => { setId(uid()); setEn(EN); setEs(ES); setOff(Object.fromEntries(ppl.filter((p) => p.approved).map((p) => [p.id, 1]))); setE(""); setSt("edit"); };
  const edit = () => { setId(b.id); setEn(b.en); setEs(b.es); setOff(Object.fromEntries(ppl.filter((p) => !(p.id in bp)).map((p) => [p.id, 1]))); setE(""); setSt("edit"); };
  const save = async () => { if (lock.current) return; if (!en.trim() || !es.trim() || !sel.length) return setE(!sel.length ? T("Choose at least one person.", "Elija al menos una persona.") : T("Write both texts.", "Escriba los dos textos.")); lock.current = !0; setBz(!0); setE("");
    const r = await call("admin_ride_blast_save", { p_id: id, p_en: en, p_es: es, p_people: sel.map((p) => p.id) }); lock.current = !1; setBz(!1); if (!r || r.error || !r.data) return setE(T("Not saved. Your text is still here. Try again.", "No se guardó. Su texto sigue aquí. Intente de nuevo.")); setMk({}); setB(r.data); setSt("list"); };
  const mark = async (p, v) => { setMk((m) => ({ ...m, [p.id]: v })); setE(""); const r = await call("admin_ride_blast_mark", { p_id: b.id, p_person: p.id, p_done: v }); if (!r || r.error) { setMk((m) => ({ ...m, [p.id]: !v })); setE(T("The mark was not saved for ", "No se guardó la marca de ") + p.name + "."); } };
  const ta = (k, v, set, l) => t.jsxs("label", { style: { display: "block", marginTop: 12, fontSize: 13.5, fontWeight: 800 }, children: [l, t.jsx("textarea", { "data-ow": "bl-" + k, rows: 6, maxLength: 1000, value: v, onChange: (ev) => set(ev.target.value), className: "input w-full text-base", style: { marginTop: 6, width: "100%" } })] });
  if (!ppl.length) return null;
  return t.jsxs("section", { className: "card p-4", "data-ow": "blast", children: [t.jsx("h4", { className: "text-[17px] font-black", children: T("Message everyone", "Mensaje para todos") }),
    st === "edit" ? t.jsxs(R.Fragment, { children: [
      t.jsx("p", { style: { margin: "6px 0 0", fontSize: 14, lineHeight: 1.4, opacity: 0.85 }, children: T("{name} becomes each person's first name. Each person gets the text in their language.", "{name} se cambia por el nombre de cada persona. Cada persona recibe el texto en su idioma.") }),
      ta("en", en, setEn, T("English", "Inglés")), ta("es", es, setEs, T("Spanish", "Español")),
      t.jsxs("fieldset", { style: { marginTop: 14, border: 0, padding: 0, minWidth: 0 }, children: [t.jsxs("legend", { style: { fontSize: 13.5, fontWeight: 800 }, children: [T("Who gets it", "Quién lo recibe"), " (", sel.length, ")"] }), ppl.map((p) => t.jsxs("label", { "data-ow": "bl-who", style: { display: "flex", alignItems: "center", gap: 12, minHeight: 46 }, children: [t.jsx("input", { type: "checkbox", checked: !off[p.id], onChange: () => setOff((o) => { const n = { ...o }; n[p.id] ? delete n[p.id] : (n[p.id] = 1); return n; }), style: { width: 22, height: 22, flex: "none", accentColor: "#0F766E" } }), t.jsx("span", { style: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, overflowWrap: "anywhere" }, children: p.name }), t.jsx("span", { style: { fontSize: 13, opacity: 0.75 }, children: p.lang === "en" ? T("English", "Inglés") : T("Spanish", "Español") })] }, p.id))] }),
      e ? err(e) : null,
      t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }, children: [t.jsx("button", { type: "button", "data-ow": "bl-cancel", disabled: bz, onClick: () => { setE(""); setSt(b && b.id ? "list" : "no"); }, style: btn(), children: T("Cancel", "Cancelar") }), t.jsx("button", { type: "button", "data-ow": "bl-save", disabled: bz, "aria-busy": bz || void 0, onClick: save, style: btn("main"), children: bz ? T("Saving…", "Guardando…") : T("Make the list", "Hacer la lista") })] })] })
    : b && b.id && list.length ? t.jsxs(R.Fragment, { children: [
      t.jsx("p", { role: "status", "data-ow": "bl-left", style: { margin: "6px 0 0", fontSize: 14, lineHeight: 1.4, fontWeight: 700 }, children: left ? T("WhatsApp opens with the text written. You press send. Left: ", "WhatsApp se abre con el texto escrito. Usted toca enviar. Faltan: ") + left : T("Done with everyone.", "Terminó con todos.") }),
      e ? err(e) : null,
      list.map((p) => t.jsxs("div", { "data-ow": "bl-row", "data-done": done(p) ? "1" : "0", style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(128,128,128,.22)" }, children: [t.jsxs("b", { style: { flex: "1 1 110px", minWidth: 0, fontSize: 15.5, overflowWrap: "anywhere" }, children: [p.name, done(p) ? t.jsx("span", { style: { display: "block", fontSize: 13, opacity: 0.8 }, children: T("Opened in WhatsApp", "Abierto en WhatsApp") }) : null] }),
        done(p) ? t.jsx("button", { type: "button", "data-ow": "bl-undo", onClick: () => mark(p, !1), style: btn("", { flex: "0 1 auto" }), children: T("Not sent", "No se envió") }) : t.jsx("a", { href: "https://wa.me/" + p.whatsapp.slice(1) + "?text=" + encodeURIComponent(fill(p.lang === "en" ? b.en : b.es, p)), target: "_blank", rel: "noopener", "data-ow": "bl-open", onClick: () => mark(p, !0), style: btn("main", { flex: "0 1 auto", textDecoration: "none" }), children: T("Open WhatsApp", "Abrir WhatsApp") })] }, p.id)),
      t.jsxs("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }, children: [t.jsx("button", { type: "button", "data-ow": "bl-edit", onClick: edit, style: btn(), children: T("Change text or people", "Cambiar texto o personas") }), t.jsx("button", { type: "button", "data-ow": "bl-new", onClick: fresh, style: btn(), children: T("New message", "Mensaje nuevo") })] })] })
    : b === void 0 ? t.jsx("div", { className: "ow-shimmer", "aria-hidden": !0, style: { height: 46, borderRadius: 14, marginTop: 10 } })
    : b === null ? t.jsxs("div", { children: [err(T("This did not load.", "Esto no cargó.")), t.jsx("button", { type: "button", "data-ow": "bl-again", onClick: () => { setB(void 0); load(); }, style: btn("", { marginTop: 8 }), children: T("Try again", "Intentar de nuevo") })] })
    : t.jsxs(R.Fragment, { children: [t.jsx("p", { style: { margin: "6px 0 10px", fontSize: 14, lineHeight: 1.4, opacity: 0.85 }, children: T("Write once, then open WhatsApp for each person.", "Escriba una vez y abra WhatsApp para cada persona.") }), t.jsx("button", { type: "button", "data-ow": "bl-start", onClick: fresh, style: btn("main"), children: T("Write the message", "Escribir el mensaje") })] })] });
}
/** the note of one driver, in his folder */
export function OwDriverNote({ T, id, name }) {
  const [r, setR] = R.useState(void 0), load = () => call("admin_ride_notes", {}).then((x) => setR(x && !x.error && Array.isArray(x.data) ? x.data.find((n) => n.user_id === id) || null : !1));
  R.useEffect(() => { setR(void 0); load(); }, [id]);
  if (r === void 0) return null;
  if (r === !1) return t.jsxs("div", { className: "card p-4", children: [err(T("The private note did not load.", "La nota privada no cargó.")), t.jsx("button", { type: "button", "data-ow": "pn-reload", onClick: load, style: btn("", { marginTop: 8 }), children: T("Try again", "Intentar de nuevo") })] });
  return t.jsx("section", { className: "card p-4", "data-ow": "driver-note", children: t.jsx(OwPersonNote, { T, row: r, name, user: id }) });
}
/** a person taken off the list takes his photo with him */
export async function owDropPhoto(row) { if (row && row.photo_path) { const r = await call("admin_ride_note_photo", { p_id: row.id, p_path: null }); if (r.error) return r; try { await lim(sb.storage.from(B).remove([row.photo_path]), 15000); } catch {} } return {}; }
