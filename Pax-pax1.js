// pax1 (21 Dec 2026): on a ride booked for someone else, show who the passenger is.
// Driver: "Passenger: <name>, booked by <rider first name>", on the request card before accepting and on the
// ride afterwards. The phone appears only once the ride is theirs (server decides; see ride_request_passenger_for).
// Rider: "Passenger: <name>". Best-effort: no passenger, a refused call or a missing function renders nothing,
// and the screen underneath is unchanged. Text that does not fit scrolls sideways, never cut with dots.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
const first = (d) => (Array.isArray(d) ? d[0] : d) || null;
const clean = (v) => (typeof v === "string" ? v.trim() : "");
const tel = (p) => "tel:" + String(p).replace(/[^+\d]/g, "");

/** one read per ride + status: the phone can appear when the ride becomes theirs */
export function owUsePassenger(rideId, status) {
  const [p, setP] = R.useState(null);
  R.useEffect(() => {
    let live = true;
    if (!rideId) { setP(null); return; }
    try {
      Promise.resolve(sb.rpc("ride_request_passenger_for", { p_request: rideId })).then((r) => {
        if (!live) return;
        const d = r && !r.error ? first(r.data) : null;
        setP(d && clean(d.name) ? { name: clean(d.name), by: clean(d.booked_by), phone: clean(d.phone) } : null);
      }).catch(() => { if (live) setP(null); });
    } catch { setP(null); }
    return () => { live = false; };
  }, [rideId, status]);
  return p;
}

export function OwPassenger({ ride, lang, isRider }) {
  const p = owUsePassenger(ride && ride.id, ride && ride.status);
  if (!p) return null;
  const line = !isRider && p.by
    ? tr(lang, "Passenger: " + p.name + ", booked by " + p.by, "Quien viaja: " + p.name + ". Viaje pedido por " + p.by + ".")
    : tr(lang, "Passenger: " + p.name, "Quien viaja: " + p.name);
  return h("section", { className: "card mt-3 !p-4", "data-ow": "ride-passenger" },
    h("p", { className: "text-[14px] font-bold", style: SCROLL, "data-ow": "ride-passenger-line" }, line),
    !isRider && h("p", { className: "mt-1 text-[12.5px] leading-snug opacity-60", "data-ow": "ride-passenger-note" },
      tr(lang, "You are picking up " + p.name + ", not the person who sent this request.",
        "Usted recoge a " + p.name + ", no a quien envió esta solicitud.")),
    !isRider && p.phone ? h("a", { href: tel(p.phone), className: "ow-tap mt-2 inline-block text-[13px] font-bold underline", style: SCROLL, "data-ow": "ride-passenger-call" },
      tr(lang, "Call " + p.name + ": " + p.phone, "Llamar a " + p.name + ": " + p.phone)) : null
  );
}
