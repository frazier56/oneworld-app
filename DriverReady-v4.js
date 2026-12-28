/* or43 (Orchestrator, 27 Dec 2026, 8:29 and 10:24 AM): a short line for a driver who is not ready for peso rides, with the things that are missing.
   It READS the server (ride_driver_take_ready, part of the prepared driver-ready rule). Until that rule is applied the function does not exist, so this shows NOTHING.
   It also stays silent on any error, a slow answer (8 s) or an odd answer, and when the driver is ready.
   Payout account: one button to the payout page (it exists). Driver terms: a plain sentence, NO button, because an approved driver has no screen to sign them yet
   (never a button that leads nowhere). The server names the first missing thing; a missing payout account behind missing terms is read from the page's own
   payout read (bank === null means none; undefined means not known yet, then it is not claimed). Nothing is stored on the phone. Screen only. */
import { a as R, j as t, W as tr, s as SB, L as Link, y as path } from "./index-DpAwH6VP.js";
const wait = (p, ms) => { let z; return Promise.race([Promise.resolve(p), new Promise((_, no) => { z = setTimeout(() => no(new Error("slow")), ms); })]).then((r) => { clearTimeout(z); return r; }, (e) => { clearTimeout(z); throw e; }); };
/* v4 (or44): `sign` = the signing card is on the page (then the terms sentence is not said twice); `tick` changes after a signature, so the server is read again. */
export function OwDriverReady({ lang: l, uid, bank, onPay, sign, tick }) {
  const T = (a, b) => tr(l, a, b), [why, setWhy] = R.useState(null), seq = R.useRef(0);
  R.useEffect(() => { const q = ++seq.current; setWhy(null); if (!uid) return;
    wait(SB.rpc("ride_driver_take_ready"), 8e3).then((r) => { if (q !== seq.current) return; const d = r && !r.error ? r.data : null;
      setWhy(d && d.ready === false && (d.why === "driver_terms_required" || d.why === "payout_account_required") ? d.why : null); }, () => { q === seq.current && setWhy(null); });
    return () => { seq.current++; }; }, [uid, bank === null, bank === void 0, tick]);
  const terms0 = why === "driver_terms_required", terms = terms0 && !sign, pay = !!why && (why === "payout_account_required" || (terms0 && bank === null));
  /* the page already has a small notice "Add bank info to get paid"; when this card carries the payout row the page drops that notice, so it is said once */
  R.useEffect(() => { onPay && onPay(pay); return () => { onPay && onPay(!1); }; }, [pay]);
  if (!why || (!pay && !terms)) return null;
  const row = { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 12px", padding: "10px 14px", borderTop: "1px solid rgba(138,82,0,.22)" };
  return t.jsxs("section", { "data-ow": "driver-not-ready", role: "status", className: "ow-dash-card", style: { marginTop: 12, overflow: "hidden", border: "1.5px solid rgba(138,82,0,.45)" }, children: [
    t.jsx("p", { style: { padding: "12px 14px 10px", fontSize: 15.5, fontWeight: 800, lineHeight: 1.3 }, children: T("You cannot take peso rides yet", "Aún no puede tomar viajes en pesos") }),
    pay ? t.jsxs("div", { "data-ow": "dnr-payout", style: row, children: [
      t.jsx("p", { style: { flex: "1 1 9em", minWidth: 0, fontSize: 14.5, lineHeight: 1.35 }, children: T("Add the account where we pay you.", "Agregue la cuenta donde le pagamos.") }),
      t.jsx(Link, { to: path("oneride", "/payout"), "data-ow": "dnr-payout-go", className: "ow-tap ow-edge rounded-xl border px-4 text-[14px] font-bold", style: { minHeight: 44, display: "inline-flex", alignItems: "center", flex: "none" }, children: T("Add account", "Agregar cuenta") })] }) : null,
    terms ? t.jsx("div", { "data-ow": "dnr-terms", style: row, children: t.jsx("p", { style: { fontSize: 14.5, lineHeight: 1.35 }, children: T("The driver terms are not signed yet. We will ask you to sign them here.", "Aún no ha firmado los términos para conductores. Le pediremos firmarlos aquí.") }) }) : null] });
}
