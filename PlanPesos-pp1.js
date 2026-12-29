/* pp1 (28 Dec 2026, Lee 8:45 p.m.): the money coach paid in pesos, 34,900 for 30 days. It does not renew by itself. The price and every rule live on the server (my_own_plan).
   Shown on the web to people in Colombia only: a store app may not sell it this way, and a buyer elsewhere pays in dollars. */
import { a as R, j as h, s as db, ai as PaySheet } from "./index-DpAwH6VP.js";
const ITEM = "onebusiness_pro_month", cop = (n) => "$\u00a0" + Math.round(Number(n) || 0).toLocaleString("es-CO");
const inCo = (l) => { try { return l === "co" || Intl.DateTimeFormat().resolvedOptions().timeZone === "America/Bogota"; } catch { return l === "co"; } };
const nat = () => { try { const c = globalThis.Capacitor; return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch { return !1; } };
export function PlanPesos({ copy, l, has, onOk, fallback = null }) {
  const show = inCo(l) && !nat(), [v, setV] = R.useState(void 0), [pay, setPay] = R.useState(null), live = R.useRef(!0);
  const load = async () => { try { const x = await db.rpc("my_own_plan", { p_item: ITEM }); if (live.current) setV(x && !x.error ? x.data : { err: !(x && x.error && /PGRST202|42883/.test(x.error.code || "")) }); } catch { live.current && setV({ err: !0 }); } };
  R.useEffect(() => { live.current = !0; load(); return () => { live.current = !1; }; }, []);
  R.useEffect(() => { if (!v || !v.waiting) return; const i = setInterval(() => document.visibilityState !== "hidden" && load().then(() => {}), 8e3); return () => clearInterval(i); }, [v && v.waiting]);
  const was = R.useRef(!1); R.useEffect(() => { if (!v) return; if (was.current && !v.waiting && v.pesos && !has) onOk && onOk(); was.current = !!v.waiting; }, [v]);
  if (v === void 0) return null;
  const mine = v && v.pesos && v.until, day = mine ? new Date(v.until).toLocaleDateString(copy("en-US", "es-CO"), { day: "numeric", month: "long" }) : "";
  if (has && !mine) return fallback;
  if (!show) return mine ? h.jsx("p", { "data-ow": "plan-until", className: "mt-3 text-[13px] opacity-75", children: copy("Your plan works until " + day + ".", "Su plan funciona hasta el " + day + ".") }) : fallback;
  if (v && v.err) return has ? null : h.jsxs("section", { className: "card mt-3 !p-4 flex items-center justify-between gap-3", children: [h.jsx("p", { className: "text-[14px] font-semibold", children: copy("Couldn't load the plan.", "No se pudo cargar el plan.") }), h.jsx("button", { type: "button", onClick: () => { setV(void 0); load(); }, className: "ow-tap font-extrabold underline", style: { minHeight: 44 }, children: copy("Try again", "Reintentar") })] });
  if (!v || !v.on || (v.why && !mine)) return mine ? null : fallback;
  const buttons = v.waiting ? h.jsx("p", { role: "status", "data-ow": "plan-waiting", className: "mt-3 text-[14px] font-bold", children: copy("Your payment is in progress. Finish it in your Nequi or bank app.", "Su pago está en proceso. Termínelo en su app de Nequi o del banco.") }) :
    h.jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [h.jsx("button", { type: "button", "data-ow": "plan-nequi", onClick: () => setPay("NEQUI"), className: "btn-primary w-full whitespace-nowrap !px-1", style: { minHeight: 48, fontSize: "clamp(13px,4vw,15px)" }, children: "Nequi · PSE" }), h.jsx("button", { type: "button", "data-ow": "plan-card", onClick: () => setPay("CARD"), className: "ow-tap ow-edge w-full rounded-xl border text-[14.5px] font-bold", style: { minHeight: 48 }, children: copy("Card", "Tarjeta") })] });
  const sheet = pay && h.jsx(PaySheet, { purpose: "own_plan", extra: { item: ITEM }, amountLabel: cop(v.price), method: pay, allowCard: !0, returnPath: location.pathname, onClose: () => { setPay(null); load(); }, onDone: (s) => { if (s && s.status === "APPROVED") { setPay(null); load(); onOk && onOk(); } else load(); } });
  if (mine) return h.jsxs("div", { "data-ow": "plan-mine", className: "mt-4 border-t border-ink/10 pt-3 dark:border-white/10", children: [h.jsx("p", { className: "text-[14px] font-bold", children: copy("Your plan works until " + day + ".", "Su plan funciona hasta el " + day + ".") }), h.jsx("p", { className: "mt-0.5 text-[13px] opacity-75", children: copy("Add " + v.days + " more days for " + cop(v.price) + " COP. It never renews by itself.", "Agregue " + v.days + " días más por " + cop(v.price) + " COP. Nunca se renueva solo.") }), buttons, sheet] });
  return h.jsxs("section", { "data-ow": "plan-buy", className: "card mt-3 !p-5", children: [
    h.jsx("h2", { className: "text-[17px] font-extrabold", children: copy("Your money coach", "Su coach de dinero") }),
    h.jsx("p", { className: "mt-1 text-[14px] leading-relaxed", children: copy("It reads your numbers and tells you where you lose money, where you can grow, who stopped coming, and one thing to do this week.", "Lee sus números y le dice dónde pierde plata, dónde puede crecer, quién dejó de venir y una cosa para hacer esta semana.") }),
    h.jsxs("p", { className: "mt-3 text-[22px] font-extrabold leading-none tabular-nums", children: [cop(v.price), h.jsx("span", { className: "ml-1.5 text-[14px] font-semibold opacity-70", children: copy("COP for " + v.days + " days", "COP por " + v.days + " días") })] }),
    h.jsx("p", { className: "mt-1.5 text-[13px] opacity-75", children: copy("It doesn't renew by itself. Customers, Money and the budget stay free.", "No se renueva solo. Clientes, Dinero y el presupuesto siguen gratis.") }), buttons, sheet] });
}
