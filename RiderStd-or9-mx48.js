import{Money as OWMNY}from"./ow-money-mx40.js";/* LIFE1: end-of-ride stars, tip step and Done. STD3 rider half of OneRide driver standards. Loaded ONLY when localStorage ow:std === "1".
   Comfort picker (rider, ride open/booked), read-only comfort card (booked driver),
   post-ride review (rider, ride completed). Hosted DB objects may not exist yet: every call degrades to "hidden". */
import { a as m, j as a, s as OWSB } from "./index-DpAwH6VP.js";
import { CfSlider, CfCoach, cfLevel, cfOld } from "./OwComfort-comf1.js";

const es = (l) => l === "es" || l === "co";
const T = (l, e, s) => (es(l) ? s : e);
const BOX = "card";
const BOXS = { marginTop: 16, padding: 14 };
const CHIP = "ow-tap ow-edge min-h-[44px] rounded-xl border px-3 text-[13.5px] font-semibold disabled:opacity-50";
const ON = { background: "linear-gradient(145deg,#14b8a6 0%,#0f766e 60%,#0b5f59 100%)", color: "#fff", border: "1px solid rgba(255,255,255,.7)", boxShadow: "0 6px 14px -6px rgba(8,60,56,.5)" };
const HEAD = { fontWeight: 800, fontSize: 15, margin: 0 };
const SUB = { fontSize: 12.5, opacity: 0.75, margin: "4px 0 0" };
const ROW = { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 };
const ROW3 = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 8, alignItems: "stretch" };
const CHIP3 = "ow-tap rounded-xl font-semibold disabled:opacity-50";
const CHIP3S = { background: "rgba(128,136,148,.16)", border: 0, color: "inherit", minHeight: 48, padding: "6px 4px", fontSize: 13, lineHeight: 1.2, textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minWidth: 0, textWrap: "balance", overflowWrap: "break-word" };
const NOTE = { fontSize: 12.5, marginTop: 8 };

export function isFlagOn() {
  try { return localStorage.getItem("ow:std") !== "0"; } catch { return true; } /* UX3: on by default, ow:std=0 turns it off */
}

/* STD6: every awaited network call is raced against a timer, so a call that never answers fails after 15 s
   and can never leave a spinner or a busy flag stuck. */
const TO_MS = 15000;
function withTO(p, ms) {
  let t;
  const to = new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "OWTIMEOUT" })), ms || TO_MS); });
  return Promise.race([Promise.resolve(p), to]).finally(() => clearTimeout(t));
}
function isTimeout(e) { return !!e && (e.code === "OWTIMEOUT" || /timeout/i.test(String(e.message || ""))); }

/* ---- error reading helpers (never throw) ---- */
function errText(e) { return String((e && (e.message || e.code || e.details)) || e || ""); }
function isMissing(e) {
  const t = errText(e) + " " + String((e && e.code) || "");
  return /42703|42883|42P01|PGRST202|PGRST204|PGRST205|PGRST200|does not exist|could not find|schema cache/i.test(t);
}
function isTooLate(e) { return /55000|too_late/i.test(errText(e) + " " + String((e && e.code) || "")); }

/* ---- save comfort (exported so the request form can reuse it later) ---- */
export async function saveComfort(rideId, temp, music, talk) {
  const r = await withTO(OWSB.rpc("ride_request_set_comfort_v2", { p_request: rideId, p_temp_level: cfLevel(temp), p_talk_level: cfLevel(talk), p_music: music }));
  if (r.error) throw r.error;
  return r.data;
}

const TEMP = [["cooler", "Cooler", "Más fresco"], ["any", "No preference", "Me da igual"], ["warmer", "Warmer", "Más cálido"]];
const MUSIC = [["yes", "Music on", "Con música"], ["any", "No preference", "Me da igual"], ["no", "No music", "Sin música"]];
const TALK = [["yes", "Happy to chat", "Con charla"], ["any", "No preference", "Me da igual"], ["no", "Quiet ride", "En silencio"]];

function label(opts, v, l) { const o = opts.find((x) => x[0] === v); return o ? T(l, o[1], o[2]) : ""; }

function Seg({ name, title, opts, value, onPick, lang, disabled }) {
  return a.jsxs("div", { style: { marginTop: 12 }, "data-ow": "std-seg-" + name, children: [
    a.jsx("div", { style: { fontSize: 13, fontWeight: 700 }, children: title }),
    a.jsx("div", { role: "group", "aria-label": title, style: ROW3, children: opts.map(([v, en, sp]) =>
      a.jsx("button", {
        type: "button", disabled, "aria-pressed": value === v, "data-ow": `std-${name}-${v}`,
        className: CHIP3, style: value === v ? { ...CHIP3S, ...ON } : CHIP3S,
        onClick: () => onPick(v), children: T(lang, en, sp) }, v)) }),
  ] });
}

/* ================= rider: comfort picker ================= */
function ComfortPicker({ ride, lang, onChanged }) {
  const id = ride.id;
  const [st, setSt] = m.useState("load"); // load | ready | hidden | fail
  const [tick, setTick] = m.useState(0);
  const [saved, setSaved] = m.useState(null);
  const [v, setV] = m.useState({ t: null, m: "any", k: null });
  const [busy, setBusy] = m.useState(false);
  const [msg, setMsg] = m.useState(null); // {k:'ok'|'err'|'late', t?}
  const lock = m.useRef(false);
  const live = m.useRef(true);
  m.useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  m.useEffect(() => {
    let dead = false; setSt("load");
    withTO(OWSB.from("ride_requests").select("comfort_temp,comfort_music,comfort_talk,comfort_temp_level,comfort_talk_level").eq("id", id).maybeSingle())
      .then((r) => {
        if (dead) return;
        if (r.error || !r.data) { setSt(r.error && !isMissing(r.error) ? "fail" : "hidden"); return; }
        const s = { t: cfLevel(r.data.comfort_temp_level) || cfOld("temp", r.data.comfort_temp), m: r.data.comfort_music || "any", k: cfLevel(r.data.comfort_talk_level) || cfOld("talk", r.data.comfort_talk) };
        setSaved(s); setV(s); setSt("ready");
      }, () => { if (!dead) setSt("fail"); });
    return () => { dead = true; };
  }, [id, tick]);
  if (st === "load") return a.jsx("div", { className: BOX, style: { ...BOXS, minHeight: 56 }, "data-ow": "std-comfort-loading", "aria-busy": "true", children: a.jsx("div", { className: "ow-shimmer", style: { height: 24, borderRadius: 8 } }) });
  if (st === "hidden") return null;
  /* A failed or timed-out read must not show defaults the rider could save over real choices: offer Retry instead. */
  if (st === "fail") return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-comfort-fail", children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "Your ride, your way", "Su viaje, a su manera") }),
    a.jsx("p", { role: "status", style: NOTE, children: T(lang, "Couldn't load your preferences. Check your connection and try again.", "No se pudieron cargar sus preferencias. Revise su conexión e intente otra vez.") }),
    a.jsx("button", { type: "button", "data-ow": "std-comfort-retry", className: "ow-tap min-h-[44px] w-full rounded-xl py-3 text-[14px] font-bold", style: { ...ON, marginTop: 10 }, onClick: () => { setSt("load"); setTick((x) => x + 1); }, children: T(lang, "Try again", "Reintentar") }),
  ] });
  const dirty = !saved || v.t !== saved.t || v.m !== saved.m || v.k !== saved.k;
  const save = async () => {
    if (lock.current || !dirty) return;
    lock.current = true; setBusy(true); setMsg(null);
    const want = { ...v };
    try {
      await saveComfort(id, want.t, want.m, want.k);
      if (!live.current) return;
      setSaved(want); setMsg({ k: "ok" });
      try { onChanged && onChanged(); } catch {}
    } catch (e) {
      if (!live.current) return;
      setMsg({ k: isTooLate(e) ? "late" : isMissing(e) ? "na" : "err" });
    } finally { lock.current = false; if (live.current) setBusy(false); }
  };
  return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-comfort", "aria-label": T(lang, "Ride comfort", "Comodidad del viaje"), children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "Your ride, your way", "Su viaje, a su manera") }),
    a.jsx("p", { style: SUB, children: T(lang, "Your driver sees this when they accept. Change it any time before the ride starts.", "Quien conduce lo ve al aceptar. Puede cambiarlo antes de que empiece el viaje.") }),
    a.jsx(CfSlider, { kind: "temp", value: v.t, onChange: (x) => setV((p) => ({ ...p, t: x })), lang, disabled: busy }),
    a.jsx(CfSlider, { kind: "talk", value: v.k, onChange: (x) => setV((p) => ({ ...p, k: x })), lang, disabled: busy }),
    a.jsxs("div", { "data-ow": "std-music", style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, minHeight: 44 }, children: [
      a.jsx("span", { style: { fontSize: 13.5, fontWeight: 700 }, children: T(lang, "Music", "Música") }),
      a.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, cursor: "pointer", fontSize: 13.5, fontWeight: 700 }, children: [
        a.jsx("span", { "aria-hidden": "true", children: v.m === "no" ? T(lang, "Off", "No") : T(lang, "On", "Sí") }),
        a.jsx("button", { type: "button", role: "switch", "data-ow": "std-music-toggle", "aria-checked": v.m !== "no", "aria-label": T(lang, "Music", "Música"), disabled: busy, onClick: (e) => { e.preventDefault(); setV((p) => ({ ...p, m: p.m === "no" ? "yes" : "no" })); },
          style: { position: "relative", flex: "0 0 auto", width: 36, minWidth: 36, height: 23, borderRadius: 999, border: 0, padding: 0, background: v.m !== "no" ? "var(--teal,#15C2B2)" : "rgba(128,128,128,.45)", transition: "background .15s" },
          children: a.jsx("span", { style: { position: "absolute", top: 2.5, left: v.m !== "no" ? 15.5 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,.35)", transition: "left .15s" } }) }) ] }) ] }),
    a.jsx("button", { type: "button", "data-ow": "std-comfort-save", disabled: busy || !dirty, "aria-busy": busy,
      hidden: !dirty && !busy, className: "btn-primary w-full min-h-[48px] text-[14px]", style: { marginTop: 14, display: dirty || busy ? undefined : "none" }, onClick: save,
      children: busy ? T(lang, "Saving…", "Guardando…") : T(lang, "Save preferences", "Guardar preferencias") }),
    msg && a.jsx("p", { role: "status", "data-ow": "std-comfort-msg", style: NOTE, children:
      msg.k === "ok" ? T(lang, "Saved. Your driver will see it.", "Guardado. Quien conduce lo verá.")
      : msg.k === "late" ? T(lang, "The ride already started, so this is locked.", "El viaje ya empezó, así que esto está bloqueado.")
      : msg.k === "na" ? T(lang, "Comfort preferences aren't available yet.", "Las preferencias de comodidad aún no están disponibles.")
      : T(lang, "Couldn't save. Check your connection and tap Save again.", "No se pudo guardar. Revise su conexión y toque Guardar otra vez.") }),
  ] });
}

/* ================= driver: read-only comfort card ================= */
function DriverComfort({ ride, lang }) {
  const id = ride.id;
  const [d, setD] = m.useState(undefined);
  m.useEffect(() => {
    let dead = false; setD(undefined);
    withTO(OWSB.from("ride_requests").select("comfort_temp,comfort_music,comfort_talk,comfort_temp_level,comfort_talk_level").eq("id", id).maybeSingle())
      .then((r) => { if (!dead) setD(r.error || !r.data ? null : { t: r.data.comfort_temp || "any", m: r.data.comfort_music || "any", k: r.data.comfort_talk || "any", tl: cfLevel(r.data.comfort_temp_level), kl: cfLevel(r.data.comfort_talk_level) }); }, () => { if (!dead) setD(null); });
    return () => { dead = true; };
  }, [id, ride.status]);
  if (!d) return null;
  const any = d.t === "any" && d.m === "any" && d.k === "any" && !d.tl && !d.kl;
  const chips = [];
  if (d.t !== "any" && !d.tl) chips.push(label(TEMP, d.t, lang));
  if (d.m !== "any") chips.push(label(MUSIC, d.m, lang));
  if (d.k !== "any" && !d.kl) chips.push(label(TALK, d.k, lang));
  return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-driver-comfort", "aria-label": T(lang, "Passenger comfort", "Comodidad de quien viaja"), children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "What your passenger wants", "Lo que quiere su pasajero") }),
    any ? a.jsx("p", { style: SUB, children: T(lang, "No special requests.", "Sin pedidos especiales.") })
      : a.jsxs(m.Fragment, { children: [a.jsx(CfCoach, { kind: "temp", value: d.tl, lang }), a.jsx(CfCoach, { kind: "talk", value: d.kl, lang }), chips.length ? a.jsx("div", { style: { ...ROW, marginTop: 12 }, children: chips.map((c) => a.jsx("span", { className: "ow-edge rounded-xl border", style: { padding: "8px 12px", fontSize: 13.5, fontWeight: 700 }, children: c }, c)) }) : null] }),
  ] });
}

/* ================= rider: post-ride review ================= */
const ASPECTS = [
  ["clean", "Cleanliness", "Limpieza", "Inside and outside of the car", "Interior y exterior del carro"],
  ["temp", "Temperature", "Temperatura", "Was it comfortable?", "¿Estuvo cómodo?"],
  ["driving", "Driving", "Manejo", "Smooth and safe", "Suave y seguro"],
  ["talk", "Conversation", "Conversación", "Matched what you asked", "Como lo pediste"],
];

/* LIFE1 end of ride, rider side: 1) stars, with the four detail lines when under 5; 2) tip (noted only, no money
   moves here); 3) Done. Each step is saved on the server before the next one shows, so a reload resumes in place. */
const STAR_ON = "#f5b400";
const TIPS_COP = [2000, 5000, 10000, 20000];
const TIPS_USD = [1, 5, 10, 20];
function fmtAmt(n, cur, lang) {
  try { return (es(lang) && cur === "COP" ? "$" : cur) + "\u00a0" + Number(n).toLocaleString(es(lang) ? "es-CO" : "en-US", { maximumFractionDigits: 0 }); } catch { return cur + " " + n; }
}
function tipKey(id) { return "ow:tipdone:" + id; }
function tipDone(id) { try { return localStorage.getItem(tipKey(id)) === "1"; } catch { return false; } }
function markTipDone(id) { try { localStorage.setItem(tipKey(id), "1"); } catch { /* private mode: the step simply shows again */ } }
function goRides() {
  try { window.history.pushState({}, "", "/rides/drivers"); window.dispatchEvent(new PopStateEvent("popstate")); }
  catch { try { window.location.assign("/rides/drivers"); } catch { /* nothing else to try */ } }
}

function Stars({ value, onPick, disabled, lang }) {
  return a.jsx("div", { role: "group", "aria-label": T(lang, "Stars", "Estrellas"), "data-ow": "std-stars",
    style: { display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, marginTop: 10 }, children: [1, 2, 3, 4, 5].map((n) =>
      a.jsx("button", { type: "button", disabled, "aria-pressed": value === n, "aria-label": T(lang, n + (n === 1 ? " star" : " stars"), n + (n === 1 ? " estrella" : " estrellas")), "data-ow": "std-star-" + n,
        className: "ow-tap ow-edge rounded-xl border disabled:opacity-50",
        style: { minHeight: 52, fontSize: 28, lineHeight: 1, color: value >= n ? STAR_ON : "rgba(128,128,128,.45)", borderColor: value >= n ? STAR_ON : undefined },
        onClick: () => onPick(n), children: "★" }, n)) });
}

function Review({ ride, lang }) {
  const id = ride.id;
  const cur = ride.currency === "USD" ? "USD" : "COP";
  const chips = cur === "USD" ? TIPS_USD : TIPS_COP;
  const [st, setSt] = m.useState("load"); // load | form | tip | done | hidden
  const [stars, setStars] = m.useState(0);
  const [r, setR] = m.useState({});
  const [busy, setBusy] = m.useState(false);
  const [msg, setMsg] = m.useState(null);
  const [tip, setTip] = m.useState(0);
  const [had, setHad] = m.useState(0);
  const ops = m.useRef({});
  const [custom, setCustom] = m.useState("");
  const [tipMsg, setTipMsg] = m.useState(null);
  const lock = m.useRef(false);
  const live = m.useRef(true);
  m.useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const loadTip = () => withTO(OWSB.rpc("ride_tip_intent_get", { p_ride: id })).then((x) => {
    if (!live.current || x.error || !x.data) return;
    const n = Number(x.data.amount); if (Number.isFinite(n) && n > 0) setHad(n);
  }, () => {});
  m.useEffect(() => {
    let dead = false; setSt("load");
    withTO(OWSB.from("ride_trip_reviews").select("clean,temp_ok,driving,talk_ok").eq("request_id", id).maybeSingle())
      .then((x) => {
        if (dead) return;
        if (x.error) { setSt(isMissing(x.error) ? "hidden" : "form"); return; }
        if (x.data) { loadTip(); setSt(tipDone(id) ? "done" : "tip"); } else setSt("form");
      }, () => { if (!dead) setSt("form"); });
    return () => { dead = true; };
  }, [id]);
  if (st === "load") return a.jsx("div", { className: BOX, style: { ...BOXS, minHeight: 56 }, "data-ow": "std-review-loading", "aria-busy": "true", children: a.jsx("div", { className: "ow-shimmer", style: { height: 24, borderRadius: 8 } }) });
  if (st === "hidden") return null;

  if (st === "done") return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-review-done", children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "All done. Thank you.", "Listo. Gracias.") }),
    a.jsx("p", { style: SUB, children: T(lang, "Your rating helps keep every ride clean and safe.", "Su calificación ayuda a mantener cada viaje limpio y seguro.") }),
    tip > 0 && a.jsx("p", { "data-ow": "std-tip-noted", style: { fontSize: 13.5, fontWeight: 700, marginTop: 8, whiteSpace: "nowrap", overflowX: "auto", scrollbarWidth: "none" }, children: T(lang, "Tip noted: ", "Propina anotada: ") + fmtAmt(tip, cur, lang) }),
    a.jsx("button", { type: "button", "data-ow": "std-done", className: "ow-tap w-full rounded-xl py-3 text-[14px] font-bold", style: { ...ON, marginTop: 14, minHeight: 48 }, onClick: goRides, children: T(lang, "Done", "Listo") }),
  ] });

  if (st === "tip") {
    const customN = custom === "" ? null : Number(custom);
    const picked = customN != null ? customN : tip;
    const saveTip = async (amt) => {
      if (lock.current) return;
      if (!Number.isFinite(amt) || amt < 0 || amt > 500000 || amt !== Math.trunc(amt)) { setTipMsg("bad"); return; }
      lock.current = true; setBusy(true); setTipMsg(null);
      try {
        /* or9: a tip given in the ride and a tip given after it add up. One op id per amount, however often it is sent. */
        let tot = amt;
        if (had > 0 && amt === 0) tot = had;
        else if (had > 0) {
          const op = ops.current[amt] || (ops.current[amt] = (() => { try { return crypto.randomUUID(); } catch { return "op-" + Date.now() + "-" + Math.random().toString(36).slice(2, 12); } })());
          const x = await withTO(OWSB.rpc("ride_tip_add", { p_ride: id, p_amount: amt, p_op: op }));
          if (x.error) throw x.error;
          delete ops.current[amt]; tot = Number(x.data && x.data.amount) || had + amt;
        } else {
          const x = await withTO(OWSB.rpc("ride_tip_final_set", { p_ride: id, p_amount: amt }));
          if (x.error) throw x.error;
        }
        markTipDone(id); try { window.dispatchEvent(new Event("ow-tip-saved")); } catch {}
        if (live.current) { setHad(0); setTip(tot); setSt("done"); }
      } catch (e) {
        if (isMissing(e) || /too_late/i.test(errText(e))) { markTipDone(id); if (live.current) { setTip(had); setHad(0); setSt("done"); } }
        else if (live.current) setTipMsg(/bad tip|22023/i.test(errText(e) + " " + String((e && e.code) || "")) ? "bad" : "err");
      } finally { lock.current = false; if (live.current) setBusy(false); }
    };
    return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-tip", "aria-label": T(lang, "Tip", "Propina"), children: [
      a.jsx("h3", { style: HEAD, children: had > 0 ? T(lang, "Add more tip?", "¿Agregar más propina?") : T(lang, "Add a tip?", "¿Agregar propina?") }),
      had > 0 && a.jsx("p", { "data-ow": "std-tip-had", style: { fontSize: 14.5, fontWeight: 800, marginTop: 6 }, children: T(lang, "Tip so far: ", "Propina hasta ahora: ") + fmtAmt(had, cur, lang) + T(lang, ". What you pick now is added.", ". Lo que elija ahora se suma.") }),
      a.jsx("p", { style: SUB, children: T(lang, "Your tip is noted here. You give it to your driver directly, with the fare.", "Su propina queda anotada aquí. Se la da directamente a quien conduce, junto con la tarifa.") }),
      a.jsx("div", { role: "group", "aria-label": T(lang, "Tip amount", "Monto de propina"), style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }, children: chips.map((q) =>
        a.jsx("button", { type: "button", disabled: busy, "aria-pressed": customN == null && tip === q, "data-ow": "std-tip-" + q, className: CHIP3,
          style: { ...CHIP3S, width: "auto", flex: "1 1 auto", padding: "6px 12px", whiteSpace: "nowrap", ...(customN == null && tip === q ? ON : null) }, onClick: () => { setCustom(""); setTip(tip === q ? 0 : q); setTipMsg(null); }, children: fmtAmt(q, cur, lang) }, q)) }),
      a.jsx(OWMNY, { cur, "data-ow": "std-tip-custom", inputMode: "numeric", "aria-label": T(lang, "Other tip amount", "Otro monto de propina"), placeholder: T(lang, "Other amount", "Otro monto"), value: custom, disabled: busy,
        onChange: (e) => { setCustom(e.target.value.replace(/[^0-9]/g, "").slice(0, 6)); setTipMsg(null); },
        className: "ow-edge rounded-xl border", style: { width: "100%", minHeight: 48, marginTop: 8, padding: "0 12px", fontSize: 16, background: "transparent" } }),
      a.jsxs("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 12 }, children: [
        a.jsx("button", { type: "button", "data-ow": "std-tip-none", disabled: busy, className: "ow-tap ow-edge rounded-xl border text-[14px] font-bold disabled:opacity-50", style: { minHeight: 48 }, onClick: () => saveTip(0), children: had > 0 ? T(lang, "No more", "Nada más") : T(lang, "No tip", "Sin propina") }),
        a.jsx("button", { type: "button", "data-ow": "std-tip-save", disabled: busy || !(picked > 0), "aria-busy": busy, className: "ow-tap rounded-xl text-[14px] font-bold disabled:opacity-50", style: { ...ON, minHeight: 48 }, onClick: () => saveTip(picked), children: busy ? T(lang, "Saving…", "Guardando…") : had > 0 ? T(lang, "Add tip", "Sumar propina") : T(lang, "Save tip", "Guardar propina") }),
      ] }),
      tipMsg && a.jsx("p", { role: "status", "data-ow": "std-tip-msg", style: NOTE, children: tipMsg === "bad"
        ? T(lang, "Enter a whole amount up to " + fmtAmt(500000, cur, lang) + ".", "Escriba un monto entero de hasta " + fmtAmt(500000, cur, lang) + ".")
        : T(lang, "Couldn't save. Your amount is kept. Tap Save tip again.", "No se pudo guardar. Su monto se conserva. Toque Guardar propina otra vez.") }),
    ] });
  }

  const low = stars >= 1 && stars < 5;
  const ready = stars >= 1 && (!low || ASPECTS.every(([k]) => r[k] >= 1 && r[k] <= 5));
  const pickStars = (n) => { setStars(n); setMsg(null); setR(() => { const o = {}; for (const [k] of ASPECTS) o[k] = n; return o; }); };
  const submit = async () => {
    if (lock.current || !ready) return;
    lock.current = true; setBusy(true); setMsg(null);
    const v = { clean: stars === 5 ? 5 : r.clean, temp: stars === 5 ? 5 : r.temp, driving: stars === 5 ? 5 : r.driving, talk: stars === 5 ? 5 : r.talk };
    try {
      let x = await withTO(OWSB.rpc("ride_trip_review_submit_v2", { p_request: id, p_stars: stars, p_clean: v.clean, p_temp: v.temp, p_driving: v.driving, p_talk: v.talk }));
      if (x.error && isMissing(x.error)) x = await withTO(OWSB.rpc("ride_trip_review_submit", { p_request: id, p_clean: v.clean, p_temp: v.temp, p_driving: v.driving, p_talk: v.talk }));
      if (x.error) throw x.error;
      loadTip(); window.dispatchEvent(new Event("ow-review-check"));
      if (live.current) setSt(tipDone(id) ? "done" : "tip");
    } catch (e) {
      if (live.current) setMsg(isTimeout(e) ? "err" : isMissing(e) ? "na" : /not.?completed|55000/i.test(errText(e)) ? "early" : /rating_required|22023/i.test(errText(e) + " " + String((e && e.code) || "")) ? "rate" : "err");
    } finally { lock.current = false; if (live.current) setBusy(false); }
  };
  return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-review", "aria-label": T(lang, "Rate your ride", "Califique su viaje"), children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "How was your ride?", "¿Cómo estuvo su viaje?") }),
    a.jsx("p", { style: SUB, children: T(lang, "Tap a star. 1 is poor, 5 is great.", "Toque una estrella. 1 es mal, 5 es excelente.") }),
    a.jsx(Stars, { value: stars, onPick: pickStars, disabled: busy, lang }),
    low && a.jsx("p", { "data-ow": "std-why", style: { fontSize: 13, fontWeight: 700, marginTop: 14 }, children: T(lang, "What could be better?", "¿Qué se puede mejorar?") }),
    low && ASPECTS.map(([k, en, sp, hen, hsp]) => a.jsxs("div", { style: { marginTop: 12 }, "data-ow": "std-rate-" + k, children: [
      a.jsx("div", { style: { fontSize: 13, fontWeight: 700 }, children: T(lang, en, sp) }),
      a.jsx("div", { style: { fontSize: 12, opacity: 0.7 }, children: T(lang, hen, hsp) }),
      a.jsx("div", { role: "group", "aria-label": T(lang, en, sp), style: { display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, marginTop: 6 }, children: [1, 2, 3, 4, 5].map((n) =>
        a.jsx("button", { type: "button", disabled: busy, "aria-pressed": r[k] === n, "aria-label": `${T(lang, en, sp)} ${n} / 5`, "data-ow": `std-rate-${k}-${n}`,
          className: "ow-tap ow-edge min-h-[44px] rounded-xl border text-[15px] font-bold disabled:opacity-50", style: r[k] === n ? ON : undefined,
          onClick: () => setR((p) => ({ ...p, [k]: n })), children: n }, n)) }),
    ] }, k)),
    a.jsx("button", { type: "button", "data-ow": "std-review-send", disabled: busy || !ready, "aria-busy": busy,
      className: "ow-tap w-full rounded-xl py-3 text-[14px] font-bold disabled:opacity-50", style: { ...ON, marginTop: 14, minHeight: 48 }, onClick: submit,
      children: busy ? T(lang, "Sending…", "Enviando…") : T(lang, "Send rating", "Enviar calificación") }),
    msg && a.jsx("p", { role: "status", "data-ow": "std-review-msg", style: NOTE, children:
      msg === "na" ? T(lang, "Ratings aren't available yet.", "Las calificaciones aún no están disponibles.")
      : msg === "early" ? T(lang, "You can rate once the ride is finished.", "Podrás calificar cuando termine el viaje.")
      : msg === "rate" ? T(lang, "Pick 1 to 5 on every line, then tap Send rating.", "Elija de 1 a 5 en cada línea y toque Enviar calificación.")
      : T(lang, "Couldn't send. Your rating is kept. Tap Send rating again.", "No se pudo enviar. Su calificación se conserva. Toque Enviar calificación otra vez.") }),
  ] });
}

/* ================= slot ================= */
export function RiderStdSlot({ ride, isRider, isWon, lang, onChanged }) {
  if (!isFlagOn() || !ride) return null;
  const s = ride.status;
  if (isRider && (s === "open" || s === "booked")) return a.jsx(ComfortPicker, { ride, lang, onChanged }, ride.id);
  if (!isRider && isWon && (s === "booked" || s === "in_progress")) return a.jsx(DriverComfort, { ride, lang }, ride.id);
  if (isRider && s === "completed") return a.jsx(Review, { ride, lang }, ride.id);
  return null;
}
export default RiderStdSlot;
