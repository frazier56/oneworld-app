import { j as Nt, a as Tn, L as Mn, al as Pn, X as An, f as Bn, W as In, c as Dn, b as Rn, d as Ln, b7 as Un, u as $n, s as On } from "./index-DpAwH6VP.js";
const o = Nt.jsx, u = Nt.jsxs, W = Nt.Fragment, { useState: N, useEffect: V, useMemo: Je, useRef: K, useCallback: yr, useContext: wr, useId: Vt, useLayoutEffect: xr, createContext: Nr, createElement: vr, Fragment: kr, forwardRef: _r, memo: Cr, useReducer: Er, Suspense: Sr, isValidElement: Tr, Children: Mr, cloneElement: Pr, useSyncExternalStore: Ar } = Tn, ee = Mn, le = An, Ce = Pn, Gt = () => [new URLSearchParams(Bn().search)], O = Rn, l = In, U = Dn, xe = (e, t) => typeof t == "string" ? t : t[e] ?? (e === "co" ? t.es : void 0) ?? t.en ?? Object.values(t)[0];
function Be(e, t, n = !0) {
  const [a, r] = N(void 0);
  return V(() => {
    if (!n) return;
    let s = !0;
    return e().then((i) => {
      s && r(i);
    }).catch(() => {
      s && r(void 0);
    }), () => {
      s = !1;
    };
  }, t), a;
}
function fe(e, t, n = !0, a) {
  const [r, s] = N(
    () => ({ data: void 0, error: null })
  ), [i, c] = N(0), [d, p] = N(0);
  return V(() => {
    if (!n) return;
    let h = !0;
    return s((b) => b.error ? { data: b.data, error: null } : b), i !== d && p(i), e().then((b) => {
      h && s({ data: b, error: null });
    }).catch((b) => {
      h && s((f) => ({ data: f.data, error: b ?? new Error("failed") }));
    }), () => {
      h = !1;
    };
  }, [...t, i]), {
    data: r.data,
    error: r.error,
    /* Loading is the honest middle: enabled, nothing back yet, and nothing has gone wrong. */
    loading: n && r.data === void 0 && !r.error,
    retry: () => c((h) => h + 1)
  };
}
const vt = Ln.createPortal;
function Fn({
  title: e,
  body: t,
  lang: n,
  className: a
}) {
  const [r, s] = N(!1), i = Vt(), { lang: c } = O(), d = n ?? c;
  return V(() => {
    if (!r) return;
    const p = (b) => {
      b.key === "Escape" && s(!1);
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
          p.preventDefault(), p.stopPropagation(), s(!0);
        },
        "aria-haspopup": "dialog",
        "aria-expanded": r,
        "aria-label": xe(d, { en: `What ${e} means`, es: `Qué significa: ${e}`, co: `Qué significa: ${e}`, de: `Was bedeutet ${e}?`, pt: `O que significa ${e}`, ru: `Что означает ${e}`, zh: `${e}是什么意思` }),
        className: `ow-tap -my-2 -mr-1 inline-grid h-11 w-11 shrink-0 place-items-center align-middle ${a ?? ""}`,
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
          onClick: () => s(!1),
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
                      onClick: () => s(!1),
                      "aria-label": xe(d, { en: "Close", es: "Cerrar", co: "Cerrar", de: "Schließen", pt: "Fechar", ru: "Закрыть", zh: "关闭" }),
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
}, kt = (e, t, n) => /* @__PURE__ */ o("svg", { width: e, height: e, viewBox: "0 0 24 24", className: t, "aria-hidden": !0, ...jn, children: n }), zn = ({ size: e = 18, className: t }) => kt(e, t, /* @__PURE__ */ u(W, { children: [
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
  children: a,
  optional: r,
  lang: s
}) {
  return (
    /* This cannot be a wrapping <label>. It contains an InfoDot button and, for Stepper fields,
       two more buttons. Mobile browsers forward a tap anywhere in a label to its first labelable
       descendant, which made tapping the return-day number open the information dialog. */
    /* @__PURE__ */ u("div", { className: "flex h-full flex-col", children: [
      /* @__PURE__ */ o("span", { className: "label flex min-w-0 flex-col items-start gap-0.5", children: /* @__PURE__ */ u("span", { className: "flex min-w-0 max-w-full flex-wrap items-center gap-x-1 gap-y-0.5", children: [
        /* @__PURE__ */ o("span", { className: "min-w-0 break-words [overflow-wrap:anywhere]", children: e }),
        t && /* @__PURE__ */ o("span", { className: "shrink-0 leading-none", children: /* @__PURE__ */ o(Fn, { title: e, body: t, lang: s }) }),
        r && /* @__PURE__ */ o(Qn, { className: "shrink-0 rounded-full border border-ink/20 px-1.5 py-[2px] text-[10.5px] font-semibold normal-case leading-none opacity-80 dark:border-white/25" })
      ] }) }),
      /* @__PURE__ */ o("span", { className: "mt-auto block", children: a }),
      n && /* @__PURE__ */ o("span", { className: "mt-1 block text-[11.5px] font-semibold leading-relaxed text-red-500", children: n })
    ] })
  );
}
function Xe({
  value: e,
  options: t,
  onChange: n,
  className: a = "",
  size: r = "md"
}) {
  const s = K(null), [i, c] = N(null);
  V(() => {
    const p = () => {
      const h = s.current;
      if (!h) return;
      const g = h.querySelector('[data-active="1"]');
      g && c({ left: g.offsetLeft, width: g.offsetWidth });
    };
    return p(), window.addEventListener("resize", p), document.fonts?.ready?.then?.(p), () => window.removeEventListener("resize", p);
  }, [e, t.length]);
  const d = r === "sm" ? "py-1.5 text-[12.5px]" : "py-2.5 text-[13.5px]";
  return /* @__PURE__ */ u(
    "div",
    {
      ref: s,
      role: "tablist",
      className: `relative flex rounded-2xl border border-ink/10 bg-ink/[0.07] p-1 dark:border-white/[0.12] dark:bg-black/30 ${a}`,
      children: [
        i && /* @__PURE__ */ o(
          "span",
          {
            "aria-hidden": !0,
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
            className: `ow-tap relative z-[1] flex-1 rounded-xl px-2 font-bold transition ${d} ${p.value === e ? "font-extrabold text-ink dark:text-white" : "opacity-50"}`,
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
  max: a = 99,
  step: r = 1,
  coarse: s,
  suffix: i,
  placeholder: c = "—",
  editable: d = !1,
  inputLabel: p,
  zeroLabel: h
}) {
  const { lang: g } = O(), b = e === null || Number.isNaN(e), f = (I) => Math.min(a, Math.max(n, I)), x = (I) => r < 1 ? Number((Math.round(I / r) * r).toFixed(2)) : Math.round(I), k = (I) => t(f(x(I))), C = K(null), w = K(null), m = K(!1), y = K(0), v = K(e);
  v.current = e;
  const E = () => {
    const I = s ?? r * 10, A = y.current;
    return Math.max(1, Math.round(I * (A < 6 ? 1 : A < 18 ? 2.5 : 5)));
  }, _ = () => {
    C.current != null && (window.clearTimeout(C.current), C.current = null), w.current != null && (window.clearInterval(w.current), w.current = null);
  }, M = (I, A) => {
    A.currentTarget.setPointerCapture?.(A.pointerId), m.current = !1, y.current = 0, C.current = window.setTimeout(() => {
      w.current = window.setInterval(() => {
        m.current = !0;
        const R = v.current == null || Number.isNaN(v.current) ? n : v.current;
        t(f(x(R + I * E()))), y.current += 1;
      }, 90);
    }, 380);
  }, L = (I) => {
    if (_(), m.current) {
      m.current = !1;
      return;
    }
    k((e ?? (I > 0 ? n - r : n)) + I * r);
  };
  V(() => _, []);
  const D = b ? "" : e === 0 && h ? h : Number.isInteger(e) ? String(e) : e.toLocaleString(g === "es" || g === "co" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }), F = "ow-tap grid h-12 w-12 shrink-0 select-none place-items-center text-[19px] font-black leading-none disabled:opacity-25 transition";
  return /* @__PURE__ */ u("div", { className: "flex h-12 items-stretch overflow-hidden rounded-xl border ow-edge", children: [
    /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        "aria-label": xe(g, Hn),
        disabled: !b && e <= n,
        style: { touchAction: "none" },
        onPointerDown: (I) => M(-1, I),
        onPointerUp: () => L(-1),
        onPointerCancel: _,
        onPointerLeave: _,
        className: `${F} border-r border-ink/10 hover:bg-ink/[0.04] dark:border-white/[0.12] dark:hover:bg-white/[0.06]`,
        children: "−"
      }
    ),
    /* @__PURE__ */ u("div", { className: "flex min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden whitespace-nowrap bg-ink/[0.025] px-2 dark:bg-white/[0.04]", children: [
      d ? /* @__PURE__ */ o(
        "input",
        {
          type: "number",
          inputMode: "decimal",
          "aria-label": p ?? xe(g, Vn),
          min: n,
          max: a,
          step: r,
          value: b ? "" : e ?? "",
          placeholder: c,
          onChange: (I) => {
            if (I.target.value === "") {
              t(null);
              return;
            }
            const A = Number(I.target.value);
            Number.isFinite(A) && t(A);
          },
          onBlur: () => {
            !b && e != null && k(e);
          },
          className: `min-w-0 flex-1 bg-transparent text-center font-extrabold leading-none tabular-nums outline-none ${b ? "opacity-45" : ""}`,
          style: { fontSize: rt(String(b ? c ?? "" : e ?? ""), i) }
        }
      ) : /* @__PURE__ */ o(
        "span",
        {
          className: `font-extrabold leading-none tabular-nums ${b ? "opacity-45" : ""}`,
          style: { fontSize: rt(String(b ? c ?? "" : D), i) },
          children: b ? c : D
        }
      ),
      i && !b && !(e === 0 && h) && /* @__PURE__ */ o(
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
        disabled: !b && e >= a,
        style: { touchAction: "none" },
        onPointerDown: (I) => M(1, I),
        onPointerUp: () => L(1),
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
  note: a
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
          a && /* @__PURE__ */ o("span", { className: "mt-0.5 block text-[11.5px] leading-relaxed opacity-55", children: a })
        ] })
      ]
    }
  );
}
const Jn = 46, Xn = 0.66, Kt = 0.78, Zn = 0.62, ea = 4, ot = 16, ta = 10;
function rt(e, t) {
  const n = e ?? "", a = t ?? "";
  if (!n) return ot;
  const r = n.length * Xn + (a ? a.length * Zn * Kt : 0), s = Jn - (a ? ea : 0);
  if (r <= 0) return ot;
  const i = s / r;
  return Math.max(ta, Math.min(ot, Math.floor(i * 10) / 10));
}
const na = { sm: 16, md: 22, lg: 26 };
function mt({
  dir: e = "down",
  size: t = "md",
  open: n,
  className: a = "",
  color: r = "currentColor"
}) {
  const s = na[t], c = { down: 0, left: 90, up: 180, right: 270 }[e] + (n ? 180 : 0);
  return /* @__PURE__ */ o(
    "svg",
    {
      width: s,
      height: s,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: r,
      strokeWidth: "2.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      className: `shrink-0 transition-transform duration-200 ${a}`,
      style: { transform: `rotate(${c}deg)` },
      children: /* @__PURE__ */ o("path", { d: "M6 9l6 6 6-6" })
    }
  );
}
function aa(e, t) {
  const n = K(null), a = K(t);
  return a.current = t, V(() => {
    const r = n.current;
    if (!r) return;
    const s = document.activeElement instanceof HTMLElement ? document.activeElement : null, i = (h) => h.getClientRects().length > 0 && getComputedStyle(h).visibility !== "hidden", c = () => Array.from(r.querySelectorAll(
      'button,a[href],input,select,textarea,[tabindex],video[controls],audio[controls],[contenteditable="true"]'
    )).filter((h) => h.tabIndex >= 0 && !h.matches(":disabled,[inert], [inert] *") && i(h)), d = requestAnimationFrame(() => {
      r.contains(document.activeElement) || (c()[0] ?? r).focus({ preventScroll: !0 });
    }), p = (h) => {
      if (h.defaultPrevented) return;
      const g = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')).filter(i), b = g[g.length - 1];
      if (b && b !== r && !r.contains(b)) return;
      if (h.key === "Escape") {
        h.preventDefault(), h.stopPropagation(), a.current();
        return;
      }
      if (h.key !== "Tab") return;
      const f = c(), x = f[0], k = f[f.length - 1];
      if (!x) {
        h.preventDefault(), r.focus();
        return;
      }
      !r.contains(document.activeElement) || document.activeElement === r ? (h.preventDefault(), (h.shiftKey ? k : x).focus()) : h.shiftKey && document.activeElement === x ? (h.preventDefault(), k.focus()) : !h.shiftKey && document.activeElement === k && (h.preventDefault(), x.focus());
    };
    return document.addEventListener("keydown", p), () => {
      cancelAnimationFrame(d), document.removeEventListener("keydown", p), s?.isConnected && s.focus({ preventScroll: !0 });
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
  const n = ia(t), a = e.toLocaleDateString(n, { month: "long", year: "numeric" });
  return a.charAt(0).toLocaleUpperCase(n) + a.slice(1);
}
(() => {
  const e = /* @__PURE__ */ new Map();
  for (const n of ht) e.set(n.symbol, (e.get(n.symbol) ?? 0) + 1);
  const t = ht.filter((n) => (e.get(n.symbol) ?? 0) > 1).map((n) => n.code);
  return new Set(t.filter((n) => n !== "USD"));
})();
function Jt({ children: e, onClose: t, label: n }) {
  const a = aa(!0, t);
  return vt(
    /* @__PURE__ */ o(
      "div",
      {
        ref: a,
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
function ca({ value: e, onChange: t, invalid: n, min: a, max: r }) {
  const { lang: s } = O(), [i, c] = N(!1), [d, p] = N(() => {
    const m = e ? /* @__PURE__ */ new Date(e + "T00:00") : /* @__PURE__ */ new Date();
    return { y: m.getFullYear(), m: m.getMonth() };
  }), h = ra(s), g = a === void 0 ? (() => {
    const m = /* @__PURE__ */ new Date();
    return m.setHours(0, 0, 0, 0), m;
  })() : a ? /* @__PURE__ */ new Date(a + "T00:00") : null, b = r ? /* @__PURE__ */ new Date(r + "T00:00") : null, f = /* @__PURE__ */ new Date();
  f.setHours(0, 0, 0, 0);
  const x = Je(() => {
    const m = new Date(d.y, d.m, 1), y = Array(m.getDay()).fill(null);
    for (let v = 1; v <= new Date(d.y, d.m + 1, 0).getDate(); v++) y.push(new Date(d.y, d.m, v));
    return y;
  }, [d]), k = (m) => `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(m.getDate()).padStart(2, "0")}`, C = e ? (/* @__PURE__ */ new Date(e + "T00:00")).toLocaleDateString(h, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : ie(s).date, w = [...Array(7)].map((m, y) => new Date(2023, 0, y + 1).toLocaleDateString(h, { weekday: "narrow" }));
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u(
      "button",
      {
        type: "button",
        onClick: () => c(!0),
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
    i && /* @__PURE__ */ u(Jt, { label: ie(s).date, onClose: () => c(!1), children: [
      /* @__PURE__ */ u("div", { className: "mb-2 flex items-center justify-between px-1", children: [
        /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            "aria-label": ie(s).previousMonth,
            onClick: () => p((m) => ({ y: m.m === 0 ? m.y - 1 : m.y, m: m.m === 0 ? 11 : m.m - 1 })),
            className: "grid h-9 w-9 place-items-center rounded-full text-lg text-brand hover:bg-brand/10",
            children: "‹"
          }
        ),
        /* @__PURE__ */ o("p", { className: "font-bold", children: la(new Date(d.y, d.m, 1), s) }),
        /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            "aria-label": ie(s).nextMonth,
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
          const v = g !== null && m < g || b !== null && m > b, E = e === k(m), _ = m.getTime() === f.getTime();
          return /* @__PURE__ */ o(
            "button",
            {
              type: "button",
              disabled: v,
              onClick: () => {
                t(k(m)), c(!1);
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
  const { lang: a } = O(), r = Array.from({ length: 12 }, (p, h) => h + 1), s = ["00", "15", "30", "45"];
  V(() => {
    e || t(n);
  }, []);
  const i = Je(() => {
    if (!e) return { h: 9, m: "00", ampm: "AM" };
    const [p, h] = e.split(":");
    let g = parseInt(p);
    const b = g >= 12 ? "PM" : "AM";
    return g > 12 && (g -= 12), g === 0 && (g = 12), { h: g, m: h || "00", ampm: b };
  }, [e]), c = (p, h, g) => {
    let b = p;
    g === "PM" && p !== 12 && (b = p + 12), g === "AM" && p === 12 && (b = 0), t(`${String(b).padStart(2, "0")}:${h}`);
  }, d = "!w-[92px] shrink-0 !px-2.5 !justify-center text-center font-semibold";
  return /* @__PURE__ */ u("div", { className: "flex items-center gap-1.5", children: [
    /* @__PURE__ */ o(
      Rt,
      {
        value: String(i.h),
        ariaLabel: ie(a).hour,
        onChange: (p) => c(Number(p), i.m, i.ampm),
        options: r.map((p) => ({ value: String(p), label: String(p).padStart(2, "0") })),
        className: d
      }
    ),
    /* @__PURE__ */ o("span", { className: "text-lg font-bold opacity-50", children: ":" }),
    /* @__PURE__ */ o(
      Rt,
      {
        value: i.m,
        ariaLabel: ie(a).minute,
        onChange: (p) => c(i.h, p, i.ampm),
        options: s.map((p) => ({ value: p, label: p })),
        className: d
      }
    ),
    /* @__PURE__ */ o("div", { className: "flex overflow-hidden rounded-xl border ow-edge", children: ["AM", "PM"].map((p) => /* @__PURE__ */ o(
      "button",
      {
        type: "button",
        onClick: () => c(i.h, i.m, p),
        className: `min-w-[46px] px-3 py-2.5 text-xs font-bold transition ${i.ampm === p ? "bg-brand text-white" : "bg-ink/5 opacity-70 hover:bg-brand/10 dark:bg-white/10"}`,
        children: p
      },
      p
    )) })
  ] });
}
function Rt({ value: e, options: t, onChange: n, ariaLabel: a, className: r = "", triggerLabel: s, searchable: i }) {
  const { lang: c } = O(), d = K(null), p = K(null), h = () => {
    b(!1), x(""), d.current?.focus();
  }, [g, b] = N(!1), [f, x] = N("");
  V(() => {
    g && p.current?.querySelector("input,button:not([disabled])")?.focus();
  }, [g]);
  const k = t.find((w) => w.value === e), C = i && f ? t.filter((w) => (w.search ?? String(w.label ?? w.value)).toLowerCase().includes(f.toLowerCase())) : t;
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u(
      "button",
      {
        ref: d,
        type: "button",
        onClick: () => b(!0),
        "aria-label": a,
        "aria-haspopup": "dialog",
        "aria-expanded": g,
        className: `input flex items-center justify-between gap-1 text-left ${r}`,
        children: [
          /* @__PURE__ */ o("span", { className: "truncate", children: s ?? k?.label ?? e }),
          /* @__PURE__ */ o(mt, { className: "text-brand-deep dark:text-brand-light" })
        ]
      }
    ),
    g && /* @__PURE__ */ o(Jt, { label: a ?? ie(c).choose, onClose: h, children: /* @__PURE__ */ u("div", { ref: p, children: [
      a && /* @__PURE__ */ o("p", { className: "mb-2 px-1 font-bold", children: a }),
      i && /* @__PURE__ */ o(
        "input",
        {
          value: f,
          onChange: (w) => x(w.target.value),
          autoFocus: !0,
          placeholder: ie(c).search,
          "aria-label": ie(c).searchOptions,
          className: "input mb-2 w-full text-sm"
        }
      ),
      /* @__PURE__ */ u("div", { className: "max-h-[50svh] space-y-1 overflow-y-auto pr-1", children: [
        C.length === 0 && /* @__PURE__ */ o("p", { role: "status", className: "px-3 py-2.5 text-sm opacity-70", children: ie(c).empty }),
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
    const a = (i) => {
      Se = null, n(i);
    }, r = "__owlGmapsReady";
    e[r] = () => {
      if (delete e[r], e.google?.maps?.places) return t(e.google);
      e.google?.maps?.importLibrary ? e.google.maps.importLibrary("places").then(() => t(e.google), () => a(new Error("places-missing"))) : a(new Error("places-missing"));
    };
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${Xt}&libraries=places&loading=async&callback=${r}`, s.async = !0, s.onerror = () => a(new Error("maps-load-failed")), document.head.appendChild(s);
  }), Se);
}
const Ue = (e, ...t) => {
  for (const n of t) {
    const a = e.find((r) => r.types?.includes(n));
    if (a?.long_name) return a;
  }
  return null;
};
function ua(e, t = []) {
  const n = Ue(e, "country"), a = Ue(e, "locality", "postal_town", "administrative_area_level_3", "administrative_area_level_2"), r = ["street_address", "premise", "subpremise", "route", "street_number", "establishment", "point_of_interest", "intersection"];
  return {
    country: String(n?.short_name ?? "").toUpperCase(),
    countryName: String(n?.long_name ?? ""),
    region: String(Ue(e, "administrative_area_level_1")?.long_name ?? ""),
    city: String(a?.long_name ?? ""),
    neighbourhood: String(Ue(e, "neighborhood", "sublocality_level_1", "sublocality", "colloquial_area")?.long_name ?? ""),
    precise: t.some((s) => r.includes(s)) || e.some((s) => s.types?.some((i) => i === "route" || i === "street_number" || i === "premise"))
  };
}
async function pa(e) {
  try {
    const t = await Ve();
    return await new Promise((n) => new t.maps.Geocoder().geocode({ placeId: e }, (a, r) => {
      const s = r === "OK" ? a?.[0] : null;
      n(s ? ua(s.address_components ?? [], s.types ?? []) : null);
    }));
  } catch {
    return null;
  }
}
let Lt = !1;
function Ut({
  value: e,
  onChange: t,
  onSelect: n,
  onSelectParts: a,
  placeholder: r,
  className: s = "input",
  variant: i = "address",
  countries: c,
  bias: d,
  id: p,
  ariaLabel: h,
  disabled: g = !1,
  onCountry: b,
  onDetails: f
}) {
  const { lang: x } = O(), k = Vt(), C = K(0), [w, m] = N(-1);
  V(() => {
    g && (C.current++, _(!1));
  }, [g]);
  const [y, v] = N([]), [E, _] = N(!1), [M, L] = N(!1), [D, F] = N(null), I = K(null), A = K(null), R = K(null), j = K(null), T = K(null), H = () => {
    const S = R.current?.getBoundingClientRect();
    S && F({ left: S.left, top: S.bottom + 4, width: S.width });
  };
  V(() => {
    let S = !1;
    Ve().then((oe) => {
      S || (I.current = new oe.maps.places.AutocompleteService(), T.current = new oe.maps.places.AutocompleteSessionToken());
    }).catch(() => {
    });
    const q = (oe) => {
      const se = oe.target;
      !R.current?.contains(se) && !j.current?.contains(se) && _(!1);
    };
    return document.addEventListener("click", q), () => {
      S = !0, document.removeEventListener("click", q);
    };
  }, []), V(() => {
    if (!E) return;
    H();
    const S = () => H();
    return window.addEventListener("scroll", S, !0), window.addEventListener("resize", S), () => {
      window.removeEventListener("scroll", S, !0), window.removeEventListener("resize", S);
    };
  }, [E]);
  const P = async () => {
    const S = (d || "").trim();
    if (!S) return null;
    if (A.current?.for === S) return A.current.loc;
    try {
      const q = await Ve(), se = (await new Promise((ge) => new q.maps.Geocoder().geocode(
        { address: S, ...c?.length ? { componentRestrictions: { country: c[0] } } : {} },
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
      v([]), _(!1);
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
        ...c?.length ? { componentRestrictions: { country: c } } : {},
        /* 30km covers a metropolitan area — the Aburrá valley end to end — without excluding a
           suburb somebody would reasonably call part of the city. */
        ...se ? { locationBias: { center: se, radius: 3e4 } } : {}
      },
      (ge, de) => {
        if (q === C.current && (de !== "OK" && de !== "ZERO_RESULTS" && (Lt || (Lt = !0, console.error(
          `[shell] Google Places refused the request: ${de}. Address autocomplete is OFF across every product until this is fixed — check that billing is enabled on the Google Cloud project and that the Places API is on for key ${"…" + String(Xt).slice(-6)}. Typing an address by hand still works.`
        )), L(!0)), q === C.current)) {
          if (de !== "OK" || !ge?.length) {
            v([]), _(!1);
            return;
          }
          L(!1), v(ge.slice(0, 6).map(($) => ({
            id: $.place_id,
            text: $.description,
            main: $.structured_formatting?.main_text ?? $.description,
            secondary: $.structured_formatting?.secondary_text ?? ""
          }))), H(), _(!0);
        }
      }
    );
  }, z = (S) => {
    g || (C.current++, t(S.text), n?.(S.text), a?.({ name: S.main, address: S.secondary, full: S.text, placeId: S.id }), v([]), _(!1), (b || f) && S.id && pa(S.id).then((q) => {
      q && (q.country && b?.(q.country, q.countryName || q.country), f?.(q));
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
            E && (S.preventDefault(), S.stopPropagation()), C.current++, _(!1);
            return;
          }
          if (S.key === "Tab") {
            C.current++, _(!1);
            return;
          }
          !E || !y.length || (S.key === "ArrowDown" || S.key === "ArrowUp" ? (S.preventDefault(), m((q) => (q + (S.key === "ArrowDown" ? 1 : -1) + y.length) % y.length)) : S.key === "Enter" && w >= 0 ? (S.preventDefault(), z(y[w])) : S.key === "Tab" && _(!1));
        },
        className: s + " pr-9",
        value: e,
        placeholder: r,
        onChange: (S) => {
          t(S.target.value), B(S.target.value);
        },
        onFocus: () => {
          y.length > 0 && (H(), _(!0));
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
          C.current++, t(""), v([]), _(!1);
        },
        "aria-label": l(x, "Clear", "Borrar"),
        className: "ow-tap absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center",
        children: /* @__PURE__ */ o("span", { "aria-hidden": !0, className: "grid h-6 w-6 place-items-center rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ o(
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
          ref: j,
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
  const { userId: e } = Ze(), t = !1, n = Be(async () => {
    const { data: a, error: r } = await Z.rpc("is_platform_admin");
    return r ? (console.error("[useIsAdmin] check failed:", r.message), !1) : a === !0;
  }, [e, t], !!e && !t);
  return t || n === !0;
}
const ha = 2560, fa = 512, ga = 0.82, ba = 0.72, $t = "-t";
async function ya(e) {
  const t = await xa(e);
  if (!t) return null;
  const n = await va(), a = n ? "image/webp" : "image/jpeg", r = n ? "webp" : "jpg", s = await Ot(t, ha, ga, a), i = await Ot(t, fa, ba, a);
  return t.close?.(), s ? { display: s.size < e.size ? s : e, thumb: i, type: a, ext: r } : null;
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
    const n = URL.createObjectURL(e), a = new Image(), r = (s) => {
      URL.revokeObjectURL(n), t(s);
    };
    a.onload = () => {
      (a.decode ? a.decode().then(() => r(a)).catch(() => r(null)) : null) || r(a);
    }, a.onerror = () => r(null), a.src = n;
  });
}
async function Ot(e, t, n, a) {
  const r = e.width, s = e.height;
  if (!r || !s) return null;
  const i = Math.min(1, t / Math.max(r, s)), c = Math.max(1, Math.round(r * i)), d = Math.max(1, Math.round(s * i)), p = document.createElement("canvas");
  p.width = c, p.height = d;
  const h = p.getContext("2d");
  return !h || (h.imageSmoothingEnabled = !0, h.imageSmoothingQuality = "high", h.fillStyle = "#ffffff", h.fillRect(0, 0, c, d), h.drawImage(e, 0, 0, c, d), !Na(h, c, d)) ? null : await new Promise((g) => p.toBlob((b) => g(b), a, n));
}
function Na(e, t, n) {
  let r = null;
  try {
    for (let s = 0; s < 32; s++)
      for (let i = 0; i < 32; i++) {
        const c = Math.min(t - 1, Math.floor((i + 0.5) * t / 32)), d = Math.min(n - 1, Math.floor((s + 0.5) * n / 32)), p = e.getImageData(c, d, 1, 1).data, h = p[0] << 24 | p[1] << 16 | p[2] << 8 | p[3];
        if (r === null) r = h;
        else if (h !== r) return !0;
      }
  } catch {
    return !0;
  }
  return !1;
}
let Te = null;
async function va() {
  if (Te !== null) return Te;
  try {
    const e = document.createElement("canvas");
    e.width = 1, e.height = 1, Te = e.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    Te = !1;
  }
  return Te;
}
async function ka(e, t, n, a = {}) {
  const r = a.bucket ?? "media", s = (e.name.split(".").pop() ?? "").toLowerCase(), i = await Promise.race([
    ya(e).catch(() => null),
    new Promise((g) => setTimeout(() => g(null), 2e4))
  ]), c = i ? i.ext : s, p = `${`${t}/${n}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}.${c}`, { error: h } = await Z.storage.from(r).upload(p, i ? i.display : e, { upsert: !1, contentType: i ? i.type : e.type });
  if (h) return { error: h.message };
  if (i?.thumb && await Z.storage.from(r).upload(wa(p), i.thumb, { upsert: !1, contentType: i.type }), a.signedSeconds) {
    const { data: g, error: b } = await Z.storage.from(r).createSignedUrl(p, a.signedSeconds);
    return b || !g?.signedUrl ? { error: b?.message ?? "sign_failed" } : { url: g.signedUrl };
  }
  return { url: Z.storage.from(r).getPublicUrl(p).data.publicUrl };
}
const Z = On, Ze = $n, _a = 0.0599, Ca = Un;
async function X(e, t) {
  const { data: n, error: a } = await Z.rpc(e, t);
  if (a) throw a;
  return n;
}
const Ea = (e) => X("tour_public", { p_code: e }), Sa = (e, t) => X("tour_times", { p_code: e, p_day: t }), Ta = (e, t, n, a, r) => X("tour_book", { p_code: e, p_bus: t.bus_id, p_starts_at: t.starts_at, p_qty: n, p_pay: a, p_op: r }), Ma = (e) => X("tour_operator_save", { p: e }), Pa = (e) => X("tour_bus_save", { p: e }), Aa = (e) => X("tour_save", { p: e }), Ba = (e, t) => X("tour_schedule_save", { p_tour: e, p_rows: t }), Ia = (e) => X("tour_board_list", { p_departure: e }), Da = (e, t, n) => X("tour_board", { p_departure: e, p_registration: t, p_people: n }), Ra = (e, t) => X("tour_mark_paid", { p_registration: e, p_via: t });
async function _t() {
  const { data: e, error: t } = await Z.from("tour_buses").select("id, label, kind, seats, plate, operation_card, soat_until, inspection_until, insurance_until, active").eq("active", !0).order("label");
  if (t) throw t;
  return e ?? [];
}
async function Zt(e) {
  const { data: t, error: n } = await Z.from("tours").select("id, code, title, duration_min, turnaround_min, status, timezone").eq("id", e).maybeSingle();
  if (n) throw n;
  return t;
}
async function La() {
  const { data: e, error: t } = await Z.from("tours").select("id, code, title, duration_min, turnaround_min, status, timezone").order("created_at");
  if (t) throw t;
  return e ?? [];
}
async function Ua() {
  const { data: e, error: t } = await Z.from("tour_operators").select("status, review_note").maybeSingle();
  if (t) throw t;
  return e;
}
async function $a() {
  const { data: e, error: t } = await Z.from("tour_departures").select("id, tour_id, bus_id, starts_at, status").gt("starts_at", new Date(Date.now() - 216e5).toISOString()).order("starts_at").limit(60);
  if (t) throw t;
  return e ?? [];
}
const Oa = (e, t) => X("tour_set_status", { p_tour: e, p_status: t }), Fa = (e, t) => X("tour_cancel_departure", { p_tour: e.tour_id, p_bus: e.bus_id, p_starts_at: e.starts_at, p_reason: t }), ja = () => X("tour_list", {}), za = () => X("tour_my_bookings", {}), qa = (e) => X("tour_refund_quote", { p_registration: e }), Ya = (e) => X("tour_cancel_mine", { p_registration: e }), Ha = () => X("tour_operators_to_check", {}), Wa = (e, t, n) => X("tour_operator_review", { p_owner: e, p_status: t, p_note: n });
async function en(e) {
  const { data: t, error: n } = await Z.functions.invoke("tour-card", { body: e });
  if (n) {
    const a = await n.context?.json?.().catch(() => null);
    throw new Error(a?.error ?? "card_unavailable");
  }
  return t;
}
const Va = (e, t, n, a) => en({ action: "start", code: e, bus_id: t.bus_id, starts_at: t.starts_at, quantity: n, op: a }), Ga = (e) => en({ action: "check", registration_id: e });
async function Ka() {
  const { data: e, error: t } = await Z.from("tour_operators").select("legal_name, nit, rnt_number, rnt_valid_until, transport_mode, transport_company").maybeSingle();
  if (t) throw t;
  return e;
}
const tn = (e) => e === "co" ? "es-CO" : e, pe = (e, t) => `${new Intl.NumberFormat(t === "en" ? "en-US" : "es-CO", { maximumFractionDigits: 0 }).format(e)} ${l(t, "pesos", "pesos")}`, te = (e, t, n) => t === "USD" ? `${new Intl.NumberFormat(n === "en" ? "en-US" : "es-CO", { minimumFractionDigits: e % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(e / 100)} ${l(n, "dollars", "dólares")}` : pe(e, n), ne = (e, t, n) => new Date(e).toLocaleTimeString(tn(t), { hour: "numeric", minute: "2-digit", timeZone: n }).replace(/\s/g, " "), Ee = (e, t, n) => new Date(e).toLocaleDateString(tn(t), { weekday: "long", day: "numeric", month: "long", timeZone: n }), Ft = (e, t) => ne(new Date(Date.UTC(2026, 0, 1, 0, e)), t, "UTC");
function Ge(e, t, n = /* @__PURE__ */ new Date()) {
  const [a, r, s] = new Intl.DateTimeFormat("en-CA", { timeZone: t }).format(n).split("-").map(Number);
  return new Date(Date.UTC(a, r - 1, s + e)).toISOString().slice(0, 10);
}
const Ct = (e, t) => {
  const n = Math.floor(e / 60), a = e % 60;
  return [n ? `${n} ${n === 1 ? l(t, "hour", "hora") : l(t, "hours", "horas")}` : "", a ? `${a} min` : ""].filter(Boolean).join(" ");
};
function Y(e, t) {
  const n = String(e?.message ?? "");
  return n.includes("bus_overlap") ? l(t, "A bus would leave again before it is back. Add a bus or more time between trips.", "Un bus saldría otra vez antes de volver. Agregue un bus o deje más tiempo entre salidas.") : n.includes("too_many_holds") ? l(t, "You already have three bookings waiting for payment.", "Ya tiene tres reservas esperando el pago.") : n.includes("already_booked") ? l(t, "You already have a ticket for this departure.", "Ya tiene un tiquete para esta salida.") : n.includes("ticket_cancelled") ? l(t, "You cancelled this departure. Choose another time.", "Usted canceló esta salida. Elija otra hora.") : n.includes("departure_") ? l(t, "This departure is no longer on sale. Choose another time.", "Esta salida ya no está a la venta. Elija otra hora.") : n.includes("agreement_required") ? l(t, "Tick the box to go on.", "Marque la casilla para seguir.") : n.includes("card_unavailable") || n.includes("online_pay_off") ? l(t, "Card payment isn't open for this tour right now.", "El pago con tarjeta no está disponible para este tour en este momento.") : n.includes("no_schedule") ? l(t, "Add departure times first.", "Primero agregue las horas de salida.") : n.includes("tours_off") ? l(t, "Ticket sales are not open yet.", "La venta de tiquetes todavía no está abierta.") : n.includes("sheet_too_big") ? l(t, "That file is too big. Send one under 6 MB.", "Ese archivo pesa mucho. Envíe uno de menos de 6 MB.") : n.includes("sheet_type") ? l(t, "Send a photo, a PDF or a CSV file.", "Envíe una foto, un PDF o un archivo CSV.") : n.includes("sheet_limit") ? l(t, "Ten price sheets a day is the limit. Try again tomorrow.", "El límite es de diez listas por día. Intente mañana.") : n.includes("sheet_failed") ? l(t, "We couldn't read it. Try a sharper photo, or type the prices.", "No la pudimos leer. Pruebe con una foto más nítida o escriba los precios.") : n.includes("papers_not_approved") ? l(t, "Saved. It opens when One World has checked your papers.", "Guardado. Se abre cuando One World revise sus papeles.") : n.includes("no_prices") ? l(t, "Add a price first.", "Primero agregue un precio.") : n.includes("people_out_of_range") ? l(t, "That number of people doesn't fit this price.", "Ese número de personas no cabe en este precio.") : n.includes("time_invalid") ? l(t, "Choose a time at least one hour from now.", "Elija una hora con al menos una hora de anticipación.") : n.includes("too_many_requests") ? l(t, "You already have five requests waiting for an answer.", "Ya tiene cinco solicitudes esperando respuesta.") : n.includes("guide_closed") || n.includes("price_changed") ? l(t, "The company just changed its prices. Go back and look again.", "La empresa acaba de cambiar los precios. Vuelva y mire otra vez.") : n.includes("own_guide") ? l(t, "This is your own company.", "Esta es su propia empresa.") : n.includes("already_answered") ? l(t, "This request was already answered.", "Esta solicitud ya fue respondida.") : n.includes("owner_id_fkey") ? l(t, "Fill in the papers first.", "Primero llene los papeles.") : n.includes("tour_buses_size") ? l(t, "A van carries 8 to 12 people. A bus or chiva carries 13 or more.", "Una van lleva de 8 a 12 personas. Un bus o una chiva, 13 o más.") : n.includes("_check") || n.includes("invalid input") ? l(t, "Something is missing or not written correctly. Check each box.", "Falta algo o está mal escrito. Revise cada casilla.") : l(t, "That didn't go through. Try again.", "No se pudo. Intente otra vez.");
}
function J({ children: e, back: t }) {
  const { lang: n } = O();
  return /* @__PURE__ */ u("div", { className: "flex items-center gap-1", children: [
    t && /* @__PURE__ */ o("button", { type: "button", onClick: t, "aria-label": l(n, "Back", "Volver"), className: "ow-tap relative -top-1.5 grid h-11 w-8 shrink-0 place-items-center", children: /* @__PURE__ */ o("svg", { viewBox: "0 0 24 24", width: "24", height: "24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ o("path", { d: "m15 5-7 7 7 7" }) }) }),
    /* @__PURE__ */ o("div", { className: "min-w-0 flex-1", children: /* @__PURE__ */ o(Ca, { titlePriority: !0, children: e }) })
  ] });
}
const G = ({ children: e }) => e ? /* @__PURE__ */ o("p", { role: "alert", className: "mt-3 text-[13.5px] font-semibold text-red-700 dark:text-red-300", children: e }) : null;
function we({ on: e, onClick: t, children: n, tint: a, label: r }) {
  return /* @__PURE__ */ o(
    "button",
    {
      type: "button",
      "aria-pressed": e,
      "aria-label": r,
      onClick: t,
      style: e && a ? { background: a } : void 0,
      className: `ow-tap min-h-11 rounded-xl px-2.5 text-[14px] font-extrabold ${e ? `text-white ${a ? "" : "bg-ink dark:bg-white dark:!text-ink"}` : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
      children: n
    }
  );
}
function Q({ label: e, value: t, onChange: n, type: a = "text", placeholder: r, inputMode: s }) {
  return /* @__PURE__ */ u("label", { className: "block", children: [
    /* @__PURE__ */ o("span", { className: "block text-[13px] font-bold", children: e }),
    /* @__PURE__ */ o(
      "input",
      {
        type: a,
        inputMode: s,
        value: t,
        placeholder: r,
        onChange: (i) => n(i.target.value),
        className: "mt-1 h-11 w-full min-w-0 rounded-xl bg-ink/5 px-3 text-[15px] outline-none focus:ring-2 focus:ring-teal/50 dark:bg-white/10 [&::-webkit-calendar-picker-indicator]:hidden"
      }
    )
  ] });
}
const ye = "ow-tap grid min-h-11 place-items-center rounded-xl bg-ink/5 px-2 text-center text-[13.5px] font-extrabold dark:bg-white/10";
function Br() {
  const { lang: e } = O(), t = le(), n = ma(), [a, r] = N(0), [s, i] = N(""), [c, d] = N(!1), [p, h] = N(""), { data: g, error: b, loading: f } = fe(async () => {
    const [m, y, v, E] = await Promise.all([Ua(), La(), $a(), _t()]);
    return { papers: m, tours: y, trips: v, buses: E };
  }, [a]);
  async function x(m) {
    d(!0), i("");
    try {
      await m(), h(""), r((y) => y + 1);
    } catch (y) {
      i(Y(y, e));
    }
    d(!1);
  }
  if (f && !g) return /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" });
  const k = n && /* @__PURE__ */ o(ee, { to: "/rides/tours/check", className: "ow-tap mt-3 block min-h-11 py-2 text-center text-[14px] font-bold underline underline-offset-4", children: l(e, "Companies to check", "Empresas por revisar") });
  if (b || !g) return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours"), children: l(e, "My company", "Mi empresa") }),
    /* @__PURE__ */ o(G, { children: Y(b, e) }),
    /* @__PURE__ */ o("button", { type: "button", onClick: () => r((m) => m + 1), className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") })
  ] });
  if (!g.papers) return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours"), children: l(e, "My company", "Mi empresa") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ o("h2", { className: "text-[19px] font-extrabold leading-snug", style: { textWrap: "balance" }, children: l(e, "Fill your bus with one QR code", "Llene su bus con un solo código QR") }),
      /* @__PURE__ */ o("ul", { className: "mt-3 space-y-2.5 text-[15px] leading-snug", children: [
        l(e, "Chivas, tour buses and vans of 8 or more.", "Chivas, buses de turismo y vans de 8 puestos o más."),
        l(e, "You set the price, the route and the times.", "Usted pone el precio, la ruta y las horas."),
        l(e, "People scan, choose a time and get their ticket.", "La gente escanea, elige la hora y recibe su tiquete."),
        l(e, "When a bus is full, the next one is offered.", "Cuando un bus se llena, se ofrece el siguiente.")
      ].map((m) => /* @__PURE__ */ u("li", { className: "flex gap-2.5", children: [
        /* @__PURE__ */ o("span", { "aria-hidden": "true", className: "mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal" }),
        m
      ] }, m)) }),
      /* @__PURE__ */ o(ee, { to: "/rides/tours/new", className: "btn-primary mt-4 grid w-full place-items-center", children: l(e, "Set up my company", "Registrar mi empresa") })
    ] }),
    k
  ] });
  const C = g.papers.status === "approved" ? l(e, "Approved", "Aprobados") : g.papers.status === "submitted" ? l(e, "Being checked", "En revisión") : l(e, "Need a change", "Por corregir"), w = (m) => g.buses.find((y) => y.id === m.bus_id)?.label ?? "";
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours"), children: l(e, "My company", "Mi empresa") }),
    /* @__PURE__ */ o("div", { className: "mt-3 grid grid-cols-3 gap-2", children: [["/rides/tours/new?step=papers", l(e, "Papers", "Papeles"), C], ["/rides/tours/new?step=buses", l(e, "Buses", "Buses"), String(g.buses.length)], ["/rides/tours/prices", l(e, "Rates", "Tarifas"), l(e, "Whole bus", "Bus completo")]].map(([m, y, v]) => /* @__PURE__ */ o(ee, { to: m, className: "card ow-tap grid min-h-[60px] place-items-center !p-2 text-center text-[14px] font-extrabold", children: /* @__PURE__ */ u("span", { children: [
      y,
      /* @__PURE__ */ o("span", { className: "block text-[12px] font-bold opacity-65", children: v })
    ] }) }, m)) }),
    g.papers && g.papers.status !== "approved" && /* @__PURE__ */ o("p", { className: "card mt-3 !p-4 text-[14.5px] font-semibold", children: g.papers.status === "submitted" ? l(e, "We are checking your tourism registry number. Your tours go on sale after that.", "Estamos revisando su número de registro de turismo. Después de eso sus tours salen a la venta.") : U(e, "Your papers were not approved. {0}", "Sus papeles no fueron aprobados. {0}", [g.papers.review_note ?? ""]) }),
    /* @__PURE__ */ o(G, { children: s }),
    g.trips.length > 0 && /* @__PURE__ */ u(W, { children: [
      /* @__PURE__ */ o("h2", { className: "mt-5 text-[17px] font-extrabold", children: l(e, "Next trips with bookings", "Próximos viajes con reservas") }),
      /* @__PURE__ */ o("ul", { className: "mt-2 space-y-2", children: g.trips.map((m) => {
        const y = g.tours.find((E) => E.id === m.tour_id), v = y?.timezone ?? "America/Bogota";
        return /* @__PURE__ */ u("li", { className: "card !p-3", children: [
          /* @__PURE__ */ u("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ u(ee, { to: `/rides/tours/bus/${m.id}`, className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ u("b", { className: "block text-[15px]", children: [
                ne(m.starts_at, e, v),
                " · Bus ",
                w(m)
              ] }),
              /* @__PURE__ */ u("span", { className: "block text-[13px] opacity-65 first-letter:uppercase", children: [
                Ee(m.starts_at, e, v),
                " · ",
                y?.title
              ] })
            ] }),
            m.status === "cancelled" ? /* @__PURE__ */ o("span", { className: "text-[13.5px] font-bold text-red-700 dark:text-red-300", children: l(e, "Cancelled", "Cancelado") }) : /* @__PURE__ */ o("button", { type: "button", className: ye, onClick: () => h((E) => E === m.id ? "" : m.id), children: l(e, "Cancel", "Cancelar") })
          ] }),
          p === m.id && /* @__PURE__ */ u("div", { className: "mt-3", children: [
            /* @__PURE__ */ o("p", { className: "text-[13.5px]", children: l(e, "Everybody gets a full refund. If they paid you directly, you give it back. Why?", "A todos se les devuelve todo. Si le pagaron directo a usted, usted lo devuelve. ¿Por qué?") }),
            /* @__PURE__ */ o("div", { className: "mt-2 grid grid-cols-2 gap-2", children: [["weather", l(e, "Weather", "Clima")], ["mechanical", l(e, "Bus problem", "Falla del bus")], ["too_few", l(e, "Too few people", "Muy poca gente")], ["other", l(e, "Something else", "Otra cosa")]].map(([E, _]) => /* @__PURE__ */ o("button", { type: "button", disabled: c, className: ye, onClick: () => x(() => Fa(m, E)), children: _ }, E)) })
          ] })
        ] }, m.id);
      }) })
    ] }),
    g.tours.length > 0 && /* @__PURE__ */ o("ul", { className: "mt-5 space-y-3", children: g.tours.map((m) => /* @__PURE__ */ u("li", { className: "card !p-4", children: [
      /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ o("h2", { className: "min-w-0 text-[17px] font-extrabold", children: m.title }),
        /* @__PURE__ */ o("span", { className: `shrink-0 text-[13px] font-extrabold ${m.status === "live" ? "text-teal-deep dark:text-teal" : "opacity-60"}`, children: m.status === "live" ? l(e, "On sale", "A la venta") : m.status === "paused" ? l(e, "Paused", "En pausa") : l(e, "Not on sale", "Sin publicar") })
      ] }),
      /* @__PURE__ */ u("div", { className: "mt-3 grid grid-cols-3 gap-2", children: [
        /* @__PURE__ */ o(ee, { className: ye, to: `/rides/tours/${m.id}/times`, children: l(e, "Times", "Horas") }),
        /* @__PURE__ */ o(ee, { className: ye, to: `/rides/tours/${m.id}/qr`, children: "QR" }),
        /* @__PURE__ */ o(ee, { className: ye, to: `/rides/tour/${m.code}`, children: l(e, "Buyer page", "Página") })
      ] }),
      /* @__PURE__ */ o("button", { type: "button", disabled: c, onClick: () => x(() => Oa(m.id, m.status === "live" ? "paused" : "live")), className: `${m.status === "live" ? ye : "btn-primary"} mt-2 w-full`, children: m.status === "live" ? l(e, "Pause sales", "Pausar ventas") : l(e, "Put on sale", "Poner a la venta") })
    ] }, m.id)) }),
    /* @__PURE__ */ o(ee, { to: "/rides/tours/new?step=tour", className: "btn-primary mt-5 block w-full text-center", children: g.tours.length ? l(e, "Add a tour", "Agregar un tour") : l(e, "Create your first tour", "Cree su primer tour") }),
    k
  ] });
}
function Qa({ t: e, href: t }) {
  const { lang: n } = O(), a = /* @__PURE__ */ u(W, { children: [
    e.photo ? /* @__PURE__ */ o("img", { src: e.photo, alt: "", className: "aspect-[16/9] w-full object-cover" }) : /* @__PURE__ */ o("div", { "aria-hidden": !0, className: "grid aspect-[16/6] w-full place-items-center bg-gradient-to-br from-[#C4161C] via-[#E2711D] to-[#FFC20E] text-[26px] font-black text-white", children: e.title.split(" ")[0] }),
    /* @__PURE__ */ u("div", { className: "p-4", children: [
      /* @__PURE__ */ u("div", { className: "flex items-start justify-between gap-3", children: [
        /* @__PURE__ */ o("h2", { className: "min-w-0 text-[17px] font-extrabold leading-tight", children: e.title }),
        /* @__PURE__ */ o("b", { className: "shrink-0 whitespace-nowrap text-[15px]", children: te(e.price, e.currency, n) })
      ] }),
      /* @__PURE__ */ o("p", { className: "mt-1 text-[14px] opacity-75", children: e.route.join(" → ") }),
      /* @__PURE__ */ u("p", { className: "mt-1 text-[14px] opacity-75", children: [
        Ct(e.duration_min, n),
        " · ",
        e.operator
      ] }),
      /* @__PURE__ */ u("p", { className: "mt-2 text-[14.5px] font-bold text-teal-deep dark:text-teal", children: [
        l(n, "Next", "Próxima"),
        ": ",
        Ee(e.next.starts_at, n, e.timezone),
        ", ",
        ne(e.next.starts_at, n, e.timezone)
      ] })
    ] })
  ] }), r = "card ow-tap block overflow-hidden !p-0";
  return t ? /* @__PURE__ */ o("a", { href: t, className: r, children: a }) : /* @__PURE__ */ o(ee, { to: `/rides/tour/${e.code}`, className: r, children: a });
}
function Ir() {
  const { lang: e } = O(), t = le(), { data: n, error: a, loading: r } = fe(ja, []);
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides"), children: l(e, "Buses and tours", "Buses y tours") }),
    r ? /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : a ? /* @__PURE__ */ o(G, { children: Y(a, e) }) : n?.length ? /* @__PURE__ */ o("ul", { className: "mt-3 space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0", children: n.map((s) => /* @__PURE__ */ o("li", { children: /* @__PURE__ */ o(Qa, { t: s }) }, s.code)) }) : /* @__PURE__ */ o("p", { className: "card mt-3 !p-6 text-center text-[15px]", children: l(e, "No tours on sale yet.", "Todavía no hay tours a la venta.") }),
    /* @__PURE__ */ o("div", { className: "mt-5 grid grid-cols-2 gap-2", children: [["/rides/tours/bookings", l(e, "My tickets", "Mis tiquetes")], ["/rides/tours/mine", l(e, "I run tours", "Yo tengo tours")]].map(([s, i]) => /* @__PURE__ */ o(ee, { to: s, className: "ow-tap grid min-h-12 place-items-center rounded-2xl bg-ink/5 px-2 text-center text-[14px] font-extrabold dark:bg-white/10", children: i }, s)) })
  ] });
}
const Ye = "ow-tap grid min-h-11 w-full place-items-center rounded-xl bg-ink/5 px-3 text-[14px] font-extrabold dark:bg-white/10";
function Dr() {
  const { lang: e } = O(), t = le(), [n, a] = N(0), { data: r, error: s, loading: i } = fe(za, [n]);
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours"), children: l(e, "My tickets", "Mis tiquetes") }),
    i && !r ? /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : s ? /* @__PURE__ */ o(G, { children: Y(s, e) }) : r?.length ? /* @__PURE__ */ o("ul", { className: "mt-3 space-y-3", children: r.map((c) => /* @__PURE__ */ o("li", { children: /* @__PURE__ */ o(Ja, { b: c, again: () => a((d) => d + 1) }) }, c.registration_id)) }) : /* @__PURE__ */ u("p", { className: "card mt-3 !p-6 text-center text-[15px]", children: [
      l(e, "You have no tours booked.", "No tiene tours reservados."),
      " ",
      /* @__PURE__ */ o(ee, { className: "font-bold underline", to: "/rides/tours", children: l(e, "See tours", "Ver tours") })
    ] })
  ] });
}
function Ja({ b: e, again: t }) {
  const { lang: n } = O(), [a, r] = N(null), [s, i] = N(""), [c, d] = N(!1), p = async (b) => {
    d(!0), i("");
    try {
      await b();
    } catch (f) {
      i(Y(f, n));
    }
    d(!1);
  }, h = e.state === "cancelled" || e.cancelling, g = new Date(e.starts_at) > /* @__PURE__ */ new Date();
  return /* @__PURE__ */ u("section", { className: "card !p-4", children: [
    /* @__PURE__ */ o("h2", { className: "text-[17px] font-extrabold", children: e.title }),
    /* @__PURE__ */ o("p", { className: "text-[14px] first-letter:uppercase", children: Ee(e.starts_at, n, e.timezone) }),
    /* @__PURE__ */ u("p", { className: "text-[14.5px] font-bold", children: [
      ne(e.starts_at, n, e.timezone),
      " · Bus ",
      e.bus,
      " · ",
      U(n, e.quantity === 1 ? "{0} person" : "{0} people", e.quantity === 1 ? "{0} persona" : "{0} personas", [e.quantity])
    ] }),
    /* @__PURE__ */ o("p", { className: "text-[13.5px] opacity-70", children: e.meeting_point }),
    /* @__PURE__ */ o("p", { className: "mt-1 text-[15px] font-extrabold", children: te(e.total + e.fee, e.currency, n) }),
    h ? /* @__PURE__ */ o("p", { className: "mt-2 text-[14px] font-bold text-red-700 dark:text-red-300", children: e.refund ? e.pay_mode === "direct" ? U(n, "Cancelled. Ask {0} for your {1} back: you paid the company directly.", "Cancelado. Pídale a {0} sus {1}: usted le pagó directo a la empresa.", [e.operator, te(e.refund, e.currency, n)]) : U(n, "Cancelled. {0} goes back to you.", "Cancelado. Se le devuelven {0}.", [te(e.refund, e.currency, n)]) : l(n, "Cancelled", "Cancelado") }) : /* @__PURE__ */ u(W, { children: [
      e.state === "held" && /* @__PURE__ */ u("p", { className: "mt-2 rounded-xl bg-amber-500/15 p-3 text-[13.5px] font-semibold", children: [
        U(n, "Not paid yet. We hold the seats until {0}.", "Sin pagar. Le guardamos los puestos hasta las {0}.", [ne(e.hold_until, n, e.timezone)]),
        e.pay_note ? ` ${e.pay_note}` : ""
      ] }),
      e.ticket_token && /* @__PURE__ */ o("a", { href: `/events/gt/${e.ticket_token}`, className: "btn-primary mt-3 block w-full text-center", children: l(n, "Open my ticket", "Abrir mi tiquete") }),
      g && (a == null ? /* @__PURE__ */ o("button", { type: "button", disabled: c, className: `${Ye} mt-2`, onClick: () => p(async () => r(e.state === "held" ? 0 : (await qa(e.registration_id))?.refund ?? 0)), children: l(n, "Cancel", "Cancelar") }) : /* @__PURE__ */ u("div", { className: "mt-3", children: [
        /* @__PURE__ */ o("p", { className: "text-[14px]", children: e.state === "held" ? l(n, "Give the seats back?", "¿Liberar los puestos?") : a > 0 ? e.pay_mode === "direct" ? U(n, "The company owes you {0} back.", "La empresa le debe devolver {0}.", [te(a, e.currency, n)]) : U(n, "You get {0} back.", "Le devolvemos {0}.", [te(a, e.currency, n)]) : l(n, "It is too late for a refund. You get nothing back.", "Ya no hay devolución. No recibe nada de vuelta.") }),
        /* @__PURE__ */ u("div", { className: "mt-2 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ o("button", { type: "button", className: Ye, onClick: () => r(null), children: l(n, "Keep it", "Conservar") }),
          /* @__PURE__ */ o("button", { type: "button", disabled: c, className: Ye, onClick: () => p(async () => {
            await Ya(e.registration_id), t();
          }), children: l(n, "Yes, cancel", "Sí, cancelar") })
        ] })
      ] }))
    ] }),
    /* @__PURE__ */ o(G, { children: s })
  ] });
}
function Rr() {
  const { lang: e } = O(), { registration: t = "" } = Ce(), [n, a] = N(null), [r, s] = N("");
  return V(() => {
    let i = !0;
    return (async () => {
      for (let c = 0; c < 6 && i; c++) {
        try {
          const d = await Ga(t);
          if (!i || (a(d), s(""), d.state !== "waiting")) return;
        } catch (d) {
          i && s(Y(d, e));
        }
        await new Promise((d) => setTimeout(d, 2500));
      }
    })(), () => {
      i = !1;
    };
  }, [t]), /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { children: n?.state === "confirmed" ? l(e, "Paid", "Pagado") : l(e, "Your payment", "Su pago") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-5 text-[15px]", children: [
      n?.state === "confirmed" && n.booking?.ticket_token ? /* @__PURE__ */ u(W, { children: [
        /* @__PURE__ */ o("p", { className: "font-bold", children: l(e, "Your ticket is ready.", "Su tiquete está listo.") }),
        /* @__PURE__ */ o("a", { href: `/events/gt/${n.booking.ticket_token}`, className: "btn-primary mt-3 block w-full text-center", children: l(e, "Open my ticket", "Abrir mi tiquete") })
      ] }) : n?.state === "refunded" ? /* @__PURE__ */ o("p", { children: l(e, "The seats were gone when the payment arrived, so we sent the full amount back to your card.", "Cuando llegó el pago ya no había puestos, así que devolvimos todo a su tarjeta.") }) : n?.state === "expired" ? /* @__PURE__ */ o("p", { children: l(e, "The payment was not finished and nothing was charged.", "El pago no se terminó y no se cobró nada.") }) : /* @__PURE__ */ o("p", { children: l(e, "Not paid yet. If you did pay, your ticket will appear in My tickets within five minutes.", "Todavía sin pagar. Si ya pagó, su tiquete aparece en Mis tiquetes en menos de cinco minutos.") }),
      /* @__PURE__ */ o(G, { children: r }),
      /* @__PURE__ */ o(ee, { to: "/rides/tours/bookings", className: `${Ye} mt-3`, children: l(e, "My tickets", "Mis tiquetes") })
    ] })
  ] });
}
function Lr() {
  const { lang: e } = O(), t = le(), [n, a] = N(0), [r, s] = N(""), [i, c] = N(""), [d, p] = N(!1), { data: h, error: g } = fe(Ha, [n]), b = async (f, x) => {
    p(!0), c("");
    try {
      await Wa(f, x, r || null), s(""), a((k) => k + 1);
    } catch (k) {
      c(Y(k, e));
    }
    p(!1);
  };
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours/mine"), children: l(e, "Companies to check", "Empresas por revisar") }),
    /* @__PURE__ */ u("p", { className: "mt-2 text-[14px]", children: [
      l(e, "Look up the number. It must be active and belong to the same NIT.", "Busque el número. Debe estar activo y ser del mismo NIT."),
      " ",
      /* @__PURE__ */ o("a", { className: "font-bold underline", href: "https://www.mincit.gov.co/minturismo/analisis-sectorial-y-promocion/registro-nacional-de-turismo", target: "_blank", rel: "noopener noreferrer", children: l(e, "Tourism registry", "Registro de turismo") })
    ] }),
    /* @__PURE__ */ o(G, { children: i || (g ? Y(g, e) : "") }),
    /* @__PURE__ */ o("ul", { className: "mt-3 space-y-3", children: (h ?? []).map((f) => /* @__PURE__ */ u("li", { className: "card !p-4 text-[14.5px]", children: [
      /* @__PURE__ */ o("b", { className: "block text-[17px]", children: f.legal_name }),
      /* @__PURE__ */ u("p", { children: [
        "NIT ",
        f.nit
      ] }),
      /* @__PURE__ */ u("p", { children: [
        "RNT ",
        f.rnt_number,
        ", ",
        l(e, "until", "hasta"),
        " ",
        f.rnt_valid_until
      ] }),
      /* @__PURE__ */ o("p", { children: f.transport_mode === "own" ? l(e, "Own buses", "Buses propios") : f.transport_company }),
      /* @__PURE__ */ u("p", { className: "opacity-65", children: [
        l(e, "Terms accepted", "Términos aceptados"),
        " ",
        f.agreed_at.slice(0, 10)
      ] }),
      f.status === "submitted" ? /* @__PURE__ */ u("div", { className: "mt-3 space-y-2", children: [
        /* @__PURE__ */ o(Q, { label: l(e, "Reason, if you decline", "Motivo, si rechaza"), value: r, onChange: s }),
        /* @__PURE__ */ u("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ o("button", { type: "button", disabled: d, onClick: () => b(f.owner_id, "rejected"), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Decline", "Rechazar") }),
          /* @__PURE__ */ o("button", { type: "button", disabled: d, onClick: () => b(f.owner_id, "approved"), className: "btn-primary", children: l(e, "Approve", "Aprobar") })
        ] })
      ] }) : /* @__PURE__ */ o("p", { className: "mt-1 font-extrabold", children: f.status === "approved" ? l(e, "Approved", "Aprobada") : f.status === "rejected" ? l(e, "Declined", "Rechazada") : l(e, "Suspended", "Suspendida") })
    ] }, f.owner_id)) })
  ] });
}
function nn(e, t, n, a, r = _a) {
  const s = n != null && a != null && t >= n ? a : 0, i = Math.round(e * t * (100 - s) / 100);
  return { percent: s, total: i, saved: e * t - i, fee: Math.round(i * r) };
}
function Ur() {
  const { lang: e } = O(), { code: t = "" } = Ce(), { data: n, loading: a, error: r } = fe(() => Ea(t), [t]);
  return a ? /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : r || !n ? /* @__PURE__ */ o("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: r ? Y(r, e) : l(e, "This tour is not on sale right now.", "Este tour no está a la venta en este momento.") }) : /* @__PURE__ */ o(Xa, { tour: n });
}
function Xa({ tour: e }) {
  const { lang: t } = O(), { userId: n } = Ze(), a = e.timezone, [r, s] = N(() => Ge(0, a)), [i, c] = N(null), [d, p] = N(null), [h, g] = N(2), [b, f] = N(!1), [x, k] = N(""), [C, w] = N(null), [m, y] = N(null), v = K(""), E = K(0);
  async function _(T) {
    const H = ++E.current;
    try {
      const P = await Sa(e.code, T);
      H === E.current && c(P ?? []);
    } catch (P) {
      H === E.current && (c([]), k(Y(P, t)));
    }
  }
  V(() => {
    c(null), k(""), _(r);
  }, [r]), V(() => {
    v.current = crypto.randomUUID(), w(null), k("");
  }, [d?.bus_id, d?.starts_at, h]);
  const M = nn(e.price, h, e.group_min, e.group_percent), L = e.card_on, D = i?.find((T) => T.bus_id === d?.bus_id && T.starts_at === d?.starts_at) ?? null, F = !!D && D.seats_left < h, I = F ? i.find((T) => T.seats_left >= h && T.starts_at > D.starts_at) ?? null : null;
  async function A() {
    if (d) {
      if (!n) {
        window.location.assign(`/signin?next=${encodeURIComponent(window.location.pathname + window.location.hash)}`);
        return;
      }
      f(!0), k("");
      try {
        const T = L ? await Va(e.code, d, h, v.current) : await Ta(e.code, d, h, "direct", v.current);
        if ("url" in T && T.url) {
          window.location.assign(String(T.url));
          return;
        }
        T.ok ? y(T) : (w(T), _(r));
      } catch (T) {
        k(Y(T, t));
      }
      f(!1);
    }
  }
  if (m) return /* @__PURE__ */ o(Za, { tour: e, r: m });
  const R = C?.ok === !1 && C.reason === "full" ? C.next : I ? { bus_id: I.bus_id, bus: I.bus_label, starts_at: I.starts_at, seats_left: I.seats_left } : null, j = F || !!C;
  return /* @__PURE__ */ u("div", { className: "pb-44", children: [
    e.photos[0] && /* @__PURE__ */ o("img", { src: e.photos[0], alt: "", className: "mt-2 aspect-[16/9] w-full rounded-2xl object-cover" }),
    /* @__PURE__ */ o(J, { children: e.title }),
    /* @__PURE__ */ u("p", { className: "mt-1 text-[14px] opacity-75", children: [
      Ct(e.duration_min, t),
      " · ",
      U(t, "up to {0} people", "hasta {0} personas", [e.max_people])
    ] }),
    /* @__PURE__ */ o("p", { className: "mt-1 text-[14px] leading-snug", children: e.route.join(" → ") }),
    /* @__PURE__ */ u("a", { href: `/rides/p/${e.operator.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ u("span", { className: "min-w-0", children: [
        /* @__PURE__ */ o("b", { className: "block", children: e.operator.name }),
        /* @__PURE__ */ u("span", { className: "opacity-65", children: [
          l(t, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
          " ",
          e.operator.rnt
        ] })
      ] }),
      /* @__PURE__ */ u("span", { className: "shrink-0 font-bold", children: [
        l(t, "Passport and reviews", "Pasaporte y reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ u("section", { className: "card mt-4 !p-4", children: [
      /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ o("span", { className: "text-[15px] font-extrabold", children: l(t, "How many people?", "¿Cuántas personas?") }),
        /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: h, min: 1, max: e.max_people, coarse: 5, onChange: (T) => g(T ?? 1) }) })
      ] }),
      e.group_min != null && /* @__PURE__ */ o("p", { className: "mt-2 text-[13.5px] font-semibold text-teal-deep dark:text-teal", children: M.percent ? U(t, "Group price: you save {0}", "Precio de grupo: ahorra {0}", [te(M.saved, e.currency, t)]) : U(t, "{0} or more in one payment: {1} percent less", "{0} o más en un solo pago: {1} por ciento menos", [e.group_min, e.group_percent ?? 0]) })
    ] }),
    /* @__PURE__ */ o("div", { className: "-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1", role: "group", "aria-label": l(t, "Day", "Día"), children: Array.from({ length: 14 }, (T, H) => Ge(H, a)).map((T, H) => {
      const P = /* @__PURE__ */ new Date(`${T}T12:00:00Z`), B = T === r;
      return /* @__PURE__ */ u("button", { type: "button", "aria-pressed": B, onClick: () => {
        s(T), p(null);
      }, className: `ow-tap min-h-[58px] min-w-[58px] shrink-0 rounded-2xl px-2 text-center ${B ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`, children: [
        /* @__PURE__ */ o("span", { className: "block text-[12px] font-bold opacity-75", children: H === 0 ? l(t, "Today", "Hoy") : P.toLocaleDateString(t === "co" ? "es-CO" : t, { weekday: "short", timeZone: "UTC" }) }),
        /* @__PURE__ */ o("span", { className: "block text-[18px] font-extrabold leading-tight", children: P.getUTCDate() })
      ] }, T);
    }) }),
    /* @__PURE__ */ o("div", { className: "mt-3 grid grid-cols-3 gap-2", "aria-busy": !i, children: (i ?? []).map((T) => {
      const H = d?.bus_id === T.bus_id && d.starts_at === T.starts_at, P = T.seats_left === 0;
      return /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          "aria-pressed": H,
          onClick: () => p({ bus_id: T.bus_id, starts_at: T.starts_at }),
          className: `ow-tap min-h-[60px] rounded-2xl px-1 text-center ${H ? "bg-teal-deep text-white" : "card !rounded-2xl"} ${P && !H ? "opacity-50" : ""}`,
          children: [
            /* @__PURE__ */ o("span", { className: "block whitespace-nowrap text-[14.5px] font-extrabold", children: ne(T.starts_at, t, a) }),
            /* @__PURE__ */ o("span", { className: "block text-[12px] opacity-80", children: P ? l(t, "Full", "Lleno") : U(t, T.seats_left === 1 ? "{0} seat" : "{0} seats", T.seats_left === 1 ? "{0} puesto" : "{0} puestos", [T.seats_left]) })
          ]
        },
        T.bus_id + T.starts_at
      );
    }) }),
    i?.length === 0 && !x && /* @__PURE__ */ o("p", { className: "mt-2 text-[14px] opacity-70", children: l(t, "No departures this day. Choose another day.", "No hay salidas este día. Elija otro día.") }),
    /* @__PURE__ */ o("p", { className: "mt-3 text-[13px] leading-snug opacity-70", children: U(t, "Free cancellation up to {0} hours before. If the operator cancels, you get everything back.", "Cancele gratis hasta {0} horas antes. Si el operador cancela, le devuelven todo.", [e.free_cancel_hours]) }),
    /* @__PURE__ */ o(G, { children: x }),
    /* @__PURE__ */ u("div", { className: "fixed inset-x-0 bottom-[calc(114px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-xl px-3 lg:static lg:mt-4 lg:px-0", children: [
      j && /* @__PURE__ */ o("div", { role: "status", className: "card mb-2 !border-0 !bg-[#FDF1DC] !bg-none !p-3.5 text-[14px] shadow-lg dark:!bg-[#3A2A10]", children: C?.reason === "group_too_big" ? /* @__PURE__ */ o("p", { children: U(t, "The biggest bus takes {0} people. Split your group in two bookings.", "El bus más grande lleva {0} personas. Divida su grupo en dos reservas.", [C.max]) }) : R ? /* @__PURE__ */ u(W, { children: [
        /* @__PURE__ */ o("p", { className: "font-bold", children: l(t, "That one is full for your group.", "Esa salida no tiene cupo para su grupo.") }),
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "ow-tap mt-2 flex min-h-11 w-full items-center justify-between rounded-xl bg-teal-deep px-3.5 font-extrabold text-white",
            onClick: () => {
              const T = new Intl.DateTimeFormat("en-CA", { timeZone: a }).format(new Date(R.starts_at));
              T !== r && s(T), p({ bus_id: R.bus_id, starts_at: R.starts_at });
            },
            children: [
              /* @__PURE__ */ u("span", { children: [
                l(t, "Next", "Siguiente"),
                ": ",
                ne(R.starts_at, t, a)
              ] }),
              /* @__PURE__ */ o("span", { className: "text-[13px] opacity-90", children: U(t, "{0} seats", "{0} puestos", [R.seats_left]) })
            ]
          }
        )
      ] }) : /* @__PURE__ */ o("p", { children: l(t, "Full. Choose another day.", "Lleno. Elija otro día.") }) }),
      /* @__PURE__ */ u("div", { className: "card flex items-center gap-3 !bg-white !bg-none !p-3 shadow-lg dark:!bg-[#1E2026]", children: [
        /* @__PURE__ */ u("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ o("p", { className: "whitespace-nowrap text-[15px] font-extrabold tracking-tight", children: te(M.total + (L ? M.fee : 0), e.currency, t) }),
          /* @__PURE__ */ o("p", { className: "text-[12px] opacity-65", children: L ? U(t, "with {0} service fee", "con {0} de servicio", [te(M.fee, e.currency, t)]) : l(t, "you pay the operator", "le paga al operador") })
        ] }),
        /* @__PURE__ */ o("button", { type: "button", disabled: !d || b || F, onClick: A, className: "btn-primary min-h-12 shrink-0 !px-4 !text-[14.5px] disabled:opacity-40", children: d ? L ? l(t, "Pay by card", "Pagar con tarjeta") : l(t, "Reserve", "Reservar") : l(t, "Choose a time", "Elija la hora") })
      ] })
    ] })
  ] });
}
function Za({ tour: e, r: t }) {
  const { lang: n } = O(), a = e.timezone;
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { children: t.ticket_token ? l(n, "Your ticket", "Su tiquete") : l(n, "Seats reserved", "Puestos reservados") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ o("h2", { className: "text-[18px] font-extrabold", children: e.title }),
      /* @__PURE__ */ o("p", { className: "mt-1 text-[15px] first-letter:uppercase", children: Ee(t.starts_at, n, a) }),
      /* @__PURE__ */ u("p", { className: "text-[15px] font-bold", children: [
        ne(t.starts_at, n, a),
        " · Bus ",
        t.bus,
        " · ",
        U(n, t.quantity === 1 ? "{0} person" : "{0} people", t.quantity === 1 ? "{0} persona" : "{0} personas", [t.quantity])
      ] }),
      /* @__PURE__ */ o("p", { className: "mt-2 text-[14px] opacity-75", children: e.meeting_point }),
      /* @__PURE__ */ o("p", { className: "mt-3 text-[20px] font-extrabold", children: te(t.total + t.fee, t.currency, n) }),
      t.ticket_token ? /* @__PURE__ */ o("a", { href: `/events/gt/${t.ticket_token}`, className: "btn-primary mt-4 block w-full text-center", children: l(n, "Open my ticket", "Abrir mi tiquete") }) : /* @__PURE__ */ u(W, { children: [
        /* @__PURE__ */ o("p", { className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[14px] font-semibold", children: U(n, "Pay the operator before {0} or the seats go back on sale.", "Páguele al operador antes de las {0} o los puestos vuelven a la venta.", [ne(t.hold_until, n, a)]) }),
        t.pay_note && /* @__PURE__ */ u("p", { className: "mt-3 text-[15px]", children: [
          /* @__PURE__ */ u("b", { children: [
            l(n, "How to pay", "Cómo pagar"),
            ":"
          ] }),
          " ",
          t.pay_note
        ] }),
        /* @__PURE__ */ o("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(n, "Your ticket with its QR arrives by email when the operator confirms the payment.", "Su tiquete con el QR le llega al correo cuando el operador confirme el pago.") })
      ] })
    ] })
  ] });
}
const an = (e, t) => e.basis === "person" ? e.price_cop * t : e.price_cop, on = (e, t, n) => Math.max(e.min_cop, Math.ceil(Math.round((e.start_cop + e.km_cop * t + e.hour_cop * n) * 100) / 1e5) * 1e3), rn = (e, t) => Math.ceil(e / Math.max(1, t)), eo = (e) => Math.round(e * 10) / 10, to = (e) => Math.max(0.5, Math.ceil(e * 2) / 2), $e = (e, t) => t >= e.min_people && t <= e.max_people;
async function me(e, t = {}) {
  const { data: n, error: a } = await Z.rpc(e, t);
  if (a) throw a;
  return n;
}
const no = () => me("tour_guide_mine"), ao = (e) => me("tour_guide_save", { p: e }), jt = (e) => me("tour_guide_set_status", { p_status: e }), oo = (e) => me("tour_guide_public", { p_code: e }), ro = (e, t, n, a) => me("tour_hire_request", { p_code: e, p: t, p_seen: n, p_op: a }), sn = (e) => me("tour_hire_list", { p_side: e }), so = (e, t) => me("tour_hire_answer", { p_id: e, p_yes: t }), io = (e) => me("tour_hire_cancel", { p_id: e });
async function lo(e) {
  if (e.size > 6e6) throw new Error("sheet_too_big");
  const t = e.type || (/\.csv$/i.test(e.name) ? "text/csv" : "");
  if (!/^(image\/(jpeg|png|webp)|application\/pdf|text\/(csv|plain))$/.test(t)) throw new Error("sheet_type");
  const n = new Uint8Array(await e.arrayBuffer());
  let a = "";
  for (let i = 0; i < n.length; i += 32768) a += String.fromCharCode(...n.subarray(i, i + 32768));
  const { data: r, error: s } = await Z.functions.invoke("tour-price-read", { body: { type: t, data: btoa(a) } });
  if (s || !r?.ok) throw new Error(r?.error ?? s?.context?.status === 429 ? "sheet_limit" : "sheet_failed");
  return { options: r.options ?? [], unread: r.unread ?? [] };
}
const Me = /* @__PURE__ */ new Map(), co = (e, t, n) => [e, ...t, n].join(" → ");
function uo(e, t, n, a) {
  const r = e?.label?.trim() ?? "", s = n?.label?.trim() ?? "", i = t.map((g) => g.label?.trim()).filter(Boolean), c = Math.max(Date.now() + 6e4, 0), d = r && s ? `${co(r, i, s)}@${Math.round(c / 9e5)}` : "", [p, h] = N(() => d ? Me.get(d) : null);
  return V(() => {
    if (!d) {
      h(null);
      return;
    }
    if (Me.has(d)) {
      h(Me.get(d));
      return;
    }
    let g = !0;
    return h(void 0), Ve().then((b) => new b.maps.DirectionsService().route({
      origin: r,
      destination: s,
      travelMode: b.maps.TravelMode.DRIVING,
      waypoints: i.map((f) => ({ location: f, stopover: !0 })),
      drivingOptions: { departureTime: new Date(c), trafficModel: "bestguess" }
    })).then((b) => {
      const f = b?.routes?.[0]?.legs ?? [], x = f.reduce((w, m) => w + (m.distance?.value ?? 0), 0), k = f.reduce((w, m) => w + ((m.duration_in_traffic ?? m.duration)?.value ?? 0), 0), C = x > 0 ? { km: x / 1e3, minutes: Math.round(k / 60) } : null;
      Me.set(d, C), g && h(C);
    }).catch(() => {
      Me.set(d, null), g && h(null);
    }), () => {
      g = !1;
    };
  }, [d]), p;
}
const po = (e) => `https://app.oneworldlabs.ai/rides/hire/${e}`, mo = (e) => Number(e.replace(/\D/g, "")) || 0, ho = (e) => e ? new Intl.NumberFormat("es-CO").format(e) : "", ft = (e) => e === "van" ? 12 : 100, fo = { title: "", note: null, kind: "bus", basis: "total", price_cop: 0, min_people: 1, max_people: 40, hours: null }, go = (e) => e.title.trim().length < 2 || e.price_cop < 1e3 || e.max_people < e.min_people || e.max_people > ft(e.kind);
function $r() {
  const { lang: e } = O(), t = le(), [n, a] = N(void 0), [r, s] = N(Gt()[0].get("tab") === "asks" ? "asks" : "list"), [i, c] = N(""), [d, p] = N([]), [h, g] = N([]), [b, f] = N(null), [x, k] = N([]), [C, w] = N(0), [m, y] = N(""), [v, E] = N(""), [_, M] = N(!1), L = K(null), D = (P) => {
    a(P), P && (c(P.note ?? ""), p(P.options), g(P.rates));
  }, F = () => {
    E(""), no().then(D).catch((P) => {
      E(Y(P, e));
    });
  };
  V(F, []);
  const I = () => {
    M(!1), E("");
  }, A = (P, B) => {
    I(), p((z) => z.map((S, q) => q === P ? { ...S, ...B } : S));
  };
  if (n === void 0) return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    v ? /* @__PURE__ */ u(W, { children: [
      /* @__PURE__ */ o(G, { children: v }),
      /* @__PURE__ */ o("button", { type: "button", onClick: F, className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") })
    ] }) : /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })
  ] });
  if (n === null) return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    /* @__PURE__ */ o("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "First your company papers, then your prices.", "Primero los papeles de su empresa, después sus precios.") }),
    /* @__PURE__ */ o("button", { type: "button", onClick: () => t("/rides/tours/new"), className: "btn-primary mt-3 w-full", children: l(e, "Add papers", "Agregar papeles") })
  ] });
  async function R(P) {
    if (P) {
      y("read"), I(), k([]);
      try {
        const B = await lo(P);
        p((z) => [...B.options, ...z]), w(B.options.length), k(B.unread), B.options.length || E(Y(new Error("sheet_failed"), e));
      } catch (B) {
        E(Y(B, e));
      }
      y("");
    }
  }
  async function j(P) {
    const B = d.findIndex(go);
    if (B >= 0) {
      s("list"), f(B), E(U(e, "Finish price {0}: name, price and people.", "Complete el precio {0}: nombre, precio y personas.", [B + 1]));
      return;
    }
    if (h.some((z) => z.min_cop < 1e3 || !z.km_cop && !z.hour_cop)) {
      s("distance"), E(l(e, "Add a lowest price, and a price per kilometer or per hour.", "Agregue un precio mínimo y un precio por kilómetro o por hora."));
      return;
    }
    y("save"), E("");
    try {
      D(await ao({ note: i, rates: h, options: d })), w(0), k([]), f(null), M(!0), P && (await jt("live"), a((z) => z && { ...z, status: "live" }));
    } catch (z) {
      E(Y(z, e));
    }
    y("");
  }
  const T = n.status === "live", H = !d.length && !h.length;
  return /* @__PURE__ */ u("div", { className: "pb-40", children: [
    /* @__PURE__ */ o(J, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    /* @__PURE__ */ o("div", { className: "mt-2", children: /* @__PURE__ */ o(Xe, { value: r, onChange: (P) => s(P), options: [{ value: "list", label: l(e, "Price list", "Lista") }, { value: "distance", label: l(e, "Distance", "Distancia") }, { value: "asks", label: l(e, "Requests", "Solicitudes") }] }) }),
    r === "asks" ? /* @__PURE__ */ o(wo, {}) : /* @__PURE__ */ u(W, { children: [
      r === "list" ? /* @__PURE__ */ u(W, { children: [
        /* @__PURE__ */ o("input", { ref: L, type: "file", accept: "image/jpeg,image/png,image/webp,application/pdf,text/csv", className: "hidden", onChange: (P) => {
          R(P.target.files?.[0]), P.target.value = "";
        } }),
        /* @__PURE__ */ u("button", { type: "button", disabled: !!m, onClick: () => L.current?.click(), className: "ow-tap card mt-3 flex w-full items-center gap-3 !p-4 text-left disabled:opacity-60", children: [
          /* @__PURE__ */ o("span", { className: "grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink/5 dark:bg-white/10", children: /* @__PURE__ */ o("svg", { width: "22", height: "22", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ o("path", { d: "M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" }) }) }),
          /* @__PURE__ */ u("span", { className: "min-w-0", children: [
            /* @__PURE__ */ o("b", { className: "block text-[15.5px]", children: m === "read" ? l(e, "Reading your price sheet…", "Leyendo su lista de precios…") : l(e, "Upload your price sheet", "Suba su lista de precios") }),
            /* @__PURE__ */ o("span", { className: "block text-[13.5px] opacity-70", children: l(e, "A photo or PDF. We fill it in, you check it.", "Una foto o un PDF. Llenamos la lista y usted la revisa.") })
          ] })
        ] }),
        C > 0 && /* @__PURE__ */ o("p", { role: "status", className: "mt-3 rounded-xl px-3 py-2.5 text-[14px] font-bold", style: { background: "#FDF3D7", color: "#6B4A00" }, children: C === 1 ? l(e, "Check the first price, then save.", "Revise el primer precio y guarde.") : U(e, "Check the first {0} prices, then save.", "Revise los primeros {0} precios y guarde.", [C]) }),
        x.length > 0 && /* @__PURE__ */ u("p", { className: "mt-2 text-[13.5px]", children: [
          /* @__PURE__ */ o("b", { children: l(e, "We couldn't read:", "No pudimos leer:") }),
          " ",
          x.join(" · ")
        ] }),
        d.map((P, B) => b === B ? /* @__PURE__ */ o(bo, { o: P, put: (z) => A(B, z), close: () => f(null), remove: () => {
          I(), f(null), p((z) => z.filter((S, q) => q !== B));
        } }, B) : /* @__PURE__ */ o("button", { type: "button", onClick: () => f(B), className: "ow-tap card mt-3 block w-full !p-4 text-left", children: /* @__PURE__ */ o(ln, { o: P }) }, B)),
        /* @__PURE__ */ o("button", { type: "button", onClick: () => {
          I(), p((P) => [...P, fo]), f(d.length);
        }, className: "ow-tap mt-3 min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Add a price", "Agregar un precio") })
      ] }) : ["van", "bus"].map((P) => /* @__PURE__ */ o(yo, { kind: P, r: h.find((B) => B.kind === P), set: (B) => {
        I(), g((z) => [...z.filter((S) => S.kind !== P), ...B ? [B] : []]);
      } }, P)),
      /* @__PURE__ */ o("section", { className: "card mt-3 !p-4", children: /* @__PURE__ */ o(Q, { label: l(e, "What is included", "Qué incluye"), value: i, onChange: (P) => {
        I(), c(P.slice(0, 300));
      }, placeholder: l(e, "Driver, fuel and tolls", "Conductor, combustible y peajes") }) }),
      /* @__PURE__ */ o(G, { children: v }),
      _ && !v && /* @__PURE__ */ o("p", { role: "status", className: "mt-3 text-[14px] font-bold text-teal-700 dark:text-teal-300", children: T ? l(e, "Saved. Passengers see these prices now.", "Guardado. Los pasajeros ya ven estos precios.") : l(e, "Saved.", "Guardado.") }),
      /* @__PURE__ */ o("button", { type: "button", disabled: !!m || H, onClick: () => void j(!T), className: "btn-primary mt-3 w-full disabled:opacity-40", children: T ? l(e, "Save", "Guardar") : l(e, "Save and publish", "Guardar y publicar") }),
      T && n.code && /* @__PURE__ */ u("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ o("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(po(n.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Copy link", "Copiar enlace") }),
        /* @__PURE__ */ o("button", { type: "button", onClick: () => {
          jt("paused").then(() => a({ ...n, status: "paused" })).catch((P) => E(Y(P, e)));
        }, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Pause", "Pausar") })
      ] })
    ] })
  ] });
}
function ln({ o: e, people: t }) {
  const { lang: n } = O(), a = e.min_people > 1 ? U(n, "{0} to {1} people", "{0} a {1} personas", [e.min_people, e.max_people]) : U(n, "up to {0} people", "hasta {0} personas", [e.max_people]), r = t ? an(e, t) : e.price_cop;
  return /* @__PURE__ */ u("span", { className: "block", children: [
    /* @__PURE__ */ o("b", { className: "block text-[16px] leading-snug", children: e.title || l(n, "New price", "Precio nuevo") }),
    /* @__PURE__ */ o("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: [e.kind === "van" ? "Van" : "Bus", a, e.hours ? `${e.hours} h` : ""].filter(Boolean).join(" · ") }),
    e.note && /* @__PURE__ */ o("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: e.note }),
    /* @__PURE__ */ u("span", { className: "mt-1.5 block text-[17px] font-extrabold", children: [
      pe(r, n),
      " ",
      /* @__PURE__ */ o("span", { className: "text-[13.5px] font-bold opacity-70", children: t || e.basis === "total" ? l(n, "total", "en total") : l(n, "per person", "por persona") })
    ] }),
    t ? /* @__PURE__ */ o("span", { className: "block text-[13.5px] opacity-70", children: U(n, "{0} each", "{0} cada uno", [pe(rn(r, t), n)]) }) : null
  ] });
}
function Pe({ label: e, value: t, set: n, hint: a }) {
  return /* @__PURE__ */ o("div", { children: /* @__PURE__ */ o(Q, { label: e, inputMode: "numeric", value: ho(t), onChange: (r) => n(Math.min(1e8, mo(r))), placeholder: a }) });
}
function bo({ o: e, put: t, close: n, remove: a }) {
  const { lang: r } = O(), s = (i, c) => /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
    /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: i }),
    /* @__PURE__ */ o("div", { className: "w-[150px] shrink-0", children: c })
  ] });
  return /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ o(Q, { label: l(r, "Name", "Nombre"), value: e.title, onChange: (i) => t({ title: i.slice(0, 80) }), placeholder: l(r, "Guatapé, full day", "Guatapé, día completo") }),
    /* @__PURE__ */ u("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ o(we, { on: e.kind === "van", onClick: () => t({ kind: "van", max_people: Math.min(12, e.max_people), min_people: Math.min(12, e.min_people) }), children: "Van" }),
      /* @__PURE__ */ o(we, { on: e.kind === "bus", onClick: () => t({ kind: "bus", max_people: e.max_people <= 12 ? 40 : e.max_people }), children: "Bus" })
    ] }),
    /* @__PURE__ */ o(Pe, { label: l(r, "Price, in pesos", "Precio, en pesos"), value: e.price_cop, set: (i) => t({ price_cop: i }), hint: "450.000" }),
    /* @__PURE__ */ u("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ o(we, { on: e.basis === "total", onClick: () => t({ basis: "total" }), children: l(r, "Total", "En total") }),
      /* @__PURE__ */ o(we, { on: e.basis === "person", onClick: () => t({ basis: "person" }), children: l(r, "Per person", "Por persona") })
    ] }),
    s(l(r, "Fewest people", "Mínimo de personas"), /* @__PURE__ */ o(re, { value: e.min_people, min: 1, max: ft(e.kind), coarse: 5, onChange: (i) => t({ min_people: i ?? 1, max_people: Math.max(e.max_people, i ?? 1) }) })),
    s(l(r, "Most people", "Máximo de personas"), /* @__PURE__ */ o(re, { value: e.max_people, min: 1, max: ft(e.kind), coarse: 5, onChange: (i) => t({ max_people: i ?? 1, min_people: Math.min(e.min_people, i ?? 1) }) })),
    s(l(r, "Hours", "Horas"), /* @__PURE__ */ o(re, { value: e.hours ?? 0, min: 0, max: 240, coarse: 4, onChange: (i) => t({ hours: i || null }) })),
    /* @__PURE__ */ o(Q, { label: l(r, "Details", "Detalles"), value: e.note ?? "", onChange: (i) => t({ note: i.slice(0, 200) || null }), placeholder: l(r, "Lunch included", "Incluye almuerzo") }),
    /* @__PURE__ */ u("div", { className: "grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ o("button", { type: "button", onClick: a, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold text-red-700 dark:bg-white/10 dark:text-red-300", children: l(r, "Remove", "Quitar") }),
      /* @__PURE__ */ o("button", { type: "button", onClick: n, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(r, "Done", "Listo") })
    ] })
  ] });
}
function yo({ kind: e, r: t, set: n }) {
  const { lang: a } = O(), r = t ?? { kind: e, start_cop: 0, km_cop: 0, hour_cop: 0, min_cop: 0 };
  return /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ o(We, { on: !!t, onChange: (s) => n(s ? r : null), label: e === "van" ? l(a, "Van, 8 to 12 people", "Van, 8 a 12 personas") : l(a, "Bus, 13 people or more", "Bus, 13 personas o más") }),
    t && /* @__PURE__ */ u(W, { children: [
      /* @__PURE__ */ u("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ o(Pe, { label: l(a, "Start", "Arranque"), value: t.start_cop, set: (s) => n({ ...t, start_cop: Math.min(1e7, s) }), hint: "50.000" }),
        /* @__PURE__ */ o(Pe, { label: l(a, "Lowest price", "Precio mínimo"), value: t.min_cop, set: (s) => n({ ...t, min_cop: s }), hint: "150.000" }),
        /* @__PURE__ */ o(Pe, { label: l(a, "Per kilometer", "Por kilómetro"), value: t.km_cop, set: (s) => n({ ...t, km_cop: Math.min(1e6, s) }), hint: "3.000" }),
        /* @__PURE__ */ o(Pe, { label: l(a, "Per hour", "Por hora"), value: t.hour_cop, set: (s) => n({ ...t, hour_cop: Math.min(1e7, s) }), hint: "40.000" })
      ] }),
      (t.km_cop > 0 || t.hour_cop > 0) && /* @__PURE__ */ o("p", { className: "text-[14px]", children: U(a, "Example: 40 km and 3 hours is {0}.", "Ejemplo: 40 km y 3 horas son {0}.", [pe(on(t, 40, 3), a)]) })
    ] })
  ] });
}
function wo() {
  const { lang: e } = O(), [t, n] = N(null), [a, r] = N(""), [s, i] = N(""), c = () => sn("company").then((p) => {
    n(p), r("");
  }).catch((p) => r(Y(p, e)));
  V(() => {
    c();
  }, []);
  const d = async (p, h) => {
    i(p);
    try {
      await so(p, h), await c();
    } catch (g) {
      r(Y(g, e));
    }
    i("");
  };
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ o(G, { children: a }),
    !t && !a && /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }),
    t?.length === 0 && /* @__PURE__ */ o("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "No requests yet. Share your link to get the first one.", "Todavía no hay solicitudes. Comparta su enlace para recibir la primera.") }),
    t?.map((p) => /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ o(cn, { h: p }),
      p.state === "sent" && /* @__PURE__ */ u("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ o("button", { type: "button", disabled: !!s, onClick: () => void d(p.id, !1), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10", children: l(e, "Decline", "Rechazar") }),
        /* @__PURE__ */ o("button", { type: "button", disabled: !!s, onClick: () => void d(p.id, !0), className: "btn-primary disabled:opacity-40", children: l(e, "Accept", "Aceptar") })
      ] })
    ] }, p.id))
  ] });
}
function cn({ h: e }) {
  const { lang: t } = O(), n = "America/Bogota", [a, r, s] = e.state === "accepted" ? ["#DDF5EC", "#0B5B43", l(t, "Accepted", "Aceptada")] : e.state === "sent" ? ["#FDF3D7", "#6B4A00", l(t, "Waiting", "En espera")] : ["#FBE3E1", "#8E1F17", e.state === "declined" ? l(t, "Declined", "Rechazada") : l(t, "Cancelled", "Cancelada")];
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ o("b", { className: "min-w-0 text-[16px] leading-snug", children: e.title }),
      /* @__PURE__ */ o("span", { className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold", style: { background: a, color: r }, children: s })
    ] }),
    /* @__PURE__ */ u("p", { className: "mt-0.5 text-[14px] opacity-75", children: [
      e.who,
      " · ",
      U(t, "{0} people", "{0} personas", [e.people]),
      e.hours ? ` · ${e.hours} h` : "",
      e.km ? ` · ${e.km.toLocaleString(t === "en" ? "en-US" : "es-CO")} km` : ""
    ] }),
    /* @__PURE__ */ u("p", { className: "mt-1 text-[14.5px] font-bold", children: [
      Ee(e.starts_at, t, n),
      ", ",
      ne(e.starts_at, t, n)
    ] }),
    /* @__PURE__ */ u("p", { className: "mt-1 text-[14px] leading-snug", children: [
      e.pickup,
      e.dropoff ? ` → ${e.dropoff}` : ""
    ] }),
    e.note && /* @__PURE__ */ o("p", { className: "mt-1 text-[14px] opacity-75", children: e.note }),
    /* @__PURE__ */ u("p", { className: "mt-1.5 text-[17px] font-extrabold", children: [
      pe(e.total_cop, t),
      " ",
      /* @__PURE__ */ o("span", { className: "text-[13.5px] font-bold opacity-70", children: l(t, "total", "en total") })
    ] })
  ] });
}
function Or() {
  const { lang: e } = O(), { code: t = "" } = Ce(), { data: n, loading: a, error: r } = fe(() => oo(t), [t]);
  return a ? /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : r || !n ? /* @__PURE__ */ o("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: r ? Y(r, e) : l(e, "This company is not taking requests right now.", "Esta empresa no está recibiendo solicitudes en este momento.") }) : /* @__PURE__ */ o(xo, { g: n });
}
const Oe = "America/Bogota";
function xo({ g: e }) {
  const { lang: t } = O(), { userId: n } = Ze(), a = le(), [r, s] = N(10), [i, c] = N(e.options.length ? "option" : "distance"), [d, p] = N(""), [h, g] = N(() => Ge(1, Oe)), [b, f] = N("08:00"), [x, k] = N(""), [C, w] = N(""), [m, y] = N(0), [v, E] = N(""), [_, M] = N(!1), [L, D] = N(""), [F, I] = N(null), A = K(""), R = r <= 12 && e.rates.some(($) => $.kind === "van") ? "van" : "bus", j = e.rates.find(($) => $.kind === R), T = uo(i === "distance" && x ? { label: x } : null, [], i === "distance" && C ? { label: C } : null), H = T ? to(T.minutes / 60) : 0.5, P = Math.max(H, m), B = T ? eo(T.km) : 0, z = e.options.find(($) => $.id === d && $e($, r)), S = i === "option" ? z ? an(z, r) : 0 : T && j ? on(j, B, P) : 0, q = Je(() => [...e.options].sort(($, be) => Number($e(be, r)) - Number($e($, r))), [e.options, r]), oe = `${h}T${b || "08:00"}:00-05:00`;
  V(() => {
    A.current = crypto.randomUUID(), D("");
  }, [r, i, d, h, b, x, C, P, v]);
  const se = S > 0 && x.trim().length > 2 && !!h && !!b;
  async function ge() {
    if (!n) {
      a(`/signin?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    M(!0), D("");
    try {
      const $ = await ro(e.code, { way: i, option_id: i === "option" ? d : null, kind: R, people: r, km: i === "distance" ? B : null, hours: i === "distance" ? P : null, starts_at: oe, pickup: x, dropoff: C || null, note: v }, S, A.current);
      $.ok ? I($.total_cop) : D(Y(new Error("price_changed"), t));
    } catch ($) {
      D(Y($, t));
    }
    M(!1);
  }
  if (F != null) return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ u("section", { className: "card mt-6 !p-6 text-center", children: [
      /* @__PURE__ */ o("h1", { className: "text-[22px] font-extrabold", children: l(t, "Request sent", "Solicitud enviada") }),
      /* @__PURE__ */ o("p", { className: "mt-2 text-[15px]", children: U(t, "{0} answers next. You pay nothing now.", "Ahora responde {0}. Por ahora no paga nada.", [e.company.name]) }),
      /* @__PURE__ */ u("p", { className: "mt-3 text-[15px] font-bold", children: [
        Ee(oe, t, Oe),
        ", ",
        ne(oe, t, Oe)
      ] }),
      /* @__PURE__ */ o("p", { className: "mt-1 text-[22px] font-extrabold", children: pe(F, t) })
    ] }),
    /* @__PURE__ */ o("button", { type: "button", onClick: () => a("/rides/hires"), className: "btn-primary mt-3 w-full", children: l(t, "See my requests", "Ver mis solicitudes") })
  ] });
  const de = /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ o(Le, { label: l(t, "Pickup", "Recogida"), lang: t, children: /* @__PURE__ */ o(Ut, { id: "hire-from", ariaLabel: l(t, "Pickup", "Recogida"), value: x, onChange: k, placeholder: l(t, "Search for an address", "Buscar dirección") }) }),
    i === "distance" && /* @__PURE__ */ o(Le, { label: l(t, "Destination", "Destino"), lang: t, children: /* @__PURE__ */ o(Ut, { id: "hire-to", ariaLabel: l(t, "Destination", "Destino"), value: C, onChange: w, placeholder: l(t, "Search for an address", "Buscar dirección") }) })
  ] });
  return /* @__PURE__ */ u("div", { className: "pb-56", children: [
    /* @__PURE__ */ o(J, { children: e.company.name }),
    /* @__PURE__ */ u(ee, { to: `/rides/p/${e.company.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ u("span", { className: "min-w-0 opacity-75", children: [
        l(t, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
        " ",
        e.company.rnt
      ] }),
      /* @__PURE__ */ u("span", { className: "shrink-0 font-bold", children: [
        l(t, "Reviews", "Reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ u("section", { className: "card mt-3 flex items-center justify-between gap-3 !p-4", children: [
      /* @__PURE__ */ o("span", { className: "text-[15px] font-extrabold", children: l(t, "How many people?", "¿Cuántas personas?") }),
      /* @__PURE__ */ o("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ o(re, { value: r, min: 1, max: 100, coarse: 5, onChange: ($) => s($ ?? 1) }) })
    ] }),
    e.options.length > 0 && e.rates.length > 0 && /* @__PURE__ */ o("div", { className: "mt-3", children: /* @__PURE__ */ o(Xe, { value: i, onChange: ($) => c($), options: [{ value: "option", label: l(t, "Fixed prices", "Precios fijos") }, { value: "distance", label: l(t, "Your own trip", "Su propio viaje") }] }) }),
    i === "option" ? q.map(($) => {
      const be = $e($, r), Bt = be && $.id === d;
      return /* @__PURE__ */ o("button", { type: "button", "aria-pressed": Bt, disabled: !be, onClick: () => p($.id), className: `ow-tap card mt-3 block w-full !p-4 text-left ${be ? "" : "opacity-50"}`, style: Bt ? { boxShadow: "0 0 0 2.5px #15C2B2" } : void 0, children: /* @__PURE__ */ o(ln, { o: $, people: be ? r : void 0 }) }, $.id);
    }) : null,
    /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
      de,
      /* @__PURE__ */ o(Le, { label: l(t, "Date", "Fecha"), lang: t, children: /* @__PURE__ */ o(ca, { value: h, onChange: g, min: Ge(0, Oe) }) }),
      /* @__PURE__ */ o(Le, { label: l(t, "Time", "Hora"), lang: t, children: /* @__PURE__ */ o(da, { value: b, onChange: f, defaultTime: "08:00" }) }),
      i === "distance" && /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: l(t, "Hours you need it", "Horas que lo necesita") }),
        /* @__PURE__ */ o("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ o(re, { value: P, min: H, max: 240, step: 0.5, coarse: 2, onChange: ($) => y($ ?? 0) }) })
      ] }),
      /* @__PURE__ */ o(Q, { label: l(t, "Anything the company should know", "Algo que la empresa deba saber"), value: v, onChange: ($) => E($.slice(0, 500)) })
    ] }),
    i === "distance" && !j && /* @__PURE__ */ o(G, { children: l(t, "This company has no vehicle that size.", "Esta empresa no tiene un vehículo de ese tamaño.") }),
    i === "distance" && x && C && T === null && /* @__PURE__ */ o(G, { children: l(t, "We can't measure that trip. Choose both addresses from the list.", "No podemos medir ese viaje. Elija las dos direcciones de la lista.") }),
    e.note && /* @__PURE__ */ u("p", { className: "mt-3 text-[14px]", children: [
      /* @__PURE__ */ o("b", { children: l(t, "Included:", "Incluye:") }),
      " ",
      e.note
    ] }),
    /* @__PURE__ */ o(G, { children: L }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ u("div", { className: "flex items-end justify-between gap-3", children: [
        /* @__PURE__ */ u("span", { className: "text-[14px]", children: [
          /* @__PURE__ */ o("b", { className: "block text-[21px] leading-tight", children: S ? pe(S, t) : "—" }),
          S ? U(t, "{0} each", "{0} cada uno", [pe(rn(S, r), t)]) : l(t, "Choose a price and a pickup", "Elija un precio y la recogida")
        ] }),
        i === "distance" && T ? /* @__PURE__ */ u("span", { className: "shrink-0 text-right text-[13.5px] opacity-70", children: [
          B.toLocaleString(t === "en" ? "en-US" : "es-CO"),
          " km",
          /* @__PURE__ */ o("br", {}),
          P,
          " h · ",
          R === "van" ? "Van" : "Bus"
        ] }) : null
      ] }),
      /* @__PURE__ */ o("button", { type: "button", disabled: !se || _, onClick: () => void ge(), className: "btn-primary mt-3 w-full disabled:opacity-40", children: l(t, "Send request", "Enviar solicitud") })
    ] })
  ] });
}
function Fr() {
  const { lang: e } = O(), t = le(), [n, a] = N(null), [r, s] = N(""), [i, c] = N(""), [d, p] = N(!1), h = () => sn("mine").then((f) => {
    a(f), s("");
  }).catch((f) => s(Y(f, e)));
  V(() => {
    h();
  }, []);
  const g = async (f) => {
    p(!0);
    try {
      await io(f), c(""), await h();
    } catch (x) {
      s(Y(x, e));
    }
    p(!1);
  }, b = "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10";
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t(-1), children: l(e, "My requests", "Mis solicitudes") }),
    /* @__PURE__ */ o(G, { children: r }),
    !n && (r ? /* @__PURE__ */ o("button", { type: "button", onClick: () => void h(), className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") }) : /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })),
    n?.length === 0 && /* @__PURE__ */ o("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "No requests yet.", "Todavía no hay solicitudes.") }),
    n?.map((f) => {
      const x = (f.state === "sent" || f.state === "accepted") && new Date(f.starts_at).getTime() > Date.now();
      return /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ o(cn, { h: f }),
        f.state === "declined" && f.decline_note && /* @__PURE__ */ o("p", { className: "mt-2 text-[14px]", children: f.decline_note }),
        x && (i === f.id ? /* @__PURE__ */ u("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ o("button", { type: "button", onClick: () => c(""), className: b, children: l(e, "Keep it", "Conservar") }),
          /* @__PURE__ */ o("button", { type: "button", disabled: d, onClick: () => void g(f.id), className: `${b} text-red-700 dark:text-red-300`, children: l(e, "Yes, cancel", "Sí, cancelar") })
        ] }) : /* @__PURE__ */ o("button", { type: "button", onClick: () => c(f.id), className: `${b} mt-3 w-full`, children: l(e, "Cancel request", "Cancelar solicitud") }))
      ] }, f.id);
    })
  ] });
}
const No = "tour-operator-1", vo = {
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
function jr() {
  const { lang: e } = O(), t = le(), n = Gt()[0].get("step"), [a, r] = N(n === "buses" || n === "tour" ? n : "papers");
  return /* @__PURE__ */ u("div", { className: "pb-28", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours/mine"), children: l(e, "Your company", "Su empresa") }),
    /* @__PURE__ */ o("div", { className: "mt-2", children: /* @__PURE__ */ o(Xe, { value: a, onChange: r, options: [{ value: "papers", label: l(e, "Papers", "Papeles") }, { value: "buses", label: l(e, "Buses", "Buses") }, { value: "tour", label: l(e, "Tour", "Tour") }] }) }),
    a === "papers" ? /* @__PURE__ */ o(ko, { done: () => r("buses") }) : a === "buses" ? /* @__PURE__ */ o(Co, { done: () => r("tour") }) : /* @__PURE__ */ o(Eo, { done: (s) => t(`/rides/tours/${s}/times`) })
  ] });
}
function Et() {
  const { lang: e } = O(), [t, n] = N(!1), [a, r] = N("");
  return { busy: t, err: a, run: async (s) => {
    n(!0), r("");
    try {
      await s();
    } catch (i) {
      r(Y(i, e));
    }
    n(!1);
  } };
}
function ko({ done: e }) {
  const { lang: t } = O(), n = Et(), [a, r] = N({ legal_name: "", nit: "", rnt_number: "", rnt_valid_until: "", transport_company: "" }), [s, i] = N(!0), [c, d] = N(!1), [p, h] = N(!1), [g, b] = N("loading"), [f, x] = N(0), k = vo[t === "co" || t === "es" ? "es" : "en"];
  V(() => {
    let m = !0;
    return b("loading"), Ka().then((y) => {
      m && (y && (r({ legal_name: y.legal_name, nit: y.nit, rnt_number: y.rnt_number, rnt_valid_until: y.rnt_valid_until, transport_company: y.transport_company ?? "" }), i(y.transport_mode === "own")), b(""));
    }).catch(() => {
      m && b("failed");
    }), () => {
      m = !1;
    };
  }, [f]);
  const C = (m) => (y) => r((v) => ({ ...v, [m]: y })), w = a.legal_name && a.nit && a.rnt_number && a.rnt_valid_until && (s || a.transport_company) && c;
  return g ? g === "loading" ? /* @__PURE__ */ o("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ o(G, { children: l(t, "That didn't load.", "No cargó.") }),
    /* @__PURE__ */ o("button", { type: "button", onClick: () => x(f + 1), className: "btn-primary mt-3 w-full", children: l(t, "Try again", "Intentar otra vez") })
  ] }) : /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ o(Q, { label: l(t, "Company name", "Nombre de la empresa"), value: a.legal_name, onChange: C("legal_name") }),
    /* @__PURE__ */ o(Q, { label: "NIT", value: a.nit, onChange: C("nit"), inputMode: "numeric" }),
    /* @__PURE__ */ u("div", { className: "grid grid-cols-2 items-end gap-2", children: [
      /* @__PURE__ */ o(Q, { label: l(t, "RNT number", "Número de RNT"), value: a.rnt_number, onChange: C("rnt_number"), inputMode: "numeric" }),
      /* @__PURE__ */ o(Q, { label: l(t, "Valid until", "Vigente hasta"), type: "date", value: a.rnt_valid_until, onChange: C("rnt_valid_until") })
    ] }),
    /* @__PURE__ */ o("p", { className: "text-[13px] opacity-65", children: l(t, "RNT is Colombia's National Tourism Registry. Buyers see your number.", "RNT es el Registro Nacional de Turismo. Los compradores ven su número.") }),
    /* @__PURE__ */ o(We, { on: s, onChange: i, label: l(t, "The buses are ours", "Los buses son nuestros") }),
    !s && /* @__PURE__ */ o(Q, { label: l(t, "Licensed special transport company", "Empresa de transporte especial habilitada"), value: a.transport_company, onChange: C("transport_company") }),
    /* @__PURE__ */ o(We, { on: c, onChange: d, label: k.box }),
    /* @__PURE__ */ o("button", { type: "button", "aria-expanded": p, onClick: () => h((m) => !m), className: "ow-tap min-h-11 text-[14px] font-bold underline underline-offset-4", children: p ? l(t, "Hide the terms", "Ocultar los términos") : l(t, "Read the terms", "Leer los términos") }),
    p && /* @__PURE__ */ u("div", { className: "rounded-xl bg-ink/5 p-3 dark:bg-white/10", children: [
      /* @__PURE__ */ o("h3", { className: "text-[15px] font-extrabold", children: k.title }),
      /* @__PURE__ */ o("ol", { className: "mt-2 list-decimal space-y-2 pl-5 text-[13.5px] leading-snug", children: k.lines.map((m) => /* @__PURE__ */ o("li", { children: m }, m)) })
    ] }),
    /* @__PURE__ */ o(G, { children: n.err }),
    /* @__PURE__ */ o("button", { type: "button", disabled: !w || n.busy, className: "btn-primary w-full disabled:opacity-40", onClick: () => n.run(async () => {
      await Ma({ ...a, transport_mode: s ? "own" : "contracted", transport_company: s ? null : a.transport_company, agreement_version: No, lang: t }), e();
    }), children: l(t, "Next", "Siguiente") })
  ] });
}
const _o = { plate: "", operation_card: "", soat_until: "", inspection_until: "", insurance_until: "" };
function Co({ done: e }) {
  const { lang: t } = O(), n = Et(), [a, r] = N(0), s = Be(_t, [a]) ?? [], i = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[s.length] ?? "Z", [c, d] = N("chiva"), [p, h] = N(40), [g, b] = N(_o), f = (w) => (m) => b((y) => ({ ...y, [w]: m })), x = c === "van" ? 8 : 13, k = c === "van" ? 12 : 100, C = [["chiva", "Chiva"], ["bus", "Bus"], ["van", "Van"]];
  return /* @__PURE__ */ u(W, { children: [
    s.length > 0 && /* @__PURE__ */ o("div", { className: "mt-3 flex flex-wrap gap-2", children: s.map((w) => /* @__PURE__ */ u("span", { className: "card !rounded-xl px-3 py-2 text-[14px] font-extrabold", children: [
      w.label,
      " · ",
      w.seats
    ] }, w.id)) }),
    /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ u("h2", { className: "text-[16px] font-extrabold", children: [
        "Bus ",
        i
      ] }),
      /* @__PURE__ */ o("div", { className: "flex gap-2", children: C.map(([w, m]) => /* @__PURE__ */ o(we, { on: c === w, onClick: () => {
        d(w), h((y) => w === "van" ? Math.min(12, Math.max(8, y)) : Math.max(13, y));
      }, children: m }, w)) }),
      /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: l(t, "People it may carry", "Personas que puede llevar") }),
        /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: p, min: x, max: k, coarse: 5, onChange: (w) => h(w ?? x) }) })
      ] }),
      /* @__PURE__ */ u("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ o(Q, { label: l(t, "Plate", "Placa"), value: g.plate, onChange: f("plate") }),
        /* @__PURE__ */ o(Q, { label: l(t, "Operation card", "Tarjeta de operación"), value: g.operation_card, onChange: f("operation_card") }),
        /* @__PURE__ */ o(Q, { type: "date", label: l(t, "SOAT until", "SOAT hasta"), value: g.soat_until, onChange: f("soat_until") }),
        /* @__PURE__ */ o(Q, { type: "date", label: l(t, "Inspection until", "Tecnomecánica hasta"), value: g.inspection_until, onChange: f("inspection_until") })
      ] }),
      /* @__PURE__ */ o(Q, { type: "date", label: l(t, "Passenger insurance until", "Seguro de pasajeros hasta"), value: g.insurance_until, onChange: f("insurance_until") }),
      /* @__PURE__ */ o("p", { className: "text-[13px] opacity-65", children: l(t, "Dates are optional. If you add one, that bus comes off sale when it ends.", "Las fechas son opcionales. Si pone una, ese bus sale de la venta cuando se venza.") }),
      /* @__PURE__ */ o(G, { children: n.err }),
      /* @__PURE__ */ o(
        "button",
        {
          type: "button",
          disabled: n.busy || !g.plate,
          className: "ow-tap min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10",
          onClick: () => n.run(async () => {
            await Pa({ label: i, kind: c, seats: p, ...g }), r(a + 1), b({ ...g, plate: "", operation_card: "" });
          }),
          children: U(t, "Add bus {0}", "Agregar bus {0}", [i])
        }
      )
    ] }),
    /* @__PURE__ */ o("button", { type: "button", disabled: !s.length, onClick: e, className: "btn-primary mt-3 w-full disabled:opacity-40", children: l(t, "Next", "Siguiente") })
  ] });
}
function Eo({ done: e }) {
  const { lang: t } = O(), n = Et(), [a, r] = N(""), [s, i] = N(""), [c, d] = N(""), [p, h] = N(""), [g, b] = N(""), [f, x] = N(120), [k, C] = N(40), [w, m] = N(!1), [y, v] = N(10), [E, _] = N(10), [M, L] = N("COP"), [D, F] = N([]), [I, A] = N(!1), { userId: R } = Ze(), j = Number(g.replace(/\D/g, "")), T = M === "USD" ? j * 100 : j, H = s.split(/\n|,|→/).map((B) => B.trim()).filter(Boolean), P = nn(T, y, w ? y : null, w ? E : null);
  return /* @__PURE__ */ u(W, { children: [
    /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ o(Q, { label: l(t, "Name of the tour", "Nombre del tour"), value: a, onChange: r, placeholder: l(t, "Chiva through Medellín", "Chiva por Medellín") }),
      /* @__PURE__ */ o(Q, { label: l(t, "Route, stops separated by commas", "Ruta, paradas separadas por comas"), value: s, onChange: i, placeholder: "El Poblado, La 70, Pueblito Paisa" }),
      /* @__PURE__ */ o(Q, { label: l(t, "Where people get on", "Dónde se sube la gente"), value: c, onChange: d }),
      /* @__PURE__ */ o(Xe, { value: M, onChange: L, options: [{ value: "COP", label: l(t, "Pesos", "Pesos") }, { value: "USD", label: l(t, "US dollars", "Dólares") }] }),
      /* @__PURE__ */ o(Q, { label: l(t, "Price per ticket", "Precio por tiquete"), inputMode: "numeric", value: j ? new Intl.NumberFormat("es-CO").format(j) : "", onChange: b, placeholder: M === "USD" ? "30" : "110.000" }),
      M === "USD" && /* @__PURE__ */ u("p", { className: "text-[13px] opacity-65", children: [
        l(t, "Card payment opens when your payout account can receive dollars from Stripe: United States, Canada, Europe, United Kingdom or Australia. Until then people pay you directly.", "El pago con tarjeta se abre cuando su cuenta pueda recibir dólares de Stripe: Estados Unidos, Canadá, Europa, Reino Unido o Australia. Mientras tanto la gente le paga directo a usted."),
        " ",
        /* @__PURE__ */ o("a", { className: "font-bold underline", href: "/rides/payout", children: l(t, "Payout account", "Cuenta para recibir pagos") })
      ] }),
      /* @__PURE__ */ o("p", { className: "!mt-1 text-[13px] opacity-65", children: l(t, "Your price. We never change it.", "Su precio. Nosotros nunca lo cambiamos.") }),
      /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ u("span", { className: "text-[14px] font-bold", children: [
          l(t, "How long", "Cuánto dura"),
          /* @__PURE__ */ o("span", { className: "block text-[13px] font-normal opacity-65", children: Ct(f, t) })
        ] }),
        /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: f, min: 15, max: 1440, step: 15, coarse: 30, onChange: (B) => x(B ?? 60) }) })
      ] }),
      /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: l(t, "Most people per trip", "Máximo de personas por viaje") }),
        /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: k, min: 8, max: 100, coarse: 5, onChange: (B) => C(B ?? 8) }) })
      ] }),
      /* @__PURE__ */ o(Q, { label: l(t, "How people pay you", "Cómo le pagan"), value: p, onChange: h, placeholder: l(t, "Nequi number, or cash at the bus", "Número de Nequi, o efectivo en el bus") }),
      /* @__PURE__ */ u("div", { children: [
        /* @__PURE__ */ o("span", { className: "block text-[13px] font-bold", children: l(t, "Photos", "Fotos") }),
        /* @__PURE__ */ u("div", { className: "mt-1 flex gap-2 overflow-x-auto pb-1", children: [
          D.map((B) => /* @__PURE__ */ u("button", { type: "button", "aria-label": l(t, "Remove photo", "Quitar foto"), onClick: () => F((z) => z.filter((S) => S !== B)), className: "relative h-20 w-28 shrink-0", children: [
            /* @__PURE__ */ o("img", { src: B, alt: "", className: "h-full w-full rounded-xl object-cover" }),
            /* @__PURE__ */ o("span", { className: "absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/70 text-white", children: "×" })
          ] }, B)),
          D.length < 8 && /* @__PURE__ */ u("label", { className: "ow-tap grid h-20 w-28 shrink-0 cursor-pointer place-items-center rounded-xl bg-ink/5 text-[22px] font-bold dark:bg-white/10", children: [
            I ? "…" : "+",
            /* @__PURE__ */ o("input", { type: "file", accept: "image/*", "aria-label": l(t, "Add a photo", "Agregar una foto"), className: "sr-only", disabled: I || !R, onChange: (B) => {
              const z = B.target.files?.[0];
              B.target.value = "", !(!z || !R) && (A(!0), n.run(async () => {
                const S = await ka(z, R, "tours");
                if (A(!1), "error" in S) throw new Error(S.error);
                F((q) => [...q, S.url]);
              }).finally(() => A(!1)));
            } })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ u("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ o(We, { on: w, onChange: m, label: l(t, "Group price", "Precio de grupo"), note: l(t, "Only when one person pays for everybody at once.", "Solo cuando una persona paga por todos de una vez.") }),
      w && /* @__PURE__ */ u(W, { children: [
        /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: l(t, "From how many people", "Desde cuántas personas") }),
          /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: y, min: 2, max: 100, onChange: (B) => v(B ?? 10) }) })
        ] }),
        /* @__PURE__ */ u("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ o("span", { className: "text-[14px] font-bold", children: l(t, "Percent less", "Por ciento menos") }),
          /* @__PURE__ */ o("div", { className: "w-[150px]", children: /* @__PURE__ */ o(re, { value: E, min: 1, max: 50, onChange: (B) => _(B ?? 10) }) })
        ] }),
        T > 0 && /* @__PURE__ */ o("p", { className: "text-[13.5px]", children: U(t, "{0} people pay {1}. That costs you {2}.", "{0} personas pagan {1}. A usted le cuesta {2}.", [y, te(P.total, M, t), te(P.saved, M, t)]) })
      ] })
    ] }),
    /* @__PURE__ */ o(G, { children: n.err }),
    /* @__PURE__ */ o("button", { type: "button", disabled: n.busy || !a || !H.length || !c || j < 1 || M === "COP" && T < 1e3, className: "btn-primary mt-3 w-full disabled:opacity-40", onClick: () => n.run(async () => {
      const B = await Aa({ title: a, route: H, meeting_point: c, currency: M, photos: D, price: T, duration_min: f, max_people: k, group_min: w ? y : null, group_percent: w ? E : null, pay_note: p });
      e(B.id);
    }), children: l(t, "Next: departure times", "Siguiente: horas de salida") })
  ] });
}
const dn = 1440, un = (e) => `${String(Math.floor(e / 60)).padStart(2, "0")}:${String(e % 60).padStart(2, "0")}`, zt = (e) => {
  const [t, n] = e.split(":").map(Number);
  return t * 60 + n;
};
function He(e) {
  const t = /* @__PURE__ */ new Set();
  if (e.every > 0) for (let n = e.first; n <= e.last && n < dn; n += e.every) t.add(n);
  return e.removed.forEach((n) => t.delete(n)), e.added.forEach((n) => t.add(n)), [...t].sort((n, a) => n - a);
}
function gt(e, t, n) {
  const a = Array.from({ length: t }, () => []), r = [];
  for (const s of e) {
    let i = -1;
    for (let c = 0; c < t; c++) {
      const d = a[c].length ? a[c][a[c].length - 1] + n : -1 / 0;
      if (d > s || a[c].length && s + n - dn > a[c][0]) continue;
      const p = i < 0 ? 1 / 0 : a[i].length ? a[i][a[i].length - 1] + n : -1 / 0;
      d < p && (i = c);
    }
    i < 0 ? r.push(s) : a[i].push(s);
  }
  return { byBus: a, noBus: r };
}
const qt = (e, t) => Math.max(5, Math.ceil(t / Math.max(1, e) / 5) * 5);
function So(e, t, n) {
  return e.flatMap((a) => a.days.length ? gt(He(a), t.length, n).byBus.map((r, s) => ({ bus_id: t[s], weekdays: [...a.days].sort((i, c) => i - c), times: r.map(un) })).filter((r) => r.times.length) : []);
}
const To = (e, t, n) => e.map((a, r) => r === t ? { ...a, days: a.days.includes(n) ? a.days.filter((s) => s !== n) : [...a.days, n] } : { ...a, days: a.days.filter((s) => s !== n) }), Mo = [1, 2, 3, 4, 5, 6, 0], Fe = ["#0F766E", "#B45309", "#4338CA", "#BE185D", "#15803D", "#7C2D12", "#1D4ED8", "#6D28D9"], je = { days: [1, 2, 3, 4, 5, 6, 0], first: 13 * 60, last: 21 * 60, every: 30, removed: [], added: [] };
function zr() {
  const { lang: e } = O(), { id: t = "" } = Ce(), n = le(), a = Be(_t, [t]), r = Be(() => Zt(t), [t]), [s, i] = N([]), [c, d] = N([je]), [p, h] = N(!1), [g, b] = N(""), [f, x] = N(!1), k = Je(() => (a ?? []).filter((_) => !s.includes(_.id)), [a, s]);
  if (V(() => {
    x(!1), b("");
  }, [c, s]), V(() => {
    if (a?.length && r) {
      const _ = qt(a.length, r.duration_min + r.turnaround_min);
      _ > 30 && d((M) => M.length === 1 && M[0] === je ? [{ ...je, every: _ }] : M);
    }
  }, [a, r]), !a || !r) return null;
  const C = r.duration_min + r.turnaround_min, w = (_, M) => d((L) => L.map((D, F) => F === _ ? { ...D, ...M } : D)), m = [l(e, "Su", "Do"), l(e, "Mo", "Lu"), l(e, "Tu", "Ma"), l(e, "We", "Mi"), l(e, "Th", "Ju"), l(e, "Fr", "Vi"), l(e, "Sa", "Sá")], y = c.some((_) => _.days.length > 0 && gt(He(_), k.length, C).noBus.length > 0), v = c.reduce((_, M) => _ + He(M).length * M.days.length, 0);
  async function E() {
    h(!0), b("");
    try {
      await Ba(t, So(c, k.map((_) => _.id), C)), x(!0), n("/rides/tours/mine");
    } catch (_) {
      b(Y(_, e));
    }
    h(!1);
  }
  return /* @__PURE__ */ u("div", { className: "pb-28", children: [
    /* @__PURE__ */ o(J, { back: () => n(-1), children: l(e, "Departure times", "Horas de salida") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ o("h2", { className: "text-[15px] font-extrabold", children: l(e, "Buses", "Buses") }),
      /* @__PURE__ */ o("div", { className: "mt-2 grid grid-cols-5 gap-1.5", children: a.map((_, M) => /* @__PURE__ */ o(
        we,
        {
          on: !s.includes(_.id),
          tint: Fe[M % Fe.length],
          label: `${l(e, "Bus", "Bus")} ${_.label}`,
          onClick: () => i((L) => L.includes(_.id) ? L.filter((D) => D !== _.id) : [...L, _.id]),
          children: /* @__PURE__ */ u("span", { className: "whitespace-nowrap", children: [
            _.label,
            " ",
            /* @__PURE__ */ o("span", { className: "text-[12px] opacity-80", children: _.seats })
          ] })
        },
        _.id
      )) })
    ] }),
    c.map((_, M) => {
      const L = He(_), D = gt(L, k.length, C), F = qt(k.length, C), I = (A) => D.byBus.findIndex((R) => R.includes(A));
      return /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ o("div", { className: "flex justify-between gap-1", children: Mo.map((A) => /* @__PURE__ */ o(
          "button",
          {
            type: "button",
            "aria-pressed": _.days.includes(A),
            onClick: () => d((R) => To(R, M, A)),
            className: `ow-tap grid h-11 min-w-0 flex-1 place-items-center rounded-xl text-[13px] font-extrabold ${_.days.includes(A) ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
            children: m[A]
          },
          A
        )) }),
        /* @__PURE__ */ o("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [["first", l(e, "First", "Primera")], ["last", l(e, "Last", "Última")]].map(([A, R]) => /* @__PURE__ */ u("label", { className: "rounded-xl bg-ink/5 px-3 py-2 dark:bg-white/10", children: [
          /* @__PURE__ */ o("span", { className: "block text-[12px] font-bold opacity-60", children: R }),
          /* @__PURE__ */ o(
            "input",
            {
              type: "time",
              step: 300,
              value: un(_[A]),
              onChange: (j) => j.target.value && w(M, { [A]: zt(j.target.value), removed: [], added: [] }),
              className: "mt-0.5 h-8 w-full bg-transparent text-[17px] font-extrabold outline-none [&::-webkit-calendar-picker-indicator]:hidden"
            }
          )
        ] }, A)) }),
        /* @__PURE__ */ u("div", { className: "mt-3 flex items-center gap-2", children: [
          /* @__PURE__ */ o("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: l(e, "Every", "Cada") }),
          /* @__PURE__ */ o("div", { className: "grid flex-1 grid-cols-5 gap-1", children: [10, 15, 30, 45, 60].map((A) => /* @__PURE__ */ o(
            "button",
            {
              type: "button",
              "aria-pressed": _.every === A,
              onClick: () => w(M, { every: A, removed: [], added: [] }),
              className: `ow-tap h-11 rounded-xl text-[13px] font-extrabold ${_.every === A ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`,
              children: A === 60 ? l(e, "1 h", "1 h") : A
            },
            A
          )) }),
          /* @__PURE__ */ o("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: "min" })
        ] }),
        D.noBus.length > 0 && k.length > 0 && /* @__PURE__ */ u("div", { role: "status", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[13.5px] leading-snug", children: [
          /* @__PURE__ */ o("p", { children: U(e, "{0} buses can leave every {1} minutes at most. {2} times have no bus.", "Con {0} buses se puede salir máximo cada {1} minutos. {2} horas quedan sin bus.", [k.length, F, D.noBus.length]) }),
          /* @__PURE__ */ o("button", { type: "button", onClick: () => w(M, { every: F, removed: [], added: [] }), className: "ow-tap mt-1 min-h-11 font-extrabold underline underline-offset-4", children: U(e, "Use every {0} minutes", "Usar cada {0} minutos", [F]) })
        ] }),
        /* @__PURE__ */ o("p", { className: "mt-3 text-[14px] font-extrabold", children: U(e, "{0} departures a day", "{0} salidas al día", [L.length]) }),
        [["am", L.filter((A) => A < 720)], ["pm", L.filter((A) => A >= 720)]].map(([A, R]) => (A === "pm" || R.length > 0) && /* @__PURE__ */ u("div", { children: [
          /* @__PURE__ */ o("p", { className: "mt-2 text-[12px] font-bold opacity-60", children: A === "am" ? l(e, "Morning", "Mañana") : l(e, "Afternoon and night", "Tarde y noche") }),
          /* @__PURE__ */ u("div", { className: "mt-1 grid grid-cols-4 gap-1.5", children: [
            R.map((j) => {
              const T = I(j), H = a.findIndex((P) => P.id === k[T]?.id);
              return /* @__PURE__ */ u(
                "button",
                {
                  type: "button",
                  "aria-label": U(e, "Remove {0}", "Quitar {0}", [Ft(j, e)]),
                  onClick: () => w(M, { removed: [..._.removed, j], added: _.added.filter((P) => P !== j) }),
                  className: "ow-tap flex h-11 items-center justify-center gap-1 rounded-lg text-[12px] font-bold text-white",
                  style: { background: T < 0 ? "#B91C1C" : Fe[H % Fe.length] },
                  children: [
                    /* @__PURE__ */ o("span", { className: "whitespace-nowrap", children: Ft(j, "en").replace(/\s[AP]M/, "") }),
                    /* @__PURE__ */ o("span", { className: "opacity-80", children: T < 0 ? "?" : k[T].label })
                  ]
                },
                j
              );
            }),
            A === "pm" && /* @__PURE__ */ u("label", { className: "ow-tap relative grid h-11 place-items-center rounded-lg bg-ink/5 text-[18px] font-bold dark:bg-white/10", "aria-label": l(e, "Add a time", "Agregar una hora"), children: [
              "+",
              /* @__PURE__ */ o("input", { type: "time", className: "absolute inset-0 opacity-0", onBlur: (j) => {
                if (j.target.value) {
                  const T = zt(j.target.value);
                  w(M, { added: [..._.added, T], removed: _.removed.filter((H) => H !== T) }), j.target.value = "";
                }
              } })
            ] })
          ] })
        ] }, A)),
        /* @__PURE__ */ o("p", { className: "mt-2 text-[12.5px] opacity-60", children: l(e, "Tap a time to remove it.", "Toque una hora para quitarla.") })
      ] }, M);
    }),
    /* @__PURE__ */ o("button", { type: "button", onClick: () => d((_) => [..._, { ...je, days: [] }]), className: "ow-tap mx-auto mt-2 block min-h-11 px-3 text-[14px] font-bold underline underline-offset-4", children: l(e, "Different times on some days", "Otras horas en algunos días") }),
    /* @__PURE__ */ o(G, { children: g }),
    /* @__PURE__ */ o("button", { type: "button", disabled: p || y || !v || !k.length, onClick: E, className: "btn-primary mt-3 w-full disabled:opacity-40", children: f ? l(e, "Saved", "Guardado") : U(e, "Save {0} trips a week", "Guardar {0} viajes por semana", [v]) })
  ] });
}
var De = {}, Po = function() {
  return typeof Promise == "function" && Promise.prototype && Promise.prototype.then;
}, pn = {}, ae = {};
let St;
const Ao = [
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
ae.getSymbolSize = function(t) {
  if (!t) throw new Error('"version" cannot be null or undefined');
  if (t < 1 || t > 40) throw new Error('"version" should be in range from 1 to 40');
  return t * 4 + 17;
};
ae.getSymbolTotalCodewords = function(t) {
  return Ao[t];
};
ae.getBCHDigit = function(e) {
  let t = 0;
  for (; e !== 0; )
    t++, e >>>= 1;
  return t;
};
ae.setToSJISFunction = function(t) {
  if (typeof t != "function")
    throw new Error('"toSJISFunc" is not a valid function.');
  St = t;
};
ae.isKanjiModeEnabled = function() {
  return typeof St < "u";
};
ae.toSJIS = function(t) {
  return St(t);
};
var et = {};
(function(e) {
  e.L = { bit: 1 }, e.M = { bit: 0 }, e.Q = { bit: 3 }, e.H = { bit: 2 };
  function t(n) {
    if (typeof n != "string")
      throw new Error("Param is not a string");
    switch (n.toLowerCase()) {
      case "l":
      case "low":
        return e.L;
      case "m":
      case "medium":
        return e.M;
      case "q":
      case "quartile":
        return e.Q;
      case "h":
      case "high":
        return e.H;
      default:
        throw new Error("Unknown EC Level: " + n);
    }
  }
  e.isValid = function(a) {
    return a && typeof a.bit < "u" && a.bit >= 0 && a.bit < 4;
  }, e.from = function(a, r) {
    if (e.isValid(a))
      return a;
    try {
      return t(a);
    } catch {
      return r;
    }
  };
})(et);
function mn() {
  this.buffer = [], this.length = 0;
}
mn.prototype = {
  get: function(e) {
    const t = Math.floor(e / 8);
    return (this.buffer[t] >>> 7 - e % 8 & 1) === 1;
  },
  put: function(e, t) {
    for (let n = 0; n < t; n++)
      this.putBit((e >>> t - n - 1 & 1) === 1);
  },
  getLengthInBits: function() {
    return this.length;
  },
  putBit: function(e) {
    const t = Math.floor(this.length / 8);
    this.buffer.length <= t && this.buffer.push(0), e && (this.buffer[t] |= 128 >>> this.length % 8), this.length++;
  }
};
var Bo = mn;
function Re(e) {
  if (!e || e < 1)
    throw new Error("BitMatrix size must be defined and greater than 0");
  this.size = e, this.data = new Uint8Array(e * e), this.reservedBit = new Uint8Array(e * e);
}
Re.prototype.set = function(e, t, n, a) {
  const r = e * this.size + t;
  this.data[r] = n, a && (this.reservedBit[r] = !0);
};
Re.prototype.get = function(e, t) {
  return this.data[e * this.size + t];
};
Re.prototype.xor = function(e, t, n) {
  this.data[e * this.size + t] ^= n;
};
Re.prototype.isReserved = function(e, t) {
  return this.reservedBit[e * this.size + t];
};
var Io = Re, hn = {};
(function(e) {
  const t = ae.getSymbolSize;
  e.getRowColCoords = function(a) {
    if (a === 1) return [];
    const r = Math.floor(a / 7) + 2, s = t(a), i = s === 145 ? 26 : Math.ceil((s - 13) / (2 * r - 2)) * 2, c = [s - 7];
    for (let d = 1; d < r - 1; d++)
      c[d] = c[d - 1] - i;
    return c.push(6), c.reverse();
  }, e.getPositions = function(a) {
    const r = [], s = e.getRowColCoords(a), i = s.length;
    for (let c = 0; c < i; c++)
      for (let d = 0; d < i; d++)
        c === 0 && d === 0 || // top-left
        c === 0 && d === i - 1 || // bottom-left
        c === i - 1 && d === 0 || r.push([s[c], s[d]]);
    return r;
  };
})(hn);
var fn = {};
const Do = ae.getSymbolSize, Yt = 7;
fn.getPositions = function(t) {
  const n = Do(t);
  return [
    // top-left
    [0, 0],
    // top-right
    [n - Yt, 0],
    // bottom-left
    [0, n - Yt]
  ];
};
var gn = {};
(function(e) {
  e.Patterns = {
    PATTERN000: 0,
    PATTERN001: 1,
    PATTERN010: 2,
    PATTERN011: 3,
    PATTERN100: 4,
    PATTERN101: 5,
    PATTERN110: 6,
    PATTERN111: 7
  };
  const t = {
    N1: 3,
    N2: 3,
    N3: 40,
    N4: 10
  };
  e.isValid = function(r) {
    return r != null && r !== "" && !isNaN(r) && r >= 0 && r <= 7;
  }, e.from = function(r) {
    return e.isValid(r) ? parseInt(r, 10) : void 0;
  }, e.getPenaltyN1 = function(r) {
    const s = r.size;
    let i = 0, c = 0, d = 0, p = null, h = null;
    for (let g = 0; g < s; g++) {
      c = d = 0, p = h = null;
      for (let b = 0; b < s; b++) {
        let f = r.get(g, b);
        f === p ? c++ : (c >= 5 && (i += t.N1 + (c - 5)), p = f, c = 1), f = r.get(b, g), f === h ? d++ : (d >= 5 && (i += t.N1 + (d - 5)), h = f, d = 1);
      }
      c >= 5 && (i += t.N1 + (c - 5)), d >= 5 && (i += t.N1 + (d - 5));
    }
    return i;
  }, e.getPenaltyN2 = function(r) {
    const s = r.size;
    let i = 0;
    for (let c = 0; c < s - 1; c++)
      for (let d = 0; d < s - 1; d++) {
        const p = r.get(c, d) + r.get(c, d + 1) + r.get(c + 1, d) + r.get(c + 1, d + 1);
        (p === 4 || p === 0) && i++;
      }
    return i * t.N2;
  }, e.getPenaltyN3 = function(r) {
    const s = r.size;
    let i = 0, c = 0, d = 0;
    for (let p = 0; p < s; p++) {
      c = d = 0;
      for (let h = 0; h < s; h++)
        c = c << 1 & 2047 | r.get(p, h), h >= 10 && (c === 1488 || c === 93) && i++, d = d << 1 & 2047 | r.get(h, p), h >= 10 && (d === 1488 || d === 93) && i++;
    }
    return i * t.N3;
  }, e.getPenaltyN4 = function(r) {
    let s = 0;
    const i = r.data.length;
    for (let d = 0; d < i; d++) s += r.data[d];
    return Math.abs(Math.ceil(s * 100 / i / 5) - 10) * t.N4;
  };
  function n(a, r, s) {
    switch (a) {
      case e.Patterns.PATTERN000:
        return (r + s) % 2 === 0;
      case e.Patterns.PATTERN001:
        return r % 2 === 0;
      case e.Patterns.PATTERN010:
        return s % 3 === 0;
      case e.Patterns.PATTERN011:
        return (r + s) % 3 === 0;
      case e.Patterns.PATTERN100:
        return (Math.floor(r / 2) + Math.floor(s / 3)) % 2 === 0;
      case e.Patterns.PATTERN101:
        return r * s % 2 + r * s % 3 === 0;
      case e.Patterns.PATTERN110:
        return (r * s % 2 + r * s % 3) % 2 === 0;
      case e.Patterns.PATTERN111:
        return (r * s % 3 + (r + s) % 2) % 2 === 0;
      default:
        throw new Error("bad maskPattern:" + a);
    }
  }
  e.applyMask = function(r, s) {
    const i = s.size;
    for (let c = 0; c < i; c++)
      for (let d = 0; d < i; d++)
        s.isReserved(d, c) || s.xor(d, c, n(r, d, c));
  }, e.getBestMask = function(r, s) {
    const i = Object.keys(e.Patterns).length;
    let c = 0, d = 1 / 0;
    for (let p = 0; p < i; p++) {
      s(p), e.applyMask(p, r);
      const h = e.getPenaltyN1(r) + e.getPenaltyN2(r) + e.getPenaltyN3(r) + e.getPenaltyN4(r);
      e.applyMask(p, r), h < d && (d = h, c = p);
    }
    return c;
  };
})(gn);
var tt = {};
const ue = et, ze = [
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
], qe = [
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
tt.getBlocksCount = function(t, n) {
  switch (n) {
    case ue.L:
      return ze[(t - 1) * 4 + 0];
    case ue.M:
      return ze[(t - 1) * 4 + 1];
    case ue.Q:
      return ze[(t - 1) * 4 + 2];
    case ue.H:
      return ze[(t - 1) * 4 + 3];
    default:
      return;
  }
};
tt.getTotalCodewordsCount = function(t, n) {
  switch (n) {
    case ue.L:
      return qe[(t - 1) * 4 + 0];
    case ue.M:
      return qe[(t - 1) * 4 + 1];
    case ue.Q:
      return qe[(t - 1) * 4 + 2];
    case ue.H:
      return qe[(t - 1) * 4 + 3];
    default:
      return;
  }
};
var bn = {}, nt = {};
const Ae = new Uint8Array(512), Ke = new Uint8Array(256);
(function() {
  let t = 1;
  for (let n = 0; n < 255; n++)
    Ae[n] = t, Ke[t] = n, t <<= 1, t & 256 && (t ^= 285);
  for (let n = 255; n < 512; n++)
    Ae[n] = Ae[n - 255];
})();
nt.log = function(t) {
  if (t < 1) throw new Error("log(" + t + ")");
  return Ke[t];
};
nt.exp = function(t) {
  return Ae[t];
};
nt.mul = function(t, n) {
  return t === 0 || n === 0 ? 0 : Ae[Ke[t] + Ke[n]];
};
(function(e) {
  const t = nt;
  e.mul = function(a, r) {
    const s = new Uint8Array(a.length + r.length - 1);
    for (let i = 0; i < a.length; i++)
      for (let c = 0; c < r.length; c++)
        s[i + c] ^= t.mul(a[i], r[c]);
    return s;
  }, e.mod = function(a, r) {
    let s = new Uint8Array(a);
    for (; s.length - r.length >= 0; ) {
      const i = s[0];
      for (let d = 0; d < r.length; d++)
        s[d] ^= t.mul(r[d], i);
      let c = 0;
      for (; c < s.length && s[c] === 0; ) c++;
      s = s.slice(c);
    }
    return s;
  }, e.generateECPolynomial = function(a) {
    let r = new Uint8Array([1]);
    for (let s = 0; s < a; s++)
      r = e.mul(r, new Uint8Array([1, t.exp(s)]));
    return r;
  };
})(bn);
const yn = bn;
function Tt(e) {
  this.genPoly = void 0, this.degree = e, this.degree && this.initialize(this.degree);
}
Tt.prototype.initialize = function(t) {
  this.degree = t, this.genPoly = yn.generateECPolynomial(this.degree);
};
Tt.prototype.encode = function(t) {
  if (!this.genPoly)
    throw new Error("Encoder not initialized");
  const n = new Uint8Array(t.length + this.degree);
  n.set(t);
  const a = yn.mod(n, this.genPoly), r = this.degree - a.length;
  if (r > 0) {
    const s = new Uint8Array(this.degree);
    return s.set(a, r), s;
  }
  return a;
};
var Ro = Tt, wn = {}, he = {}, Mt = {};
Mt.isValid = function(t) {
  return !isNaN(t) && t >= 1 && t <= 40;
};
var ce = {};
const xn = "[0-9]+", Lo = "[A-Z $%*+\\-./:]+";
let Ie = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
Ie = Ie.replace(/u/g, "\\u");
const Uo = "(?:(?![A-Z0-9 $%*+\\-./:]|" + Ie + `)(?:.|[\r
]))+`;
ce.KANJI = new RegExp(Ie, "g");
ce.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
ce.BYTE = new RegExp(Uo, "g");
ce.NUMERIC = new RegExp(xn, "g");
ce.ALPHANUMERIC = new RegExp(Lo, "g");
const $o = new RegExp("^" + Ie + "$"), Oo = new RegExp("^" + xn + "$"), Fo = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
ce.testKanji = function(t) {
  return $o.test(t);
};
ce.testNumeric = function(t) {
  return Oo.test(t);
};
ce.testAlphanumeric = function(t) {
  return Fo.test(t);
};
(function(e) {
  const t = Mt, n = ce;
  e.NUMERIC = {
    id: "Numeric",
    bit: 1,
    ccBits: [10, 12, 14]
  }, e.ALPHANUMERIC = {
    id: "Alphanumeric",
    bit: 2,
    ccBits: [9, 11, 13]
  }, e.BYTE = {
    id: "Byte",
    bit: 4,
    ccBits: [8, 16, 16]
  }, e.KANJI = {
    id: "Kanji",
    bit: 8,
    ccBits: [8, 10, 12]
  }, e.MIXED = {
    bit: -1
  }, e.getCharCountIndicator = function(s, i) {
    if (!s.ccBits) throw new Error("Invalid mode: " + s);
    if (!t.isValid(i))
      throw new Error("Invalid version: " + i);
    return i >= 1 && i < 10 ? s.ccBits[0] : i < 27 ? s.ccBits[1] : s.ccBits[2];
  }, e.getBestModeForData = function(s) {
    return n.testNumeric(s) ? e.NUMERIC : n.testAlphanumeric(s) ? e.ALPHANUMERIC : n.testKanji(s) ? e.KANJI : e.BYTE;
  }, e.toString = function(s) {
    if (s && s.id) return s.id;
    throw new Error("Invalid mode");
  }, e.isValid = function(s) {
    return s && s.bit && s.ccBits;
  };
  function a(r) {
    if (typeof r != "string")
      throw new Error("Param is not a string");
    switch (r.toLowerCase()) {
      case "numeric":
        return e.NUMERIC;
      case "alphanumeric":
        return e.ALPHANUMERIC;
      case "kanji":
        return e.KANJI;
      case "byte":
        return e.BYTE;
      default:
        throw new Error("Unknown mode: " + r);
    }
  }
  e.from = function(s, i) {
    if (e.isValid(s))
      return s;
    try {
      return a(s);
    } catch {
      return i;
    }
  };
})(he);
(function(e) {
  const t = ae, n = tt, a = et, r = he, s = Mt, i = 7973, c = t.getBCHDigit(i);
  function d(b, f, x) {
    for (let k = 1; k <= 40; k++)
      if (f <= e.getCapacity(k, x, b))
        return k;
  }
  function p(b, f) {
    return r.getCharCountIndicator(b, f) + 4;
  }
  function h(b, f) {
    let x = 0;
    return b.forEach(function(k) {
      const C = p(k.mode, f);
      x += C + k.getBitsLength();
    }), x;
  }
  function g(b, f) {
    for (let x = 1; x <= 40; x++)
      if (h(b, x) <= e.getCapacity(x, f, r.MIXED))
        return x;
  }
  e.from = function(f, x) {
    return s.isValid(f) ? parseInt(f, 10) : x;
  }, e.getCapacity = function(f, x, k) {
    if (!s.isValid(f))
      throw new Error("Invalid QR Code version");
    typeof k > "u" && (k = r.BYTE);
    const C = t.getSymbolTotalCodewords(f), w = n.getTotalCodewordsCount(f, x), m = (C - w) * 8;
    if (k === r.MIXED) return m;
    const y = m - p(k, f);
    switch (k) {
      case r.NUMERIC:
        return Math.floor(y / 10 * 3);
      case r.ALPHANUMERIC:
        return Math.floor(y / 11 * 2);
      case r.KANJI:
        return Math.floor(y / 13);
      case r.BYTE:
      default:
        return Math.floor(y / 8);
    }
  }, e.getBestVersionForData = function(f, x) {
    let k;
    const C = a.from(x, a.M);
    if (Array.isArray(f)) {
      if (f.length > 1)
        return g(f, C);
      if (f.length === 0)
        return 1;
      k = f[0];
    } else
      k = f;
    return d(k.mode, k.getLength(), C);
  }, e.getEncodedBits = function(f) {
    if (!s.isValid(f) || f < 7)
      throw new Error("Invalid QR Code version");
    let x = f << 12;
    for (; t.getBCHDigit(x) - c >= 0; )
      x ^= i << t.getBCHDigit(x) - c;
    return f << 12 | x;
  };
})(wn);
var Nn = {};
const bt = ae, vn = 1335, jo = 21522, Ht = bt.getBCHDigit(vn);
Nn.getEncodedBits = function(t, n) {
  const a = t.bit << 3 | n;
  let r = a << 10;
  for (; bt.getBCHDigit(r) - Ht >= 0; )
    r ^= vn << bt.getBCHDigit(r) - Ht;
  return (a << 10 | r) ^ jo;
};
var kn = {};
const zo = he;
function Ne(e) {
  this.mode = zo.NUMERIC, this.data = e.toString();
}
Ne.getBitsLength = function(t) {
  return 10 * Math.floor(t / 3) + (t % 3 ? t % 3 * 3 + 1 : 0);
};
Ne.prototype.getLength = function() {
  return this.data.length;
};
Ne.prototype.getBitsLength = function() {
  return Ne.getBitsLength(this.data.length);
};
Ne.prototype.write = function(t) {
  let n, a, r;
  for (n = 0; n + 3 <= this.data.length; n += 3)
    a = this.data.substr(n, 3), r = parseInt(a, 10), t.put(r, 10);
  const s = this.data.length - n;
  s > 0 && (a = this.data.substr(n), r = parseInt(a, 10), t.put(r, s * 3 + 1));
};
var qo = Ne;
const Yo = he, it = [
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
function ve(e) {
  this.mode = Yo.ALPHANUMERIC, this.data = e;
}
ve.getBitsLength = function(t) {
  return 11 * Math.floor(t / 2) + 6 * (t % 2);
};
ve.prototype.getLength = function() {
  return this.data.length;
};
ve.prototype.getBitsLength = function() {
  return ve.getBitsLength(this.data.length);
};
ve.prototype.write = function(t) {
  let n;
  for (n = 0; n + 2 <= this.data.length; n += 2) {
    let a = it.indexOf(this.data[n]) * 45;
    a += it.indexOf(this.data[n + 1]), t.put(a, 11);
  }
  this.data.length % 2 && t.put(it.indexOf(this.data[n]), 6);
};
var Ho = ve;
const Wo = he;
function ke(e) {
  this.mode = Wo.BYTE, typeof e == "string" ? this.data = new TextEncoder().encode(e) : this.data = new Uint8Array(e);
}
ke.getBitsLength = function(t) {
  return t * 8;
};
ke.prototype.getLength = function() {
  return this.data.length;
};
ke.prototype.getBitsLength = function() {
  return ke.getBitsLength(this.data.length);
};
ke.prototype.write = function(e) {
  for (let t = 0, n = this.data.length; t < n; t++)
    e.put(this.data[t], 8);
};
var Vo = ke;
const Go = he, Ko = ae;
function _e(e) {
  this.mode = Go.KANJI, this.data = e;
}
_e.getBitsLength = function(t) {
  return t * 13;
};
_e.prototype.getLength = function() {
  return this.data.length;
};
_e.prototype.getBitsLength = function() {
  return _e.getBitsLength(this.data.length);
};
_e.prototype.write = function(e) {
  let t;
  for (t = 0; t < this.data.length; t++) {
    let n = Ko.toSJIS(this.data[t]);
    if (n >= 33088 && n <= 40956)
      n -= 33088;
    else if (n >= 57408 && n <= 60351)
      n -= 49472;
    else
      throw new Error(
        "Invalid SJIS character: " + this.data[t] + `
Make sure your charset is UTF-8`
      );
    n = (n >>> 8 & 255) * 192 + (n & 255), e.put(n, 13);
  }
};
var Qo = _e, _n = { exports: {} };
(function(e) {
  var t = {
    single_source_shortest_paths: function(n, a, r) {
      var s = {}, i = {};
      i[a] = 0;
      var c = t.PriorityQueue.make();
      c.push(a, 0);
      for (var d, p, h, g, b, f, x, k, C; !c.empty(); ) {
        d = c.pop(), p = d.value, g = d.cost, b = n[p] || {};
        for (h in b)
          b.hasOwnProperty(h) && (f = b[h], x = g + f, k = i[h], C = typeof i[h] > "u", (C || k > x) && (i[h] = x, c.push(h, x), s[h] = p));
      }
      if (typeof r < "u" && typeof i[r] > "u") {
        var w = ["Could not find a path from ", a, " to ", r, "."].join("");
        throw new Error(w);
      }
      return s;
    },
    extract_shortest_path_from_predecessor_list: function(n, a) {
      for (var r = [], s = a; s; )
        r.push(s), n[s], s = n[s];
      return r.reverse(), r;
    },
    find_path: function(n, a, r) {
      var s = t.single_source_shortest_paths(n, a, r);
      return t.extract_shortest_path_from_predecessor_list(
        s,
        r
      );
    },
    /**
     * A very naive priority queue implementation.
     */
    PriorityQueue: {
      make: function(n) {
        var a = t.PriorityQueue, r = {}, s;
        n = n || {};
        for (s in a)
          a.hasOwnProperty(s) && (r[s] = a[s]);
        return r.queue = [], r.sorter = n.sorter || a.default_sorter, r;
      },
      default_sorter: function(n, a) {
        return n.cost - a.cost;
      },
      /**
       * Add a new item to the queue and ensure the highest priority element
       * is at the front of the queue.
       */
      push: function(n, a) {
        var r = { value: n, cost: a };
        this.queue.push(r), this.queue.sort(this.sorter);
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
  e.exports = t;
})(_n);
var Jo = _n.exports;
(function(e) {
  const t = he, n = qo, a = Ho, r = Vo, s = Qo, i = ce, c = ae, d = Jo;
  function p(w) {
    return unescape(encodeURIComponent(w)).length;
  }
  function h(w, m, y) {
    const v = [];
    let E;
    for (; (E = w.exec(y)) !== null; )
      v.push({
        data: E[0],
        index: E.index,
        mode: m,
        length: E[0].length
      });
    return v;
  }
  function g(w) {
    const m = h(i.NUMERIC, t.NUMERIC, w), y = h(i.ALPHANUMERIC, t.ALPHANUMERIC, w);
    let v, E;
    return c.isKanjiModeEnabled() ? (v = h(i.BYTE, t.BYTE, w), E = h(i.KANJI, t.KANJI, w)) : (v = h(i.BYTE_KANJI, t.BYTE, w), E = []), m.concat(y, v, E).sort(function(M, L) {
      return M.index - L.index;
    }).map(function(M) {
      return {
        data: M.data,
        mode: M.mode,
        length: M.length
      };
    });
  }
  function b(w, m) {
    switch (m) {
      case t.NUMERIC:
        return n.getBitsLength(w);
      case t.ALPHANUMERIC:
        return a.getBitsLength(w);
      case t.KANJI:
        return s.getBitsLength(w);
      case t.BYTE:
        return r.getBitsLength(w);
    }
  }
  function f(w) {
    return w.reduce(function(m, y) {
      const v = m.length - 1 >= 0 ? m[m.length - 1] : null;
      return v && v.mode === y.mode ? (m[m.length - 1].data += y.data, m) : (m.push(y), m);
    }, []);
  }
  function x(w) {
    const m = [];
    for (let y = 0; y < w.length; y++) {
      const v = w[y];
      switch (v.mode) {
        case t.NUMERIC:
          m.push([
            v,
            { data: v.data, mode: t.ALPHANUMERIC, length: v.length },
            { data: v.data, mode: t.BYTE, length: v.length }
          ]);
          break;
        case t.ALPHANUMERIC:
          m.push([
            v,
            { data: v.data, mode: t.BYTE, length: v.length }
          ]);
          break;
        case t.KANJI:
          m.push([
            v,
            { data: v.data, mode: t.BYTE, length: p(v.data) }
          ]);
          break;
        case t.BYTE:
          m.push([
            { data: v.data, mode: t.BYTE, length: p(v.data) }
          ]);
      }
    }
    return m;
  }
  function k(w, m) {
    const y = {}, v = { start: {} };
    let E = ["start"];
    for (let _ = 0; _ < w.length; _++) {
      const M = w[_], L = [];
      for (let D = 0; D < M.length; D++) {
        const F = M[D], I = "" + _ + D;
        L.push(I), y[I] = { node: F, lastCount: 0 }, v[I] = {};
        for (let A = 0; A < E.length; A++) {
          const R = E[A];
          y[R] && y[R].node.mode === F.mode ? (v[R][I] = b(y[R].lastCount + F.length, F.mode) - b(y[R].lastCount, F.mode), y[R].lastCount += F.length) : (y[R] && (y[R].lastCount = F.length), v[R][I] = b(F.length, F.mode) + 4 + t.getCharCountIndicator(F.mode, m));
        }
      }
      E = L;
    }
    for (let _ = 0; _ < E.length; _++)
      v[E[_]].end = 0;
    return { map: v, table: y };
  }
  function C(w, m) {
    let y;
    const v = t.getBestModeForData(w);
    if (y = t.from(m, v), y !== t.BYTE && y.bit < v.bit)
      throw new Error('"' + w + '" cannot be encoded with mode ' + t.toString(y) + `.
 Suggested mode is: ` + t.toString(v));
    switch (y === t.KANJI && !c.isKanjiModeEnabled() && (y = t.BYTE), y) {
      case t.NUMERIC:
        return new n(w);
      case t.ALPHANUMERIC:
        return new a(w);
      case t.KANJI:
        return new s(w);
      case t.BYTE:
        return new r(w);
    }
  }
  e.fromArray = function(m) {
    return m.reduce(function(y, v) {
      return typeof v == "string" ? y.push(C(v, null)) : v.data && y.push(C(v.data, v.mode)), y;
    }, []);
  }, e.fromString = function(m, y) {
    const v = g(m, c.isKanjiModeEnabled()), E = x(v), _ = k(E, y), M = d.find_path(_.map, "start", "end"), L = [];
    for (let D = 1; D < M.length - 1; D++)
      L.push(_.table[M[D]].node);
    return e.fromArray(f(L));
  }, e.rawSplit = function(m) {
    return e.fromArray(
      g(m, c.isKanjiModeEnabled())
    );
  };
})(kn);
const at = ae, lt = et, Xo = Bo, Zo = Io, er = hn, tr = fn, yt = gn, wt = tt, nr = Ro, Qe = wn, ar = Nn, or = he, ct = kn;
function rr(e, t) {
  const n = e.size, a = tr.getPositions(t);
  for (let r = 0; r < a.length; r++) {
    const s = a[r][0], i = a[r][1];
    for (let c = -1; c <= 7; c++)
      if (!(s + c <= -1 || n <= s + c))
        for (let d = -1; d <= 7; d++)
          i + d <= -1 || n <= i + d || (c >= 0 && c <= 6 && (d === 0 || d === 6) || d >= 0 && d <= 6 && (c === 0 || c === 6) || c >= 2 && c <= 4 && d >= 2 && d <= 4 ? e.set(s + c, i + d, !0, !0) : e.set(s + c, i + d, !1, !0));
  }
}
function sr(e) {
  const t = e.size;
  for (let n = 8; n < t - 8; n++) {
    const a = n % 2 === 0;
    e.set(n, 6, a, !0), e.set(6, n, a, !0);
  }
}
function ir(e, t) {
  const n = er.getPositions(t);
  for (let a = 0; a < n.length; a++) {
    const r = n[a][0], s = n[a][1];
    for (let i = -2; i <= 2; i++)
      for (let c = -2; c <= 2; c++)
        i === -2 || i === 2 || c === -2 || c === 2 || i === 0 && c === 0 ? e.set(r + i, s + c, !0, !0) : e.set(r + i, s + c, !1, !0);
  }
}
function lr(e, t) {
  const n = e.size, a = Qe.getEncodedBits(t);
  let r, s, i;
  for (let c = 0; c < 18; c++)
    r = Math.floor(c / 3), s = c % 3 + n - 8 - 3, i = (a >> c & 1) === 1, e.set(r, s, i, !0), e.set(s, r, i, !0);
}
function dt(e, t, n) {
  const a = e.size, r = ar.getEncodedBits(t, n);
  let s, i;
  for (s = 0; s < 15; s++)
    i = (r >> s & 1) === 1, s < 6 ? e.set(s, 8, i, !0) : s < 8 ? e.set(s + 1, 8, i, !0) : e.set(a - 15 + s, 8, i, !0), s < 8 ? e.set(8, a - s - 1, i, !0) : s < 9 ? e.set(8, 15 - s - 1 + 1, i, !0) : e.set(8, 15 - s - 1, i, !0);
  e.set(a - 8, 8, 1, !0);
}
function cr(e, t) {
  const n = e.size;
  let a = -1, r = n - 1, s = 7, i = 0;
  for (let c = n - 1; c > 0; c -= 2)
    for (c === 6 && c--; ; ) {
      for (let d = 0; d < 2; d++)
        if (!e.isReserved(r, c - d)) {
          let p = !1;
          i < t.length && (p = (t[i] >>> s & 1) === 1), e.set(r, c - d, p), s--, s === -1 && (i++, s = 7);
        }
      if (r += a, r < 0 || n <= r) {
        r -= a, a = -a;
        break;
      }
    }
}
function dr(e, t, n) {
  const a = new Xo();
  n.forEach(function(d) {
    a.put(d.mode.bit, 4), a.put(d.getLength(), or.getCharCountIndicator(d.mode, e)), d.write(a);
  });
  const r = at.getSymbolTotalCodewords(e), s = wt.getTotalCodewordsCount(e, t), i = (r - s) * 8;
  for (a.getLengthInBits() + 4 <= i && a.put(0, 4); a.getLengthInBits() % 8 !== 0; )
    a.putBit(0);
  const c = (i - a.getLengthInBits()) / 8;
  for (let d = 0; d < c; d++)
    a.put(d % 2 ? 17 : 236, 8);
  return ur(a, e, t);
}
function ur(e, t, n) {
  const a = at.getSymbolTotalCodewords(t), r = wt.getTotalCodewordsCount(t, n), s = a - r, i = wt.getBlocksCount(t, n), c = a % i, d = i - c, p = Math.floor(a / i), h = Math.floor(s / i), g = h + 1, b = p - h, f = new nr(b);
  let x = 0;
  const k = new Array(i), C = new Array(i);
  let w = 0;
  const m = new Uint8Array(e.buffer);
  for (let M = 0; M < i; M++) {
    const L = M < d ? h : g;
    k[M] = m.slice(x, x + L), C[M] = f.encode(k[M]), x += L, w = Math.max(w, L);
  }
  const y = new Uint8Array(a);
  let v = 0, E, _;
  for (E = 0; E < w; E++)
    for (_ = 0; _ < i; _++)
      E < k[_].length && (y[v++] = k[_][E]);
  for (E = 0; E < b; E++)
    for (_ = 0; _ < i; _++)
      y[v++] = C[_][E];
  return y;
}
function pr(e, t, n, a) {
  let r;
  if (Array.isArray(e))
    r = ct.fromArray(e);
  else if (typeof e == "string") {
    let p = t;
    if (!p) {
      const h = ct.rawSplit(e);
      p = Qe.getBestVersionForData(h, n);
    }
    r = ct.fromString(e, p || 40);
  } else
    throw new Error("Invalid data");
  const s = Qe.getBestVersionForData(r, n);
  if (!s)
    throw new Error("The amount of data is too big to be stored in a QR Code");
  if (!t)
    t = s;
  else if (t < s)
    throw new Error(
      `
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: ` + s + `.
`
    );
  const i = dr(t, n, r), c = at.getSymbolSize(t), d = new Zo(c);
  return rr(d, t), sr(d), ir(d, t), dt(d, n, 0), t >= 7 && lr(d, t), cr(d, i), isNaN(a) && (a = yt.getBestMask(
    d,
    dt.bind(null, d, n)
  )), yt.applyMask(a, d), dt(d, n, a), {
    modules: d,
    version: t,
    errorCorrectionLevel: n,
    maskPattern: a,
    segments: r
  };
}
pn.create = function(t, n) {
  if (typeof t > "u" || t === "")
    throw new Error("No input text");
  let a = lt.M, r, s;
  return typeof n < "u" && (a = lt.from(n.errorCorrectionLevel, lt.M), r = Qe.from(n.version), s = yt.from(n.maskPattern), n.toSJISFunc && at.setToSJISFunction(n.toSJISFunc)), pr(t, r, a, s);
};
var Cn = {}, Pt = {};
(function(e) {
  function t(n) {
    if (typeof n == "number" && (n = n.toString()), typeof n != "string")
      throw new Error("Color should be defined as hex string");
    let a = n.slice().replace("#", "").split("");
    if (a.length < 3 || a.length === 5 || a.length > 8)
      throw new Error("Invalid hex color: " + n);
    (a.length === 3 || a.length === 4) && (a = Array.prototype.concat.apply([], a.map(function(s) {
      return [s, s];
    }))), a.length === 6 && a.push("F", "F");
    const r = parseInt(a.join(""), 16);
    return {
      r: r >> 24 & 255,
      g: r >> 16 & 255,
      b: r >> 8 & 255,
      a: r & 255,
      hex: "#" + a.slice(0, 6).join("")
    };
  }
  e.getOptions = function(a) {
    a || (a = {}), a.color || (a.color = {});
    const r = typeof a.margin > "u" || a.margin === null || a.margin < 0 ? 4 : a.margin, s = a.width && a.width >= 21 ? a.width : void 0, i = a.scale || 4;
    return {
      width: s,
      scale: s ? 4 : i,
      margin: r,
      color: {
        dark: t(a.color.dark || "#000000ff"),
        light: t(a.color.light || "#ffffffff")
      },
      type: a.type,
      rendererOpts: a.rendererOpts || {}
    };
  }, e.getScale = function(a, r) {
    return r.width && r.width >= a + r.margin * 2 ? r.width / (a + r.margin * 2) : r.scale;
  }, e.getImageWidth = function(a, r) {
    const s = e.getScale(a, r);
    return Math.floor((a + r.margin * 2) * s);
  }, e.qrToImageData = function(a, r, s) {
    const i = r.modules.size, c = r.modules.data, d = e.getScale(i, s), p = Math.floor((i + s.margin * 2) * d), h = s.margin * d, g = [s.color.light, s.color.dark];
    for (let b = 0; b < p; b++)
      for (let f = 0; f < p; f++) {
        let x = (b * p + f) * 4, k = s.color.light;
        if (b >= h && f >= h && b < p - h && f < p - h) {
          const C = Math.floor((b - h) / d), w = Math.floor((f - h) / d);
          k = g[c[C * i + w] ? 1 : 0];
        }
        a[x++] = k.r, a[x++] = k.g, a[x++] = k.b, a[x] = k.a;
      }
  };
})(Pt);
(function(e) {
  const t = Pt;
  function n(r, s, i) {
    r.clearRect(0, 0, s.width, s.height), s.style || (s.style = {}), s.height = i, s.width = i, s.style.height = i + "px", s.style.width = i + "px";
  }
  function a() {
    try {
      return document.createElement("canvas");
    } catch {
      throw new Error("You need to specify a canvas element");
    }
  }
  e.render = function(s, i, c) {
    let d = c, p = i;
    typeof d > "u" && (!i || !i.getContext) && (d = i, i = void 0), i || (p = a()), d = t.getOptions(d);
    const h = t.getImageWidth(s.modules.size, d), g = p.getContext("2d"), b = g.createImageData(h, h);
    return t.qrToImageData(b.data, s, d), n(g, p, h), g.putImageData(b, 0, 0), p;
  }, e.renderToDataURL = function(s, i, c) {
    let d = c;
    typeof d > "u" && (!i || !i.getContext) && (d = i, i = void 0), d || (d = {});
    const p = e.render(s, i, d), h = d.type || "image/png", g = d.rendererOpts || {};
    return p.toDataURL(h, g.quality);
  };
})(Cn);
var En = {};
const mr = Pt;
function Wt(e, t) {
  const n = e.a / 255, a = t + '="' + e.hex + '"';
  return n < 1 ? a + " " + t + '-opacity="' + n.toFixed(2).slice(1) + '"' : a;
}
function ut(e, t, n) {
  let a = e + t;
  return typeof n < "u" && (a += " " + n), a;
}
function hr(e, t, n) {
  let a = "", r = 0, s = !1, i = 0;
  for (let c = 0; c < e.length; c++) {
    const d = Math.floor(c % t), p = Math.floor(c / t);
    !d && !s && (s = !0), e[c] ? (i++, c > 0 && d > 0 && e[c - 1] || (a += s ? ut("M", d + n, 0.5 + p + n) : ut("m", r, 0), r = 0, s = !1), d + 1 < t && e[c + 1] || (a += ut("h", i), i = 0)) : r++;
  }
  return a;
}
En.render = function(t, n, a) {
  const r = mr.getOptions(n), s = t.modules.size, i = t.modules.data, c = s + r.margin * 2, d = r.color.light.a ? "<path " + Wt(r.color.light, "fill") + ' d="M0 0h' + c + "v" + c + 'H0z"/>' : "", p = "<path " + Wt(r.color.dark, "stroke") + ' d="' + hr(i, s, r.margin) + '"/>', h = 'viewBox="0 0 ' + c + " " + c + '"', b = '<svg xmlns="http://www.w3.org/2000/svg" ' + (r.width ? 'width="' + r.width + '" height="' + r.width + '" ' : "") + h + ' shape-rendering="crispEdges">' + d + p + `</svg>
`;
  return typeof a == "function" && a(null, b), b;
};
const fr = Po, xt = pn, Sn = Cn, gr = En;
function At(e, t, n, a, r) {
  const s = [].slice.call(arguments, 1), i = s.length, c = typeof s[i - 1] == "function";
  if (!c && !fr())
    throw new Error("Callback required as last argument");
  if (c) {
    if (i < 2)
      throw new Error("Too few arguments provided");
    i === 2 ? (r = n, n = t, t = a = void 0) : i === 3 && (t.getContext && typeof r > "u" ? (r = a, a = void 0) : (r = a, a = n, n = t, t = void 0));
  } else {
    if (i < 1)
      throw new Error("Too few arguments provided");
    return i === 1 ? (n = t, t = a = void 0) : i === 2 && !t.getContext && (a = n, n = t, t = void 0), new Promise(function(d, p) {
      try {
        const h = xt.create(n, a);
        d(e(h, t, a));
      } catch (h) {
        p(h);
      }
    });
  }
  try {
    const d = xt.create(n, a);
    r(null, e(d, t, a));
  } catch (d) {
    r(d);
  }
}
De.create = xt.create;
De.toCanvas = At.bind(null, Sn.render);
De.toDataURL = At.bind(null, Sn.renderToDataURL);
De.toString = At.bind(null, function(e, t, n) {
  return gr.render(e, n);
});
const pt = (e) => `https://app.oneworldlabs.ai/tour/?c=${e}`;
function qr() {
  const { lang: e } = O(), t = le(), { id: n = "" } = Ce(), a = Be(() => Zt(n), [n]), r = K(null);
  if (V(() => {
    a && r.current && De.toCanvas(r.current, pt(a.code), { width: 520, margin: 2, errorCorrectionLevel: "Q" }).then(() => {
      const i = r.current?.style;
      i && (i.width = "100%", i.maxWidth = "260px", i.height = "auto");
    });
  }, [a]), !a) return null;
  const s = () => {
    const i = document.createElement("a");
    i.download = `QR ${a.title}.png`, i.href = r.current.toDataURL("image/png"), i.click();
  };
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { back: () => t("/rides/tours/mine"), children: l(e, "Your QR code", "Su código QR") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-5 text-center", children: [
      /* @__PURE__ */ o("h2", { className: "text-[18px] font-extrabold", children: a.title }),
      /* @__PURE__ */ o("canvas", { ref: r, className: "mx-auto mt-3 rounded-2xl", "aria-label": pt(a.code) }),
      /* @__PURE__ */ o("p", { className: "mt-3 text-[15px] font-bold", style: { textWrap: "balance" }, children: l(e, "Scan, choose the time, get your ticket", "Escanee, elija la hora, reciba su tiquete") })
    ] }),
    /* @__PURE__ */ u("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ o("button", { type: "button", onClick: s, className: "btn-primary", children: l(e, "Save", "Guardar") }),
      /* @__PURE__ */ o("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(pt(a.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Copy link", "Copiar enlace") })
    ] }),
    /* @__PURE__ */ o("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(e, "Put it on the bus, on flyers and on your website. It never changes, even if you change the times.", "Póngalo en el bus, en volantes y en su página web. No cambia nunca, aunque cambie las horas.") })
  ] });
}
function Yr() {
  const { lang: e } = O(), { departure: t = "" } = Ce(), [n, a] = N(0), [r, s] = N(""), [i, c] = N(""), [d, p] = N(""), { data: h, error: g } = fe(() => Ia(t), [t, n]), [b, f] = N(null);
  h && h !== b && f(h);
  const x = h ?? b;
  if (!x) return g ? /* @__PURE__ */ o(G, { children: Y(g, e) }) : null;
  const k = x.people.reduce((m, y) => m + y.aboard, 0);
  async function C(m, y) {
    c(m.registration_id), s("");
    try {
      const v = await Da(t, m.registration_id, y);
      v.ok || s(v.reason === "not_paid" ? l(e, "Not paid yet.", "Todavía no ha pagado.") : v.reason === "already_aboard" ? l(e, "Everyone on this ticket is already aboard.", "Todos los de este tiquete ya subieron.") : v.reason === "other_departure" && v.starts_at ? U(e, "This ticket is for {0}, bus {1}.", "Este tiquete es para las {0}, bus {1}.", [ne(v.starts_at, e, "America/Bogota"), v.bus]) : l(e, "This ticket is not valid.", "Este tiquete no es válido."));
    } catch (v) {
      s(Y(v, e));
    }
    c(""), a((v) => v + 1);
  }
  async function w(m) {
    c(m.registration_id), s("");
    try {
      await Ra(m.registration_id, "cash");
    } catch (y) {
      s(Y(y, e));
    }
    c(""), p(""), a((y) => y + 1);
  }
  return /* @__PURE__ */ u("div", { className: "pb-24", children: [
    /* @__PURE__ */ o(J, { children: `Bus ${x.bus} · ${ne(x.starts_at, e, "America/Bogota")}` }),
    x.status === "cancelled" && /* @__PURE__ */ o(G, { children: l(e, "This departure was cancelled.", "Esta salida se canceló.") }),
    /* @__PURE__ */ u("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ o("p", { className: "text-[15px] font-bold", children: x.tour }),
      /* @__PURE__ */ u("p", { className: "mt-1 text-[30px] font-extrabold leading-none", children: [
        k,
        " ",
        /* @__PURE__ */ o("span", { className: "text-[16px] opacity-60", children: U(e, "of {0} aboard", "de {0} a bordo", [x.sold]) })
      ] }),
      /* @__PURE__ */ o("div", { className: "mt-3 h-2 overflow-hidden rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ o("div", { className: "h-full rounded-full bg-teal-deep dark:bg-teal", style: { width: `${x.sold ? k / x.sold * 100 : 0}%` } }) })
    ] }),
    /* @__PURE__ */ o(G, { children: r }),
    /* @__PURE__ */ o("ul", { className: "mt-3 space-y-2", children: x.people.map((m) => {
      const y = m.quantity - m.aboard;
      return /* @__PURE__ */ u("li", { className: "card flex items-center gap-2 !p-3", children: [
        /* @__PURE__ */ u("span", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ o("b", { className: "block text-[15px]", children: m.name }),
          /* @__PURE__ */ o("span", { className: "text-[13px] opacity-65", children: m.state === "held" ? l(e, "Reserved, not paid", "Reservado, sin pagar") : U(e, "{0} of {1} aboard", "{0} de {1} a bordo", [m.aboard, m.quantity]) })
        ] }),
        m.state === "held" && m.pay_mode === "direct" && x.status === "open" && (d === m.registration_id ? /* @__PURE__ */ o("button", { type: "button", disabled: !!i, onClick: () => w(m), className: "ow-tap min-h-11 rounded-xl bg-teal-deep px-3 text-[13.5px] font-extrabold text-white", children: U(e, "Yes, I have {0}", "Sí, recibí {0}", [te(m.total, x.currency, e)]) }) : /* @__PURE__ */ o("button", { type: "button", onClick: () => p(m.registration_id), className: "ow-tap h-11 rounded-xl bg-ink/5 px-3.5 font-extrabold dark:bg-white/10", children: l(e, "Paid", "Pagó") })),
        m.state === "confirmed" && y > 0 && x.status === "open" && /* @__PURE__ */ u(W, { children: [
          y > 1 && /* @__PURE__ */ o("button", { type: "button", disabled: !!i, onClick: () => C(m, 1), className: "ow-tap h-11 w-12 rounded-xl bg-ink/5 font-extrabold dark:bg-white/10", children: "+1" }),
          /* @__PURE__ */ o("button", { type: "button", disabled: !!i, onClick: () => C(m, y), className: "ow-tap h-11 rounded-xl bg-teal-deep px-3.5 font-extrabold text-white", children: y > 1 ? U(e, "All {0}", "Los {0}", [y]) : l(e, "Aboard", "Subió") })
        ] }),
        m.state === "confirmed" && y === 0 && /* @__PURE__ */ o("span", { className: "px-2 text-[14px] font-extrabold text-teal-deep dark:text-teal", children: l(e, "Aboard", "A bordo") })
      ] }, m.registration_id);
    }) })
  ] });
}
export {
  Yr as BoardList,
  Ur as BuyTour,
  Lr as CheckCompanies,
  Or as HireBus,
  Dr as MyBookings,
  Fr as MyHires,
  Br as MyTours,
  Rr as PayReturn,
  $r as PriceGuide,
  zr as ScheduleBuilder,
  Ir as TourList,
  qr as TourQr,
  jr as TourSetup
};
;(()=>{if(document.getElementById("ow-tours-css"))return;const s=document.createElement("style");s.id="ow-tours-css";s.textContent=".bottom-\\[calc\\(114px\\+env\\(safe-area-inset-bottom\\)\\)\\]{bottom:calc(114px + env(safe-area-inset-bottom))}.\\!mt-1{margin-top:.25rem!important}.aspect-\\[16\\/6\\]{aspect-ratio:16/6}.aspect-\\[16\\/9\\]{aspect-ratio:16/9}.min-h-\\[58px\\]{min-height:58px}.min-w-\\[58px\\]{min-width:58px}.\\!border-0{border-width:0!important}.\\!bg-\\[\\#FDF1DC\\]{background-color:rgb(253 241 220/var(--tw-bg-opacity,1))!important}.\\!bg-white{background-color:rgb(255 255 255/var(--tw-bg-opacity,1))!important}.from-\\[\\#C4161C\\]{--tw-gradient-from:#c4161c var(--tw-gradient-from-position);--tw-gradient-to:rgba(196,22,28,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}.via-\\[\\#E2711D\\]{--tw-gradient-to:rgba(226,113,29,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),#e2711d var(--tw-gradient-via-position),var(--tw-gradient-to)}.to-\\[\\#FFC20E\\]{--tw-gradient-to:#ffc20e var(--tw-gradient-to-position)}.\\!p-2{padding:.5rem!important}.\\!p-6{padding:1.5rem!important}.pb-44{padding-bottom:11rem}.pb-56{padding-bottom:14rem}.\\!text-\\[14\\.5px\\]{font-size:14.5px!important}.shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.10\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.30\\)\\]{--tw-shadow:0 1px 2px rgba(0,0,0,.1),0 6px 14px -6px rgba(0,0,0,.3);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.first-letter\\:uppercase:first-letter{text-transform:uppercase}.focus\\:ring-teal\\/50:focus{--tw-ring-color:rgba(21,194,178,.5)}.dark\\:\\!bg-\\[\\#1E2026\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(30 32 38/var(--tw-bg-opacity,1))!important}.dark\\:\\!bg-\\[\\#3A2A10\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(58 42 16/var(--tw-bg-opacity,1))!important}.dark\\:bg-teal:is(.dark *){--tw-bg-opacity:1;background-color:rgb(21 194 178/var(--tw-bg-opacity,1))}.dark\\:\\!text-ink:is(.dark *){--tw-text-opacity:1!important;color:rgb(11 15 26/var(--tw-text-opacity,1))!important}.dark\\:shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.5\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.7\\)\\]:is(.dark *){--tw-shadow:0 1px 2px rgba(0,0,0,.5),0 6px 14px -6px rgba(0,0,0,.7);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}@media (min-width:1024px){.lg\\:static{position:static}}.\\[\\&\\:\\:-webkit-calendar-picker-indicator\\]\\:hidden::-webkit-calendar-picker-indicator{display:none}";document.head.appendChild(s)})();
