// off1 (Lee, 31 Dec 2026): a driver who is off. Tell the passenger plainly, ask once, and only then let the request through.
import { a as R, s as sb, W as tr } from "./index-DpAwH6VP.js";
const h = R.createElement;
const call = (fn, args) => Promise.race([Promise.resolve(sb.rpc(fn, args)), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 10000))]);
const K = (u) => "ow:off:" + u, LIFE = 25 * 60000;
const read = (u) => { try { const j = JSON.parse(sessionStorage.getItem(K(u)) || "{}"), o = {}; for (const k in j) if (Date.now() - j[k] < LIFE) o[k] = j[k]; return o; } catch { return {}; } };
/** yes = drivers the passenger chose to notify although they are off; gone = the server said "not online" when we sent */
export function owUseOff(uid) {
  const [yes, setYes] = R.useState(() => (uid ? read(uid) : {}));
  const [gone, setGone] = R.useState({});
  R.useEffect(() => { setYes(uid ? read(uid) : {}); setGone({}); }, [uid]);
  const save = (o) => { try { sessionStorage.setItem(K(uid), JSON.stringify(o)); } catch {} setYes(o); };
  return {
    yes, gone,
    add: (id) => { const o = { ...read(uid), [id]: Date.now() }; save(o); setGone((g) => ({ ...g, [id]: !1 })); },
    drop: (ids, off) => { const o = { ...read(uid) }; ids.forEach((i) => delete o[i]); save(o); off && setGone((g) => { const n = { ...g }; ids.forEach((i) => { n[i] = !0; }); return n; }); },
  };
}
const BTN = { minHeight: 48, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
export function OwOffAsk({ id, name, lang, onYes, other }) {
  const [st, setSt] = R.useState("load"), [busy, setBusy] = R.useState(!1), [n, again] = R.useState(0), lock = R.useRef(!1), live = R.useRef(!0);
  R.useEffect(() => { live.current = !0; return () => { live.current = !1; }; }, []);
  R.useEffect(() => {
    let on = !0; setSt("load");
    call("ride_off_ask_state", { p_driver: id }).then((r) => {
      if (!on) return;
      const d = r && !r.error && r.data;
      setSt(!d ? "err" : d.can ? "ask" : d.reason === "limit" ? "limit" : d.reason === "online" ? "load" : "no");
    }).catch(() => on && setSt("err"));
    return () => { on = !1; };
  }, [id, n]);
  const who = name || tr(lang, "This driver", "Esta persona"), one = name || tr(lang, "the driver", "esta persona");
  const go = () => {
    if (lock.current) return; lock.current = !0; setBusy(!0);
    call("ride_off_ask_arm", { p_driver: id }).then((r) => {
      if (!live.current) return;
      const d = r && !r.error && r.data;
      if (d && d.armed) onYes(id); else setSt(!d ? "err" : d.reason === "limit" ? "limit" : d.reason === "online" ? "load" : "no");
    }).catch(() => live.current && setSt("err")).finally(() => { lock.current = !1; live.current && setBusy(!1); });
  };
  const line = st === "ask" ? tr(lang, "The answer may come late, or never. Notify " + one + " anyway?", "La respuesta puede tardar o no llegar. ¿Notificar a " + one + " de todos modos?")
    : st === "limit" ? tr(lang, "You already asked " + one + ". Try later, or pick someone else.", "Ya le preguntó a " + one + ". Intente más tarde o elija a alguien más.")
    : st === "no" ? tr(lang, "No requests at this time. Pick someone else.", "No recibe solicitudes en este momento. Elija a alguien más.")
    : st === "err" ? tr(lang, "We could not check. Try again.", "No pudimos verificar. Intente de nuevo.") : tr(lang, "Checking…", "Verificando…");
  return h("section", { role: "group", "data-ow": "off-ask", "data-state": st, "data-driver": id, className: "card !p-4", style: { borderColor: "#D97706" } },
    h("p", { className: "text-[16px] font-extrabold leading-snug" }, tr(lang, who + " is off right now.", who + " no está en línea ahora.")),
    h("p", { role: "status", "data-ow": "off-line", className: "mt-1 text-[14px] leading-snug opacity-80" }, line),
    h("div", { className: "mt-3 flex flex-col gap-2" },
      st === "ask" ? h("button", { type: "button", "data-ow": "off-yes", disabled: busy, "aria-busy": busy ? "true" : void 0, onClick: go, className: "btn-primary w-full disabled:opacity-50", style: BTN }, tr(lang, "Notify " + (name || "driver"), "Notificar" + (name ? " a " + name : ""))) : null,
      st === "err" ? h("button", { type: "button", "data-ow": "off-again", onClick: () => again((x) => x + 1), className: "btn-primary w-full", style: BTN }, tr(lang, "Try again", "Intentar de nuevo")) : null,
      other));
}
export const OwOffNote = ({ name, lang }) => h("p", { role: "status", "data-ow": "off-note", className: "text-[13.5px] font-semibold leading-snug text-amber-700 dark:text-amber-300" },
  tr(lang, (name || "This driver") + " is off. The wait is up to 10 minutes, and you can cancel free.", (name || "Esta persona") + " no está en línea. La espera es de hasta 10 minutos y puede cancelar gratis."));
