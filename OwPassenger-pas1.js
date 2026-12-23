/* pas1 (Lee, 23 Dec 2026): choose who is riding, inside the app.
   - One searchable list: past passengers plus contacts added once. One tap picks a person; there is no second button.
   - The country comes from the number itself (a US number is +1, never forced to +57). A person with several numbers, or a
     number that fits two countries, asks which one. Typing uses the app's own phone box with its country list.
   - A browser never lets a site read the contact list; it only hands over the people ticked in the phone's own screen, so
     several can be ticked at once. The installed app reads them in place once its version carries the contacts plugin.
   - Added contacts stay on this phone, under this account. Only the chosen passenger is sent with the ride. */
import { a as R, j as x, s as sb, W as tr, aF as PhoneBox, bJ as parse } from "./index-DpAwH6VP.js";
const HOME = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === "America/Bogota" ? "CO" : "US"; } catch { return "CO"; } };
const flag = (cc) => (cc || "").replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
const ok = (p, norm) => { try { return p && p.isValid && p.isValid() && (!/^\+57/.test(p.number) || /^\+573\d{9}$/.test(p.number)) && norm(p.number) ? { p: norm(p.number), cc: p.country || "", t: p.formatInternational() } : null; } catch { return null; } };
const tryP = (s, cc) => { try { return cc ? parse(s, cc) : parse(s); } catch { return null; } };
/** every real number this text can be: usually one; two when it fits both countries */
export function owGuess(raw, norm) {
  const s = String(raw == null ? "" : raw).trim(), d = s.replace(/\D/g, ""), out = [], add = (z) => { z && !out.some((o) => o.p === z.p) && out.push(z); };
  if (d.length < 7) return out;
  if (/^\s*(\+|00)/.test(s)) { add(ok(tryP("+" + d.replace(/^00/, "")), norm)); return out; }
  const h = HOME();
  for (const cc of [h, h === "CO" ? "US" : "CO"]) add(ok(tryP(s, cc), norm));
  if (!out.length) add(ok(tryP("+" + d), norm));
  if (!out.length) for (const cc of ["MX", "ES", "GB", "PE", "EC", "BR", "AR", "CL", "PA", "VE"]) { add(ok(tryP(s, cc), norm)); if (out.length) break; }
  return out;
}
const KEY = (u) => "ow_ride_people_" + (u || "-");
const load = (u) => { try { const v = JSON.parse(localStorage.getItem(KEY(u)) || "[]"); return Array.isArray(v) ? v.filter((q) => q && typeof q.n === "string" && Array.isArray(q.t)) : []; } catch { return []; } };
const store = (u, v) => { try { localStorage.setItem(KEY(u), JSON.stringify(v.slice(0, 3000))); return !0; } catch { return !1; } };
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const native = () => { try { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Contacts && C.Plugins.Contacts.getContacts ? C.Plugins.Contacts : null; } catch { return null; } };
const webPick = () => typeof navigator !== "undefined" && navigator.contacts && typeof navigator.contacts.select === "function" && window.isSecureContext;
const late = (p) => Promise.race([Promise.resolve(p), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 8e3))]);
const btn = { background: "transparent", border: 0, cursor: "pointer", color: "inherit", minHeight: 44 };
const line = { overflowX: "auto", overflowY: "hidden", whiteSpace: "nowrap", scrollbarWidth: "none" };
const Face = ({ n }) => x.jsx("span", { "aria-hidden": "true", style: { flex: "0 0 40px", width: 40, height: 40, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800, background: "linear-gradient(145deg,rgba(13,148,136,.40),rgba(20,184,166,.12))" }, children: n.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() });

export function OwPassengerSheet({ lang: e, uid, sel, norm, onPick, onClose }) {
  const [recents, setRec] = R.useState(null), [err, setErr] = R.useState(!1), [mine, setMine] = R.useState(() => load(uid)), [q, setQ] = R.useState(""), [open, setOpen] = R.useState(null),
    [form, setForm] = R.useState(null), [bad, setBad] = R.useState(""), [note, setNote] = R.useState(""), [busy, setBusy] = R.useState(!1), live = R.useRef(!0);
  const t = (a, b) => tr(e, a, b);
  const fetchRec = () => { setErr(!1); late(sb.rpc("ride_recents_list")).then((r) => { if (!live.current) return; if (r && !r.error && Array.isArray(r.data)) setRec(r.data); else { setErr(!0); setRec((o) => o || []); } }).catch(() => { live.current && (setErr(!0), setRec((o) => o || [])); }); };
  R.useEffect(() => {
    live.current = !0; fetchRec(); const k = (ev) => { ev.key === "Escape" && onClose(); }; document.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { live.current = !1; document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, []);
  const use = (n, p) => onPick({ n: n.trim().slice(0, 60), p });
  const people = R.useMemo(() => {
    const out = [], have = new Set();
    for (const r of recents || []) { out.push({ k: "r" + r.id, id: r.id, n: r.name, o: [{ p: r.phone, cc: (() => { try { return parse(r.phone).country || ""; } catch { return ""; } })(), t: (() => { try { return parse(r.phone).formatInternational(); } catch { return r.phone; } })() }] }); have.add(r.phone); }
    mine.forEach((m, i) => { const o = []; m.t.forEach((z) => owGuess(z, norm).forEach((g) => { o.some((w) => w.p === g.p) || o.push(g); })); if (o.length === 1 && have.has(o[0].p)) return; out.push({ k: "m" + i, i, n: m.n, o, raw: m.t }); });
    return out;
  }, [recents, mine]);
  const f = fold(q), fd = q.replace(/\D/g, ""), shown = people.filter((p) => !f || fold(p.n).includes(f) || (fd.length > 2 && p.o.some((o) => o.p.includes(fd))));
  const tap = (p) => {
    setNote("");
    if (p.o.length === 1) return use(p.n, p.o[0].p);
    if (p.o.length > 1) return setOpen(open === p.k ? null : p.k);
    setForm({ n: p.n, p: "", ok: !1 }); setBad(t("This number needs its country. Pick it below.", "A este número le falta el país. Elíjalo abajo."));
  };
  const merge = (list) => {
    const add = list.map((c) => ({ n: String(c.n || "").trim().slice(0, 60), t: [...new Set((c.t || []).map((z) => String(z).trim()).filter(Boolean))].slice(0, 8) })).filter((c) => c.n && c.t.length);
    if (!add.length) { list.length && setNote(t("No phone number on that contact.", "Ese contacto no tiene número.")); return []; }
    const by = new Map(mine.map((m) => [fold(m.n), m])); add.forEach((c) => by.set(fold(c.n), c));
    const all = [...by.values()].sort((a, b) => fold(a.n).localeCompare(fold(b.n))); setMine(all); store(uid, all); return add;
  };
  const bring = async () => {
    if (busy) return; setBusy(!0); setNote("");
    try {
      const N = native(); let got;
      if (N) {
        const pm = N.requestPermissions ? await N.requestPermissions() : null;
        if (pm && pm.contacts && pm.contacts === "denied") throw new Error("denied");
        const r = await N.getContacts({ projection: { name: !0, phones: !0 } });
        got = ((r && r.contacts) || []).map((c) => ({ n: (c.name && (c.name.display || c.name.given)) || "", t: (c.phones || []).map((z) => z.number) }));
      } else got = ((await navigator.contacts.select(["name", "tel"], { multiple: !0 })) || []).map((c) => ({ n: (c.name && c.name[0]) || "", t: c.tel || [] }));
      if (!live.current) return;
      const add = merge(got);
      /* exactly one person ticked: that is the passenger, so finish here when the number is clear */
      if (add.length === 1) { const o = []; add[0].t.forEach((z) => owGuess(z, norm).forEach((g) => { o.some((w) => w.p === g.p) || o.push(g); })); if (o.length === 1) return use(add[0].n, o[0].p); setQ(add[0].n); if (!o.length) { setForm({ n: add[0].n, p: "", ok: !1 }); setBad(t("This number needs its country. Pick it below.", "A este número le falta el país. Elíjalo abajo.")); } }
      else if (add.length) setQ("");
    } catch (z) { if (live.current && !(z && z.name === "AbortError")) setNote(t("We could not open your contacts. Allow contacts in your phone settings, or type the number.", "No pudimos abrir sus contactos. Permítalos en los ajustes del teléfono, o escriba el número.")); }
    finally { live.current && setBusy(!1); }
  };
  /* one ticked person with several numbers: their numbers are open already */
  R.useEffect(() => { if (q && shown.length === 1 && shown[0].o.length > 1) setOpen(shown[0].k); }, [q, mine, recents]);
  const drop = (p) => {
    if (p.i != null) { const all = mine.filter((_, i) => i !== p.i); setMine(all); store(uid, all); return; }
    late(sb.rpc("ride_recents_delete", { p_id: p.id })).then((r) => { if (!live.current) return; r && !r.error ? setRec((o) => (o || []).filter((z) => z.id !== p.id)) : setErr(!0); }).catch(() => live.current && setErr(!0));
  };
  const save = () => { const n = form.n.trim(), p = form.ok ? norm(form.p) : null; if (!n) return setBad(t("Enter their name.", "Escriba su nombre.")); if (!p) return setBad(t("Check the number and its country.", "Revise el número y su país.")); use(n, p); };
  const can = !!native() || webPick(), soft = { minHeight: 48, borderRadius: 14, border: 0, background: "rgba(128,136,148,.16)", color: "inherit", fontWeight: 700, fontSize: 14, padding: "0 16px", cursor: "pointer" };
  return x.jsxs("div", { "data-ow": "ride-for-sheet", style: { position: "fixed", inset: 0, zIndex: 2500 }, children: [
    x.jsx("div", { "aria-hidden": "true", onClick: onClose, style: { position: "absolute", inset: 0, background: "rgba(0,0,0,.5)" } }),
    x.jsxs("div", { role: "dialog", "aria-modal": "true", "aria-label": t("Choose a passenger", "Elegir pasajero"), className: "card", style: { position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "88vh", display: "flex", flexDirection: "column", borderRadius: "22px 22px 0 0", padding: "12px 16px calc(16px + env(safe-area-inset-bottom,0px))", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" }, children: [
      x.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        x.jsx("h3", { style: { margin: 0, fontSize: 18, fontWeight: 800 }, children: t("Choose a passenger", "Elegir pasajero") }),
        x.jsx("button", { type: "button", "data-ow": "ride-for-close", autoFocus: !0, onClick: onClose, "aria-label": t("Close", "Cerrar"), style: { ...btn, minWidth: 44, fontSize: 24, marginRight: -10 }, children: "\u00d7" })] }),
      form ? x.jsxs("form", { "data-ow": "ride-for-form", style: { overflowY: "auto" }, onSubmit: (ev) => { ev.preventDefault(); save(); }, children: [
        x.jsx("label", { htmlFor: "ow-rp-n", style: { display: "block", fontSize: 13, fontWeight: 700, margin: "6px 0 4px" }, children: t("Name", "Nombre") }),
        x.jsx("input", { id: "ow-rp-n", "data-ow": "ride-for-name", className: "input w-full", value: form.n, maxLength: 60, autoComplete: "off", onChange: (ev) => { const v = ev.target.value; setForm((o) => ({ ...o, n: v })); setBad(""); } }),
        x.jsx("label", { htmlFor: "ow-rp-p", style: { display: "block", fontSize: 13, fontWeight: 700, margin: "12px 0 4px" }, children: t("Mobile number", "Celular") }),
        x.jsx(PhoneBox, { id: "ow-rp-p", value: form.p, defaultCountry: HOME(), onChange: (v, good) => { setForm((o) => ({ ...o, p: v, ok: !!good })); setBad(""); }, inputProps: { "data-ow": "ride-for-phone", autoComplete: "off" } }),
        bad ? x.jsx("p", { role: "alert", "data-ow": "ride-for-bad", style: { fontSize: 13, fontWeight: 600, color: "#dc2626", margin: "8px 0 0" }, children: bad }) : null,
        x.jsxs("div", { style: { display: "flex", gap: 8, marginTop: 16 }, children: [
          x.jsx("button", { type: "button", "data-ow": "ride-for-back", onClick: () => { setForm(null); setBad(""); }, style: soft, children: t("Back", "Atrás") }),
          x.jsx("button", { type: "submit", "data-ow": "ride-for-save", className: "btn-primary text-center", style: { minHeight: 48, flex: 1 }, children: t("Done", "Listo") })] })] })
      : x.jsxs(R.Fragment, { children: [
        people.length > 4 || q ? x.jsx("input", { type: "search", "data-ow": "ride-for-search", className: "input w-full", value: q, onChange: (ev) => { setQ(ev.target.value); setOpen(null); }, placeholder: t("Search a name or number", "Busque un nombre o número"), "aria-label": t("Search a name or number", "Busque un nombre o número"), autoComplete: "off", style: { marginTop: 4 } }) : null,
        x.jsxs("div", { "data-ow": "ride-for-list", style: { overflowY: "auto", WebkitOverflowScrolling: "touch", margin: "8px 0", minHeight: 40 }, children: [
          recents === null && !mine.length ? x.jsx("p", { role: "status", style: { fontSize: 13, opacity: .7 }, children: t("Loading\u2026", "Cargando\u2026") }) : null,
          err ? x.jsxs("p", { role: "alert", "data-ow": "ride-for-err", style: { fontSize: 13, fontWeight: 600, color: "#dc2626" }, children: [t("We could not load your past passengers.", "No pudimos cargar sus pasajeros anteriores."), " ", x.jsx("button", { type: "button", onClick: fetchRec, style: { ...btn, color: "inherit", fontWeight: 700, textDecoration: "underline" }, children: t("Try again", "Intentar de nuevo") })] }) : null,
          recents !== null && !people.length && !err ? x.jsx("p", { "data-ow": "ride-for-empty", style: { fontSize: 13.5, opacity: .75, lineHeight: 1.4 }, children: can ? t("Add the people you ride for once. After that, just tap their name here.", "Agregue una vez a las personas para las que pide viajes. Después, solo toque su nombre aquí.") : t("People you add will show up here.", "Las personas que agregue aparecerán aquí.") }) : null,
          people.length && !shown.length ? x.jsx("p", { style: { fontSize: 13.5, opacity: .75 }, children: t("Nobody by that name yet.", "Todavía no hay nadie con ese nombre.") }) : null,
          shown.slice(0, 200).map((p) => x.jsxs("div", { "data-ow": "ride-for-row", style: { borderBottom: "1px solid rgba(128,128,128,.18)" }, children: [
            x.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
              x.jsxs("button", { type: "button", "data-ow": "ride-for-recent", onClick: () => tap(p), "aria-expanded": p.o.length > 1 ? open === p.k : void 0, "aria-current": sel && p.o.some((o) => o.p === sel.p) ? "true" : void 0, style: { ...btn, flex: 1, minWidth: 0, minHeight: 58, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "6px 0" }, children: [
                x.jsx(Face, { n: p.n }), x.jsxs("span", { style: { minWidth: 0, flex: 1 }, children: [
                  x.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 700, ...line }, children: p.n }),
                  x.jsx("span", { style: { display: "block", fontSize: 12.5, opacity: .7, ...line }, children: p.o.length === 1 ? flag(p.o[0].cc) + " " + p.o[0].t : p.o.length > 1 ? t(p.o.length + " numbers. Tap to choose.", p.o.length + " números. Toque para elegir.") : t("Number needs a country", "Al número le falta el país") })] })] }),
              x.jsx("button", { type: "button", "data-ow": "ride-for-remove", "aria-label": t("Remove ", "Quitar ") + p.n, onClick: () => drop(p), style: { ...btn, minWidth: 44, fontSize: 18, opacity: .5 }, children: "\u00d7" })] }),
            open === p.k && p.o.length > 1 ? x.jsx("div", { "data-ow": "ride-for-numbers", role: "group", "aria-label": t("Which number?", "¿Cuál número?"), style: { display: "grid", gap: 8, padding: "2px 0 12px 52px" }, children: p.o.map((o) => x.jsxs("button", { type: "button", "data-ow": "ride-for-number", onClick: () => use(p.n, o.p), style: { ...soft, minHeight: 46, textAlign: "left", ...line }, children: [flag(o.cc), " ", o.t] }, o.p)) }) : null] }, p.k))] }),
        note ? x.jsx("p", { role: "status", "data-ow": "ride-for-note", style: { fontSize: 13, fontWeight: 600, margin: "0 0 8px" }, children: note }) : null,
        x.jsxs("div", { style: { display: "flex", gap: 8 }, children: [
          can ? x.jsx("button", { type: "button", "data-ow": "ride-for-contacts", disabled: busy, "aria-busy": busy, onClick: bring, className: "btn-primary text-center", style: { minHeight: 48, flex: 1 }, children: t("Add contacts", "Agregar contactos") }) : null,
          x.jsx("button", { type: "button", "data-ow": "ride-for-add", onClick: () => { setNote(""); setBad(""); setForm({ n: people.length && !shown.length ? q : "", p: "", ok: !1 }); }, className: can ? "" : "btn-primary text-center", style: can ? soft : { minHeight: 48, flex: 1 }, children: t("Type number", "Escribir número") })] })] })] })] });
}
