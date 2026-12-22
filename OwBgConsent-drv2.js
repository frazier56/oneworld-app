import { a as l, j as a, W as t, s as OWSB } from "./index-DpAwH6VP.js";

/* bgc1 (21 Dec 2026, Lee 10:18): background-check consent (Ley 1581 de 2012).
   The check itself runs through Truora once it is connected; until then we only record consent.
   Never say "verified" or "background checked" here. Text version id must match the server
   (ride_bg_consent_record accepts only this id). Consent text: lawyer to review. */
export const OW_BG_TEXT_VERSION = "bgc-2026-12-21-v1";
/* drv2: same text plus one line. Shown and sent together, only when the server accepts it. */
export const OW_BG_TEXT_VERSION2 = "bgc-2026-12-22-v2";
const ENDS = { en: "If you withdraw this authorization or ask us to delete the result, you can no longer drive.", es: "Si retira esta autorización o pide borrar el resultado, ya no podrá conducir." };

const TXT = {
  en: [
    "Before you drive, we check your identity and your judicial and police records in Colombia through our verification provider. We do this for rider safety.",
    "Only One World sees the result. Riders see only a badge that the check was passed. We keep the result while your driver account is open and up to 12 months after you close it.",
    "Under Ley 1581 de 2012 you can see, correct or delete your data, and withdraw this authorization at any time.",
  ],
  es: [
    "Antes de conducir, revisamos su identidad y sus antecedentes judiciales y de policía en Colombia a través de nuestro proveedor de verificación. Lo hacemos por la seguridad de los pasajeros.",
    "Solo One World ve el resultado. Los pasajeros solo ven una insignia de que la revisión se aprobó. Guardamos el resultado mientras su cuenta de conductor esté abierta y hasta 12 meses después de cerrarla.",
    "Según la Ley 1581 de 2012, usted puede conocer, corregir o eliminar sus datos y retirar esta autorización en cualquier momento.",
  ],
};

function row(r) {
  const d = r && !r.error ? (Array.isArray(r.data) ? r.data[0] : r.data) : void 0;
  if (!r || r.error) return "err";
  return d || null;
}

export function OwBgConsent({ e, o, res, nv }) {
  const es = e === "es" || e === "co" || /^es/i.test(String(e)),
    L = es ? "es" : "en";
  const [st, setSt] = l.useState(void 0),
    [ok, setOk] = l.useState(!1),
    [busy, setBusy] = l.useState(!1),
    [err, setErr] = l.useState(null),
    lock = l.useRef(!1);
  l.useEffect(() => {
    if (!o) return;
    let on = !0;
    Promise.resolve(OWSB.rpc("ride_bg_consent_my"))
      .then((r) => on && setSt(row(r)))
      .catch(() => on && setSt("err"));
    return () => {
      on = !1;
    };
  }, [o]);
  const ping = () => {
    try {
      window.dispatchEvent(new Event("ow:bg-consent"));
    } catch (x) {}
  };
  async function call(fn, args) {
    if (lock.current) return;
    lock.current = !0;
    setBusy(!0);
    setErr(null);
    try {
      const r = await OWSB.rpc(fn, args);
      const d = row(r);
      if (d === "err") throw new Error("x");
      setSt(d);
      setOk(!1);
      ping();
    } catch (x) {
      setErr(t(e, "That did not save. Try again.", "No se guardó. Intente de nuevo."));
    }
    lock.current = !1;
    setBusy(!1);
  }
  const active = st && st !== "err" && st.active;
  const when = active
    ? new Date(st.accepted_at).toLocaleDateString(es ? "es-CO" : "en-US", { day: "numeric", month: "long", year: "numeric" })
    : "";
  return a.jsxs("section", {
    "data-ow": "ride-bg-consent",
    "data-state": st === void 0 ? "load" : st === "err" ? "err" : active ? "saved" : "todo",
    className: "card mt-2 !p-4",
    children: [
      (nv ? TXT[L].concat(ENDS[L]) : TXT[L]).map((p, i) => a.jsx("p", { className: "mt-2 text-[13px] leading-snug opacity-80 [overflow-wrap:anywhere]", children: p }, i)),
      st === void 0
        ? a.jsx("p", { className: "mt-3 text-[13px] opacity-60", children: "…" })
        : active
          ? a.jsxs("div", {
              children: [
                a.jsx("p", {
                  role: "status",
                  "data-ow": "ride-bg-consent-saved",
                  className: "mt-3 rounded-xl bg-teal/10 p-3 text-[13px] font-semibold [overflow-wrap:anywhere]",
                  children: t(
                    e,
                    res ? "Authorized on " + when + ". The check is complete." : "Authorized. The check has not run yet.",
                    res ? "Autorizado el " + when + ". La revisión está completa." : "Autorizado. La revisión aún no se ha hecho.",
                  ),
                }),
                a.jsx("button", {
                  type: "button",
                  disabled: busy,
                  "data-ow": "ride-bg-consent-withdraw",
                  onClick: () => call("ride_bg_consent_withdraw"),
                  className: "mt-2 min-h-[44px] text-[13px] font-bold underline opacity-80 disabled:opacity-50",
                  children: busy ? "…" : t(e, "Withdraw consent", "Retirar autorización"),
                }),
              ],
            })
          : a.jsxs("div", {
              children: [
                st && st !== "err" && st.withdrawn_at
                  ? a.jsx("p", { className: "mt-3 text-[12.5px] opacity-70", children: t(e, "You withdrew your consent. You can give it again below.", "Usted retiró su autorización. Puede darla de nuevo abajo.") })
                  : null,
                a.jsxs("label", {
                  className: "ow-edge mt-3 flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border-2 p-3",
                  children: [
                    a.jsx("input", {
                      type: "checkbox",
                      "data-ow": "ride-bg-consent-box",
                      checked: ok,
                      onChange: (ev) => {
                        setOk(ev.target.checked);
                        setErr(null);
                      },
                      className: "mt-0.5 h-5 w-5 shrink-0 accent-teal",
                    }),
                    a.jsx("span", { className: "text-[14px] font-bold leading-snug", children: t(e, "I authorize the background check", "Autorizo la revisión de antecedentes") }),
                  ],
                }),
                err ? a.jsx("p", { role: "alert", className: "mt-2 rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500", children: err }) : null,
                a.jsx("button", {
                  type: "button",
                  disabled: !ok || busy,
                  "data-ow": "ride-bg-consent-save",
                  onClick: () =>
                    call("ride_bg_consent_record", {
                      p_version: nv ? OW_BG_TEXT_VERSION2 : OW_BG_TEXT_VERSION,
                      p_lang: L,
                      p_ua: (typeof navigator !== "undefined" && navigator.userAgent) || null,
                    }),
                  className: "btn-primary mt-3 min-h-[48px] w-full disabled:opacity-50",
                  children: busy ? "…" : t(e, "Save consent", "Guardar autorización"),
                }),
              ],
            }),
    ],
  });
}

/* Small reader for the steps list at the top. */
export function owBgConsentState(r) {
  const d = row(r);
  if (d === "err") return "unk";
  return d && d.active ? "done" : "todo";
}
