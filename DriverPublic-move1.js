// dq1 (21 Dec 2026): driver block on a driver's public OneRide page (/rides/p/<id>), the page the driver's "My QR" opens.
// Lee: a rider who scans a driver's QR sees that driver without signing up (photo, name, car, class, score, reviews),
// and one button asks for a ride with THAT driver. The button opens the request form with the driver picked (?to=<id>);
// a signed-out rider meets the existing "Join One World, back right where you were" gate there and returns to it.
// Public read: ride_public_driver_by_id (anon may run it). Class needs ride_driver_classes, which only signed-in members may run,
// so a guest sees the car without the class. Not a driver (or not in the public list) -> nothing is shown.
import { a as R, s as sb, b as useLang, W as tr, L as Link, y as route, u as useAuth } from "./index-DpAwH6VP.js";
import { owClsName } from "./data-van1.js";
import { owColourName } from "./owColour-pick2.js";
const h = R.createElement;
const idFromPath = () => {
  try { const m = window.location.pathname.match(/\/rides\/p\/([0-9a-f-]{36})/i); return m ? m[1].toLowerCase() : null; } catch { return null; }
};
const first = (n) => String(n || "").trim().split(/\s+/)[0] || "";
export default function DriverPublic() {
  const { lang } = useLang();
  const auth = useAuth() || {};
  const me = auth.userId || null; // move1: useAuth gives userId, not user
  const id = idFromPath();
  const [d, setD] = R.useState(null);
  const [cls, setCls] = R.useState(null);
  R.useEffect(() => {
    let live = true;
    if (!id) return;
    // dq2: one-driver read; the list RPC is capped at 100, so a scanned driver past rank 100 vanished (Max HOLD 21 Dec).
    Promise.resolve(sb.rpc("ride_public_driver_by_id", { p_driver_id: id }))
      .then((x) => { if (!live || !x || x.error || !Array.isArray(x.data)) return; const r = x.data.find((y) => String(y.driver_id).toLowerCase() === id); if (r) setD(r); })
      .catch(() => {});
    return () => { live = false; };
  }, [id]);
  R.useEffect(() => {
    let live = true;
    if (!id || !me) return;
    Promise.resolve(sb.rpc("ride_driver_classes", { p_ids: [id] }))
      .then((x) => { if (!live || !x || x.error || !Array.isArray(x.data) || !x.data[0]) return; const c = x.data[0]; if (c.confirmed_class) setCls({ c: c.confirmed_class, l: !!c.is_luxury }); })
      .catch(() => {});
    return () => { live = false; };
  }, [id, me]);
  if (!id || !d || id === me) return null;
  const car = [d.make, d.model, d.year].filter(Boolean).join(" ") + (d.colour ? " · " + owColourName(lang, d.colour) : "");
  const nm = first(d.full_name);
  let clsName = null;
  try { if (cls) clsName = owClsName(lang, cls.c, cls.l); } catch { clsName = null; }
  const score = d.score != null && isFinite(Number(d.score)) ? Math.round(Number(d.score)) : null;
  const rating = d.ride_rating != null && isFinite(Number(d.ride_rating)) && Number(d.ride_reviews) > 0 ? Number(d.ride_rating).toLocaleString(lang === "en" ? "en-US" : "es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null;
  const chip = (t, k) => h("span", { key: k, className: "inline-flex shrink-0 items-center rounded-full border border-ink/15 dark:border-white/20 px-2.5 py-1 text-[12.5px] font-semibold" }, t);
  const chips = [];
  if (clsName) chips.push(chip(clsName, "c"));
  if (score != null) chips.push(chip(tr(lang, "Score ", "Puntaje ") + score, "s"));
  if (rating) chips.push(chip("★ " + rating + " (" + d.ride_reviews + ")", "r"));
  return h("section", { className: "card p-4", "data-ow": "dq1-driver" },
    h("p", { className: "text-[12px] font-bold uppercase tracking-wide opacity-60" }, tr(lang, "OneRide driver", "Conductor de OneRide")),
    car.trim() ? h("div", { className: "mt-1 overflow-x-auto whitespace-nowrap text-[15px] font-bold", "data-ow": "dq1-car" }, car) : null,
    chips.length ? h("div", { className: "mt-2 flex gap-2 overflow-x-auto whitespace-nowrap pb-1" }, chips) : null,
    h(Link, { to: route("oneride", "/request?to=" + encodeURIComponent(id)), className: "btn-primary mt-3 block w-full text-center", "data-ow": "dq1-request" },
      nm ? tr(lang, "Request a ride with " + nm, "Pedir viaje con " + nm) : tr(lang, "Request a ride", "Pedir viaje")),
    !me && !auth.loading ? h("p", { className: "mt-2 text-[12.5px] opacity-65" }, tr(lang, "Free account. You come back right here to send the request.", "Cuenta gratis. Vuelve aquí mismo para enviar la solicitud.")) : null
  );
}
