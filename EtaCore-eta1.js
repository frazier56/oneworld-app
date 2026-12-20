// OneRide driver accept + ETA dial: plain-JS core (no React). Fails closed: if the server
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
  return {
    myOffer: (req) => call("ride_eta_my_offer", { p_request: req }),
    offers: (req) => call("ride_eta_offers", { p_request: req }),
    sendEta: (req, min, tag) => once("eta:" + req, () => call("ride_driver_offer_eta", { p_request: req, p_eta_min: snap(min), p_tag: tag || null })),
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
