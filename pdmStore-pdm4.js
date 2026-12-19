// Pick-your-driver: transient selection + durable operation identity + the Reserve call.
// Flag default OFF. Nothing here runs unless the map flag (pdmFlag-pdm2) is on AND a selection exists.
//
// WEB4: unresolved operations are never cleared by age, read failure or bad data.
// Four separate things (WEB3: adds a verified preferred-flow INTENT) (Max, PICKDRIVER-WEB1 hold item 3):
//  1. SELECTION  sessionStorage "ow-pdm-sel:<uid>"  {u, ref, until, name, cls, lux}  expires with the search (<= 90 s).
//  2. OPERATION  localStorage  "ow-pdm-op:<uid>"    {op, fp, at}   a random id plus a one-way fingerprint of the draft.
//                It never holds the ref, the destination or the note. Lives 24 h so a lost reply can be replayed.
//  3. DRAFT      the ordinary Request form's own draft. This module never writes it.
import { s as sb } from "./index-DpAwH6VP.js";

export const PDM_DEFAULT_MS = 90000; // server ref default life; used when the server sent no shows_until

const SEL = (u) => "ow-pdm-sel:" + u;
const OPK = (u) => "ow-pdm-op:" + u;
const INK = (u) => "ow-pdm-intent:" + u;
const note = () => {
  try {
    window.dispatchEvent(new Event("ow-pdm-sel"));
  } catch {}
};
const ms = (v) => {
  const n = typeof v === "number" ? v : Date.parse(v);
  return Number.isFinite(n) ? n : NaN;
};

// earliest authoritative deadline. Any missing or bad value is ignored, but there is ALWAYS a deadline.
export const pdmUntil = (loadedAt, ...vals) => {
  let u = (Number.isFinite(loadedAt) ? loadedAt : Date.now()) + PDM_DEFAULT_MS;
  for (const v of vals) {
    const n = ms(v);
    if (Number.isFinite(n) && n < u) u = n;
  }
  return u;
};

export function pdmSelWrite(uid, s) {
  if (!uid || !s || !s.ref) return false;
  const v = { u: uid, ref: String(s.ref), until: Number(s.until) || 0, name: String(s.name || "").slice(0, 60), cls: String(s.cls || "regular"), lux: !!s.lux };
  try {
    sessionStorage.setItem(SEL(uid), JSON.stringify(v));
    // WEB3: read back. A silently dropped write must not report success.
    const b = JSON.parse(sessionStorage.getItem(SEL(uid)) || "null");
    if (!b || b.u !== uid || b.ref !== v.ref || b.until !== v.until || b.cls !== v.cls || b.lux !== v.lux) return false;
    note();
    return true;
  } catch {
    return false;
  }
}
// raw read, may be expired. Wrong account or bad shape reads as null and is removed.
export function pdmSelPeek(uid) {
  if (!uid) return null;
  try {
    const v = JSON.parse(sessionStorage.getItem(SEL(uid)) || "null");
    if (!v || v.u !== uid || typeof v.ref !== "string" || !Number.isFinite(v.until)) {
      v && sessionStorage.removeItem(SEL(uid));
      return null;
    }
    return v;
  } catch {
    return null;
  }
}
export function pdmSelClear(uid) {
  try {
    sessionStorage.removeItem(SEL(uid));
  } catch {}
  note();
}

// ---- preferred-flow INTENT (WEB3). Written and read back BEFORE the map navigates to Request.
// While it exists and no live selection does, Request shows the recoverable selection notice and refuses an ordinary create.
// It is cleared only by an explicit choice ("Choose from the list", Cancel) or by a confirmed outcome. Never by expiry.
export function pdmIntentWrite(uid, name) {
  if (!uid) return false;
  const v = { u: uid, at: Date.now(), name: String(name || "").slice(0, 60) };
  try {
    sessionStorage.setItem(INK(uid), JSON.stringify(v));
    const b = JSON.parse(sessionStorage.getItem(INK(uid)) || "null");
    return !!(b && b.u === uid && b.at === v.at);
  } catch {
    return false;
  }
}
export function pdmIntentPeek(uid) {
  if (!uid) return null;
  try {
    const v = JSON.parse(sessionStorage.getItem(INK(uid)) || "null");
    return v && v.u === uid ? v : null;
  } catch {
    return null;
  }
}
export function pdmIntentClear(uid) {
  try {
    sessionStorage.removeItem(INK(uid));
  } catch {}
  note();
}
// ---- one-way fingerprint (cyrb53). Not security, only change detection. ----
const h53 = (str) => {
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};
const pt = (p) => (p ? [String(p.label || "").trim(), p.lat == null ? null : Number(p.lat), p.lng == null ? null : Number(p.lng)] : null);
export const pdmFingerprint = (ref, d, cls, lux) =>
  h53(JSON.stringify([ref, pt(d.pickup), (d.stops || []).map(pt), pt(d.dropoff), d.pickupAt instanceof Date ? d.pickupAt.toISOString() : String(d.pickupAt), String(d.note || "").trim(), d.mode, d.mode === "offer" && d.offer != null ? Number(d.offer) : null, d.currency, String(d.text || "").trim(), cls, !!lux]));

// ---- OPERATION record (WEB4) ----
// {v:3, op, fp, at, ref, body}  body = the EXACT rpc arguments of the first dispatch (immutable binding, replayed verbatim).
// Written to localStorage and read back BEFORE any create call. Kept until a CONCLUSIVE outcome: created (receipt or reply) or a
// definite server refusal, or an explicit user reconciliation (pdmDiscard). NEVER cleared by age, read failure or bad data (WEB4).
const RETAIN = 14 * 864e5; // the server keeps receipts this long; beyond it a replay could duplicate, so it is never automatic
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mem = new Map(); // uid -> record written/seen on THIS page: protects against a silent or throwing storage read
const done = new Set(); // op ids concluded on this page whose storage removal failed
function opRead(uid) {
  // -> {rec, beyond?} | {rec:null} (truly absent) | {unavailable:true} | {malformed:true}
  const m = mem.get(uid) || null;
  let raw;
  try {
    raw = localStorage.getItem(OPK(uid));
  } catch {
    return m ? { rec: m, beyond: Date.now() - m.at > RETAIN } : { unavailable: true };
  }
  if (raw == null) return m ? { rec: m, beyond: Date.now() - m.at > RETAIN } : { rec: null };
  try {
    const v = JSON.parse(raw);
    if (v && v.v === 3 && typeof v.op === "string" && v.body && typeof v.fp === "string" && Number.isFinite(v.at)) {
      if (done.has(v.op)) return { rec: null };
      mem.set(uid, v);
      return { rec: v, beyond: Date.now() - v.at > RETAIN };
    }
  } catch {}
  return m ? { rec: m, beyond: Date.now() - m.at > RETAIN } : { malformed: true };
}
// truthy while anything unresolved (or unreadable) exists for this account. Callers only need the truthiness.
export function pdmPending(uid) {
  if (!uid) return null;
  const r = opRead(uid);
  if (r.unavailable) return { unreadable: "storage" };
  if (r.malformed) return { unreadable: "recovery" };
  return r.rec || null;
}
// true only for a case that needs the person to reconcile by hand: unreadable record, or older than the receipt retention.
export function pdmNeedsReconcile(uid) {
  if (!uid) return false;
  const r = opRead(uid);
  return !!(r.malformed || (r.rec && r.beyond));
}
function opWrite(uid, rec) {
  try {
    localStorage.setItem(OPK(uid), JSON.stringify(rec));
    const b = JSON.parse(localStorage.getItem(OPK(uid)) || "null");
    if (!!(b && b.op === rec.op && b.fp === rec.fp && same(b.body, rec.body))) {
      mem.set(uid, rec);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
// conclusive outcome only. If the removal fails the op is remembered as done for this page.
export function pdmOpClear(uid) {
  const m = mem.get(uid);
  mem.delete(uid);
  let ok = true;
  try {
    localStorage.removeItem(OPK(uid));
    ok = localStorage.getItem(OPK(uid)) == null;
  } catch {
    ok = false;
  }
  if (!ok && m) done.add(m.op);
  return ok;
}
// explicit reconciliation by the person (after they checked their rides). Only for the reconcile cases.
export function pdmDiscard(uid) {
  if (!uid || !pdmNeedsReconcile(uid)) return false;
  const m = mem.get(uid);
  mem.delete(uid);
  try {
    localStorage.removeItem(OPK(uid));
    return localStorage.getItem(OPK(uid)) == null;
  } catch {
    if (m) done.add(m.op);
    return false;
  }
}

const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const REASON = {
  driver_unavailable: "gone",
  pickup_changed: "moved",
  selection_used: "used",
  op_conflict: "conflict",
  class_changed: "class",
  class_unsupported: "class",
  disabled: "disabled",
  bad_input: "bad",
  not_found: "expired",
  expired: "expired",
  ref_expired: "expired",
  invalid_ref: "expired",
};
const fail = (why) => Object.assign(new Error("pdm:" + why), { owPdm: why, code: "PDM01" });
const pend = (why) => Object.assign(new Error("pdm:pending"), { owPdmPending: why || "pending", code: "PDMPEND" });
const isoAt = (v) => (v instanceof Date ? v.toISOString() : v);

// One create dispatch with a stored binding. Returns {id} on confirmed success.
// Throws fail(why) for a DEFINITE refusal (record already cleared), pend() or the raw error for an UNKNOWN outcome (record kept).
async function dispatch(uid, rec) {
  const body = rec.body;
  let r = await sb.rpc("ride_request_create_preferred", body);
  if (r && r.error && (r.error.code === "PGRST202" || /p_class|p_luxury|Could not find the function/.test(String(r.error.message || "")))) {
    if ((body.p_class || "regular") !== "regular" || body.p_luxury) {
      pdmOpClear(uid);
      throw fail("class");
    }
    const { p_class, p_luxury, ...rest } = body;
    r = await sb.rpc("ride_request_create_preferred", rest);
  }
  if (r && r.error) {
    const c = String(r.error.code || "");
    if (c === "OW503") {
      pdmOpClear(uid);
      throw fail("disabled");
    }
    if (c === "OW429") {
      const e = new Error("rate");
      e.code = "OW429";
      throw e; // refused and rolled back by the server; same op stays valid
    }
    if (/^OW/.test(c) || c === "42501" || c === "22023") {
      // the server raised and rolled back (ordinary refusals): definite non-commit. Record cleared; the raw error keeps its ordinary wording.
      pdmOpClear(uid);
      throw Object.assign(r.error, { owDef: true });
    }
    throw r.error; // unknown outcome: keep op + binding
  }
  const o = first(r && r.data);
  if (o && o.ok && o.request_id) {
    pdmOpClear(uid);
    return { id: o.request_id };
  }
  const why = REASON[o && o.reason];
  if (why) {
    pdmOpClear(uid);
    throw fail(why);
  }
  throw Object.assign(new Error("pdm:unknown"), { code: "PDMUNK" }); // not a definite refusal: keep op, allow replay
}

// Resolve an unresolved operation through the server receipt contract (ride_request_op_receipt), then by replaying the
// ORIGINAL binding (the server answers a completed op first, locks per (rider, op), and rolls everything back otherwise).
// -> {state:"created", id} | {state:"clear"} (definite non-commit, record removed)   throws pend() while inconclusive.
export async function pdmResolve(uid, opt) {
  const r = opRead(uid);
  if (r.unavailable) throw pend("storage"); // cannot see the record: keep it, send nothing
  if (r.malformed) throw pend("recovery"); // keep the original, never replace silently
  const rec = r.rec;
  if (!rec) return { state: "clear" };
  let rc;
  try {
    rc = await sb.rpc("ride_request_op_receipt", { p_op: rec.op });
  } catch {
    throw pend("lookup");
  }
  if (rc && rc.error) throw pend("lookup");
  const d = first(rc && rc.data);
  if (d && d.outcome === "created" && d.request_id) {
    pdmOpClear(uid);
    return { state: "created", id: d.request_id };
  }
  if (!d || d.outcome !== "none") throw pend("lookup"); // unknown shape is not an answer
  if (opt && opt.replay === false) return { state: "pending" }; // look-only (screen entry): never sends anything
  if (r.beyond) throw pend("reconcile"); // older than the server keeps receipts: no automatic replay, the person reconciles
  // "none" can also mean "still in flight": replay the original binding; the server serialises per (rider, op).
  try {
    const x = await dispatch(uid, rec);
    return { state: "created", id: x.id };
  } catch (e) {
    if (e && (e.owPdm || e.owDef)) return { state: "clear" }; // definite refusal, record already cleared
    throw pend("replay");
  }
}

// d = the same object the ordinary form hands to its own create call.
// Resolves to the new request id. Throws: Error.owPdm (DEFINITE refusal, draft kept), Error.owPdmPending (an earlier operation is
// still unresolved or storage could not hold the binding: NOTHING was sent for this draft), or the raw transport error (unknown outcome).
const inflight = new Map();
export function pdmReserve(uid, sel, d, cls, lux) {
  // double tap / two callers at once: one operation, one dispatch, both callers get the same outcome
  if (inflight.has(uid)) return inflight.get(uid);
  const p = reserve(uid, sel, d, cls, lux).finally(() => inflight.delete(uid));
  inflight.set(uid, p);
  return p;
}
async function reserve(uid, sel, d, cls, lux) {
  const cur = opRead(uid);
  if (cur.unavailable) throw pend("storage"); // WEB4: cannot tell whether an earlier op exists: send nothing, keep everything
  if (cur.malformed) throw pend("recovery"); // WEB4: preserve the unreadable record, never replace it silently
  let rec = cur.rec || null;
  if (!rec && !sel) throw fail("expired");
  if (!rec && Date.now() >= sel.until) {
    pdmSelClear(uid);
    throw fail("expired");
  }
  const fp = sel ? pdmFingerprint(sel.ref, d, cls, lux) : null;
  if (rec && (!sel || rec.fp !== fp || cur.beyond)) {
    // an earlier operation is unresolved and this is not the same request (or too old to replay): resolve it FIRST.
    const x = await pdmResolve(uid);
    if (x.state === "created") return x.id; // the earlier request exists: open it, send nothing new
    rec = null;
    if (!sel || Date.now() >= sel.until) {
      pdmSelClear(uid);
      throw fail("expired");
    }
  }
  if (!rec) {
    const body = {
      p_op: crypto.randomUUID(),
      p_ref: sel.ref,
      p_pickup: d.pickup,
      p_stops: d.stops || [],
      p_dropoff: d.dropoff,
      p_pickup_at: isoAt(d.pickupAt),
      p_note: d.note,
      p_price_mode: d.mode,
      p_offer: d.mode === "offer" ? d.offer : null,
      p_currency: d.currency,
      p_text: d.text == null ? null : d.text,
      p_class: cls || "regular",
      p_luxury: !!lux,
    };
    rec = { v: 3, op: body.p_op, fp, at: Date.now(), ref: sel.ref, body };
    if (!opWrite(uid, rec)) {
      mem.delete(uid);
      try {
        const cur2 = JSON.parse(localStorage.getItem(OPK(uid)) || "null");
        if (cur2 && cur2.op === rec.op) localStorage.removeItem(OPK(uid)); // only our own failed partial write
      } catch {}
      throw pend("storage"); // nothing sent
    }
  }
  const x = await dispatch(uid, rec);
  pdmSelClear(uid);
  pdmIntentClear(uid);
  return x.id;
}
