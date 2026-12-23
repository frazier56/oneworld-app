import { a as l, j as a, W as t, s as OWSB } from "./index-DpAwH6VP.js";
import { OwInfoBtn } from "./OwInfo-drv5.js";
import { owTermsOpen } from "./OwDrvApp-drv5.js";

/* drv5 (Lee, 23 Dec 10:47): one sentence and one box inside the ID check. The full text is in the driver terms, section 3, and behind the "i".
   The box is its own permission (Ley 1581 de 2012), separate from accepting the terms. Ticking it saves it. The version id must match ride_bg_consent_record. */
export const OW_BG_TEXT_VERSION3 = "bgc-2026-12-23-v3";
const row = (r) => (!r || r.error ? "err" : (Array.isArray(r.data) ? r.data[0] : r.data) || null);
export function owBgConsentState(r) {
  const d = row(r);
  return d === "err" ? "unk" : d && d.active ? "done" : "todo";
}
export function OwBgConsent({ e, o, res }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e)), L = (x, y) => t(e, x, y),
    [st, setSt] = l.useState(void 0), [bz, setBz] = l.useState(!1), [er, setEr] = l.useState(null), lk = l.useRef(!1), live = l.useRef(!0);
  const read = () => Promise.resolve(OWSB.rpc("ride_bg_consent_my")).then((r) => live.current && setSt(row(r)), () => live.current && setSt("err"));
  l.useEffect(() => { live.current = !0; o && void read(); return () => { live.current = !1; }; }, [o]);
  async function call(fn, args, want) {
    if (lk.current) return;
    lk.current = !0; setBz(!0); setEr(null);
    let d = "err";
    try { d = row(await OWSB.rpc(fn, args)); } catch {}
    if (d === "err") { try { d = row(await OWSB.rpc("ride_bg_consent_my")); } catch {} } /* a lost reply may still have been saved */
    lk.current = !1;
    if (!live.current) return;
    setBz(!1);
    if (d !== "err") setSt(d);
    if (d === "err" || !!(d && d.active) !== want) return setEr(L("That did not save. Try again.", "No se guardó. Intente de nuevo."));
    try { window.dispatchEvent(new Event("ow:bg-consent")); } catch {}
  }
  const on = !!(st && st !== "err" && st.active), title = L("Background check", "Revisión de antecedentes"),
    lines = [
      L("We look you up in public police and court records in Colombia, for passenger safety.", "Lo buscamos en los registros públicos de policía y de la justicia en Colombia, por la seguridad de los pasajeros."),
      L("Only One World sees the result. Passengers see only that you passed.", "Solo One World ve el resultado. Los pasajeros solo ven que usted la aprobó."),
      L("We keep the result while you drive with us and up to 12 months after.", "Guardamos el resultado mientras conduzca con nosotros y hasta 12 meses después."),
      L("You can see it, correct it, delete it or take back your permission at any time (Ley 1581 de 2012). Without it you cannot drive.", "Puede verlo, corregirlo, borrarlo o retirar su autorización cuando quiera (Ley 1581 de 2012). Sin ella no puede conducir."),
    ],
    info = a.jsx(OwInfoBtn, { e, ow: "ride-bg-info", title, lines, action: on ? { label: L("Withdraw permission", "Retirar autorización"), confirm: L("Your request will stop and you cannot drive until you agree again.", "Su solicitud se detendrá y no podrá conducir hasta que autorice de nuevo."), yes: L("Yes, withdraw", "Sí, retirar"), fn: () => void call("ride_bg_consent_withdraw", void 0, !1) } : void 0 }),
    terms = a.jsx("a", { href: "#driver-terms", role: "button", "data-ow": "ride-bg-terms", onClick: (x) => { x.preventDefault(); x.stopPropagation(); owTermsOpen(es, es ? "Revisión de antecedentes" : "Background check"); }, className: "relative font-bold text-teal-deep underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-3 dark:text-teal", children: L("See terms", "Ver términos") });
  return a.jsxs("div", { "data-ow": "ride-bg-consent", "data-state": st === void 0 ? "load" : st === "err" ? "err" : on ? "saved" : "todo", style: { scrollMarginTop: 96, minHeight: 44 }, children: [
    st === void 0 ? null
    : st === "err" ? a.jsxs("p", { className: "text-[13.5px]", children: [L("We could not load your background check permission. ", "No pudimos cargar su autorización de antecedentes. "), a.jsx("button", { type: "button", "data-ow": "ride-bg-retry", onClick: () => { setSt(void 0); void read(); }, className: "min-h-[44px] font-bold underline", children: L("Try again", "Intentar de nuevo") })] })
    : on ? a.jsxs("div", { className: "flex min-h-[44px] items-center gap-2 text-[14.5px] font-bold", children: [a.jsx("span", { "aria-hidden": "true", className: "grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal text-[11px] font-extrabold text-white", children: "✓" }), a.jsx("span", { "data-ow": "ride-bg-consent-saved", className: "min-w-0 flex-1", children: res ? L("Background check complete", "Revisión de antecedentes completa") : L("You agreed to a background check", "Autorizó la revisión de antecedentes") }), info] })
    : a.jsxs("div", { className: "ow-edge flex items-start gap-3 rounded-2xl border-2 p-3", children: [
        a.jsx("input", { type: "checkbox", id: "ow-bg-box", "data-ow": "ride-bg-consent-box", "aria-describedby": "ow-bg-t", checked: bz, disabled: bz, onChange: () => void call("ride_bg_consent_record", { p_version: OW_BG_TEXT_VERSION3, p_lang: es ? "es" : "en", p_ua: (typeof navigator !== "undefined" && navigator.userAgent) || null }, !0), className: "mt-0.5 h-5 w-5 shrink-0 accent-teal" }),
        a.jsxs("div", { className: "min-w-0 flex-1", children: [
          a.jsx("label", { htmlFor: "ow-bg-box", className: "block cursor-pointer text-[14.5px] font-bold leading-snug", children: L("I agree to a background check", "Autorizo la revisión de mis antecedentes") }),
          a.jsxs("p", { id: "ow-bg-t", className: "mt-1 text-[13.5px] leading-snug", children: [a.jsx("label", { htmlFor: "ow-bg-box", className: "cursor-pointer opacity-80", children: L("Before you drive, we check your identity and your police and court records in Colombia. ", "Antes de que conduzca, revisamos su identidad y sus antecedentes judiciales y de policía en Colombia. ") }), terms] }),
        ] }), info] }),
    er ? a.jsx("p", { role: "alert", "data-ow": "ride-bg-err", className: "mt-2 text-[13.5px] font-bold text-rose-600 dark:text-rose-300", children: er }) : null,
  ] });
}
