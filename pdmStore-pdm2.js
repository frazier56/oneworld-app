// Pick-your-driver: transient selection + durable operation identity + the Reserve call.
// Flag default OFF. Nothing here runs unless the map flag (pdmFlag-pdm2) is on AND a selection exists.
//
// Three separate things, three separate stores (Max, PICKDRIVER-WEB1 hold item 3):
//  1. SELECTION  sessionStorage "ow-pdm-sel:<uid>"  {u, ref, until, name, cls, lux}  expires with the search (<= 90 s).
//  2. OPERATION  localStorage  "ow-pdm-op:<uid>"    {op, fp, at}   a random id plus a one-way fingerprint of the draft.
//                It never holds the ref, the destination or the note. Lives 24 h so a lost reply can be replayed.
//  3. DRAFT      the ordinary Request form's own draft. This module never writes it.
import { s as sb } from "./index-DpAwH6VP.js";

export const PDM_DEFAULT_MS = 90000; // server ref default life; used when the server sent no shows_until

const SEL = (u) => "ow-pdm-sel:" + u;
const OPK = (u) => "ow-pdm-op:" + u;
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
  try {
    sessionStorage.setItem(SEL(uid), JSON.stringify({ u: uid, ref: String(s.ref), until: Number(s.until) || 0, name: String(s.name || "").slice(0, 60), cls: String(s.cls || "regular"), lux: !!s.lux }));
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

function opGet(uid, fp) {
  try {
    const v = JSON.parse(localStorage.getItem(OPK(uid)) || "null");
    if (v && v.fp === fp && typeof v.op === "string" && Date.now() - v.at < 864e5) return v;
  } catch {}
  return null;
}
function opSet(uid, fp) {
  const v = { op: crypto.randomUUID(), fp, at: Date.now() };
  try {
    localStorage.setItem(OPK(uid), JSON.stringify(v));
  } catch {}
  return v;
}
export function pdmOpClear(uid) {
  try {
    localStorage.removeItem(OPK(uid));
  } catch {}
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

// d = the same object the ordinary form hands to its own create call.
// Resolves to the new request id. Throws an Error with .owPdm for a DEFINITE refusal (draft kept, selection dropped),
// or the raw transport/RPC error for an UNKNOWN outcome (operation id kept so the same op can be replayed).
export async function pdmReserve(uid, sel, d, cls, lux) {
  if (!sel || Date.now() >= sel.until) {
    pdmSelClear(uid);
    pdmOpClear(uid);
    throw fail("expired");
  }
  const fp = pdmFingerprint(sel.ref, d, cls, lux);
  const op = opGet(uid, fp) || opSet(uid, fp);
  const body = {
    p_op: op.op,
    p_ref: sel.ref,
    p_pickup: d.pickup,
    p_stops: d.stops || [],
    p_dropoff: d.dropoff,
    p_pickup_at: d.pickupAt instanceof Date ? d.pickupAt.toISOString() : d.pickupAt,
    p_note: d.note,
    p_price_mode: d.mode,
    p_offer: d.mode === "offer" ? d.offer : null,
    p_currency: d.currency,
    p_text: d.text == null ? null : d.text,
    p_class: cls || "regular",
    p_luxury: !!lux,
  };
  let r = await sb.rpc("ride_request_create_preferred", body);
  if (r && r.error && (r.error.code === "PGRST202" || /p_class|p_luxury|Could not find the function/.test(String(r.error.message || "")))) {
    if ((cls || "regular") !== "regular" || lux) throw fail("class");
    const { p_class, p_luxury, ...rest } = body;
    r = await sb.rpc("ride_request_create_preferred", rest);
  }
  if (r && r.error) {
    const c = String(r.error.code || "");
    if (c === "OW503") {
      pdmSelClear(uid);
      pdmOpClear(uid);
      throw fail("disabled");
    }
    if (c === "OW429") {
      const e = new Error("rate");
      e.code = "OW429";
      throw e; // the ordinary form already words this one
    }
    throw r.error; // unknown outcome: keep op + selection
  }
  const o = first(r && r.data);
  if (o && o.ok && o.request_id) {
    pdmSelClear(uid);
    pdmOpClear(uid);
    return o.request_id;
  }
  const why = REASON[o && o.reason];
  if (why) {
    pdmSelClear(uid);
    pdmOpClear(uid);
    throw fail(why);
  }
  throw Object.assign(new Error("pdm:unknown"), { code: "PDMUNK" }); // not a definite refusal: keep op, allow replay
}
