// reply1: driver decline reasons, counter-price stepper (1,000 COP), and the rider's templated driver replies.
import { a as R, j as t, W as tr, s as sb } from "./index-DpAwH6VP.js";
import { M as MoneyInput } from "./MoneyInput-D-s1-2zy-mx49.js";

export const OWREASONS = [
  ["busy", "Busy now", "Ocupado ahora"],
  ["far", "Too far", "Muy lejos"],
  ["unavailable", "Not available then", "No disponible a esa hora"],
  ["other", "Other", "Otro"],
];
const REASON_TXT = { busy: OWREASONS[0], far: OWREASONS[1], unavailable: OWREASONS[2], other: OWREASONS[3] };

// Driver: shown in place of the Decline button once tapped. onPick(code) sends the decline with its reason.
export function OwDeclineReasons({ lang, busy, onPick, onBack }) {
  return t.jsxs("div", {
    "data-ow": "decline-reasons",
    className: "w-full",
    children: [
      t.jsx("p", { className: "mb-1.5 text-[13px] font-semibold opacity-70", children: tr(lang, "Why are you declining?", "¿Por qué rechaza?") }),
      t.jsx("div", {
        className: "grid grid-cols-2 gap-2",
        children: OWREASONS.map((x) =>
          t.jsx("button", { type: "button", disabled: !!busy, "data-reason": x[0], onClick: () => onPick(x[0]), className: "ow-tap ow-edge rounded-xl border py-3 text-[14px] font-bold disabled:opacity-50", style: { minHeight: 48 }, children: tr(lang, x[1], x[2]) }, x[0]),
        ),
      }),
      t.jsx("button", { type: "button", onClick: onBack, className: "ow-tap mt-2 w-full py-2 text-[13px] font-semibold opacity-70", children: tr(lang, "Back", "Atrás") }),
    ],
  });
}

// Counter-price input: minus / amount / plus, one step = 1,000 COP (0.5 USD, 1 otherwise).
export function OwCounterInput({ value, onChange, currency, ariaLabel, lang, step: st, min, max }) {
  const step = st || (currency === "COP" ? 1000 : currency === "USD" ? 0.5 : 1);
  const m = Number(value) || 0;
  const set = (d) => {
    let x = Math.max(step, d); if (min != null) x = Math.max(min, x); if (max != null) x = Math.min(max, x); const n = Number(x.toFixed(2));
    onChange(Number.isInteger(n) ? String(n) : n.toFixed(2));
  };
  const b = "ow-tap ow-edge grid h-12 w-12 shrink-0 place-items-center rounded-xl border text-[22px] font-bold leading-none disabled:opacity-35";
  return t.jsx("div", {
    "data-ow": "counter-stepper",
    children: t.jsxs("div", {
      className: "flex items-center gap-2",
      children: [
        t.jsx("button", { type: "button", onClick: () => set(m - step), disabled: m - step < step || (min != null && m <= min), "aria-label": tr(lang, "Lower the price", "Bajar el precio"), className: b, children: "−" }),
        t.jsx(MoneyInput, { value, onChange, currency, ariaLabel, className: "min-w-0 flex-1 text-center text-base font-bold" }),
        t.jsx("button", { type: "button", onClick: () => set(m + step), disabled: max != null && m >= max, "aria-label": tr(lang, "Raise the price", "Subir el precio"), className: b, children: "+" }),
      ],
    }),
  });
}

// ---- rider side: one shared poll of ride_rider_replies per ride ----
const stores = new Map();
function pull(s) {
  if (s.busy) return;
  s.busy = true;
  let done = false;
  const fin = () => { if (done) return; done = true; s.busy = false; };
  const to = setTimeout(fin, 10000);
  try {
    Promise.resolve(sb.rpc("ride_rider_replies", { p_request: s.id })).then(
      (r) => {
        clearTimeout(to);
        if (r && !r.error && Array.isArray(r.data)) {
          const by = {};
          r.data.forEach((x) => { if (x && x.driver_id) by[x.driver_id] = x; });
          s.val = { by };
          s.subs.forEach((f) => f(s.val));
        }
        fin();
      },
      () => { clearTimeout(to); fin(); },
    );
  } catch { clearTimeout(to); fin(); }
}
export function owRepliesRefresh(id) { const s = stores.get(id); if (s) pull(s); }
export function OwUseReplies(rid, active) {
  const [v, set] = R.useState(() => (stores.get(rid) || {}).val || null);
  R.useEffect(() => {
    if (!rid || !active) return;
    let s = stores.get(rid);
    if (!s) { s = { id: rid, subs: new Set(), val: null, busy: false, timer: null }; stores.set(rid, s); }
    s.subs.add(set);
    if (s.val) set(s.val);
    if (s.subs.size === 1) {
      pull(s);
      s.timer = setInterval(() => { if (document.visibilityState !== "hidden") pull(s); }, 10000);
    } else if (!s.val) pull(s);
    return () => {
      s.subs.delete(set);
      if (!s.subs.size) { clearInterval(s.timer); stores.delete(rid); }
    };
  }, [rid, active]);
  return v;
}

// Templated one-line reply from a driver, or null when there is nothing to say beyond the existing status.
export function OwReplyText(lang, row, state, money) {
  if (!row) return null;
  const st = state || row.state;
  if (row.state !== st && st !== 'sent') return null;
  if (st === "declined") {
    if (row.decline_reason === "rider") return tr(lang, "You declined this price", "Usted rechazó este precio");
    const r = REASON_TXT[row.decline_reason];
    return tr(lang, "Declined", "Rechazó") + (r ? " · " + tr(lang, r[1], r[2]) : "");
  }
  if (st === "quoted" && row.quote_amount != null) return tr(lang, "Counter price", "Contraoferta") + " · " + money(row.quote_amount);
  if (st === "sent" && row.eta_min != null) {
    if (row.eta_status === "accepted") return tr(lang, "Accepted · ETA ", "Aceptó · llega en ") + row.eta_min + " min";
    if (row.eta_status === "pending") return tr(lang, "Can be there in ", "Puede llegar en ") + row.eta_min + tr(lang, " min · waiting for your OK", " min · esperando su OK");
  }
  return null;
}
export const OwHasEta = (row, state) => !!(row && state === "sent" && row.eta_min != null && (row.eta_status === "accepted" || row.eta_status === "pending"));

// Under each driver pill: Accept counter / Decline buttons for a counter price.
export function OwRiderReply({ lang, rideId, driverId, state, quote, money, open, busy, onAccept, onChanged }) {
  const [wait, setWait] = R.useState(false);
  const [err, setErr] = R.useState(false);
  if (!open || state !== "quoted" || quote == null) return null;
  const decline = async () => {
    setWait(true); setErr(false);
    try {
      const r = await sb.rpc("ride_rider_quote_decline", { p_request: rideId, p_driver: driverId });
      if (r && r.error) throw r.error;
      owRepliesRefresh(rideId);
      onChanged && onChanged();
    } catch { setErr(true); }
    setWait(false);
  };
  return t.jsxs("div", {
    "data-ow": "counter-reply",
    children: [
      t.jsxs("div", {
        className: "mt-2 flex gap-2",
        children: [
          t.jsx("button", { type: "button", disabled: !!busy || wait, onClick: onAccept, "data-ow": "counter-accept", className: "btn-primary whitespace-nowrap !px-4 !py-2.5 text-[13.5px] disabled:opacity-50", style: { flex: "1 1 0", minWidth: 0 }, children: tr(lang, "Accept", "Aceptar") }),
          t.jsx("button", { type: "button", disabled: !!busy || wait, onClick: decline, className: "ow-tap ow-edge rounded-xl border px-4 py-2 text-[13.5px] font-bold disabled:opacity-50", style: { flex: "1 1 0", minWidth: 0 }, children: tr(lang, "Decline", "Rechazar") }),
        ],
      }),
      t.jsx("p", { "data-ow": "counter-final", className: "mt-2 text-[13px]", style: { opacity: 0.75 }, children: tr(lang, "This is the driver's final price. Accept or decline.", "Es el precio final del conductor. Acepte o rechace.") }),
      err && t.jsx("p", { className: "mt-1 text-[12.5px]", role: "alert", children: tr(lang, "Could not send. Try again.", "No se pudo enviar. Intente de nuevo.") }),
    ],
  });
}
