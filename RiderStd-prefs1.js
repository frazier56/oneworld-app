/* STD3 rider half of OneRide driver standards. Loaded ONLY when localStorage ow:std === "1".
   Comfort picker (rider, ride open/booked), read-only comfort card (booked driver),
   post-ride review (rider, ride completed). Hosted DB objects may not exist yet: every call degrades to "hidden". */
import { a as m, j as a, s as OWSB } from "./index-DpAwH6VP.js";

const es = (l) => l === "es" || l === "co";
const T = (l, e, s) => (es(l) ? s : e);
const BOX = "ow-edge rounded-2xl border";
const BOXS = { marginTop: 16, padding: 14 };
const CHIP = "ow-tap ow-edge min-h-[44px] rounded-xl border px-3 text-[13.5px] font-semibold disabled:opacity-50";
const ON = { background: "#0f766e", color: "#fff", borderColor: "#0f766e" };
const HEAD = { fontWeight: 800, fontSize: 15, margin: 0 };
const SUB = { fontSize: 12.5, opacity: 0.75, margin: "4px 0 0" };
const ROW = { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 };
const ROW3 = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 8, alignItems: "stretch" };
const CHIP3 = "ow-tap ow-edge rounded-xl border font-semibold disabled:opacity-50";
const CHIP3S = { minHeight: 48, padding: "6px 4px", fontSize: 13, lineHeight: 1.2, textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minWidth: 0, textWrap: "balance", overflowWrap: "break-word" };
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
  const r = await withTO(OWSB.rpc("ride_request_set_comfort", { p_request: rideId, p_temp: temp, p_music: music, p_talk: talk }));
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
  const [v, setV] = m.useState({ t: "any", m: "any", k: "any" });
  const [busy, setBusy] = m.useState(false);
  const [msg, setMsg] = m.useState(null); // {k:'ok'|'err'|'late', t?}
  const lock = m.useRef(false);
  const live = m.useRef(true);
  m.useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  m.useEffect(() => {
    let dead = false; setSt("load");
    withTO(OWSB.from("ride_requests").select("comfort_temp,comfort_music,comfort_talk").eq("id", id).maybeSingle())
      .then((r) => {
        if (dead) return;
        if (r.error || !r.data) { setSt(r.error && !isMissing(r.error) ? "fail" : "hidden"); return; }
        const s = { t: r.data.comfort_temp || "any", m: r.data.comfort_music || "any", k: r.data.comfort_talk || "any" };
        setSaved(s); setV(s); setSt("ready");
      }, () => { if (!dead) setSt("fail"); });
    return () => { dead = true; };
  }, [id, tick]);
  if (st === "load") return a.jsx("div", { className: BOX, style: { ...BOXS, minHeight: 56 }, "data-ow": "std-comfort-loading", "aria-busy": "true", children: a.jsx("div", { className: "ow-shimmer", style: { height: 24, borderRadius: 8 } }) });
  if (st === "hidden") return null;
  /* A failed or timed-out read must not show defaults the rider could save over real choices: offer Retry instead. */
  if (st === "fail") return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-comfort-fail", children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "Your ride, your way", "Tu viaje, a tu manera") }),
    a.jsx("p", { role: "status", style: NOTE, children: T(lang, "Couldn't load your preferences. Check your connection and try again.", "No se pudieron cargar tus preferencias. Revisa tu conexión e inténtalo otra vez.") }),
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
    a.jsx("h3", { style: HEAD, children: T(lang, "Your ride, your way", "Tu viaje, a tu manera") }),
    a.jsx("p", { style: SUB, children: T(lang, "Your driver sees this when they accept. Change it any time before the ride starts.", "Tu conductor lo ve al aceptar. Puedes cambiarlo antes de que empiece el viaje.") }),
    a.jsx(Seg, { name: "temp", title: T(lang, "Temperature", "Temperatura"), opts: TEMP, value: v.t, onPick: (x) => setV((p) => ({ ...p, t: x })), lang, disabled: busy }),
    a.jsx(Seg, { name: "music", title: T(lang, "Music", "Música"), opts: MUSIC, value: v.m, onPick: (x) => setV((p) => ({ ...p, m: x })), lang, disabled: busy }),
    a.jsx(Seg, { name: "talk", title: T(lang, "Conversation", "Conversación"), opts: TALK, value: v.k, onPick: (x) => setV((p) => ({ ...p, k: x })), lang, disabled: busy }),
    a.jsx("button", { type: "button", "data-ow": "std-comfort-save", disabled: busy || !dirty, "aria-busy": busy,
      className: "ow-tap min-h-[44px] w-full rounded-xl py-3 text-[14px] font-bold disabled:opacity-50", style: { ...ON, marginTop: 14 }, onClick: save,
      children: busy ? T(lang, "Saving…", "Guardando…") : T(lang, "Save preferences", "Guardar preferencias") }),
    msg && a.jsx("p", { role: "status", "data-ow": "std-comfort-msg", style: NOTE, children:
      msg.k === "ok" ? T(lang, "Saved. Your driver will see it.", "Guardado. Tu conductor lo verá.")
      : msg.k === "late" ? T(lang, "The ride already started, so this is locked.", "El viaje ya empezó, así que esto está bloqueado.")
      : msg.k === "na" ? T(lang, "Comfort preferences aren't available yet.", "Las preferencias de comodidad aún no están disponibles.")
      : T(lang, "Couldn't save. Check your connection and tap Save again.", "No se pudo guardar. Revisa tu conexión y toca Guardar otra vez.") }),
  ] });
}

/* ================= driver: read-only comfort card ================= */
function DriverComfort({ ride, lang }) {
  const id = ride.id;
  const [d, setD] = m.useState(undefined);
  m.useEffect(() => {
    let dead = false; setD(undefined);
    withTO(OWSB.from("ride_requests").select("comfort_temp,comfort_music,comfort_talk").eq("id", id).maybeSingle())
      .then((r) => { if (!dead) setD(r.error || !r.data ? null : { t: r.data.comfort_temp || "any", m: r.data.comfort_music || "any", k: r.data.comfort_talk || "any" }); }, () => { if (!dead) setD(null); });
    return () => { dead = true; };
  }, [id, ride.status]);
  if (!d) return null;
  const any = d.t === "any" && d.m === "any" && d.k === "any";
  const chips = [];
  if (d.t !== "any") chips.push(label(TEMP, d.t, lang));
  if (d.m !== "any") chips.push(label(MUSIC, d.m, lang));
  if (d.k !== "any") chips.push(label(TALK, d.k, lang));
  return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-driver-comfort", "aria-label": T(lang, "Rider comfort", "Comodidad del pasajero"), children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "Rider's comfort", "Comodidad del pasajero") }),
    any ? a.jsx("p", { style: SUB, children: T(lang, "No special requests.", "Sin pedidos especiales.") })
      : a.jsx("div", { style: ROW, children: chips.map((c) => a.jsx("span", { className: "ow-edge rounded-xl border", style: { padding: "8px 12px", fontSize: 13.5, fontWeight: 700 }, children: c }, c)) }),
  ] });
}

/* ================= rider: post-ride review ================= */
const ASPECTS = [
  ["clean", "Cleanliness", "Limpieza", "Inside and outside of the car", "Interior y exterior del carro"],
  ["temp", "Temperature", "Temperatura", "Was it comfortable?", "¿Estuvo cómodo?"],
  ["driving", "Driving", "Manejo", "Smooth and safe", "Suave y seguro"],
  ["talk", "Conversation", "Conversación", "Matched what you asked", "Como lo pediste"],
];

function Review({ ride, lang }) {
  const id = ride.id;
  const [st, setSt] = m.useState("load"); // load | form | done | hidden
  const [r, setR] = m.useState({});
  const [busy, setBusy] = m.useState(false);
  const [msg, setMsg] = m.useState(null);
  const lock = m.useRef(false);
  const live = m.useRef(true);
  m.useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  m.useEffect(() => {
    let dead = false; setSt("load");
    withTO(OWSB.from("ride_trip_reviews").select("clean,temp_ok,driving,talk_ok").eq("request_id", id).maybeSingle())
      .then((x) => {
        if (dead) return;
        if (x.error) { setSt(isMissing(x.error) ? "hidden" : "form"); return; }
        if (x.data) { setR({ clean: x.data.clean, temp: x.data.temp_ok, driving: x.data.driving, talk: x.data.talk_ok }); setSt("done"); } else setSt("form");
      }, () => { if (!dead) setSt("form"); });
    return () => { dead = true; };
  }, [id]);
  if (st === "load") return a.jsx("div", { className: BOX, style: { ...BOXS, minHeight: 56 }, "data-ow": "std-review-loading", "aria-busy": "true", children: a.jsx("div", { className: "ow-shimmer", style: { height: 24, borderRadius: 8 } }) });
  if (st === "hidden") return null;
  if (st === "done") return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-review-done", children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "Thanks for your review", "Gracias por tu reseña") }),
    a.jsx("p", { style: SUB, children: T(lang, "It helps keep every ride clean and safe.", "Ayuda a mantener cada viaje limpio y seguro.") }),
  ] });
  const ready = ASPECTS.every(([k]) => r[k] >= 1 && r[k] <= 5);
  const submit = async () => {
    if (lock.current || !ready) return;
    lock.current = true; setBusy(true); setMsg(null);
    try {
      const x = await withTO(OWSB.rpc("ride_trip_review_submit", { p_request: id, p_clean: r.clean, p_temp: r.temp, p_driving: r.driving, p_talk: r.talk }));
      if (x.error) throw x.error;
      if (live.current) setSt("done");
    } catch (e) {
      if (live.current) setMsg(isTimeout(e) ? "err" : isMissing(e) ? "na" : /not.?completed|55000/i.test(errText(e)) ? "early" : /rating_required|22023/i.test(errText(e) + " " + String((e && e.code) || "")) ? "rate" : "err");
    } finally { lock.current = false; if (live.current) setBusy(false); }
  };
  return a.jsxs("section", { className: BOX, style: BOXS, "data-ow": "std-review", "aria-label": T(lang, "Rate your ride", "Califica tu viaje"), children: [
    a.jsx("h3", { style: HEAD, children: T(lang, "How was your ride?", "¿Cómo estuvo tu viaje?") }),
    a.jsx("p", { style: SUB, children: T(lang, "1 = poor, 5 = great. Only you and the driver can see this.", "1 = mal, 5 = excelente. Solo tú y el conductor lo ven.") }),
    ASPECTS.map(([k, en, sp, hen, hsp]) => a.jsxs("div", { style: { marginTop: 12 }, "data-ow": "std-rate-" + k, children: [
      a.jsx("div", { style: { fontSize: 13, fontWeight: 700 }, children: T(lang, en, sp) }),
      a.jsx("div", { style: { fontSize: 12, opacity: 0.7 }, children: T(lang, hen, hsp) }),
      a.jsx("div", { role: "group", "aria-label": T(lang, en, sp), style: { display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, marginTop: 6 }, children: [1, 2, 3, 4, 5].map((n) =>
        a.jsx("button", { type: "button", disabled: busy, "aria-pressed": r[k] === n, "aria-label": `${T(lang, en, sp)} ${n} / 5`, "data-ow": `std-rate-${k}-${n}`,
          className: "ow-tap ow-edge min-h-[44px] rounded-xl border text-[15px] font-bold disabled:opacity-50", style: r[k] === n ? ON : undefined,
          onClick: () => setR((p) => ({ ...p, [k]: n })), children: n }, n)) }),
    ] }, k)),
    a.jsx("button", { type: "button", "data-ow": "std-review-send", disabled: busy || !ready, "aria-busy": busy,
      className: "ow-tap min-h-[44px] w-full rounded-xl py-3 text-[14px] font-bold disabled:opacity-50", style: { ...ON, marginTop: 14 }, onClick: submit,
      children: busy ? T(lang, "Sending…", "Enviando…") : T(lang, "Send review", "Enviar reseña") }),
    msg && a.jsx("p", { role: "status", "data-ow": "std-review-msg", style: NOTE, children:
      msg === "na" ? T(lang, "Reviews aren't available yet.", "Las reseñas aún no están disponibles.")
      : msg === "early" ? T(lang, "You can review once the ride is finished.", "Podrás calificar cuando termine el viaje.")
      : msg === "rate" ? T(lang, "Pick a rating from 1 to 5 on every line, then tap Send.", "Elige una calificación de 1 a 5 en cada línea y toca Enviar.")
      : T(lang, "Couldn't send. Your ratings are kept. Tap Send again.", "No se pudo enviar. Tus calificaciones se conservan. Toca Enviar otra vez.") }),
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
