import { a as l, j as a, W as t, s as OWSB } from "./index-DpAwH6VP.js";
import { OwDate as OWD } from "./OwCarKit-ux3.js";

/* lic1 (22 Dec 2026, Lee 00:56): the driver's license is part of driver sign-up.
   Private: photos go to the private ride-driver-records bucket, <driver>/licence/. Riders never see any of it.
   Status words are fixed: Saved. Not reviewed yet, Approved, Needs a new photo. Never "verified" from an upload.
   The whole step stays hidden until the server has ride_licence_my. Consent text: lawyer to review.
   A missing license changes nothing else today: no driver is hidden or blocked by it. */
export const OW_LIC_VERSION = "lic-2026-12-22-v1";
/* drv2: new wording, new version. The text shown and the version sent always go together; earlier consents are never rewritten. */
export const OW_LIC_VERSION2 = "lic-2026-12-22-v2";
/* the one place that says how long the record is kept after a driver stops */
export const OW_LIC_KEEP = ["2 years", "2 años"];
const BK = "ride-driver-records",
  CATS = ["B1", "B2", "B3", "C1", "C2", "C3", "OTHER"],
  DK = "ow-ride-lic-draft:";
const wait = (p, ms) => Promise.race([Promise.resolve(p), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms || 15e3))]);
const missing = (x) => !!x && (["PGRST202", "42883"].includes(String(x.code || "")) || /could not find the function/i.test(String(x.message || "")));
/* none = server has no license step yet, unk = could not read, null = nothing sent */
export async function owLicRead() {
  try {
    const r = await wait(OWSB.rpc("ride_licence_my"), 12e3);
    if (r && r.error) return missing(r.error) ? "none" : "unk";
    const d = r && (Array.isArray(r.data) ? r.data[0] : r.data);
    return d && d.status ? d : null;
  } catch (x) {
    return "unk";
  }
}
export function owLicState(s) {
  if (s === void 0) return "load";
  if (s === "none" || s === "unk") return s;
  if (!s || s.expired) return "todo";
  return s.status === "approved" ? "done" : s.status === "submitted" ? "review" : s.status === "rejected" ? "redo" : "todo";
}
export const owLicWord = (e, k) =>
  k === "done" ? t(e, "Approved", "Aprobada") : k === "review" ? t(e, "Saved. Not reviewed yet.", "Guardada. Aún sin revisar.") : k === "redo" ? t(e, "Needs a new photo", "Necesita otra foto") : t(e, "To do", "Por hacer");
const today = () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);
const plus = (y) => String(Number(today().slice(0, 4)) + y) + "-12-31";
function draft(o, v) {
  try {
    if (v === void 0) return JSON.parse(sessionStorage.getItem(DK + o) || "null") || {};
    v ? sessionStorage.setItem(DK + o, JSON.stringify(v)) : sessionStorage.removeItem(DK + o);
  } catch (x) {}
  return {};
}
/* Shrinks to at most 2000 px and re-saves as JPEG, which also drops the place and time stored in phone photos. */
async function toJpeg(f) {
  let u = "";
  try {
    let im = null;
    try {
      im = await createImageBitmap(f, { imageOrientation: "from-image" });
    } catch (x) {
      u = URL.createObjectURL(f);
      im = new Image();
      im.src = u;
      await im.decode();
    }
    const w = im.width || im.naturalWidth,
      h = im.height || im.naturalHeight,
      k = Math.min(1, 2000 / Math.max(w, h)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.88));
    if (!b) throw new Error("photo");
    return b;
  } finally {
    u && URL.revokeObjectURL(u);
  }
}
const rid = () => {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
};
function Photo({ e, side, v, onPick, busy }) {
  const nm = side === "front" ? t(e, "Front photo", "Foto del frente") : t(e, "Back photo", "Foto del reverso");
  return a.jsxs("label", {
    "data-ow": "ride-lic-" + side,
    className: "ow-tap ow-edge relative flex aspect-[8/5] min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 p-2 text-center " + (busy ? "pointer-events-none opacity-60" : ""),
    children: [
      v
        ? a.jsx("img", { src: v.url, alt: nm, className: "absolute inset-0 h-full w-full object-cover" })
        : a.jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", width: 26, height: 26, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", className: "opacity-80", children: [a.jsx("path", { d: "M4 8h3l2-3h6l2 3h3v11H4z" }), a.jsx("circle", { cx: 12, cy: 13, r: 3.4 })] }),
      a.jsx("span", { className: v ? "absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-[12.5px] font-bold text-white" : "text-[13.5px] font-bold leading-tight", children: v ? t(e, "Change", "Cambiar") : nm }),
      a.jsx("input", {
        type: "file",
        accept: "image/*",
        "aria-label": nm,
        className: "sr-only",
        disabled: busy,
        onChange: (x) => {
          const f = x.target.files && x.target.files[0];
          x.target.value = "";
          f && onPick(f);
        },
      }),
    ],
  });
}
export function OwLicence({ e, o, nv, co, locked, rv, renew }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e)),
    d0 = l.useRef(null);
  if (d0.current === null) d0.current = draft(o);
  const [st, setSt] = l.useState(void 0),
    [num, setNum] = l.useState(d0.current.num || ""),
    [cat, setCat] = l.useState(d0.current.cat || ""),
    [exp, setExp] = l.useState(d0.current.exp || ""),
    [ph, setPh] = l.useState({}),
    [ok, setOk] = l.useState(!1),
    [busy, setBusy] = l.useState(!1),
    [err, setErr] = l.useState(null),
    [ask, setAsk] = l.useState(!1),
    lock = l.useRef(!1),
    live = l.useRef(!0),
    urls = l.useRef([]);
  const ping = () => {
    try {
      window.dispatchEvent(new Event("ow:licence"));
    } catch (x) {}
  };
  const read = async () => {
    const r = await owLicRead();
    live.current && setSt(r);
    return r;
  };
  l.useEffect(() => {
    live.current = !0;
    o && void read();
    const f = () => document.visibilityState === "visible" && !lock.current && void owLicRead().then((r) => live.current && r !== "unk" && setSt(r));
    document.addEventListener("visibilitychange", f);
    return () => {
      live.current = !1;
      document.removeEventListener("visibilitychange", f);
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [o]);
  l.useEffect(() => {
    draft(o, num || cat || exp ? { num, cat, exp } : null);
  }, [num, cat, exp]);
  l.useEffect(() => {
    setOk(!1); /* the wording changed: agree to the new one */
  }, [nv]);
  const k0 = owLicState(st), k = renew && k0 === "done" ? "todo" : k0;
  if (!o || k === "none" || k === "load") return null;
  const pick = async (side, f) => {
    setErr(null);
    if (f.size > 30 * 1048576) return setErr(t(e, "That photo is too big. Take a new one with your camera.", "La foto pesa mucho. Tome una nueva con su cámara."));
    try {
      const b = await toJpeg(f),
        url = URL.createObjectURL(b);
      urls.current.push(url);
      live.current && setPh((p) => ({ ...p, [side]: { b, url, path: "" } }));
    } catch (x) {
      live.current && setErr(t(e, "We could not open that photo. Try another one.", "No pudimos abrir esa foto. Pruebe con otra."));
    }
  };
  const ERR = {
    licence_expired: t(e, "This license has expired. Renew it, then send the new one.", "Esta licencia está vencida. Renuévela y envíe la nueva."),
    bad_number: t(e, "Check the license number.", "Revise el número de la licencia."),
    bad_date: t(e, "Check the expiration date.", "Revise la fecha de vencimiento."),
    already_approved: t(e, "Your license is already approved.", "Su licencia ya está aprobada."),
    bad_photo: t(e, "The photos did not arrive. Add them again.", "Las fotos no llegaron. Agréguelas de nuevo."),
  };
  const expired = !!exp && exp < today();
  async function send() {
    if (lock.current) return;
    const n = num.replace(/[^A-Za-z0-9]/g, "");
    if (n.length < 4 || n.length > 20) return setErr(ERR.bad_number);
    if (!cat) return setErr(t(e, "Choose the category.", "Elija la categoría."));
    if (!exp) return setErr(t(e, "Choose the expiration date.", "Elija la fecha de vencimiento."));
    if (expired) return setErr(ERR.licence_expired);
    if (!ph.front || !ph.back) return setErr(t(e, "Add both photos, front and back.", "Agregue las dos fotos, frente y reverso."));
    if (!ok) return setErr(t(e, "Check the box to authorize us.", "Marque la casilla para autorizarnos."));
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    const before = st && st !== "unk" ? st.submitted_at : null;
    let sent = !1;
    try {
      const p = {};
      for (const s of ["front", "back"]) {
        const x = ph[s];
        if (!x.path) {
          const path = o + "/licence/" + rid() + "-" + s + ".jpg",
            up = await wait(OWSB.storage.from(BK).upload(path, x.b, { contentType: "image/jpeg", upsert: !1 }), 6e4);
          if (up && up.error) throw up.error;
          x.path = path; /* a retry never uploads the same photo twice */
        }
        p[s] = x.path;
      }
      const r = await wait(OWSB.rpc("ride_licence_submit", { p_number: n, p_category: cat, p_expiry: exp, p_front: p.front, p_back: p.back, p_consent_version: nv ? OW_LIC_VERSION2 : OW_LIC_VERSION, p_lang: es ? "es" : "en" }), 2e4);
      if (r && r.error) throw r.error;
      sent = !0;
      const old = Array.isArray(r.data) ? r.data.filter(Boolean) : [];
      old.length && Promise.resolve(OWSB.storage.from(BK).remove(old)).catch(() => {});
    } catch (x) {
      /* a lost reply may still have been saved: read before saying it failed */
      const now = await owLicRead();
      if (now && now !== "unk" && now !== "none" && now.status === "submitted" && now.submitted_at !== before) sent = !0;
      else if (live.current) {
        if (x && x.message === "bad_photo") setPh((q) => ({ front: q.front && { ...q.front, path: "" }, back: q.back && { ...q.back, path: "" } }));
        setErr(ERR[x && x.message] || (/locked_for_review/.test(String(x && x.message)) ? t(e, "Reload this page and try again.", "Recargue esta página e intente de nuevo.") : t(e, "That did not save. Your answers are still here. Try again.", "No se guardó. Sus datos siguen aquí. Intente de nuevo.")));
      }
    }
    if (sent) {
      draft(o, null);
      if (live.current) {
        setNum("");
        setCat("");
        setExp("");
        setPh({});
        setOk(!1);
        setSt({ status: "submitted", licence_last4: n.slice(-4).toUpperCase(), licence_category: cat, licence_expiry: exp, expired: !1, submitted_at: "local" });
        void read();
      }
      ping();
    }
    lock.current = !1;
    live.current && setBusy(!1);
  }
  async function remove() {
    if (lock.current) return;
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    try {
      const r = await wait(OWSB.rpc("ride_licence_remove"));
      if (r && r.error) throw r.error;
      const old = Array.isArray(r.data) ? r.data.filter(Boolean) : [];
      let q = old.length ? await wait(OWSB.storage.from(BK).remove(old)).catch((x) => ({ error: x })) : null;
      if (q && q.error) q = await wait(OWSB.storage.from(BK).remove(old)).catch((x) => ({ error: x }));
      live.current && setSt(null);
      if (q && q.error && live.current) setErr(t(e, "Your details were removed, but a photo was not. Write to us and we will delete it.", "Sus datos se borraron, pero una foto no. Escríbanos y la borramos."));
      ping();
    } catch (x) {
      live.current && setErr(t(e, "That was not removed. Try again.", "No se borró. Intente de nuevo."));
    }
    lock.current = !1;
    if (live.current) {
      setAsk(!1);
      setBusy(!1);
    }
  }
  const lab = "mt-4 block text-[14px] font-semibold opacity-80",
    done = k === "done" || k === "review",
    day = (v) => new Date(v + "T12:00:00").toLocaleDateString(es ? "es-CO" : "en-US", { day: "numeric", month: "long", year: "numeric" }),
    tone = k === "done" ? "bg-emerald-600/10 text-emerald-800 dark:text-emerald-200" : k === "redo" ? "bg-rose-500/10 text-rose-700 dark:text-rose-200" : "bg-amber-500/10 text-amber-800 dark:text-amber-200";
  return a.jsxs("section", {
    "data-ow": "ride-licence",
    "data-state": k,
    className: "card mt-2 !p-4",
    children: [
      k === "unk"
        ? a.jsxs("p", { className: "mt-2 text-[13px] opacity-80", children: [t(e, "We could not load this step. ", "No pudimos cargar este paso. "), a.jsx("button", { type: "button", "data-ow": "ride-lic-retry", className: "min-h-[44px] font-bold underline", onClick: () => { setSt(void 0); void read().then(ping); }, children: t(e, "Try again", "Intentar de nuevo") })] })
        : null,
      done || k === "redo"
        ? a.jsxs("div", {
            role: "status",
            "data-ow": "ride-lic-status",
            className: "mt-3 rounded-xl p-3 text-[13.5px] font-semibold [overflow-wrap:anywhere] " + tone,
            children: [
              a.jsx("p", { className: "font-extrabold", children: (locked || rv) && k === "review" ? t(e, "In review", "En revisión") : owLicWord(e, k) }),
              k === "redo" && st.note ? a.jsx("p", { className: "mt-1", children: st.note }) : null,
              done ? a.jsx("p", { className: "mt-1", children: (st.licence_category === "OTHER" ? "" : st.licence_category + " · ") + "•••• " + st.licence_last4 + " · " + t(e, "Expires ", "Vence ") + day(st.licence_expiry) }) : null,
            ],
          })
        : null,
      st && st !== "unk" && st.expired ? a.jsx("p", { role: "status", className: "mt-3 rounded-xl bg-rose-500/10 p-3 text-[13.5px] font-semibold text-rose-700 dark:text-rose-200", children: t(e, "The license you sent has expired. Send the new one.", "La licencia que envió está vencida. Envíe la nueva.") }) : null,
      !done && k !== "unk"
        ? a.jsxs("div", {
            children: [
              a.jsxs("label", { className: lab, children: [t(e, "License number", "Número de licencia"), a.jsx("input", { "data-ow": "ride-lic-number", value: num, maxLength: 24, autoComplete: "off", autoCapitalize: "characters", disabled: busy, onChange: (x) => { setNum(x.target.value); setErr(null); }, className: "input mt-1 block min-h-12 w-full text-base" })] }),
              a.jsx("p", { className: lab, id: "ow-lic-cat", children: t(e, "Category", "Categoría") }),
              a.jsx("div", { role: "radiogroup", "aria-labelledby": "ow-lic-cat", "data-ow": "ride-lic-cats", className: "mt-1.5 grid grid-cols-4 gap-2", children: CATS.map((c) => a.jsx("button", { type: "button", role: "radio", "aria-checked": cat === c, disabled: busy, "data-ow": "ride-lic-cat-" + c, onClick: () => { setCat(c); setErr(null); }, className: "ow-tap min-h-[44px] rounded-xl border-2 px-1 text-[14px] font-bold " + (cat === c ? "border-teal bg-teal/15" : "ow-edge"), children: c === "OTHER" ? t(e, "Other", "Otra") : c }, c)) }),
              a.jsx("p", { className: lab, children: t(e, "Expiration date", "Fecha de vencimiento") }),
              a.jsx(OWD, { lang: e, dataOw: "ride-lic-expiry", disabled: busy, value: exp, min: "2000-01-01", max: plus(19), title: t(e, "Expiration date", "Fecha de vencimiento"), onChange: (v) => { setExp(v || ""); setErr(null); } }),
              expired ? a.jsx("p", { role: "alert", "data-ow": "ride-lic-expired", className: "mt-1.5 text-[13px] font-bold text-rose-600 dark:text-rose-300", children: ERR.licence_expired }) : null,
              a.jsx("p", { className: lab, children: t(e, "Photos of your license", "Fotos de su licencia") }),
              a.jsxs("div", { className: "mt-1.5 grid grid-cols-2 gap-3", children: [a.jsx(Photo, { e, side: "front", v: ph.front, busy, onPick: (f) => pick("front", f) }), a.jsx(Photo, { e, side: "back", v: ph.back, busy, onPick: (f) => pick("back", f) })] }),
              a.jsxs("label", {
                className: "ow-edge mt-4 flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border-2 p-3",
                children: [
                  a.jsx("input", { type: "checkbox", "data-ow": "ride-lic-consent", checked: ok, disabled: busy, onChange: (x) => { setOk(x.target.checked); setErr(null); }, className: "mt-0.5 h-5 w-5 shrink-0 accent-teal" }),
                  a.jsxs("span", { className: "text-[13.5px] leading-snug", children: nv
                    ? [
                        a.jsx("b", { className: "block", children: t(e, "I authorize One World to use my license details and photos to verify that I am licensed and legally eligible to drive.", "Autorizo a One World a usar los datos y las fotos de mi licencia para verificar que tengo licencia y que puedo conducir legalmente.") }, "a"),
                        a.jsx("span", { className: "mt-1 block opacity-75", children: t(e, "Passengers never see them. You can see and correct them at any time. We keep them while you are an active driver and for " + OW_LIC_KEEP[0] + " after you stop, or longer if a claim is open. If you ask us to delete them, you can no longer drive, and we delete them once we no longer have a legal or contractual reason to keep them.", "Los pasajeros nunca los ven. Usted puede conocerlos y corregirlos en cualquier momento. Los guardamos mientras sea conductor activo y por " + OW_LIC_KEEP[1] + " después, o más si hay un reclamo abierto. Si pide borrarlos, ya no podrá conducir, y los borramos cuando no tengamos un motivo legal o contractual para conservarlos.") }, "b"),
                        co ? a.jsx("span", { "data-ow": "ride-lic-ley", className: "mt-1 block opacity-75 [overflow-wrap:anywhere]", children: t(e, "Your rights under Ley 1581 de 2012 apply. Write to support@oneworldlabs.ai.", "Aplican sus derechos según la Ley 1581 de 2012. Escriba a support@oneworldlabs.ai.") }, "c") : null,
                      ]
                    : [a.jsx("b", { className: "block", children: t(e, "I authorize One World to use my license details and photos to check that I can drive.", "Autorizo a One World a usar los datos y las fotos de mi licencia para revisar que puedo conducir.") }), a.jsx("span", { className: "mt-1 block opacity-75", children: t(e, "Riders never see them. Under Ley 1581 de 2012 you can see, correct or remove them at any time.", "Los pasajeros nunca los ven. Según la Ley 1581 de 2012, usted puede conocerlos, corregirlos o borrarlos en cualquier momento.") })] }),
                ],
              }),
            ],
          })
        : null,
      err ? a.jsx("p", { role: "alert", "data-ow": "ride-lic-error", className: "mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[13px] font-semibold text-red-600 dark:text-red-300", children: err }) : null,
      !done && k !== "unk" ? a.jsx("button", { type: "button", "data-ow": "ride-lic-send", disabled: busy || expired, onClick: send, className: "btn-primary ow-tap mt-3 min-h-[48px] w-full text-[15px] disabled:opacity-50", children: busy ? t(e, "Saving…", "Guardando…") : t(e, "Save license", "Guardar licencia") }) : null,
      st && st !== "unk" && renew === void 0
        ? ask
          ? a.jsxs("div", { className: "mt-3", children: [a.jsx("p", { className: "text-[13px] font-semibold", children: (nv ? t(e, "Delete your license details and photos? You cannot drive without a license on file.", "¿Borrar los datos y las fotos de su licencia? No puede conducir sin una licencia registrada.") : t(e, "Remove your license details and photos?", "¿Borrar los datos y las fotos de su licencia?")) }), a.jsxs("div", { className: "mt-2 flex gap-2", children: [a.jsx("button", { type: "button", disabled: busy, onClick: () => setAsk(!1), className: "ow-tap ow-edge min-h-[44px] flex-1 rounded-xl border-2 text-[14px] font-bold", children: t(e, "Keep", "Conservar") }), a.jsx("button", { type: "button", "data-ow": "ride-lic-remove-yes", disabled: busy, onClick: remove, className: "ow-tap min-h-[44px] flex-1 rounded-xl border-2 border-rose-500/60 text-[14px] font-bold text-rose-600 dark:text-rose-300", children: busy ? "…" : t(e, "Remove", "Borrar") })] })] })
          : a.jsx("button", { type: "button", "data-ow": "ride-lic-remove", disabled: busy, onClick: () => setAsk(!0), className: "mt-2 min-h-[44px] text-[13px] font-bold underline opacity-80", children: t(e, "Remove my license", "Borrar mi licencia") })
        : null,
    ],
  });
}
