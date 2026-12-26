/* or12 (Lee, 26 Dec 2026, 2:17 a.m.: "Think about how Uber does it"): how the ride is paid is settled before the request goes out, in a row right above Send.
   The choice is the passenger's own, kept on the server, and the server copies it onto every request they send. Send stays off until one is picked. */
import { a as R, j as t, W as tr, s as SB, u as useAuth } from "./index-DpAwH6VP.js";
/* The ride-making calls live in four files (plain request, preferred driver, round trip, Broadcast). Rather than touch each one, the shared client's rpc is
   wrapped ONCE here: while a request screen is open and its row has a saved choice, those calls are sent as ride_with_pay(way, function, arguments), which stores
   the way with the ride in the same transaction (pay14b). Dollar requests and calls without a chosen way pass through untouched.
   mx53 (Max, 26 Dec, 5:12 a.m.): once a way is chosen the plain create is never used, because it could store the other way. If the wrapper is not there, nothing is sent and
   the screen says so. The code OWPAYW is not a server answer, so the send keeps its operation ID and asks for its receipt before anything is sent again. */
let MISS = 0;
export const owPayMiss = (e) => (e && e.code === "OWPAYW") || (MISS > 0 && Date.now() - MISS < 15e3 && !!e && e.owRt === "pending");
const gone = (e) => !!e && (/^(PGRST202|PGRST203|42883)$/.test(String(e.code || "")) || /Could not find the function|no_such_call|bad_fn/.test(String(e.message || "")));
const MAKERS = { ride_request_create: 1, ride_request_create_preferred: 1, ride_request_create_rt_v1: 1, ride_broadcast_create: 1, ride_broadcast_create_v2: 1 };
let NOW_WAY = null;
if (!SB.__owPay) { SB.__owPay = 1; const raw = SB.rpc.bind(SB);
  SB.rpc = function (f, a, o) {
    const w = NOW_WAY;
    if (!w || !MAKERS[f] || !a || (a.p_currency && a.p_currency !== "COP")) return raw(f, a, o);
    return Promise.resolve(raw("ride_with_pay", { p_way: w, p_fn: f, p_args: a })).then((x) => { if (!gone(x && x.error)) { MISS = 0; return x; } MISS = Date.now(); return { data: null, error: { code: "OWPAYW", message: "pay_way_unavailable" } }; }); };
}
const rpc = async (f, a) => { const x = await Promise.race([SB.rpc(f, a), new Promise((_, no) => setTimeout(() => no({ message: "timeout" }), 10e3))]); if (x.error) throw x.error; return x.data; };
export function usePayRow(l, on) {
  const T = (a, b) => tr(l, a, b), [way, setWay] = R.useState(null), [st, setSt] = R.useState("load"), [n, again] = R.useState(0), [nudge, setNudge] = R.useState(0), box = R.useRef(null), go = R.useRef(null), seq = R.useRef(0), { userId: uid } = useAuth(), was_ = R.useRef(uid);
  R.useEffect(() => { if (was_.current !== uid) { was_.current = uid; seq.current++; NOW_WAY = null; setWay(null); } if (!on) return; let live = !0; const q0 = seq.current; setSt("load"); rpc("ride_pay_pref_get", {}).then((x) => { if (!live || q0 !== seq.current) return; setWay((w) => w || (x === "app" || x === "direct" ? x : null)); setSt("ok"); }, () => live && setSt("fail")); return () => { live = !1; }; }, [on, n, uid]);
  const pick = async (w) => { if (st === "save" || (w === way && st !== "err")) return; const was = way, q = ++seq.current; setWay(w); setSt("save"); setNudge(0);
    /* the server answers with the way it holds now. A lost or odd answer is settled by asking it. Send opens only when it holds the way on the screen. */
    let held; try { held = await rpc("ride_pay_pref_save", { p_way: w, p_seq: Date.now() }); } catch { held = void 0; }
    if (held !== w && q === seq.current) try { held = await rpc("ride_pay_pref_get", {}); } catch { held = void 0; }
    if (q !== seq.current) return; if (held === w) setSt("ok"); else { setWay(held === "app" || held === "direct" ? held : was); setSt("err"); } };
  const ready = !on || ((way === "app" || way === "direct") && (st === "ok"));
  /* the way for rides made from this screen: only while the row is shown, picked and saved */
  R.useEffect(() => { NOW_WAY = on && ready && (way === "app" || way === "direct") ? way : null; return () => { NOW_WAY = null; }; }, [on, ready, way]);
  const ask = () => { setNudge((x) => x + 1); const e = box.current; e && e.scrollIntoView({ block: "center", behavior: "smooth" }); };
  const opt = (w, a, b, sub1, sub2) => t.jsxs("button", { type: "button", role: "radio", "aria-checked": way === w, "data-ow": "pay-row-" + w, disabled: st === "load" || st === "fail", "aria-disabled": st === "save" || void 0, tabIndex: way === w || (!way && w === "app") ? 0 : -1, onClick: () => pick(w), className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 56, padding: "8px 12px", borderRadius: 14, textAlign: "left", background: way === w ? "rgba(15,118,110,.12)" : "none", border: way === w ? "2px solid #0F766E" : "1.5px solid rgba(128,128,128,.5)", color: "inherit" }, children: [
    t.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 22, height: 22, borderRadius: "50%", border: way === w ? "7px solid #0F766E" : "2px solid rgba(128,128,128,.7)", background: "#fff" } }),
    t.jsxs("span", { style: { flex: 1, minWidth: 0 }, children: [t.jsx("span", { style: { display: "block", fontSize: 15.5, fontWeight: 800, lineHeight: 1.2 }, children: T(a, b) }), t.jsx("span", { style: { display: "block", fontSize: 13, fontWeight: 600, opacity: 0.75, lineHeight: 1.25 }, children: T(sub1, sub2) })] })] });
  const node = on ? t.jsxs("section", { ref: box, "data-ow": "pay-row", "data-way": way || "", "aria-labelledby": "ow-pay-row-t", className: "mt-4", children: [
    t.jsx("p", { id: "ow-pay-row-t", style: { fontSize: 14, fontWeight: 800, marginBottom: 6 }, children: T("How you pay", "Cómo paga") }),
    st === "fail" ? t.jsxs("div", { "data-ow": "pay-row-failed", style: { display: "flex", alignItems: "center", gap: 10 }, children: [t.jsx("span", { style: { flex: 1, fontSize: 14, fontWeight: 700 }, children: T("We could not load how you pay.", "No pudimos cargar cómo paga.") }), t.jsx("button", { type: "button", "data-ow": "pay-row-retry", onClick: () => again((x) => x + 1), className: "ow-tap", style: { flex: "none", minHeight: 44, padding: "0 14px", borderRadius: 12, border: "1.5px solid rgba(128,128,128,.6)", background: "none", color: "inherit", fontWeight: 800 }, children: T("Try again", "Reintentar") })] })
    : t.jsxs("div", { role: "radiogroup", "aria-labelledby": "ow-pay-row-t", style: { display: "grid", gap: 8, opacity: st === "load" ? 0.5 : 1 }, children: [
        opt("app", "In the app", "En la app", "Card, Nequi or bank transfer, once the price is agreed.", "Tarjeta, Nequi o transferencia, cuando se acuerde el precio."),
        opt("direct", "To the driver", "Al conductor", "Cash, Nequi or transfer, straight to your driver.", "Efectivo, Nequi o transferencia, directo a su conductor.")] }),
    st === "err" ? t.jsx("p", { role: "alert", "data-ow": "pay-row-err", style: { marginTop: 6, fontSize: 13.5, fontWeight: 700, color: "#E11D48" }, children: T("Not saved. Tap your choice again.", "No se guardó. Toque su opción otra vez.") })
    : st !== "fail" && !way && st !== "load" ? t.jsx("p", { role: nudge ? "alert" : "status", "data-ow": "pay-row-why", style: { marginTop: 6, fontSize: 13.5, fontWeight: 700, color: nudge ? "#E11D48" : "inherit", opacity: nudge ? 1 : 0.75 }, children: T("Choose how you pay to send your request.", "Elija cómo paga para enviar su solicitud.") }) : null] }) : null;
  return { ok: () => ready, ready, ask, go, node, way };
}
