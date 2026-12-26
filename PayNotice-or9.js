/* or9 (Lee, 26 Dec 2026, 1:33 a.m.: "I didn't see none of that"; 1:56 a.m.: paying in the app is on for everybody, paying the driver directly stays):
   before a peso request goes out the passenger reads one short notice and taps once. One tap per request screen; nothing is sent until then. */
import { d as RD, a as R, j as t, W as tr } from "./index-DpAwH6VP.js";
export function usePayNotice(l) {
  const T = (a, b) => tr(l, a, b), done = R.useRef(!1), cb = R.useRef(null), go = R.useRef(null), [open, setOpen] = R.useState(!1), box = R.useRef(null);
  R.useEffect(() => { if (!open) return; const pv = document.activeElement, ov = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current && box.current.focus({ preventScroll: !0 }); const k = (e) => e.key === "Escape" && setOpen(!1); document.addEventListener("keydown", k); return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ov; pv && pv.isConnected && pv.focus && pv.focus({ preventScroll: !0 }); }; }, [open]);
  const yes = () => { done.current = !0; setOpen(!1); const f = go.current || cb.current; cb.current = null; f && setTimeout(f, 0); };
  const node = open ? RD.createPortal(t.jsx("div", { "data-ow": "pay-notice", role: "dialog", "aria-modal": "true", "aria-labelledby": "ow-pay-notice-t", style: { position: "fixed", inset: 0, zIndex: 185, display: "flex", alignItems: "flex-end", justifyContent: "center", background: "rgba(0,0,0,.55)" }, onClick: (e) => e.target === e.currentTarget && setOpen(!1), children:
    t.jsxs("div", { ref: box, tabIndex: -1, className: "ow-pay-notice", style: { width: "100%", maxWidth: 560, padding: "20px 18px calc(18px + env(safe-area-inset-bottom))", borderRadius: "24px 24px 0 0", outline: "none" }, children: [
      t.jsx("style", { children: ".ow-pay-notice{background:#FAFAF8;color:#0B0F1A}.dark .ow-pay-notice{background:#1B1E25;color:#FAFAF8}" }),
      t.jsx("h2", { id: "ow-pay-notice-t", style: { fontSize: 22, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-.01em" }, children: T("You pay when the ride ends", "Usted paga al terminar el viaje") }),
      t.jsx("p", { style: { marginTop: 8, fontSize: 16, lineHeight: 1.4, fontWeight: 600 }, children: T("In the app with card, Nequi or bank transfer. Or directly to your driver.", "En la app con tarjeta, Nequi o transferencia. O directamente a su conductor.") }),
      t.jsx("button", { type: "button", "data-ow": "pay-notice-ok", className: "btn-primary", style: { width: "100%", minHeight: 54, marginTop: 16, fontSize: 16.5 }, onClick: yes, children: T("OK, send my request", "Entendido, enviar mi solicitud") }),
      t.jsx("button", { type: "button", "data-ow": "pay-notice-back", className: "ow-tap", style: { display: "block", width: "100%", minHeight: 48, marginTop: 6, border: 0, background: "none", color: "inherit", fontSize: 15, fontWeight: 800 }, onClick: () => setOpen(!1), children: T("Go back", "Volver") })] }) }), document.body) : null;
  return { ok: () => done.current, ask: (f) => { cb.current = f || null; setOpen(!0); }, go, node };
}
