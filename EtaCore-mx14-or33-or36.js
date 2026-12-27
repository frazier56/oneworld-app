// OneRide driver accept + ETA dial: plain-JS core (no React). eta2: rider wait rule + one counter price. Fails closed: if the server
// functions are missing (migration not applied) or dial is off, every view state is "off".
export const DIAL_MIN = 5, DIAL_MAX = 60, DIAL_STEP = 5, ON_MY_WAY_MIN = 5, AUTO_MAX_MIN = 10;
export const POLL_MS = 3000, CALL_TIMEOUT_MS = 8000;
export const REMIND_MIN = [60, 30, 10];

/** @typedef {{enabled:boolean,eta_status:string|null,eta_min:number|null,busy_tag:string|null,expires_at:string|null,state:string|null,ride_status:string|null,booked_driver_id:string|null,pickup_at:string|null,created_at:string|null,asap:boolean,window_ends:string|null,server_now:string,driver_secs:number,rider_secs:number}} MyOffer */
/** @typedef {{driver_id:string,eta_min:number,busy_tag:string|null,eta_status:string,expires_at:string|null,amount:number|null}} RiderOffer */

// ---- dial math (5..60 step 5, wraps 60 -> 5 and 5 -> 60) ----
export function snap(v) {
  let n = Math.round(Number(v) / DIAL_STEP) * DIAL_STEP;
  if (!Number.isFinite(n)) return DIAL_MIN;
  return Math.min(DIAL_MAX, Math.max(DIAL_MIN, n));
}
export function stepDial(v, dir) {
  const n = snap(v) + (dir > 0 ? DIAL_STEP : -DIAL_STEP);
  if (n > DIAL_MAX) return DIAL_MIN;
  if (n < DIAL_MIN) return DIAL_MAX;
  return n;
}
/** typed text -> snapped minutes or null if not a usable number */
export function parseTyped(s) {
  const t = String(s == null ? "" : s).trim();
  if (!/^\d{1,3}$/.test(t)) return null;
  const n = Number(t);
  if (n < 1 || n > 120) return null;
  return snap(n);
}
/** angle in degrees clockwise from 12 o'clock -> minutes (5..60) */
export function angleToMin(deg) {
  const d = ((deg % 360) + 360) % 360;
  const v = Math.round((d / 360) * 12) * DIAL_STEP; // 0..60
  return v === 0 ? DIAL_MAX : v;
}
export const minToAngle = (m) => ((snap(m) % 60) / 60) * 360;
export const autoBooks = (m, autoMax = AUTO_MAX_MIN) => snap(m) <= autoMax;

// ---- clock: trust server_now, not the phone clock ----
export function makeClock(serverNowIso, localNow = Date.now()) {
  const s = Date.parse(serverNowIso);
  const off = Number.isFinite(s) ? s - localNow : 0;
  return { offset: off, now: (local = Date.now()) => local + off };
}
export function secsLeft(expiresIso, clock, local = Date.now()) {
  const e = Date.parse(expiresIso || "");
  if (!Number.isFinite(e)) return null;
  return Math.max(0, Math.ceil((e - clock.now(local)) / 1000));
}
export function fmtMMSS(secs) {
  const s = Math.max(0, Math.floor(secs || 0));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// ---- RPC client ----
const MISSING = new Set(["PGRST202", "42883", "404", "PGRST301x"]);
export function classifyErr(e) {
  const code = String((e && (e.code || e.status)) || "");
  const msg = String((e && e.message) || e || "");
  if (MISSING.has(code) || /could not find the function|does not exist/i.test(msg)) return "missing";
  if (code === "OW503" || code === "503" || /503|unavailable/i.test(code + msg)) return "unavailable";
  if (code === "42501") return "signin";
  if (/timeout/i.test(msg)) return "timeout";
  if (/driver_terms_required/i.test(msg)) return "terms";
  if (/payout_account_required/i.test(msg)) return "payout";
  if (/driver_not_ready|driver cannot take the ride now/i.test(msg + " " + String((e && e.details) || ""))) return "notready";
  if (/expired|vencid/i.test(msg)) return "expired";
  if (/no longer open|not open/i.test(msg)) return "closed";
  if (/offer closed/i.test(msg)) return "closed";
  if (/dial off/i.test(msg)) return "off";
  if (code === "55000") return "closed";
  return "other";
}
function withTimeout(p, ms) {
  let t;
  const to = new Promise((_, rej) => { t = setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "TIMEOUT" })), ms); });
  return Promise.race([Promise.resolve(p), to]).finally(() => clearTimeout(t));
}
/** env = { rpc(name,args)->Promise<{data,error}>, now?, timeoutMs? } */
export function makeEtaClient(env) {
  const timeoutMs = env.timeoutMs || CALL_TIMEOUT_MS;
  const inflight = new Map();
  async function call(name, args) {
    try {
      const r = await withTimeout(env.rpc(name, args), timeoutMs);
      if (!r) return { ok: false, kind: "other" };
      if (r.error) return { ok: false, kind: classifyErr(r.error), error: r.error };
      return { ok: true, data: r.data };
    } catch (e) {
      return { ok: false, kind: classifyErr(e), error: e };
    }
  }
  // single-flight: a double tap reuses the same promise (and the server call is idempotent anyway)
  function once(key, fn) {
    if (inflight.has(key)) return inflight.get(key);
    const p = fn().finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }
  // ---- mx11 (ETA1, Max's MX10 note): the arrival-time answer and the busy decline carry an id and the number the
  // driver's screen read with the offer. One id per answer. It is finished only by a result or by a known refusal
  // from the server. A timeout, a lost connection or any other error may have come AFTER the answer was written:
  // the id and its number are kept, and the same answer goes out again exactly as before (the server applies it once).
  // mx12 (Max, MX11 note): an answer whose result is not known stays on this list with its id, its number and what it
  // carried. While one is on the list for a ride (arrival-time answer or busy decline, whatever it carried), the old
  // unversioned call is never used for that ride: a missing number or a missing call says nothing about what the
  // earlier answer did. An answer leaves the list only by its own result, by a known refusal of that answer, or when
  // a later answer for the same ride goes through for the first time (the record then stands past the number every
  // earlier one was sent with, so each has either been applied already or can never be).
  // mx13 (Max, MX12 hold): that list is ONE list shared by every place that answers a ride in this browser session
  // (this card, the request page, the driver card): a plain object on the page,
  //   ride -> id -> { d: driver or null, a: action, p: what it carried, v: the number it was sent with }.
  // Another driver's entries do not count; an entry or a caller that does not know its driver counts for everyone.
  // pend below only remembers this card's own ids and numbers so the same answer can go out again exactly as before.
  const pend = new Map(); // key (kind:ride:driver:what it carried) -> { req, d, id, v }
  const reg = () => globalThis.__owUnf || (globalThis.__owUnf = {});
  const same = (e, d) => e.d == null || d == null || e.d === d;
  const tidy = (req) => { const r = reg()[req]; if (r && !Object.keys(r).length) delete reg()[req]; };
  const mark = (req, id, e) => { (reg()[req] || (reg()[req] = {}))[id] = e; };
  const unmark = (req, id) => { const r = reg()[req]; if (r) { delete r[id]; tidy(req); } };
  const openFor = (req, d, notId) => { const r = reg()[req]; if (r) for (const k in r) if (k !== notId && same(r[k], d)) return true; return false; };
  // mx14 (Max, MX13 hold): a first-time result that names the record's number V finishes the driver's other answers
  // for the ride whose own number is LESS than V (the record stands past them). Answers sent at V or above may still
  // be applied and stay; with no number in the result nothing else comes off. Same rule here and on the shared list.
  // Taking another answer off needs the SAME driver on both (or no driver known on both); an unknown driver blocks for
  // everyone but never clears a known driver's answer, nor the other way round.
  const below = (e, V) => Number.isInteger(e.v) && e.v < V;
  const closeBelow = (req, d, V) => { if (!Number.isInteger(V)) return; const r = reg()[req]; if (r) { for (const k in r) if (r[k].d === d && below(r[k], V)) delete r[k]; tidy(req); } for (const [k, o] of Array.from(pend)) if (o.req === req && o.d === d && below(o, V)) pend.delete(k); };
  const REFUSED = /^(55000|22023|42501|02000|OW410|P0001|23\d{3})$/;
  const opId = () => {
    const c = globalThis.crypto;
    if (c && c.randomUUID) return c.randomUUID();
    const b = new Uint8Array(16);
    if (c && c.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const x = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
    return x.slice(0, 8) + "-" + x.slice(8, 12) + "-" + x.slice(12, 16) + "-" + x.slice(16, 20) + "-" + x.slice(20);
  };
  async function versioned(req, who, kind, sig, v, name, args, okSet, fits, legacy) {
    const d = who == null || who === "" ? null : String(who), key = kind + ":" + req + ":" + (d || "") + ":" + sig;
    // the offer read carried no number (a server before ETA1): the unversioned call, as before, but never while an
    // earlier answer for this ride is unfinished
    if (v === undefined || v === null) return openFor(req, d) ? { ok: false, kind: "unsure" } : legacy();
    if (!Number.isInteger(v)) return { ok: false, kind: "unsure" };
    // the same answer keeps its id and the number it was first sent with (never moved to a newer one); another answer is a new tap
    const was = pend.has(key), op = pend.get(key) || { req, d, id: opId(), v };
    pend.set(key, op);
    // on the shared list before it is sent: its result is not known until the server says otherwise
    mark(req, op.id, { d, a: kind, p: sig, v: op.v });
    const r = await call(name, { ...args, p_expect: op.v, p_op: op.id });
    if (!r.ok) {
      const code = String((r.error && r.error.code) || "");
      if (code === "PGRST202") {
        // the call is not there: THIS copy did not run. That proves nothing about an earlier copy of it or about
        // another unfinished answer for the ride, so the old call is used only when there is neither.
        if (!was) { pend.delete(key); unmark(req, op.id); }
        return was || openFor(req, d) ? { ok: false, kind: "unsure", error: r.error } : legacy();
      }
      if (REFUSED.test(code)) {
        pend.delete(key); unmark(req, op.id);
        return /answer out of date/i.test(String((r.error && r.error.message) || "")) ? { ok: false, kind: "stale", error: r.error } : r;
      }
      return { ok: false, kind: "unsure", error: r.error };
    }
    if (!r.data || !okSet.includes(r.data.result)) return { ok: false, kind: "unsure" };
    // a result finishes its own answer; a first-time result also finishes the ones sent with a lower number (see closeBelow)
    pend.delete(key); unmark(req, op.id);
    if (!r.data.replay) closeBelow(req, d, r.data.v);
    // a repeat that no longer matches where the record stands: the screen must be read again
    if (r.data.replay && !fits(r.data)) return { ok: false, kind: "stale" };
    return r;
  }
  return {
    myOffer: (req) => call("ride_eta_my_offer", { p_request: req }),
    offers: (req) => call("ride_eta_offers", { p_request: req }),
    sendEta: (req, min, tag, amount, v, who) => once("eta:" + req, () => {
      const m = snap(min), t = tag || null, a = amount == null ? null : Number(amount);
      const args = { p_request: req, p_eta_min: m, p_tag: t, p_amount: a };
      return versioned(req, who, "eta", m + "|" + (t || "") + "|" + (a == null ? "" : a), v, "ride_driver_answer_eta2", args, ["booked", "pending"],
        (d) => (d.result === "booked" ? d.state === "won" : d.state === "won" || d.eta_status === "pending" || d.eta_status === "approved" || d.eta_status === "auto"),
        () => call("ride_driver_answer_eta", args));
    }),
    // the busy decline from the quick replies: the same decline the page sends, with its id and number
    busy: (req, v, who) => once("busy:" + req, () => {
      const args = { p_request: req, p_action: "decline", p_amount: null, p_text: "busy" };
      return versioned(req, who, "busy", "busy", v, "ride_driver_respond2", args, ["declined"], (d) => d.state === "declined", () => call("ride_driver_respond", args));
    }),
    pending: () => pend.size,
    unfinished: (req, who) => openFor(req, who == null || who === "" ? null : String(who)),
    decide: (req, driver, accept) => once("dec:" + req + ":" + driver, () => call("ride_rider_eta_decide", { p_request: req, p_driver: driver, p_accept: !!accept })),
    inflight: () => inflight.size,
  };
}

// ---- view-state reducers (pure) ----
/** Driver view: off | accept | dial | waiting | booked | declined | expired | closed | scheduled */
export function driverView(o, amountKnown, local = Date.now()) {
  if (!o || o.enabled !== true) return "off";
  const st = o.eta_status, rs = o.ride_status;
  if (st === "auto" || st === "approved") return "booked";
  if (st === "declined") return "declined";
  if (st === "expired") return "expired";
  if (st === "closed") return "closed";
  if (rs && rs !== "open") return st === "pending" ? "closed" : "off"; // ordinary booked/cancelled rides keep the old card
  if (o.asap === false) return "scheduled";
  if (st === "pending") {
    const left = secsLeft(o.expires_at, makeClock(o.server_now, local), local);
    return left === 0 ? "expired" : "waiting";
  }
  return amountKnown ? "accept" : "off";
}
/** Rider view: pending offers sorted soonest-ETA first, expired ones dropped client-side */
export function riderPending(d, local = Date.now()) {
  if (!d || d.enabled !== true || !Array.isArray(d.offers)) return [];
  if (d.ride_status && d.ride_status !== "open") return [];
  const clock = makeClock(d.server_now, local);
  return d.offers
    .filter((x) => x && x.eta_status === "pending" && (secsLeft(x.expires_at, clock, local) || 0) > 0)
    .sort((a, b) => a.eta_min - b.eta_min || String(a.expires_at).localeCompare(String(b.expires_at)));
}

// ---- generation-token poller: late/stale reads never overwrite newer state ----
export function makePoller(fetchFn, onData, { ms = POLL_MS, visible = () => true, setT = setTimeout, clearT = clearTimeout } = {}) {
  let gen = 0, timer = null, stopped = false, running = false;
  async function tick() {
    if (stopped) return;
    if (!visible()) { schedule(); return; }
    const my = ++gen; running = true;
    let r;
    try { r = await fetchFn(); } catch (e) { r = { ok: false, kind: "other" }; }
    running = false;
    if (stopped || my !== gen) return; // a newer read started (or stopped): drop this one
    onData(r);
    schedule();
  }
  function schedule() { clearT(timer); if (!stopped) timer = setT(tick, ms); }
  return {
    start() { stopped = false; clearT(timer); tick(); },
    refresh() { clearT(timer); tick(); },
    stop() { stopped = true; gen++; clearT(timer); },
    gen: () => gen,
  };
}

// ---- scheduled rides: arrive 5 min early, in-app reminders (push stays inert) ----
export const ARRIVE_EARLY_MIN = 5, WINDOW_MIN = 10;
export function leaveNowAt(pickupMs, driveMin) {
  return pickupMs - (Math.max(0, Number(driveMin) || 0) + ARRIVE_EARLY_MIN) * 60000;
}
/** returns reminder keys now due (not yet fired), in order */
export function dueReminders(pickupIso, nowMs, fired, driveMin = 0) {
  const p = Date.parse(pickupIso || "");
  if (!Number.isFinite(p) || nowMs > p + WINDOW_MIN * 60000) return [];
  const out = [];
  for (const m of REMIND_MIN) {
    const k = "r" + m;
    if (nowMs >= p - m * 60000 && !fired.has(k)) out.push(k);
  }
  const lk = "leave";
  if (nowMs >= leaveNowAt(p, driveMin) && !fired.has(lk)) out.push(lk);
  // only the most urgent one is shown; older ones are marked fired so they never stack
  return out.length ? [out[out.length - 1]] : [];
}
export function makeFiredStore(storage, reqId) {
  const key = "ow_eta_rem_" + reqId;
  let mem = new Set();
  try { const raw = storage && storage.getItem(key); if (raw) mem = new Set(JSON.parse(raw)); } catch (e) {}
  return {
    has: (k) => mem.has(k),
    add: (k) => { mem.add(k); try { storage && storage.setItem(key, JSON.stringify([...mem])); } catch (e) {} },
    all: () => mem,
  };
}
/** Push is inert until Lee adds the web-push secrets and flips this on. */
export function pushHook(env, payload) {
  if (!env || env.pushOn !== true || typeof env.push !== "function") return false;
  try { env.push(payload); return true; } catch (e) { return false; }
}

// ---- eta2: pickup distance estimate, the rider's wait rule, counter price ----
export const ROAD_FACTOR = 1.35, CITY_KMH = 22, PAD_MIN = 2;
const okLL = (p) => !!p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
/** straight-line km between two {lat,lng}; null if either is unusable */
export function haversineKm(a, b) {
  if (!okLL(a) || !okLL(b)) return null;
  const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** estimate of the drive to the pickup: {km, min, dial} or null. An estimate, never shown as exact. */
export function pickupEstimate(driverLL, pickupLL) {
  const d = haversineKm(driverLL, pickupLL);
  if (d == null || d > 300) return null;
  const km = d * ROAD_FACTOR, min = Math.max(1, Math.round((km / CITY_KMH) * 60 + PAD_MIN));
  return { km: Math.round(km * 10) / 10, min, dial: Math.min(DIAL_MAX, Math.max(DIAL_MIN, Math.ceil(min / DIAL_STEP) * DIAL_STEP)) };
}
/** true when the rider's "Longest wait" allows this ETA (null/undefined wait = no limit) */
export const withinWait = (min, maxWait) => maxWait == null || snap(min) <= Number(maxWait);
/** the driver's typed counter price: {ok, amount, changed} against the ride price (within 50 percent) */
export function counterCheck(typed, base) {
  const t = String(typed == null ? "" : typed).replace(/[^0-9.]/g, "");
  if (t === "") return { ok: true, amount: null, changed: false };
  const n = Number(t), b = Number(base);
  if (!Number.isFinite(n) || n <= 0) return { ok: false, amount: null, changed: false };
  if (!Number.isFinite(b) || b <= 0) return { ok: true, amount: n, changed: false };
  if (Math.round(n * 100) === Math.round(b * 100)) return { ok: true, amount: null, changed: false };
  if (n < b * 0.5 || n > b * 1.5) return { ok: false, amount: n, changed: true };
  return { ok: true, amount: n, changed: true };
}
/** what happens when the driver sends: "book" (accepted at once) or "ask" (rider has 2 minutes) */
export const sendOutcome = (min, maxWait, changed) => (!changed && withinWait(min, maxWait) ? "book" : "ask");
/** rider: offers the server closed in the last minutes (no answer in time, or declined) */
export function riderClosed(d) {
  if (!d || d.enabled !== true || !Array.isArray(d.closed)) return [];
  if (d.ride_status && d.ride_status !== "open") return [];
  return d.closed.filter((x) => x && x.driver_id).map((x) => ({ driver_id: x.driver_id, why: x.eta_status === "declined" ? "declined" : "expired", eta_min: x.eta_min }));
}
