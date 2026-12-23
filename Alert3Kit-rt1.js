// alert3 (21 Dec 2026): short "Missed request" line for list rows and Messages ride cards, and "Cancel return trip" on a round trip.
// Best-effort: a refused call, a missing function or a failed read renders nothing and the screen underneath is unchanged.
// Text that does not fit scrolls sideways, never cut with dots.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const call = (fn, args) => Promise.race([Promise.resolve(sb.rpc(fn, args)), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 10000))]);

/* ---------- driver: did I miss this request? one shared read per ride, kept 60 seconds ---------- */
const TTL = 60000;
const cache = new Map();
let gone = false;
function owMissRead(id) {
  if (gone) return Promise.resolve(false);
  const now = Date.now(), hit = cache.get(id);
  if (hit && now - hit.at < TTL) return hit.p;
  let p;
  try {
    p = call("ride_answer_windows", { p_request: id }).then((r) => {
      if (r && r.error) {
        const c = String(r.error.code || "");
        if (c === "PGRST202" || c === "42883" || /Could not find the function/i.test(String(r.error.message || ""))) gone = true;
        return false;
      }
      const d = r && r.data;
      if (!d || d.viewer !== "driver" || !Array.isArray(d.drivers) || !d.drivers[0]) return false;
      const me = d.drivers[0];
      return !!me.expired_at && !me.answered;
    }).catch(() => false);
  } catch { p = Promise.resolve(false); }
  if (cache.size > 200) cache.clear();
  cache.set(id, { at: now, p });
  return p;
}
try { window.addEventListener("ow-aw-refresh", () => cache.clear()); } catch {}

/** one short line for a rides home row or a Messages ride card: shown only to a driver whose time to answer ran out */
export function OwMissedFor({ id, lang, block }) {
  const [m, setM] = R.useState(false);
  R.useEffect(() => {
    let live = true;
    if (!id || !UUID.test(String(id))) { setM(false); return undefined; }
    owMissRead(String(id)).then((v) => { if (live) setM(!!v); });
    return () => { live = false; };
  }, [id]);
  if (!m) return null;
  return h(block ? "p" : "span", {
    className: (block ? "mt-0.5 " : "") + "text-[12.5px] font-bold text-rose-600 dark:text-rose-300",
    style: block ? SCROLL : { ...SCROLL, display: "block", marginTop: 6 },
    "data-ow": "ride-missed-line", role: "status",
  }, tr(lang, "Missed request", "Solicitud perdida"));
}

/* ---------- rider: cancel only the return leg of a round trip ---------- */
const WHY = {
  not_open: ["This ride can no longer be changed.", "Este viaje ya no se puede cambiar."],
  no_return: ["The return trip is already cancelled.", "El viaje de regreso ya está cancelado."],
  answer_first: ["Your driver sent an answer. Accept or decline it first.", "Su conductor ya respondió. Primero acepte o rechace la respuesta."],
  cancel_return_ride: ["Open the return trip to cancel it.", "Abra el viaje de regreso para cancelarlo."],
  net: ["That did not go through. Try again.", "No se pudo. Intente de nuevo."],
};
export function OwRtDrop({ lang, id, onDone }) {
  const [ask, setAsk] = R.useState(false);
  const [busy, setBusy] = R.useState(false);
  const [msg, setMsg] = R.useState(null);
  const say = (k) => { const x = WHY[k] || WHY.net; setMsg(tr(lang, x[0], x[1])); };
  const go = () => {
    if (busy) return;
    setBusy(true); setMsg(null);
    call("ride_request_drop_return", { p_request: id }).then((x) => {
      const d = x && x.data;
      if (x && x.error) { say("net"); return; }
      if (d && d.ok) { try { onDone && onDone(); } catch {} return; }
      if (d && d.reason === "no_return") { try { onDone && onDone(); } catch {} return; }
      say(d && d.reason);
    }).catch(() => say("net")).finally(() => setBusy(false));
  };
  if (!ask) return h("div", { className: "mt-2 text-center" },
    h("button", { type: "button", "data-ow": "rt-drop-link", onClick: () => { setMsg(null); setAsk(true); },
      className: "ow-tap inline-flex min-h-[44px] items-center px-3 text-[14px] font-bold underline underline-offset-4 text-rose-600 dark:text-rose-300" },
      tr(lang, "Cancel return trip", "Cancelar regreso")));
  return h("div", { "data-ow": "rt-drop-confirm", role: "alertdialog", "aria-label": tr(lang, "Cancel the return trip?", "¿Cancelar el viaje de regreso?"), className: "mt-3 rounded-xl border p-3", style: { borderColor: "rgba(225,29,72,.55)" } },
    h("p", { className: "text-[15px] font-extrabold leading-snug" }, tr(lang, "Cancel the return trip?", "¿Cancelar el viaje de regreso?")),
    h("p", { className: "mt-1 text-[12.5px] leading-snug opacity-70" }, tr(lang, "Your outbound trip stays as it is. Your driver is told.", "Su viaje de ida sigue igual. Se le avisa a quien conduce.")),
    msg ? h("p", { role: "alert", "data-ow": "rt-drop-msg", className: "mt-2 text-[13px] font-bold" }, msg) : null,
    h("div", { className: "mt-2 grid grid-cols-2 gap-2" },
      h("button", { type: "button", "data-ow": "rt-drop-yes", disabled: busy, "aria-busy": busy ? "true" : undefined, onClick: go,
        className: "ow-tap w-full rounded-xl border border-rose-500/60 text-[14px] font-bold text-rose-600 disabled:opacity-50 dark:text-rose-300", style: { minHeight: 48 } }, tr(lang, "Cancel return", "Cancelar regreso")),
      h("button", { type: "button", "data-ow": "rt-drop-keep", disabled: busy, onClick: () => setAsk(false),
        className: "ow-tap ow-edge w-full rounded-xl border text-[14px] font-bold disabled:opacity-50", style: { minHeight: 48 } }, tr(lang, "Keep", "Mantener"))));
}
/** after the return was cancelled: one quiet line where the round-trip card was */
export function OwRtDropped({ lang }) {
  return h("p", { "data-ow": "rt-dropped", role: "status", className: "card mt-4 !p-3 text-[13.5px] font-bold" },
    tr(lang, "Return trip cancelled. Your outbound trip is unchanged.", "Regreso cancelado. Su viaje de ida sigue igual."));
}

/** driver header name: the rider's real first name; a test account whose first name reads "Test" uses its list name instead */
export const owWho = (first, listName) => {
  const f = typeof first === "string" ? first.trim() : "";
  if (f && !/^test$/i.test(f)) return f;
  const l = (typeof listName === "string" ? listName : "").replace(/\s+Test\b.*$/i, "").trim();
  const w = l.split(/\s+/)[0] || "";
  return w && !/^test$/i.test(w) ? w : (l && !/^test$/i.test(l) ? l : null);
};
