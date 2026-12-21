// pax2 (21 Dec 2026): on a ride booked for someone else, the passenger is named where people look first.
// Supersedes Pax-pax1.js. One read per ride through ride_request_passenger_for (the server decides who may see
// the name and the phone); answers are shared between the top card, the low card, list rows and Messages cards.
// Best-effort: no passenger, a refused call or a missing function renders nothing and the screen is unchanged.
// Text that does not fit scrolls sideways, never cut with dots.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const clean = (v) => (typeof v === "string" ? v.trim() : "");
const tel = (p) => "tel:" + String(p).replace(/[^+\d]/g, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL = 60000;
const cache = new Map();

function owPaxRead(id, status) {
  const key = id + "|" + (status || "");
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL) return hit.p;
  let p;
  try {
    p = Promise.resolve(sb.rpc("ride_request_passenger_for", { p_request: id })).then((r) => {
      const d = r && !r.error ? first(r.data) : null;
      return d && clean(d.name) ? { name: clean(d.name), by: clean(d.booked_by), phone: clean(d.phone) } : null;
    }).catch(() => null);
  } catch { p = Promise.resolve(null); }
  if (cache.size > 200) cache.clear();
  cache.set(key, { at: now, p });
  return p;
}

/** one shared read per ride + status: the phone can appear when the ride becomes theirs */
export function owUsePassenger(rideId, status) {
  const [p, setP] = R.useState(null);
  R.useEffect(() => {
    let live = true;
    if (!rideId || !UUID.test(String(rideId))) { setP(null); return; }
    owPaxRead(String(rideId), status).then((v) => { if (live) setP(v); });
    return () => { live = false; };
  }, [rideId, status]);
  return p;
}

/** top of the trip card, driver and rider: the passenger first, then who booked */
export function OwPaxTop({ ride, lang, isRider }) {
  const p = owUsePassenger(ride && ride.id, ride && ride.status);
  if (!p) return null;
  return h("div", { className: "mb-3", "data-ow": "ride-passenger-top" },
    h("p", { className: "text-[16px] font-extrabold leading-snug", style: SCROLL, "data-ow": "ride-passenger-line" },
      tr(lang, "Passenger: " + p.name, "Quien viaja: " + p.name)),
    !isRider && p.by ? h("p", { className: "mt-0.5 text-[12.5px] opacity-60", style: SCROLL, "data-ow": "ride-passenger-by" },
      tr(lang, "Booked by " + p.by, "Viaje pedido por " + p.by)) : null
  );
}

/** wraps a line the top block replaces ("Requested by …"): hidden only when a passenger is shown */
export function OwPaxElse({ ride, children }) {
  const p = owUsePassenger(ride && ride.id, ride && ride.status);
  return p ? null : children;
}

/** low card, kept at the two pax1 hooks. Driver only: who to pick up, and the call link once the ride is theirs. */
export function OwPassenger({ ride, lang, isRider }) {
  const p = owUsePassenger(ride && ride.id, ride && ride.status);
  if (!p || isRider) return null;
  return h("section", { className: "card mt-3 !p-4", "data-ow": "ride-passenger" },
    h("p", { className: "text-[13px] leading-snug", "data-ow": "ride-passenger-note" },
      tr(lang, "You are picking up " + p.name + ", not the person who sent this request.",
        "Usted recoge a " + p.name + ", no a quien envió esta solicitud.")),
    p.phone ? h("a", { href: tel(p.phone), className: "ow-tap mt-2 inline-block text-[13px] font-bold underline", style: SCROLL, "data-ow": "ride-passenger-call" },
      tr(lang, "Call " + p.name + ": " + p.phone, "Llamar a " + p.name + ": " + p.phone)) : null
  );
}

/** one short line for list rows and Messages ride cards */
export function OwPaxFor({ id, status, lang, block }) {
  const p = owUsePassenger(id, status);
  if (!p) return null;
  return h(block ? "p" : "span", {
    className: block ? "mt-0.5 text-[12.5px] font-bold" : "text-[12.5px] font-bold",
    style: block ? SCROLL : { ...SCROLL, display: "block", marginTop: 6 },
    "data-ow": "ride-for-passenger",
  }, tr(lang, "For " + p.name, "Para " + p.name));
}
