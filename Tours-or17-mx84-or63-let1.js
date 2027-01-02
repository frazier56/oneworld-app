import { L as OWLocalBank } from "./LocalPayout-j9q8ZuPF-pl5-mx40-or63-let1.js";
import { j, a, d, L, X, al, f, b, W as W$1, c, u as u$1, b7, s } from "./index-DpAwH6VP.js";
const o = j.jsx, u = j.jsxs, W = j.Fragment, { useState: N, useEffect: V, useMemo: Je, useRef: K, useCallback: yr, useContext: wr, useId: Vt, useLayoutEffect: xr, createContext: Nr, createElement: vr, Fragment: kr, forwardRef: _r, memo: Cr, useReducer: Er, Suspense: Sr, isValidElement: Tr, Children: Mr, cloneElement: Pr, useSyncExternalStore: Ar } = a, ee = L, le = X, Ce = al, Gt = () => [new URLSearchParams(f().search)], O = b, l = W$1, U = c, xe = (e, t) => typeof t == "string" ? t : t[e] ?? (e === "co" ? t.es : void 0) ?? t.en ?? Object.values(t)[0];
function Be(e, t, n = true) {
  const [a2, r] = N(void 0);
  return V(() => {
    if (!n) return;
    let s2 = true;
    return e().then((i) => {
      s2 && r(i);
    }).catch(() => {
      s2 && r(void 0);
    }), () => {
      s2 = false;
    };
  }, t), a2;
}
function fe(e, t, n = true, a2) {
  const [r, s2] = N(
    () => ({ data: void 0, error: null })
  ), [i, c2] = N(0), [d2, p] = N(0);
  return V(() => {
    if (!n) return;
    let h = true;
    return s2((b2) => b2.error ? { data: b2.data, error: null } : b2), i !== d2 && p(i), e().then((b2) => {
      h && s2({ data: b2, error: null });
    }).catch((b2) => {
      h && s2((f2) => ({ data: f2.data, error: b2 ?? new Error("failed") }));
    }), () => {
      h = false;
    };
  }, [...t, i]), {
    data: r.data,
    error: r.error,
    /* Loading is the honest middle: enabled, nothing back yet, and nothing has gone wrong. */
    loading: n && r.data === void 0 && !r.error,
    retry: () => c2((h) => h + 1)
  };
}
const vt = d.createPortal;
function Fn({
  title: e,
  body: t,
  lang: n,
  className: a2
}) {
  const [r, s2] = N(false), i = Vt(), { lang: c2 } = O(), d2 = n ?? c2;
  return V(() => {
    if (!r) return;
    const p = (b2) => {
      b2.key === "Escape" && s2(false);
    }, h = window.scrollY, g = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width
    };
    return document.body.style.overflow = "hidden", document.body.style.position = "fixed", document.body.style.top = `-${h}px`, document.body.style.width = "100%", window.addEventListener("keydown", p), () => {
      document.body.style.overflow = g.overflow, document.body.style.position = g.position, document.body.style.top = g.top, document.body.style.width = g.width, window.scrollTo({ top: h, left: 0, behavior: "instant" }), window.removeEventListener("keydown", p);
    };
  }, [r]), /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        onClick: (p) => {
          p.preventDefault(), p.stopPropagation(), s2(true);
        },
        "aria-haspopup": "dialog",
        "aria-expanded": r,
        "aria-label": xe(d2, { en: `What ${e} means`, es: `Qué significa: ${e}`, co: `Qué significa: ${e}`, de: `Was bedeutet ${e}?`, pt: `O que significa ${e}`, ru: `Что означает ${e}`, zh: `${e}是什么意思` }),
        className: `ow-tap -my-2 -mr-1 inline-grid h-11 w-11 shrink-0 place-items-center align-middle ${a2 ?? ""}`,
        children: /* @__PURE__ */ o("span", { className: "grid h-[18px] w-[18px] place-items-center rounded-full border border-current text-[11px] font-black leading-none opacity-45", children: "i" })
      }
    ),
    r && vt(
      /* @__PURE__ */ o(
        "div",
        {
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": i,
          onClick: () => s2(false),
          className: "fixed inset-0 z-[130] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm",
          children: /* @__PURE__ */ u(
            "div",
            {
              onClick: (p) => p.stopPropagation(),
              className: "glass-modal max-h-[80svh] w-full max-w-sm overflow-y-auto rounded-3xl p-5",
              children: [
                /* @__PURE__ */ u("div", { className: "flex items-start justify-between gap-3", children: [
                  /* @__PURE__ */ o("h2", { id: i, className: "min-w-0 text-[16px] font-black leading-tight tracking-tight", children: e }),
                  /* @__PURE__ */ o(
                    "button",
                    {
                      type: "button",
                      onClick: () => s2(false),
                      "aria-label": xe(d2, { en: "Close", es: "Cerrar", co: "Cerrar", de: "Schließen", pt: "Fechar", ru: "Закрыть", zh: "关闭" }),
                      className: "ow-tap grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/5 dark:bg-white/10",
                      children: /* @__PURE__ */ o(
                        "svg",
                        {
                          width: "16",
                          height: "16",
                          viewBox: "0 0 24 24",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "2.2",
                          strokeLinecap: "round",
                          children: /* @__PURE__ */ o("path", { d: "M18 6 6 18M6 6l12 12" })
                        }
                      )
                    }
                  )
                ] }),
                /* @__PURE__ */ o("p", { className: "mt-2.5 text-[13.5px] leading-relaxed opacity-80", children: t })
              ]
            }
          )
        }
      ),
      document.body
    )
  ] });
}
const jn = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, kt = (e, t, n) => /* @__PURE__ */ o("svg", { width: e, height: e, viewBox: "0 0 24 24", className: t, "aria-hidden": true, ...jn, children: n }), zn = ({ size: e = 18, className: t }) => kt(e, t, /* @__PURE__ */ u(W, { children: [
  /* @__PURE__ */ o("path", { d: "M12 21.2s6.6-6.1 6.6-10.6a6.6 6.6 0 1 0-13.2 0C5.4 15.1 12 21.2 12 21.2z" }),
  /* @__PURE__ */ o("circle", { cx: "12", cy: "10.4", r: "2.5" })
] })), qn = ({ size: e = 18, className: t }) => kt(e, t, /* @__PURE__ */ u(W, { children: [
  /* @__PURE__ */ o("rect", { x: "3", y: "5", width: "18", height: "16", rx: "2.4" }),
  /* @__PURE__ */ o("path", { d: "M8 2.8v4.4M16 2.8v4.4M3 10h18" })
] })), Yn = ({ size: e = 18, className: t }) => kt(e, t, /* @__PURE__ */ u(W, { children: [
  /* @__PURE__ */ o("circle", { cx: "12", cy: "12", r: "9" }),
  /* @__PURE__ */ o("path", { d: "m8.2 12.3 2.6 2.6 5-5.4" })
] })), Hn = { en: "Less", es: "Menos", co: "Menos", de: "Weniger", pt: "Menos", ru: "Меньше", zh: "减少" }, Wn = { en: "More", es: "Más", co: "Más", de: "Mehr", pt: "Mais", ru: "Больше", zh: "增加" }, Vn = { en: "Value", es: "Valor", co: "Valor", de: "Wert", pt: "Valor", ru: "Значение", zh: "数值" }, Gn = {
  en: "Optional",
  es: "Opcional",
  co: "Opcional",
  de: "Optional",
  pt: "Opcional",
  ru: "Необязательно",
  zh: "选填"
}, Kn = {
  en: "OPT",
  es: "OPC",
  co: "OPC",
  de: "OPT",
  pt: "OPC",
  ru: "НЕОБ.",
  zh: "选填"
};
function Qn({ short: e, className: t }) {
  const { lang: n } = O();
  return /* @__PURE__ */ o("span", { className: t, children: xe(n, e ? Kn : Gn) });
}
function Le({
  label: e,
  hint: t,
  error: n,
  children: a2,
  optional: r,
  lang: s2
}) {
  return (
    /* This cannot be a wrapping <label>. It contains an InfoDot button and, for Stepper fields,
       two more buttons. Mobile browsers forward a tap anywhere in a label to its first labelable
       descendant, which made tapping the return-day number open the information dialog. */
    /* @__PURE__ */ u("div", { className: "flex h-full flex-col", children: [
      /* @__PURE__ */ o("span", { className: "label flex min-w-0 flex-col items-start gap-0.5", children: /* @__PURE__ */ u("span", { className: "flex min-w-0 max-w-full flex-wrap items-center gap-x-1 gap-y-0.5", children: [
        /* @__PURE__ */ o("span", { className: "min-w-0 break-words [overflow-wrap:anywhere]", children: e }),
        t && /* @__PURE__ */ o("span", { className: "shrink-0 leading-none", children: /* @__PURE__ */ o(Fn, { title: e, body: t, lang: s2 }) }),
        r && /* @__PURE__ */ o(Qn, { className: "shrink-0 rounded-full border border-ink/20 px-1.5 py-[2px] text-[10.5px] font-semibold normal-case leading-none opacity-80 dark:border-white/25" })
      ] }) }),
      /* @__PURE__ */ o("span", { className: "mt-auto block", children: a2 }),
      n && /* @__PURE__ */ o("span", { className: "mt-1 block text-[11.5px] font-semibold leading-relaxed text-red-500", children: n })
    ] })
  );
}
function Xe({
  value: e,
  options: t,
  onChange: n,
  className: a2 = "",
  size: r = "md"
}) {
  const s2 = K(null), [i, c2] = N(null);
  V(() => {
    const p = () => {
      const h = s2.current;
      if (!h) return;
      const g = h.querySelector('[data-active="1"]');
      g && c2({ left: g.offsetLeft, width: g.offsetWidth });
    };
    return p(), window.addEventListener("resize", p), document.fonts?.ready?.then?.(p), () => window.removeEventListener("resize", p);
  }, [e, t.length]);
  const d2 = r === "sm" ? "py-1.5 text-[12.5px]" : "py-2.5 text-[13.5px]";
  return /* @__PURE__ */ u(
    "div",
    {
      ref: s2,
      role: "tablist",
      className: `relative flex rounded-2xl border border-ink/10 bg-ink/[0.07] p-1 dark:border-white/[0.12] dark:bg-black/30 ${a2}`,
      children: [
        i && /* @__PURE__ */ o(
          "span",
          {
            "aria-hidden": true,
            className: "absolute top-1 bottom-1 rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.10),0_6px_14px_-6px_rgba(0,0,0,0.30)] ring-1 ring-black/[0.06] transition-all duration-200 dark:bg-[#3B3E4B] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_6px_14px_-6px_rgba(0,0,0,0.7)] dark:ring-white/[0.16]",
            style: { left: i.left, width: i.width }
          }
        ),
        t.map((p) => /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": p.value === e,
            "data-active": p.value === e ? "1" : "0",
            onClick: () => n(p.value),
            className: `ow-tap relative z-[1] flex-1 rounded-xl px-2 font-bold transition ${d2} ${p.value === e ? "font-extrabold text-ink dark:text-white" : "opacity-50"}`,
            children: p.label
          },
          p.value
        ))
      ]
    }
  );
}
function re({
  value: e,
  onChange: t,
  min: n = 0,
  max: a2 = 99,
  step: r = 1,
  coarse: s2,
  suffix: i,
  placeholder: c2 = "—",
  editable: d2 = false,
  inputLabel: p,
  zeroLabel: h
}) {
  const { lang: g } = O(), b2 = e === null || Number.isNaN(e), f2 = (I) => Math.min(a2, Math.max(n, I)), x = (I) => r < 1 ? Number((Math.round(I / r) * r).toFixed(2)) : Math.round(I), k = (I) => t(f2(x(I))), C = K(null), w = K(null), m = K(false), y = K(0), v = K(e);
  v.current = e;
  const E = () => {
    const I = s2 ?? r * 10, A = y.current;
    return Math.max(1, Math.round(I * (A < 6 ? 1 : A < 18 ? 2.5 : 5)));
  }, _ = () => {
    C.current != null && (window.clearTimeout(C.current), C.current = null), w.current != null && (window.clearInterval(w.current), w.current = null);
  }, M = (I, A) => {
    A.currentTarget.setPointerCapture?.(A.pointerId), m.current = false, y.current = 0, C.current = window.setTimeout(() => {
      w.current = window.setInterval(() => {
        m.current = true;
        const R = v.current == null || Number.isNaN(v.current) ? n : v.current;
        t(f2(x(R + I * E()))), y.current += 1;
      }, 90);
    }, 380);
  }, L2 = (I) => {
    if (_(), m.current) {
      m.current = false;
      return;
    }
    k((e ?? (I > 0 ? n - r : n)) + I * r);
  };
  V(() => _, []);
  const D = b2 ? "" : e === 0 && h ? h : Number.isInteger(e) ? String(e) : e.toLocaleString(g === "es" || g === "co" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }), F = "ow-tap grid h-12 w-12 shrink-0 select-none place-items-center text-[19px] font-black leading-none disabled:opacity-25 transition";
  return /* @__PURE__ */ u("div", { className: "flex h-12 items-stretch overflow-hidden rounded-xl border ow-edge", children: [
    /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        "aria-label": xe(g, Hn),
        disabled: !b2 && e <= n,
        style: { touchAction: "none" },
        onPointerDown: (I) => M(-1, I),
        onPointerUp: () => L2(-1),
        onPointerCancel: _,
        onPointerLeave: _,
        className: `${F} border-r border-ink/10 hover:bg-ink/[0.04] dark:border-white/[0.12] dark:hover:bg-white/[0.06]`,
        children: "−"
      }
    ),
    /* @__PURE__ */ u("div", { className: "flex min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden whitespace-nowrap bg-ink/[0.025] px-2 dark:bg-white/[0.04]", children: [
      d2 ? /* @__PURE__ */ o(
        "input",
        {
          type: "number",
          inputMode: "decimal",
          "aria-label": p ?? xe(g, Vn),
          min: n,
          max: a2,
          step: r,
          value: b2 ? "" : e ?? "",
          placeholder: c2,
          onChange: (I) => {
            if (I.target.value === "") {
              t(null);
              return;
            }
            const A = Number(I.target.value);
            Number.isFinite(A) && t(A);
          },
          onBlur: () => {
            !b2 && e != null && k(e);
          },
          className: `min-w-0 flex-1 bg-transparent text-center font-extrabold leading-none tabular-nums outline-none ${b2 ? "opacity-45" : ""}`,
          style: { fontSize: rt(String(b2 ? c2 ?? "" : e ?? ""), i) }
        }
      ) : /* @__PURE__ */ o(
        "span",
        {
          className: `font-extrabold leading-none tabular-nums ${b2 ? "opacity-45" : ""}`,
          style: { fontSize: rt(String(b2 ? c2 ?? "" : D), i) },
          children: b2 ? c2 : D
        }
      ),
      i && !b2 && !(e === 0 && h) && /* @__PURE__ */ o(
        "span",
        {
          className: "font-semibold leading-none opacity-55",
          style: { fontSize: rt(String(e ?? ""), i) * Kt },
          children: i
        }
      )
    ] }),
    /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        "aria-label": xe(g, Wn),
        disabled: !b2 && e >= a2,
        style: { touchAction: "none" },
        onPointerDown: (I) => M(1, I),
        onPointerUp: () => L2(1),
        onPointerCancel: _,
        onPointerLeave: _,
        className: `${F} border-l border-ink/10 hover:bg-ink/[0.04] dark:border-white/[0.12] dark:hover:bg-white/[0.06]`,
        children: "+"
      }
    )
  ] });
}
function We({
  on: e,
  onChange: t,
  label: n,
  note: a2
}) {
  return /* @__PURE__ */ u(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": e,
      onClick: () => t(!e),
      className: "ow-edge ow-tap flex w-full items-start gap-3 rounded-xl border p-3 text-left transition hover:bg-brand/[0.04] ",
      children: [
        /* @__PURE__ */ o("span", { className: `mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border text-white transition ${e ? "border-transparent bg-brand" : "border-ink/30 dark:border-white/30"}`, children: e && /* @__PURE__ */ o(Yn, { size: 12 }) }),
        /* @__PURE__ */ u("span", { className: "min-w-0", children: [
          /* @__PURE__ */ o("span", { className: "block text-[13.5px] font-bold", children: n }),
          a2 && /* @__PURE__ */ o("span", { className: "mt-0.5 block text-[11.5px] leading-relaxed opacity-55", children: a2 })
        ] })
      ]
    }
  );
}
const Jn = 46, Xn = 0.66, Kt = 0.78, Zn = 0.62, ea = 4, ot = 16, ta = 10;
function rt(e, t) {
  const n = e ?? "", a2 = t ?? "";
  if (!n) return ot;
  const r = n.length * Xn + (a2 ? a2.length * Zn * Kt : 0), s2 = Jn - (a2 ? ea : 0);
  if (r <= 0) return ot;
  const i = s2 / r;
  return Math.max(ta, Math.min(ot, Math.floor(i * 10) / 10));
}
const na = { sm: 16, md: 22, lg: 26 };
function mt({
  dir: e = "down",
  size: t = "md",
  open: n,
  className: a2 = "",
  color: r = "currentColor"
}) {
  const s2 = na[t], c2 = { down: 0, left: 90, up: 180, right: 270 }[e] + (n ? 180 : 0);
  return /* @__PURE__ */ o(
    "svg",
    {
      width: s2,
      height: s2,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: r,
      strokeWidth: "2.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      className: `shrink-0 transition-transform duration-200 ${a2}`,
      style: { transform: `rotate(${c2}deg)` },
      children: /* @__PURE__ */ o("path", { d: "M6 9l6 6 6-6" })
    }
  );
}
function aa(e, t) {
  const n = K(null), a2 = K(t);
  return a2.current = t, V(() => {
    const r = n.current;
    if (!r) return;
    const s2 = document.activeElement instanceof HTMLElement ? document.activeElement : null, i = (h) => h.getClientRects().length > 0 && getComputedStyle(h).visibility !== "hidden", c2 = () => Array.from(r.querySelectorAll(
      'button,a[href],input,select,textarea,[tabindex],video[controls],audio[controls],[contenteditable="true"]'
    )).filter((h) => h.tabIndex >= 0 && !h.matches(":disabled,[inert], [inert] *") && i(h)), d2 = requestAnimationFrame(() => {
      r.contains(document.activeElement) || (c2()[0] ?? r).focus({ preventScroll: true });
    }), p = (h) => {
      if (h.defaultPrevented) return;
      const g = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')).filter(i), b2 = g[g.length - 1];
      if (b2 && b2 !== r && !r.contains(b2)) return;
      if (h.key === "Escape") {
        h.preventDefault(), h.stopPropagation(), a2.current();
        return;
      }
      if (h.key !== "Tab") return;
      const f2 = c2(), x = f2[0], k = f2[f2.length - 1];
      if (!x) {
        h.preventDefault(), r.focus();
        return;
      }
      !r.contains(document.activeElement) || document.activeElement === r ? (h.preventDefault(), (h.shiftKey ? k : x).focus()) : h.shiftKey && document.activeElement === x ? (h.preventDefault(), k.focus()) : !h.shiftKey && document.activeElement === k && (h.preventDefault(), x.focus());
    };
    return document.addEventListener("keydown", p), () => {
      cancelAnimationFrame(d2), document.removeEventListener("keydown", p), s2?.isConnected && s2.focus({ preventScroll: true });
    };
  }, [e]), n;
}
const Qt = {
  choose: "Choose an option",
  search: "Search…",
  searchOptions: "Search options",
  empty: "No matching options",
  date: "Pick a date",
  time: "Pick a time",
  hour: "Hour",
  minute: "Minute",
  previousMonth: "Previous month",
  nextMonth: "Next month"
}, It = {
  choose: "Elija una opción",
  search: "Buscar…",
  searchOptions: "Buscar opciones",
  empty: "No hay opciones coincidentes",
  date: "Elija una fecha",
  time: "Elija una hora",
  hour: "Hora",
  minute: "Minuto",
  previousMonth: "Mes anterior",
  nextMonth: "Mes siguiente"
}, oa = {
  en: Qt,
  co: It,
  es: It,
  de: { choose: "Option auswählen", search: "Suchen…", searchOptions: "Optionen suchen", empty: "Keine passenden Optionen", date: "Datum auswählen", time: "Uhrzeit auswählen", hour: "Stunde", minute: "Minute", previousMonth: "Vorheriger Monat", nextMonth: "Nächster Monat" },
  ru: { choose: "Выберите вариант", search: "Поиск…", searchOptions: "Поиск вариантов", empty: "Подходящих вариантов нет", date: "Выберите дату", time: "Выберите время", hour: "Час", minute: "Минута", previousMonth: "Предыдущий месяц", nextMonth: "Следующий месяц" },
  zh: { choose: "选择选项", search: "搜索…", searchOptions: "搜索选项", empty: "没有匹配的选项", date: "选择日期", time: "选择时间", hour: "小时", minute: "分钟", previousMonth: "上个月", nextMonth: "下个月" },
  pt: { choose: "Escolha uma opção", search: "Buscar…", searchOptions: "Buscar opções", empty: "Nenhuma opção encontrada", date: "Escolha uma data", time: "Escolha um horário", hour: "Hora", minute: "Minuto", previousMonth: "Mês anterior", nextMonth: "Próximo mês" }
}, ie = (e) => oa[e] ?? Qt, ra = (e) => e === "co" ? "es-CO" : e, st = /* @__PURE__ */ new Map(), Dt = /* @__PURE__ */ new Set();
typeof window < "u" && window.addEventListener("storage", (e) => {
  try {
    if (e.storageArea !== localStorage) return;
  } catch {
    return;
  }
  e.key === null ? (st.clear(), Dt.clear()) : (Dt.delete(e.key), e.newValue === null ? st.delete(e.key) : st.set(e.key, e.newValue));
});
const ht = [
  { code: "COP", symbol: "$", name: "Colombian peso", flag: "co", decimals: 0 },
  { code: "USD", symbol: "$", name: "US dollar", flag: "us", decimals: 2 },
  { code: "EUR", symbol: "€", name: "Euro", flag: "eu", decimals: 2 },
  { code: "GBP", symbol: "£", name: "Pound sterling", flag: "gb", decimals: 2 },
  { code: "CAD", symbol: "$", name: "Canadian dollar", flag: "ca", decimals: 2 },
  { code: "AUD", symbol: "$", name: "Australian dollar", flag: "au", decimals: 2 },
  { code: "CHF", symbol: "Fr", name: "Swiss franc", flag: "ch", decimals: 2 },
  { code: "AED", symbol: "د.إ", name: "UAE dirham", flag: "ae", decimals: 2 },
  { code: "RUB", symbol: "₽", name: "Russian rouble", flag: "ru", decimals: 0 },
  { code: "PLN", symbol: "zł", name: "Polish złoty", flag: "pl", decimals: 2 },
  { code: "BRL", symbol: "R$", name: "Brazilian real", flag: "br", decimals: 2 },
  { code: "MXN", symbol: "$", name: "Mexican peso", flag: "mx", decimals: 2 },
  { code: "ARS", symbol: "$", name: "Argentine peso", flag: "ar", decimals: 0 },
  { code: "CLP", symbol: "$", name: "Chilean peso", flag: "cl", decimals: 0 },
  { code: "PEN", symbol: "S/", name: "Peruvian sol", flag: "pe", decimals: 2 },
  { code: "JPY", symbol: "¥", name: "Japanese yen", flag: "jp", decimals: 0 },
  { code: "CNY", symbol: "¥", name: "Chinese yuan", flag: "cn", decimals: 2 },
  { code: "INR", symbol: "₹", name: "Indian rupee", flag: "in", decimals: 0 },
  { code: "KRW", symbol: "₩", name: "South Korean won", flag: "kr", decimals: 0 },
  { code: "ILS", symbol: "₪", name: "Israeli shekel", flag: "il", decimals: 2 },
  { code: "TRY", symbol: "₺", name: "Turkish lira", flag: "tr", decimals: 2 },
  { code: "ZAR", symbol: "R", name: "South African rand", flag: "za", decimals: 2 },
  /* 12 Nov 2026 (OnePay currency picker, Lee): members paying from Thailand. */
  { code: "THB", symbol: "฿", name: "Thai baht", flag: "th", decimals: 2 }
];
ht.map((e) => e.code);
const sa = {
  en: "en-US",
  co: "es-CO",
  es: "es-ES",
  de: "de-DE",
  ru: "ru-RU",
  zh: "zh-CN",
  pt: "pt-BR"
}, ia = (e) => sa[e] ?? "en-US";
function la(e, t) {
  const n = ia(t), a2 = e.toLocaleDateString(n, { month: "long", year: "numeric" });
  return a2.charAt(0).toLocaleUpperCase(n) + a2.slice(1);
}
(() => {
  const e = /* @__PURE__ */ new Map();
  for (const n of ht) e.set(n.symbol, (e.get(n.symbol) ?? 0) + 1);
  const t = ht.filter((n) => (e.get(n.symbol) ?? 0) > 1).map((n) => n.code);
  return new Set(t.filter((n) => n !== "USD"));
})();
function Jt({ children: e, onClose: t, label: n }) {
  const a2 = aa(true, t);
  return vt(
    /* @__PURE__ */ o(
      "div",
      {
        ref: a2,
        tabIndex: -1,
        role: "dialog",
        "aria-modal": "true",
        "aria-label": n,
        className: "fixed inset-0 z-[2600] flex items-center justify-center bg-black/40 px-6",
        onClick: t,
        children: /* @__PURE__ */ o("div", { className: "glass-modal w-full max-w-[320px] rounded-3xl p-4 shadow-2xl", onClick: (r) => r.stopPropagation(), children: e })
      }
    ),
    document.body
  );
}
function ca({ value: e, onChange: t, invalid: n, min: a2, max: r }) {
  const { lang: s2 } = O(), [i, c2] = N(false), [d2, p] = N(() => {
    const m = e ? /* @__PURE__ */ new Date(e + "T00:00") : /* @__PURE__ */ new Date();
    return { y: m.getFullYear(), m: m.getMonth() };
  }), h = ra(s2), g = a2 === void 0 ? (() => {
    const m = /* @__PURE__ */ new Date();
    return m.setHours(0, 0, 0, 0), m;
  })() : a2 ? /* @__PURE__ */ new Date(a2 + "T00:00") : null, b2 = r ? /* @__PURE__ */ new Date(r + "T00:00") : null, f2 = /* @__PURE__ */ new Date();
  f2.setHours(0, 0, 0, 0);
  const x = Je(() => {
    const m = new Date(d2.y, d2.m, 1), y = Array(m.getDay()).fill(null);
    for (let v = 1; v <= new Date(d2.y, d2.m + 1, 0).getDate(); v++) y.push(new Date(d2.y, d2.m, v));
    return y;
  }, [d2]), k = (m) => `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(m.getDate()).padStart(2, "0")}`, C = e ? (/* @__PURE__ */ new Date(e + "T00:00")).toLocaleDateString(h, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : ie(s2).date, w = [...Array(7)].map((m, y) => new Date(2023, 0, y + 1).toLocaleDateString(h, { weekday: "narrow" }));
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u(
      "button",
      {
        type: "button",
        onClick: () => c2(true),
        className: `input flex items-center justify-between text-left ${e ? "" : "opacity-50"}${n ? " !border-red-400 ring-2 ring-red-300/50" : ""}`,
        children: [
          /* @__PURE__ */ u("span", { className: "inline-flex items-center gap-1.5", children: [
            /* @__PURE__ */ o(qn, { size: 14, className: "opacity-70" }),
            C
          ] }),
          /* @__PURE__ */ o(mt, { className: "text-brand-deep dark:text-brand-light" })
        ]
      }
    ),
    i && /* @__PURE__ */ u(Jt, { label: ie(s2).date, onClose: () => c2(false), children: [
      /* @__PURE__ */ u("div", { className: "mb-2 flex items-center justify-between px-1", children: [
        /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            "aria-label": ie(s2).previousMonth,
            onClick: () => p((m) => ({ y: m.m === 0 ? m.y - 1 : m.y, m: m.m === 0 ? 11 : m.m - 1 })),
            className: "grid h-9 w-9 place-items-center rounded-full text-lg text-brand hover:bg-brand/10",
            children: "‹"
          }
        ),
        /* @__PURE__ */ o("p", { className: "font-bold", children: la(new Date(d2.y, d2.m, 1), s2) }),
        /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            "aria-label": ie(s2).nextMonth,
            onClick: () => p((m) => ({ y: m.m === 11 ? m.y + 1 : m.y, m: m.m === 11 ? 0 : m.m + 1 })),
            className: "grid h-9 w-9 place-items-center rounded-full text-brand hover:bg-brand/10",
            children: /* @__PURE__ */ o(mt, { dir: "right", size: "sm", className: "text-brand-deep dark:text-brand-light" })
          }
        )
      ] }),
      /* @__PURE__ */ u("div", { className: "grid grid-cols-7 gap-0.5 text-center", children: [
        w.map((m, y) => /* @__PURE__ */ o("span", { className: "py-1 text-[10px] font-bold uppercase opacity-40", children: m }, y)),
        x.map((m, y) => {
          if (!m) return /* @__PURE__ */ o("span", {}, y);
          const v = g !== null && m < g || b2 !== null && m > b2, E = e === k(m), _ = m.getTime() === f2.getTime();
          return /* @__PURE__ */ o(
            "button",
            {
              type: "button",
              disabled: v,
              onClick: () => {
                t(k(m)), c2(false);
              },
              className: `grid aspect-square place-items-center rounded-full text-sm font-semibold transition
                    ${E ? "bg-brand text-white" : _ ? "ring-1 ring-brand text-brand" : v ? "opacity-25" : "hover:bg-brand/10"}`,
              children: m.getDate()
            },
            y
          );
        })
      ] })
    ] })
  ] });
}
function da({ value: e, onChange: t, defaultTime: n = "09:00" }) {
  const { lang: a2 } = O(), r = Array.from({ length: 12 }, (p, h) => h + 1), s2 = ["00", "15", "30", "45"];
  V(() => {
    e || t(n);
  }, []);
  const i = Je(() => {
    if (!e) return { h: 9, m: "00", ampm: "AM" };
    const [p, h] = e.split(":");
    let g = parseInt(p);
    const b2 = g >= 12 ? "PM" : "AM";
    return g > 12 && (g -= 12), g === 0 && (g = 12), { h: g, m: h || "00", ampm: b2 };
  }, [e]), c2 = (p, h, g) => {
    let b2 = p;
    g === "PM" && p !== 12 && (b2 = p + 12), g === "AM" && p === 12 && (b2 = 0), t(`${String(b2).padStart(2, "0")}:${h}`);
  }, d2 = "!w-[92px] shrink-0 !px-2.5 !justify-center text-center font-semibold";
  return /* @__PURE__ */ u("div", { className: "flex items-center gap-1.5", children: [
    /* @__PURE__ */ o(
      Rt,
      {
        value: String(i.h),
        ariaLabel: ie(a2).hour,
        onChange: (p) => c2(Number(p), i.m, i.ampm),
        options: r.map((p) => ({ value: String(p), label: String(p).padStart(2, "0") })),
        className: d2
      }
    ),
    /* @__PURE__ */ o("span", { className: "text-lg font-bold opacity-50", children: ":" }),
    /* @__PURE__ */ o(
      Rt,
      {
        value: i.m,
        ariaLabel: ie(a2).minute,
        onChange: (p) => c2(i.h, p, i.ampm),
        options: s2.map((p) => ({ value: p, label: p })),
        className: d2
      }
    ),
    /* @__PURE__ */ o("div", { className: "flex overflow-hidden rounded-xl border ow-edge", children: ["AM", "PM"].map((p) => /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        onClick: () => c2(i.h, i.m, p),
        className: `min-w-[46px] px-3 py-2.5 text-xs font-bold transition ${i.ampm === p ? "bg-brand text-white" : "bg-ink/5 opacity-70 hover:bg-brand/10 dark:bg-white/10"}`,
        children: p
      },
      p
    )) })
  ] });
}
function Rt({ value: e, options: t, onChange: n, ariaLabel: a2, className: r = "", triggerLabel: s2, searchable: i }) {
  const { lang: c2 } = O(), d2 = K(null), p = K(null), h = () => {
    b2(false), x(""), d2.current?.focus();
  }, [g, b2] = N(false), [f2, x] = N("");
  V(() => {
    g && p.current?.querySelector("input,button:not([disabled])")?.focus();
  }, [g]);
  const k = t.find((w) => w.value === e), C = i && f2 ? t.filter((w) => (w.search ?? String(w.label ?? w.value)).toLowerCase().includes(f2.toLowerCase())) : t;
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u(
      "button",
      {
        ref: d2,
        type: "button",
        onClick: () => b2(true),
        "aria-label": a2,
        "aria-haspopup": "dialog",
        "aria-expanded": g,
        className: `input flex items-center justify-between gap-1 text-left ${r}`,
        children: [
          /* @__PURE__ */ o("span", { className: "truncate", children: s2 ?? k?.label ?? e }),
          /* @__PURE__ */ o(mt, { className: "text-brand-deep dark:text-brand-light" })
        ]
      }
    ),
    g && /* @__PURE__ */ o(Jt, { label: a2 ?? ie(c2).choose, onClose: h, children: /* @__PURE__ */ u("div", { ref: p, children: [
      a2 && /* @__PURE__ */ o("p", { className: "mb-2 px-1 font-bold", children: a2 }),
      i && /* @__PURE__ */ o(
        "input",
        {
          value: f2,
          onChange: (w) => x(w.target.value),
          autoFocus: true,
          placeholder: ie(c2).search,
          "aria-label": ie(c2).searchOptions,
          className: "input mb-2 w-full text-sm"
        }
      ),
      /* @__PURE__ */ u("div", { className: "max-h-[50svh] space-y-1 overflow-y-auto pr-1", children: [
        C.length === 0 && /* @__PURE__ */ o("p", { role: "status", className: "px-3 py-2.5 text-sm opacity-70", children: ie(c2).empty }),
        C.map((w) => /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            disabled: w.disabled,
            onClick: () => {
              n(w.value), h();
            },
            className: `flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${w.value === e ? "bg-brand text-white" : w.disabled ? "opacity-35" : "hover:bg-brand/10"}`,
            children: [
              w.label,
              w.value === e && /* @__PURE__ */ o("span", { children: "✓" })
            ]
          },
          w.value
        ))
      ] })
    ] }) })
  ] });
}
const Xt = "AIzaSyBNmCKEpuHtfesCkAeOqigYCYarJ5E85gY";
let Se = null;
function Ve() {
  const e = window;
  return e.google?.maps?.places ? Promise.resolve(e.google) : Se || (Se = new Promise((t, n) => {
    const a2 = (i) => {
      Se = null, n(i);
    }, r = "__owlGmapsReady";
    e[r] = () => {
      if (delete e[r], e.google?.maps?.places) return t(e.google);
      e.google?.maps?.importLibrary ? e.google.maps.importLibrary("places").then(() => t(e.google), () => a2(new Error("places-missing"))) : a2(new Error("places-missing"));
    };
    const s2 = document.createElement("script");
    s2.src = `https://maps.googleapis.com/maps/api/js?key=${Xt}&libraries=places&loading=async&callback=${r}`, s2.async = true, s2.onerror = () => a2(new Error("maps-load-failed")), document.head.appendChild(s2);
  }), Se);
}
const Ue = (e, ...t) => {
  for (const n of t) {
    const a2 = e.find((r) => r.types?.includes(n));
    if (a2?.long_name) return a2;
  }
  return null;
};
function ua(e, t = []) {
  const n = Ue(e, "country"), a2 = Ue(e, "locality", "postal_town", "administrative_area_level_3", "administrative_area_level_2"), r = ["street_address", "premise", "subpremise", "route", "street_number", "establishment", "point_of_interest", "intersection"];
  return {
    country: String(n?.short_name ?? "").toUpperCase(),
    countryName: String(n?.long_name ?? ""),
    region: String(Ue(e, "administrative_area_level_1")?.long_name ?? ""),
    city: String(a2?.long_name ?? ""),
    neighbourhood: String(Ue(e, "neighborhood", "sublocality_level_1", "sublocality", "colloquial_area")?.long_name ?? ""),
    precise: t.some((s2) => r.includes(s2)) || e.some((s2) => s2.types?.some((i) => i === "route" || i === "street_number" || i === "premise"))
  };
}
async function pa(e) {
  try {
    const t = await Ve();
    return await new Promise((n) => new t.maps.Geocoder().geocode({ placeId: e }, (a2, r) => {
      const s2 = r === "OK" ? a2?.[0] : null;
      n(s2 ? ua(s2.address_components ?? [], s2.types ?? []) : null);
    }));
  } catch {
    return null;
  }
}
let Lt = false;
function Ut({
  value: e,
  onChange: t,
  onSelect: n,
  onSelectParts: a2,
  placeholder: r,
  className: s2 = "input",
  variant: i = "address",
  countries: c2,
  bias: d2,
  id: p,
  ariaLabel: h,
  disabled: g = false,
  onCountry: b2,
  onDetails: f2
}) {
  const { lang: x } = O(), k = Vt(), C = K(0), [w, m] = N(-1);
  V(() => {
    g && (C.current++, _(false));
  }, [g]);
  const [y, v] = N([]), [E, _] = N(false), [M, L2] = N(false), [D, F] = N(null), I = K(null), A = K(null), R = K(null), j2 = K(null), T = K(null), H = () => {
    const S = R.current?.getBoundingClientRect();
    S && F({ left: S.left, top: S.bottom + 4, width: S.width });
  };
  V(() => {
    let S = false;
    Ve().then((oe) => {
      S || (I.current = new oe.maps.places.AutocompleteService(), T.current = new oe.maps.places.AutocompleteSessionToken());
    }).catch(() => {
    });
    const q = (oe) => {
      const se = oe.target;
      !R.current?.contains(se) && !j2.current?.contains(se) && _(false);
    };
    return document.addEventListener("click", q), () => {
      S = true, document.removeEventListener("click", q);
    };
  }, []), V(() => {
    if (!E) return;
    H();
    const S = () => H();
    return window.addEventListener("scroll", S, true), window.addEventListener("resize", S), () => {
      window.removeEventListener("scroll", S, true), window.removeEventListener("resize", S);
    };
  }, [E]);
  const P = async () => {
    const S = (d2 || "").trim();
    if (!S) return null;
    if (A.current?.for === S) return A.current.loc;
    try {
      const q = await Ve(), se = (await new Promise((ge) => new q.maps.Geocoder().geocode(
        { address: S, ...c2?.length ? { componentRestrictions: { country: c2[0] } } : {} },
        (de, $) => ge($ === "OK" && de?.length ? de[0] : null)
      )))?.geometry?.location ?? null;
      return A.current = { for: S, loc: se }, se;
    } catch {
      return null;
    }
  }, B = async (S) => {
    const q = ++C.current;
    m(-1);
    const oe = I.current;
    if (!oe || S.trim().length < 3) {
      v([]), _(false);
      return;
    }
    const se = await P();
    q === C.current && oe.getPlacePredictions(
      {
        input: S,
        sessionToken: T.current,
        /* `(cities)` is Google's own collection for locality + administrative_area_level_3. It is
           what makes a city field return "Medellín, Antioquia, Colombia" instead of every street
           in it — Lee, 11 Aug: *"the city should be based on Google places."* */
        /* ── THE NEIGHBOURHOOD VARIANT (Lee, 12 Aug 2026) ────────────────────────────────
                   *"When you type in the neighbourhood it should give you the Google places for the
                   neighbourhood."*
        
                   `(regions)` is Google's collection for locality, sublocality, postal_code and
                   NEIGHBORHOOD — the only prediction type that returns "El Poblado" as a place rather
                   than as a street match. `(cities)` excludes it and `geocode` buries it under every
                   address in the barrio, which is why typing a barrio into the city field never worked.
        
                   `neighborhood` alone is NOT a valid standalone type for the Autocomplete service, so
                   the collection is the right call here rather than a narrower filter. Bias the request
                   to the chosen city and the six real answers come back first. */
        types: i === "establishment" ? ["establishment"] : i === "city" ? ["(cities)"] : i === "neighbourhood" ? ["(regions)"] : ["geocode"],
        ...c2?.length ? { componentRestrictions: { country: c2 } } : {},
        /* 30km covers a metropolitan area — the Aburrá valley end to end — without excluding a
           suburb somebody would reasonably call part of the city. */
        ...se ? { locationBias: { center: se, radius: 3e4 } } : {}
      },
      (ge, de) => {
        if (q === C.current && (de !== "OK" && de !== "ZERO_RESULTS" && (Lt || (Lt = true, console.error(
          `[shell] Google Places refused the request: ${de}. Address autocomplete is OFF across every product until this is fixed — check that billing is enabled on the Google Cloud project and that the Places API is on for key ${"…" + String(Xt).slice(-6)}. Typing an address by hand still works.`
        )), L2(true)), q === C.current)) {
          if (de !== "OK" || !ge?.length) {
            v([]), _(false);
            return;
          }
          L2(false), v(ge.slice(0, 6).map(($) => ({
            id: $.place_id,
            text: $.description,
            main: $.structured_formatting?.main_text ?? $.description,
            secondary: $.structured_formatting?.secondary_text ?? ""
          }))), H(), _(true);
        }
      }
    );
  }, z = (S) => {
    g || (C.current++, t(S.text), n?.(S.text), a2?.({ name: S.main, address: S.secondary, full: S.text, placeId: S.id }), v([]), _(false), (b2 || f2) && S.id && pa(S.id).then((q) => {
      q && (q.country && b2?.(q.country, q.countryName || q.country), f2?.(q));
    }));
  };
  return /* @__PURE__ */ u("div", { ref: R, className: "relative", children: [
    /* @__PURE__ */ o(
      "input",
      {
        id: p,
        "aria-label": h,
        disabled: g,
        role: "combobox",
        "aria-autocomplete": "list",
        "aria-expanded": E && !g,
        "aria-controls": E ? k : void 0,
        "aria-activedescendant": E && w >= 0 ? `${k}-${w}` : void 0,
        onKeyDown: (S) => {
          if (S.key === "Escape") {
            E && (S.preventDefault(), S.stopPropagation()), C.current++, _(false);
            return;
          }
          if (S.key === "Tab") {
            C.current++, _(false);
            return;
          }
          !E || !y.length || (S.key === "ArrowDown" || S.key === "ArrowUp" ? (S.preventDefault(), m((q) => (q + (S.key === "ArrowDown" ? 1 : -1) + y.length) % y.length)) : S.key === "Enter" && w >= 0 ? (S.preventDefault(), z(y[w])) : S.key === "Tab" && _(false));
        },
        className: s2 + " pr-9",
        value: e,
        placeholder: r,
        onChange: (S) => {
          t(S.target.value), B(S.target.value);
        },
        onFocus: () => {
          y.length > 0 && (H(), _(true));
        },
        autoComplete: "off"
      }
    ),
    e && /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        disabled: g,
        onClick: () => {
          C.current++, t(""), v([]), _(false);
        },
        "aria-label": l(x, "Clear", "Borrar"),
        className: "ow-tap absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center",
        children: /* @__PURE__ */ o("span", { "aria-hidden": true, className: "grid h-6 w-6 place-items-center rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ o(
          "svg",
          {
            width: "10",
            height: "10",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "3",
            strokeLinecap: "round",
            children: /* @__PURE__ */ o("path", { d: "M6 6l12 12M18 6L6 18" })
          }
        ) })
      }
    ),
    M && /* @__PURE__ */ o("p", { className: "mt-1 text-[11px] leading-snug opacity-50", children: l(x, "Suggestions are unavailable. You can enter the location manually.", "Las sugerencias no están disponibles. Puede escribir la ubicación manualmente.") }),
    E && !g && y.length > 0 && D && vt(
      /* @__PURE__ */ o(
        "div",
        {
          ref: j2,
          id: k,
          role: "listbox",
          "aria-label": h ?? l(x, "Locations", "Ubicaciones"),
          style: { position: "fixed", left: D.left, top: D.top, width: D.width, zIndex: 170 },
          className: "max-h-64 overflow-y-auto rounded-xl border border-ink/10 bg-white shadow-xl dark:border-white/10 dark:bg-[#111827]",
          children: y.map((S, q) => /* @__PURE__ */ u(
            "button",
            {
              type: "button",
              id: `${k}-${q}`,
              role: "option",
              "aria-selected": w === q,
              tabIndex: -1,
              className: `block w-full px-3.5 py-2.5 text-left text-sm hover:bg-brand/10 ${w === q ? "bg-brand/10" : ""}`,
              onClick: () => z(S),
              children: [
                /* @__PURE__ */ o(zn, { size: 13, className: "mr-1.5 inline-block align-[-2px] opacity-60" }),
                S.main ? /* @__PURE__ */ u(W, { children: [
                  /* @__PURE__ */ o("span", { className: "font-semibold", children: S.main }),
                  S.secondary ? /* @__PURE__ */ u("span", { className: "opacity-60", children: [
                    " · ",
                    S.secondary
                  ] }) : null
                ] }) : S.text
              ]
            },
            S.id
          ))
        }
      ),
      document.body
    )
  ] });
}
function ma() {
  const { userId: e } = Ze(), t = false, n = Be(async () => {
    const { data: a2, error: r } = await Z.rpc("is_platform_admin");
    return r ? (console.error("[useIsAdmin] check failed:", r.message), false) : a2 === true;
  }, [e, t], !!e && !t);
  return t || n === true;
}
const ha = 2560, fa = 512, ga = 0.82, ba = 0.72, $t = "-t";
async function ya(e) {
  const t = await xa(e);
  if (!t) return null;
  const n = await va(), a2 = n ? "image/webp" : "image/jpeg", r = n ? "webp" : "jpg", s2 = await Ot(t, ha, ga, a2), i = await Ot(t, fa, ba, a2);
  return t.close?.(), s2 ? { display: s2.size < e.size ? s2 : e, thumb: i, type: a2, ext: r } : null;
}
function wa(e) {
  const t = e.lastIndexOf(".");
  return t === -1 ? `${e}${$t}` : `${e.slice(0, t)}${$t}${e.slice(t)}`;
}
async function xa(e) {
  try {
    if (typeof createImageBitmap == "function")
      return await createImageBitmap(e, { imageOrientation: "from-image" });
  } catch {
  }
  return await new Promise((t) => {
    const n = URL.createObjectURL(e), a2 = new Image(), r = (s2) => {
      URL.revokeObjectURL(n), t(s2);
    };
    a2.onload = () => {
      (a2.decode ? a2.decode().then(() => r(a2)).catch(() => r(null)) : null) || r(a2);
    }, a2.onerror = () => r(null), a2.src = n;
  });
}
async function Ot(e, t, n, a2) {
  const r = e.width, s2 = e.height;
  if (!r || !s2) return null;
  const i = Math.min(1, t / Math.max(r, s2)), c2 = Math.max(1, Math.round(r * i)), d2 = Math.max(1, Math.round(s2 * i)), p = document.createElement("canvas");
  p.width = c2, p.height = d2;
  const h = p.getContext("2d");
  return !h || (h.imageSmoothingEnabled = true, h.imageSmoothingQuality = "high", h.fillStyle = "#ffffff", h.fillRect(0, 0, c2, d2), h.drawImage(e, 0, 0, c2, d2), !Na(h, c2, d2)) ? null : await new Promise((g) => p.toBlob((b2) => g(b2), a2, n));
}
function Na(e, t, n) {
  let r = null;
  try {
    for (let s2 = 0; s2 < 32; s2++)
      for (let i = 0; i < 32; i++) {
        const c2 = Math.min(t - 1, Math.floor((i + 0.5) * t / 32)), d2 = Math.min(n - 1, Math.floor((s2 + 0.5) * n / 32)), p = e.getImageData(c2, d2, 1, 1).data, h = p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3];
        if (r === null) r = h;
        else if (h !== r) return true;
      }
  } catch {
    return true;
  }
  return false;
}
let Te = null;
async function va() {
  if (Te !== null) return Te;
  try {
    const e = document.createElement("canvas");
    e.width = 1, e.height = 1, Te = e.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    Te = false;
  }
  return Te;
}
async function ka(e, t, n, a2 = {}) {
  const r = a2.bucket ?? "media", s2 = (e.name.split(".").pop() ?? "").toLowerCase(), i = await Promise.race([
    ya(e).catch(() => null),
    new Promise((g) => setTimeout(() => g(null), 2e4))
  ]), c2 = i ? i.ext : s2, p = `${`${t}/${n}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}.${c2}`, { error: h } = await Z.storage.from(r).upload(p, i ? i.display : e, { upsert: false, contentType: i ? i.type : e.type });
  if (h) return { error: h.message };
  if (i?.thumb && await Z.storage.from(r).upload(wa(p), i.thumb, { upsert: false, contentType: i.type }), a2.signedSeconds) {
    const { data: g, error: b2 } = await Z.storage.from(r).createSignedUrl(p, a2.signedSeconds);
    return b2 || !g?.signedUrl ? { error: b2?.message ?? "sign_failed" } : { url: g.signedUrl };
  }
  return { url: Z.storage.from(r).getPublicUrl(p).data.publicUrl };
}
const Z = s, Ze = u$1, _a = 0.0599, Ca = b7;
const Me = /* @__PURE__ */ new Map(), co = (e, t, n) => [e, ...t, n].join(" → ");
function uo(e, t, n, a2) {
  const r = e?.label?.trim() ?? "", s2 = n?.label?.trim() ?? "", i = t.map((g) => g.label?.trim()).filter(Boolean), c2 = Math.max(Date.now() + 6e4, 0), d2 = r && s2 ? `${co(r, i, s2)}@${Math.round(c2 / 9e5)}` : "", [p, h] = N(() => d2 ? Me.get(d2) : null);
  return V(() => {
    if (!d2) {
      h(null);
      return;
    }
    if (Me.has(d2)) {
      h(Me.get(d2));
      return;
    }
    let g = true;
    return h(void 0), Ve().then((b2) => new b2.maps.DirectionsService().route({
      origin: r,
      destination: s2,
      travelMode: b2.maps.TravelMode.DRIVING,
      waypoints: i.map((f2) => ({ location: f2, stopover: true })),
      drivingOptions: { departureTime: new Date(c2), trafficModel: "bestguess" }
    })).then((b2) => {
      const f2 = b2?.routes?.[0]?.legs ?? [], x = f2.reduce((w, m) => w + (m.distance?.value ?? 0), 0), k = f2.reduce((w, m) => w + ((m.duration_in_traffic ?? m.duration)?.value ?? 0), 0), C = x > 0 ? { km: x / 1e3, minutes: Math.round(k / 60) } : null;
      Me.set(d2, C), g && h(C);
    }).catch(() => {
      Me.set(d2, null), g && h(null);
    }), () => {
      g = false;
    };
  }, [d2]), p;
}
const jsx = j.jsx, jsxs = j.jsxs, Fragment$1 = j.Fragment;
const { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect, useId, Suspense, Fragment, createElement } = a;
async function call$1(fn, args) {
  const { data, error } = await Z.rpc(fn, args);
  if (error) throw error;
  return data;
}
const getTour = (code) => call$1("tour_public", { p_code: code });
const getTimes = (code, day) => call$1("tour_times", { p_code: code, p_day: day });
const book = (code, s2, qty, pay, op, quote2) => call$1("tour_book", { p_code: code, p_bus: s2.bus_id, p_starts_at: s2.starts_at, p_qty: qty, p_pay: pay, p_op: op, p_quote: quote2 });
const getOffer = (code, s2, qty, pay) => call$1("tour_offer", { p_code: code, p_bus: s2.bus_id, p_starts_at: s2.starts_at, p_qty: qty, p_pay: pay });
const savePapers = (p) => call$1("tour_operator_save", { p });
const saveBus = (p) => call$1("tour_bus_save", { p });
const saveTour = (p) => call$1("tour_save", { p });
const saveSchedule = (tour, rows, rev, op) => call$1("tour_schedule_save", { p_tour: tour, p_rows: rows, p_rev: rev, p_op: op });
const checkSchedule = (tour, rows) => call$1("tour_schedule_preview", { p_tour: tour, p_rows: rows });
const boardList = (departure) => call$1("tour_board_list", { p_departure: departure });
const board = (departure, registration, people) => call$1("tour_board", { p_departure: departure, p_registration: registration, p_people: people });
const markPaid = (registration, via) => call$1("tour_mark_paid", { p_registration: registration, p_via: via });
async function myBuses() {
  const { data, error } = await Z.from("tour_buses").select("id, label, kind, seats, plate, operation_card, soat_until, inspection_until, insurance_until, active, rev").eq("active", true).order("label");
  if (error) throw error;
  return data ?? [];
}
async function myTour(id) {
  const { data, error } = await Z.from("tours").select("id, code, title, duration_min, turnaround_min, status, timezone").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}
async function fullTour(id) {
  const { data, error } = await Z.from("tours").select("id, rev, title, route, meeting_point, currency, price, duration_min, max_people, group_min, group_percent, pay_note, photos").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}
async function myTimetable(id) {
  const { data, error } = await Z.from("tours").select("id, code, title, duration_min, turnaround_min, status, timezone, schedule_rev, tour_schedules(bus_id, weekdays, times, starts_on, ends_on)").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}
async function myTours() {
  const { data, error } = await Z.from("tours").select("id, code, title, duration_min, turnaround_min, status, timezone").order("created_at");
  if (error) throw error;
  return data ?? [];
}
async function myPapers() {
  const { data, error } = await Z.from("tour_operators").select("status, review_note").maybeSingle();
  if (error) throw error;
  return data;
}
async function myTrips() {
  const { data, error } = await Z.from("tour_departures").select("id, tour_id, bus_id, starts_at, status").gt("starts_at", new Date(Date.now() - 6 * 36e5).toISOString()).order("starts_at").limit(60);
  if (error) throw error;
  return data ?? [];
}
const setStatus = (tour, status) => call$1("tour_set_status", { p_tour: tour, p_status: status });
const cancelTrip = (t, reason) => call$1("tour_cancel_departure", { p_tour: t.tour_id, p_bus: t.bus_id, p_starts_at: t.starts_at, p_reason: reason });
const listTours = () => call$1("tour_list", {});
const myBookings = () => call$1("tour_my_bookings", {});
const refundQuote = (registration) => call$1("tour_refund_quote", { p_registration: registration });
const cancelMine = (registration) => call$1("tour_cancel_mine", { p_registration: registration });
const toCheck = () => call$1("tour_operators_to_check", {});
const review = (owner, status, note, rev) => call$1("tour_operator_review", { p_owner: owner, p_status: status, p_note: note, p_rev: rev });
async function card(body) {
  const { data, error } = await Z.functions.invoke("tour-card", { body });
  if (error) {
    const why = await error.context?.json?.().catch(() => null);
    throw new Error(why?.error ?? "card_unavailable");
  }
  return data;
}
const startCard = (code, s2, quantity, op, quote2) => card({ action: "start", code, bus_id: s2.bus_id, starts_at: s2.starts_at, quantity, op, quote: quote2 });
const checkCard = (registration_id) => card({ action: "check", registration_id });
async function myOperator() {
  const { data, error } = await Z.from("tour_operators").select("legal_name, nit, rnt_number, rnt_valid_until, transport_mode, transport_company, rev").maybeSingle();
  if (error) throw error;
  return data;
}
const loc = (lang) => lang === "co" ? "es-CO" : lang;
const pesos = (n, lang) => `${new Intl.NumberFormat(lang === "en" ? "en-US" : "es-CO", { maximumFractionDigits: 0 }).format(n)} ${l(lang, "pesos", "pesos")}`;
const money = (n, currency, lang) => currency === "USD" ? `${new Intl.NumberFormat(lang === "en" ? "en-US" : "es-CO", { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(n / 100)} ${l(lang, "dollars", "dólares")}` : pesos(n, lang);
const clock = (at, lang, tz) => new Date(at).toLocaleTimeString(loc(lang), { hour: "numeric", minute: "2-digit", timeZone: tz }).replace(/\s/g, " ");
const atClock = (at, lang, tz) => {
  const c2 = clock(at, lang, tz);
  return lang === "en" ? c2 : `${/^(1|01)[:.]/.test(c2) ? "la" : "las"} ${c2}`;
};
const longDay = (at, lang, tz) => new Date(at).toLocaleDateString(loc(lang), { weekday: "long", day: "numeric", month: "long", timeZone: tz });
const minClock = (m, lang) => clock(new Date(Date.UTC(2026, 0, 1, 0, m)), lang, "UTC");
function dayKey(n, tz, now = /* @__PURE__ */ new Date()) {
  const [y, m, d2] = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d2 + n)).toISOString().slice(0, 10);
}
const duration = (m, lang) => {
  const h = Math.floor(m / 60), r = m % 60;
  return [h ? `${h} ${h === 1 ? l(lang, "hour", "hora") : l(lang, "hours", "horas")}` : "", r ? `${r} min` : ""].filter(Boolean).join(" ");
};
const sayClash = (c2, lang, tz) => {
  const at = (x) => `${new Date(x).toLocaleDateString(loc(lang), { weekday: "long", timeZone: tz })} ${clock(x, lang, tz)}`;
  return U(lang, "Bus {0} leaves on {1} ({2}) and is not back before its next trip, {3} ({4}).", "El bus {0} sale el {1} ({2}) y no alcanza a volver antes de su siguiente viaje, {3} ({4}).", [c2.bus, at(c2.first), c2.first_tour, at(c2.second), c2.second_tour]);
};
function sayError(e, lang) {
  const m = String(e?.message ?? "");
  if (m.includes("op_required") || m.includes("quote_required")) return l(lang, "This page is from before an update. Reload it and try again.", "Esta página es de antes de una actualización. Vuelva a cargarla e intente otra vez.");
  if (m.includes("bus_overlap")) {
    try {
      return sayClash(JSON.parse(String(e.details)), lang, "America/Bogota");
    } catch {
    }
  }
  if (m.includes("bus_overlap")) return l(lang, "A bus would leave again before it is back. Add a bus or more time between trips.", "Un bus saldría otra vez antes de volver. Agregue un bus o deje más tiempo entre salidas.");
  if (m.includes("too_many_holds")) return l(lang, "You already have three bookings waiting for payment.", "Ya tiene tres reservas esperando el pago.");
  if (m.includes("already_booked")) return l(lang, "You already have a ticket for this departure.", "Ya tiene un tiquete para esta salida.");
  if (m.includes("ticket_cancelled")) return l(lang, "You cancelled this departure. Choose another time.", "Usted canceló esta salida. Elija otra hora.");
  if (m.includes("tour_not_found")) return l(lang, "This tour is not on sale right now.", "Este tour no está a la venta en este momento.");
  if (m.includes("departure_")) return l(lang, "This departure is no longer on sale. Choose another time.", "Esta salida ya no está a la venta. Elija otra hora.");
  if (m.includes("agreement_required")) return l(lang, "Tick the box to go on.", "Marque la casilla para seguir.");
  if (m.includes("card_unavailable") || m.includes("online_pay_off")) return l(lang, "Card payment isn't open for this tour right now.", "El pago con tarjeta no está disponible para este tour en este momento.");
  if (m.includes("no_schedule")) return l(lang, "Add departure times first.", "Primero agregue las horas de salida.");
  if (m.includes("tours_off")) return l(lang, "Ticket sales are not open yet.", "La venta de tiquetes todavía no está abierta.");
  if (m.includes("sheet_too_big")) return l(lang, "That file is too big. Send one under 6 MB.", "Ese archivo pesa mucho. Envíe uno de menos de 6 MB.");
  if (m.includes("sheet_type")) return l(lang, "Send a photo, a PDF or a CSV file.", "Envíe una foto, un PDF o un archivo CSV.");
  if (m.includes("sheet_limit")) return l(lang, "Ten price sheets a day is the limit. Try again tomorrow.", "El límite es de diez listas por día. Intente mañana.");
  if (m.includes("sheet_failed")) return l(lang, "We couldn't read it. Try a sharper photo, or type the prices.", "No la pudimos leer. Pruebe con una foto más nítida o escriba los precios.");
  if (m.includes("papers_not_approved")) return l(lang, "Saved. It opens when One World has checked your papers.", "Guardado. Se abre cuando One World revise sus papeles.");
  if (m.includes("no_prices")) return l(lang, "Add a price first.", "Primero agregue un precio.");
  if (m.includes("people_out_of_range")) return l(lang, "That number of people doesn't fit this price.", "Ese número de personas no cabe en este precio.");
  if (m.includes("time_invalid")) return l(lang, "Choose a time at least one hour from now.", "Elija una hora con al menos una hora de anticipación.");
  if (m.includes("too_many_requests")) return l(lang, "You already have five requests waiting for an answer.", "Ya tiene cinco solicitudes esperando respuesta.");
  if (m.includes("guide_closed")) return l(lang, "This company is not taking requests right now.", "Esta empresa no está recibiendo solicitudes en este momento.");
  if (m.includes("own_guide")) return l(lang, "This is your own company.", "Esta es su propia empresa.");
  if (m.includes("already_answered")) return l(lang, "This request was already answered.", "Esta solicitud ya fue respondida.");
  if (m.includes("owner_id_fkey")) return l(lang, "Fill in the papers first.", "Primero llene los papeles.");
  if (m.includes("tour_buses_size")) return l(lang, "A van carries 8 to 12 people. A bus or chiva carries 13 or more.", "Una van lleva de 8 a 12 personas. Un bus o una chiva, 13 o más.");
  if (m.includes("_check") || m.includes("invalid input")) return l(lang, "Something is missing or not written correctly. Check each box.", "Falta algo o está mal escrito. Revise cada casilla.");
  return l(lang, "That didn't go through. Try again.", "No se pudo. Intente otra vez.");
}
function Title({ children, back }) {
  const { lang } = O();
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
    back && /* @__PURE__ */ jsx("button", { type: "button", onClick: back, "aria-label": l(lang, "Back", "Volver"), className: "ow-tap relative -top-1.5 grid h-11 w-8 shrink-0 place-items-center", children: /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", width: "24", height: "24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "m15 5-7 7 7 7" }) }) }),
    /* @__PURE__ */ jsx("div", { className: "min-w-0 flex-1", children: /* @__PURE__ */ jsx(Ca, { titlePriority: true, children }) })
  ] });
}
const Err = ({ children }) => children ? /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-3 text-[13.5px] font-semibold text-red-700 dark:text-red-300", children }) : null;
function Wait() {
  const { lang } = O();
  return /* @__PURE__ */ jsx("p", { role: "status", "aria-label": l(lang, "Loading", "Cargando"), className: "py-16 text-center text-sm opacity-60", children: "…" });
}
function Failed({ children, again }) {
  const { lang } = O();
  return /* @__PURE__ */ jsxs("div", { "data-ow": "tour-failed", children: [
    /* @__PURE__ */ jsx(Err, { children: children ?? l(lang, "That didn't load.", "No cargó.") }),
    /* @__PURE__ */ jsx("button", { type: "button", onClick: again, className: "btn-primary mt-3 w-full", children: l(lang, "Try again", "Intentar otra vez") })
  ] });
}
function Conflict({ load, keep, busy }) {
  const { lang } = O();
  const b2 = "ow-tap min-h-12 rounded-2xl bg-ink/5 px-2 text-[14px] font-extrabold disabled:opacity-40 dark:bg-white/10";
  return /* @__PURE__ */ jsxs("div", { role: "alert", "data-ow": "tour-conflict", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[14px]", children: [
    /* @__PURE__ */ jsx("p", { className: "font-bold", children: l(lang, "This was changed somewhere else after you opened it.", "Esto se cambió en otro lugar después de que usted lo abrió.") }),
    /* @__PURE__ */ jsx("p", { className: "mt-1", children: keep ? l(lang, "Nothing was saved yet. What you typed is still here.", "Todavía no se guardó nada. Lo que escribió sigue aquí.") : l(lang, "Nothing was saved.", "No se guardó nada.") }),
    /* @__PURE__ */ jsxs("div", { className: `mt-3 grid gap-2 ${keep ? "grid-cols-2" : ""}`, children: [
      /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: load, className: b2, children: l(lang, "See the saved one", "Ver lo guardado") }),
      keep && /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: keep, className: b2, children: l(lang, "Save mine", "Guardar lo mío") })
    ] })
  ] });
}
function Chip({ on, onClick, children, tint, label }) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "aria-pressed": on,
      "aria-label": label,
      onClick,
      style: on && tint ? { background: tint } : void 0,
      className: `ow-tap min-h-11 rounded-xl px-2.5 text-[14px] font-extrabold ${on ? `text-white ${tint ? "" : "bg-ink dark:bg-white dark:!text-ink"}` : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
      children
    }
  );
}
function Text({ label, value, onChange, type = "text", placeholder, inputMode }) {
  return /* @__PURE__ */ jsxs("label", { className: "block", children: [
    /* @__PURE__ */ jsx("span", { className: "block text-[13px] font-bold", children: label }),
    /* @__PURE__ */ jsx(
      "input",
      {
        type,
        inputMode,
        value,
        placeholder,
        onChange: (e) => onChange(e.target.value),
        className: "mt-1 h-11 w-full min-w-0 rounded-xl bg-ink/5 px-3 text-[15px] outline-none focus:ring-2 focus:ring-teal/50 dark:bg-white/10 [&::-webkit-calendar-picker-indicator]:hidden"
      }
    )
  ] });
}
function BoardList() {
  const { lang } = O();
  const { departure = "" } = Ce();
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [ask, setAsk] = useState("");
  const { data, error, loading, retry } = fe(() => boardList(departure), [departure, n]);
  const [last, setLast] = useState(null);
  if (data && data !== last) setLast(data);
  const l$1 = data ?? last;
  if (!l$1) return loading ? /* @__PURE__ */ jsx(Wait, {}) : error ? /* @__PURE__ */ jsx(Failed, { again: retry }) : /* @__PURE__ */ jsx("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: l(lang, "This trip isn't yours to see.", "Este viaje no es suyo.") });
  const aboard = l$1.people.reduce((s2, p) => s2 + p.aboard, 0);
  async function on(p, people) {
    setBusy(p.registration_id);
    setMsg("");
    try {
      const a2 = await board(departure, p.registration_id, people);
      if (!a2.ok) setMsg(a2.reason === "not_paid" ? l(lang, "Not paid yet.", "Todavía no ha pagado.") : a2.reason === "already_aboard" ? l(lang, "Everyone on this ticket is already aboard.", "Todos los de este tiquete ya subieron.") : a2.reason === "other_departure" && a2.starts_at ? U(lang, "This ticket is for {0}, bus {1}.", "Este tiquete es para {0}, bus {1}.", [atClock(a2.starts_at, lang, "America/Bogota"), a2.bus]) : l(lang, "This ticket is not valid.", "Este tiquete no es válido."));
    } catch (e) {
      setMsg(sayError(e, lang));
    }
    setBusy("");
    setN((x) => x + 1);
  }
  async function paid(p) {
    setBusy(p.registration_id);
    setMsg("");
    try {
      await markPaid(p.registration_id, "cash");
    } catch (e) {
      setMsg(sayError(e, lang));
    }
    setBusy("");
    setAsk("");
    setN((x) => x + 1);
  }
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { children: `Bus ${l$1.bus} · ${clock(l$1.starts_at, lang, "America/Bogota")}` }),
    l$1.status === "cancelled" && /* @__PURE__ */ jsx(Err, { children: l(lang, "This departure was cancelled.", "Esta salida se canceló.") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ jsx("p", { className: "text-[15px] font-bold", children: l$1.tour }),
      /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[30px] font-extrabold leading-none", children: [
        aboard,
        " ",
        /* @__PURE__ */ jsx("span", { className: "text-[16px] opacity-60", children: U(lang, "of {0} aboard", "de {0} a bordo", [l$1.sold]) })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mt-3 h-2 overflow-hidden rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ jsx("div", { className: "h-full rounded-full bg-teal-deep dark:bg-teal", style: { width: `${l$1.sold ? aboard / l$1.sold * 100 : 0}%` } }) })
    ] }),
    /* @__PURE__ */ jsx(Err, { children: msg }),
    /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-2", children: l$1.people.map((p) => {
      const left = p.quantity - p.aboard;
      return /* @__PURE__ */ jsxs("li", { className: "card flex items-center gap-2 !p-3", children: [
        /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx("b", { className: "block text-[15px]", children: p.name }),
          /* @__PURE__ */ jsx("span", { className: "text-[13px] opacity-65", children: p.state === "held" ? l(lang, "Reserved, not paid", "Reservado, sin pagar") : U(lang, "{0} of {1} aboard", "{0} de {1} a bordo", [p.aboard, p.quantity]) })
        ] }),
        p.state === "held" && p.pay_mode === "direct" && l$1.status === "open" && (ask === p.registration_id ? /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy, onClick: () => paid(p), className: "ow-tap min-h-11 rounded-xl bg-teal-deep px-3 text-[13.5px] font-extrabold text-white", children: U(lang, "Yes, I have {0}", "Sí, recibí {0}", [money(p.total, l$1.currency, lang)]) }) : /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setAsk(p.registration_id), className: "ow-tap h-11 rounded-xl bg-ink/5 px-3.5 font-extrabold dark:bg-white/10", children: l(lang, "Paid", "Pagó") })),
        p.state === "confirmed" && left > 0 && l$1.status === "open" && /* @__PURE__ */ jsxs(Fragment$1, { children: [
          left > 1 && /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy, onClick: () => on(p, 1), className: "ow-tap h-11 w-12 rounded-xl bg-ink/5 font-extrabold dark:bg-white/10", children: "+1" }),
          /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy, onClick: () => on(p, left), className: "ow-tap h-11 rounded-xl bg-teal-deep px-3.5 font-extrabold text-white", children: left > 1 ? U(lang, "All {0}", "Los {0}", [left]) : l(lang, "Aboard", "Subió") })
        ] }),
        p.state === "confirmed" && left === 0 && /* @__PURE__ */ jsx("span", { className: "px-2 text-[14px] font-extrabold text-teal-deep dark:text-teal", children: l(lang, "Aboard", "A bordo") })
      ] }, p.registration_id);
    }) })
  ] });
}
const mem = /* @__PURE__ */ new Map();
function opFor(what, content) {
  const key = JSON.stringify(content);
  const at = `ow_tour_op:${what}`;
  let was = mem.get(at);
  if (!was) try {
    was = JSON.parse(sessionStorage.getItem(at) ?? "null") ?? void 0;
  } catch {
  }
  if (was?.key === key) return was.op;
  const now = { key, op: crypto.randomUUID() };
  mem.set(at, now);
  try {
    sessionStorage.setItem(at, JSON.stringify(now));
  } catch {
  }
  return now.op;
}
function opDone(what) {
  mem.delete(`ow_tour_op:${what}`);
  try {
    sessionStorage.removeItem(`ow_tour_op:${what}`);
  } catch {
  }
}
function quote(price, qty, groupMin, groupPercent, feeRate = _a) {
  const percent = groupMin != null && groupPercent != null && qty >= groupMin ? groupPercent : 0;
  const total = Math.round(price * qty * (100 - percent) / 100);
  return { percent, total, saved: price * qty - total, fee: Math.round(total * feeRate) };
}
function BuyTour() {
  const { lang } = O();
  const { code = "" } = Ce();
  const { data: tour, loading, error, retry } = fe(() => getTour(code), [code]);
  if (loading) return /* @__PURE__ */ jsx(Wait, {});
  if (error && !tour) return /* @__PURE__ */ jsx(Failed, { again: retry, children: l(lang, "This tour didn't load. Check your connection.", "Este tour no cargó. Revise su conexión.") });
  if (!tour) return /* @__PURE__ */ jsx("p", { "data-ow": "tour-none", className: "card mt-6 !p-6 text-center text-[14px]", children: l(lang, "This tour is not on sale right now.", "Este tour no está a la venta en este momento.") });
  return /* @__PURE__ */ jsx(Buy, { tour, fresh: retry }, tour.id);
}
const keepAt = (code) => `ow_tour_pick:${code}`;
function kept(code) {
  try {
    const x = JSON.parse(sessionStorage.getItem(keepAt(code)) ?? "null");
    return x && (!x.pick || new Date(x.pick.starts_at) > /* @__PURE__ */ new Date()) ? x : null;
  } catch {
    return null;
  }
}
function Buy({ tour, fresh }) {
  const { lang } = O();
  const { userId } = Ze();
  const tz = tour.timezone;
  const was = useRef(kept(tour.code)).current;
  const [day, setDay] = useState(() => was && was.day >= dayKey(0, tz) ? was.day : dayKey(0, tz));
  const [slots, setSlots] = useState(null);
  const [slotsErr, setSlotsErr] = useState(false);
  const [pick, setPick] = useState(was?.pick ?? null);
  const [qty, setQty] = useState(was?.qty ?? 2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mine, setMine] = useState(false);
  const [full, setFull] = useState(null);
  const [done, setDone] = useState(null);
  const asked = useRef(0);
  const bar = useRef(null);
  const live = !done;
  useEffect(() => {
    const el = bar.current, root = document.documentElement;
    if (!el) return;
    const put = () => {
      getComputedStyle(el).position === "fixed" ? root.style.setProperty("--ow-bookbar", `${el.offsetHeight + 30}px`) : root.style.removeProperty("--ow-bookbar");
    };
    put();
    const see = new ResizeObserver(put);
    see.observe(el);
    return () => {
      see.disconnect();
      root.style.removeProperty("--ow-bookbar");
    };
  }, [live]);
  const online = tour.card_on;
  const pay = online ? "online" : "direct";
  const want = pick ? `${pick.bus_id}|${pick.starts_at}|${qty}|${pay}` : "";
  const [got, setGot] = useState({ want: "", offer: null });
  const [change, setChange] = useState(null);
  const [tries, setTries] = useState(0);
  const offer = got.want === want ? got.offer : null;
  const offerFailed = !!want && got.want === want && !got.offer;
  const changed = change?.want === want ? change : null;
  async function load(d2) {
    const n = ++asked.current;
    setSlotsErr(false);
    try {
      const s2 = await getTimes(tour.code, d2);
      if (n === asked.current) setSlots(s2 ?? []);
    } catch {
      if (n === asked.current) {
        setSlots(null);
        setSlotsErr(true);
      }
    }
  }
  useEffect(() => {
    setSlots(null);
    setErr("");
    void load(day);
  }, [day]);
  useEffect(() => {
    try {
      sessionStorage.setItem(keepAt(tour.code), JSON.stringify({ day, pick, qty }));
    } catch {
    }
  }, [day, pick, qty]);
  useEffect(() => {
    setFull(null);
    setErr("");
    setMine(false);
    setChange(null);
  }, [want]);
  useEffect(() => {
    if (!pick) return;
    let on = true;
    getOffer(tour.code, pick, qty, pay).then((o2) => {
      if (on) setGot({ want, offer: o2 });
    }).catch(() => {
      if (on) setGot({ want, offer: null });
    });
    return () => {
      on = false;
    };
  }, [want, tries]);
  const q = quote(tour.price, qty, tour.group_min, tour.group_percent);
  const seen = offer ?? { percent: q.percent, saved: q.saved, pay: q.total + (online ? q.fee : 0), fee: online ? q.fee : 0, currency: tour.currency, duration_min: tour.duration_min, free_cancel_hours: tour.free_cancel_hours, meeting_point: tour.meeting_point, route: tour.route };
  const chosen = slots?.find((s2) => s2.bus_id === pick?.bus_id && s2.starts_at === pick?.starts_at) ?? null;
  const tooFew = !!chosen && chosen.seats_left < qty;
  const after = tooFew ? slots.find((s2) => s2.seats_left >= qty && s2.starts_at > chosen.starts_at) ?? null : null;
  async function reserve(o2) {
    if (!pick || !o2 || busy) return;
    if (!userId) {
      window.location.assign(`/signin?next=${encodeURIComponent(window.location.pathname + window.location.hash)}`);
      return;
    }
    setBusy(true);
    setErr("");
    setMine(false);
    const what = `book:${userId}:${tour.code}`, op = opFor(what, { pick, qty, pay, quote: o2.quote });
    try {
      const a2 = online ? await startCard(tour.code, pick, qty, op, o2.quote) : await book(tour.code, pick, qty, "direct", op, o2.quote);
      if ("url" in a2 && a2.url) {
        window.location.assign(String(a2.url));
        return;
      }
      if (a2.ok && (a2.state === "held" || a2.state === "confirmed")) {
        opDone(what);
        setDone(a2);
      } else if (a2.ok) {
        opDone(what);
        setErr(l(lang, "The time to pay ran out and the seats went back on sale. Reserve again.", "Se acabó el tiempo para pagar y los puestos volvieron a la venta. Reserve otra vez."));
        void load(day);
      } else if (a2.reason === "price_changed") {
        opDone(what);
        setGot({ want, offer: a2.offer });
        setChange({ want, from: o2, to: a2.offer });
        fresh();
      } else {
        setChange(null);
        setFull(a2);
        void load(day);
      }
    } catch (e) {
      setErr(sayError(e, lang));
      setMine(/already_booked|too_many_holds/.test(String(e?.message)));
    }
    setBusy(false);
  }
  if (done) return /* @__PURE__ */ jsx(Reserved, { tour, r: done });
  const next = full?.ok === false && full.reason === "full" ? full.next : after ? { bus_id: after.bus_id, bus: after.bus_label, starts_at: after.starts_at, seats_left: after.seats_left } : null;
  const showFull = tooFew || !!full;
  return /* @__PURE__ */ jsxs("div", { className: "pb-44", children: [
    tour.photos[0] && /* @__PURE__ */ jsx("img", { src: tour.photos[0], alt: "", className: "mt-2 aspect-[16/9] w-full rounded-2xl object-cover" }),
    /* @__PURE__ */ jsx(Title, { children: tour.title }),
    /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[14px] opacity-75", children: [
      duration(seen.duration_min, lang),
      " · ",
      U(lang, "up to {0} people", "hasta {0} personas", [tour.max_people])
    ] }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 text-[14px] leading-snug", children: seen.route.join(" → ") }),
    /* @__PURE__ */ jsxs("a", { href: `/rides/p/${tour.operator.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ jsxs("span", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("b", { className: "block", children: tour.operator.name }),
        /* @__PURE__ */ jsxs("span", { className: "opacity-65", children: [
          l(lang, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
          " ",
          tour.operator.rnt
        ] })
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "shrink-0 font-bold", children: [
        l(lang, "Passport and reviews", "Pasaporte y reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-4 !p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[15px] font-extrabold", children: l(lang, "How many people?", "¿Cuántas personas?") }),
        /* @__PURE__ */ jsx("div", { className: "w-[150px]", children: /* @__PURE__ */ jsx(re, { value: qty, min: 1, max: tour.max_people, coarse: 5, onChange: (v) => setQty(v ?? 1) }) })
      ] }),
      tour.group_min != null && /* @__PURE__ */ jsx("p", { className: "mt-2 text-[13.5px] font-semibold text-teal-deep dark:text-teal", children: seen.percent ? U(lang, "Group price: you save {0}", "Precio de grupo: ahorra {0}", [money(seen.saved, seen.currency, lang)]) : U(lang, "{0} or more in one payment: {1} percent less", "{0} o más en un solo pago: {1} por ciento menos", [tour.group_min, tour.group_percent ?? 0]) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1", role: "group", "aria-label": l(lang, "Day", "Día"), children: Array.from({ length: 14 }, (_, i) => dayKey(i, tz)).map((d2, i) => {
      const at = /* @__PURE__ */ new Date(`${d2}T12:00:00Z`);
      const on = d2 === day;
      return /* @__PURE__ */ jsxs("button", { type: "button", "aria-pressed": on, onClick: () => {
        setDay(d2);
        setPick(null);
      }, className: `ow-tap min-h-[58px] min-w-[58px] shrink-0 rounded-2xl px-2 text-center ${on ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`, children: [
        /* @__PURE__ */ jsx("span", { className: "block text-[12px] font-bold opacity-75", children: i === 0 ? l(lang, "Today", "Hoy") : at.toLocaleDateString(lang === "co" ? "es-CO" : lang, { weekday: "short", timeZone: "UTC" }) }),
        /* @__PURE__ */ jsx("span", { className: "block text-[18px] font-extrabold leading-tight", children: at.getUTCDate() })
      ] }, d2);
    }) }),
    /* @__PURE__ */ jsx("div", { className: "mt-3 grid grid-cols-3 gap-2", "aria-busy": !slots && !slotsErr, children: (slots ?? []).map((s2) => {
      const on = pick?.bus_id === s2.bus_id && pick.starts_at === s2.starts_at;
      const none = s2.seats_left === 0;
      return /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          "aria-pressed": on,
          onClick: () => setPick({ bus_id: s2.bus_id, starts_at: s2.starts_at }),
          className: `ow-tap min-h-[60px] rounded-2xl px-1 text-center ${on ? "bg-teal-deep text-white" : "card !rounded-2xl"} ${none && !on ? "opacity-50" : ""}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "block whitespace-nowrap text-[14.5px] font-extrabold", children: clock(s2.starts_at, lang, tz) }),
            /* @__PURE__ */ jsx("span", { className: "block text-[12px] opacity-80", children: none ? l(lang, "Full", "Lleno") : U(lang, s2.seats_left === 1 ? "{0} seat" : "{0} seats", s2.seats_left === 1 ? "{0} puesto" : "{0} puestos", [s2.seats_left]) })
          ]
        },
        s2.bus_id + s2.starts_at
      );
    }) }),
    !slots && !slotsErr && /* @__PURE__ */ jsx("p", { role: "status", "aria-label": l(lang, "Loading", "Cargando"), className: "mt-2 text-center text-sm opacity-60", children: "…" }),
    slotsErr && /* @__PURE__ */ jsx(Failed, { again: () => void load(day), children: l(lang, "The times didn't load.", "Las horas no cargaron.") }),
    slots?.length === 0 && /* @__PURE__ */ jsx("p", { "data-ow": "tour-no-times", className: "mt-2 text-[14px] opacity-70", children: l(lang, "No departures this day. Choose another day.", "No hay salidas este día. Elija otro día.") }),
    /* @__PURE__ */ jsx("p", { className: "mt-3 text-[13px] leading-snug opacity-70", children: U(lang, "Free cancellation up to {0} hours before. If the operator cancels, you get everything back.", "Cancele gratis hasta {0} horas antes. Si el operador cancela, le devuelven todo.", [seen.free_cancel_hours]) }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    mine && /* @__PURE__ */ jsx(ee, { to: "/rides/tours/bookings", className: "mt-1 block min-h-11 py-2 text-[14px] font-bold underline underline-offset-4", children: l(lang, "My tickets", "Mis tiquetes") }),
    /* @__PURE__ */ jsxs("div", { ref: bar, className: "fixed inset-x-0 bottom-[calc(114px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-xl px-3 lg:static lg:mt-4 lg:px-0", children: [
      showFull && /* @__PURE__ */ jsx("div", { role: "status", className: "card mb-2 !border-0 !bg-[#FDF1DC] !bg-none !p-3.5 text-[14px] shadow-lg dark:!bg-[#3A2A10]", children: full?.reason === "group_too_big" ? /* @__PURE__ */ jsx("p", { children: U(lang, "The biggest bus takes {0} people. Split your group in two bookings.", "El bus más grande lleva {0} personas. Divida su grupo en dos reservas.", [full.max]) }) : next ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsx("p", { className: "font-bold", children: l(lang, "That one is full for your group.", "Esa salida no tiene cupo para su grupo.") }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            className: "ow-tap mt-2 flex min-h-11 w-full items-center justify-between rounded-xl bg-teal-deep px-3.5 font-extrabold text-white",
            onClick: () => {
              const d2 = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(next.starts_at));
              if (d2 !== day) setDay(d2);
              setPick({ bus_id: next.bus_id, starts_at: next.starts_at });
            },
            children: [
              /* @__PURE__ */ jsxs("span", { children: [
                l(lang, "Next", "Siguiente"),
                ": ",
                clock(next.starts_at, lang, tz)
              ] }),
              /* @__PURE__ */ jsx("span", { className: "text-[13px] opacity-90", children: U(lang, "{0} seats", "{0} puestos", [next.seats_left]) })
            ]
          }
        )
      ] }) : /* @__PURE__ */ jsx("p", { children: l(lang, "Full. Choose another day.", "Lleno. Elija otro día.") }) }),
      changed && /* @__PURE__ */ jsxs("div", { role: "alert", "data-ow": "tour-price-changed", className: "card mb-2 !border-0 !bg-[#FDF1DC] !bg-none !p-3.5 text-[14px] shadow-lg dark:!bg-[#3A2A10]", children: [
        /* @__PURE__ */ jsx("p", { className: "font-bold", children: changed.from.pay !== changed.to.pay || changed.from.currency !== changed.to.currency ? l(lang, "The company changed the price.", "La empresa cambió el precio.") : l(lang, "The company changed the terms.", "La empresa cambió las condiciones.") }),
        /* @__PURE__ */ jsx(Changes, { a: changed.from, b: changed.to }),
        /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "tour-accept-new", disabled: busy, onClick: () => void reserve(changed.to), className: "ow-tap mt-2 min-h-11 w-full rounded-xl bg-teal-deep px-3.5 font-extrabold text-white disabled:opacity-40", children: online ? l(lang, "Accept and pay", "Aceptar y pagar") : l(lang, "Accept and reserve", "Aceptar y reservar") })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "card flex items-center gap-3 !bg-white !bg-none !p-3 shadow-lg dark:!bg-[#1E2026]", children: [
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx("p", { className: "whitespace-nowrap text-[15px] font-extrabold tracking-tight", children: /* @__PURE__ */ jsx("span", { "data-ow": "tour-total", children: want && !offer ? "…" : money(seen.pay, seen.currency, lang) }) }),
          /* @__PURE__ */ jsx("p", { className: "text-[12px] opacity-65", children: online ? U(lang, "with {0} service fee", "con {0} de servicio", [money(seen.fee, seen.currency, lang)]) : l(lang, "you pay the operator", "le paga al operador") })
        ] }),
        offerFailed ? /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
          setGot({ want: "", offer: null });
          setTries(tries + 1);
        }, className: "btn-primary min-h-12 shrink-0 !px-4 !text-[14.5px]", children: l(lang, "Try again", "Intentar otra vez") }) : /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "tour-reserve", disabled: !pick || !offer || busy || tooFew || !!changed, onClick: () => void reserve(offer), className: "btn-primary min-h-12 shrink-0 !px-4 !text-[14.5px] disabled:opacity-40", children: !pick ? l(lang, "Choose a time", "Elija la hora") : online ? l(lang, "Pay by card", "Pagar con tarjeta") : l(lang, "Reserve", "Reservar") })
      ] })
    ] })
  ] });
}
function Changes({ a: a2, b: b2 }) {
  const { lang } = O();
  const rows = [];
  const add = (l2, x, y) => {
    if (x !== y) rows.push([l2, x, y]);
  };
  const hours = (n) => U(lang, "{0} hours before", "{0} horas antes", [n]);
  add(l(lang, "Total", "Total"), money(a2.pay, a2.currency, lang), money(b2.pay, b2.currency, lang));
  add(l(lang, "Length", "Duración"), duration(a2.duration_min, lang), duration(b2.duration_min, lang));
  add(l(lang, "Free cancellation", "Cancelación gratis"), hours(a2.free_cancel_hours), hours(b2.free_cancel_hours));
  add(l(lang, "Where you get on", "Dónde se sube"), a2.meeting_point, b2.meeting_point);
  add(l(lang, "Route", "Ruta"), a2.route.join(", "), b2.route.join(", "));
  add(l(lang, "Minimum age", "Edad mínima"), String(a2.min_age ?? "—"), String(b2.min_age ?? "—"));
  return /* @__PURE__ */ jsx("ul", { className: "mt-1 space-y-1", children: rows.map(([l2, x, y]) => /* @__PURE__ */ jsxs("li", { children: [
    /* @__PURE__ */ jsx("span", { className: "block text-[13px] opacity-75", children: l2 }),
    /* @__PURE__ */ jsx("span", { className: "line-through opacity-60", children: x }),
    " ",
    /* @__PURE__ */ jsx("b", { children: y })
  ] }, l2)) });
}
function Reserved({ tour, r }) {
  const { lang } = O();
  const tz = tour.timezone;
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { children: r.ticket_token ? l(lang, "Your ticket", "Su tiquete") : l(lang, "Seats reserved", "Puestos reservados") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-[18px] font-extrabold", children: tour.title }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-[15px] first-letter:uppercase", children: longDay(r.starts_at, lang, tz) }),
      /* @__PURE__ */ jsxs("p", { className: "text-[15px] font-bold", children: [
        clock(r.starts_at, lang, tz),
        " · Bus ",
        r.bus,
        " · ",
        U(lang, r.quantity === 1 ? "{0} person" : "{0} people", r.quantity === 1 ? "{0} persona" : "{0} personas", [r.quantity])
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-2 text-[14px] opacity-75", children: tour.meeting_point }),
      /* @__PURE__ */ jsx("p", { className: "mt-3 text-[20px] font-extrabold", children: money(r.total + r.fee, r.currency, lang) }),
      r.ticket_token ? /* @__PURE__ */ jsx("a", { href: `/events/gt/${r.ticket_token}`, className: "btn-primary mt-4 block w-full text-center", children: l(lang, "Open my ticket", "Abrir mi tiquete") }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsx("p", { className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[14px] font-semibold", children: U(lang, "Pay the operator before {0} or the seats go back on sale.", "Páguele al operador antes de {0} o los puestos vuelven a la venta.", [atClock(r.hold_until, lang, tz)]) }),
        r.pay_note && /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px]", children: [
          /* @__PURE__ */ jsxs("b", { children: [
            l(lang, "How to pay", "Cómo pagar"),
            ":"
          ] }),
          " ",
          r.pay_note
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(lang, "Your ticket with its QR arrives by email when the operator confirms the payment.", "Su tiquete con el QR le llega al correo cuando el operador confirme el pago.") })
      ] })
    ] })
  ] });
}
function CheckCompanies() {
  const { lang } = O();
  const nav = le();
  const [n, setN] = useState(0);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [moved, setMoved] = useState("");
  const { data, error, loading, retry } = fe(toCheck, [n]);
  const run = async (o2, s2) => {
    setBusy(true);
    setErr("");
    try {
      const a2 = await review(o2.owner_id, s2, note || null, o2.rev);
      if (a2.ok) {
        setNote("");
        setMoved("");
        setN((x) => x + 1);
      } else setMoved(o2.owner_id);
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  };
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours/mine"), children: l(lang, "Companies to check", "Empresas por revisar") }),
    /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[14px]", children: [
      l(lang, "Look up the number. It must be active and belong to the same NIT.", "Busque el número. Debe estar activo y ser del mismo NIT."),
      " ",
      /* @__PURE__ */ jsx("a", { className: "font-bold underline", href: "https://www.mincit.gov.co/minturismo/analisis-sectorial-y-promocion/registro-nacional-de-turismo", target: "_blank", rel: "noopener noreferrer", children: l(lang, "Tourism registry", "Registro de turismo") })
    ] }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    loading ? /* @__PURE__ */ jsx(Wait, {}) : error ? /* @__PURE__ */ jsx(Failed, { again: retry }) : data?.length === 0 ? /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-6 text-center text-[15px]", children: l(lang, "No companies yet.", "Todavía no hay empresas.") }) : null,
    /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-3", children: (data ?? []).map((o2) => /* @__PURE__ */ jsxs("li", { className: "card !p-4 text-[14.5px]", children: [
      /* @__PURE__ */ jsx("b", { className: "block text-[17px]", children: o2.legal_name }),
      /* @__PURE__ */ jsxs("p", { children: [
        "NIT ",
        o2.nit
      ] }),
      /* @__PURE__ */ jsxs("p", { children: [
        "RNT ",
        o2.rnt_number,
        ", ",
        l(lang, "until", "hasta"),
        " ",
        o2.rnt_valid_until
      ] }),
      /* @__PURE__ */ jsx("p", { children: o2.transport_mode === "own" ? l(lang, "Own buses", "Buses propios") : o2.transport_company }),
      /* @__PURE__ */ jsxs("p", { className: "opacity-65", children: [
        l(lang, "Terms accepted", "Términos aceptados"),
        " ",
        o2.agreed_at.slice(0, 10)
      ] }),
      moved === o2.owner_id ? /* @__PURE__ */ jsx(Conflict, { load: () => {
        setMoved("");
        setN((x) => x + 1);
      } }) : o2.status === "submitted" ? /* @__PURE__ */ jsxs("div", { className: "mt-3 space-y-2", children: [
        /* @__PURE__ */ jsx(Text, { label: l(lang, "Reason, if you decline", "Motivo, si rechaza"), value: note, onChange: setNote }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: () => run(o2, "rejected"), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Decline", "Rechazar") }),
          /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: () => run(o2, "approved"), className: "btn-primary", children: l(lang, "Approve", "Aprobar") })
        ] })
      ] }) : /* @__PURE__ */ jsx("p", { className: "mt-1 font-extrabold", children: o2.status === "approved" ? l(lang, "Approved", "Aprobada") : o2.status === "rejected" ? l(lang, "Declined", "Rechazada") : l(lang, "Suspended", "Suspendida") })
    ] }, o2.owner_id)) })
  ] });
}
const optionTotal = (o2, people) => o2.basis === "person" ? o2.price_cop * people : o2.price_cop;
const distanceTotal = (r, km, hours) => Math.max(r.min_cop, Math.ceil(Math.round((r.start_cop + r.km_cop * km + r.hour_cop * hours) * 100) / 1e5) * 1e3);
const each = (total, people) => Math.ceil(total / Math.max(1, people));
const roundKm = (km) => Math.round(km * 10) / 10;
const roundHours = (h) => Math.max(0.5, Math.ceil(h * 2) / 2);
const fits = (o2, people) => people >= o2.min_people && people <= o2.max_people;
async function call(fn, args = {}) {
  const { data, error } = await Z.rpc(fn, args);
  if (error) throw error;
  return data;
}
const myGuide = () => call("tour_guide_mine");
const saveGuide = (g) => call("tour_guide_save", { p: g });
const setGuide = (status) => call("tour_guide_set_status", { p_status: status });
const getGuide = (code) => call("tour_guide_public", { p_code: code });
const askHire = (code, p, seen, op) => call("tour_hire_request", { p_code: code, p, p_seen: seen, p_op: op });
const hires = (side) => call("tour_hire_list", { p_side: side });
const answerHire = (id, yes) => call("tour_hire_answer", { p_id: id, p_yes: yes });
const cancelHire = (id) => call("tour_hire_cancel", { p_id: id });
async function readSheet(file) {
  if (file.size > 6e6) throw new Error("sheet_too_big");
  const type = file.type || (/\.csv$/i.test(file.name) ? "text/csv" : "");
  if (!/^(image\/(jpeg|png|webp)|application\/pdf|text\/(csv|plain))$/.test(type)) throw new Error("sheet_type");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let s2 = "";
  for (let i = 0; i < bytes.length; i += 32768) s2 += String.fromCharCode(...bytes.subarray(i, i + 32768));
  const { data, error } = await Z.functions.invoke("tour-price-read", { body: { type, data: btoa(s2) } });
  if (error || !data?.ok) throw new Error(data?.error ?? error?.context?.status === 429 ? "sheet_limit" : "sheet_failed");
  return { options: data.options ?? [], unread: data.unread ?? [] };
}
const hireLink = (code) => `https://app.oneworldlabs.ai/rides/hire/${code}`;
const digits = (s2) => Number(s2.replace(/\D/g, "")) || 0;
const dots = (n) => n ? new Intl.NumberFormat("es-CO").format(n) : "";
const cap = (k) => k === "van" ? 12 : 100;
const NEW = { title: "", note: null, kind: "bus", basis: "total", price_cop: 0, min_people: 1, max_people: 40, hours: null };
const bad = (o2) => o2.title.trim().length < 2 || o2.price_cop < 1e3 || o2.max_people < o2.min_people || o2.max_people > cap(o2.kind);
function PriceGuide() {
  const { lang } = O();
  const nav = le();
  const [g, setG] = useState(void 0);
  const [tab, setTab] = useState(Gt()[0].get("tab") === "asks" ? "asks" : "list");
  const [note, setNote] = useState("");
  const [options, setOptions] = useState([]);
  const [rates, setRates] = useState([]);
  const [open, setOpen] = useState(null);
  const [unread, setUnread] = useState([]);
  const [check, setCheck] = useState(0);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const [stale, setStale] = useState(null);
  const file = useRef(null);
  const take = (x) => {
    setG(x);
    if (x) {
      setNote(x.note ?? "");
      setOptions(x.options);
      setRates(x.rates);
    }
  };
  const load = () => {
    setErr("");
    myGuide().then(take).catch((e) => {
      setErr(sayError(e, lang));
    });
  };
  useEffect(load, []);
  const touch = () => {
    setSaved(false);
    setErr("");
  };
  const put = (i, o2) => {
    touch();
    setOptions((x) => x.map((y, j2) => j2 === i ? { ...y, ...o2 } : y));
  };
  if (g === void 0) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav(-1), children: l(lang, "Your prices", "Sus precios") }),
    err ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
      /* @__PURE__ */ jsx(Err, { children: err }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: load, className: "btn-primary mt-3 w-full", children: l(lang, "Try again", "Intentar otra vez") })
    ] }) : /* @__PURE__ */ jsx("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })
  ] });
  if (g === null) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav(-1), children: l(lang, "Your prices", "Sus precios") }),
    /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(lang, "First your company papers, then your prices.", "Primero los papeles de su empresa, después sus precios.") }),
    /* @__PURE__ */ jsx("button", { type: "button", onClick: () => nav("/rides/tours/new"), className: "btn-primary mt-3 w-full", children: l(lang, "Add papers", "Agregar papeles") })
  ] });
  async function onSheet(f2) {
    if (!f2) return;
    setBusy("read");
    touch();
    setUnread([]);
    try {
      const r = await readSheet(f2);
      setOptions((x) => [...r.options, ...x]);
      setCheck(r.options.length);
      setUnread(r.unread);
      if (!r.options.length) setErr(sayError(new Error("sheet_failed"), lang));
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy("");
  }
  async function save(live2, over) {
    const i = options.findIndex(bad);
    if (i >= 0) {
      setTab("list");
      setOpen(i);
      setErr(U(lang, "Finish price {0}: name, price and people.", "Complete el precio {0}: nombre, precio y personas.", [i + 1]));
      return;
    }
    if (rates.some((r) => r.min_cop < 1e3 || !r.km_cop && !r.hour_cop)) {
      setTab("distance");
      setErr(l(lang, "Add a lowest price, and a price per kilometer or per hour.", "Agregue un precio mínimo y un precio por kilómetro o por hora."));
      return;
    }
    setBusy("save");
    setErr("");
    try {
      const ids = over === void 0 ? null : new Set((over?.options ?? []).map((o2) => o2.id));
      const p = { note, rates, options: ids ? options.map((o2) => o2.id && !ids.has(o2.id) ? { ...o2, id: void 0 } : o2) : options, rev: over === void 0 ? g.rev : over?.rev ?? 0 };
      const a2 = await saveGuide({ ...p, op: opFor("guide", p) });
      if (!a2.ok) {
        opDone("guide");
        setStale({ now: a2.current, live: live2 });
        setBusy("");
        return;
      }
      opDone("guide");
      setStale(null);
      take(a2.guide);
      setCheck(0);
      setUnread([]);
      setOpen(null);
      setSaved(true);
      if (live2) {
        await setGuide("live");
        setG((x) => x && { ...x, status: "live" });
      }
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy("");
  }
  const live = g.status === "live";
  const empty = !options.length && !rates.length;
  return /* @__PURE__ */ jsxs("div", { className: "pb-40", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav(-1), children: l(lang, "Your prices", "Sus precios") }),
    /* @__PURE__ */ jsx("div", { className: "mt-2", children: /* @__PURE__ */ jsx(Xe, { value: tab, onChange: (v) => setTab(v), options: [{ value: "list", label: l(lang, "Price list", "Lista") }, { value: "distance", label: l(lang, "Distance", "Distancia") }, { value: "asks", label: l(lang, "Requests", "Solicitudes") }] }) }),
    tab === "asks" ? /* @__PURE__ */ jsx(Asks, {}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
      tab === "list" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsx("input", { ref: file, type: "file", accept: "image/jpeg,image/png,image/webp,application/pdf,text/csv", className: "hidden", onChange: (e) => {
          void onSheet(e.target.files?.[0]);
          e.target.value = "";
        } }),
        /* @__PURE__ */ jsxs("button", { type: "button", disabled: !!busy, onClick: () => file.current?.click(), className: "ow-tap card mt-3 flex w-full items-center gap-3 !p-4 text-left disabled:opacity-60", children: [
          /* @__PURE__ */ jsx("span", { className: "grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink/5 dark:bg-white/10", children: /* @__PURE__ */ jsx("svg", { width: "22", height: "22", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: /* @__PURE__ */ jsx("path", { d: "M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" }) }) }),
          /* @__PURE__ */ jsxs("span", { className: "min-w-0", children: [
            /* @__PURE__ */ jsx("b", { className: "block text-[15.5px]", children: busy === "read" ? l(lang, "Reading your price sheet…", "Leyendo su lista de precios…") : l(lang, "Upload your price sheet", "Suba su lista de precios") }),
            /* @__PURE__ */ jsx("span", { className: "block text-[13.5px] opacity-70", children: l(lang, "A photo or PDF. We fill it in, you check it.", "Una foto o un PDF. Llenamos la lista y usted la revisa.") })
          ] })
        ] }),
        check > 0 && /* @__PURE__ */ jsx("p", { role: "status", className: "mt-3 rounded-xl px-3 py-2.5 text-[14px] font-bold", style: { background: "#FDF3D7", color: "#6B4A00" }, children: check === 1 ? l(lang, "Check the first price, then save.", "Revise el primer precio y guarde.") : U(lang, "Check the first {0} prices, then save.", "Revise los primeros {0} precios y guarde.", [check]) }),
        unread.length > 0 && /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[13.5px]", children: [
          /* @__PURE__ */ jsx("b", { children: l(lang, "We couldn't read:", "No pudimos leer:") }),
          " ",
          unread.join(" · ")
        ] }),
        options.map((o2, i) => open === i ? /* @__PURE__ */ jsx(OptionForm, { o: o2, put: (x) => put(i, x), close: () => setOpen(null), remove: () => {
          touch();
          setOpen(null);
          setOptions((x) => x.filter((_, j2) => j2 !== i));
        } }, i) : /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setOpen(i), className: "ow-tap card mt-3 block w-full !p-4 text-left", children: /* @__PURE__ */ jsx(OptionLine, { o: o2 }) }, i)),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
          touch();
          setOptions((x) => [...x, NEW]);
          setOpen(options.length);
        }, className: "ow-tap mt-3 min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Add a price", "Agregar un precio") })
      ] }) : ["van", "bus"].map((k) => /* @__PURE__ */ jsx(RateForm, { kind: k, r: rates.find((r) => r.kind === k), set: (r) => {
        touch();
        setRates((x) => [...x.filter((y) => y.kind !== k), ...r ? [r] : []]);
      } }, k)),
      /* @__PURE__ */ jsx("section", { className: "card mt-3 !p-4", children: /* @__PURE__ */ jsx(Text, { label: l(lang, "What is included", "Qué incluye"), value: note, onChange: (v) => {
        touch();
        setNote(v.slice(0, 300));
      }, placeholder: l(lang, "Driver, fuel and tolls", "Conductor, combustible y peajes") }) }),
      /* @__PURE__ */ jsx(Err, { children: err }),
      stale && /* @__PURE__ */ jsx(Conflict, { busy: !!busy, load: () => {
        take(stale.now);
        setStale(null);
        setOpen(null);
      }, keep: () => void save(stale.live, stale.now) }),
      saved && !err && /* @__PURE__ */ jsx("p", { role: "status", className: "mt-3 text-[14px] font-bold text-teal-700 dark:text-teal-300", children: live ? l(lang, "Saved. Passengers see these prices now.", "Guardado. Los pasajeros ya ven estos precios.") : l(lang, "Saved.", "Guardado.") }),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy || empty || !!stale, onClick: () => void save(!live), className: "btn-primary mt-3 w-full disabled:opacity-40", children: live ? l(lang, "Save", "Guardar") : l(lang, "Save and publish", "Guardar y publicar") }),
      live && g.code && /* @__PURE__ */ jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(hireLink(g.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Copy link", "Copiar enlace") }),
        /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
          void setGuide("paused").then(() => setG({ ...g, status: "paused" })).catch((e) => setErr(sayError(e, lang)));
        }, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Pause", "Pausar") })
      ] })
    ] })
  ] });
}
function OptionLine({ o: o2, people }) {
  const { lang } = O();
  const fit = o2.min_people > 1 ? U(lang, "{0} to {1} people", "{0} a {1} personas", [o2.min_people, o2.max_people]) : U(lang, "up to {0} people", "hasta {0} personas", [o2.max_people]);
  const total = people ? optionTotal(o2, people) : o2.price_cop;
  return /* @__PURE__ */ jsxs("span", { className: "block", children: [
    /* @__PURE__ */ jsx("b", { className: "block text-[16px] leading-snug", children: o2.title || l(lang, "New price", "Precio nuevo") }),
    /* @__PURE__ */ jsx("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: [o2.kind === "van" ? "Van" : "Bus", fit, o2.hours ? `${o2.hours} h` : ""].filter(Boolean).join(" · ") }),
    o2.note && /* @__PURE__ */ jsx("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: o2.note }),
    /* @__PURE__ */ jsxs("span", { className: "mt-1.5 block text-[17px] font-extrabold", children: [
      pesos(total, lang),
      " ",
      /* @__PURE__ */ jsx("span", { className: "text-[13.5px] font-bold opacity-70", children: people || o2.basis === "total" ? l(lang, "total", "en total") : l(lang, "per person", "por persona") })
    ] }),
    people ? /* @__PURE__ */ jsx("span", { className: "block text-[13.5px] opacity-70", children: U(lang, "{0} each", "{0} cada uno", [pesos(each(total, people), lang)]) }) : null
  ] });
}
function Num({ label, value, set, hint }) {
  return /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(Text, { label, inputMode: "numeric", value: dots(value), onChange: (v) => set(Math.min(1e8, digits(v))), placeholder: hint }) });
}
function OptionForm({ o: o2, put, close, remove }) {
  const { lang } = O();
  const row = (label, el) => /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
    /* @__PURE__ */ jsx("span", { className: "text-[14px] font-bold", children: label }),
    /* @__PURE__ */ jsx("div", { className: "w-[150px] shrink-0", children: el })
  ] });
  return /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ jsx(Text, { label: l(lang, "Name", "Nombre"), value: o2.title, onChange: (v) => put({ title: v.slice(0, 80) }), placeholder: l(lang, "Guatapé, full day", "Guatapé, día completo") }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ jsx(Chip, { on: o2.kind === "van", onClick: () => put({ kind: "van", max_people: Math.min(12, o2.max_people), min_people: Math.min(12, o2.min_people) }), children: "Van" }),
      /* @__PURE__ */ jsx(Chip, { on: o2.kind === "bus", onClick: () => put({ kind: "bus", max_people: o2.max_people <= 12 ? 40 : o2.max_people }), children: "Bus" })
    ] }),
    /* @__PURE__ */ jsx(Num, { label: l(lang, "Price, in pesos", "Precio, en pesos"), value: o2.price_cop, set: (n) => put({ price_cop: n }), hint: "450.000" }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ jsx(Chip, { on: o2.basis === "total", onClick: () => put({ basis: "total" }), children: l(lang, "Total", "En total") }),
      /* @__PURE__ */ jsx(Chip, { on: o2.basis === "person", onClick: () => put({ basis: "person" }), children: l(lang, "Per person", "Por persona") })
    ] }),
    row(l(lang, "Fewest people", "Mínimo de personas"), /* @__PURE__ */ jsx(re, { value: o2.min_people, min: 1, max: cap(o2.kind), coarse: 5, onChange: (v) => put({ min_people: v ?? 1, max_people: Math.max(o2.max_people, v ?? 1) }) })),
    row(l(lang, "Most people", "Máximo de personas"), /* @__PURE__ */ jsx(re, { value: o2.max_people, min: 1, max: cap(o2.kind), coarse: 5, onChange: (v) => put({ max_people: v ?? 1, min_people: Math.min(o2.min_people, v ?? 1) }) })),
    row(l(lang, "Hours", "Horas"), /* @__PURE__ */ jsx(re, { value: o2.hours ?? 0, min: 0, max: 240, coarse: 4, onChange: (v) => put({ hours: v || null }) })),
    /* @__PURE__ */ jsx(Text, { label: l(lang, "Details", "Detalles"), value: o2.note ?? "", onChange: (v) => put({ note: v.slice(0, 200) || null }), placeholder: l(lang, "Lunch included", "Incluye almuerzo") }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ jsx("button", { type: "button", onClick: remove, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold text-red-700 dark:bg-white/10 dark:text-red-300", children: l(lang, "Remove", "Quitar") }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: close, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Done", "Listo") })
    ] })
  ] });
}
function RateForm({ kind, r, set }) {
  const { lang } = O();
  const x = r ?? { kind, start_cop: 0, km_cop: 0, hour_cop: 0, min_cop: 0 };
  return /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ jsx(We, { on: !!r, onChange: (v) => set(v ? x : null), label: kind === "van" ? l(lang, "Van, 8 to 12 people", "Van, 8 a 12 personas") : l(lang, "Bus, 13 people or more", "Bus, 13 personas o más") }),
    r && /* @__PURE__ */ jsxs(Fragment$1, { children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ jsx(Num, { label: l(lang, "Start", "Arranque"), value: r.start_cop, set: (n) => set({ ...r, start_cop: Math.min(1e7, n) }), hint: "50.000" }),
        /* @__PURE__ */ jsx(Num, { label: l(lang, "Lowest price", "Precio mínimo"), value: r.min_cop, set: (n) => set({ ...r, min_cop: n }), hint: "150.000" }),
        /* @__PURE__ */ jsx(Num, { label: l(lang, "Per kilometer", "Por kilómetro"), value: r.km_cop, set: (n) => set({ ...r, km_cop: Math.min(1e6, n) }), hint: "3.000" }),
        /* @__PURE__ */ jsx(Num, { label: l(lang, "Per hour", "Por hora"), value: r.hour_cop, set: (n) => set({ ...r, hour_cop: Math.min(1e7, n) }), hint: "40.000" })
      ] }),
      (r.km_cop > 0 || r.hour_cop > 0) && /* @__PURE__ */ jsx("p", { className: "text-[14px]", children: U(lang, "Example: 40 km and 3 hours is {0}.", "Ejemplo: 40 km y 3 horas son {0}.", [pesos(distanceTotal(r, 40, 3), lang)]) })
    ] })
  ] });
}
function Asks() {
  const { lang } = O();
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const load = () => hires("company").then((x) => {
    setList(x);
    setErr("");
  }).catch((e) => setErr(sayError(e, lang)));
  useEffect(() => {
    void load();
  }, []);
  const say = async (id, yes) => {
    setBusy(id);
    try {
      await answerHire(id, yes);
      await load();
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy("");
  };
  return /* @__PURE__ */ jsxs(Fragment$1, { children: [
    /* @__PURE__ */ jsx(Err, { children: err }),
    !list && err && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
      setErr("");
      void load();
    }, className: "btn-primary mt-3 w-full", children: l(lang, "Try again", "Intentar otra vez") }),
    !list && !err && /* @__PURE__ */ jsx("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }),
    list?.length === 0 && /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(lang, "No requests yet. Share your link to get the first one.", "Todavía no hay solicitudes. Comparta su enlace para recibir la primera.") }),
    list?.map((h) => /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ jsx(HireCard, { h }),
      h.state === "sent" && /* @__PURE__ */ jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy, onClick: () => void say(h.id, false), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10", children: l(lang, "Decline", "Rechazar") }),
        /* @__PURE__ */ jsx("button", { type: "button", disabled: !!busy, onClick: () => void say(h.id, true), className: "btn-primary disabled:opacity-40", children: l(lang, "Accept", "Aceptar") })
      ] })
    ] }, h.id))
  ] });
}
function HireCard({ h }) {
  const { lang } = O();
  const tz = "America/Bogota";
  const [bg, fg, word] = h.state === "accepted" ? ["#DDF5EC", "#0B5B43", l(lang, "Accepted", "Aceptada")] : h.state === "sent" ? ["#FDF3D7", "#6B4A00", l(lang, "Waiting", "En espera")] : ["#FBE3E1", "#8E1F17", h.state === "declined" ? l(lang, "Declined", "Rechazada") : l(lang, "Cancelled", "Cancelada")];
  return /* @__PURE__ */ jsxs(Fragment$1, { children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsx("b", { className: "min-w-0 text-[16px] leading-snug", children: h.title }),
      /* @__PURE__ */ jsx("span", { className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold", style: { background: bg, color: fg }, children: word })
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "mt-0.5 text-[14px] opacity-75", children: [
      h.who,
      " · ",
      U(lang, "{0} people", "{0} personas", [h.people]),
      h.hours ? ` · ${h.hours} h` : "",
      h.km ? ` · ${h.km.toLocaleString(lang === "en" ? "en-US" : "es-CO")} km` : ""
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[14.5px] font-bold", children: [
      longDay(h.starts_at, lang, tz),
      ", ",
      clock(h.starts_at, lang, tz)
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[14px] leading-snug", children: [
      h.pickup,
      h.dropoff ? ` → ${h.dropoff}` : ""
    ] }),
    h.note && /* @__PURE__ */ jsx("p", { className: "mt-1 text-[14px] opacity-75", children: h.note }),
    /* @__PURE__ */ jsxs("p", { className: "mt-1.5 text-[17px] font-extrabold", children: [
      pesos(h.total_cop, lang),
      " ",
      /* @__PURE__ */ jsx("span", { className: "text-[13.5px] font-bold opacity-70", children: l(lang, "total", "en total") })
    ] })
  ] });
}
function HireBus() {
  const { lang } = O();
  const { code = "" } = Ce();
  const { data: g, loading, error, retry } = fe(() => getGuide(code), [code]);
  if (loading) return /* @__PURE__ */ jsx(Wait, {});
  if (error && !g) return /* @__PURE__ */ jsx(Failed, { again: retry, children: l(lang, "The prices didn't load. Check your connection.", "Los precios no cargaron. Revise su conexión.") });
  if (!g) return /* @__PURE__ */ jsx("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: l(lang, "This company is not taking requests right now.", "Esta empresa no está recibiendo solicitudes en este momento.") });
  return /* @__PURE__ */ jsx(Hire, { g, fresh: retry, late: !!error });
}
const TZ = "America/Bogota";
function Hire({ g, fresh, late }) {
  const { lang } = O();
  const { userId } = Ze();
  const nav = le();
  const [people, setPeople] = useState(10);
  const [way, setWay] = useState(g.options.length ? "option" : "distance");
  const [pick, setPick] = useState("");
  const [day, setDay] = useState(() => dayKey(1, TZ));
  const [time, setTime] = useState("08:00");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [wish, setWish] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null);
  const [change, setChange] = useState(null);
  const kind = people <= 12 && g.rates.some((r) => r.kind === "van") ? "van" : "bus";
  const rate = g.rates.find((r) => r.kind === kind);
  const route = uo(way === "distance" && from ? { label: from } : null, [], way === "distance" && to ? { label: to } : null);
  const drive = route ? roundHours(route.minutes / 60) : 0.5;
  const hours = Math.max(drive, wish);
  const km = route ? roundKm(route.km) : 0;
  const o2 = g.options.find((x) => x.id === pick && fits(x, people));
  const total = way === "option" ? o2 ? optionTotal(o2, people) : 0 : route && rate ? distanceTotal(rate, km, hours) : 0;
  const shown = useMemo(() => [...g.options].sort((a2, b2) => Number(fits(b2, people)) - Number(fits(a2, people))), [g.options, people]);
  const startsAt = `${day}T${time || "08:00"}:00-05:00`;
  const agreed = way === "option" ? o2?.quote : rate?.quote;
  const newer = !!change && agreed === change.quote;
  useEffect(() => {
    setErr("");
    setChange(null);
  }, [people, way, pick, day, time, from, to, hours, note]);
  const ready = total > 0 && from.trim().length > 2 && !!day && !!time;
  async function send() {
    if (busy || !agreed) return;
    if (!userId) {
      nav(`/signin?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const p = { way, quote: agreed, option_id: way === "option" ? pick : null, kind, people, km: way === "distance" ? km : null, hours: way === "distance" ? hours : null, starts_at: startsAt, pickup: from, dropoff: to || null, note };
      const a2 = await askHire(g.code, p, total, opFor(`hire:${userId}`, { code: g.code, p, total }));
      if (a2.ok) {
        opDone(`hire:${userId}`);
        setDone(a2.total_cop);
      } else {
        opDone(`hire:${userId}`);
        fresh();
        if (a2.reason === "price_changed" && a2.total_cop != null) setChange({ from: total, quote: a2.quote });
        else {
          setPick("");
          setErr(l(lang, "The company no longer offers that price. Choose another one.", "La empresa ya no ofrece ese precio. Elija otro."));
        }
      }
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  }
  if (done != null) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsxs("section", { className: "card mt-6 !p-6 text-center", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-[22px] font-extrabold", children: l(lang, "Request sent", "Solicitud enviada") }),
      /* @__PURE__ */ jsx("p", { className: "mt-2 text-[15px]", children: U(lang, "{0} answers next. You pay nothing now.", "Ahora responde {0}. Por ahora no paga nada.", [g.company.name]) }),
      /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[15px] font-bold", children: [
        longDay(startsAt, lang, TZ),
        ", ",
        clock(startsAt, lang, TZ)
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-[22px] font-extrabold", children: pesos(done, lang) })
    ] }),
    /* @__PURE__ */ jsx("button", { type: "button", onClick: () => nav("/rides/hires"), className: "btn-primary mt-3 w-full", children: l(lang, "See my requests", "Ver mis solicitudes") })
  ] });
  const where = /* @__PURE__ */ jsxs(Fragment$1, { children: [
    /* @__PURE__ */ jsx(Le, { label: l(lang, "Pickup", "Recogida"), lang, children: /* @__PURE__ */ jsx(Ut, { id: "hire-from", ariaLabel: l(lang, "Pickup", "Recogida"), value: from, onChange: setFrom, placeholder: l(lang, "Search for an address", "Buscar dirección") }) }),
    way === "distance" && /* @__PURE__ */ jsx(Le, { label: l(lang, "Destination", "Destino"), lang, children: /* @__PURE__ */ jsx(Ut, { id: "hire-to", ariaLabel: l(lang, "Destination", "Destino"), value: to, onChange: setTo, placeholder: l(lang, "Search for an address", "Buscar dirección") }) })
  ] });
  return /* @__PURE__ */ jsxs("div", { className: "pb-56", children: [
    /* @__PURE__ */ jsx(Title, { children: g.company.name }),
    /* @__PURE__ */ jsxs(ee, { to: `/rides/p/${g.company.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ jsxs("span", { className: "min-w-0 opacity-75", children: [
        l(lang, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
        " ",
        g.company.rnt
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "shrink-0 font-bold", children: [
        l(lang, "Reviews", "Reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 flex items-center justify-between gap-3 !p-4", children: [
      /* @__PURE__ */ jsx("span", { className: "text-[15px] font-extrabold", children: l(lang, "How many people?", "¿Cuántas personas?") }),
      /* @__PURE__ */ jsx("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ jsx(re, { value: people, min: 1, max: 100, coarse: 5, onChange: (v) => setPeople(v ?? 1) }) })
    ] }),
    g.options.length > 0 && g.rates.length > 0 && /* @__PURE__ */ jsx("div", { className: "mt-3", children: /* @__PURE__ */ jsx(Xe, { value: way, onChange: (v) => setWay(v), options: [{ value: "option", label: l(lang, "Fixed prices", "Precios fijos") }, { value: "distance", label: l(lang, "Your own trip", "Su propio viaje") }] }) }),
    way === "option" ? shown.map((x) => {
      const ok = fits(x, people);
      const on = ok && x.id === pick;
      return /* @__PURE__ */ jsx("button", { type: "button", "aria-pressed": on, disabled: !ok, onClick: () => setPick(x.id), className: `ow-tap card mt-3 block w-full !p-4 text-left ${ok ? "" : "opacity-50"}`, style: on ? { boxShadow: "0 0 0 2.5px #15C2B2" } : void 0, children: /* @__PURE__ */ jsx(OptionLine, { o: x, people: ok ? people : void 0 }) }, x.id);
    }) : null,
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
      where,
      /* @__PURE__ */ jsx(Le, { label: l(lang, "Date", "Fecha"), lang, children: /* @__PURE__ */ jsx(ca, { value: day, onChange: setDay, min: dayKey(0, TZ) }) }),
      /* @__PURE__ */ jsx(Le, { label: l(lang, "Time", "Hora"), lang, children: /* @__PURE__ */ jsx(da, { value: time, onChange: setTime, defaultTime: "08:00" }) }),
      way === "distance" && /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[14px] font-bold", children: l(lang, "Hours you need it", "Horas que lo necesita") }),
        /* @__PURE__ */ jsx("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ jsx(re, { value: hours, min: drive, max: 240, step: 0.5, coarse: 2, onChange: (v) => setWish(v ?? 0) }) })
      ] }),
      /* @__PURE__ */ jsx(Text, { label: l(lang, "Anything the company should know", "Algo que la empresa deba saber"), value: note, onChange: (v) => setNote(v.slice(0, 500)) })
    ] }),
    way === "distance" && !rate && /* @__PURE__ */ jsx(Err, { children: l(lang, "This company has no vehicle that size.", "Esta empresa no tiene un vehículo de ese tamaño.") }),
    way === "distance" && from && to && route === null && /* @__PURE__ */ jsx(Err, { children: l(lang, "We can't measure that trip. Choose both addresses from the list.", "No podemos medir ese viaje. Elija las dos direcciones de la lista.") }),
    g.note && /* @__PURE__ */ jsxs("p", { className: "mt-3 text-[14px]", children: [
      /* @__PURE__ */ jsx("b", { children: l(lang, "Included:", "Incluye:") }),
      " ",
      g.note
    ] }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-end justify-between gap-3", children: [
        /* @__PURE__ */ jsxs("span", { className: "text-[14px]", children: [
          /* @__PURE__ */ jsx("b", { className: "block text-[21px] leading-tight", children: total ? pesos(total, lang) : "—" }),
          total ? U(lang, "{0} each", "{0} cada uno", [pesos(each(total, people), lang)]) : l(lang, "Choose a price and a pickup", "Elija un precio y la recogida")
        ] }),
        way === "distance" && route ? /* @__PURE__ */ jsxs("span", { className: "shrink-0 text-right text-[13.5px] opacity-70", children: [
          km.toLocaleString(lang === "en" ? "en-US" : "es-CO"),
          " km",
          /* @__PURE__ */ jsx("br", {}),
          hours,
          " h · ",
          kind === "van" ? "Van" : "Bus"
        ] }) : null
      ] }),
      change && /* @__PURE__ */ jsxs("div", { role: "alert", "data-ow": "hire-price-changed", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[14px]", children: [
        /* @__PURE__ */ jsx("p", { className: "font-bold", children: l(lang, "The company changed this price or what it covers.", "La empresa cambió este precio o lo que cubre.") }),
        newer ? /* @__PURE__ */ jsxs("p", { className: "mt-1", children: [
          /* @__PURE__ */ jsx("span", { className: "line-through opacity-60", children: pesos(change.from, lang) }),
          " ",
          /* @__PURE__ */ jsx("b", { children: pesos(total, lang) })
        ] }) : late ? /* @__PURE__ */ jsx("button", { type: "button", onClick: fresh, className: "ow-tap min-h-11 font-extrabold underline underline-offset-4", children: l(lang, "Load the new price", "Cargar el precio nuevo") }) : /* @__PURE__ */ jsx("p", { className: "mt-1", children: "…" })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "hire-send", disabled: !ready || busy || !agreed || !!change && !newer, onClick: () => void send(), className: "btn-primary mt-3 w-full disabled:opacity-40", children: change && newer ? U(lang, "Accept {0} and send", "Aceptar {0} y enviar", [pesos(total, lang)]) : l(lang, "Send request", "Enviar solicitud") })
    ] })
  ] });
}
const grey = "ow-tap grid min-h-11 w-full place-items-center rounded-xl bg-ink/5 px-3 text-[14px] font-extrabold dark:bg-white/10";
function MyBookings() {
  const { lang } = O();
  const nav = le();
  const [n, setN] = useState(0);
  const { data, error, loading, retry } = fe(myBookings, [n]);
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours"), children: l(lang, "My tickets", "Mis tiquetes") }),
    loading && !data ? /* @__PURE__ */ jsx(Wait, {}) : error ? /* @__PURE__ */ jsx(Failed, { again: retry, children: l(lang, "Your tickets didn't load. Check your connection.", "Sus tiquetes no cargaron. Revise su conexión.") }) : data?.length ? /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-3", children: data.map((b2) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(One, { b: b2, again: () => setN((x) => x + 1) }) }, b2.registration_id)) }) : /* @__PURE__ */ jsxs("p", { className: "card mt-3 !p-6 text-center text-[15px]", children: [
      l(lang, "You have no tours booked.", "No tiene tours reservados."),
      " ",
      /* @__PURE__ */ jsx(ee, { className: "font-bold underline", to: "/rides/tours", children: l(lang, "See tours", "Ver tours") })
    ] })
  ] });
}
function One({ b: b2, again }) {
  const { lang } = O();
  const [q, setQ] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (f2) => {
    setBusy(true);
    setErr("");
    try {
      await f2();
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  };
  const gone = b2.state === "cancelled" || b2.cancelling;
  const future = new Date(b2.starts_at) > /* @__PURE__ */ new Date();
  return /* @__PURE__ */ jsxs("section", { className: "card !p-4", children: [
    /* @__PURE__ */ jsx("h2", { className: "text-[17px] font-extrabold", children: b2.title }),
    /* @__PURE__ */ jsx("p", { className: "text-[14px] first-letter:uppercase", children: longDay(b2.starts_at, lang, b2.timezone) }),
    /* @__PURE__ */ jsxs("p", { className: "text-[14.5px] font-bold", children: [
      clock(b2.starts_at, lang, b2.timezone),
      " · Bus ",
      b2.bus,
      " · ",
      U(lang, b2.quantity === 1 ? "{0} person" : "{0} people", b2.quantity === 1 ? "{0} persona" : "{0} personas", [b2.quantity])
    ] }),
    /* @__PURE__ */ jsx("p", { className: "text-[13.5px] opacity-70", children: b2.meeting_point }),
    /* @__PURE__ */ jsx("p", { className: "mt-1 text-[15px] font-extrabold", children: money(b2.total + b2.fee, b2.currency, lang) }),
    gone ? /* @__PURE__ */ jsx("p", { className: "mt-2 text-[14px] font-bold text-red-700 dark:text-red-300", children: b2.refund ? b2.pay_mode === "direct" ? U(lang, "Cancelled. Ask {0} for your {1} back: you paid the company directly.", "Cancelado. Pídale a {0} sus {1}: usted le pagó directo a la empresa.", [b2.operator, money(b2.refund, b2.currency, lang)]) : U(lang, "Cancelled. {0} goes back to you.", "Cancelado. Se le devuelven {0}.", [money(b2.refund, b2.currency, lang)]) : l(lang, "Cancelled", "Cancelado") }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
      b2.state === "held" && /* @__PURE__ */ jsxs("p", { className: "mt-2 rounded-xl bg-amber-500/15 p-3 text-[13.5px] font-semibold", children: [
        U(lang, "Not paid yet. Until {0} we hold the seats.", "Sin pagar. Hasta {0} le guardamos los puestos.", [atClock(b2.hold_until, lang, b2.timezone)]),
        b2.pay_note ? ` ${b2.pay_note}` : ""
      ] }),
      b2.ticket_token && /* @__PURE__ */ jsx("a", { href: `/events/gt/${b2.ticket_token}`, className: "btn-primary mt-3 block w-full text-center", children: l(lang, "Open my ticket", "Abrir mi tiquete") }),
      future && (q == null ? /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, className: `${grey} mt-2`, onClick: () => run(async () => setQ(b2.state === "held" ? 0 : (await refundQuote(b2.registration_id))?.refund ?? 0)), children: l(lang, "Cancel", "Cancelar") }) : /* @__PURE__ */ jsxs("div", { className: "mt-3", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[14px]", children: b2.state === "held" ? l(lang, "Give the seats back?", "¿Liberar los puestos?") : q > 0 ? b2.pay_mode === "direct" ? U(lang, "The company owes you {0} back.", "La empresa le debe devolver {0}.", [money(q, b2.currency, lang)]) : U(lang, "You get {0} back.", "Le devolvemos {0}.", [money(q, b2.currency, lang)]) : l(lang, "It is too late for a refund. You get nothing back.", "Ya no hay devolución. No recibe nada de vuelta.") }),
        /* @__PURE__ */ jsxs("div", { className: "mt-2 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("button", { type: "button", className: grey, onClick: () => setQ(null), children: l(lang, "Keep it", "Conservar") }),
          /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, className: grey, onClick: () => run(async () => {
            await cancelMine(b2.registration_id);
            again();
          }), children: l(lang, "Yes, cancel", "Sí, cancelar") })
        ] })
      ] }))
    ] }),
    /* @__PURE__ */ jsx(Err, { children: err })
  ] });
}
function PayReturn() {
  const { lang } = O();
  const { registration = "" } = Ce();
  const [a2, setA] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let on = true;
    (async () => {
      for (let i = 0; i < 6 && on; i++) {
        try {
          const r = await checkCard(registration);
          if (!on) return;
          setA(r);
          setErr("");
          if (r.state !== "waiting") return;
        } catch (e) {
          if (on) setErr(sayError(e, lang));
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
    })();
    return () => {
      on = false;
    };
  }, [registration]);
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { children: a2?.state === "confirmed" ? l(lang, "Paid", "Pagado") : l(lang, "Your payment", "Su pago") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-5 text-[15px]", children: [
      a2?.state === "confirmed" && a2.booking?.ticket_token ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsx("p", { className: "font-bold", children: l(lang, "Your ticket is ready.", "Su tiquete está listo.") }),
        /* @__PURE__ */ jsx("a", { href: `/events/gt/${a2.booking.ticket_token}`, className: "btn-primary mt-3 block w-full text-center", children: l(lang, "Open my ticket", "Abrir mi tiquete") })
      ] }) : a2?.state === "refunded" ? /* @__PURE__ */ jsx("p", { children: l(lang, "The seats were gone when the payment arrived, so we sent the full amount back to your card.", "Cuando llegó el pago ya no había puestos, así que devolvimos todo a su tarjeta.") }) : a2?.state === "expired" ? /* @__PURE__ */ jsx("p", { children: l(lang, "The payment was not finished and nothing was charged.", "El pago no se terminó y no se cobró nada.") }) : /* @__PURE__ */ jsx("p", { children: l(lang, "Not paid yet. If you did pay, your ticket will appear in My tickets within five minutes.", "Todavía sin pagar. Si ya pagó, su tiquete aparece en Mis tiquetes en menos de cinco minutos.") }),
      /* @__PURE__ */ jsx(Err, { children: err }),
      /* @__PURE__ */ jsx(ee, { to: "/rides/tours/bookings", className: `${grey} mt-3`, children: l(lang, "My tickets", "Mis tiquetes") })
    ] })
  ] });
}
function MyHires() {
  const { lang } = O();
  const nav = le();
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => hires("mine").then((x) => {
    setList(x);
    setErr("");
  }).catch((e) => setErr(sayError(e, lang)));
  useEffect(() => {
    void load();
  }, []);
  const cancel = async (id) => {
    setBusy(true);
    try {
      await cancelHire(id);
      setAsk("");
      await load();
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  };
  const grey2 = "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10";
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav(-1), children: l(lang, "My requests", "Mis solicitudes") }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    !list && (err ? /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void load(), className: "btn-primary mt-3 w-full", children: l(lang, "Try again", "Intentar otra vez") }) : /* @__PURE__ */ jsx("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })),
    list?.length === 0 && /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(lang, "No requests yet.", "Todavía no hay solicitudes.") }),
    list?.map((h) => {
      const open = (h.state === "sent" || h.state === "accepted") && new Date(h.starts_at).getTime() > Date.now();
      return /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ jsx(HireCard, { h }),
        h.state === "declined" && h.decline_note && /* @__PURE__ */ jsx("p", { className: "mt-2 text-[14px]", children: h.decline_note }),
        open && (ask === h.id ? /* @__PURE__ */ jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setAsk(""), className: grey2, children: l(lang, "Keep it", "Conservar") }),
          /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: () => void cancel(h.id), className: `${grey2} text-red-700 dark:text-red-300`, children: l(lang, "Yes, cancel", "Sí, cancelar") })
        ] }) : /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setAsk(h.id), className: `${grey2} mt-3 w-full`, children: l(lang, "Cancel request", "Cancelar solicitud") }))
      ] }, h.id);
    })
  ] });
}
const btn = "ow-tap grid min-h-11 place-items-center rounded-xl bg-ink/5 px-2 text-center text-[13.5px] font-extrabold dark:bg-white/10";
function MyTours() {
  const { lang } = O();
  const nav = le();
  const admin = ma();
  const [n, setN] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState("");
  const { data, error, loading } = fe(async () => {
    const [papers, tours, trips, buses] = await Promise.all([myPapers(), myTours(), myTrips(), myBuses()]);
    return { papers, tours, trips, buses };
  }, [n]);
  async function run(f2) {
    setBusy(true);
    setErr("");
    try {
      await f2();
      setAsk("");
      setN((x) => x + 1);
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  }
  if (loading && !data) return /* @__PURE__ */ jsx("p", { className: "py-16 text-center text-sm opacity-60", children: "…" });
  const check = admin && /* @__PURE__ */ jsx(ee, { to: "/rides/tours/check", className: "ow-tap mt-3 block min-h-11 py-2 text-center text-[14px] font-bold underline underline-offset-4", children: l(lang, "Companies to check", "Empresas por revisar") });
  if (error || !data) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours"), children: l(lang, "My company", "Mi empresa") }),
    /* @__PURE__ */ jsx(Failed, { again: () => setN((x) => x + 1) })
  ] });
  if (!data.papers) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours"), children: l(lang, "My company", "Mi empresa") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-[19px] font-extrabold leading-snug", style: { textWrap: "balance" }, children: l(lang, "Fill your bus with one QR code", "Llene su bus con un solo código QR") }),
      /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-2.5 text-[15px] leading-snug", children: [
        l(lang, "Chivas, tour buses and vans of 8 or more.", "Chivas, buses de turismo y vans de 8 puestos o más."),
        l(lang, "You set the price, the route and the times.", "Usted pone el precio, la ruta y las horas."),
        l(lang, "People scan, choose a time and get their ticket.", "La gente escanea, elige la hora y recibe su tiquete."),
        l(lang, "When a bus is full, the next one is offered.", "Cuando un bus se llena, se ofrece el siguiente.")
      ].map((x) => /* @__PURE__ */ jsxs("li", { className: "flex gap-2.5", children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal" }),
        x
      ] }, x)) }),
      /* @__PURE__ */ jsx(ee, { to: "/rides/tours/new", className: "btn-primary mt-4 grid w-full place-items-center", children: l(lang, "Set up my company", "Registrar mi empresa") })
    ] }),
    check
  ] });
  const state = data.papers.status === "approved" ? l(lang, "Approved", "Aprobados") : data.papers.status === "submitted" ? l(lang, "Being checked", "En revisión") : l(lang, "Need a change", "Por corregir");
  const bus = (t) => data.buses.find((b2) => b2.id === t.bus_id)?.label ?? "";
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours"), children: l(lang, "My company", "Mi empresa") }),
    /* @__PURE__ */ jsx("div", { className: "mt-3 grid grid-cols-3 gap-2", children: [["/rides/tours/new?step=papers", l(lang, "Papers", "Papeles"), state], ["/rides/tours/new?step=buses", l(lang, "Buses", "Buses"), String(data.buses.length)], ["/rides/tours/prices", l(lang, "Rates", "Tarifas"), l(lang, "Whole bus", "Bus completo")]].map(([to, l2, sub]) => /* @__PURE__ */ jsx(ee, { to, className: "card ow-tap grid min-h-[60px] place-items-center !p-2 text-center text-[14px] font-extrabold", children: /* @__PURE__ */ jsxs("span", { children: [
      l2,
      /* @__PURE__ */ jsx("span", { className: "block text-[12px] font-bold opacity-65", children: sub })
    ] }) }, to)) }),
    data.papers && data.papers.status !== "approved" && /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px] font-semibold", children: data.papers.status === "submitted" ? l(lang, "We are checking your tourism registry number. Your tours go on sale after that.", "Estamos revisando su número de registro de turismo. Después de eso sus tours salen a la venta.") : U(lang, "Your papers were not approved. {0}", "Sus papeles no fueron aprobados. {0}", [data.papers.review_note ?? ""]) }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    data.trips.length > 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [
      /* @__PURE__ */ jsx("h2", { className: "mt-5 text-[17px] font-extrabold", children: l(lang, "Next trips with bookings", "Próximos viajes con reservas") }),
      /* @__PURE__ */ jsx("ul", { className: "mt-2 space-y-2", children: data.trips.map((t) => {
        const tour = data.tours.find((x) => x.id === t.tour_id);
        const tz = tour?.timezone ?? "America/Bogota";
        return /* @__PURE__ */ jsxs("li", { className: "card !p-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxs(ee, { to: `/rides/tours/bus/${t.id}`, className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxs("b", { className: "block text-[15px]", children: [
                clock(t.starts_at, lang, tz),
                " · Bus ",
                bus(t)
              ] }),
              /* @__PURE__ */ jsxs("span", { className: "block text-[13px] opacity-65 first-letter:uppercase", children: [
                longDay(t.starts_at, lang, tz),
                " · ",
                tour?.title
              ] })
            ] }),
            t.status === "cancelled" ? /* @__PURE__ */ jsx("span", { className: "text-[13.5px] font-bold text-red-700 dark:text-red-300", children: l(lang, "Cancelled", "Cancelado") }) : /* @__PURE__ */ jsx("button", { type: "button", className: btn, onClick: () => setAsk((a2) => a2 === t.id ? "" : t.id), children: l(lang, "Cancel", "Cancelar") })
          ] }),
          ask === t.id && /* @__PURE__ */ jsxs("div", { className: "mt-3", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[13.5px]", children: l(lang, "Everybody gets a full refund. If they paid you directly, you give it back. Why?", "A todos se les devuelve todo. Si le pagaron directo a usted, usted lo devuelve. ¿Por qué?") }),
            /* @__PURE__ */ jsx("div", { className: "mt-2 grid grid-cols-2 gap-2", children: [["weather", l(lang, "Weather", "Clima")], ["mechanical", l(lang, "Bus problem", "Falla del bus")], ["too_few", l(lang, "Too few people", "Muy poca gente")], ["other", l(lang, "Something else", "Otra cosa")]].map(([k, l2]) => /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, className: btn, onClick: () => run(() => cancelTrip(t, k)), children: l2 }, k)) })
          ] })
        ] }, t.id);
      }) })
    ] }),
    data.tours.length > 0 && /* @__PURE__ */ jsx("ul", { className: "mt-5 space-y-3", children: data.tours.map((t) => /* @__PURE__ */ jsxs("li", { className: "card !p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("h2", { className: "min-w-0 text-[17px] font-extrabold", children: t.title }),
        /* @__PURE__ */ jsx("span", { className: `shrink-0 text-[13px] font-extrabold ${t.status === "live" ? "text-teal-deep dark:text-teal" : "opacity-60"}`, children: t.status === "live" ? l(lang, "On sale", "A la venta") : t.status === "paused" ? l(lang, "Paused", "En pausa") : l(lang, "Not on sale", "Sin publicar") })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ jsx(ee, { className: btn, to: `/rides/tours/new?step=tour&id=${t.id}`, children: l(lang, "Change", "Cambiar") }),
        /* @__PURE__ */ jsx(ee, { className: btn, to: `/rides/tours/${t.id}/times`, children: l(lang, "Times", "Horas") }),
        /* @__PURE__ */ jsx(ee, { className: btn, to: `/rides/tours/${t.id}/qr`, children: "QR" }),
        /* @__PURE__ */ jsx(ee, { className: btn, to: `/rides/tour/${t.code}`, children: l(lang, "Buyer page", "Página") })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: () => run(() => setStatus(t.id, t.status === "live" ? "paused" : "live")), className: `${t.status === "live" ? btn : "btn-primary"} mt-2 w-full`, children: t.status === "live" ? l(lang, "Pause sales", "Pausar ventas") : l(lang, "Put on sale", "Poner a la venta") })
    ] }, t.id)) }),
    /* @__PURE__ */ jsx(ee, { to: "/rides/tours/new?step=tour", className: "btn-primary mt-5 block w-full text-center", children: data.tours.length ? l(lang, "Add a tour", "Agregar un tour") : l(lang, "Create your first tour", "Cree su primer tour") }),
    check
  ] });
}
const DAY = 1440;
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const toMin = (s2) => {
  const [h, m] = s2.split(":").map(Number);
  return h * 60 + m;
};
function planTimes(p) {
  const out = /* @__PURE__ */ new Set();
  if (p.every > 0) for (let t = p.first; t <= p.last && t < DAY; t += p.every) out.add(t);
  p.removed.forEach((t) => out.delete(t));
  p.added.forEach((t) => out.add(t));
  return [...out].sort((a2, b2) => a2 - b2);
}
function deal(times, buses, busy) {
  const byBus = Array.from({ length: buses }, () => []);
  const noBus = [];
  for (const t of times) {
    let pick = -1;
    for (let b2 = 0; b2 < buses; b2++) {
      const free = byBus[b2].length ? byBus[b2][byBus[b2].length - 1] + busy : -Infinity;
      if (free > t) continue;
      if (byBus[b2].length && t + busy - DAY > byBus[b2][0]) continue;
      const pickFree = pick < 0 ? Infinity : byBus[pick].length ? byBus[pick][byBus[pick].length - 1] + busy : -Infinity;
      if (free < pickFree) pick = b2;
    }
    if (pick < 0) noBus.push(t);
    else byBus[pick].push(t);
  }
  return { byBus, noBus };
}
const fastestEvery = (buses, busy) => Math.max(5, Math.ceil(busy / Math.max(1, buses) / 5) * 5);
function fromRows(rows) {
  const groups = /* @__PURE__ */ new Map();
  for (const r of rows) {
    const k = [...r.weekdays].sort((a2, b2) => a2 - b2).join(",");
    const g = groups.get(k) ?? /* @__PURE__ */ new Set();
    r.times.forEach((t) => g.add(toMin(t)));
    groups.set(k, g);
  }
  return [...groups].map(([k, set]) => {
    const t = [...set].sort((a2, b2) => a2 - b2);
    const gaps = /* @__PURE__ */ new Map();
    t.slice(1).forEach((x, i) => gaps.set(x - t[i], (gaps.get(x - t[i]) ?? 0) + 1));
    const every = [...gaps].sort((a2, b2) => b2[1] - a2[1] || a2[0] - b2[0])[0]?.[0] ?? 60;
    const p = { days: k.split(",").map(Number), first: t[0], last: t[t.length - 1], every, removed: [], added: [] };
    const made = new Set(planTimes(p));
    return { ...p, removed: [...made].filter((x) => !set.has(x)), added: t.filter((x) => !made.has(x)) };
  });
}
function toRows(plans, busIds, busy) {
  return plans.flatMap((p) => p.days.length ? deal(planTimes(p), busIds.length, busy).byBus.map((times, i) => ({ bus_id: busIds[i], weekdays: [...p.days].sort((a2, b2) => a2 - b2), times: times.map(hhmm) })).filter((r) => r.times.length) : []);
}
const takeDay = (plans, at, day) => plans.map((p, i) => i === at ? { ...p, days: p.days.includes(day) ? p.days.filter((d2) => d2 !== day) : [...p.days, day] } : { ...p, days: p.days.filter((d2) => d2 !== day) });
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const BUS_TINT = ["#0F766E", "#B45309", "#4338CA", "#BE185D", "#15803D", "#7C2D12", "#1D4ED8", "#6D28D9"];
const NEW_PLAN = { days: [1, 2, 3, 4, 5, 6, 0], first: 13 * 60, last: 21 * 60, every: 30, removed: [], added: [] };
function ScheduleBuilder() {
  const { lang } = O();
  const nav = le();
  const { id = "" } = Ce();
  const { data, loading, retry } = fe(async () => {
    const [buses, tour] = await Promise.all([myBuses(), myTimetable(id)]);
    return { buses, tour };
  }, [id]);
  const head = /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours/mine"), children: l(lang, "Departure times", "Horas de salida") });
  if (loading) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    head,
    /* @__PURE__ */ jsx(Wait, {})
  ] });
  if (!data) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    head,
    /* @__PURE__ */ jsx(Failed, { again: retry })
  ] });
  if (!data.tour) return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    head,
    /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(lang, "This tour isn't yours or no longer exists.", "Este tour no es suyo o ya no existe.") })
  ] });
  return /* @__PURE__ */ jsx(Builder, { buses: data.buses, tour: data.tour }, id);
}
function start(rows, buses, trip) {
  if (!rows.length) return { plans: [{ ...NEW_PLAN, every: Math.max(30, fastestEvery(buses.length, trip)) }], off: [], dates: {} };
  const used = new Set(rows.map((r) => r.bus_id));
  const same = rows.every((r) => r.starts_on === rows[0].starts_on && r.ends_on === rows[0].ends_on);
  return { plans: fromRows(rows), off: buses.filter((b2) => !used.has(b2.id)).map((b2) => b2.id), dates: same ? { starts_on: rows[0].starts_on, ends_on: rows[0].ends_on } : {} };
}
function Builder({ buses, tour }) {
  const { lang } = O();
  const nav = le();
  const { id } = tour;
  const trip = tour.duration_min + tour.turnaround_min;
  const [first] = useState(() => start(tour.tour_schedules, buses, trip));
  const [dates, setDates] = useState(first.dates);
  const [off, setOff] = useState(first.off);
  const [plans, setPlans] = useState(first.plans);
  const [rev, setRev] = useState(tour.schedule_rev);
  const [stale, setStale] = useState(null);
  const [clash, setClash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const on = useMemo(() => buses.filter((b2) => !off.includes(b2.id)), [buses, off]);
  const rows = useMemo(() => toRows(plans, on.map((b2) => b2.id), trip).map((r) => ({ ...r, ...dates })), [plans, on, trip, dates]);
  useEffect(() => {
    setSaved(false);
    setErr("");
  }, [plans, off]);
  useEffect(() => {
    setClash(null);
    if (!rows.length) return;
    let live = true;
    const t = setTimeout(() => {
      checkSchedule(id, rows).then((a2) => {
        if (live) setClash(a2.clash);
      }).catch(() => {
      });
    }, 500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [id, rows]);
  const edit = (i, p) => setPlans((all) => all.map((x, k) => k === i ? { ...x, ...p } : x));
  const days = [l(lang, "Su", "Do"), l(lang, "Mo", "Lu"), l(lang, "Tu", "Ma"), l(lang, "We", "Mi"), l(lang, "Th", "Ju"), l(lang, "Fr", "Vi"), l(lang, "Sa", "Sá")];
  const stuck = plans.some((p) => p.days.length > 0 && deal(planTimes(p), on.length, trip).noBus.length > 0);
  const total = plans.reduce((n, p) => n + planTimes(p).length * p.days.length, 0);
  async function save(over = rev) {
    setBusy(true);
    setErr("");
    try {
      const what = `times:${id}`;
      const a2 = await saveSchedule(id, rows, over, opFor(what, { rows, over }));
      opDone(what);
      if (a2.ok) {
        setRev(a2.rev);
        setStale(null);
        setSaved(true);
        nav("/rides/tours/mine");
      } else setStale({ rev: a2.rev, now: a2.current ?? [] });
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  }
  const seeSaved = () => {
    if (!stale) return;
    const s2 = start(stale.now, buses, trip);
    setPlans(s2.plans);
    setOff(s2.off);
    setDates(s2.dates);
    setRev(stale.rev);
    setStale(null);
  };
  return /* @__PURE__ */ jsxs("div", { className: "pb-28", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours/mine"), children: l(lang, "Departure times", "Horas de salida") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-[15px] font-extrabold", children: l(lang, "Buses", "Buses") }),
      /* @__PURE__ */ jsx("div", { className: "mt-2 grid grid-cols-5 gap-1.5", children: buses.map((b2, i) => /* @__PURE__ */ jsx(
        Chip,
        {
          on: !off.includes(b2.id),
          tint: BUS_TINT[i % BUS_TINT.length],
          label: `${l(lang, "Bus", "Bus")} ${b2.label}`,
          onClick: () => setOff((o2) => o2.includes(b2.id) ? o2.filter((x) => x !== b2.id) : [...o2, b2.id]),
          children: /* @__PURE__ */ jsxs("span", { className: "whitespace-nowrap", children: [
            b2.label,
            " ",
            /* @__PURE__ */ jsx("span", { className: "text-[12px] opacity-80", children: b2.seats })
          ] })
        },
        b2.id
      )) })
    ] }),
    plans.map((p, i) => {
      const times = planTimes(p), d2 = deal(times, on.length, trip), fast = fastestEvery(on.length, trip);
      const busOf = (t) => d2.byBus.findIndex((x) => x.includes(t));
      return /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ jsx("div", { className: "flex justify-between gap-1", children: WEEK.map((w) => /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-pressed": p.days.includes(w),
            onClick: () => setPlans((all) => takeDay(all, i, w)),
            className: `ow-tap grid h-11 min-w-0 flex-1 place-items-center rounded-xl text-[13px] font-extrabold ${p.days.includes(w) ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
            children: days[w]
          },
          w
        )) }),
        /* @__PURE__ */ jsx("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [["first", l(lang, "First", "Primera")], ["last", l(lang, "Last", "Última")]].map(([k, label]) => /* @__PURE__ */ jsxs("label", { className: "rounded-xl bg-ink/5 px-3 py-2 dark:bg-white/10", children: [
          /* @__PURE__ */ jsx("span", { className: "block text-[12px] font-bold opacity-60", children: label }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "time",
              step: 300,
              value: hhmm(p[k]),
              onChange: (e) => e.target.value && edit(i, { [k]: toMin(e.target.value), removed: [], added: [] }),
              className: "mt-0.5 h-8 w-full bg-transparent text-[17px] font-extrabold outline-none [&::-webkit-calendar-picker-indicator]:hidden"
            }
          )
        ] }, k)) }),
        /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: l(lang, "Every", "Cada") }),
          /* @__PURE__ */ jsx("div", { className: "grid flex-1 grid-cols-5 gap-1", children: [10, 15, 30, 45, 60].map((m) => /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              "aria-pressed": p.every === m,
              onClick: () => edit(i, { every: m, removed: [], added: [] }),
              className: `ow-tap h-11 rounded-xl text-[13px] font-extrabold ${p.every === m ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`,
              children: m === 60 ? l(lang, "1 h", "1 h") : m
            },
            m
          )) }),
          /* @__PURE__ */ jsx("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: "min" })
        ] }),
        d2.noBus.length > 0 && on.length > 0 && /* @__PURE__ */ jsxs("div", { role: "status", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[13.5px] leading-snug", children: [
          /* @__PURE__ */ jsx("p", { children: U(lang, "{0} buses can leave every {1} minutes at most. {2} times have no bus.", "Con {0} buses se puede salir máximo cada {1} minutos. {2} horas quedan sin bus.", [on.length, fast, d2.noBus.length]) }),
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => edit(i, { every: fast, removed: [], added: [] }), className: "ow-tap mt-1 min-h-11 font-extrabold underline underline-offset-4", children: U(lang, "Use every {0} minutes", "Usar cada {0} minutos", [fast]) })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "mt-3 text-[14px] font-extrabold", children: U(lang, "{0} departures a day", "{0} salidas al día", [times.length]) }),
        [["am", times.filter((t) => t < 720)], ["pm", times.filter((t) => t >= 720)]].map(([half, list]) => (half === "pm" || list.length > 0) && /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "mt-2 text-[12px] font-bold opacity-60", children: half === "am" ? l(lang, "Morning", "Mañana") : l(lang, "Afternoon and night", "Tarde y noche") }),
          /* @__PURE__ */ jsxs("div", { className: "mt-1 grid grid-cols-4 gap-1.5", children: [
            list.map((t) => {
              const b2 = busOf(t);
              const all = buses.findIndex((x) => x.id === on[b2]?.id);
              return /* @__PURE__ */ jsxs(
                "button",
                {
                  type: "button",
                  "aria-label": U(lang, "Remove {0}", "Quitar {0}", [minClock(t, lang)]),
                  onClick: () => edit(i, { removed: [...p.removed, t], added: p.added.filter((x) => x !== t) }),
                  className: "ow-tap flex h-11 items-center justify-center gap-1 rounded-lg text-[12px] font-bold text-white",
                  style: { background: b2 < 0 ? "#B91C1C" : BUS_TINT[all % BUS_TINT.length] },
                  children: [
                    /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap", children: minClock(t, "en").replace(/\s[AP]M/, "") }),
                    /* @__PURE__ */ jsx("span", { className: "opacity-80", children: b2 < 0 ? "?" : on[b2].label })
                  ]
                },
                t
              );
            }),
            half === "pm" && /* @__PURE__ */ jsxs("label", { className: "ow-tap relative grid h-11 place-items-center rounded-lg bg-ink/5 text-[18px] font-bold dark:bg-white/10", "aria-label": l(lang, "Add a time", "Agregar una hora"), children: [
              "+",
              /* @__PURE__ */ jsx("input", { type: "time", className: "absolute inset-0 opacity-0", onBlur: (e) => {
                if (e.target.value) {
                  const t = toMin(e.target.value);
                  edit(i, { added: [...p.added, t], removed: p.removed.filter((x) => x !== t) });
                  e.target.value = "";
                }
              } })
            ] })
          ] })
        ] }, half)),
        /* @__PURE__ */ jsx("p", { className: "mt-2 text-[12.5px] opacity-60", children: l(lang, "Tap a time to remove it.", "Toque una hora para quitarla.") })
      ] }, i);
    }),
    /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setPlans((all) => [...all, { ...NEW_PLAN, days: [] }]), className: "ow-tap mx-auto mt-2 block min-h-11 px-3 text-[14px] font-bold underline underline-offset-4", children: l(lang, "Different times on some days", "Otras horas en algunos días") }),
    clash && !err && /* @__PURE__ */ jsx("p", { role: "alert", "data-ow": "tour-clash", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[13.5px] leading-snug", children: sayClash(clash, lang, tour.timezone) }),
    /* @__PURE__ */ jsx(Err, { children: err }),
    stale && /* @__PURE__ */ jsx(Conflict, { busy, load: seeSaved, keep: () => void save(stale.rev) }),
    /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "tour-times-save", disabled: busy || stuck || !total || !on.length || !!stale || !!clash, onClick: () => void save(), className: "btn-primary mt-3 w-full disabled:opacity-40", children: saved ? l(lang, "Saved", "Guardado") : U(lang, "Save {0} trips a week", "Guardar {0} viajes por semana", [total]) })
  ] });
}
function TourCard({ t, href }) {
  const { lang } = O();
  const inside = /* @__PURE__ */ jsxs(Fragment$1, { children: [
    t.photo ? /* @__PURE__ */ jsx("img", { src: t.photo, alt: "", className: "aspect-[16/9] w-full object-cover" }) : /* @__PURE__ */ jsx("div", { "aria-hidden": true, className: "grid aspect-[16/6] w-full place-items-center bg-gradient-to-br from-[#C4161C] via-[#E2711D] to-[#FFC20E] text-[26px] font-black text-white", children: t.title.split(" ")[0] }),
    /* @__PURE__ */ jsxs("div", { className: "p-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
        /* @__PURE__ */ jsx("h2", { className: "min-w-0 text-[17px] font-extrabold leading-tight", children: t.title }),
        /* @__PURE__ */ jsx("b", { className: "shrink-0 whitespace-nowrap text-[15px]", children: money(t.price, t.currency, lang) })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-[14px] opacity-75", children: t.route.join(" → ") }),
      /* @__PURE__ */ jsxs("p", { className: "mt-1 text-[14px] opacity-75", children: [
        duration(t.duration_min, lang),
        " · ",
        t.operator
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "mt-2 text-[14.5px] font-bold text-teal-deep dark:text-teal", children: [
        l(lang, "Next", "Próxima"),
        ": ",
        longDay(t.next.starts_at, lang, t.timezone),
        ", ",
        clock(t.next.starts_at, lang, t.timezone)
      ] })
    ] })
  ] });
  const c2 = "card ow-tap block overflow-hidden !p-0";
  return href ? /* @__PURE__ */ jsx("a", { href, className: c2, children: inside }) : /* @__PURE__ */ jsx(ee, { to: `/rides/tour/${t.code}`, className: c2, children: inside });
}
function TourList() {
  const { lang } = O();
  const nav = le();
  const { data, error, loading, retry } = fe(listTours, []);
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides"), children: l(lang, "Buses and tours", "Buses y tours") }),
    loading ? /* @__PURE__ */ jsx(Wait, {}) : error ? /* @__PURE__ */ jsx(Failed, { again: retry, children: l(lang, "The tours didn't load. Check your connection.", "Los tours no cargaron. Revise su conexión.") }) : data?.length ? /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0", children: data.map((t) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(TourCard, { t }) }, t.code)) }) : /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-6 text-center text-[15px]", children: l(lang, "No tours on sale yet.", "Todavía no hay tours a la venta.") }),
    /* @__PURE__ */ jsx("div", { className: "mt-5 grid grid-cols-2 gap-2", children: [["/rides/tours/bookings", l(lang, "My tickets", "Mis tiquetes")], ["/rides/tours/mine", l(lang, "I run tours", "Yo tengo tours")]].map(([to, l2]) => /* @__PURE__ */ jsx(ee, { to, className: "ow-tap grid min-h-12 place-items-center rounded-2xl bg-ink/5 px-2 text-center text-[14px] font-extrabold dark:bg-white/10", children: l2 }, to)) })
  ] });
}
var browser = {};
var canPromise$1 = function() {
  return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
};
var qrcode = {};
var utils$1 = {};
let toSJISFunction;
const CODEWORDS_COUNT = [
  0,
  // Not used
  26,
  44,
  70,
  100,
  134,
  172,
  196,
  242,
  292,
  346,
  404,
  466,
  532,
  581,
  655,
  733,
  815,
  901,
  991,
  1085,
  1156,
  1258,
  1364,
  1474,
  1588,
  1706,
  1828,
  1921,
  2051,
  2185,
  2323,
  2465,
  2611,
  2761,
  2876,
  3034,
  3196,
  3362,
  3532,
  3706
];
utils$1.getSymbolSize = function getSymbolSize(version2) {
  if (!version2) throw new Error('"version" cannot be null or undefined');
  if (version2 < 1 || version2 > 40) throw new Error('"version" should be in range from 1 to 40');
  return version2 * 4 + 17;
};
utils$1.getSymbolTotalCodewords = function getSymbolTotalCodewords(version2) {
  return CODEWORDS_COUNT[version2];
};
utils$1.getBCHDigit = function(data) {
  let digit = 0;
  while (data !== 0) {
    digit++;
    data >>>= 1;
  }
  return digit;
};
utils$1.setToSJISFunction = function setToSJISFunction(f2) {
  if (typeof f2 !== "function") {
    throw new Error('"toSJISFunc" is not a valid function.');
  }
  toSJISFunction = f2;
};
utils$1.isKanjiModeEnabled = function() {
  return typeof toSJISFunction !== "undefined";
};
utils$1.toSJIS = function toSJIS(kanji2) {
  return toSJISFunction(kanji2);
};
var errorCorrectionLevel = {};
(function(exports) {
  exports.L = { bit: 1 };
  exports.M = { bit: 0 };
  exports.Q = { bit: 3 };
  exports.H = { bit: 2 };
  function fromString(string) {
    if (typeof string !== "string") {
      throw new Error("Param is not a string");
    }
    const lcStr = string.toLowerCase();
    switch (lcStr) {
      case "l":
      case "low":
        return exports.L;
      case "m":
      case "medium":
        return exports.M;
      case "q":
      case "quartile":
        return exports.Q;
      case "h":
      case "high":
        return exports.H;
      default:
        throw new Error("Unknown EC Level: " + string);
    }
  }
  exports.isValid = function isValid2(level) {
    return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
  };
  exports.from = function from(value, defaultValue) {
    if (exports.isValid(value)) {
      return value;
    }
    try {
      return fromString(value);
    } catch (e) {
      return defaultValue;
    }
  };
})(errorCorrectionLevel);
function BitBuffer$1() {
  this.buffer = [];
  this.length = 0;
}
BitBuffer$1.prototype = {
  get: function(index) {
    const bufIndex = Math.floor(index / 8);
    return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
  },
  put: function(num, length) {
    for (let i = 0; i < length; i++) {
      this.putBit((num >>> length - i - 1 & 1) === 1);
    }
  },
  getLengthInBits: function() {
    return this.length;
  },
  putBit: function(bit) {
    const bufIndex = Math.floor(this.length / 8);
    if (this.buffer.length <= bufIndex) {
      this.buffer.push(0);
    }
    if (bit) {
      this.buffer[bufIndex] |= 128 >>> this.length % 8;
    }
    this.length++;
  }
};
var bitBuffer = BitBuffer$1;
function BitMatrix$1(size) {
  if (!size || size < 1) {
    throw new Error("BitMatrix size must be defined and greater than 0");
  }
  this.size = size;
  this.data = new Uint8Array(size * size);
  this.reservedBit = new Uint8Array(size * size);
}
BitMatrix$1.prototype.set = function(row, col, value, reserved) {
  const index = row * this.size + col;
  this.data[index] = value;
  if (reserved) this.reservedBit[index] = true;
};
BitMatrix$1.prototype.get = function(row, col) {
  return this.data[row * this.size + col];
};
BitMatrix$1.prototype.xor = function(row, col, value) {
  this.data[row * this.size + col] ^= value;
};
BitMatrix$1.prototype.isReserved = function(row, col) {
  return this.reservedBit[row * this.size + col];
};
var bitMatrix = BitMatrix$1;
var alignmentPattern = {};
(function(exports) {
  const getSymbolSize3 = utils$1.getSymbolSize;
  exports.getRowColCoords = function getRowColCoords(version2) {
    if (version2 === 1) return [];
    const posCount = Math.floor(version2 / 7) + 2;
    const size = getSymbolSize3(version2);
    const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
    const positions = [size - 7];
    for (let i = 1; i < posCount - 1; i++) {
      positions[i] = positions[i - 1] - intervals;
    }
    positions.push(6);
    return positions.reverse();
  };
  exports.getPositions = function getPositions2(version2) {
    const coords = [];
    const pos = exports.getRowColCoords(version2);
    const posLength = pos.length;
    for (let i = 0; i < posLength; i++) {
      for (let j2 = 0; j2 < posLength; j2++) {
        if (i === 0 && j2 === 0 || // top-left
        i === 0 && j2 === posLength - 1 || // bottom-left
        i === posLength - 1 && j2 === 0) {
          continue;
        }
        coords.push([pos[i], pos[j2]]);
      }
    }
    return coords;
  };
})(alignmentPattern);
var finderPattern = {};
const getSymbolSize2 = utils$1.getSymbolSize;
const FINDER_PATTERN_SIZE = 7;
finderPattern.getPositions = function getPositions(version2) {
  const size = getSymbolSize2(version2);
  return [
    // top-left
    [0, 0],
    // top-right
    [size - FINDER_PATTERN_SIZE, 0],
    // bottom-left
    [0, size - FINDER_PATTERN_SIZE]
  ];
};
var maskPattern = {};
(function(exports) {
  exports.Patterns = {
    PATTERN000: 0,
    PATTERN001: 1,
    PATTERN010: 2,
    PATTERN011: 3,
    PATTERN100: 4,
    PATTERN101: 5,
    PATTERN110: 6,
    PATTERN111: 7
  };
  const PenaltyScores = {
    N1: 3,
    N2: 3,
    N3: 40,
    N4: 10
  };
  exports.isValid = function isValid2(mask) {
    return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
  };
  exports.from = function from(value) {
    return exports.isValid(value) ? parseInt(value, 10) : void 0;
  };
  exports.getPenaltyN1 = function getPenaltyN1(data) {
    const size = data.size;
    let points = 0;
    let sameCountCol = 0;
    let sameCountRow = 0;
    let lastCol = null;
    let lastRow = null;
    for (let row = 0; row < size; row++) {
      sameCountCol = sameCountRow = 0;
      lastCol = lastRow = null;
      for (let col = 0; col < size; col++) {
        let module = data.get(row, col);
        if (module === lastCol) {
          sameCountCol++;
        } else {
          if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
          lastCol = module;
          sameCountCol = 1;
        }
        module = data.get(col, row);
        if (module === lastRow) {
          sameCountRow++;
        } else {
          if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
          lastRow = module;
          sameCountRow = 1;
        }
      }
      if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
      if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
    }
    return points;
  };
  exports.getPenaltyN2 = function getPenaltyN2(data) {
    const size = data.size;
    let points = 0;
    for (let row = 0; row < size - 1; row++) {
      for (let col = 0; col < size - 1; col++) {
        const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
        if (last === 4 || last === 0) points++;
      }
    }
    return points * PenaltyScores.N2;
  };
  exports.getPenaltyN3 = function getPenaltyN3(data) {
    const size = data.size;
    let points = 0;
    let bitsCol = 0;
    let bitsRow = 0;
    for (let row = 0; row < size; row++) {
      bitsCol = bitsRow = 0;
      for (let col = 0; col < size; col++) {
        bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
        if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
        bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
        if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
      }
    }
    return points * PenaltyScores.N3;
  };
  exports.getPenaltyN4 = function getPenaltyN4(data) {
    let darkCount = 0;
    const modulesCount = data.data.length;
    for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
    const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
    return k * PenaltyScores.N4;
  };
  function getMaskAt(maskPattern2, i, j2) {
    switch (maskPattern2) {
      case exports.Patterns.PATTERN000:
        return (i + j2) % 2 === 0;
      case exports.Patterns.PATTERN001:
        return i % 2 === 0;
      case exports.Patterns.PATTERN010:
        return j2 % 3 === 0;
      case exports.Patterns.PATTERN011:
        return (i + j2) % 3 === 0;
      case exports.Patterns.PATTERN100:
        return (Math.floor(i / 2) + Math.floor(j2 / 3)) % 2 === 0;
      case exports.Patterns.PATTERN101:
        return i * j2 % 2 + i * j2 % 3 === 0;
      case exports.Patterns.PATTERN110:
        return (i * j2 % 2 + i * j2 % 3) % 2 === 0;
      case exports.Patterns.PATTERN111:
        return (i * j2 % 3 + (i + j2) % 2) % 2 === 0;
      default:
        throw new Error("bad maskPattern:" + maskPattern2);
    }
  }
  exports.applyMask = function applyMask(pattern, data) {
    const size = data.size;
    for (let col = 0; col < size; col++) {
      for (let row = 0; row < size; row++) {
        if (data.isReserved(row, col)) continue;
        data.xor(row, col, getMaskAt(pattern, row, col));
      }
    }
  };
  exports.getBestMask = function getBestMask(data, setupFormatFunc) {
    const numPatterns = Object.keys(exports.Patterns).length;
    let bestPattern = 0;
    let lowerPenalty = Infinity;
    for (let p = 0; p < numPatterns; p++) {
      setupFormatFunc(p);
      exports.applyMask(p, data);
      const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
      exports.applyMask(p, data);
      if (penalty < lowerPenalty) {
        lowerPenalty = penalty;
        bestPattern = p;
      }
    }
    return bestPattern;
  };
})(maskPattern);
var errorCorrectionCode = {};
const ECLevel$1 = errorCorrectionLevel;
const EC_BLOCKS_TABLE = [
  // L  M  Q  H
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  2,
  1,
  2,
  2,
  4,
  1,
  2,
  4,
  4,
  2,
  4,
  4,
  4,
  2,
  4,
  6,
  5,
  2,
  4,
  6,
  6,
  2,
  5,
  8,
  8,
  4,
  5,
  8,
  8,
  4,
  5,
  8,
  11,
  4,
  8,
  10,
  11,
  4,
  9,
  12,
  16,
  4,
  9,
  16,
  16,
  6,
  10,
  12,
  18,
  6,
  10,
  17,
  16,
  6,
  11,
  16,
  19,
  6,
  13,
  18,
  21,
  7,
  14,
  21,
  25,
  8,
  16,
  20,
  25,
  8,
  17,
  23,
  25,
  9,
  17,
  23,
  34,
  9,
  18,
  25,
  30,
  10,
  20,
  27,
  32,
  12,
  21,
  29,
  35,
  12,
  23,
  34,
  37,
  12,
  25,
  34,
  40,
  13,
  26,
  35,
  42,
  14,
  28,
  38,
  45,
  15,
  29,
  40,
  48,
  16,
  31,
  43,
  51,
  17,
  33,
  45,
  54,
  18,
  35,
  48,
  57,
  19,
  37,
  51,
  60,
  19,
  38,
  53,
  63,
  20,
  40,
  56,
  66,
  21,
  43,
  59,
  70,
  22,
  45,
  62,
  74,
  24,
  47,
  65,
  77,
  25,
  49,
  68,
  81
];
const EC_CODEWORDS_TABLE = [
  // L  M  Q  H
  7,
  10,
  13,
  17,
  10,
  16,
  22,
  28,
  15,
  26,
  36,
  44,
  20,
  36,
  52,
  64,
  26,
  48,
  72,
  88,
  36,
  64,
  96,
  112,
  40,
  72,
  108,
  130,
  48,
  88,
  132,
  156,
  60,
  110,
  160,
  192,
  72,
  130,
  192,
  224,
  80,
  150,
  224,
  264,
  96,
  176,
  260,
  308,
  104,
  198,
  288,
  352,
  120,
  216,
  320,
  384,
  132,
  240,
  360,
  432,
  144,
  280,
  408,
  480,
  168,
  308,
  448,
  532,
  180,
  338,
  504,
  588,
  196,
  364,
  546,
  650,
  224,
  416,
  600,
  700,
  224,
  442,
  644,
  750,
  252,
  476,
  690,
  816,
  270,
  504,
  750,
  900,
  300,
  560,
  810,
  960,
  312,
  588,
  870,
  1050,
  336,
  644,
  952,
  1110,
  360,
  700,
  1020,
  1200,
  390,
  728,
  1050,
  1260,
  420,
  784,
  1140,
  1350,
  450,
  812,
  1200,
  1440,
  480,
  868,
  1290,
  1530,
  510,
  924,
  1350,
  1620,
  540,
  980,
  1440,
  1710,
  570,
  1036,
  1530,
  1800,
  570,
  1064,
  1590,
  1890,
  600,
  1120,
  1680,
  1980,
  630,
  1204,
  1770,
  2100,
  660,
  1260,
  1860,
  2220,
  720,
  1316,
  1950,
  2310,
  750,
  1372,
  2040,
  2430
];
errorCorrectionCode.getBlocksCount = function getBlocksCount(version2, errorCorrectionLevel2) {
  switch (errorCorrectionLevel2) {
    case ECLevel$1.L:
      return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 0];
    case ECLevel$1.M:
      return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 1];
    case ECLevel$1.Q:
      return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 2];
    case ECLevel$1.H:
      return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 3];
    default:
      return void 0;
  }
};
errorCorrectionCode.getTotalCodewordsCount = function getTotalCodewordsCount(version2, errorCorrectionLevel2) {
  switch (errorCorrectionLevel2) {
    case ECLevel$1.L:
      return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 0];
    case ECLevel$1.M:
      return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 1];
    case ECLevel$1.Q:
      return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 2];
    case ECLevel$1.H:
      return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 3];
    default:
      return void 0;
  }
};
var polynomial = {};
var galoisField = {};
const EXP_TABLE = new Uint8Array(512);
const LOG_TABLE = new Uint8Array(256);
(function initTables() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 256) {
      x ^= 285;
    }
  }
  for (let i = 255; i < 512; i++) {
    EXP_TABLE[i] = EXP_TABLE[i - 255];
  }
})();
galoisField.log = function log(n) {
  if (n < 1) throw new Error("log(" + n + ")");
  return LOG_TABLE[n];
};
galoisField.exp = function exp(n) {
  return EXP_TABLE[n];
};
galoisField.mul = function mul(x, y) {
  if (x === 0 || y === 0) return 0;
  return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
};
(function(exports) {
  const GF = galoisField;
  exports.mul = function mul2(p1, p2) {
    const coeff = new Uint8Array(p1.length + p2.length - 1);
    for (let i = 0; i < p1.length; i++) {
      for (let j2 = 0; j2 < p2.length; j2++) {
        coeff[i + j2] ^= GF.mul(p1[i], p2[j2]);
      }
    }
    return coeff;
  };
  exports.mod = function mod(divident, divisor) {
    let result = new Uint8Array(divident);
    while (result.length - divisor.length >= 0) {
      const coeff = result[0];
      for (let i = 0; i < divisor.length; i++) {
        result[i] ^= GF.mul(divisor[i], coeff);
      }
      let offset = 0;
      while (offset < result.length && result[offset] === 0) offset++;
      result = result.slice(offset);
    }
    return result;
  };
  exports.generateECPolynomial = function generateECPolynomial(degree) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
    }
    return poly;
  };
})(polynomial);
const Polynomial = polynomial;
function ReedSolomonEncoder$1(degree) {
  this.genPoly = void 0;
  this.degree = degree;
  if (this.degree) this.initialize(this.degree);
}
ReedSolomonEncoder$1.prototype.initialize = function initialize(degree) {
  this.degree = degree;
  this.genPoly = Polynomial.generateECPolynomial(this.degree);
};
ReedSolomonEncoder$1.prototype.encode = function encode(data) {
  if (!this.genPoly) {
    throw new Error("Encoder not initialized");
  }
  const paddedData = new Uint8Array(data.length + this.degree);
  paddedData.set(data);
  const remainder = Polynomial.mod(paddedData, this.genPoly);
  const start2 = this.degree - remainder.length;
  if (start2 > 0) {
    const buff = new Uint8Array(this.degree);
    buff.set(remainder, start2);
    return buff;
  }
  return remainder;
};
var reedSolomonEncoder = ReedSolomonEncoder$1;
var version = {};
var mode = {};
var versionCheck = {};
versionCheck.isValid = function isValid(version2) {
  return !isNaN(version2) && version2 >= 1 && version2 <= 40;
};
var regex = {};
const numeric = "[0-9]+";
const alphanumeric = "[A-Z $%*+\\-./:]+";
let kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
kanji = kanji.replace(/u/g, "\\u");
const byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
regex.KANJI = new RegExp(kanji, "g");
regex.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
regex.BYTE = new RegExp(byte, "g");
regex.NUMERIC = new RegExp(numeric, "g");
regex.ALPHANUMERIC = new RegExp(alphanumeric, "g");
const TEST_KANJI = new RegExp("^" + kanji + "$");
const TEST_NUMERIC = new RegExp("^" + numeric + "$");
const TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
regex.testKanji = function testKanji(str) {
  return TEST_KANJI.test(str);
};
regex.testNumeric = function testNumeric(str) {
  return TEST_NUMERIC.test(str);
};
regex.testAlphanumeric = function testAlphanumeric(str) {
  return TEST_ALPHANUMERIC.test(str);
};
(function(exports) {
  const VersionCheck = versionCheck;
  const Regex = regex;
  exports.NUMERIC = {
    id: "Numeric",
    bit: 1 << 0,
    ccBits: [10, 12, 14]
  };
  exports.ALPHANUMERIC = {
    id: "Alphanumeric",
    bit: 1 << 1,
    ccBits: [9, 11, 13]
  };
  exports.BYTE = {
    id: "Byte",
    bit: 1 << 2,
    ccBits: [8, 16, 16]
  };
  exports.KANJI = {
    id: "Kanji",
    bit: 1 << 3,
    ccBits: [8, 10, 12]
  };
  exports.MIXED = {
    bit: -1
  };
  exports.getCharCountIndicator = function getCharCountIndicator(mode2, version2) {
    if (!mode2.ccBits) throw new Error("Invalid mode: " + mode2);
    if (!VersionCheck.isValid(version2)) {
      throw new Error("Invalid version: " + version2);
    }
    if (version2 >= 1 && version2 < 10) return mode2.ccBits[0];
    else if (version2 < 27) return mode2.ccBits[1];
    return mode2.ccBits[2];
  };
  exports.getBestModeForData = function getBestModeForData(dataStr) {
    if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
    else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
    else if (Regex.testKanji(dataStr)) return exports.KANJI;
    else return exports.BYTE;
  };
  exports.toString = function toString(mode2) {
    if (mode2 && mode2.id) return mode2.id;
    throw new Error("Invalid mode");
  };
  exports.isValid = function isValid2(mode2) {
    return mode2 && mode2.bit && mode2.ccBits;
  };
  function fromString(string) {
    if (typeof string !== "string") {
      throw new Error("Param is not a string");
    }
    const lcStr = string.toLowerCase();
    switch (lcStr) {
      case "numeric":
        return exports.NUMERIC;
      case "alphanumeric":
        return exports.ALPHANUMERIC;
      case "kanji":
        return exports.KANJI;
      case "byte":
        return exports.BYTE;
      default:
        throw new Error("Unknown mode: " + string);
    }
  }
  exports.from = function from(value, defaultValue) {
    if (exports.isValid(value)) {
      return value;
    }
    try {
      return fromString(value);
    } catch (e) {
      return defaultValue;
    }
  };
})(mode);
(function(exports) {
  const Utils2 = utils$1;
  const ECCode2 = errorCorrectionCode;
  const ECLevel2 = errorCorrectionLevel;
  const Mode2 = mode;
  const VersionCheck = versionCheck;
  const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
  const G18_BCH = Utils2.getBCHDigit(G18);
  function getBestVersionForDataLength(mode2, length, errorCorrectionLevel2) {
    for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
      if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel2, mode2)) {
        return currentVersion;
      }
    }
    return void 0;
  }
  function getReservedBitsCount(mode2, version2) {
    return Mode2.getCharCountIndicator(mode2, version2) + 4;
  }
  function getTotalBitsFromDataArray(segments2, version2) {
    let totalBits = 0;
    segments2.forEach(function(data) {
      const reservedBits = getReservedBitsCount(data.mode, version2);
      totalBits += reservedBits + data.getBitsLength();
    });
    return totalBits;
  }
  function getBestVersionForMixedData(segments2, errorCorrectionLevel2) {
    for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
      const length = getTotalBitsFromDataArray(segments2, currentVersion);
      if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel2, Mode2.MIXED)) {
        return currentVersion;
      }
    }
    return void 0;
  }
  exports.from = function from(value, defaultValue) {
    if (VersionCheck.isValid(value)) {
      return parseInt(value, 10);
    }
    return defaultValue;
  };
  exports.getCapacity = function getCapacity(version2, errorCorrectionLevel2, mode2) {
    if (!VersionCheck.isValid(version2)) {
      throw new Error("Invalid QR Code version");
    }
    if (typeof mode2 === "undefined") mode2 = Mode2.BYTE;
    const totalCodewords = Utils2.getSymbolTotalCodewords(version2);
    const ecTotalCodewords = ECCode2.getTotalCodewordsCount(version2, errorCorrectionLevel2);
    const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
    if (mode2 === Mode2.MIXED) return dataTotalCodewordsBits;
    const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode2, version2);
    switch (mode2) {
      case Mode2.NUMERIC:
        return Math.floor(usableBits / 10 * 3);
      case Mode2.ALPHANUMERIC:
        return Math.floor(usableBits / 11 * 2);
      case Mode2.KANJI:
        return Math.floor(usableBits / 13);
      case Mode2.BYTE:
      default:
        return Math.floor(usableBits / 8);
    }
  };
  exports.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel2) {
    let seg;
    const ecl = ECLevel2.from(errorCorrectionLevel2, ECLevel2.M);
    if (Array.isArray(data)) {
      if (data.length > 1) {
        return getBestVersionForMixedData(data, ecl);
      }
      if (data.length === 0) {
        return 1;
      }
      seg = data[0];
    } else {
      seg = data;
    }
    return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
  };
  exports.getEncodedBits = function getEncodedBits2(version2) {
    if (!VersionCheck.isValid(version2) || version2 < 7) {
      throw new Error("Invalid QR Code version");
    }
    let d2 = version2 << 12;
    while (Utils2.getBCHDigit(d2) - G18_BCH >= 0) {
      d2 ^= G18 << Utils2.getBCHDigit(d2) - G18_BCH;
    }
    return version2 << 12 | d2;
  };
})(version);
var formatInfo = {};
const Utils$3 = utils$1;
const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
const G15_BCH = Utils$3.getBCHDigit(G15);
formatInfo.getEncodedBits = function getEncodedBits(errorCorrectionLevel2, mask) {
  const data = errorCorrectionLevel2.bit << 3 | mask;
  let d2 = data << 10;
  while (Utils$3.getBCHDigit(d2) - G15_BCH >= 0) {
    d2 ^= G15 << Utils$3.getBCHDigit(d2) - G15_BCH;
  }
  return (data << 10 | d2) ^ G15_MASK;
};
var segments = {};
const Mode$4 = mode;
function NumericData(data) {
  this.mode = Mode$4.NUMERIC;
  this.data = data.toString();
}
NumericData.getBitsLength = function getBitsLength(length) {
  return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
};
NumericData.prototype.getLength = function getLength() {
  return this.data.length;
};
NumericData.prototype.getBitsLength = function getBitsLength2() {
  return NumericData.getBitsLength(this.data.length);
};
NumericData.prototype.write = function write(bitBuffer2) {
  let i, group, value;
  for (i = 0; i + 3 <= this.data.length; i += 3) {
    group = this.data.substr(i, 3);
    value = parseInt(group, 10);
    bitBuffer2.put(value, 10);
  }
  const remainingNum = this.data.length - i;
  if (remainingNum > 0) {
    group = this.data.substr(i);
    value = parseInt(group, 10);
    bitBuffer2.put(value, remainingNum * 3 + 1);
  }
};
var numericData = NumericData;
const Mode$3 = mode;
const ALPHA_NUM_CHARS = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
  " ",
  "$",
  "%",
  "*",
  "+",
  "-",
  ".",
  "/",
  ":"
];
function AlphanumericData(data) {
  this.mode = Mode$3.ALPHANUMERIC;
  this.data = data;
}
AlphanumericData.getBitsLength = function getBitsLength3(length) {
  return 11 * Math.floor(length / 2) + 6 * (length % 2);
};
AlphanumericData.prototype.getLength = function getLength2() {
  return this.data.length;
};
AlphanumericData.prototype.getBitsLength = function getBitsLength4() {
  return AlphanumericData.getBitsLength(this.data.length);
};
AlphanumericData.prototype.write = function write2(bitBuffer2) {
  let i;
  for (i = 0; i + 2 <= this.data.length; i += 2) {
    let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
    value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
    bitBuffer2.put(value, 11);
  }
  if (this.data.length % 2) {
    bitBuffer2.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
  }
};
var alphanumericData = AlphanumericData;
const Mode$2 = mode;
function ByteData(data) {
  this.mode = Mode$2.BYTE;
  if (typeof data === "string") {
    this.data = new TextEncoder().encode(data);
  } else {
    this.data = new Uint8Array(data);
  }
}
ByteData.getBitsLength = function getBitsLength5(length) {
  return length * 8;
};
ByteData.prototype.getLength = function getLength3() {
  return this.data.length;
};
ByteData.prototype.getBitsLength = function getBitsLength6() {
  return ByteData.getBitsLength(this.data.length);
};
ByteData.prototype.write = function(bitBuffer2) {
  for (let i = 0, l2 = this.data.length; i < l2; i++) {
    bitBuffer2.put(this.data[i], 8);
  }
};
var byteData = ByteData;
const Mode$1 = mode;
const Utils$2 = utils$1;
function KanjiData(data) {
  this.mode = Mode$1.KANJI;
  this.data = data;
}
KanjiData.getBitsLength = function getBitsLength7(length) {
  return length * 13;
};
KanjiData.prototype.getLength = function getLength4() {
  return this.data.length;
};
KanjiData.prototype.getBitsLength = function getBitsLength8() {
  return KanjiData.getBitsLength(this.data.length);
};
KanjiData.prototype.write = function(bitBuffer2) {
  let i;
  for (i = 0; i < this.data.length; i++) {
    let value = Utils$2.toSJIS(this.data[i]);
    if (value >= 33088 && value <= 40956) {
      value -= 33088;
    } else if (value >= 57408 && value <= 60351) {
      value -= 49472;
    } else {
      throw new Error(
        "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
      );
    }
    value = (value >>> 8 & 255) * 192 + (value & 255);
    bitBuffer2.put(value, 13);
  }
};
var kanjiData = KanjiData;
var dijkstra = { exports: {} };
(function(module) {
  var dijkstra2 = {
    single_source_shortest_paths: function(graph, s2, d2) {
      var predecessors = {};
      var costs = {};
      costs[s2] = 0;
      var open = dijkstra2.PriorityQueue.make();
      open.push(s2, 0);
      var closest, u2, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
      while (!open.empty()) {
        closest = open.pop();
        u2 = closest.value;
        cost_of_s_to_u = closest.cost;
        adjacent_nodes = graph[u2] || {};
        for (v in adjacent_nodes) {
          if (adjacent_nodes.hasOwnProperty(v)) {
            cost_of_e = adjacent_nodes[v];
            cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
            cost_of_s_to_v = costs[v];
            first_visit = typeof costs[v] === "undefined";
            if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
              costs[v] = cost_of_s_to_u_plus_cost_of_e;
              open.push(v, cost_of_s_to_u_plus_cost_of_e);
              predecessors[v] = u2;
            }
          }
        }
      }
      if (typeof d2 !== "undefined" && typeof costs[d2] === "undefined") {
        var msg = ["Could not find a path from ", s2, " to ", d2, "."].join("");
        throw new Error(msg);
      }
      return predecessors;
    },
    extract_shortest_path_from_predecessor_list: function(predecessors, d2) {
      var nodes = [];
      var u2 = d2;
      while (u2) {
        nodes.push(u2);
        predecessors[u2];
        u2 = predecessors[u2];
      }
      nodes.reverse();
      return nodes;
    },
    find_path: function(graph, s2, d2) {
      var predecessors = dijkstra2.single_source_shortest_paths(graph, s2, d2);
      return dijkstra2.extract_shortest_path_from_predecessor_list(
        predecessors,
        d2
      );
    },
    /**
     * A very naive priority queue implementation.
     */
    PriorityQueue: {
      make: function(opts) {
        var T = dijkstra2.PriorityQueue, t = {}, key;
        opts = opts || {};
        for (key in T) {
          if (T.hasOwnProperty(key)) {
            t[key] = T[key];
          }
        }
        t.queue = [];
        t.sorter = opts.sorter || T.default_sorter;
        return t;
      },
      default_sorter: function(a2, b2) {
        return a2.cost - b2.cost;
      },
      /**
       * Add a new item to the queue and ensure the highest priority element
       * is at the front of the queue.
       */
      push: function(value, cost) {
        var item = { value, cost };
        this.queue.push(item);
        this.queue.sort(this.sorter);
      },
      /**
       * Return the highest priority element in the queue.
       */
      pop: function() {
        return this.queue.shift();
      },
      empty: function() {
        return this.queue.length === 0;
      }
    }
  };
  {
    module.exports = dijkstra2;
  }
})(dijkstra);
var dijkstraExports = dijkstra.exports;
(function(exports) {
  const Mode2 = mode;
  const NumericData2 = numericData;
  const AlphanumericData2 = alphanumericData;
  const ByteData2 = byteData;
  const KanjiData2 = kanjiData;
  const Regex = regex;
  const Utils2 = utils$1;
  const dijkstra2 = dijkstraExports;
  function getStringByteLength(str) {
    return unescape(encodeURIComponent(str)).length;
  }
  function getSegments(regex2, mode2, str) {
    const segments2 = [];
    let result;
    while ((result = regex2.exec(str)) !== null) {
      segments2.push({
        data: result[0],
        index: result.index,
        mode: mode2,
        length: result[0].length
      });
    }
    return segments2;
  }
  function getSegmentsFromString(dataStr) {
    const numSegs = getSegments(Regex.NUMERIC, Mode2.NUMERIC, dataStr);
    const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode2.ALPHANUMERIC, dataStr);
    let byteSegs;
    let kanjiSegs;
    if (Utils2.isKanjiModeEnabled()) {
      byteSegs = getSegments(Regex.BYTE, Mode2.BYTE, dataStr);
      kanjiSegs = getSegments(Regex.KANJI, Mode2.KANJI, dataStr);
    } else {
      byteSegs = getSegments(Regex.BYTE_KANJI, Mode2.BYTE, dataStr);
      kanjiSegs = [];
    }
    const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
    return segs.sort(function(s1, s2) {
      return s1.index - s2.index;
    }).map(function(obj) {
      return {
        data: obj.data,
        mode: obj.mode,
        length: obj.length
      };
    });
  }
  function getSegmentBitsLength(length, mode2) {
    switch (mode2) {
      case Mode2.NUMERIC:
        return NumericData2.getBitsLength(length);
      case Mode2.ALPHANUMERIC:
        return AlphanumericData2.getBitsLength(length);
      case Mode2.KANJI:
        return KanjiData2.getBitsLength(length);
      case Mode2.BYTE:
        return ByteData2.getBitsLength(length);
    }
  }
  function mergeSegments(segs) {
    return segs.reduce(function(acc, curr) {
      const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
      if (prevSeg && prevSeg.mode === curr.mode) {
        acc[acc.length - 1].data += curr.data;
        return acc;
      }
      acc.push(curr);
      return acc;
    }, []);
  }
  function buildNodes(segs) {
    const nodes = [];
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      switch (seg.mode) {
        case Mode2.NUMERIC:
          nodes.push([
            seg,
            { data: seg.data, mode: Mode2.ALPHANUMERIC, length: seg.length },
            { data: seg.data, mode: Mode2.BYTE, length: seg.length }
          ]);
          break;
        case Mode2.ALPHANUMERIC:
          nodes.push([
            seg,
            { data: seg.data, mode: Mode2.BYTE, length: seg.length }
          ]);
          break;
        case Mode2.KANJI:
          nodes.push([
            seg,
            { data: seg.data, mode: Mode2.BYTE, length: getStringByteLength(seg.data) }
          ]);
          break;
        case Mode2.BYTE:
          nodes.push([
            { data: seg.data, mode: Mode2.BYTE, length: getStringByteLength(seg.data) }
          ]);
      }
    }
    return nodes;
  }
  function buildGraph(nodes, version2) {
    const table = {};
    const graph = { start: {} };
    let prevNodeIds = ["start"];
    for (let i = 0; i < nodes.length; i++) {
      const nodeGroup = nodes[i];
      const currentNodeIds = [];
      for (let j2 = 0; j2 < nodeGroup.length; j2++) {
        const node = nodeGroup[j2];
        const key = "" + i + j2;
        currentNodeIds.push(key);
        table[key] = { node, lastCount: 0 };
        graph[key] = {};
        for (let n = 0; n < prevNodeIds.length; n++) {
          const prevNodeId = prevNodeIds[n];
          if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
            graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
            table[prevNodeId].lastCount += node.length;
          } else {
            if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
            graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode2.getCharCountIndicator(node.mode, version2);
          }
        }
      }
      prevNodeIds = currentNodeIds;
    }
    for (let n = 0; n < prevNodeIds.length; n++) {
      graph[prevNodeIds[n]].end = 0;
    }
    return { map: graph, table };
  }
  function buildSingleSegment(data, modesHint) {
    let mode2;
    const bestMode = Mode2.getBestModeForData(data);
    mode2 = Mode2.from(modesHint, bestMode);
    if (mode2 !== Mode2.BYTE && mode2.bit < bestMode.bit) {
      throw new Error('"' + data + '" cannot be encoded with mode ' + Mode2.toString(mode2) + ".\n Suggested mode is: " + Mode2.toString(bestMode));
    }
    if (mode2 === Mode2.KANJI && !Utils2.isKanjiModeEnabled()) {
      mode2 = Mode2.BYTE;
    }
    switch (mode2) {
      case Mode2.NUMERIC:
        return new NumericData2(data);
      case Mode2.ALPHANUMERIC:
        return new AlphanumericData2(data);
      case Mode2.KANJI:
        return new KanjiData2(data);
      case Mode2.BYTE:
        return new ByteData2(data);
    }
  }
  exports.fromArray = function fromArray(array) {
    return array.reduce(function(acc, seg) {
      if (typeof seg === "string") {
        acc.push(buildSingleSegment(seg, null));
      } else if (seg.data) {
        acc.push(buildSingleSegment(seg.data, seg.mode));
      }
      return acc;
    }, []);
  };
  exports.fromString = function fromString(data, version2) {
    const segs = getSegmentsFromString(data, Utils2.isKanjiModeEnabled());
    const nodes = buildNodes(segs);
    const graph = buildGraph(nodes, version2);
    const path = dijkstra2.find_path(graph.map, "start", "end");
    const optimizedSegs = [];
    for (let i = 1; i < path.length - 1; i++) {
      optimizedSegs.push(graph.table[path[i]].node);
    }
    return exports.fromArray(mergeSegments(optimizedSegs));
  };
  exports.rawSplit = function rawSplit(data) {
    return exports.fromArray(
      getSegmentsFromString(data, Utils2.isKanjiModeEnabled())
    );
  };
})(segments);
const Utils$1 = utils$1;
const ECLevel = errorCorrectionLevel;
const BitBuffer = bitBuffer;
const BitMatrix = bitMatrix;
const AlignmentPattern = alignmentPattern;
const FinderPattern = finderPattern;
const MaskPattern = maskPattern;
const ECCode = errorCorrectionCode;
const ReedSolomonEncoder = reedSolomonEncoder;
const Version = version;
const FormatInfo = formatInfo;
const Mode = mode;
const Segments = segments;
function setupFinderPattern(matrix, version2) {
  const size = matrix.size;
  const pos = FinderPattern.getPositions(version2);
  for (let i = 0; i < pos.length; i++) {
    const row = pos[i][0];
    const col = pos[i][1];
    for (let r = -1; r <= 7; r++) {
      if (row + r <= -1 || size <= row + r) continue;
      for (let c2 = -1; c2 <= 7; c2++) {
        if (col + c2 <= -1 || size <= col + c2) continue;
        if (r >= 0 && r <= 6 && (c2 === 0 || c2 === 6) || c2 >= 0 && c2 <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c2 >= 2 && c2 <= 4) {
          matrix.set(row + r, col + c2, true, true);
        } else {
          matrix.set(row + r, col + c2, false, true);
        }
      }
    }
  }
}
function setupTimingPattern(matrix) {
  const size = matrix.size;
  for (let r = 8; r < size - 8; r++) {
    const value = r % 2 === 0;
    matrix.set(r, 6, value, true);
    matrix.set(6, r, value, true);
  }
}
function setupAlignmentPattern(matrix, version2) {
  const pos = AlignmentPattern.getPositions(version2);
  for (let i = 0; i < pos.length; i++) {
    const row = pos[i][0];
    const col = pos[i][1];
    for (let r = -2; r <= 2; r++) {
      for (let c2 = -2; c2 <= 2; c2++) {
        if (r === -2 || r === 2 || c2 === -2 || c2 === 2 || r === 0 && c2 === 0) {
          matrix.set(row + r, col + c2, true, true);
        } else {
          matrix.set(row + r, col + c2, false, true);
        }
      }
    }
  }
}
function setupVersionInfo(matrix, version2) {
  const size = matrix.size;
  const bits = Version.getEncodedBits(version2);
  let row, col, mod;
  for (let i = 0; i < 18; i++) {
    row = Math.floor(i / 3);
    col = i % 3 + size - 8 - 3;
    mod = (bits >> i & 1) === 1;
    matrix.set(row, col, mod, true);
    matrix.set(col, row, mod, true);
  }
}
function setupFormatInfo(matrix, errorCorrectionLevel2, maskPattern2) {
  const size = matrix.size;
  const bits = FormatInfo.getEncodedBits(errorCorrectionLevel2, maskPattern2);
  let i, mod;
  for (i = 0; i < 15; i++) {
    mod = (bits >> i & 1) === 1;
    if (i < 6) {
      matrix.set(i, 8, mod, true);
    } else if (i < 8) {
      matrix.set(i + 1, 8, mod, true);
    } else {
      matrix.set(size - 15 + i, 8, mod, true);
    }
    if (i < 8) {
      matrix.set(8, size - i - 1, mod, true);
    } else if (i < 9) {
      matrix.set(8, 15 - i - 1 + 1, mod, true);
    } else {
      matrix.set(8, 15 - i - 1, mod, true);
    }
  }
  matrix.set(size - 8, 8, 1, true);
}
function setupData(matrix, data) {
  const size = matrix.size;
  let inc = -1;
  let row = size - 1;
  let bitIndex = 7;
  let byteIndex = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    while (true) {
      for (let c2 = 0; c2 < 2; c2++) {
        if (!matrix.isReserved(row, col - c2)) {
          let dark = false;
          if (byteIndex < data.length) {
            dark = (data[byteIndex] >>> bitIndex & 1) === 1;
          }
          matrix.set(row, col - c2, dark);
          bitIndex--;
          if (bitIndex === -1) {
            byteIndex++;
            bitIndex = 7;
          }
        }
      }
      row += inc;
      if (row < 0 || size <= row) {
        row -= inc;
        inc = -inc;
        break;
      }
    }
  }
}
function createData(version2, errorCorrectionLevel2, segments2) {
  const buffer = new BitBuffer();
  segments2.forEach(function(data) {
    buffer.put(data.mode.bit, 4);
    buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version2));
    data.write(buffer);
  });
  const totalCodewords = Utils$1.getSymbolTotalCodewords(version2);
  const ecTotalCodewords = ECCode.getTotalCodewordsCount(version2, errorCorrectionLevel2);
  const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
  if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
    buffer.put(0, 4);
  }
  while (buffer.getLengthInBits() % 8 !== 0) {
    buffer.putBit(0);
  }
  const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
  for (let i = 0; i < remainingByte; i++) {
    buffer.put(i % 2 ? 17 : 236, 8);
  }
  return createCodewords(buffer, version2, errorCorrectionLevel2);
}
function createCodewords(bitBuffer2, version2, errorCorrectionLevel2) {
  const totalCodewords = Utils$1.getSymbolTotalCodewords(version2);
  const ecTotalCodewords = ECCode.getTotalCodewordsCount(version2, errorCorrectionLevel2);
  const dataTotalCodewords = totalCodewords - ecTotalCodewords;
  const ecTotalBlocks = ECCode.getBlocksCount(version2, errorCorrectionLevel2);
  const blocksInGroup2 = totalCodewords % ecTotalBlocks;
  const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
  const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
  const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
  const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
  const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
  const rs = new ReedSolomonEncoder(ecCount);
  let offset = 0;
  const dcData = new Array(ecTotalBlocks);
  const ecData = new Array(ecTotalBlocks);
  let maxDataSize = 0;
  const buffer = new Uint8Array(bitBuffer2.buffer);
  for (let b2 = 0; b2 < ecTotalBlocks; b2++) {
    const dataSize = b2 < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
    dcData[b2] = buffer.slice(offset, offset + dataSize);
    ecData[b2] = rs.encode(dcData[b2]);
    offset += dataSize;
    maxDataSize = Math.max(maxDataSize, dataSize);
  }
  const data = new Uint8Array(totalCodewords);
  let index = 0;
  let i, r;
  for (i = 0; i < maxDataSize; i++) {
    for (r = 0; r < ecTotalBlocks; r++) {
      if (i < dcData[r].length) {
        data[index++] = dcData[r][i];
      }
    }
  }
  for (i = 0; i < ecCount; i++) {
    for (r = 0; r < ecTotalBlocks; r++) {
      data[index++] = ecData[r][i];
    }
  }
  return data;
}
function createSymbol(data, version2, errorCorrectionLevel2, maskPattern2) {
  let segments2;
  if (Array.isArray(data)) {
    segments2 = Segments.fromArray(data);
  } else if (typeof data === "string") {
    let estimatedVersion = version2;
    if (!estimatedVersion) {
      const rawSegments = Segments.rawSplit(data);
      estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel2);
    }
    segments2 = Segments.fromString(data, estimatedVersion || 40);
  } else {
    throw new Error("Invalid data");
  }
  const bestVersion = Version.getBestVersionForData(segments2, errorCorrectionLevel2);
  if (!bestVersion) {
    throw new Error("The amount of data is too big to be stored in a QR Code");
  }
  if (!version2) {
    version2 = bestVersion;
  } else if (version2 < bestVersion) {
    throw new Error(
      "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
    );
  }
  const dataBits = createData(version2, errorCorrectionLevel2, segments2);
  const moduleCount = Utils$1.getSymbolSize(version2);
  const modules = new BitMatrix(moduleCount);
  setupFinderPattern(modules, version2);
  setupTimingPattern(modules);
  setupAlignmentPattern(modules, version2);
  setupFormatInfo(modules, errorCorrectionLevel2, 0);
  if (version2 >= 7) {
    setupVersionInfo(modules, version2);
  }
  setupData(modules, dataBits);
  if (isNaN(maskPattern2)) {
    maskPattern2 = MaskPattern.getBestMask(
      modules,
      setupFormatInfo.bind(null, modules, errorCorrectionLevel2)
    );
  }
  MaskPattern.applyMask(maskPattern2, modules);
  setupFormatInfo(modules, errorCorrectionLevel2, maskPattern2);
  return {
    modules,
    version: version2,
    errorCorrectionLevel: errorCorrectionLevel2,
    maskPattern: maskPattern2,
    segments: segments2
  };
}
qrcode.create = function create(data, options) {
  if (typeof data === "undefined" || data === "") {
    throw new Error("No input text");
  }
  let errorCorrectionLevel2 = ECLevel.M;
  let version2;
  let mask;
  if (typeof options !== "undefined") {
    errorCorrectionLevel2 = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
    version2 = Version.from(options.version);
    mask = MaskPattern.from(options.maskPattern);
    if (options.toSJISFunc) {
      Utils$1.setToSJISFunction(options.toSJISFunc);
    }
  }
  return createSymbol(data, version2, errorCorrectionLevel2, mask);
};
var canvas = {};
var utils = {};
(function(exports) {
  function hex2rgba(hex) {
    if (typeof hex === "number") {
      hex = hex.toString();
    }
    if (typeof hex !== "string") {
      throw new Error("Color should be defined as hex string");
    }
    let hexCode = hex.slice().replace("#", "").split("");
    if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) {
      throw new Error("Invalid hex color: " + hex);
    }
    if (hexCode.length === 3 || hexCode.length === 4) {
      hexCode = Array.prototype.concat.apply([], hexCode.map(function(c2) {
        return [c2, c2];
      }));
    }
    if (hexCode.length === 6) hexCode.push("F", "F");
    const hexValue = parseInt(hexCode.join(""), 16);
    return {
      r: hexValue >> 24 & 255,
      g: hexValue >> 16 & 255,
      b: hexValue >> 8 & 255,
      a: hexValue & 255,
      hex: "#" + hexCode.slice(0, 6).join("")
    };
  }
  exports.getOptions = function getOptions(options) {
    if (!options) options = {};
    if (!options.color) options.color = {};
    const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
    const width = options.width && options.width >= 21 ? options.width : void 0;
    const scale = options.scale || 4;
    return {
      width,
      scale: width ? 4 : scale,
      margin,
      color: {
        dark: hex2rgba(options.color.dark || "#000000ff"),
        light: hex2rgba(options.color.light || "#ffffffff")
      },
      type: options.type,
      rendererOpts: options.rendererOpts || {}
    };
  };
  exports.getScale = function getScale(qrSize, opts) {
    return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
  };
  exports.getImageWidth = function getImageWidth(qrSize, opts) {
    const scale = exports.getScale(qrSize, opts);
    return Math.floor((qrSize + opts.margin * 2) * scale);
  };
  exports.qrToImageData = function qrToImageData(imgData, qr, opts) {
    const size = qr.modules.size;
    const data = qr.modules.data;
    const scale = exports.getScale(size, opts);
    const symbolSize = Math.floor((size + opts.margin * 2) * scale);
    const scaledMargin = opts.margin * scale;
    const palette = [opts.color.light, opts.color.dark];
    for (let i = 0; i < symbolSize; i++) {
      for (let j2 = 0; j2 < symbolSize; j2++) {
        let posDst = (i * symbolSize + j2) * 4;
        let pxColor = opts.color.light;
        if (i >= scaledMargin && j2 >= scaledMargin && i < symbolSize - scaledMargin && j2 < symbolSize - scaledMargin) {
          const iSrc = Math.floor((i - scaledMargin) / scale);
          const jSrc = Math.floor((j2 - scaledMargin) / scale);
          pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
        }
        imgData[posDst++] = pxColor.r;
        imgData[posDst++] = pxColor.g;
        imgData[posDst++] = pxColor.b;
        imgData[posDst] = pxColor.a;
      }
    }
  };
})(utils);
(function(exports) {
  const Utils2 = utils;
  function clearCanvas(ctx, canvas2, size) {
    ctx.clearRect(0, 0, canvas2.width, canvas2.height);
    if (!canvas2.style) canvas2.style = {};
    canvas2.height = size;
    canvas2.width = size;
    canvas2.style.height = size + "px";
    canvas2.style.width = size + "px";
  }
  function getCanvasElement() {
    try {
      return document.createElement("canvas");
    } catch (e) {
      throw new Error("You need to specify a canvas element");
    }
  }
  exports.render = function render2(qrData, canvas2, options) {
    let opts = options;
    let canvasEl = canvas2;
    if (typeof opts === "undefined" && (!canvas2 || !canvas2.getContext)) {
      opts = canvas2;
      canvas2 = void 0;
    }
    if (!canvas2) {
      canvasEl = getCanvasElement();
    }
    opts = Utils2.getOptions(opts);
    const size = Utils2.getImageWidth(qrData.modules.size, opts);
    const ctx = canvasEl.getContext("2d");
    const image = ctx.createImageData(size, size);
    Utils2.qrToImageData(image.data, qrData, opts);
    clearCanvas(ctx, canvasEl, size);
    ctx.putImageData(image, 0, 0);
    return canvasEl;
  };
  exports.renderToDataURL = function renderToDataURL(qrData, canvas2, options) {
    let opts = options;
    if (typeof opts === "undefined" && (!canvas2 || !canvas2.getContext)) {
      opts = canvas2;
      canvas2 = void 0;
    }
    if (!opts) opts = {};
    const canvasEl = exports.render(qrData, canvas2, opts);
    const type = opts.type || "image/png";
    const rendererOpts = opts.rendererOpts || {};
    return canvasEl.toDataURL(type, rendererOpts.quality);
  };
})(canvas);
var svgTag = {};
const Utils = utils;
function getColorAttrib(color, attrib) {
  const alpha = color.a / 255;
  const str = attrib + '="' + color.hex + '"';
  return alpha < 1 ? str + " " + attrib + '-opacity="' + alpha.toFixed(2).slice(1) + '"' : str;
}
function svgCmd(cmd, x, y) {
  let str = cmd + x;
  if (typeof y !== "undefined") str += " " + y;
  return str;
}
function qrToPath(data, size, margin) {
  let path = "";
  let moveBy = 0;
  let newRow = false;
  let lineLength = 0;
  for (let i = 0; i < data.length; i++) {
    const col = Math.floor(i % size);
    const row = Math.floor(i / size);
    if (!col && !newRow) newRow = true;
    if (data[i]) {
      lineLength++;
      if (!(i > 0 && col > 0 && data[i - 1])) {
        path += newRow ? svgCmd("M", col + margin, 0.5 + row + margin) : svgCmd("m", moveBy, 0);
        moveBy = 0;
        newRow = false;
      }
      if (!(col + 1 < size && data[i + 1])) {
        path += svgCmd("h", lineLength);
        lineLength = 0;
      }
    } else {
      moveBy++;
    }
  }
  return path;
}
svgTag.render = function render(qrData, options, cb) {
  const opts = Utils.getOptions(options);
  const size = qrData.modules.size;
  const data = qrData.modules.data;
  const qrcodesize = size + opts.margin * 2;
  const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + ' d="M0 0h' + qrcodesize + "v" + qrcodesize + 'H0z"/>';
  const path = "<path " + getColorAttrib(opts.color.dark, "stroke") + ' d="' + qrToPath(data, size, opts.margin) + '"/>';
  const viewBox = 'viewBox="0 0 ' + qrcodesize + " " + qrcodesize + '"';
  const width = !opts.width ? "" : 'width="' + opts.width + '" height="' + opts.width + '" ';
  const svgTag2 = '<svg xmlns="http://www.w3.org/2000/svg" ' + width + viewBox + ' shape-rendering="crispEdges">' + bg + path + "</svg>\n";
  if (typeof cb === "function") {
    cb(null, svgTag2);
  }
  return svgTag2;
};
const canPromise = canPromise$1;
const QRCode = qrcode;
const CanvasRenderer = canvas;
const SvgRenderer = svgTag;
function renderCanvas(renderFunc, canvas2, text, opts, cb) {
  const args = [].slice.call(arguments, 1);
  const argsNum = args.length;
  const isLastArgCb = typeof args[argsNum - 1] === "function";
  if (!isLastArgCb && !canPromise()) {
    throw new Error("Callback required as last argument");
  }
  if (isLastArgCb) {
    if (argsNum < 2) {
      throw new Error("Too few arguments provided");
    }
    if (argsNum === 2) {
      cb = text;
      text = canvas2;
      canvas2 = opts = void 0;
    } else if (argsNum === 3) {
      if (canvas2.getContext && typeof cb === "undefined") {
        cb = opts;
        opts = void 0;
      } else {
        cb = opts;
        opts = text;
        text = canvas2;
        canvas2 = void 0;
      }
    }
  } else {
    if (argsNum < 1) {
      throw new Error("Too few arguments provided");
    }
    if (argsNum === 1) {
      text = canvas2;
      canvas2 = opts = void 0;
    } else if (argsNum === 2 && !canvas2.getContext) {
      opts = text;
      text = canvas2;
      canvas2 = void 0;
    }
    return new Promise(function(resolve, reject) {
      try {
        const data = QRCode.create(text, opts);
        resolve(renderFunc(data, canvas2, opts));
      } catch (e) {
        reject(e);
      }
    });
  }
  try {
    const data = QRCode.create(text, opts);
    cb(null, renderFunc(data, canvas2, opts));
  } catch (e) {
    cb(e);
  }
}
browser.create = QRCode.create;
browser.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
browser.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
browser.toString = renderCanvas.bind(null, function(data, _, opts) {
  return SvgRenderer.render(data, opts);
});
const tourLink = (code) => `https://app.oneworldlabs.ai/tour/?c=${code}`;
function TourQr() {
  const { lang } = O();
  const nav = le();
  const { id = "" } = Ce();
  const { data: tour, error, loading, retry } = fe(() => myTour(id), [id]);
  const canvas2 = useRef(null);
  useEffect(() => {
    if (tour && canvas2.current) void browser.toCanvas(canvas2.current, tourLink(tour.code), { width: 520, margin: 2, errorCorrectionLevel: "Q" }).then(() => {
      const s2 = canvas2.current?.style;
      if (s2) {
        s2.width = "100%";
        s2.maxWidth = "260px";
        s2.height = "auto";
      }
    });
  }, [tour]);
  if (loading) return /* @__PURE__ */ jsx(Wait, {});
  if (error && !tour) return /* @__PURE__ */ jsx(Failed, { again: retry });
  if (!tour) return /* @__PURE__ */ jsx("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: l(lang, "This tour isn't yours or no longer exists.", "Este tour no es suyo o ya no existe.") });
  const save = () => {
    const a2 = document.createElement("a");
    a2.download = `QR ${tour.title}.png`;
    a2.href = canvas2.current.toDataURL("image/png");
    a2.click();
  };
  return /* @__PURE__ */ jsxs("div", { className: "pb-24", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours/mine"), children: l(lang, "Your QR code", "Su código QR") }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 !p-5 text-center", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-[18px] font-extrabold", children: tour.title }),
      /* @__PURE__ */ jsx("canvas", { ref: canvas2, className: "mx-auto mt-3 rounded-2xl", "aria-label": tourLink(tour.code) }),
      /* @__PURE__ */ jsx("p", { className: "mt-3 text-[15px] font-bold", style: { textWrap: "balance" }, children: l(lang, "Scan, choose the time, get your ticket", "Escanee, elija la hora, reciba su tiquete") })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ jsx("button", { type: "button", onClick: save, className: "btn-primary", children: l(lang, "Save", "Guardar") }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(tourLink(tour.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(lang, "Copy link", "Copiar enlace") })
    ] }),
    /* @__PURE__ */ jsx("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(lang, "Put it on the bus, on flyers and on your website. It never changes, even if you change the times.", "Póngalo en el bus, en volantes y en su página web. No cambia nunca, aunque cambie las horas.") })
  ] });
}
const AGREEMENT_VERSION = "tour-operator-1";
const CONSENT = {
  en: { box: "I agree to the tour company terms and confirm we may legally run and sell these tours.", title: "Tour company terms", lines: [
    "You are the seller and the operator of every tour. One World is the platform where people find it, book it and pay for it. One World does not run tours or carry passengers.",
    "You confirm that your company has an active National Tourism Registry number (RNT) and that it is correct here. We check it and show it to buyers. If it lapses, your tours come off sale.",
    "You confirm that every bus has its operation card, SOAT, technical inspection and passenger insurance in force, and that every driver has the right license, whenever a trip runs.",
    "You confirm that you own the buses, lease them, or have a contract with a licensed special transport company.",
    "You never carry more people than the bus papers allow, and you follow the rules on noise, alcohol, minors and seat belts.",
    "You set the price. You run the trip as described. If you cancel, every buyer gets a full refund.",
    "You answer for the trip: accidents, fines, claims and taxes of your business. If somebody claims against One World because of your trip, your papers or your breach of these terms, you defend One World and pay the cost, as far as the law allows.",
    "Nothing here takes away a right the law gives to passengers or buyers.",
    "One World may take a tour off sale if papers are missing, false or expired, or if people are at risk. One World may give your details to a buyer with a claim or to an authority that asks.",
    "The person who ticks the box confirms that they may sign for the company."
  ] },
  es: { box: "Acepto los términos para empresas de tours y confirmo que podemos operar y vender estos tours legalmente.", title: "Términos para empresas de tours", lines: [
    "Usted es el vendedor y el operador de cada tour. One World es la plataforma donde la gente lo encuentra, lo reserva y lo paga. One World no opera tours ni transporta pasajeros.",
    "Usted confirma que su empresa tiene el Registro Nacional de Turismo (RNT) activo y que el número es correcto. Nosotros lo revisamos y lo mostramos a los compradores. Si se vence, sus tours salen de la venta.",
    "Usted confirma que cada bus tiene vigentes la tarjeta de operación, el SOAT, la revisión tecnomecánica y los seguros de pasajeros, y que cada conductor tiene la licencia adecuada, siempre que haya un viaje.",
    "Usted confirma que los buses son propios, están en leasing, o que tiene contrato con una empresa de transporte especial habilitada.",
    "Usted nunca lleva más personas de las que permiten los papeles del bus, y cumple las normas de ruido, alcohol, menores y cinturones.",
    "Usted pone el precio y hace el viaje como lo describe. Si usted cancela, a cada comprador se le devuelve todo.",
    "Usted responde por el viaje: accidentes, multas, reclamos e impuestos de su negocio. Si alguien reclama contra One World por su viaje, sus papeles o su incumplimiento de estos términos, usted defiende a One World y paga el costo, hasta donde la ley lo permita.",
    "Nada de esto le quita a un pasajero o comprador un derecho que le da la ley.",
    "One World puede sacar un tour de la venta si faltan papeles, son falsos o están vencidos, o si hay riesgo para las personas. One World puede entregar sus datos a un comprador con un reclamo o a una autoridad que los pida.",
    "Quien marca la casilla confirma que puede firmar por la empresa."
  ] }
};
function TourSetup() {
  const { lang } = O();
  const nav = le();
  const search = Gt()[0];
  const ask = search.get("step");
  const tourId = search.get("id") ?? "";
  const [step, setStep] = useState(ask === "buses" || ask === "tour" ? ask : "papers");
  return /* @__PURE__ */ jsxs("div", { className: "pb-28", children: [
    /* @__PURE__ */ jsx(Title, { back: () => nav("/rides/tours/mine"), children: l(lang, "Your company", "Su empresa") }),
    /* @__PURE__ */ jsx("div", { className: "mt-2", children: /* @__PURE__ */ jsx(Xe, { value: step, onChange: setStep, options: [{ value: "papers", label: l(lang, "Papers", "Papeles") }, { value: "buses", label: l(lang, "Buses", "Buses") }, { value: "tour", label: l(lang, "Tour", "Tour") }] }) }),
    step === "papers" ? /* @__PURE__ */ jsx(Papers, { done: () => setStep("buses") }) : step === "buses" ? /* @__PURE__ */ jsx(Buses, { done: () => setStep("tour") }) : /* @__PURE__ */ jsx(TourStep, { id: tourId, done: (id, isNew) => nav(isNew ? `/rides/tours/${id}/times` : "/rides/tours/mine") })
  ] });
}
function useSave() {
  const { lang } = O();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return { busy, err, run: async (f2) => {
    setBusy(true);
    setErr("");
    try {
      await f2();
    } catch (e) {
      setErr(sayError(e, lang));
    }
    setBusy(false);
  } };
}
function Papers({ done }) {
  const { lang } = O();
  const s2 = useSave();
  const [f2, set] = useState({ legal_name: "", nit: "", rnt_number: "", rnt_valid_until: "", transport_company: "" });
  const [own, setOwn] = useState(true);
  const [agree, setAgree] = useState(false);
  const [open, setOpen] = useState(false);
  const [was, setWas] = useState("loading");
  const [n, setN] = useState(0);
  const [rev, setRev] = useState(0);
  const [stale, setStale] = useState(null);
  const show = (o2, r) => {
    setRev(r);
    if (o2) {
      set({ legal_name: o2.legal_name, nit: o2.nit, rnt_number: o2.rnt_number, rnt_valid_until: o2.rnt_valid_until, transport_company: o2.transport_company ?? "" });
      setOwn(o2.transport_mode === "own");
    }
  };
  const c2 = CONSENT[lang === "co" || lang === "es" ? "es" : "en"];
  useEffect(() => {
    let on = true;
    setWas("loading");
    myOperator().then((o2) => {
      if (!on) return;
      show(o2, o2?.rev ?? 0);
      setWas("");
    }).catch(() => {
      if (on) setWas("failed");
    });
    return () => {
      on = false;
    };
  }, [n]);
  const put = (k) => (v) => set((x) => ({ ...x, [k]: v }));
  const ok = f2.legal_name && f2.nit && f2.rnt_number && f2.rnt_valid_until && (own || f2.transport_company) && agree;
  if (was) return was === "loading" ? /* @__PURE__ */ jsx(Wait, {}) : /* @__PURE__ */ jsx(Failed, { again: () => setN(n + 1) });
  const save = (over) => s2.run(async () => {
    const p = { ...f2, transport_mode: own ? "own" : "contracted", transport_company: own ? null : f2.transport_company, agreement_version: AGREEMENT_VERSION, lang, rev: over };
    const a2 = await savePapers({ ...p, op: opFor("papers", p) });
    opDone("papers");
    if (a2.ok) {
      setRev(a2.rev);
      setStale(null);
      done();
    } else setStale(a2);
  });
  return /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ jsx(Text, { label: l(lang, "Company name", "Nombre de la empresa"), value: f2.legal_name, onChange: put("legal_name") }),
    /* @__PURE__ */ jsx(Text, { label: "NIT", value: f2.nit, onChange: put("nit"), inputMode: "numeric" }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 items-end gap-2", children: [
      /* @__PURE__ */ jsx(Text, { label: l(lang, "RNT number", "Número de RNT"), value: f2.rnt_number, onChange: put("rnt_number"), inputMode: "numeric" }),
      /* @__PURE__ */ jsx(Text, { label: l(lang, "Valid until", "Vigente hasta"), type: "date", value: f2.rnt_valid_until, onChange: put("rnt_valid_until") })
    ] }),
    /* @__PURE__ */ jsx("p", { className: "text-[13px] opacity-65", children: l(lang, "RNT is Colombia's National Tourism Registry. Buyers see your number.", "RNT es el Registro Nacional de Turismo. Los compradores ven su número.") }),
    /* @__PURE__ */ jsx(We, { on: own, onChange: setOwn, label: l(lang, "The buses are ours", "Los buses son nuestros") }),
    !own && /* @__PURE__ */ jsx(Text, { label: l(lang, "Licensed special transport company", "Empresa de transporte especial habilitada"), value: f2.transport_company, onChange: put("transport_company") }),
    /* @__PURE__ */ jsx(We, { on: agree, onChange: setAgree, label: c2.box }),
    /* @__PURE__ */ jsx("button", { type: "button", "aria-expanded": open, onClick: () => setOpen((o2) => !o2), className: "ow-tap min-h-11 text-[14px] font-bold underline underline-offset-4", children: open ? l(lang, "Hide the terms", "Ocultar los términos") : l(lang, "Read the terms", "Leer los términos") }),
    open && /* @__PURE__ */ jsxs("div", { className: "rounded-xl bg-ink/5 p-3 dark:bg-white/10", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-[15px] font-extrabold", children: c2.title }),
      /* @__PURE__ */ jsx("ol", { className: "mt-2 list-decimal space-y-2 pl-5 text-[13.5px] leading-snug", children: c2.lines.map((l2) => /* @__PURE__ */ jsx("li", { children: l2 }, l2)) })
    ] }),
    /* @__PURE__ */ jsx(Err, { children: s2.err }),
    stale && /* @__PURE__ */ jsx(Conflict, { busy: s2.busy, load: () => {
      show(stale.current, stale.rev);
      setAgree(false);
      setStale(null);
    }, keep: () => void save(stale.rev) }),
    /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "papers-save", disabled: !ok || s2.busy || !!stale, className: "btn-primary w-full disabled:opacity-40", onClick: () => void save(rev), children: l(lang, "Next", "Siguiente") })
  ] });
}
const EMPTY = { plate: "", operation_card: "", soat_until: "", inspection_until: "", insurance_until: "" };
const blank = (x) => ({ plate: x.plate, operation_card: x.operation_card ?? "", soat_until: x.soat_until ?? "", inspection_until: x.inspection_until ?? "", insurance_until: x.insurance_until ?? "" });
function Buses({ done }) {
  const { lang } = O();
  const s2 = useSave();
  const { data, loading, retry } = fe(myBuses, []);
  const buses = data ?? [];
  const [editing, setEditing] = useState(null);
  const [stale, setStale] = useState(null);
  const [said, setSaid] = useState("");
  const [kind, setKind] = useState("chiva");
  const [seats, setSeats] = useState(40);
  const [f2, set] = useState(EMPTY);
  const put = (k) => (v) => {
    setSaid("");
    set((x) => ({ ...x, [k]: v }));
  };
  const next = editing?.label ?? "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").find((l2) => !buses.some((b2) => b2.label === l2)) ?? "Z";
  const open = (b2) => {
    setEditing(b2);
    setStale(null);
    setSaid("");
    if (b2) {
      setKind(b2.kind);
      setSeats(b2.seats);
      set(blank(b2));
    } else set(EMPTY);
  };
  if (loading) return /* @__PURE__ */ jsx(Wait, {});
  if (!data) return /* @__PURE__ */ jsx(Failed, { again: retry });
  const save = (rev) => s2.run(async () => {
    const p = { ...f2, label: next, kind, seats, ...editing ? { id: editing.id, rev: rev ?? editing.rev } : {} };
    const a2 = await saveBus({ ...p, op: opFor("bus", p) });
    opDone("bus");
    if (!a2.ok) {
      retry();
      if (editing) setStale(a2);
      else setSaid(U(lang, "Bus {0} was just added somewhere else. This one gets the next letter: check it and add it.", "El bus {0} se acaba de agregar en otro lugar. Este recibe la letra siguiente: revíselo y agréguelo.", [next]));
      return;
    }
    retry();
    setStale(null);
    setEditing(null);
    setSaid(U(lang, "Bus {0} saved.", "Bus {0} guardado.", [next]));
    set((x) => editing ? EMPTY : { ...x, plate: "", operation_card: "" });
  });
  const min = kind === "van" ? 8 : 13, max = kind === "van" ? 12 : 100;
  const kinds = [["chiva", "Chiva"], ["bus", "Bus"], ["van", "Van"]];
  return /* @__PURE__ */ jsxs(Fragment$1, { children: [
    buses.length > 0 && /* @__PURE__ */ jsx("div", { className: "mt-3 flex flex-wrap gap-2", children: buses.map((b2) => /* @__PURE__ */ jsxs("button", { type: "button", "aria-pressed": editing?.id === b2.id, "aria-label": U(lang, "Change bus {0}", "Cambiar el bus {0}", [b2.label]), onClick: () => open(editing?.id === b2.id ? null : b2), className: `ow-tap card min-h-11 !rounded-xl px-3 py-2 text-[14px] font-extrabold ${editing?.id === b2.id ? "!bg-ink !bg-none text-white dark:!bg-white dark:text-ink" : ""}`, children: [
      b2.label,
      " · ",
      b2.seats
    ] }, b2.id)) }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ jsxs("h2", { className: "text-[16px] font-extrabold", children: [
        "Bus ",
        next
      ] }),
      /* @__PURE__ */ jsx("div", { className: "flex gap-2", children: kinds.map(([k, l2]) => /* @__PURE__ */ jsx(Chip, { on: kind === k, onClick: () => {
        setKind(k);
        setSeats((x) => k === "van" ? Math.min(12, Math.max(8, x)) : Math.max(13, x));
      }, children: l2 }, k)) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[14px] font-bold", children: l(lang, "People it may carry", "Personas que puede llevar") }),
        /* @__PURE__ */ jsx("div", { className: "w-[150px]", children: /* @__PURE__ */ jsx(re, { value: seats, min, max, coarse: 5, onChange: (v) => setSeats(v ?? min) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ jsx(Text, { label: l(lang, "Plate", "Placa"), value: f2.plate, onChange: put("plate") }),
        /* @__PURE__ */ jsx(Text, { label: l(lang, "Operation card", "Tarjeta de operación"), value: f2.operation_card, onChange: put("operation_card") }),
        /* @__PURE__ */ jsx(Text, { type: "date", label: l(lang, "SOAT until", "SOAT hasta"), value: f2.soat_until, onChange: put("soat_until") }),
        /* @__PURE__ */ jsx(Text, { type: "date", label: l(lang, "Inspection until", "Tecnomecánica hasta"), value: f2.inspection_until, onChange: put("inspection_until") })
      ] }),
      /* @__PURE__ */ jsx(Text, { type: "date", label: l(lang, "Passenger insurance until", "Seguro de pasajeros hasta"), value: f2.insurance_until, onChange: put("insurance_until") }),
      /* @__PURE__ */ jsx("p", { className: "text-[13px] opacity-65", children: l(lang, "Dates are optional. If you add one, that bus comes off sale when it ends.", "Las fechas son opcionales. Si pone una, ese bus sale de la venta cuando se venza.") }),
      /* @__PURE__ */ jsx(Err, { children: s2.err }),
      stale && /* @__PURE__ */ jsx(Conflict, { busy: s2.busy, load: () => {
        if (stale.current) open(stale.current);
        else open(null);
      }, keep: () => void save(stale.rev) }),
      said && !s2.err && /* @__PURE__ */ jsx("p", { role: "status", className: "text-[14px] font-bold", children: said }),
      /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "bus-save", disabled: s2.busy || !f2.plate || !!stale, className: "ow-tap min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10", onClick: () => void save(), children: editing ? l(lang, "Save changes", "Guardar cambios") : U(lang, "Add bus {0}", "Agregar bus {0}", [next]) })
    ] }),
    /* @__PURE__ */ jsx("button", { type: "button", disabled: !buses.length, onClick: done, className: "btn-primary mt-3 w-full disabled:opacity-40", children: l(lang, "Next", "Siguiente") })
  ] });
}
function TourStep({ id, done }) {
  const { lang } = O();
  const { data, loading, retry } = fe(async () => ({ tour: id ? await fullTour(id) : null }), [id]);
  if (loading) return /* @__PURE__ */ jsx(Wait, {});
  if (!data) return /* @__PURE__ */ jsx(Failed, { again: retry });
  if (id && !data.tour) return /* @__PURE__ */ jsx("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(lang, "This tour isn't yours or no longer exists.", "Este tour no es suyo o ya no existe.") });
  return /* @__PURE__ */ jsx(TourForm, { was: data.tour, done }, id);
}
const shownPrice = (t) => String(t.currency === "USD" ? Math.round(t.price / 100) : t.price);
/* the bank for one country, set up right here. Colombia: bank or Nequi, the same form as everywhere. United States: the secure page of the card company opens and comes back here. */
function OwBank({ us, lang, uid }) {
  const [st, setSt] = useState({ s: "load" }), [open, setOpen] = useState(false), [n, setN] = useState(0), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    setSt({ s: "load" }); setErr(""); setOpen(false);
    if (!uid) return;
    (us ? Z.functions.invoke("stripe-connect-status", { body: {} }) : Z.rpc("my_local_payout")).then((r) => {
      if (!live) return;
      if (r.error) return setSt({ s: "err" });
      const d = us ? r.data : Array.isArray(r.data) ? r.data[0] : r.data;
      if (us) setSt(d && d.payouts_enabled ? { s: "ok", name: d.bank_name || l(lang, "US bank account", "Cuenta en Estados Unidos"), last: d.bank_last4 } : { s: d && d.has_account ? "half" : "none" });
      else setSt(d && d.last4 ? { s: "ok", name: d.kind === "nequi" ? "Nequi" : d.bank_name, last: d.last4 } : { s: "none" });
    }, () => live && setSt({ s: "err" }));
    return () => { live = false; };
  }, [us, uid, n]);
  const goUs = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const r = await Z.functions.invoke("stripe-connect-onboard", { body: { returnPath: "/rides/tours/new?step=tour", country: "US" } });
      if (r.error || !r.data || !r.data.url) throw new Error("x");
      window.location.assign(r.data.url);
    } catch { setErr(l(lang, "The bank page did not open. Try again.", "La página del banco no abrió. Intente de nuevo.")); setBusy(false); }
  };
  const btn = "ow-tap flex min-h-12 w-full items-center justify-center rounded-2xl bg-ink/5 px-3 text-center text-[15px] font-extrabold leading-tight disabled:opacity-40 dark:bg-white/10";
  if (st.s === "load") return jsx("div", { "data-ow": "tour-bank", "data-state": "load", className: "ow-shimmer h-12 rounded-2xl" });
  return jsxs("div", { "data-ow": "tour-bank", "data-state": st.s, children: [
    st.s === "ok" ? jsxs("p", { className: "flex flex-wrap items-baseline gap-x-2 rounded-2xl bg-teal/10 px-3 py-3 text-[14.5px] font-bold", children: [jsx("span", { children: l(lang, "We send your money to", "Le enviamos su dinero a") }), jsx("span", { className: "font-extrabold", children: st.name + (st.last ? " \u2022\u2022" + st.last : "") })] })
      : st.s === "err" ? jsxs("div", { role: "alert", className: "space-y-2 text-[14px] font-bold", children: [jsx("p", { children: l(lang, "Your bank did not load.", "Su banco no cargó.") }), jsx("button", { type: "button", "data-ow": "tour-bank-retry", onClick: () => setN(n + 1), className: btn, children: l(lang, "Try again", "Intentar de nuevo") })] })
      : us ? jsx("button", { type: "button", "data-ow": "tour-bank-us", disabled: busy, onClick: () => void goUs(), className: btn, children: busy ? "…" : st.s === "half" ? l(lang, "Finish your US bank", "Terminar su banco de EE. UU.") : l(lang, "Add your US bank", "Agregar su banco de EE. UU.") })
      : open ? null : jsx("button", { type: "button", "data-ow": "tour-bank-co", onClick: () => setOpen(true), className: btn, children: l(lang, "Add your bank or Nequi", "Agregar su banco o Nequi") }),
    open && st.s === "none" && !us ? jsx(OWLocalBank, { schedule: false, source: "oneride", onChanged: () => setN(n + 1) }) : null,
    st.s === "none" || st.s === "half" ? jsx("p", { className: "mt-2 text-[13px] opacity-65", children: us ? l(lang, "A secure page opens and brings you back. What you typed here stays.", "Se abre una página segura y vuelve aquí. Lo que escribió se queda.") : l(lang, "You can also do this later.", "También puede hacerlo después.") }) : null,
    err ? jsx(Err, { children: err }) : null
  ] });
}
function TourForm({ was, done }) {
  const { lang } = O();
  const s2 = useSave();
  const [base, setBase] = useState(was);
  const [stale, setStale] = useState(null);
  const [title, setTitle] = useState(was?.title ?? "");
  const [route, setRoute] = useState(was?.route.join(", ") ?? "");
  const [meet, setMeet] = useState(was?.meeting_point ?? "");
  const [pay, setPay] = useState(was?.pay_note ?? "");
  const [price, setPrice] = useState(was ? shownPrice(was) : "");
  const [mins, setMins] = useState(was?.duration_min ?? 120);
  const [max, setMax] = useState(was?.max_people ?? 40);
  const [group, setGroup] = useState(was?.group_min != null);
  const [gm, setGm] = useState(was?.group_min ?? 10);
  const [gp, setGp] = useState(was?.group_percent ?? 10);
  const [cur, setCur] = useState(was?.currency ?? "COP");
  const [photos, setPhotos] = useState(was?.photos ?? []);
  const [up, setUp] = useState(false);
  const { userId } = Ze();
  /* a new tour is kept on this phone while it is being written, for this member only, so the bank page can open and come back */
  const kept = K(false);
  useEffect(() => {
    if (was || !userId || kept.current) return;
    kept.current = true;
    let k = null;
    try { k = JSON.parse(sessionStorage.getItem("ow-tour-draft") || "null"); } catch {}
    if (k && k.uid === userId) { setTitle(k.title); setRoute(k.route); setMeet(k.meet); setPay(k.pay); setPrice(k.price); setMins(k.mins); setMax(k.max); setGroup(k.group); setGm(k.gm); setGp(k.gp); setCur(k.cur); setPhotos(k.photos); return; }
    /* the first guess is the bank this company already has */
    Z.rpc("my_local_payout").then((r) => { if (r.error || (Array.isArray(r.data) ? r.data[0] : r.data)) return; Z.functions.invoke("stripe-connect-status", { body: {} }).then((q) => { q && !q.error && q.data && q.data.payouts_enabled && setCur((c2) => { if (touched.current) return c2; return "USD"; }); }, () => {}); }, () => {});
  }, [userId]);
  const touched = K(false);
  useEffect(() => {
    if (was || !kept.current || !userId) return;
    if (!title && !route && !meet && !price && !pay && !photos.length) return;
    try { sessionStorage.setItem("ow-tour-draft", JSON.stringify({ uid: userId, title, route, meet, pay, price, mins, max, group, gm, gp, cur, photos })); } catch {}
  }, [title, route, meet, pay, price, mins, max, group, gm, gp, cur, photos, userId]);
  const whole = Number(price.replace(/\D/g, ""));
  const p = base && cur === base.currency && String(whole) === shownPrice(base) ? base.price : cur === "USD" ? whole * 100 : whole;
  const stops = route.split(/\n|,|→/).map((x) => x.trim()).filter(Boolean);
  const show = (t) => {
    setTitle(t.title);
    setRoute(t.route.join(", "));
    setMeet(t.meeting_point);
    setPay(t.pay_note ?? "");
    setPrice(shownPrice(t));
    setCur(t.currency);
    setMins(t.duration_min);
    setMax(t.max_people);
    setGroup(t.group_min != null);
    setGm(t.group_min ?? 10);
    setGp(t.group_percent ?? 10);
    setPhotos(t.photos);
  };
  const save = (rev) => s2.run(async () => {
    const x = { ...base ? { id: base.id, rev: rev ?? base.rev } : {}, title, route: stops, meeting_point: meet, currency: cur, photos, price: p, duration_min: mins, max_people: max, group_min: group ? gm : null, group_percent: group ? gp : null, pay_note: pay };
    const a2 = await saveTour({ ...x, op: opFor("tour", x) });
    opDone("tour");
    if (a2.ok) {
      setStale(null);
      try { sessionStorage.removeItem("ow-tour-draft"); } catch {}
      done(a2.id, !base);
    } else setStale(a2);
  });
  const ex = quote(p, gm, group ? gm : null, group ? gp : null);
  return /* @__PURE__ */ jsxs(Fragment$1, { children: [
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ jsx(Text, { label: l(lang, "Name of the tour", "Nombre del tour"), value: title, onChange: setTitle, placeholder: l(lang, "Chiva through Medellín", "Chiva por Medellín") }),
      jsxs("div", { children: [
        jsx(Text, { label: l(lang, "Stops, in order", "Paradas, en orden"), value: route, onChange: setRoute, placeholder: "El Poblado, La 70, Pueblito Paisa" }),
        jsx("p", { className: "mt-1 text-[13px] opacity-65", children: l(lang, "Put a comma between stops.", "Ponga una coma entre paradas.") })
      ] }),
      jsxs("div", { children: [
        jsx(Text, { label: l(lang, "Pickup place", "Lugar de salida"), value: meet, onChange: setMeet, placeholder: l(lang, "Parque Lleras, by the church", "Parque Lleras, junto a la iglesia") }),
        jsx("p", { className: "mt-1 text-[13px] opacity-65", children: l(lang, "The address where people get on the bus. You set the times on the next page.", "La dirección donde la gente se sube al bus. Las horas se ponen en la página siguiente.") })
      ] }),
      jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        jsxs("span", { className: "text-[14px] font-bold", children: [l(lang, "How long", "Cuánto dura"), jsx("span", { className: "block text-[13px] font-normal opacity-65", children: l(lang, "In hours", "En horas") })] }),
        jsx("div", { className: "w-[150px] shrink-0", children: jsx(re, { value: Math.round(mins / 30) / 2, min: 0.5, max: 24, step: 0.5, coarse: 1, onChange: (v) => setMins(Math.round((v ?? 1) * 60)) }) })
      ] }),
      jsxs("div", { className: "flex items-center justify-between gap-3", children: [
        jsx("span", { className: "text-[14px] font-bold", children: l(lang, "Seats per trip", "Puestos por viaje") }),
        jsx("div", { className: "w-[150px] shrink-0", children: jsx(re, { value: max, min: 8, max: 100, coarse: 5, onChange: (v) => setMax(v ?? 8) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "block text-[13px] font-bold", children: l(lang, "Photos", "Fotos") }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex gap-2 overflow-x-auto pb-1", children: [
          photos.map((u2) => /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": l(lang, "Remove photo", "Quitar foto"), onClick: () => setPhotos((x) => x.filter((y) => y !== u2)), className: "relative h-20 w-28 shrink-0", children: [
            /* @__PURE__ */ jsx("img", { src: u2, alt: "", className: "h-full w-full rounded-xl object-cover" }),
            /* @__PURE__ */ jsx("span", { className: "absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white", children: "×" })
          ] }, u2)),
          photos.length < 8 && /* @__PURE__ */ jsxs("label", { className: "ow-tap grid h-20 w-28 shrink-0 cursor-pointer place-items-center rounded-xl bg-ink/5 text-[22px] font-bold dark:bg-white/10", children: [
            up ? "…" : "+",
            /* @__PURE__ */ jsx("input", { type: "file", accept: "image/*", "aria-label": l(lang, "Add a photo", "Agregar una foto"), className: "sr-only", disabled: up || !userId, onChange: (e) => {
              const f2 = e.target.files?.[0];
              e.target.value = "";
              if (!f2 || !userId) return;
              setUp(true);
              void s2.run(async () => {
                const r = await ka(f2, userId, "tours");
                setUp(false);
                if ("error" in r) throw new Error(r.error);
                setPhotos((x) => [...x, r.url]);
              }).finally(() => setUp(false));
            } })
          ] })
        ] })
      ] })
    ] }),
    jsxs("section", { "data-ow": "tour-money", className: "card mt-3 space-y-3 !p-4", children: [
      jsxs("div", { children: [
        jsx("span", { className: "mb-1 block text-[13px] font-bold", children: l(lang, "Where is your bank?", "¿Dónde está su banco?") }),
        jsx(Xe, { value: cur, onChange: (v) => { touched.current = true; if (v !== cur) setPrice(""); setCur(v); }, options: [{ value: "COP", label: "Colombia" }, { value: "USD", label: l(lang, "United States", "Estados Unidos") }] })
      ] }),
      jsx(OwBank, { us: cur === "USD", lang, uid: userId }),
      jsxs("div", { children: [
        jsx(Text, { label: cur === "USD" ? l(lang, "Price per ticket, in dollars", "Precio por tiquete, en dólares") : l(lang, "Price per ticket, in pesos", "Precio por tiquete, en pesos"), inputMode: "numeric", value: whole ? new Intl.NumberFormat(cur === "USD" ? "en-US" : "es-CO").format(whole) : "", onChange: setPrice, placeholder: cur === "USD" ? "30" : "110.000" }),
        jsx("p", { className: "mt-1 text-[13px] opacity-65", children: l(lang, "Your price. We never change it.", "Su precio. Nosotros nunca lo cambiamos.") })
      ] }),
      jsxs("div", { children: [
        jsx(Text, { label: l(lang, "How people pay you for now", "Cómo le pagan por ahora"), value: pay, onChange: setPay, placeholder: l(lang, "Nequi number or cash", "Número Nequi o efectivo") }),
        jsx("p", { className: "mt-1 text-[13px] opacity-65", children: l(lang, "Paying with a card in the app is coming soon.", "Muy pronto podrán pagar con tarjeta en la app.") })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ jsx(We, { on: group, onChange: setGroup, label: l(lang, "Group price", "Precio de grupo"), note: l(lang, "Only when one person pays for everybody at once.", "Solo cuando una persona paga por todos de una vez.") }),
      group && /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[14px] font-bold", children: l(lang, "From how many people", "Desde cuántas personas") }),
          /* @__PURE__ */ jsx("div", { className: "w-[150px]", children: /* @__PURE__ */ jsx(re, { value: gm, min: 2, max: 100, onChange: (v) => setGm(v ?? 10) }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[14px] font-bold", children: l(lang, "Percent less", "Por ciento menos") }),
          /* @__PURE__ */ jsx("div", { className: "w-[150px]", children: /* @__PURE__ */ jsx(re, { value: gp, min: 1, max: 50, onChange: (v) => setGp(v ?? 10) }) })
        ] }),
        p > 0 && /* @__PURE__ */ jsx("p", { className: "text-[13.5px]", children: U(lang, "{0} people pay {1}. That costs you {2}.", "{0} personas pagan {1}. A usted le cuesta {2}.", [gm, money(ex.total, cur, lang), money(ex.saved, cur, lang)]) })
      ] })
    ] }),
    /* @__PURE__ */ jsx(Err, { children: s2.err }),
    stale && /* @__PURE__ */ jsx(Conflict, { busy: s2.busy, load: () => {
      if (stale.current) {
        setBase(stale.current);
        show(stale.current);
      }
      setStale(null);
    }, keep: () => void save(stale.rev) }),
    /* @__PURE__ */ jsx("button", { type: "button", "data-ow": "tour-save", disabled: s2.busy || !!stale || !title || !stops.length || !meet || whole < 1 || cur === "COP" && p < 1e3, className: "btn-primary mt-3 w-full disabled:opacity-40", onClick: () => void save(), children: base ? l(lang, "Save changes", "Guardar cambios") : l(lang, "Next: departure times", "Siguiente: horas de salida") })
  ] });
}
export {
  BoardList,
  BuyTour,
  CheckCompanies,
  HireBus,
  MyBookings,
  MyHires,
  MyTours,
  PayReturn,
  PriceGuide,
  ScheduleBuilder,
  TourList,
  TourQr,
  TourSetup
};
;(()=>{if(document.getElementById("ow-tours-css"))return;const s=document.createElement("style");s.id="ow-tours-css";s.textContent=".bottom-\\[calc\\(114px\\+env\\(safe-area-inset-bottom\\)\\)\\]{bottom:calc(114px + env(safe-area-inset-bottom))}.\\!mt-1{margin-top:.25rem!important}.aspect-\\[16\\/6\\]{aspect-ratio:16/6}.aspect-\\[16\\/9\\]{aspect-ratio:16/9}.min-h-\\[58px\\]{min-height:58px}.min-w-\\[58px\\]{min-width:58px}.\\!border-0{border-width:0!important}.\\!bg-\\[\\#FDF1DC\\]{background-color:rgb(253 241 220/var(--tw-bg-opacity,1))!important}.\\!bg-white{background-color:rgb(255 255 255/var(--tw-bg-opacity,1))!important}.from-\\[\\#C4161C\\]{--tw-gradient-from:#c4161c var(--tw-gradient-from-position);--tw-gradient-to:rgba(196,22,28,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}.via-\\[\\#E2711D\\]{--tw-gradient-to:rgba(226,113,29,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),#e2711d var(--tw-gradient-via-position),var(--tw-gradient-to)}.to-\\[\\#FFC20E\\]{--tw-gradient-to:#ffc20e var(--tw-gradient-to-position)}.\\!p-2{padding:.5rem!important}.\\!p-6{padding:1.5rem!important}.pb-44{padding-bottom:11rem}.pb-56{padding-bottom:14rem}.\\!text-\\[14\\.5px\\]{font-size:14.5px!important}.shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.10\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.30\\)\\]{--tw-shadow:0 1px 2px rgba(0,0,0,.1),0 6px 14px -6px rgba(0,0,0,.3);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.first-letter\\:uppercase:first-letter{text-transform:uppercase}.focus\\:ring-teal\\/50:focus{--tw-ring-color:rgba(21,194,178,.5)}.dark\\:\\!bg-\\[\\#1E2026\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(30 32 38/var(--tw-bg-opacity,1))!important}.dark\\:\\!bg-\\[\\#3A2A10\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(58 42 16/var(--tw-bg-opacity,1))!important}.dark\\:bg-teal:is(.dark *){--tw-bg-opacity:1;background-color:rgb(21 194 178/var(--tw-bg-opacity,1))}.dark\\:\\!text-ink:is(.dark *){--tw-text-opacity:1!important;color:rgb(11 15 26/var(--tw-text-opacity,1))!important}.dark\\:shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.5\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.7\\)\\]:is(.dark *){--tw-shadow:0 1px 2px rgba(0,0,0,.5),0 6px 14px -6px rgba(0,0,0,.7);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}@media (min-width:1024px){.lg\\:static{position:static}}.\\[\\&\\:\\:-webkit-calendar-picker-indicator\\]\\:hidden::-webkit-calendar-picker-indicator{display:none}";document.head.appendChild(s)})();
