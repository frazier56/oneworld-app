/* sc3 (2 Jan 2027, Lee's order A2/A3): "We found this. Is this you?"
   offer()      a small card, once, right after sign-up
   sheet()      the search: what we look at, the finds, Yes or No for each, and the check that proves it
   FoundRow()   the button on My score
   Nothing is looked up before the member taps Look for me, and nothing is saved before Yes. */
import { s as db } from "./index-DpAwH6VP.js";
const ASK = "ow-found-ask", NO = "ow-found-no", DEF = { business: "", website: "", youtube: "" };
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
const isEs = () => /^es/.test(document.documentElement.lang || ""), T = (a, b) => (isEs() ? b : a);
const dark = () => document.documentElement.classList.contains("dark");
const el = (t, css, x, p) => { const n = document.createElement(t); n.style.cssText = css || ""; x != null && (n.textContent = x); p && Object.entries(p).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
const line = () => (dark() ? "rgba(255,255,255,.28)" : "rgba(11,15,26,.24)");
const btn = (x, ow, main, fn) => { const n = el("button", "flex:1 1 7.5em;min-width:0;min-height:46px;border-radius:999px;padding:8px 14px;font:inherit;font-size:14.5px;font-weight:700;line-height:1.2;cursor:pointer;" + (main ? "border:0;background:" + (dark() ? "#fff;color:#0B0F1A" : "#0B0F1A;color:#fff") : "background:transparent;color:inherit;border:1.5px solid " + line()), x, { type: "button", "data-ow": ow }); n.onclick = fn; return n; };
const skin = () => "border:1px solid " + (dark() ? "rgba(255,255,255,.16);background:#151A26;color:#fff" : "rgba(11,15,26,.10);background:#fff;color:#0B0F1A");
const row = (...k) => { const n = el("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:14px"); n.append(...k); return n; };
let card = null, root = null, typed = { ...DEF }, from = null;

const CALM = /^\/((profile|world|home|jobs|events|rides|onescore|business|pay|agent|rentals|sales)(\/(profile|score))?)?\/?$/;
export function offer() {
  const u = get(ASK); if (!u || card || root || !CALM.test(location.pathname) || document.querySelector('[role="dialog"],[data-ow="intro"]')) return;
  card = el("div", "position:fixed;left:12px;right:12px;margin:0 auto;max-width:420px;bottom:calc(118px + env(safe-area-inset-bottom,0px));z-index:140;max-height:calc(100dvh - 200px);overflow-y:auto;border-radius:22px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);" + skin(), null, { role: "dialog", "aria-label": T("Are you already online?", "¿Ya está en internet?"), "data-ow": "found-offer" });
  const off = () => { put(ASK, null); card && card.remove(); card = null; };
  card.append(el("p", "margin:0;font-size:17px;font-weight:800;line-height:1.25", T("Are you already online?", "¿Ya está en internet?")),
    el("p", "margin:4px 0 0;font-size:14.5px;line-height:1.4", T("Your reviews and your business can raise your score.", "Sus reseñas y su negocio pueden subir su puntaje.")),
    row(btn(T("Not now", "Ahora no"), "found-later", !1, off), btn(T("Look for me", "Buscarme"), "found-open", !0, () => { off(); sheet(); })));
  document.body.append(card);
}

function shut() { root && root.remove(); root = null; document.removeEventListener("keydown", key); from && from.isConnected && from.focus(); from = null; }
const key = (e) => { e.key === "Escape" && shut(); };
export function sheet() {
  if (root) return; from = document.activeElement; typed = { ...DEF };
  root = el("div", "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,10,20,.55)", null, { "data-ow": "found-sheet" });
  const box = el("div", "width:100%;max-width:520px;max-height:min(88dvh,760px);overflow-y:auto;border-radius:26px 26px 0 0;padding:18px 16px calc(20px + env(safe-area-inset-bottom,0px));box-sizing:border-box;" + skin(), null, { role: "dialog", "aria-modal": "true", "aria-label": T("Find me online", "Buscarme en internet") });
  root.append(box); root.onclick = (e) => { e.target === root && shut(); }; document.addEventListener("keydown", key); document.body.append(root); ask(box);
}
function head(box, t, sub) {
  box.replaceChildren(); box.scrollTop = 0;
  const h = el("div", "display:flex;align-items:flex-start;gap:10px"), x = el("button", "flex:none;width:44px;height:44px;margin:-8px -8px 0 0;border:0;background:transparent;color:inherit;font-size:26px;line-height:1;cursor:pointer", "×", { type: "button", "aria-label": T("Close", "Cerrar"), "data-ow": "found-close" }); x.onclick = shut;
  h.append(el("h2", "margin:2px 0 0;flex:1;min-width:0;font-size:20px;font-weight:800;line-height:1.25", t), x); box.append(h);
  sub && box.append(el("p", "margin:4px 0 0;font-size:14.5px;line-height:1.45;opacity:.8", sub));
}
function ask(box, msg) {
  head(box, T("Find me online", "Buscarme en internet"), T("Fill in what you have. One is enough.", "Llene lo que tenga. Con uno basta."));
  const f = (k, l, ph, type) => { const w = el("label", "display:block;margin-top:12px;font-size:13.5px;font-weight:700", l), i = el("input", "display:block;width:100%;box-sizing:border-box;margin-top:5px;min-height:48px;border-radius:14px;padding:10px 14px;font:inherit;font-size:16px;font-weight:500;color:inherit;background:transparent;border:1.5px solid " + line(), null, { type: type || "text", placeholder: ph, maxlength: "120", autocomplete: "off", "data-ow": "found-" + k, autocapitalize: k === "business" ? "words" : "none" }); i.value = typed[k]; i.oninput = () => { typed[k] = i.value; const n = box.querySelector('[data-ow="found-note"]'); n && (n.textContent = ""); }; w.append(i); return w; };
  const go = btn(T("Look for me", "Buscarme"), "found-go", !0, () => { if (!Object.values(typed).some((v) => v.trim())) { note.textContent = T("Fill in at least one.", "Llene al menos uno."); return; } look(box); });
  const note = el("p", "margin:10px 0 0;font-size:14px;font-weight:700;line-height:1.4", msg || "", { role: "status", "data-ow": "found-note" });
  box.append(f("business", T("Business name", "Nombre del negocio"), T("As people know it", "Como lo conocen")), f("website", T("Website", "Sitio web"), T("mybusiness.com", "minegocio.com"), "url"), f("youtube", T("YouTube channel", "Canal de YouTube"), T("@yourchannel", "@sucanal")),
    el("p", "margin:12px 0 0;font-size:13px;line-height:1.45;opacity:.75", T("We look on Google, in Colombia's business registry, on YouTube and at your website. Nothing we find is saved unless you tap Yes.", "Buscamos en Google, en el registro mercantil de Colombia, en YouTube y en su sitio web. No guardamos nada de lo que encontremos si usted no toca Sí.")), note, row(go));
}
const SRC = { google_places: ["Google reviews", "Reseñas de Google"], rues: ["Business registry", "Registro mercantil"], youtube: ["YouTube", "YouTube"], website: ["Your website", "Su sitio web"] };
const LV = { strong: ["Strong match", "Coincidencia fuerte", "#0F766E"], likely: ["Likely match", "Coincidencia probable", "#8A5A00"], weak: ["Weak match", "Coincidencia débil", "#5B6270"] };
async function look(box) {
  head(box, T("Looking for you", "Buscándolo")); box.append(el("p", "margin:14px 0 24px;font-size:15px", T("This can take 20 seconds.", "Puede tardar 20 segundos."), { role: "status", "data-ow": "found-busy" }));
  const me = root; let d = null;
  try { const r = await db.functions.invoke("onescore-find", { body: { action: "look", business_name: typed.business, website: typed.website, youtube: typed.youtube } }); d = r.error ? null : r.data; } catch {}
  if (root !== me) return;
  if (!d) return ask(box, T("The search did not finish. Try again.", "La búsqueda no terminó. Inténtelo de nuevo."));
  if (d.busy) return ask(box, d.busy === "today" ? T("That was the last search for today. Try again tomorrow.", "Esa fue la última búsqueda de hoy. Inténtelo mañana.") : T("Wait 20 seconds and try again.", "Espere 20 segundos e inténtelo de nuevo."));
  let no = []; try { no = JSON.parse(get(NO) || "[]"); } catch {}
  const id = (f) => f.source + "|" + f.name + "|" + f.detail, list = (d.finds || []).filter((f) => !no.includes(id(f)));
  const miss = Object.values(d.sources || {}).some((v) => /^error/.test(v));
  if (!list.length) { head(box, T("We found nothing", "No encontramos nada"), miss ? T("Some places did not answer. Try again later.", "Algunos sitios no respondieron. Inténtelo más tarde.") : T("Try another spelling, or add your website.", "Pruebe otra forma de escribirlo o agregue su sitio web.")); box.append(row(btn(T("Close", "Cerrar"), "found-end", !1, shut), btn(T("Search again", "Buscar de nuevo"), "found-again", !0, () => ask(box)))); return; }
  head(box, T("We found this. Is this you?", "Encontramos esto. ¿Es usted?"), T("Tap Yes only on what is yours.", "Toque Sí solo en lo que es suyo."));
  list.forEach((f) => {
    const s = el("section", "margin-top:12px;border-radius:18px;padding:14px;border:1px solid " + line(), null, { "data-ow": "found-item", "data-src": f.source }), lv = LV[f.match] || LV.weak, src = SRC[f.source] || ["", ""];
    const top = el("div", "display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between");
    top.append(el("span", "font-size:13px;font-weight:700;opacity:.75", T(src[0], src[1])), el("span", "border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700;color:#fff;background:" + lv[2], T(lv[0], lv[1]), { "data-ow": "found-match" }));
    s.append(top, el("p", "margin:6px 0 0;font-size:16px;font-weight:800;line-height:1.3;overflow-wrap:anywhere", f.name)); f.detail && s.append(el("p", "margin:2px 0 0;font-size:13.5px;line-height:1.4;opacity:.8;overflow-wrap:anywhere", f.detail));
    if (f.url && /^https:\/\//.test(f.url)) s.append(el("a", "display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:700;color:inherit;text-decoration:underline", T("Open it", "Abrirlo"), { href: f.url, target: "_blank", rel: "noopener noreferrer" }));
    const act = row(btn("No", "found-no", !1, () => { put(NO, JSON.stringify([...no, id(f)].slice(-60))); no.push(id(f)); s.remove(); box.querySelector('[data-ow="found-item"]') || done(box); }), btn(T("Yes, it's mine", "Sí, es mío"), "found-yes", !0, () => keep(f, s, act))); act.style.marginTop = "10px"; s.append(act); box.append(s);
  });
  box.append(row(btn(T("Done", "Listo"), "found-end", !1, shut)));
}
function done(box) { head(box, T("Done", "Listo"), T("You can search again from My score.", "Puede buscar de nuevo desde Mi puntaje.")); box.append(row(btn(T("Close", "Cerrar"), "found-end", !0, shut))); }
const say = (t, ow) => el("p", "margin:10px 0 0;font-size:14.5px;line-height:1.45;font-weight:600", t, { role: "status", "data-ow": ow || "found-said" });
async function keep(f, s, act) {
  act.querySelectorAll("button").forEach((b) => { b.disabled = !0; b.style.opacity = ".55"; }); let d = null;
  try { const r = await db.functions.invoke("onescore-find", { body: { action: "keep", token: f.token } }); d = r.error ? null : r.data; } catch {}
  s.querySelectorAll('[data-ow="found-said"]').forEach((n) => n.remove());
  if (!d || !d.ok) { act.querySelectorAll("button").forEach((b) => { b.disabled = !1; b.style.opacity = ""; }); return s.append(say(d && d.reason === "disputed" ? T("Another member already proved this is theirs.", "Otro miembro ya demostró que es suyo.") : T("It was not saved. Search again.", "No se guardó. Busque de nuevo."))); }
  act.remove();
  if (d.state === "proven") return s.append(say(T("Proven. It now counts for your score.", "Comprobado. Ya cuenta para su puntaje.")));
  if (d.state !== "check") return s.append(say(f.source === "google_places" ? T("Saved. It does not count yet: the phone on Google must be the phone you verified here.", "Guardado. Aún no cuenta: el teléfono en Google debe ser el que usted verificó aquí.") : T("Saved. It does not count for your score yet.", "Guardado. Aún no cuenta para su puntaje.")));
  const c = el("div", "margin-top:10px;border-radius:14px;padding:12px;background:" + (dark() ? "rgba(255,255,255,.07)" : "rgba(11,15,26,.05)"), null, { "data-ow": "found-proof" }), code = el("span", "font-size:22px;font-weight:800;letter-spacing:.04em", d.code), cp = btn(T("Copy", "Copiar"), "found-copy", !1, async () => { try { await navigator.clipboard.writeText(d.code); cp.textContent = T("Copied", "Copiado"); } catch { const r = document.createRange(); r.selectNodeContents(code); getSelection().removeAllRanges(); getSelection().addRange(r); } }); cp.style.flex = "none";
  const l = el("div", "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:8px"); l.append(code, cp);
  const out = say(""), ck = btn(T("Check now", "Revisar ahora"), "found-check", !0, async () => {
    ck.disabled = !0; out.textContent = T("Checking", "Revisando"); let r = null; try { const x = await db.functions.invoke("onescore-discover", { body: { action: "check", challenge_id: d.challenge_id } }); r = x.error ? null : x.data; } catch {} ck.disabled = !1;
    if (r && r.ok) { c.replaceChildren(say(T("Proven. It now counts for your score.", "Comprobado. Ya cuenta para su puntaje."))); return; }
    out.textContent = r && r.reason === "too_soon" ? T("Wait 20 seconds and try again.", "Espere 20 segundos e inténtelo de nuevo.") : r && r.reason === "disputed" ? T("Another member already proved this is theirs.", "Otro miembro ya demostró que es suyo.") : r && r.reason === "not_seen_yet" ? T("We don't see the code yet. Save it there and try again.", "Aún no vemos el código. Guárdelo allá e inténtelo de nuevo.") : T("The check did not finish. Try again.", "La revisión no terminó. Inténtelo de nuevo.");
  });
  c.append(el("p", "margin:0;font-size:14.5px;line-height:1.45", d.kind === "code_in_bio" ? T("Saved. To make it count, put this code in your channel description. You have 3 days. Remove it after.", "Guardado. Para que cuente, ponga este código en la descripción de su canal. Tiene 3 días. Después puede quitarlo.") : T("Saved. To make it count, put this code anywhere on your home page. You have 3 days. Remove it after.", "Guardado. Para que cuente, ponga este código en cualquier parte de su página de inicio. Tiene 3 días. Después puede quitarlo.")), l, row(ck), out); s.append(c);
}
export function FoundRow(j, lang) {
  const s = lang === "co" || lang === "es";
  return j.jsxs("button", { type: "button", "data-ow": "found-row", onClick: () => sheet(), className: "card ow-tap flex w-full items-center gap-3 p-4 text-left", style: { minHeight: 60 }, children: [
    j.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [j.jsx("span", { style: { display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.25 }, children: s ? "Buscarme en internet" : "Find me online" }), j.jsx("span", { style: { display: "block", marginTop: 2, fontSize: 13.5, lineHeight: 1.4, opacity: .75 }, children: s ? "Su negocio, sus reseñas, su sitio web" : "Your business, your reviews, your website" })] }),
    j.jsx("span", { "aria-hidden": !0, style: { flex: "none", fontSize: 20, opacity: .5 }, children: "›" })] });
}
