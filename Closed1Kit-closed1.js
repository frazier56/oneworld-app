// closed1 (21 Dec 2026): "Pick another driver" on a closed or missed request keeps the trip.
// It writes the request form's own 30-minute trip draft (sessionStorage "ow_ride_draft_<user id>") and opens the Drivers list.
// Picking a driver there opens the request form, which restores the draft on its own. Nothing is sent from here.
import { a as R, s as sb, W as tr, L as Link, y as route } from "./index-DpAwH6VP.js";
const h = R.createElement;
const NEEDS = ["large_pet", "small_pet", "luggage", "child_seat", "bike"];
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const hm = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
const legs = new Map();
/** read the return leg once, ahead of the tap; a failure just leaves the return out */
export function owPrefetchLegs(id) {
  if (!id || legs.has(id)) return;
  legs.set(id, null);
  Promise.race([Promise.resolve(sb.rpc("ride_request_legs", { p_request: id })), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 6000))])
    .then((x) => { if (x && !x.error && x.data && typeof x.data === "object") legs.set(id, x.data); else legs.delete(id); })
    .catch(() => legs.delete(id));
}
const place = (p) => (p && typeof p.label === "string" && p.label.trim() ? p : null);
const gg1 = (p, id, uid, cc) => {
  if (!p) return null;
  const lat = Number(p.lat), lng = Number(p.lng), c = String(p.country || cc || "").toUpperCase();
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !/^[A-Z]{2}$/.test(c)) return null;
  return { l: p.label.trim(), g: { id: "ride:" + id, lat, lng, country: c, scope: uid } };
};
export function owDraftFromRide(ride, uid) {
  if (!ride || !uid) return null;
  const pu = place(ride.pickup), dr = place(ride.dropoff);
  if (!pu || !dr) return null;
  const stops = (Array.isArray(ride.stops) ? ride.stops : []).map(place).filter(Boolean), cc = pu.country;
  const D = { since: Date.now(), pu: pu.label.trim(), st: stops.map((x) => x.label.trim()), dr: dr.label.trim(), md: "offer", of: null, dc: null, ak: {}, rt: false, lt: false, sm: true, nd: [], ot: "", cf: { t: "any", k: "any" } };
  D.gg = { pu: gg1(pu, ride.id + ":pu", uid, cc), st: stops.map((x, ix) => gg1(x, ride.id + ":s" + ix, uid, cc)), dr: gg1(dr, ride.id + ":dr", uid, cc) };
  let note = typeof ride.note === "string" ? ride.note : "";
  const m = /^\[needs: ([^\]]*)\]\n?([\s\S]*)$/.exec(note);
  if (m) {
    m[1].split(", ").forEach((x) => { const [k, v] = x.split("="); if (k === "other") { D.nd.push("other"); D.ot = v && v !== "?" ? v : ""; } else if (NEEDS.includes(k)) D.nd.push(k); });
    note = m[2];
  }
  D.no = note;
  if (["cooler", "warmer", "any"].includes(ride.comfort_temp)) D.cf.t = ride.comfort_temp;
  if (["yes", "no", "any"].includes(ride.comfort_talk)) D.cf.k = ride.comfort_talk;
  const at = Date.parse(ride.pickup_at || ""), cr = Date.parse(ride.created_at || "");
  // a reserved ride keeps its day and time; a ride-now request becomes "now" again
  if (Number.isFinite(at) && at > Date.now() + 15 * 60000 && !(Number.isFinite(cr) && at - cr <= 30 * 60000)) { const d = new Date(at); D.lt = true; D.dt = ymd(d); D.tm = hm(d); }
  const L = legs.get(ride.id), ra = L && L.return_at ? Date.parse(L.return_at) : NaN;
  if (L && L.return_amount != null && Number.isFinite(ra) && ra > Date.now()) {
    const r = new Date(ra); D.rt = true; D.rd = ymd(r); D.rk = hm(r); D.sm = D.rd === (D.dt || ymd(new Date()));
  }
  return D;
}
export function owKeepTrip(ride, uid) {
  try { const D = owDraftFromRide(ride, uid); if (D) sessionStorage.setItem("ow_ride_draft_" + uid, JSON.stringify(D)); } catch {}
}
/** the one button: keeps the trip, opens the Drivers list (no empty "Choose drivers" step in between) */
export function OwPickAnother({ ride, uid, lang, d, className, style }) {
  const id = ride && ride.id;
  R.useEffect(() => { id && owPrefetchLegs(id); }, [id]);
  return h(Link, {
    to: route("oneride", "/drivers"), "data-ow": d || "pick-another", onClick: () => owKeepTrip(ride, uid),
    className: className || "btn-primary mt-3 flex w-full items-center justify-center", style: style || { minHeight: 48 },
  }, tr(lang, "Pick another driver", "Elegir otro conductor"));
}
