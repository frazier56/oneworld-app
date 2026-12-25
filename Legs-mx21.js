// mx21 (Max, MX18 hold): a Broadcast uses the same keyed send. owRtBegin(uid, body, fn) keeps the server call name on the
// stored record, so every retry and every re-check after a reload uses that same call with the same key and payload.
// legs2: a round trip is ONE keyed server call (create + both leg prices in one transaction). The op key and the exact
// payload are stored before dispatch and reused for every retry, so a lost reply can never create a second ride and a
// round trip is never silently sent as one-way. One-way requests do not use this file's rt* functions.
export * from "./Legs-legs1.js";
const TTL = 6 * 3600e3, REPLAY = 10 * 60e3, SAME = 2 * 60e3, DUP = 20e3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const to = (p, ms) => Promise.race([
  Promise.resolve(p).then((x) => x || { data: null, error: { message: "empty" } }, (e) => ({ data: null, error: { message: String((e && e.message) || e) } })),
  new Promise((r) => setTimeout(() => r({ data: null, error: { message: "timeout" } }), ms)),
]);
// A server answer that carries a SQLSTATE / PostgREST code means the server raised and rolled back: a definite "not created".
const definite = (e) => !!e && /^([0-9A-Z]{5}|PGRST\d{3})$/.test(String(e.code || ""));
const mem = new Map();
function load(k) { try { const j = JSON.parse(localStorage.getItem(k) || "null"); if (j != null) return j; } catch {} return mem.has(k) ? mem.get(k) : null; }
function save(k, v) { mem.set(k, v); try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} if (v == null) mem.delete(k); }
const uuid = () => { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch {} return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }); };
const KO = (u) => "ow:rtop:" + u, KL = (u) => "ow:rtlegs:" + u;
function ops(u) { const a = load(KO(u)); return Array.isArray(a) ? a.filter((x) => x && x.op && x.body && Date.now() - x.t < TTL) : []; }
function setOps(u, a) { save(KO(u), a.length ? a : null); }
const sig = (b, fn) => JSON.stringify(fn ? [fn, b.p_pickup && b.p_pickup.label, (b.p_stops || []).map((s) => s && s.label), b.p_dropoff && b.p_dropoff.label,
  [...(b.p_driver_ids || [])].sort(), (b.p_prices || []).map((x) => x && x.c + (x.l ? "+" : "")).sort(), b.p_return_at, b.p_currency, b.p_note]
  : [b.p_pickup && b.p_pickup.label, (b.p_stops || []).map((s) => s && s.label), b.p_dropoff && b.p_dropoff.label,
  [...(b.p_driver_ids || [])].sort(), b.p_out, b.p_return, b.p_return_at, b.p_price_mode, b.p_offer, b.p_currency, b.p_note]);
// Request payload (the same object the one-way create uses) + legs -> the RPC arguments. Every key is always present.
export function owRtBody(pl, legs) {
  return { p_pickup: pl.pickup, p_stops: pl.stops || [], p_dropoff: pl.dropoff, p_pickup_at: pl.pickupAt.toISOString(), p_note: pl.note ?? "",
    p_price_mode: pl.mode, p_offer: pl.mode === "offer" ? pl.offer : null, p_currency: pl.currency, p_driver_ids: pl.driverIds || [], p_text: pl.text ?? null,
    p_class: pl.cls ?? null, p_luxury: pl.cls ? !!pl.lux : null, p_out: legs.o, p_return: legs.r, p_return_at: legs.t };
}
export function owRtPending(uid) { const a = (uid ? ops(uid) : []).filter((x) => !x.done); return a.length ? a[a.length - 1] : null; }
// Confirmed: keep the key for 20 seconds so the same trip sent again at once (second tab, double submit) returns the SAME ride.
// After that an identical trip is a new request (e.g. the rider cancelled and sends again).
function owRtDone(uid, op, id) { setOps(uid, ops(uid).filter((x) => !(x.done && Date.now() - x.t >= SAME)).map((x) => (x.op === op ? { ...x, done: id, dt: Date.now() } : x))); }
export function owRtClear(uid, op) { setOps(uid, ops(uid).filter((x) => x.op !== op)); }
// Store the op key + immutable payload BEFORE any dispatch. The same trip sent twice within two minutes (double tap, second tab)
// adopts the stored key and payload instead of making a second one.
export function owRtBegin(uid, body, fn) {
  const a = ops(uid), s = sig(body, fn), hit = a.find((x) => x.sig === s && (x.done ? Date.now() - (x.dt || 0) < DUP : Date.now() - x.t < SAME));
  if (hit) return hit;
  const op = uuid(), rec = { op, sig: s, t: Date.now(), body: { ...body, p_op: op } };
  if (fn) rec.fn = fn;
  a.push(rec); setOps(uid, a.slice(-4));
  return rec;
}
async function receipt(sb, op) { const { data, error } = await to(sb.rpc("ride_request_rt_receipt", { p_op: op }), 8000); return error ? null : data; }
function pend() { const e = new Error("rt_pending"); e.owRt = "pending"; return e; }
// One dispatch of a stored record. -> {id} only when the server confirmed the ride AND both legs.
// Throws owRt="refused" (definite: nothing was created, record cleared) or owRt="pending" (unknown outcome: record kept).
export async function owRtDispatch(sb, uid, rec) {
  if (rec.done) return { id: rec.done };
  const r = await to(sb.rpc(rec.fn || "ride_request_create_rt_v1", rec.body), 30000);
  if (r.error) {
    if (definite(r.error)) { owRtClear(uid, rec.op); const e = new Error(String(r.error.message || "refused")); e.code = r.error.code; e.hint = r.error.hint; e.details = r.error.details; e.owRt = "refused"; throw e; }
    const rc = await receipt(sb, rec.op);
    /* a Broadcast has no leg prices: its receipt is complete without them */
    if (rc && rc.outcome === "created" && rc.request_id && (rc.legs || rec.fn)) { owRtDone(uid, rec.op, rc.request_id); return { id: rc.request_id }; }
    throw pend();
  }
  const d = r.data;
  if (d && d.ok === true && typeof d.request_id === "string" && d.legs === true) { owRtDone(uid, rec.op, d.request_id); return { id: d.request_id }; }
  if (d && d.ok === false) { owRtClear(uid, rec.op); const e = new Error(String(d.reason || "refused")); e.reason = d.reason; e.owRt = "refused"; throw e; }
  throw pend();
}
// Settle the newest stored record without the form. replay:true re-sends the SAME key and payload (never a new one) while it is fresh.
// -> {state:"created",id} | {state:"none"} (nothing was created; record dropped) | {state:"pending"} ; throws owRt="pending" when unreachable.
export async function owRtResolve(sb, uid, opt) {
  const rec = owRtPending(uid);
  if (!rec) return { state: "none" };
  const rc = await receipt(sb, rec.op);
  if (!rc) throw pend();
  if (rc.outcome === "created" && rc.request_id) { owRtDone(uid, rec.op, rc.request_id); return { state: "created", id: rc.request_id }; }
  if (Date.now() - rec.t >= REPLAY) { owRtClear(uid, rec.op); return { state: "none" }; }
  if (opt && opt.replay) { const x = await owRtDispatch(sb, uid, rec); return { state: "created", id: x.id }; }
  return { state: "pending" };
}
// Older create paths (ride already exists): the leg prices are written, awaited and confirmed before the caller moves on.
// The intent is stored first so a failed write is retried for the SAME ride, never by sending the ride again.
export function owLegsPending(uid) { const j = uid ? load(KL(uid)) : null; return j && j.id && Date.now() - j.t < TTL ? j : null; }
export function owLegsDrop(uid) { save(KL(uid), null); }
export async function owLegsEnsure(sb, uid, id, out, ret, at) {
  save(KL(uid), { id, out, ret, at, t: (owLegsPending(uid) && owLegsPending(uid).id === id ? owLegsPending(uid).t : Date.now()) });
  for (const w of [0, 1200, 3000]) {
    if (w) await sleep(w);
    const { data, error } = await to(sb.rpc("ride_request_set_legs", { p_request: id, p_out: out, p_return: ret, p_return_at: at }), 8000);
    if (!error && data && data.ok === true) { owLegsDrop(uid); return "ok"; }
    if (!error && data && data.ok === false) { owLegsDrop(uid); return "closed"; }
    if (definite(error)) { owLegsDrop(uid); return "bad"; }
  }
  return "pending";
}
// Legs read that tells "no return leg" (confirmed one-way) apart from "could not read".
export async function owGetLegsR(sb, id) {
  const { data, error } = await to(sb.rpc("ride_request_legs", { p_request: id }), 8000);
  return error ? { ok: false } : { ok: true, data: data || null };
}
