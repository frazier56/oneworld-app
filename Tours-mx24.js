import { j as ht, a as kn, L as _n, al as Cn, X as En, f as Sn, W as Tn, c as Pn, b as Mn, d as Bn, b7 as An, u as In, s as Rn } from "./index-DpAwH6VP.js";
const r = ht.jsx, m = ht.jsxs, V = ht.Fragment, { useState: _, useEffect: G, useMemo: Ye, useRef: K, useCallback: Oo, useContext: jo, useId: jt, useLayoutEffect: zo, createContext: qo, createElement: Ho, Fragment: Yo, forwardRef: Vo, memo: Go, useReducer: Ko, Suspense: Wo, isValidElement: Jo, Children: Qo, cloneElement: Zo, useSyncExternalStore: Xo } = kn, ie = _n, de = En, Te = Cn, zt = () => [new URLSearchParams(Sn().search)], j = Mn, l = Tn, U = Pn, ye = (e, t) => typeof t == "string" ? t : t[e] ?? (e === "co" ? t.es : void 0) ?? t.en ?? Object.values(t)[0];
function Oe(e, t, n = !0) {
  const [a, o] = _(void 0);
  return G(() => {
    if (!n) return;
    let s = !0;
    return e().then((i) => {
      s && o(i);
    }).catch(() => {
      s && o(void 0);
    }), () => {
      s = !1;
    };
  }, t), a;
}
function Ve(e, t, n = !0, a) {
  const [o, s] = _(
    () => ({ data: void 0, error: null })
  ), [i, c] = _(0), [d, u] = _(0);
  return G(() => {
    if (!n) return;
    let p = !0;
    return s((y) => y.error ? { data: y.data, error: null } : y), i !== d && u(i), e().then((y) => {
      p && s({ data: y, error: null });
    }).catch((y) => {
      p && s((g) => ({ data: g.data, error: y ?? new Error("failed") }));
    }), () => {
      p = !1;
    };
  }, [...t, i]), {
    data: o.data,
    error: o.error,
    /* Loading is the honest middle: enabled, nothing back yet, and nothing has gone wrong. */
    loading: n && o.data === void 0 && !o.error,
    retry: () => c((p) => p + 1)
  };
}
const ft = Bn.createPortal;
function Dn({
  title: e,
  body: t,
  lang: n,
  className: a
}) {
  const [o, s] = _(!1), i = jt(), { lang: c } = j(), d = n ?? c;
  return G(() => {
    if (!o) return;
    const u = (y) => {
      y.key === "Escape" && s(!1);
    }, p = window.scrollY, w = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width
    };
    return document.body.style.overflow = "hidden", document.body.style.position = "fixed", document.body.style.top = `-${p}px`, document.body.style.width = "100%", window.addEventListener("keydown", u), () => {
      document.body.style.overflow = w.overflow, document.body.style.position = w.position, document.body.style.top = w.top, document.body.style.width = w.width, window.scrollTo({ top: p, left: 0, behavior: "instant" }), window.removeEventListener("keydown", u);
    };
  }, [o]), /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ r(
      "button",
      {
        type: "button",
        onClick: (u) => {
          u.preventDefault(), u.stopPropagation(), s(!0);
        },
        "aria-haspopup": "dialog",
        "aria-expanded": o,
        "aria-label": ye(d, { en: `What ${e} means`, es: `Qué significa: ${e}`, co: `Qué significa: ${e}`, de: `Was bedeutet ${e}?`, pt: `O que significa ${e}`, ru: `Что означает ${e}`, zh: `${e}是什么意思` }),
        className: `ow-tap -my-2 -mr-1 inline-grid h-11 w-11 shrink-0 place-items-center align-middle ${a ?? ""}`,
        children: /* @__PURE__ */ r("span", { className: "grid h-[18px] w-[18px] place-items-center rounded-full border border-current text-[11px] font-black leading-none opacity-45", children: "i" })
      }
    ),
    o && ft(
      /* @__PURE__ */ r(
        "div",
        {
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": i,
          onClick: () => s(!1),
          className: "fixed inset-0 z-[130] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm",
          children: /* @__PURE__ */ m(
            "div",
            {
              onClick: (u) => u.stopPropagation(),
              className: "glass-modal max-h-[80svh] w-full max-w-sm overflow-y-auto rounded-3xl p-5",
              children: [
                /* @__PURE__ */ m("div", { className: "flex items-start justify-between gap-3", children: [
                  /* @__PURE__ */ r("h2", { id: i, className: "min-w-0 text-[16px] font-black leading-tight tracking-tight", children: e }),
                  /* @__PURE__ */ r(
                    "button",
                    {
                      type: "button",
                      onClick: () => s(!1),
                      "aria-label": ye(d, { en: "Close", es: "Cerrar", co: "Cerrar", de: "Schließen", pt: "Fechar", ru: "Закрыть", zh: "关闭" }),
                      className: "ow-tap grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/5 dark:bg-white/10",
                      children: /* @__PURE__ */ r(
                        "svg",
                        {
                          width: "16",
                          height: "16",
                          viewBox: "0 0 24 24",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "2.2",
                          strokeLinecap: "round",
                          children: /* @__PURE__ */ r("path", { d: "M18 6 6 18M6 6l12 12" })
                        }
                      )
                    }
                  )
                ] }),
                /* @__PURE__ */ r("p", { className: "mt-2.5 text-[13.5px] leading-relaxed opacity-80", children: t })
              ]
            }
          )
        }
      ),
      document.body
    )
  ] });
}
const Ln = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, gt = (e, t, n) => /* @__PURE__ */ r("svg", { width: e, height: e, viewBox: "0 0 24 24", className: t, "aria-hidden": !0, ...Ln, children: n }), $n = ({ size: e = 18, className: t }) => gt(e, t, /* @__PURE__ */ m(V, { children: [
  /* @__PURE__ */ r("path", { d: "M12 21.2s6.6-6.1 6.6-10.6a6.6 6.6 0 1 0-13.2 0C5.4 15.1 12 21.2 12 21.2z" }),
  /* @__PURE__ */ r("circle", { cx: "12", cy: "10.4", r: "2.5" })
] })), Fn = ({ size: e = 18, className: t }) => gt(e, t, /* @__PURE__ */ m(V, { children: [
  /* @__PURE__ */ r("rect", { x: "3", y: "5", width: "18", height: "16", rx: "2.4" }),
  /* @__PURE__ */ r("path", { d: "M8 2.8v4.4M16 2.8v4.4M3 10h18" })
] })), Un = ({ size: e = 18, className: t }) => gt(e, t, /* @__PURE__ */ m(V, { children: [
  /* @__PURE__ */ r("circle", { cx: "12", cy: "12", r: "9" }),
  /* @__PURE__ */ r("path", { d: "m8.2 12.3 2.6 2.6 5-5.4" })
] })), On = { en: "Less", es: "Menos", co: "Menos", de: "Weniger", pt: "Menos", ru: "Меньше", zh: "减少" }, jn = { en: "More", es: "Más", co: "Más", de: "Mehr", pt: "Mais", ru: "Больше", zh: "增加" }, zn = { en: "Value", es: "Valor", co: "Valor", de: "Wert", pt: "Valor", ru: "Значение", zh: "数值" }, qn = {
  en: "Optional",
  es: "Opcional",
  co: "Opcional",
  de: "Optional",
  pt: "Opcional",
  ru: "Необязательно",
  zh: "选填"
}, Hn = {
  en: "OPT",
  es: "OPC",
  co: "OPC",
  de: "OPT",
  pt: "OPC",
  ru: "НЕОБ.",
  zh: "选填"
};
function Yn({ short: e, className: t }) {
  const { lang: n } = j();
  return /* @__PURE__ */ r("span", { className: t, children: ye(n, e ? Hn : qn) });
}
function Be({
  label: e,
  hint: t,
  error: n,
  children: a,
  optional: o,
  lang: s
}) {
  return (
    /* This cannot be a wrapping <label>. It contains an InfoDot button and, for Stepper fields,
       two more buttons. Mobile browsers forward a tap anywhere in a label to its first labelable
       descendant, which made tapping the return-day number open the information dialog. */
    /* @__PURE__ */ m("div", { className: "flex h-full flex-col", children: [
      /* @__PURE__ */ r("span", { className: "label flex min-w-0 flex-col items-start gap-0.5", children: /* @__PURE__ */ m("span", { className: "flex min-w-0 max-w-full flex-wrap items-center gap-x-1 gap-y-0.5", children: [
        /* @__PURE__ */ r("span", { className: "min-w-0 break-words [overflow-wrap:anywhere]", children: e }),
        t && /* @__PURE__ */ r("span", { className: "shrink-0 leading-none", children: /* @__PURE__ */ r(Dn, { title: e, body: t, lang: s }) }),
        o && /* @__PURE__ */ r(Yn, { className: "shrink-0 rounded-full border border-ink/20 px-1.5 py-[2px] text-[10.5px] font-semibold normal-case leading-none opacity-80 dark:border-white/25" })
      ] }) }),
      /* @__PURE__ */ r("span", { className: "mt-auto block", children: a }),
      n && /* @__PURE__ */ r("span", { className: "mt-1 block text-[11.5px] font-semibold leading-relaxed text-red-500", children: n })
    ] })
  );
}
function bt({
  value: e,
  options: t,
  onChange: n,
  className: a = "",
  size: o = "md"
}) {
  const s = K(null), [i, c] = _(null);
  G(() => {
    const u = () => {
      const p = s.current;
      if (!p) return;
      const w = p.querySelector('[data-active="1"]');
      w && c({ left: w.offsetLeft, width: w.offsetWidth });
    };
    return u(), window.addEventListener("resize", u), document.fonts?.ready?.then?.(u), () => window.removeEventListener("resize", u);
  }, [e, t.length]);
  const d = o === "sm" ? "py-1.5 text-[12.5px]" : "py-2.5 text-[13.5px]";
  return /* @__PURE__ */ m(
    "div",
    {
      ref: s,
      role: "tablist",
      className: `relative flex rounded-2xl border border-ink/10 bg-ink/[0.07] p-1 dark:border-white/[0.12] dark:bg-black/30 ${a}`,
      children: [
        i && /* @__PURE__ */ r(
          "span",
          {
            "aria-hidden": !0,
            className: "absolute top-1 bottom-1 rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.10),0_6px_14px_-6px_rgba(0,0,0,0.30)] ring-1 ring-black/[0.06] transition-all duration-200 dark:bg-[#3B3E4B] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_6px_14px_-6px_rgba(0,0,0,0.7)] dark:ring-white/[0.16]",
            style: { left: i.left, width: i.width }
          }
        ),
        t.map((u) => /* @__PURE__ */ r(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": u.value === e,
            "data-active": u.value === e ? "1" : "0",
            onClick: () => n(u.value),
            className: `ow-tap relative z-[1] flex-1 rounded-xl px-2 font-bold transition ${d} ${u.value === e ? "font-extrabold text-ink dark:text-white" : "opacity-50"}`,
            children: u.label
          },
          u.value
        ))
      ]
    }
  );
}
function te({
  value: e,
  onChange: t,
  min: n = 0,
  max: a = 99,
  step: o = 1,
  coarse: s,
  suffix: i,
  placeholder: c = "—",
  editable: d = !1,
  inputLabel: u,
  zeroLabel: p
}) {
  const { lang: w } = j(), y = e === null || Number.isNaN(e), g = (A) => Math.min(a, Math.max(n, A)), h = (A) => o < 1 ? Number((Math.round(A / o) * o).toFixed(2)) : Math.round(A), k = (A) => t(g(h(A))), C = K(null), b = K(null), f = K(!1), x = K(0), N = K(e);
  N.current = e;
  const S = () => {
    const A = s ?? o * 10, M = x.current;
    return Math.max(1, Math.round(A * (M < 6 ? 1 : M < 18 ? 2.5 : 5)));
  }, v = () => {
    C.current != null && (window.clearTimeout(C.current), C.current = null), b.current != null && (window.clearInterval(b.current), b.current = null);
  }, T = (A, M) => {
    M.currentTarget.setPointerCapture?.(M.pointerId), f.current = !1, x.current = 0, C.current = window.setTimeout(() => {
      b.current = window.setInterval(() => {
        f.current = !0;
        const F = N.current == null || Number.isNaN(N.current) ? n : N.current;
        t(g(h(F + A * S()))), x.current += 1;
      }, 90);
    }, 380);
  }, R = (A) => {
    if (v(), f.current) {
      f.current = !1;
      return;
    }
    k((e ?? (A > 0 ? n - o : n)) + A * o);
  };
  G(() => v, []);
  const D = y ? "" : e === 0 && p ? p : Number.isInteger(e) ? String(e) : e.toLocaleString(w === "es" || w === "co" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }), I = "ow-tap grid h-12 w-12 shrink-0 select-none place-items-center text-[19px] font-black leading-none disabled:opacity-25 transition";
  return /* @__PURE__ */ m("div", { className: "flex h-12 items-stretch overflow-hidden rounded-xl border ow-edge", children: [
    /* @__PURE__ */ r(
      "button",
      {
        type: "button",
        "aria-label": ye(w, On),
        disabled: !y && e <= n,
        style: { touchAction: "none" },
        onPointerDown: (A) => T(-1, A),
        onPointerUp: () => R(-1),
        onPointerCancel: v,
        onPointerLeave: v,
        className: `${I} border-r border-ink/10 hover:bg-ink/[0.04] dark:border-white/[0.12] dark:hover:bg-white/[0.06]`,
        children: "−"
      }
    ),
    /* @__PURE__ */ m("div", { className: "flex min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden whitespace-nowrap bg-ink/[0.025] px-2 dark:bg-white/[0.04]", children: [
      d ? /* @__PURE__ */ r(
        "input",
        {
          type: "number",
          inputMode: "decimal",
          "aria-label": u ?? ye(w, zn),
          min: n,
          max: a,
          step: o,
          value: y ? "" : e ?? "",
          placeholder: c,
          onChange: (A) => {
            if (A.target.value === "") {
              t(null);
              return;
            }
            const M = Number(A.target.value);
            Number.isFinite(M) && t(M);
          },
          onBlur: () => {
            !y && e != null && k(e);
          },
          className: `min-w-0 flex-1 bg-transparent text-center font-extrabold leading-none tabular-nums outline-none ${y ? "opacity-45" : ""}`,
          style: { fontSize: Ze(String(y ? c ?? "" : e ?? ""), i) }
        }
      ) : /* @__PURE__ */ r(
        "span",
        {
          className: `font-extrabold leading-none tabular-nums ${y ? "opacity-45" : ""}`,
          style: { fontSize: Ze(String(y ? c ?? "" : D), i) },
          children: y ? c : D
        }
      ),
      i && !y && !(e === 0 && p) && /* @__PURE__ */ r(
        "span",
        {
          className: "font-semibold leading-none opacity-55",
          style: { fontSize: Ze(String(e ?? ""), i) * qt },
          children: i
        }
      )
    ] }),
    /* @__PURE__ */ r(
      "button",
      {
        type: "button",
        "aria-label": ye(w, jn),
        disabled: !y && e >= a,
        style: { touchAction: "none" },
        onPointerDown: (A) => T(1, A),
        onPointerUp: () => R(1),
        onPointerCancel: v,
        onPointerLeave: v,
        className: `${I} border-l border-ink/10 hover:bg-ink/[0.04] dark:border-white/[0.12] dark:hover:bg-white/[0.06]`,
        children: "+"
      }
    )
  ] });
}
function yt({
  on: e,
  onChange: t,
  label: n,
  note: a
}) {
  return /* @__PURE__ */ m(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": e,
      onClick: () => t(!e),
      className: "ow-edge ow-tap flex w-full items-start gap-3 rounded-xl border p-3 text-left transition hover:bg-brand/[0.04] ",
      children: [
        /* @__PURE__ */ r("span", { className: `mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border text-white transition ${e ? "border-transparent bg-brand" : "border-ink/30 dark:border-white/30"}`, children: e && /* @__PURE__ */ r(Un, { size: 12 }) }),
        /* @__PURE__ */ m("span", { className: "min-w-0", children: [
          /* @__PURE__ */ r("span", { className: "block text-[13.5px] font-bold", children: n }),
          a && /* @__PURE__ */ r("span", { className: "mt-0.5 block text-[11.5px] leading-relaxed opacity-55", children: a })
        ] })
      ]
    }
  );
}
const Vn = 46, Gn = 0.66, qt = 0.78, Kn = 0.62, Wn = 4, Qe = 16, Jn = 10;
function Ze(e, t) {
  const n = e ?? "", a = t ?? "";
  if (!n) return Qe;
  const o = n.length * Gn + (a ? a.length * Kn * qt : 0), s = Vn - (a ? Wn : 0);
  if (o <= 0) return Qe;
  const i = s / o;
  return Math.max(Jn, Math.min(Qe, Math.floor(i * 10) / 10));
}
const Qn = { sm: 16, md: 22, lg: 26 };
function st({
  dir: e = "down",
  size: t = "md",
  open: n,
  className: a = "",
  color: o = "currentColor"
}) {
  const s = Qn[t], c = { down: 0, left: 90, up: 180, right: 270 }[e] + (n ? 180 : 0);
  return /* @__PURE__ */ r(
    "svg",
    {
      width: s,
      height: s,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: o,
      strokeWidth: "2.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      className: `shrink-0 transition-transform duration-200 ${a}`,
      style: { transform: `rotate(${c}deg)` },
      children: /* @__PURE__ */ r("path", { d: "M6 9l6 6 6-6" })
    }
  );
}
function Zn(e, t) {
  const n = K(null), a = K(t);
  return a.current = t, G(() => {
    const o = n.current;
    if (!o) return;
    const s = document.activeElement instanceof HTMLElement ? document.activeElement : null, i = (p) => p.getClientRects().length > 0 && getComputedStyle(p).visibility !== "hidden", c = () => Array.from(o.querySelectorAll(
      'button,a[href],input,select,textarea,[tabindex],video[controls],audio[controls],[contenteditable="true"]'
    )).filter((p) => p.tabIndex >= 0 && !p.matches(":disabled,[inert], [inert] *") && i(p)), d = requestAnimationFrame(() => {
      o.contains(document.activeElement) || (c()[0] ?? o).focus({ preventScroll: !0 });
    }), u = (p) => {
      if (p.defaultPrevented) return;
      const w = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')).filter(i), y = w[w.length - 1];
      if (y && y !== o && !o.contains(y)) return;
      if (p.key === "Escape") {
        p.preventDefault(), p.stopPropagation(), a.current();
        return;
      }
      if (p.key !== "Tab") return;
      const g = c(), h = g[0], k = g[g.length - 1];
      if (!h) {
        p.preventDefault(), o.focus();
        return;
      }
      !o.contains(document.activeElement) || document.activeElement === o ? (p.preventDefault(), (p.shiftKey ? k : h).focus()) : p.shiftKey && document.activeElement === h ? (p.preventDefault(), k.focus()) : !p.shiftKey && document.activeElement === k && (p.preventDefault(), h.focus());
    };
    return document.addEventListener("keydown", u), () => {
      cancelAnimationFrame(d), document.removeEventListener("keydown", u), s?.isConnected && s.focus({ preventScroll: !0 });
    };
  }, [e]), n;
}
const Ht = {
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
}, Pt = {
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
}, Xn = {
  en: Ht,
  co: Pt,
  es: Pt,
  de: { choose: "Option auswählen", search: "Suchen…", searchOptions: "Optionen suchen", empty: "Keine passenden Optionen", date: "Datum auswählen", time: "Uhrzeit auswählen", hour: "Stunde", minute: "Minute", previousMonth: "Vorheriger Monat", nextMonth: "Nächster Monat" },
  ru: { choose: "Выберите вариант", search: "Поиск…", searchOptions: "Поиск вариантов", empty: "Подходящих вариантов нет", date: "Выберите дату", time: "Выберите время", hour: "Час", minute: "Минута", previousMonth: "Предыдущий месяц", nextMonth: "Следующий месяц" },
  zh: { choose: "选择选项", search: "搜索…", searchOptions: "搜索选项", empty: "没有匹配的选项", date: "选择日期", time: "选择时间", hour: "小时", minute: "分钟", previousMonth: "上个月", nextMonth: "下个月" },
  pt: { choose: "Escolha uma opção", search: "Buscar…", searchOptions: "Buscar opções", empty: "Nenhuma opção encontrada", date: "Escolha uma data", time: "Escolha um horário", hour: "Hora", minute: "Minuto", previousMonth: "Mês anterior", nextMonth: "Próximo mês" }
}, oe = (e) => Xn[e] ?? Ht, ea = (e) => e === "co" ? "es-CO" : e, Xe = /* @__PURE__ */ new Map(), Mt = /* @__PURE__ */ new Set();
typeof window < "u" && window.addEventListener("storage", (e) => {
  try {
    if (e.storageArea !== localStorage) return;
  } catch {
    return;
  }
  e.key === null ? (Xe.clear(), Mt.clear()) : (Mt.delete(e.key), e.newValue === null ? Xe.delete(e.key) : Xe.set(e.key, e.newValue));
});
const it = [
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
it.map((e) => e.code);
const ta = {
  en: "en-US",
  co: "es-CO",
  es: "es-ES",
  de: "de-DE",
  ru: "ru-RU",
  zh: "zh-CN",
  pt: "pt-BR"
}, na = (e) => ta[e] ?? "en-US";
function aa(e, t) {
  const n = na(t), a = e.toLocaleDateString(n, { month: "long", year: "numeric" });
  return a.charAt(0).toLocaleUpperCase(n) + a.slice(1);
}
(() => {
  const e = /* @__PURE__ */ new Map();
  for (const n of it) e.set(n.symbol, (e.get(n.symbol) ?? 0) + 1);
  const t = it.filter((n) => (e.get(n.symbol) ?? 0) > 1).map((n) => n.code);
  return new Set(t.filter((n) => n !== "USD"));
})();
function Yt({ children: e, onClose: t, label: n }) {
  const a = Zn(!0, t);
  return ft(
    /* @__PURE__ */ r(
      "div",
      {
        ref: a,
        tabIndex: -1,
        role: "dialog",
        "aria-modal": "true",
        "aria-label": n,
        className: "fixed inset-0 z-[2600] flex items-center justify-center bg-black/40 px-6",
        onClick: t,
        children: /* @__PURE__ */ r("div", { className: "glass-modal w-full max-w-[320px] rounded-3xl p-4 shadow-2xl", onClick: (o) => o.stopPropagation(), children: e })
      }
    ),
    document.body
  );
}
function oa({ value: e, onChange: t, invalid: n, min: a, max: o }) {
  const { lang: s } = j(), [i, c] = _(!1), [d, u] = _(() => {
    const f = e ? /* @__PURE__ */ new Date(e + "T00:00") : /* @__PURE__ */ new Date();
    return { y: f.getFullYear(), m: f.getMonth() };
  }), p = ea(s), w = a === void 0 ? (() => {
    const f = /* @__PURE__ */ new Date();
    return f.setHours(0, 0, 0, 0), f;
  })() : a ? /* @__PURE__ */ new Date(a + "T00:00") : null, y = o ? /* @__PURE__ */ new Date(o + "T00:00") : null, g = /* @__PURE__ */ new Date();
  g.setHours(0, 0, 0, 0);
  const h = Ye(() => {
    const f = new Date(d.y, d.m, 1), x = Array(f.getDay()).fill(null);
    for (let N = 1; N <= new Date(d.y, d.m + 1, 0).getDate(); N++) x.push(new Date(d.y, d.m, N));
    return x;
  }, [d]), k = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`, C = e ? (/* @__PURE__ */ new Date(e + "T00:00")).toLocaleDateString(p, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : oe(s).date, b = [...Array(7)].map((f, x) => new Date(2023, 0, x + 1).toLocaleDateString(p, { weekday: "narrow" }));
  return /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ m(
      "button",
      {
        type: "button",
        onClick: () => c(!0),
        className: `input flex items-center justify-between text-left ${e ? "" : "opacity-50"}${n ? " !border-red-400 ring-2 ring-red-300/50" : ""}`,
        children: [
          /* @__PURE__ */ m("span", { className: "inline-flex items-center gap-1.5", children: [
            /* @__PURE__ */ r(Fn, { size: 14, className: "opacity-70" }),
            C
          ] }),
          /* @__PURE__ */ r(st, { className: "text-brand-deep dark:text-brand-light" })
        ]
      }
    ),
    i && /* @__PURE__ */ m(Yt, { label: oe(s).date, onClose: () => c(!1), children: [
      /* @__PURE__ */ m("div", { className: "mb-2 flex items-center justify-between px-1", children: [
        /* @__PURE__ */ r(
          "button",
          {
            type: "button",
            "aria-label": oe(s).previousMonth,
            onClick: () => u((f) => ({ y: f.m === 0 ? f.y - 1 : f.y, m: f.m === 0 ? 11 : f.m - 1 })),
            className: "grid h-9 w-9 place-items-center rounded-full text-lg text-brand hover:bg-brand/10",
            children: "‹"
          }
        ),
        /* @__PURE__ */ r("p", { className: "font-bold", children: aa(new Date(d.y, d.m, 1), s) }),
        /* @__PURE__ */ r(
          "button",
          {
            type: "button",
            "aria-label": oe(s).nextMonth,
            onClick: () => u((f) => ({ y: f.m === 11 ? f.y + 1 : f.y, m: f.m === 11 ? 0 : f.m + 1 })),
            className: "grid h-9 w-9 place-items-center rounded-full text-brand hover:bg-brand/10",
            children: /* @__PURE__ */ r(st, { dir: "right", size: "sm", className: "text-brand-deep dark:text-brand-light" })
          }
        )
      ] }),
      /* @__PURE__ */ m("div", { className: "grid grid-cols-7 gap-0.5 text-center", children: [
        b.map((f, x) => /* @__PURE__ */ r("span", { className: "py-1 text-[10px] font-bold uppercase opacity-40", children: f }, x)),
        h.map((f, x) => {
          if (!f) return /* @__PURE__ */ r("span", {}, x);
          const N = w !== null && f < w || y !== null && f > y, S = e === k(f), v = f.getTime() === g.getTime();
          return /* @__PURE__ */ r(
            "button",
            {
              type: "button",
              disabled: N,
              onClick: () => {
                t(k(f)), c(!1);
              },
              className: `grid aspect-square place-items-center rounded-full text-sm font-semibold transition
                    ${S ? "bg-brand text-white" : v ? "ring-1 ring-brand text-brand" : N ? "opacity-25" : "hover:bg-brand/10"}`,
              children: f.getDate()
            },
            x
          );
        })
      ] })
    ] })
  ] });
}
function ra({ value: e, onChange: t, defaultTime: n = "09:00" }) {
  const { lang: a } = j(), o = Array.from({ length: 12 }, (u, p) => p + 1), s = ["00", "15", "30", "45"];
  G(() => {
    e || t(n);
  }, []);
  const i = Ye(() => {
    if (!e) return { h: 9, m: "00", ampm: "AM" };
    const [u, p] = e.split(":");
    let w = parseInt(u);
    const y = w >= 12 ? "PM" : "AM";
    return w > 12 && (w -= 12), w === 0 && (w = 12), { h: w, m: p || "00", ampm: y };
  }, [e]), c = (u, p, w) => {
    let y = u;
    w === "PM" && u !== 12 && (y = u + 12), w === "AM" && u === 12 && (y = 0), t(`${String(y).padStart(2, "0")}:${p}`);
  }, d = "!w-[92px] shrink-0 !px-2.5 !justify-center text-center font-semibold";
  return /* @__PURE__ */ m("div", { className: "flex items-center gap-1.5", children: [
    /* @__PURE__ */ r(
      Bt,
      {
        value: String(i.h),
        ariaLabel: oe(a).hour,
        onChange: (u) => c(Number(u), i.m, i.ampm),
        options: o.map((u) => ({ value: String(u), label: String(u).padStart(2, "0") })),
        className: d
      }
    ),
    /* @__PURE__ */ r("span", { className: "text-lg font-bold opacity-50", children: ":" }),
    /* @__PURE__ */ r(
      Bt,
      {
        value: i.m,
        ariaLabel: oe(a).minute,
        onChange: (u) => c(i.h, u, i.ampm),
        options: s.map((u) => ({ value: u, label: u })),
        className: d
      }
    ),
    /* @__PURE__ */ r("div", { className: "flex overflow-hidden rounded-xl border ow-edge", children: ["AM", "PM"].map((u) => /* @__PURE__ */ r(
      "button",
      {
        type: "button",
        onClick: () => c(i.h, i.m, u),
        className: `min-w-[46px] px-3 py-2.5 text-xs font-bold transition ${i.ampm === u ? "bg-brand text-white" : "bg-ink/5 opacity-70 hover:bg-brand/10 dark:bg-white/10"}`,
        children: u
      },
      u
    )) })
  ] });
}
function Bt({ value: e, options: t, onChange: n, ariaLabel: a, className: o = "", triggerLabel: s, searchable: i }) {
  const { lang: c } = j(), d = K(null), u = K(null), p = () => {
    y(!1), h(""), d.current?.focus();
  }, [w, y] = _(!1), [g, h] = _("");
  G(() => {
    w && u.current?.querySelector("input,button:not([disabled])")?.focus();
  }, [w]);
  const k = t.find((b) => b.value === e), C = i && g ? t.filter((b) => (b.search ?? String(b.label ?? b.value)).toLowerCase().includes(g.toLowerCase())) : t;
  return /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ m(
      "button",
      {
        ref: d,
        type: "button",
        onClick: () => y(!0),
        "aria-label": a,
        "aria-haspopup": "dialog",
        "aria-expanded": w,
        className: `input flex items-center justify-between gap-1 text-left ${o}`,
        children: [
          /* @__PURE__ */ r("span", { className: "truncate", children: s ?? k?.label ?? e }),
          /* @__PURE__ */ r(st, { className: "text-brand-deep dark:text-brand-light" })
        ]
      }
    ),
    w && /* @__PURE__ */ r(Yt, { label: a ?? oe(c).choose, onClose: p, children: /* @__PURE__ */ m("div", { ref: u, children: [
      a && /* @__PURE__ */ r("p", { className: "mb-2 px-1 font-bold", children: a }),
      i && /* @__PURE__ */ r(
        "input",
        {
          value: g,
          onChange: (b) => h(b.target.value),
          autoFocus: !0,
          placeholder: oe(c).search,
          "aria-label": oe(c).searchOptions,
          className: "input mb-2 w-full text-sm"
        }
      ),
      /* @__PURE__ */ m("div", { className: "max-h-[50svh] space-y-1 overflow-y-auto pr-1", children: [
        C.length === 0 && /* @__PURE__ */ r("p", { role: "status", className: "px-3 py-2.5 text-sm opacity-70", children: oe(c).empty }),
        C.map((b) => /* @__PURE__ */ m(
          "button",
          {
            type: "button",
            disabled: b.disabled,
            onClick: () => {
              n(b.value), p();
            },
            className: `flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${b.value === e ? "bg-brand text-white" : b.disabled ? "opacity-35" : "hover:bg-brand/10"}`,
            children: [
              b.label,
              b.value === e && /* @__PURE__ */ r("span", { children: "✓" })
            ]
          },
          b.value
        ))
      ] })
    ] }) })
  ] });
}
const Vt = "AIzaSyBNmCKEpuHtfesCkAeOqigYCYarJ5E85gY";
let ke = null;
function je() {
  const e = window;
  return e.google?.maps?.places ? Promise.resolve(e.google) : ke || (ke = new Promise((t, n) => {
    const a = (i) => {
      ke = null, n(i);
    }, o = "__owlGmapsReady";
    e[o] = () => {
      if (delete e[o], e.google?.maps?.places) return t(e.google);
      e.google?.maps?.importLibrary ? e.google.maps.importLibrary("places").then(() => t(e.google), () => a(new Error("places-missing"))) : a(new Error("places-missing"));
    };
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${Vt}&libraries=places&loading=async&callback=${o}`, s.async = !0, s.onerror = () => a(new Error("maps-load-failed")), document.head.appendChild(s);
  }), ke);
}
const Ae = (e, ...t) => {
  for (const n of t) {
    const a = e.find((o) => o.types?.includes(n));
    if (a?.long_name) return a;
  }
  return null;
};
function sa(e, t = []) {
  const n = Ae(e, "country"), a = Ae(e, "locality", "postal_town", "administrative_area_level_3", "administrative_area_level_2"), o = ["street_address", "premise", "subpremise", "route", "street_number", "establishment", "point_of_interest", "intersection"];
  return {
    country: String(n?.short_name ?? "").toUpperCase(),
    countryName: String(n?.long_name ?? ""),
    region: String(Ae(e, "administrative_area_level_1")?.long_name ?? ""),
    city: String(a?.long_name ?? ""),
    neighbourhood: String(Ae(e, "neighborhood", "sublocality_level_1", "sublocality", "colloquial_area")?.long_name ?? ""),
    precise: t.some((s) => o.includes(s)) || e.some((s) => s.types?.some((i) => i === "route" || i === "street_number" || i === "premise"))
  };
}
async function ia(e) {
  try {
    const t = await je();
    return await new Promise((n) => new t.maps.Geocoder().geocode({ placeId: e }, (a, o) => {
      const s = o === "OK" ? a?.[0] : null;
      n(s ? sa(s.address_components ?? [], s.types ?? []) : null);
    }));
  } catch {
    return null;
  }
}
let At = !1;
function It({
  value: e,
  onChange: t,
  onSelect: n,
  onSelectParts: a,
  placeholder: o,
  className: s = "input",
  variant: i = "address",
  countries: c,
  bias: d,
  id: u,
  ariaLabel: p,
  disabled: w = !1,
  onCountry: y,
  onDetails: g
}) {
  const { lang: h } = j(), k = jt(), C = K(0), [b, f] = _(-1);
  G(() => {
    w && (C.current++, v(!1));
  }, [w]);
  const [x, N] = _([]), [S, v] = _(!1), [T, R] = _(!1), [D, I] = _(null), A = K(null), M = K(null), F = K(null), O = K(null), H = K(null), B = () => {
    const E = F.current?.getBoundingClientRect();
    E && I({ left: E.left, top: E.bottom + 4, width: E.width });
  };
  G(() => {
    let E = !1;
    je().then((ee) => {
      E || (A.current = new ee.maps.places.AutocompleteService(), H.current = new ee.maps.places.AutocompleteSessionToken());
    }).catch(() => {
    });
    const q = (ee) => {
      const ae = ee.target;
      !F.current?.contains(ae) && !O.current?.contains(ae) && v(!1);
    };
    return document.addEventListener("click", q), () => {
      E = !0, document.removeEventListener("click", q);
    };
  }, []), G(() => {
    if (!S) return;
    B();
    const E = () => B();
    return window.addEventListener("scroll", E, !0), window.addEventListener("resize", E), () => {
      window.removeEventListener("scroll", E, !0), window.removeEventListener("resize", E);
    };
  }, [S]);
  const P = async () => {
    const E = (d || "").trim();
    if (!E) return null;
    if (M.current?.for === E) return M.current.loc;
    try {
      const q = await je(), ae = (await new Promise((fe) => new q.maps.Geocoder().geocode(
        { address: E, ...c?.length ? { componentRestrictions: { country: c[0] } } : {} },
        (se, $) => fe($ === "OK" && se?.length ? se[0] : null)
      )))?.geometry?.location ?? null;
      return M.current = { for: E, loc: ae }, ae;
    } catch {
      return null;
    }
  }, L = async (E) => {
    const q = ++C.current;
    f(-1);
    const ee = A.current;
    if (!ee || E.trim().length < 3) {
      N([]), v(!1);
      return;
    }
    const ae = await P();
    q === C.current && ee.getPlacePredictions(
      {
        input: E,
        sessionToken: H.current,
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
        ...ae ? { locationBias: { center: ae, radius: 3e4 } } : {}
      },
      (fe, se) => {
        if (q === C.current && (se !== "OK" && se !== "ZERO_RESULTS" && (At || (At = !0, console.error(
          `[shell] Google Places refused the request: ${se}. Address autocomplete is OFF across every product until this is fixed — check that billing is enabled on the Google Cloud project and that the Places API is on for key ${"…" + String(Vt).slice(-6)}. Typing an address by hand still works.`
        )), R(!0)), q === C.current)) {
          if (se !== "OK" || !fe?.length) {
            N([]), v(!1);
            return;
          }
          R(!1), N(fe.slice(0, 6).map(($) => ({
            id: $.place_id,
            text: $.description,
            main: $.structured_formatting?.main_text ?? $.description,
            secondary: $.structured_formatting?.secondary_text ?? ""
          }))), B(), v(!0);
        }
      }
    );
  }, z = (E) => {
    w || (C.current++, t(E.text), n?.(E.text), a?.({ name: E.main, address: E.secondary, full: E.text, placeId: E.id }), N([]), v(!1), (y || g) && E.id && ia(E.id).then((q) => {
      q && (q.country && y?.(q.country, q.countryName || q.country), g?.(q));
    }));
  };
  return /* @__PURE__ */ m("div", { ref: F, className: "relative", children: [
    /* @__PURE__ */ r(
      "input",
      {
        id: u,
        "aria-label": p,
        disabled: w,
        role: "combobox",
        "aria-autocomplete": "list",
        "aria-expanded": S && !w,
        "aria-controls": S ? k : void 0,
        "aria-activedescendant": S && b >= 0 ? `${k}-${b}` : void 0,
        onKeyDown: (E) => {
          if (E.key === "Escape") {
            S && (E.preventDefault(), E.stopPropagation()), C.current++, v(!1);
            return;
          }
          if (E.key === "Tab") {
            C.current++, v(!1);
            return;
          }
          !S || !x.length || (E.key === "ArrowDown" || E.key === "ArrowUp" ? (E.preventDefault(), f((q) => (q + (E.key === "ArrowDown" ? 1 : -1) + x.length) % x.length)) : E.key === "Enter" && b >= 0 ? (E.preventDefault(), z(x[b])) : E.key === "Tab" && v(!1));
        },
        className: s + " pr-9",
        value: e,
        placeholder: o,
        onChange: (E) => {
          t(E.target.value), L(E.target.value);
        },
        onFocus: () => {
          x.length > 0 && (B(), v(!0));
        },
        autoComplete: "off"
      }
    ),
    e && /* @__PURE__ */ r(
      "button",
      {
        type: "button",
        disabled: w,
        onClick: () => {
          C.current++, t(""), N([]), v(!1);
        },
        "aria-label": l(h, "Clear", "Borrar"),
        className: "ow-tap absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center",
        children: /* @__PURE__ */ r("span", { "aria-hidden": !0, className: "grid h-6 w-6 place-items-center rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ r(
          "svg",
          {
            width: "10",
            height: "10",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "3",
            strokeLinecap: "round",
            children: /* @__PURE__ */ r("path", { d: "M6 6l12 12M18 6L6 18" })
          }
        ) })
      }
    ),
    T && /* @__PURE__ */ r("p", { className: "mt-1 text-[11px] leading-snug opacity-50", children: l(h, "Suggestions are unavailable. You can enter the location manually.", "Las sugerencias no están disponibles. Puede escribir la ubicación manualmente.") }),
    S && !w && x.length > 0 && D && ft(
      /* @__PURE__ */ r(
        "div",
        {
          ref: O,
          id: k,
          role: "listbox",
          "aria-label": p ?? l(h, "Locations", "Ubicaciones"),
          style: { position: "fixed", left: D.left, top: D.top, width: D.width, zIndex: 170 },
          className: "max-h-64 overflow-y-auto rounded-xl border border-ink/10 bg-white shadow-xl dark:border-white/10 dark:bg-[#111827]",
          children: x.map((E, q) => /* @__PURE__ */ m(
            "button",
            {
              type: "button",
              id: `${k}-${q}`,
              role: "option",
              "aria-selected": b === q,
              tabIndex: -1,
              className: `block w-full px-3.5 py-2.5 text-left text-sm hover:bg-brand/10 ${b === q ? "bg-brand/10" : ""}`,
              onClick: () => z(E),
              children: [
                /* @__PURE__ */ r($n, { size: 13, className: "mr-1.5 inline-block align-[-2px] opacity-60" }),
                E.main ? /* @__PURE__ */ m(V, { children: [
                  /* @__PURE__ */ r("span", { className: "font-semibold", children: E.main }),
                  E.secondary ? /* @__PURE__ */ m("span", { className: "opacity-60", children: [
                    " · ",
                    E.secondary
                  ] }) : null
                ] }) : E.text
              ]
            },
            E.id
          ))
        }
      ),
      document.body
    )
  ] });
}
const he = Rn, Gt = In, la = 0.0599, ca = An;
async function ne(e, t) {
  const { data: n, error: a } = await he.rpc(e, t);
  if (a) throw a;
  return n;
}
const da = (e) => ne("tour_public", { p_code: e }), ua = (e, t) => ne("tour_times", { p_code: e, p_day: t }), pa = (e, t, n, a, o) => ne("tour_book", { p_code: e, p_bus: t.bus_id, p_starts_at: t.starts_at, p_qty: n, p_pay: a, p_op: o }), ma = (e) => ne("tour_operator_save", { p: e }), ha = (e) => ne("tour_bus_save", { p: e }), fa = (e) => ne("tour_save", { p: e }), ga = (e, t) => ne("tour_schedule_save", { p_tour: e, p_rows: t }), ba = (e) => ne("tour_board_list", { p_departure: e }), ya = (e, t, n) => ne("tour_board", { p_departure: e, p_registration: t, p_people: n }), wa = (e, t) => ne("tour_mark_paid", { p_registration: e, p_via: t });
async function wt() {
  const { data: e, error: t } = await he.from("tour_buses").select("id, label, kind, seats, plate, operation_card, soat_until, inspection_until, insurance_until, active").eq("active", !0).order("label");
  if (t) throw t;
  return e ?? [];
}
async function Kt(e) {
  const { data: t, error: n } = await he.from("tours").select("id, code, title, duration_min, turnaround_min").eq("id", e).maybeSingle();
  if (n) throw n;
  return t;
}
async function Wt() {
  const { data: e, error: t } = await he.from("tour_operators").select("legal_name, nit, rnt_number, rnt_valid_until, transport_mode, transport_company, status, review_note").maybeSingle();
  if (t) throw t;
  return e;
}
async function xa() {
  const { data: e, error: t } = await he.from("tours").select("id, code, title, price_cop, duration_min, max_people, status, tour_schedules(weekdays, times)").order("created_at");
  if (t) throw t;
  return e ?? [];
}
const Na = (e, t) => ne("tour_set_status", { p_tour: e, p_status: t }), Jt = (e) => e === "co" ? "es-CO" : e, Q = (e, t) => `${new Intl.NumberFormat(t === "en" ? "en-US" : "es-CO", { maximumFractionDigits: 0 }).format(e)} ${l(t, "pesos", "pesos")}`, le = (e, t, n) => new Date(e).toLocaleTimeString(Jt(t), { hour: "numeric", minute: "2-digit", timeZone: n }).replace(/\s/g, " "), xt = (e, t, n) => new Date(e).toLocaleDateString(Jt(t), { weekday: "long", day: "numeric", month: "long", timeZone: n }), Rt = (e, t) => le(new Date(Date.UTC(2026, 0, 1, 0, e)), t, "UTC");
function ze(e, t, n = /* @__PURE__ */ new Date()) {
  const [a, o, s] = new Intl.DateTimeFormat("en-CA", { timeZone: t }).format(n).split("-").map(Number);
  return new Date(Date.UTC(a, o - 1, s + e)).toISOString().slice(0, 10);
}
const Nt = (e, t) => {
  const n = Math.floor(e / 60), a = e % 60;
  return [n ? `${n} ${n === 1 ? l(t, "hour", "hora") : l(t, "hours", "horas")}` : "", a ? `${a} min` : ""].filter(Boolean).join(" ");
};
function Y(e, t) {
  const n = String(e?.message ?? "");
  return n.includes("bus_overlap") ? l(t, "A bus would leave again before it is back. Add a bus or more time between trips.", "Un bus saldría otra vez antes de volver. Agregue un bus o deje más tiempo entre salidas.") : n.includes("too_many_holds") ? l(t, "You already have three bookings waiting for payment.", "Ya tiene tres reservas esperando el pago.") : n.includes("already_booked") ? l(t, "You already have a ticket for this departure.", "Ya tiene un tiquete para esta salida.") : n.includes("ticket_cancelled") ? l(t, "You cancelled this departure. Choose another time.", "Usted canceló esta salida. Elija otra hora.") : n.includes("departure_") ? l(t, "This departure is no longer on sale. Choose another time.", "Esta salida ya no está a la venta. Elija otra hora.") : n.includes("tours_off") ? l(t, "Ticket sales are not open yet.", "La venta de tiquetes todavía no está abierta.") : n.includes("sheet_too_big") ? l(t, "That file is too big. Send one under 6 MB.", "Ese archivo pesa mucho. Envíe uno de menos de 6 MB.") : n.includes("sheet_type") ? l(t, "Send a photo, a PDF or a CSV file.", "Envíe una foto, un PDF o un archivo CSV.") : n.includes("sheet_limit") ? l(t, "Ten price sheets a day is the limit. Try again tomorrow.", "El límite es de diez listas por día. Intente mañana.") : n.includes("sheet_failed") ? l(t, "We couldn't read it. Try a sharper photo, or type the prices.", "No la pudimos leer. Pruebe con una foto más nítida o escriba los precios.") : n.includes("papers_not_approved") ? l(t, "Saved. It opens when One World has checked your papers.", "Guardado. Se abre cuando One World revise sus papeles.") : n.includes("no_prices") ? l(t, "Add a price first.", "Primero agregue un precio.") : n.includes("people_out_of_range") ? l(t, "That number of people doesn't fit this price.", "Ese número de personas no cabe en este precio.") : n.includes("time_invalid") ? l(t, "Choose a time at least one hour from now.", "Elija una hora con al menos una hora de anticipación.") : n.includes("too_many_requests") ? l(t, "You already have five requests waiting for an answer.", "Ya tiene cinco solicitudes esperando respuesta.") : n.includes("guide_closed") || n.includes("price_changed") ? l(t, "The company just changed its prices. Go back and look again.", "La empresa acaba de cambiar los precios. Vuelva y mire otra vez.") : n.includes("own_guide") ? l(t, "This is your own company.", "Esta es su propia empresa.") : n.includes("already_answered") ? l(t, "This request was already answered.", "Esta solicitud ya fue respondida.") : n.includes("owner_id_fkey") ? l(t, "Fill in the papers first.", "Primero llene los papeles.") : n.includes("tour_buses_size") ? l(t, "A van carries 8 to 12 people. A bus or chiva carries 13 or more.", "Una van lleva de 8 a 12 personas. Un bus o una chiva, 13 o más.") : n.includes("_check") || n.includes("invalid input") ? l(t, "Something is missing or not written correctly. Check each box.", "Falta algo o está mal escrito. Revise cada casilla.") : l(t, "That didn't go through. Try again.", "No se pudo. Intente otra vez.");
}
function Z({ children: e, back: t }) {
  const { lang: n } = j();
  return /* @__PURE__ */ m("div", { className: "flex items-center gap-1", children: [
    t && /* @__PURE__ */ r("button", { type: "button", onClick: t, "aria-label": l(n, "Back", "Volver"), className: "ow-tap relative -top-1.5 grid h-11 w-8 shrink-0 place-items-center", children: /* @__PURE__ */ r("svg", { viewBox: "0 0 24 24", width: "24", height: "24", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ r("path", { d: "m15 5-7 7 7 7" }) }) }),
    /* @__PURE__ */ r("div", { className: "min-w-0 flex-1", children: /* @__PURE__ */ r(ca, { titlePriority: !0, children: e }) })
  ] });
}
const J = ({ children: e }) => e ? /* @__PURE__ */ r("p", { role: "alert", className: "mt-3 text-[13.5px] font-semibold text-red-700 dark:text-red-300", children: e }) : null;
function be({ on: e, onClick: t, children: n, tint: a, label: o }) {
  return /* @__PURE__ */ r(
    "button",
    {
      type: "button",
      "aria-pressed": e,
      "aria-label": o,
      onClick: t,
      style: e && a ? { background: a } : void 0,
      className: `ow-tap min-h-11 rounded-xl px-2.5 text-[14px] font-extrabold ${e ? `text-white ${a ? "" : "bg-ink dark:bg-white dark:!text-ink"}` : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
      children: n
    }
  );
}
function W({ label: e, value: t, onChange: n, type: a = "text", placeholder: o, inputMode: s }) {
  return /* @__PURE__ */ m("label", { className: "block", children: [
    /* @__PURE__ */ r("span", { className: "block text-[13px] font-bold", children: e }),
    /* @__PURE__ */ r(
      "input",
      {
        type: a,
        inputMode: s,
        value: t,
        placeholder: o,
        onChange: (i) => n(i.target.value),
        className: "mt-1 h-11 w-full min-w-0 rounded-xl bg-ink/5 px-3 text-[15px] outline-none focus:ring-2 focus:ring-teal/50 dark:bg-white/10 [&::-webkit-calendar-picker-indicator]:hidden"
      }
    )
  ] });
}
const me = "ow-tap grid min-h-12 place-items-center rounded-2xl bg-ink/5 px-2 text-center text-[14px] font-extrabold dark:bg-white/10";
function er() {
  const { lang: e } = j(), t = de(), { data: n, error: a, retry: o } = Ve(() => Promise.all([Wt(), wt(), xa()]), []), [s, i] = _(""), [c, d] = _(""), u = async (h) => {
    i(h.id), d("");
    try {
      await Na(h.id, h.status === "live" ? "paused" : "live"), o();
    } catch (k) {
      d(Y(k, e));
    }
    i("");
  };
  if (!n) return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t("/rides"), children: l(e, "Buses and tours", "Buses y tours") }),
    a ? /* @__PURE__ */ m(V, { children: [
      /* @__PURE__ */ r(J, { children: Y(a, e) }),
      /* @__PURE__ */ r("button", { type: "button", onClick: o, className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") })
    ] }) : /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })
  ] });
  const [p, w, y] = n, g = p ? p.status === "approved" ? l(e, "Approved", "Aprobados") : p.status === "submitted" ? l(e, "Being checked", "En revisión") : p.status === "rejected" ? l(e, "Need a change", "Necesitan un cambio") : l(e, "On hold", "En pausa") : "";
  return p ? /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t("/rides"), children: l(e, "Buses and tours", "Buses y tours") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ r("h2", { className: "text-[16px] font-extrabold", children: p.legal_name }),
      p.status !== "approved" && /* @__PURE__ */ r("p", { className: "mt-1 text-[13.5px] opacity-75", children: p.review_note || (p.status === "submitted" ? l(e, "One World is checking your papers. You can finish everything else now.", "One World está revisando sus papeles. Mientras tanto puede dejar todo lo demás listo.") : l(e, "Open your papers to fix them.", "Abra sus papeles para corregirlos.")) }),
      /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-3 gap-2", children: [
        /* @__PURE__ */ r(ie, { to: "/rides/tours/new?step=papers", className: me, children: /* @__PURE__ */ m("span", { children: [
          l(e, "Papers", "Papeles"),
          /* @__PURE__ */ r("span", { className: "block text-[12px] font-bold opacity-65", children: g })
        ] }) }),
        /* @__PURE__ */ r(ie, { to: "/rides/tours/new?step=buses", className: me, children: /* @__PURE__ */ m("span", { children: [
          l(e, "Buses", "Buses"),
          /* @__PURE__ */ r("span", { className: "block text-[12px] font-bold opacity-65", children: w.length })
        ] }) }),
        /* @__PURE__ */ r(ie, { to: "/rides/tours/prices", className: me, children: /* @__PURE__ */ m("span", { children: [
          l(e, "Rates", "Tarifas"),
          /* @__PURE__ */ r("span", { className: "block text-[12px] font-bold opacity-65", children: l(e, "Whole bus", "Bus completo") })
        ] }) })
      ] })
    ] }),
    /* @__PURE__ */ r(J, { children: c }),
    y.map((h) => {
      const k = h.tour_schedules.reduce((C, b) => C + b.weekdays.length * b.times.length, 0);
      return /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ m("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ r("h2", { className: "min-w-0 text-[17px] font-extrabold leading-snug", children: h.title }),
          /* @__PURE__ */ r("span", { className: `shrink-0 rounded-full px-2.5 py-1 text-[12px] font-extrabold ${h.status === "live" ? "bg-teal-deep text-white" : "bg-ink/5 dark:bg-white/10"}`, children: h.status === "live" ? l(e, "Live", "Activo") : l(e, "Not on sale", "Sin vender") })
        ] }),
        /* @__PURE__ */ m("p", { className: "mt-1 text-[14px] opacity-75", children: [
          Q(h.price_cop, e),
          " · ",
          Nt(h.duration_min, e)
        ] }),
        /* @__PURE__ */ r("p", { className: "text-[14px] opacity-75", children: k ? U(e, "{0} trips a week", "{0} viajes por semana", [k]) : l(e, "No departure times yet", "Todavía sin horas de salida") }),
        /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ r(ie, { to: `/rides/tours/${h.id}/times`, className: me, children: k ? l(e, "Change times", "Cambiar horas") : l(e, "Set times", "Poner horas") }),
          /* @__PURE__ */ r(ie, { to: `/rides/tours/${h.id}/qr`, className: me, children: l(e, "QR code", "Código QR") })
        ] }),
        k > 0 && /* @__PURE__ */ r("button", { type: "button", disabled: !!s, onClick: () => void u(h), className: `${h.status === "live" ? me : "btn-primary"} mt-2 w-full disabled:opacity-40`, children: h.status === "live" ? l(e, "Pause sales", "Pausar ventas") : l(e, "Put on sale", "Poner a la venta") })
      ] }, h.id);
    }),
    /* @__PURE__ */ r(ie, { to: "/rides/tours/new?step=tour", className: `${y.length ? me : "btn-primary grid place-items-center"} mt-3 w-full`, children: y.length ? l(e, "Add another tour", "Agregar otro tour") : l(e, "Create my first tour", "Crear mi primer tour") })
  ] }) : /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t("/rides"), children: l(e, "Buses and tours", "Buses y tours") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ r("h2", { className: "text-[19px] font-extrabold leading-snug", style: { textWrap: "balance" }, children: l(e, "Fill your bus with one QR code", "Llene su bus con un solo código QR") }),
      /* @__PURE__ */ r("ul", { className: "mt-3 space-y-2.5 text-[15px] leading-snug", children: [
        l(e, "Chivas, tour buses and vans of 8 or more.", "Chivas, buses de turismo y vans de 8 puestos o más."),
        l(e, "You set the price, the route and the times.", "Usted pone el precio, la ruta y las horas."),
        l(e, "People scan, choose a time and get their ticket.", "La gente escanea, elige la hora y recibe su tiquete."),
        l(e, "When a bus is full, the next one is offered.", "Cuando un bus se llena, se ofrece el siguiente.")
      ].map((h) => /* @__PURE__ */ m("li", { className: "flex gap-2.5", children: [
        /* @__PURE__ */ r("span", { "aria-hidden": "true", className: "mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal" }),
        h
      ] }, h)) }),
      /* @__PURE__ */ r(ie, { to: "/rides/tours/new", className: "btn-primary mt-4 grid w-full place-items-center", children: l(e, "Set up my company", "Registrar mi empresa") })
    ] })
  ] });
}
function Qt(e, t, n, a, o = la) {
  const s = n != null && a != null && t >= n ? a : 0, i = Math.round(e * t * (100 - s) / 100);
  return { percent: s, total: i, saved: e * t - i, fee: Math.round(i * o) };
}
function tr() {
  const { lang: e } = j(), { code: t = "" } = Te(), { data: n, loading: a, error: o } = Ve(() => da(t), [t]);
  return a ? /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : o || !n ? /* @__PURE__ */ r("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: o ? Y(o, e) : l(e, "This tour is not on sale right now.", "Este tour no está a la venta en este momento.") }) : /* @__PURE__ */ r(va, { tour: n });
}
function va({ tour: e }) {
  const { lang: t } = j(), { userId: n } = Gt(), a = de(), o = e.timezone, [s, i] = _(() => ze(0, o)), [c, d] = _(null), [u, p] = _(null), [w, y] = _(2), [g, h] = _(!1), [k, C] = _(""), [b, f] = _(null), [x, N] = _(null), S = K(""), v = K(0);
  async function T(B) {
    const P = ++v.current;
    try {
      const L = await ua(e.code, B);
      P === v.current && d(L ?? []);
    } catch (L) {
      P === v.current && (d([]), C(Y(L, t)));
    }
  }
  G(() => {
    d(null), C(""), T(s);
  }, [s]), G(() => {
    S.current = crypto.randomUUID(), f(null), C("");
  }, [u?.bus_id, u?.starts_at, w]);
  const R = Qt(e.price_cop, w, e.group_min, e.group_percent), D = e.online_pay_on, I = c?.find((B) => B.bus_id === u?.bus_id && B.starts_at === u?.starts_at) ?? null, A = !!I && I.seats_left < w, M = A ? c.find((B) => B.seats_left >= w && B.starts_at > I.starts_at) ?? null : null;
  async function F() {
    if (u) {
      if (!n) {
        a(`/signin?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      h(!0), C("");
      try {
        const B = await pa(e.code, u, w, D ? "online" : "direct", S.current);
        B.ok ? N(B) : (f(B), T(s));
      } catch (B) {
        C(Y(B, t));
      }
      h(!1);
    }
  }
  if (x) return /* @__PURE__ */ r(ka, { tour: e, r: x });
  const O = b?.ok === !1 && b.reason === "full" ? b.next : M ? { bus_id: M.bus_id, bus: M.bus_label, starts_at: M.starts_at, seats_left: M.seats_left } : null, H = A || !!b;
  return /* @__PURE__ */ m("div", { className: "pb-44", children: [
    e.photos[0] && /* @__PURE__ */ r("img", { src: e.photos[0], alt: "", className: "mt-2 aspect-[16/9] w-full rounded-2xl object-cover" }),
    /* @__PURE__ */ r(Z, { children: e.title }),
    /* @__PURE__ */ m("p", { className: "mt-1 text-[14px] opacity-75", children: [
      Nt(e.duration_min, t),
      " · ",
      U(t, "up to {0} people", "hasta {0} personas", [e.max_people])
    ] }),
    /* @__PURE__ */ r("p", { className: "mt-1 text-[14px] leading-snug", children: e.route.join(" → ") }),
    /* @__PURE__ */ m(ie, { to: `/rides/p/${e.operator.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ m("span", { className: "min-w-0", children: [
        /* @__PURE__ */ r("b", { className: "block", children: e.operator.name }),
        /* @__PURE__ */ m("span", { className: "opacity-65", children: [
          l(t, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
          " ",
          e.operator.rnt
        ] })
      ] }),
      /* @__PURE__ */ m("span", { className: "shrink-0 font-bold", children: [
        l(t, "Passport and reviews", "Pasaporte y reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ m("section", { className: "card mt-4 !p-4", children: [
      /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ r("span", { className: "text-[15px] font-extrabold", children: l(t, "How many people?", "¿Cuántas personas?") }),
        /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: w, min: 1, max: e.max_people, coarse: 5, onChange: (B) => y(B ?? 1) }) })
      ] }),
      e.group_min != null && /* @__PURE__ */ r("p", { className: "mt-2 text-[13.5px] font-semibold text-teal-deep dark:text-teal", children: R.percent ? U(t, "Group price: you save {0}", "Precio de grupo: ahorra {0}", [Q(R.saved, t)]) : U(t, "{0} or more in one payment: {1} percent less", "{0} o más en un solo pago: {1} por ciento menos", [e.group_min, e.group_percent ?? 0]) })
    ] }),
    /* @__PURE__ */ r("div", { className: "-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1", role: "group", "aria-label": l(t, "Day", "Día"), children: Array.from({ length: 14 }, (B, P) => ze(P, o)).map((B, P) => {
      const L = /* @__PURE__ */ new Date(`${B}T12:00:00Z`), z = B === s;
      return /* @__PURE__ */ m("button", { type: "button", "aria-pressed": z, onClick: () => {
        i(B), p(null);
      }, className: `ow-tap min-h-[58px] min-w-[58px] shrink-0 rounded-2xl px-2 text-center ${z ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`, children: [
        /* @__PURE__ */ r("span", { className: "block text-[12px] font-bold opacity-75", children: P === 0 ? l(t, "Today", "Hoy") : L.toLocaleDateString(t === "co" ? "es-CO" : t, { weekday: "short", timeZone: "UTC" }) }),
        /* @__PURE__ */ r("span", { className: "block text-[18px] font-extrabold leading-tight", children: L.getUTCDate() })
      ] }, B);
    }) }),
    /* @__PURE__ */ r("div", { className: "mt-3 grid grid-cols-3 gap-2", "aria-busy": !c, children: (c ?? []).map((B) => {
      const P = u?.bus_id === B.bus_id && u.starts_at === B.starts_at, L = B.seats_left === 0;
      return /* @__PURE__ */ m(
        "button",
        {
          type: "button",
          "aria-pressed": P,
          onClick: () => p({ bus_id: B.bus_id, starts_at: B.starts_at }),
          className: `ow-tap min-h-[60px] rounded-2xl px-1 text-center ${P ? "bg-teal-deep text-white" : "card !rounded-2xl"} ${L && !P ? "opacity-50" : ""}`,
          children: [
            /* @__PURE__ */ r("span", { className: "block whitespace-nowrap text-[14.5px] font-extrabold", children: le(B.starts_at, t, o) }),
            /* @__PURE__ */ r("span", { className: "block text-[12px] opacity-80", children: L ? l(t, "Full", "Lleno") : U(t, B.seats_left === 1 ? "{0} seat" : "{0} seats", B.seats_left === 1 ? "{0} puesto" : "{0} puestos", [B.seats_left]) })
          ]
        },
        B.bus_id + B.starts_at
      );
    }) }),
    c?.length === 0 && !k && /* @__PURE__ */ r("p", { className: "mt-2 text-[14px] opacity-70", children: l(t, "No departures this day. Choose another day.", "No hay salidas este día. Elija otro día.") }),
    /* @__PURE__ */ r("p", { className: "mt-3 text-[13px] leading-snug opacity-70", children: U(t, "Free cancellation up to {0} hours before. If the operator cancels, you get everything back.", "Cancele gratis hasta {0} horas antes. Si el operador cancela, le devuelven todo.", [e.free_cancel_hours]) }),
    /* @__PURE__ */ r(J, { children: k }),
    /* @__PURE__ */ m("div", { className: "fixed inset-x-0 bottom-[calc(114px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-xl px-3 lg:static lg:mt-4 lg:px-0", children: [
      H && /* @__PURE__ */ r("div", { role: "status", className: "card mb-2 !border-0 !bg-[#FDF1DC] !bg-none !p-3.5 text-[14px] shadow-lg dark:!bg-[#3A2A10]", children: b?.reason === "group_too_big" ? /* @__PURE__ */ r("p", { children: U(t, "The biggest bus takes {0} people. Split your group in two bookings.", "El bus más grande lleva {0} personas. Divida su grupo en dos reservas.", [b.max]) }) : O ? /* @__PURE__ */ m(V, { children: [
        /* @__PURE__ */ r("p", { className: "font-bold", children: l(t, "That one is full for your group.", "Esa salida no tiene cupo para su grupo.") }),
        /* @__PURE__ */ m(
          "button",
          {
            type: "button",
            className: "ow-tap mt-2 flex min-h-11 w-full items-center justify-between rounded-xl bg-teal-deep px-3.5 font-extrabold text-white",
            onClick: () => {
              const B = new Intl.DateTimeFormat("en-CA", { timeZone: o }).format(new Date(O.starts_at));
              B !== s && i(B), p({ bus_id: O.bus_id, starts_at: O.starts_at });
            },
            children: [
              /* @__PURE__ */ m("span", { children: [
                l(t, "Next", "Siguiente"),
                ": ",
                le(O.starts_at, t, o)
              ] }),
              /* @__PURE__ */ r("span", { className: "text-[13px] opacity-90", children: U(t, "{0} seats", "{0} puestos", [O.seats_left]) })
            ]
          }
        )
      ] }) : /* @__PURE__ */ r("p", { children: l(t, "Full. Choose another day.", "Lleno. Elija otro día.") }) }),
      /* @__PURE__ */ m("div", { className: "card flex items-center gap-3 !bg-white !bg-none !p-3 shadow-lg dark:!bg-[#1E2026]", children: [
        /* @__PURE__ */ m("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ r("p", { className: "whitespace-nowrap text-[15px] font-extrabold tracking-tight", children: Q(R.total + (D ? R.fee : 0), t) }),
          /* @__PURE__ */ r("p", { className: "text-[12px] opacity-65", children: D ? U(t, "with {0} service fee", "con {0} de servicio", [Q(R.fee, t)]) : l(t, "you pay the operator", "le paga al operador") })
        ] }),
        /* @__PURE__ */ r("button", { type: "button", disabled: !u || g || A, onClick: F, className: "btn-primary min-h-12 shrink-0 !px-4 !text-[14.5px] disabled:opacity-40", children: u ? D ? l(t, "Pay", "Pagar") : l(t, "Reserve", "Reservar") : l(t, "Choose a time", "Elija la hora") })
      ] })
    ] })
  ] });
}
function ka({ tour: e, r: t }) {
  const { lang: n } = j(), a = e.timezone;
  return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { children: t.ticket_token ? l(n, "Your ticket", "Su tiquete") : l(n, "Seats reserved", "Puestos reservados") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-5", children: [
      /* @__PURE__ */ r("h2", { className: "text-[18px] font-extrabold", children: e.title }),
      /* @__PURE__ */ r("p", { className: "mt-1 text-[15px] first-letter:uppercase", children: xt(t.starts_at, n, a) }),
      /* @__PURE__ */ m("p", { className: "text-[15px] font-bold", children: [
        le(t.starts_at, n, a),
        " · Bus ",
        t.bus,
        " · ",
        U(n, t.quantity === 1 ? "{0} person" : "{0} people", t.quantity === 1 ? "{0} persona" : "{0} personas", [t.quantity])
      ] }),
      /* @__PURE__ */ r("p", { className: "mt-2 text-[14px] opacity-75", children: e.meeting_point }),
      /* @__PURE__ */ r("p", { className: "mt-3 text-[20px] font-extrabold", children: Q(t.total_cop + t.fee_cop, n) }),
      t.ticket_token ? /* @__PURE__ */ r("a", { href: `/events/gt/${t.ticket_token}`, className: "btn-primary mt-4 block w-full text-center", children: l(n, "Open my ticket", "Abrir mi tiquete") }) : /* @__PURE__ */ m(V, { children: [
        /* @__PURE__ */ r("p", { className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[14px] font-semibold", children: U(n, "Pay the operator before {0} or the seats go back on sale.", "Páguele al operador antes de las {0} o los puestos vuelven a la venta.", [le(t.hold_until, n, a)]) }),
        t.pay_note && /* @__PURE__ */ m("p", { className: "mt-3 text-[15px]", children: [
          /* @__PURE__ */ m("b", { children: [
            l(n, "How to pay", "Cómo pagar"),
            ":"
          ] }),
          " ",
          t.pay_note
        ] }),
        /* @__PURE__ */ r("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(n, "Your ticket with its QR arrives by email when the operator confirms the payment.", "Su tiquete con el QR le llega al correo cuando el operador confirme el pago.") })
      ] })
    ] })
  ] });
}
const Zt = (e, t) => e.basis === "person" ? e.price_cop * t : e.price_cop, Xt = (e, t, n) => Math.max(e.min_cop, Math.ceil(Math.round((e.start_cop + e.km_cop * t + e.hour_cop * n) * 100) / 1e5) * 1e3), en = (e, t) => Math.ceil(e / Math.max(1, t)), _a = (e) => Math.round(e * 10) / 10, Ca = (e) => Math.max(0.5, Math.ceil(e * 2) / 2), Ie = (e, t) => t >= e.min_people && t <= e.max_people;
async function ue(e, t = {}) {
  const { data: n, error: a } = await he.rpc(e, t);
  if (a) throw a;
  return n;
}
const Ea = () => ue("tour_guide_mine"), Sa = (e) => ue("tour_guide_save", { p: e }), Dt = (e) => ue("tour_guide_set_status", { p_status: e }), Ta = (e) => ue("tour_guide_public", { p_code: e }), Pa = (e, t, n, a) => ue("tour_hire_request", { p_code: e, p: t, p_seen: n, p_op: a }), tn = (e) => ue("tour_hire_list", { p_side: e }), Ma = (e, t) => ue("tour_hire_answer", { p_id: e, p_yes: t }), Ba = (e) => ue("tour_hire_cancel", { p_id: e });
async function Aa(e) {
  if (e.size > 6e6) throw new Error("sheet_too_big");
  const t = e.type || (/\.csv$/i.test(e.name) ? "text/csv" : "");
  if (!/^(image\/(jpeg|png|webp)|application\/pdf|text\/(csv|plain))$/.test(t)) throw new Error("sheet_type");
  const n = new Uint8Array(await e.arrayBuffer());
  let a = "";
  for (let i = 0; i < n.length; i += 32768) a += String.fromCharCode(...n.subarray(i, i + 32768));
  const { data: o, error: s } = await he.functions.invoke("tour-price-read", { body: { type: t, data: btoa(a) } });
  if (s || !o?.ok) throw new Error(o?.error ?? s?.context?.status === 429 ? "sheet_limit" : "sheet_failed");
  return { options: o.options ?? [], unread: o.unread ?? [] };
}
const _e = /* @__PURE__ */ new Map(), Ia = (e, t, n) => [e, ...t, n].join(" → ");
function Ra(e, t, n, a) {
  const o = e?.label?.trim() ?? "", s = n?.label?.trim() ?? "", i = t.map((w) => w.label?.trim()).filter(Boolean), c = Math.max(Date.now() + 6e4, 0), d = o && s ? `${Ia(o, i, s)}@${Math.round(c / 9e5)}` : "", [u, p] = _(() => d ? _e.get(d) : null);
  return G(() => {
    if (!d) {
      p(null);
      return;
    }
    if (_e.has(d)) {
      p(_e.get(d));
      return;
    }
    let w = !0;
    return p(void 0), je().then((y) => new y.maps.DirectionsService().route({
      origin: o,
      destination: s,
      travelMode: y.maps.TravelMode.DRIVING,
      waypoints: i.map((g) => ({ location: g, stopover: !0 })),
      drivingOptions: { departureTime: new Date(c), trafficModel: "bestguess" }
    })).then((y) => {
      const g = y?.routes?.[0]?.legs ?? [], h = g.reduce((b, f) => b + (f.distance?.value ?? 0), 0), k = g.reduce((b, f) => b + ((f.duration_in_traffic ?? f.duration)?.value ?? 0), 0), C = h > 0 ? { km: h / 1e3, minutes: Math.round(k / 60) } : null;
      _e.set(d, C), w && p(C);
    }).catch(() => {
      _e.set(d, null), w && p(null);
    }), () => {
      w = !1;
    };
  }, [d]), u;
}
const Da = (e) => `https://app.oneworldlabs.ai/rides/hire/${e}`, La = (e) => Number(e.replace(/\D/g, "")) || 0, $a = (e) => e ? new Intl.NumberFormat("es-CO").format(e) : "", lt = (e) => e === "van" ? 12 : 100, Fa = { title: "", note: null, kind: "bus", basis: "total", price_cop: 0, min_people: 1, max_people: 40, hours: null }, Ua = (e) => e.title.trim().length < 2 || e.price_cop < 1e3 || e.max_people < e.min_people || e.max_people > lt(e.kind);
function nr() {
  const { lang: e } = j(), t = de(), [n, a] = _(void 0), [o, s] = _(zt()[0].get("tab") === "asks" ? "asks" : "list"), [i, c] = _(""), [d, u] = _([]), [p, w] = _([]), [y, g] = _(null), [h, k] = _([]), [C, b] = _(0), [f, x] = _(""), [N, S] = _(""), [v, T] = _(!1), R = K(null), D = (P) => {
    a(P), P && (c(P.note ?? ""), u(P.options), w(P.rates));
  }, I = () => {
    S(""), Ea().then(D).catch((P) => {
      S(Y(P, e));
    });
  };
  G(I, []);
  const A = () => {
    T(!1), S("");
  }, M = (P, L) => {
    A(), u((z) => z.map((E, q) => q === P ? { ...E, ...L } : E));
  };
  if (n === void 0) return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    N ? /* @__PURE__ */ m(V, { children: [
      /* @__PURE__ */ r(J, { children: N }),
      /* @__PURE__ */ r("button", { type: "button", onClick: I, className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") })
    ] }) : /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })
  ] });
  if (n === null) return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    /* @__PURE__ */ r("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "First your company papers, then your prices.", "Primero los papeles de su empresa, después sus precios.") }),
    /* @__PURE__ */ r("button", { type: "button", onClick: () => t("/rides/tours/new"), className: "btn-primary mt-3 w-full", children: l(e, "Add papers", "Agregar papeles") })
  ] });
  async function F(P) {
    if (P) {
      x("read"), A(), k([]);
      try {
        const L = await Aa(P);
        u((z) => [...L.options, ...z]), b(L.options.length), k(L.unread), L.options.length || S(Y(new Error("sheet_failed"), e));
      } catch (L) {
        S(Y(L, e));
      }
      x("");
    }
  }
  async function O(P) {
    const L = d.findIndex(Ua);
    if (L >= 0) {
      s("list"), g(L), S(U(e, "Finish price {0}: name, price and people.", "Complete el precio {0}: nombre, precio y personas.", [L + 1]));
      return;
    }
    if (p.some((z) => z.min_cop < 1e3 || !z.km_cop && !z.hour_cop)) {
      s("distance"), S(l(e, "Add a lowest price, and a price per kilometer or per hour.", "Agregue un precio mínimo y un precio por kilómetro o por hora."));
      return;
    }
    x("save"), S("");
    try {
      D(await Sa({ note: i, rates: p, options: d })), b(0), k([]), g(null), T(!0), P && (await Dt("live"), a((z) => z && { ...z, status: "live" }));
    } catch (z) {
      S(Y(z, e));
    }
    x("");
  }
  const H = n.status === "live", B = !d.length && !p.length;
  return /* @__PURE__ */ m("div", { className: "pb-40", children: [
    /* @__PURE__ */ r(Z, { back: () => t(-1), children: l(e, "Your prices", "Sus precios") }),
    /* @__PURE__ */ r("div", { className: "mt-2", children: /* @__PURE__ */ r(bt, { value: o, onChange: (P) => s(P), options: [{ value: "list", label: l(e, "Price list", "Lista") }, { value: "distance", label: l(e, "Distance", "Distancia") }, { value: "asks", label: l(e, "Requests", "Solicitudes") }] }) }),
    o === "asks" ? /* @__PURE__ */ r(za, {}) : /* @__PURE__ */ m(V, { children: [
      o === "list" ? /* @__PURE__ */ m(V, { children: [
        /* @__PURE__ */ r("input", { ref: R, type: "file", accept: "image/jpeg,image/png,image/webp,application/pdf,text/csv", className: "hidden", onChange: (P) => {
          F(P.target.files?.[0]), P.target.value = "";
        } }),
        /* @__PURE__ */ m("button", { type: "button", disabled: !!f, onClick: () => R.current?.click(), className: "ow-tap card mt-3 flex w-full items-center gap-3 !p-4 text-left disabled:opacity-60", children: [
          /* @__PURE__ */ r("span", { className: "grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink/5 dark:bg-white/10", children: /* @__PURE__ */ r("svg", { width: "22", height: "22", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ r("path", { d: "M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" }) }) }),
          /* @__PURE__ */ m("span", { className: "min-w-0", children: [
            /* @__PURE__ */ r("b", { className: "block text-[15.5px]", children: f === "read" ? l(e, "Reading your price sheet…", "Leyendo su lista de precios…") : l(e, "Upload your price sheet", "Suba su lista de precios") }),
            /* @__PURE__ */ r("span", { className: "block text-[13.5px] opacity-70", children: l(e, "A photo or PDF. We fill it in, you check it.", "Una foto o un PDF. Llenamos la lista y usted la revisa.") })
          ] })
        ] }),
        C > 0 && /* @__PURE__ */ r("p", { role: "status", className: "mt-3 rounded-xl px-3 py-2.5 text-[14px] font-bold", style: { background: "#FDF3D7", color: "#6B4A00" }, children: C === 1 ? l(e, "Check the first price, then save.", "Revise el primer precio y guarde.") : U(e, "Check the first {0} prices, then save.", "Revise los primeros {0} precios y guarde.", [C]) }),
        h.length > 0 && /* @__PURE__ */ m("p", { className: "mt-2 text-[13.5px]", children: [
          /* @__PURE__ */ r("b", { children: l(e, "We couldn't read:", "No pudimos leer:") }),
          " ",
          h.join(" · ")
        ] }),
        d.map((P, L) => y === L ? /* @__PURE__ */ r(Oa, { o: P, put: (z) => M(L, z), close: () => g(null), remove: () => {
          A(), g(null), u((z) => z.filter((E, q) => q !== L));
        } }, L) : /* @__PURE__ */ r("button", { type: "button", onClick: () => g(L), className: "ow-tap card mt-3 block w-full !p-4 text-left", children: /* @__PURE__ */ r(nn, { o: P }) }, L)),
        /* @__PURE__ */ r("button", { type: "button", onClick: () => {
          A(), u((P) => [...P, Fa]), g(d.length);
        }, className: "ow-tap mt-3 min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Add a price", "Agregar un precio") })
      ] }) : ["van", "bus"].map((P) => /* @__PURE__ */ r(ja, { kind: P, r: p.find((L) => L.kind === P), set: (L) => {
        A(), w((z) => [...z.filter((E) => E.kind !== P), ...L ? [L] : []]);
      } }, P)),
      /* @__PURE__ */ r("section", { className: "card mt-3 !p-4", children: /* @__PURE__ */ r(W, { label: l(e, "What is included", "Qué incluye"), value: i, onChange: (P) => {
        A(), c(P.slice(0, 300));
      }, placeholder: l(e, "Driver, fuel and tolls", "Conductor, combustible y peajes") }) }),
      /* @__PURE__ */ r(J, { children: N }),
      v && !N && /* @__PURE__ */ r("p", { role: "status", className: "mt-3 text-[14px] font-bold text-teal-700 dark:text-teal-300", children: H ? l(e, "Saved. Passengers see these prices now.", "Guardado. Los pasajeros ya ven estos precios.") : l(e, "Saved.", "Guardado.") }),
      /* @__PURE__ */ r("button", { type: "button", disabled: !!f || B, onClick: () => void O(!H), className: "btn-primary mt-3 w-full disabled:opacity-40", children: H ? l(e, "Save", "Guardar") : l(e, "Save and publish", "Guardar y publicar") }),
      H && n.code && /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ r("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(Da(n.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Copy link", "Copiar enlace") }),
        /* @__PURE__ */ r("button", { type: "button", onClick: () => {
          Dt("paused").then(() => a({ ...n, status: "paused" })).catch((P) => S(Y(P, e)));
        }, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Pause", "Pausar") })
      ] })
    ] })
  ] });
}
function nn({ o: e, people: t }) {
  const { lang: n } = j(), a = e.min_people > 1 ? U(n, "{0} to {1} people", "{0} a {1} personas", [e.min_people, e.max_people]) : U(n, "up to {0} people", "hasta {0} personas", [e.max_people]), o = t ? Zt(e, t) : e.price_cop;
  return /* @__PURE__ */ m("span", { className: "block", children: [
    /* @__PURE__ */ r("b", { className: "block text-[16px] leading-snug", children: e.title || l(n, "New price", "Precio nuevo") }),
    /* @__PURE__ */ r("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: [e.kind === "van" ? "Van" : "Bus", a, e.hours ? `${e.hours} h` : ""].filter(Boolean).join(" · ") }),
    e.note && /* @__PURE__ */ r("span", { className: "mt-0.5 block text-[13.5px] opacity-70", children: e.note }),
    /* @__PURE__ */ m("span", { className: "mt-1.5 block text-[17px] font-extrabold", children: [
      Q(o, n),
      " ",
      /* @__PURE__ */ r("span", { className: "text-[13.5px] font-bold opacity-70", children: t || e.basis === "total" ? l(n, "total", "en total") : l(n, "per person", "por persona") })
    ] }),
    t ? /* @__PURE__ */ r("span", { className: "block text-[13.5px] opacity-70", children: U(n, "{0} each", "{0} cada uno", [Q(en(o, t), n)]) }) : null
  ] });
}
function Ce({ label: e, value: t, set: n, hint: a }) {
  return /* @__PURE__ */ r("div", { children: /* @__PURE__ */ r(W, { label: e, inputMode: "numeric", value: $a(t), onChange: (o) => n(Math.min(1e8, La(o))), placeholder: a }) });
}
function Oa({ o: e, put: t, close: n, remove: a }) {
  const { lang: o } = j(), s = (i, c) => /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
    /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: i }),
    /* @__PURE__ */ r("div", { className: "w-[150px] shrink-0", children: c })
  ] });
  return /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ r(W, { label: l(o, "Name", "Nombre"), value: e.title, onChange: (i) => t({ title: i.slice(0, 80) }), placeholder: l(o, "Guatapé, full day", "Guatapé, día completo") }),
    /* @__PURE__ */ m("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ r(be, { on: e.kind === "van", onClick: () => t({ kind: "van", max_people: Math.min(12, e.max_people), min_people: Math.min(12, e.min_people) }), children: "Van" }),
      /* @__PURE__ */ r(be, { on: e.kind === "bus", onClick: () => t({ kind: "bus", max_people: e.max_people <= 12 ? 40 : e.max_people }), children: "Bus" })
    ] }),
    /* @__PURE__ */ r(Ce, { label: l(o, "Price, in pesos", "Precio, en pesos"), value: e.price_cop, set: (i) => t({ price_cop: i }), hint: "450.000" }),
    /* @__PURE__ */ m("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ r(be, { on: e.basis === "total", onClick: () => t({ basis: "total" }), children: l(o, "Total", "En total") }),
      /* @__PURE__ */ r(be, { on: e.basis === "person", onClick: () => t({ basis: "person" }), children: l(o, "Per person", "Por persona") })
    ] }),
    s(l(o, "Fewest people", "Mínimo de personas"), /* @__PURE__ */ r(te, { value: e.min_people, min: 1, max: lt(e.kind), coarse: 5, onChange: (i) => t({ min_people: i ?? 1, max_people: Math.max(e.max_people, i ?? 1) }) })),
    s(l(o, "Most people", "Máximo de personas"), /* @__PURE__ */ r(te, { value: e.max_people, min: 1, max: lt(e.kind), coarse: 5, onChange: (i) => t({ max_people: i ?? 1, min_people: Math.min(e.min_people, i ?? 1) }) })),
    s(l(o, "Hours", "Horas"), /* @__PURE__ */ r(te, { value: e.hours ?? 0, min: 0, max: 240, coarse: 4, onChange: (i) => t({ hours: i || null }) })),
    /* @__PURE__ */ r(W, { label: l(o, "Details", "Detalles"), value: e.note ?? "", onChange: (i) => t({ note: i.slice(0, 200) || null }), placeholder: l(o, "Lunch included", "Incluye almuerzo") }),
    /* @__PURE__ */ m("div", { className: "grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ r("button", { type: "button", onClick: a, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold text-red-700 dark:bg-white/10 dark:text-red-300", children: l(o, "Remove", "Quitar") }),
      /* @__PURE__ */ r("button", { type: "button", onClick: n, className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(o, "Done", "Listo") })
    ] })
  ] });
}
function ja({ kind: e, r: t, set: n }) {
  const { lang: a } = j(), o = t ?? { kind: e, start_cop: 0, km_cop: 0, hour_cop: 0, min_cop: 0 };
  return /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ r(yt, { on: !!t, onChange: (s) => n(s ? o : null), label: e === "van" ? l(a, "Van, 8 to 12 people", "Van, 8 a 12 personas") : l(a, "Bus, 13 people or more", "Bus, 13 personas o más") }),
    t && /* @__PURE__ */ m(V, { children: [
      /* @__PURE__ */ m("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ r(Ce, { label: l(a, "Start", "Arranque"), value: t.start_cop, set: (s) => n({ ...t, start_cop: Math.min(1e7, s) }), hint: "50.000" }),
        /* @__PURE__ */ r(Ce, { label: l(a, "Lowest price", "Precio mínimo"), value: t.min_cop, set: (s) => n({ ...t, min_cop: s }), hint: "150.000" }),
        /* @__PURE__ */ r(Ce, { label: l(a, "Per kilometer", "Por kilómetro"), value: t.km_cop, set: (s) => n({ ...t, km_cop: Math.min(1e6, s) }), hint: "3.000" }),
        /* @__PURE__ */ r(Ce, { label: l(a, "Per hour", "Por hora"), value: t.hour_cop, set: (s) => n({ ...t, hour_cop: Math.min(1e7, s) }), hint: "40.000" })
      ] }),
      (t.km_cop > 0 || t.hour_cop > 0) && /* @__PURE__ */ r("p", { className: "text-[14px]", children: U(a, "Example: 40 km and 3 hours is {0}.", "Ejemplo: 40 km y 3 horas son {0}.", [Q(Xt(t, 40, 3), a)]) })
    ] })
  ] });
}
function za() {
  const { lang: e } = j(), [t, n] = _(null), [a, o] = _(""), [s, i] = _(""), c = () => tn("company").then((u) => {
    n(u), o("");
  }).catch((u) => o(Y(u, e)));
  G(() => {
    c();
  }, []);
  const d = async (u, p) => {
    i(u);
    try {
      await Ma(u, p), await c();
    } catch (w) {
      o(Y(w, e));
    }
    i("");
  };
  return /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ r(J, { children: a }),
    !t && !a && /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }),
    t?.length === 0 && /* @__PURE__ */ r("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "No requests yet. Share your link to get the first one.", "Todavía no hay solicitudes. Comparta su enlace para recibir la primera.") }),
    t?.map((u) => /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ r(an, { h: u }),
      u.state === "sent" && /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ r("button", { type: "button", disabled: !!s, onClick: () => void d(u.id, !1), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10", children: l(e, "Decline", "Rechazar") }),
        /* @__PURE__ */ r("button", { type: "button", disabled: !!s, onClick: () => void d(u.id, !0), className: "btn-primary disabled:opacity-40", children: l(e, "Accept", "Aceptar") })
      ] })
    ] }, u.id))
  ] });
}
function an({ h: e }) {
  const { lang: t } = j(), n = "America/Bogota", [a, o, s] = e.state === "accepted" ? ["#DDF5EC", "#0B5B43", l(t, "Accepted", "Aceptada")] : e.state === "sent" ? ["#FDF3D7", "#6B4A00", l(t, "Waiting", "En espera")] : ["#FBE3E1", "#8E1F17", e.state === "declined" ? l(t, "Declined", "Rechazada") : l(t, "Cancelled", "Cancelada")];
  return /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ m("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ r("b", { className: "min-w-0 text-[16px] leading-snug", children: e.title }),
      /* @__PURE__ */ r("span", { className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold", style: { background: a, color: o }, children: s })
    ] }),
    /* @__PURE__ */ m("p", { className: "mt-0.5 text-[14px] opacity-75", children: [
      e.who,
      " · ",
      U(t, "{0} people", "{0} personas", [e.people]),
      e.hours ? ` · ${e.hours} h` : "",
      e.km ? ` · ${e.km.toLocaleString(t === "en" ? "en-US" : "es-CO")} km` : ""
    ] }),
    /* @__PURE__ */ m("p", { className: "mt-1 text-[14.5px] font-bold", children: [
      xt(e.starts_at, t, n),
      ", ",
      le(e.starts_at, t, n)
    ] }),
    /* @__PURE__ */ m("p", { className: "mt-1 text-[14px] leading-snug", children: [
      e.pickup,
      e.dropoff ? ` → ${e.dropoff}` : ""
    ] }),
    e.note && /* @__PURE__ */ r("p", { className: "mt-1 text-[14px] opacity-75", children: e.note }),
    /* @__PURE__ */ m("p", { className: "mt-1.5 text-[17px] font-extrabold", children: [
      Q(e.total_cop, t),
      " ",
      /* @__PURE__ */ r("span", { className: "text-[13.5px] font-bold opacity-70", children: l(t, "total", "en total") })
    ] })
  ] });
}
function ar() {
  const { lang: e } = j(), { code: t = "" } = Te(), { data: n, loading: a, error: o } = Ve(() => Ta(t), [t]);
  return a ? /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : o || !n ? /* @__PURE__ */ r("p", { className: "card mt-6 !p-6 text-center text-[14px]", children: o ? Y(o, e) : l(e, "This company is not taking requests right now.", "Esta empresa no está recibiendo solicitudes en este momento.") }) : /* @__PURE__ */ r(qa, { g: n });
}
const Re = "America/Bogota";
function qa({ g: e }) {
  const { lang: t } = j(), { userId: n } = Gt(), a = de(), [o, s] = _(10), [i, c] = _(e.options.length ? "option" : "distance"), [d, u] = _(""), [p, w] = _(() => ze(1, Re)), [y, g] = _("08:00"), [h, k] = _(""), [C, b] = _(""), [f, x] = _(0), [N, S] = _(""), [v, T] = _(!1), [R, D] = _(""), [I, A] = _(null), M = K(""), F = o <= 12 && e.rates.some(($) => $.kind === "van") ? "van" : "bus", O = e.rates.find(($) => $.kind === F), H = Ra(i === "distance" && h ? { label: h } : null, [], i === "distance" && C ? { label: C } : null), B = H ? Ca(H.minutes / 60) : 0.5, P = Math.max(B, f), L = H ? _a(H.km) : 0, z = e.options.find(($) => $.id === d && Ie($, o)), E = i === "option" ? z ? Zt(z, o) : 0 : H && O ? Xt(O, L, P) : 0, q = Ye(() => [...e.options].sort(($, ge) => Number(Ie(ge, o)) - Number(Ie($, o))), [e.options, o]), ee = `${p}T${y || "08:00"}:00-05:00`;
  G(() => {
    M.current = crypto.randomUUID(), D("");
  }, [o, i, d, p, y, h, C, P, N]);
  const ae = E > 0 && h.trim().length > 2 && !!p && !!y;
  async function fe() {
    if (!n) {
      a(`/signin?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    T(!0), D("");
    try {
      const $ = await Pa(e.code, { way: i, option_id: i === "option" ? d : null, kind: F, people: o, km: i === "distance" ? L : null, hours: i === "distance" ? P : null, starts_at: ee, pickup: h, dropoff: C || null, note: N }, E, M.current);
      $.ok ? A($.total_cop) : D(Y(new Error("price_changed"), t));
    } catch ($) {
      D(Y($, t));
    }
    T(!1);
  }
  if (I != null) return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ m("section", { className: "card mt-6 !p-6 text-center", children: [
      /* @__PURE__ */ r("h1", { className: "text-[22px] font-extrabold", children: l(t, "Request sent", "Solicitud enviada") }),
      /* @__PURE__ */ r("p", { className: "mt-2 text-[15px]", children: U(t, "{0} answers next. You pay nothing now.", "Ahora responde {0}. Por ahora no paga nada.", [e.company.name]) }),
      /* @__PURE__ */ m("p", { className: "mt-3 text-[15px] font-bold", children: [
        xt(ee, t, Re),
        ", ",
        le(ee, t, Re)
      ] }),
      /* @__PURE__ */ r("p", { className: "mt-1 text-[22px] font-extrabold", children: Q(I, t) })
    ] }),
    /* @__PURE__ */ r("button", { type: "button", onClick: () => a("/rides/hires"), className: "btn-primary mt-3 w-full", children: l(t, "See my requests", "Ver mis solicitudes") })
  ] });
  const se = /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ r(Be, { label: l(t, "Pickup", "Recogida"), lang: t, children: /* @__PURE__ */ r(It, { id: "hire-from", ariaLabel: l(t, "Pickup", "Recogida"), value: h, onChange: k, placeholder: l(t, "Search for an address", "Buscar dirección") }) }),
    i === "distance" && /* @__PURE__ */ r(Be, { label: l(t, "Destination", "Destino"), lang: t, children: /* @__PURE__ */ r(It, { id: "hire-to", ariaLabel: l(t, "Destination", "Destino"), value: C, onChange: b, placeholder: l(t, "Search for an address", "Buscar dirección") }) })
  ] });
  return /* @__PURE__ */ m("div", { className: "pb-56", children: [
    /* @__PURE__ */ r(Z, { children: e.company.name }),
    /* @__PURE__ */ m(ie, { to: `/rides/p/${e.company.id}`, className: "ow-tap card mt-3 flex min-h-12 items-center justify-between gap-3 !p-3 text-[13.5px]", children: [
      /* @__PURE__ */ m("span", { className: "min-w-0 opacity-75", children: [
        l(t, "Tourism registry (RNT)", "Registro de Turismo (RNT)"),
        " ",
        e.company.rnt
      ] }),
      /* @__PURE__ */ m("span", { className: "shrink-0 font-bold", children: [
        l(t, "Reviews", "Reseñas"),
        " ›"
      ] })
    ] }),
    /* @__PURE__ */ m("section", { className: "card mt-3 flex items-center justify-between gap-3 !p-4", children: [
      /* @__PURE__ */ r("span", { className: "text-[15px] font-extrabold", children: l(t, "How many people?", "¿Cuántas personas?") }),
      /* @__PURE__ */ r("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ r(te, { value: o, min: 1, max: 100, coarse: 5, onChange: ($) => s($ ?? 1) }) })
    ] }),
    e.options.length > 0 && e.rates.length > 0 && /* @__PURE__ */ r("div", { className: "mt-3", children: /* @__PURE__ */ r(bt, { value: i, onChange: ($) => c($), options: [{ value: "option", label: l(t, "Fixed prices", "Precios fijos") }, { value: "distance", label: l(t, "Your own trip", "Su propio viaje") }] }) }),
    i === "option" ? q.map(($) => {
      const ge = Ie($, o), Tt = ge && $.id === d;
      return /* @__PURE__ */ r("button", { type: "button", "aria-pressed": Tt, disabled: !ge, onClick: () => u($.id), className: `ow-tap card mt-3 block w-full !p-4 text-left ${ge ? "" : "opacity-50"}`, style: Tt ? { boxShadow: "0 0 0 2.5px #15C2B2" } : void 0, children: /* @__PURE__ */ r(nn, { o: $, people: ge ? o : void 0 }) }, $.id);
    }) : null,
    /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
      se,
      /* @__PURE__ */ r(Be, { label: l(t, "Date", "Fecha"), lang: t, children: /* @__PURE__ */ r(oa, { value: p, onChange: w, min: ze(0, Re) }) }),
      /* @__PURE__ */ r(Be, { label: l(t, "Time", "Hora"), lang: t, children: /* @__PURE__ */ r(ra, { value: y, onChange: g, defaultTime: "08:00" }) }),
      i === "distance" && /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: l(t, "Hours you need it", "Horas que lo necesita") }),
        /* @__PURE__ */ r("div", { className: "w-[150px] shrink-0", children: /* @__PURE__ */ r(te, { value: P, min: B, max: 240, step: 0.5, coarse: 2, onChange: ($) => x($ ?? 0) }) })
      ] }),
      /* @__PURE__ */ r(W, { label: l(t, "Anything the company should know", "Algo que la empresa deba saber"), value: N, onChange: ($) => S($.slice(0, 500)) })
    ] }),
    i === "distance" && !O && /* @__PURE__ */ r(J, { children: l(t, "This company has no vehicle that size.", "Esta empresa no tiene un vehículo de ese tamaño.") }),
    i === "distance" && h && C && H === null && /* @__PURE__ */ r(J, { children: l(t, "We can't measure that trip. Choose both addresses from the list.", "No podemos medir ese viaje. Elija las dos direcciones de la lista.") }),
    e.note && /* @__PURE__ */ m("p", { className: "mt-3 text-[14px]", children: [
      /* @__PURE__ */ r("b", { children: l(t, "Included:", "Incluye:") }),
      " ",
      e.note
    ] }),
    /* @__PURE__ */ r(J, { children: R }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ m("div", { className: "flex items-end justify-between gap-3", children: [
        /* @__PURE__ */ m("span", { className: "text-[14px]", children: [
          /* @__PURE__ */ r("b", { className: "block text-[21px] leading-tight", children: E ? Q(E, t) : "—" }),
          E ? U(t, "{0} each", "{0} cada uno", [Q(en(E, o), t)]) : l(t, "Choose a price and a pickup", "Elija un precio y la recogida")
        ] }),
        i === "distance" && H ? /* @__PURE__ */ m("span", { className: "shrink-0 text-right text-[13.5px] opacity-70", children: [
          L.toLocaleString(t === "en" ? "en-US" : "es-CO"),
          " km",
          /* @__PURE__ */ r("br", {}),
          P,
          " h · ",
          F === "van" ? "Van" : "Bus"
        ] }) : null
      ] }),
      /* @__PURE__ */ r("button", { type: "button", disabled: !ae || v, onClick: () => void fe(), className: "btn-primary mt-3 w-full disabled:opacity-40", children: l(t, "Send request", "Enviar solicitud") })
    ] })
  ] });
}
function or() {
  const { lang: e } = j(), t = de(), [n, a] = _(null), [o, s] = _(""), [i, c] = _(""), [d, u] = _(!1), p = () => tn("mine").then((g) => {
    a(g), s("");
  }).catch((g) => s(Y(g, e)));
  G(() => {
    p();
  }, []);
  const w = async (g) => {
    u(!0);
    try {
      await Ba(g), c(""), await p();
    } catch (h) {
      s(Y(h, e));
    }
    u(!1);
  }, y = "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10";
  return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t(-1), children: l(e, "My requests", "Mis solicitudes") }),
    /* @__PURE__ */ r(J, { children: o }),
    !n && (o ? /* @__PURE__ */ r("button", { type: "button", onClick: () => void p(), className: "btn-primary mt-3 w-full", children: l(e, "Try again", "Intentar otra vez") }) : /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" })),
    n?.length === 0 && /* @__PURE__ */ r("p", { className: "card mt-3 !p-4 text-[14.5px]", children: l(e, "No requests yet.", "Todavía no hay solicitudes.") }),
    n?.map((g) => {
      const h = (g.state === "sent" || g.state === "accepted") && new Date(g.starts_at).getTime() > Date.now();
      return /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ r(an, { h: g }),
        g.state === "declined" && g.decline_note && /* @__PURE__ */ r("p", { className: "mt-2 text-[14px]", children: g.decline_note }),
        h && (i === g.id ? /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ r("button", { type: "button", onClick: () => c(""), className: y, children: l(e, "Keep it", "Conservar") }),
          /* @__PURE__ */ r("button", { type: "button", disabled: d, onClick: () => void w(g.id), className: `${y} text-red-700 dark:text-red-300`, children: l(e, "Yes, cancel", "Sí, cancelar") })
        ] }) : /* @__PURE__ */ r("button", { type: "button", onClick: () => c(g.id), className: `${y} mt-3 w-full`, children: l(e, "Cancel request", "Cancelar solicitud") }))
      ] }, g.id);
    })
  ] });
}
function rr() {
  const { lang: e } = j(), t = de(), n = zt()[0].get("step"), [a, o] = _(n === "buses" || n === "tour" ? n : "papers");
  return /* @__PURE__ */ m("div", { className: "pb-28", children: [
    /* @__PURE__ */ r(Z, { back: () => t("/rides/tours"), children: l(e, "Your company", "Su empresa") }),
    /* @__PURE__ */ r("div", { className: "mt-2", children: /* @__PURE__ */ r(bt, { value: a, onChange: o, options: [{ value: "papers", label: l(e, "Papers", "Papeles") }, { value: "buses", label: l(e, "Buses", "Buses") }, { value: "tour", label: l(e, "Tour", "Tour") }] }) }),
    a === "papers" ? /* @__PURE__ */ r(Ha, { done: () => o("buses") }) : a === "buses" ? /* @__PURE__ */ r(Va, { done: () => o("tour") }) : /* @__PURE__ */ r(Ga, { done: (s) => t(`/rides/tours/${s}/times`) })
  ] });
}
function vt() {
  const { lang: e } = j(), [t, n] = _(!1), [a, o] = _("");
  return { busy: t, err: a, run: async (s) => {
    n(!0), o("");
    try {
      await s();
    } catch (i) {
      o(Y(i, e));
    }
    n(!1);
  } };
}
function Ha({ done: e }) {
  const { lang: t } = j(), n = vt(), [a, o] = _({ legal_name: "", nit: "", rnt_number: "", rnt_valid_until: "", transport_company: "" }), [s, i] = _(!0), [c, d] = _("loading"), [u, p] = _(0);
  G(() => {
    let g = !0;
    return d("loading"), Wt().then((h) => {
      g && (h && (o({ legal_name: h.legal_name, nit: h.nit, rnt_number: h.rnt_number, rnt_valid_until: h.rnt_valid_until, transport_company: h.transport_company ?? "" }), i(h.transport_mode === "own")), d(""));
    }).catch(() => {
      g && d("failed");
    }), () => {
      g = !1;
    };
  }, [u]);
  const w = (g) => (h) => o((k) => ({ ...k, [g]: h })), y = a.legal_name && a.nit && a.rnt_number && a.rnt_valid_until && (s || a.transport_company);
  return c ? c === "loading" ? /* @__PURE__ */ r("p", { className: "py-16 text-center text-sm opacity-60", children: "…" }) : /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ r(J, { children: l(t, "That didn't load.", "No cargó.") }),
    /* @__PURE__ */ r("button", { type: "button", onClick: () => p(u + 1), className: "btn-primary mt-3 w-full", children: l(t, "Try again", "Intentar otra vez") })
  ] }) : /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
    /* @__PURE__ */ r(W, { label: l(t, "Company name", "Nombre de la empresa"), value: a.legal_name, onChange: w("legal_name") }),
    /* @__PURE__ */ r(W, { label: "NIT", value: a.nit, onChange: w("nit"), inputMode: "numeric" }),
    /* @__PURE__ */ m("div", { className: "grid grid-cols-2 items-end gap-2", children: [
      /* @__PURE__ */ r(W, { label: l(t, "RNT number", "Número de RNT"), value: a.rnt_number, onChange: w("rnt_number"), inputMode: "numeric" }),
      /* @__PURE__ */ r(W, { label: l(t, "Valid until", "Vigente hasta"), type: "date", value: a.rnt_valid_until, onChange: w("rnt_valid_until") })
    ] }),
    /* @__PURE__ */ r("p", { className: "text-[13px] opacity-65", children: l(t, "RNT is Colombia's National Tourism Registry. Buyers see your number.", "RNT es el Registro Nacional de Turismo. Los compradores ven su número.") }),
    /* @__PURE__ */ r(yt, { on: s, onChange: i, label: l(t, "The buses are ours", "Los buses son nuestros") }),
    !s && /* @__PURE__ */ r(W, { label: l(t, "Licensed special transport company", "Empresa de transporte especial habilitada"), value: a.transport_company, onChange: w("transport_company") }),
    /* @__PURE__ */ r(J, { children: n.err }),
    /* @__PURE__ */ r("button", { type: "button", disabled: !y || n.busy, className: "btn-primary w-full disabled:opacity-40", onClick: () => n.run(async () => {
      await ma({ ...a, transport_mode: s ? "own" : "contracted", transport_company: s ? null : a.transport_company }), e();
    }), children: l(t, "Next", "Siguiente") })
  ] });
}
const Ya = { plate: "", operation_card: "", soat_until: "", inspection_until: "", insurance_until: "" };
function Va({ done: e }) {
  const { lang: t } = j(), n = vt(), [a, o] = _(0), s = Oe(wt, [a]) ?? [], i = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[s.length] ?? "Z", [c, d] = _("chiva"), [u, p] = _(40), [w, y] = _(Ya), g = (b) => (f) => y((x) => ({ ...x, [b]: f })), h = c === "van" ? 8 : 13, k = c === "van" ? 12 : 100, C = [["chiva", "Chiva"], ["bus", "Bus"], ["van", "Van"]];
  return /* @__PURE__ */ m(V, { children: [
    s.length > 0 && /* @__PURE__ */ r("div", { className: "mt-3 flex flex-wrap gap-2", children: s.map((b) => /* @__PURE__ */ m("span", { className: "card !rounded-xl px-3 py-2 text-[14px] font-extrabold", children: [
      b.label,
      " · ",
      b.seats
    ] }, b.id)) }),
    /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ m("h2", { className: "text-[16px] font-extrabold", children: [
        "Bus ",
        i
      ] }),
      /* @__PURE__ */ r("div", { className: "flex gap-2", children: C.map(([b, f]) => /* @__PURE__ */ r(be, { on: c === b, onClick: () => {
        d(b), p((x) => b === "van" ? Math.min(12, Math.max(8, x)) : Math.max(13, x));
      }, children: f }, b)) }),
      /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: l(t, "People it may carry", "Personas que puede llevar") }),
        /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: u, min: h, max: k, coarse: 5, onChange: (b) => p(b ?? h) }) })
      ] }),
      /* @__PURE__ */ m("div", { className: "grid grid-cols-2 items-end gap-2", children: [
        /* @__PURE__ */ r(W, { label: l(t, "Plate", "Placa"), value: w.plate, onChange: g("plate") }),
        /* @__PURE__ */ r(W, { label: l(t, "Operation card", "Tarjeta de operación"), value: w.operation_card, onChange: g("operation_card") }),
        /* @__PURE__ */ r(W, { type: "date", label: l(t, "SOAT until", "SOAT hasta"), value: w.soat_until, onChange: g("soat_until") }),
        /* @__PURE__ */ r(W, { type: "date", label: l(t, "Inspection until", "Tecnomecánica hasta"), value: w.inspection_until, onChange: g("inspection_until") })
      ] }),
      /* @__PURE__ */ r(W, { type: "date", label: l(t, "Passenger insurance until", "Seguro de pasajeros hasta"), value: w.insurance_until, onChange: g("insurance_until") }),
      /* @__PURE__ */ r(J, { children: n.err }),
      /* @__PURE__ */ r(
        "button",
        {
          type: "button",
          disabled: n.busy || Object.values(w).some((b) => !b),
          className: "ow-tap min-h-12 w-full rounded-2xl bg-ink/5 font-extrabold disabled:opacity-40 dark:bg-white/10",
          onClick: () => n.run(async () => {
            await ha({ label: i, kind: c, seats: u, ...w }), o(a + 1), y({ ...w, plate: "", operation_card: "" });
          }),
          children: U(t, "Add bus {0}", "Agregar bus {0}", [i])
        }
      )
    ] }),
    /* @__PURE__ */ r("button", { type: "button", disabled: !s.length, onClick: e, className: "btn-primary mt-3 w-full disabled:opacity-40", children: l(t, "Next", "Siguiente") })
  ] });
}
function Ga({ done: e }) {
  const { lang: t } = j(), n = vt(), [a, o] = _(""), [s, i] = _(""), [c, d] = _(""), [u, p] = _(""), [w, y] = _(""), [g, h] = _(120), [k, C] = _(40), [b, f] = _(!1), [x, N] = _(10), [S, v] = _(10), T = Number(w.replace(/\D/g, "")), R = s.split(/\n|,|→/).map((I) => I.trim()).filter(Boolean), D = Qt(T, x, b ? x : null, b ? S : null);
  return /* @__PURE__ */ m(V, { children: [
    /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ r(W, { label: l(t, "Name of the tour", "Nombre del tour"), value: a, onChange: o, placeholder: l(t, "Chiva through Medellín", "Chiva por Medellín") }),
      /* @__PURE__ */ r(W, { label: l(t, "Route, stops separated by commas", "Ruta, paradas separadas por comas"), value: s, onChange: i, placeholder: "El Poblado, La 70, Pueblito Paisa" }),
      /* @__PURE__ */ r(W, { label: l(t, "Where people get on", "Dónde se sube la gente"), value: c, onChange: d }),
      /* @__PURE__ */ r(W, { label: l(t, "Price per ticket, in pesos", "Precio por tiquete, en pesos"), inputMode: "numeric", value: T ? new Intl.NumberFormat("es-CO").format(T) : "", onChange: y, placeholder: "110.000" }),
      /* @__PURE__ */ r("p", { className: "!mt-1 text-[13px] opacity-65", children: l(t, "Your price. We never change it.", "Su precio. Nosotros nunca lo cambiamos.") }),
      /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ m("span", { className: "text-[14px] font-bold", children: [
          l(t, "How long", "Cuánto dura"),
          /* @__PURE__ */ r("span", { className: "block text-[13px] font-normal opacity-65", children: Nt(g, t) })
        ] }),
        /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: g, min: 15, max: 1440, step: 15, coarse: 30, onChange: (I) => h(I ?? 60) }) })
      ] }),
      /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
        /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: l(t, "Most people per trip", "Máximo de personas por viaje") }),
        /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: k, min: 8, max: 100, coarse: 5, onChange: (I) => C(I ?? 8) }) })
      ] }),
      /* @__PURE__ */ r(W, { label: l(t, "How people pay you", "Cómo le pagan"), value: u, onChange: p, placeholder: l(t, "Nequi number, or cash at the bus", "Número de Nequi, o efectivo en el bus") })
    ] }),
    /* @__PURE__ */ m("section", { className: "card mt-3 space-y-3 !p-4", children: [
      /* @__PURE__ */ r(yt, { on: b, onChange: f, label: l(t, "Group price", "Precio de grupo"), note: l(t, "Only when one person pays for everybody at once.", "Solo cuando una persona paga por todos de una vez.") }),
      b && /* @__PURE__ */ m(V, { children: [
        /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: l(t, "From how many people", "Desde cuántas personas") }),
          /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: x, min: 2, max: 100, onChange: (I) => N(I ?? 10) }) })
        ] }),
        /* @__PURE__ */ m("div", { className: "flex items-center justify-between gap-3", children: [
          /* @__PURE__ */ r("span", { className: "text-[14px] font-bold", children: l(t, "Percent less", "Por ciento menos") }),
          /* @__PURE__ */ r("div", { className: "w-[150px]", children: /* @__PURE__ */ r(te, { value: S, min: 1, max: 50, onChange: (I) => v(I ?? 10) }) })
        ] }),
        T > 0 && /* @__PURE__ */ r("p", { className: "text-[13.5px]", children: U(t, "{0} people pay {1}. That costs you {2}.", "{0} personas pagan {1}. A usted le cuesta {2}.", [x, Q(D.total, t), Q(D.saved, t)]) })
      ] })
    ] }),
    /* @__PURE__ */ r(J, { children: n.err }),
    /* @__PURE__ */ r("button", { type: "button", disabled: n.busy || !a || !R.length || !c || T < 1e3, className: "btn-primary mt-3 w-full disabled:opacity-40", onClick: () => n.run(async () => {
      const I = await fa({ title: a, route: R, meeting_point: c, price_cop: T, duration_min: g, max_people: k, group_min: b ? x : null, group_percent: b ? S : null, pay_note: u });
      e(I.id);
    }), children: l(t, "Next: departure times", "Siguiente: horas de salida") })
  ] });
}
const on = 1440, rn = (e) => `${String(Math.floor(e / 60)).padStart(2, "0")}:${String(e % 60).padStart(2, "0")}`, Lt = (e) => {
  const [t, n] = e.split(":").map(Number);
  return t * 60 + n;
};
function Ue(e) {
  const t = /* @__PURE__ */ new Set();
  if (e.every > 0) for (let n = e.first; n <= e.last && n < on; n += e.every) t.add(n);
  return e.removed.forEach((n) => t.delete(n)), e.added.forEach((n) => t.add(n)), [...t].sort((n, a) => n - a);
}
function ct(e, t, n) {
  const a = Array.from({ length: t }, () => []), o = [];
  for (const s of e) {
    let i = -1;
    for (let c = 0; c < t; c++) {
      const d = a[c].length ? a[c][a[c].length - 1] + n : -1 / 0;
      if (d > s || a[c].length && s + n - on > a[c][0]) continue;
      const u = i < 0 ? 1 / 0 : a[i].length ? a[i][a[i].length - 1] + n : -1 / 0;
      d < u && (i = c);
    }
    i < 0 ? o.push(s) : a[i].push(s);
  }
  return { byBus: a, noBus: o };
}
const $t = (e, t) => Math.max(5, Math.ceil(t / Math.max(1, e) / 5) * 5);
function Ka(e, t, n) {
  return e.flatMap((a) => a.days.length ? ct(Ue(a), t.length, n).byBus.map((o, s) => ({ bus_id: t[s], weekdays: [...a.days].sort((i, c) => i - c), times: o.map(rn) })).filter((o) => o.times.length) : []);
}
const Wa = (e, t, n) => e.map((a, o) => o === t ? { ...a, days: a.days.includes(n) ? a.days.filter((s) => s !== n) : [...a.days, n] } : { ...a, days: a.days.filter((s) => s !== n) }), Ja = [1, 2, 3, 4, 5, 6, 0], De = ["#0F766E", "#B45309", "#4338CA", "#BE185D", "#15803D", "#7C2D12", "#1D4ED8", "#6D28D9"], Le = { days: [1, 2, 3, 4, 5, 6, 0], first: 13 * 60, last: 21 * 60, every: 30, removed: [], added: [] };
function sr() {
  const { lang: e } = j(), { id: t = "" } = Te(), n = de(), a = Oe(wt, [t]), o = Oe(() => Kt(t), [t]), [s, i] = _([]), [c, d] = _([Le]), [u, p] = _(!1), [w, y] = _(""), [g, h] = _(!1), k = Ye(() => (a ?? []).filter((v) => !s.includes(v.id)), [a, s]);
  if (G(() => {
    h(!1), y("");
  }, [c, s]), G(() => {
    if (a?.length && o) {
      const v = $t(a.length, o.duration_min + o.turnaround_min);
      v > 30 && d((T) => T.length === 1 && T[0] === Le ? [{ ...Le, every: v }] : T);
    }
  }, [a, o]), !a || !o) return null;
  const C = o.duration_min + o.turnaround_min, b = (v, T) => d((R) => R.map((D, I) => I === v ? { ...D, ...T } : D)), f = [l(e, "Su", "Do"), l(e, "Mo", "Lu"), l(e, "Tu", "Ma"), l(e, "We", "Mi"), l(e, "Th", "Ju"), l(e, "Fr", "Vi"), l(e, "Sa", "Sá")], x = c.some((v) => v.days.length > 0 && ct(Ue(v), k.length, C).noBus.length > 0), N = c.reduce((v, T) => v + Ue(T).length * T.days.length, 0);
  async function S() {
    p(!0), y("");
    try {
      await ga(t, Ka(c, k.map((v) => v.id), C)), h(!0), n("/rides/tours");
    } catch (v) {
      y(Y(v, e));
    }
    p(!1);
  }
  return /* @__PURE__ */ m("div", { className: "pb-28", children: [
    /* @__PURE__ */ r(Z, { back: () => n(-1), children: l(e, "Departure times", "Horas de salida") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ r("h2", { className: "text-[15px] font-extrabold", children: l(e, "Buses", "Buses") }),
      /* @__PURE__ */ r("div", { className: "mt-2 grid grid-cols-5 gap-1.5", children: a.map((v, T) => /* @__PURE__ */ r(
        be,
        {
          on: !s.includes(v.id),
          tint: De[T % De.length],
          label: `${l(e, "Bus", "Bus")} ${v.label}`,
          onClick: () => i((R) => R.includes(v.id) ? R.filter((D) => D !== v.id) : [...R, v.id]),
          children: /* @__PURE__ */ m("span", { className: "whitespace-nowrap", children: [
            v.label,
            " ",
            /* @__PURE__ */ r("span", { className: "text-[12px] opacity-80", children: v.seats })
          ] })
        },
        v.id
      )) })
    ] }),
    c.map((v, T) => {
      const R = Ue(v), D = ct(R, k.length, C), I = $t(k.length, C), A = (M) => D.byBus.findIndex((F) => F.includes(M));
      return /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
        /* @__PURE__ */ r("div", { className: "flex justify-between gap-1", children: Ja.map((M) => /* @__PURE__ */ r(
          "button",
          {
            type: "button",
            "aria-pressed": v.days.includes(M),
            onClick: () => d((F) => Wa(F, T, M)),
            className: `ow-tap grid h-11 min-w-0 flex-1 place-items-center rounded-xl text-[13px] font-extrabold ${v.days.includes(M) ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 opacity-70 dark:bg-white/10"}`,
            children: f[M]
          },
          M
        )) }),
        /* @__PURE__ */ r("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [["first", l(e, "First", "Primera")], ["last", l(e, "Last", "Última")]].map(([M, F]) => /* @__PURE__ */ m("label", { className: "rounded-xl bg-ink/5 px-3 py-2 dark:bg-white/10", children: [
          /* @__PURE__ */ r("span", { className: "block text-[12px] font-bold opacity-60", children: F }),
          /* @__PURE__ */ r(
            "input",
            {
              type: "time",
              step: 300,
              value: rn(v[M]),
              onChange: (O) => O.target.value && b(T, { [M]: Lt(O.target.value), removed: [], added: [] }),
              className: "mt-0.5 h-8 w-full bg-transparent text-[17px] font-extrabold outline-none [&::-webkit-calendar-picker-indicator]:hidden"
            }
          )
        ] }, M)) }),
        /* @__PURE__ */ m("div", { className: "mt-3 flex items-center gap-2", children: [
          /* @__PURE__ */ r("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: l(e, "Every", "Cada") }),
          /* @__PURE__ */ r("div", { className: "grid flex-1 grid-cols-5 gap-1", children: [10, 15, 30, 45, 60].map((M) => /* @__PURE__ */ r(
            "button",
            {
              type: "button",
              "aria-pressed": v.every === M,
              onClick: () => b(T, { every: M, removed: [], added: [] }),
              className: `ow-tap h-11 rounded-xl text-[13px] font-extrabold ${v.every === M ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-ink/5 dark:bg-white/10"}`,
              children: M === 60 ? l(e, "1 h", "1 h") : M
            },
            M
          )) }),
          /* @__PURE__ */ r("span", { className: "shrink-0 text-[13px] font-bold opacity-60", children: "min" })
        ] }),
        D.noBus.length > 0 && k.length > 0 && /* @__PURE__ */ m("div", { role: "status", className: "mt-3 rounded-xl bg-amber-500/15 p-3 text-[13.5px] leading-snug", children: [
          /* @__PURE__ */ r("p", { children: U(e, "{0} buses can leave every {1} minutes at most. {2} times have no bus.", "Con {0} buses se puede salir máximo cada {1} minutos. {2} horas quedan sin bus.", [k.length, I, D.noBus.length]) }),
          /* @__PURE__ */ r("button", { type: "button", onClick: () => b(T, { every: I, removed: [], added: [] }), className: "ow-tap mt-1 min-h-11 font-extrabold underline underline-offset-4", children: U(e, "Use every {0} minutes", "Usar cada {0} minutos", [I]) })
        ] }),
        /* @__PURE__ */ r("p", { className: "mt-3 text-[14px] font-extrabold", children: U(e, "{0} departures a day", "{0} salidas al día", [R.length]) }),
        [["am", R.filter((M) => M < 720)], ["pm", R.filter((M) => M >= 720)]].map(([M, F]) => (M === "pm" || F.length > 0) && /* @__PURE__ */ m("div", { children: [
          /* @__PURE__ */ r("p", { className: "mt-2 text-[12px] font-bold opacity-60", children: M === "am" ? l(e, "Morning", "Mañana") : l(e, "Afternoon and night", "Tarde y noche") }),
          /* @__PURE__ */ m("div", { className: "mt-1 grid grid-cols-4 gap-1.5", children: [
            F.map((O) => {
              const H = A(O), B = a.findIndex((P) => P.id === k[H]?.id);
              return /* @__PURE__ */ m(
                "button",
                {
                  type: "button",
                  "aria-label": U(e, "Remove {0}", "Quitar {0}", [Rt(O, e)]),
                  onClick: () => b(T, { removed: [...v.removed, O], added: v.added.filter((P) => P !== O) }),
                  className: "ow-tap flex h-11 items-center justify-center gap-1 rounded-lg text-[12px] font-bold text-white",
                  style: { background: H < 0 ? "#B91C1C" : De[B % De.length] },
                  children: [
                    /* @__PURE__ */ r("span", { className: "whitespace-nowrap", children: Rt(O, "en").replace(/\s[AP]M/, "") }),
                    /* @__PURE__ */ r("span", { className: "opacity-80", children: H < 0 ? "?" : k[H].label })
                  ]
                },
                O
              );
            }),
            M === "pm" && /* @__PURE__ */ m("label", { className: "ow-tap relative grid h-11 place-items-center rounded-lg bg-ink/5 text-[18px] font-bold dark:bg-white/10", "aria-label": l(e, "Add a time", "Agregar una hora"), children: [
              "+",
              /* @__PURE__ */ r("input", { type: "time", className: "absolute inset-0 opacity-0", onBlur: (O) => {
                if (O.target.value) {
                  const H = Lt(O.target.value);
                  b(T, { added: [...v.added, H], removed: v.removed.filter((B) => B !== H) }), O.target.value = "";
                }
              } })
            ] })
          ] })
        ] }, M)),
        /* @__PURE__ */ r("p", { className: "mt-2 text-[12.5px] opacity-60", children: l(e, "Tap a time to remove it.", "Toque una hora para quitarla.") })
      ] }, T);
    }),
    /* @__PURE__ */ r("button", { type: "button", onClick: () => d((v) => [...v, { ...Le, days: [] }]), className: "ow-tap mx-auto mt-2 block min-h-11 px-3 text-[14px] font-bold underline underline-offset-4", children: l(e, "Different times on some days", "Otras horas en algunos días") }),
    /* @__PURE__ */ r(J, { children: w }),
    /* @__PURE__ */ r("button", { type: "button", disabled: u || x || !N || !k.length, onClick: S, className: "btn-primary mt-3 w-full disabled:opacity-40", children: g ? l(e, "Saved", "Guardado") : U(e, "Save {0} trips a week", "Guardar {0} viajes por semana", [N]) })
  ] });
}
var Pe = {}, Qa = function() {
  return typeof Promise == "function" && Promise.prototype && Promise.prototype.then;
}, sn = {}, X = {};
let kt;
const Za = [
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
X.getSymbolSize = function(t) {
  if (!t) throw new Error('"version" cannot be null or undefined');
  if (t < 1 || t > 40) throw new Error('"version" should be in range from 1 to 40');
  return t * 4 + 17;
};
X.getSymbolTotalCodewords = function(t) {
  return Za[t];
};
X.getBCHDigit = function(e) {
  let t = 0;
  for (; e !== 0; )
    t++, e >>>= 1;
  return t;
};
X.setToSJISFunction = function(t) {
  if (typeof t != "function")
    throw new Error('"toSJISFunc" is not a valid function.');
  kt = t;
};
X.isKanjiModeEnabled = function() {
  return typeof kt < "u";
};
X.toSJIS = function(t) {
  return kt(t);
};
var Ge = {};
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
  }, e.from = function(a, o) {
    if (e.isValid(a))
      return a;
    try {
      return t(a);
    } catch {
      return o;
    }
  };
})(Ge);
function ln() {
  this.buffer = [], this.length = 0;
}
ln.prototype = {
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
var Xa = ln;
function Me(e) {
  if (!e || e < 1)
    throw new Error("BitMatrix size must be defined and greater than 0");
  this.size = e, this.data = new Uint8Array(e * e), this.reservedBit = new Uint8Array(e * e);
}
Me.prototype.set = function(e, t, n, a) {
  const o = e * this.size + t;
  this.data[o] = n, a && (this.reservedBit[o] = !0);
};
Me.prototype.get = function(e, t) {
  return this.data[e * this.size + t];
};
Me.prototype.xor = function(e, t, n) {
  this.data[e * this.size + t] ^= n;
};
Me.prototype.isReserved = function(e, t) {
  return this.reservedBit[e * this.size + t];
};
var eo = Me, cn = {};
(function(e) {
  const t = X.getSymbolSize;
  e.getRowColCoords = function(a) {
    if (a === 1) return [];
    const o = Math.floor(a / 7) + 2, s = t(a), i = s === 145 ? 26 : Math.ceil((s - 13) / (2 * o - 2)) * 2, c = [s - 7];
    for (let d = 1; d < o - 1; d++)
      c[d] = c[d - 1] - i;
    return c.push(6), c.reverse();
  }, e.getPositions = function(a) {
    const o = [], s = e.getRowColCoords(a), i = s.length;
    for (let c = 0; c < i; c++)
      for (let d = 0; d < i; d++)
        c === 0 && d === 0 || // top-left
        c === 0 && d === i - 1 || // bottom-left
        c === i - 1 && d === 0 || o.push([s[c], s[d]]);
    return o;
  };
})(cn);
var dn = {};
const to = X.getSymbolSize, Ft = 7;
dn.getPositions = function(t) {
  const n = to(t);
  return [
    // top-left
    [0, 0],
    // top-right
    [n - Ft, 0],
    // bottom-left
    [0, n - Ft]
  ];
};
var un = {};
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
  e.isValid = function(o) {
    return o != null && o !== "" && !isNaN(o) && o >= 0 && o <= 7;
  }, e.from = function(o) {
    return e.isValid(o) ? parseInt(o, 10) : void 0;
  }, e.getPenaltyN1 = function(o) {
    const s = o.size;
    let i = 0, c = 0, d = 0, u = null, p = null;
    for (let w = 0; w < s; w++) {
      c = d = 0, u = p = null;
      for (let y = 0; y < s; y++) {
        let g = o.get(w, y);
        g === u ? c++ : (c >= 5 && (i += t.N1 + (c - 5)), u = g, c = 1), g = o.get(y, w), g === p ? d++ : (d >= 5 && (i += t.N1 + (d - 5)), p = g, d = 1);
      }
      c >= 5 && (i += t.N1 + (c - 5)), d >= 5 && (i += t.N1 + (d - 5));
    }
    return i;
  }, e.getPenaltyN2 = function(o) {
    const s = o.size;
    let i = 0;
    for (let c = 0; c < s - 1; c++)
      for (let d = 0; d < s - 1; d++) {
        const u = o.get(c, d) + o.get(c, d + 1) + o.get(c + 1, d) + o.get(c + 1, d + 1);
        (u === 4 || u === 0) && i++;
      }
    return i * t.N2;
  }, e.getPenaltyN3 = function(o) {
    const s = o.size;
    let i = 0, c = 0, d = 0;
    for (let u = 0; u < s; u++) {
      c = d = 0;
      for (let p = 0; p < s; p++)
        c = c << 1 & 2047 | o.get(u, p), p >= 10 && (c === 1488 || c === 93) && i++, d = d << 1 & 2047 | o.get(p, u), p >= 10 && (d === 1488 || d === 93) && i++;
    }
    return i * t.N3;
  }, e.getPenaltyN4 = function(o) {
    let s = 0;
    const i = o.data.length;
    for (let d = 0; d < i; d++) s += o.data[d];
    return Math.abs(Math.ceil(s * 100 / i / 5) - 10) * t.N4;
  };
  function n(a, o, s) {
    switch (a) {
      case e.Patterns.PATTERN000:
        return (o + s) % 2 === 0;
      case e.Patterns.PATTERN001:
        return o % 2 === 0;
      case e.Patterns.PATTERN010:
        return s % 3 === 0;
      case e.Patterns.PATTERN011:
        return (o + s) % 3 === 0;
      case e.Patterns.PATTERN100:
        return (Math.floor(o / 2) + Math.floor(s / 3)) % 2 === 0;
      case e.Patterns.PATTERN101:
        return o * s % 2 + o * s % 3 === 0;
      case e.Patterns.PATTERN110:
        return (o * s % 2 + o * s % 3) % 2 === 0;
      case e.Patterns.PATTERN111:
        return (o * s % 3 + (o + s) % 2) % 2 === 0;
      default:
        throw new Error("bad maskPattern:" + a);
    }
  }
  e.applyMask = function(o, s) {
    const i = s.size;
    for (let c = 0; c < i; c++)
      for (let d = 0; d < i; d++)
        s.isReserved(d, c) || s.xor(d, c, n(o, d, c));
  }, e.getBestMask = function(o, s) {
    const i = Object.keys(e.Patterns).length;
    let c = 0, d = 1 / 0;
    for (let u = 0; u < i; u++) {
      s(u), e.applyMask(u, o);
      const p = e.getPenaltyN1(o) + e.getPenaltyN2(o) + e.getPenaltyN3(o) + e.getPenaltyN4(o);
      e.applyMask(u, o), p < d && (d = p, c = u);
    }
    return c;
  };
})(un);
var Ke = {};
const ce = Ge, $e = [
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
], Fe = [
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
Ke.getBlocksCount = function(t, n) {
  switch (n) {
    case ce.L:
      return $e[(t - 1) * 4 + 0];
    case ce.M:
      return $e[(t - 1) * 4 + 1];
    case ce.Q:
      return $e[(t - 1) * 4 + 2];
    case ce.H:
      return $e[(t - 1) * 4 + 3];
    default:
      return;
  }
};
Ke.getTotalCodewordsCount = function(t, n) {
  switch (n) {
    case ce.L:
      return Fe[(t - 1) * 4 + 0];
    case ce.M:
      return Fe[(t - 1) * 4 + 1];
    case ce.Q:
      return Fe[(t - 1) * 4 + 2];
    case ce.H:
      return Fe[(t - 1) * 4 + 3];
    default:
      return;
  }
};
var pn = {}, We = {};
const Ee = new Uint8Array(512), qe = new Uint8Array(256);
(function() {
  let t = 1;
  for (let n = 0; n < 255; n++)
    Ee[n] = t, qe[t] = n, t <<= 1, t & 256 && (t ^= 285);
  for (let n = 255; n < 512; n++)
    Ee[n] = Ee[n - 255];
})();
We.log = function(t) {
  if (t < 1) throw new Error("log(" + t + ")");
  return qe[t];
};
We.exp = function(t) {
  return Ee[t];
};
We.mul = function(t, n) {
  return t === 0 || n === 0 ? 0 : Ee[qe[t] + qe[n]];
};
(function(e) {
  const t = We;
  e.mul = function(a, o) {
    const s = new Uint8Array(a.length + o.length - 1);
    for (let i = 0; i < a.length; i++)
      for (let c = 0; c < o.length; c++)
        s[i + c] ^= t.mul(a[i], o[c]);
    return s;
  }, e.mod = function(a, o) {
    let s = new Uint8Array(a);
    for (; s.length - o.length >= 0; ) {
      const i = s[0];
      for (let d = 0; d < o.length; d++)
        s[d] ^= t.mul(o[d], i);
      let c = 0;
      for (; c < s.length && s[c] === 0; ) c++;
      s = s.slice(c);
    }
    return s;
  }, e.generateECPolynomial = function(a) {
    let o = new Uint8Array([1]);
    for (let s = 0; s < a; s++)
      o = e.mul(o, new Uint8Array([1, t.exp(s)]));
    return o;
  };
})(pn);
const mn = pn;
function _t(e) {
  this.genPoly = void 0, this.degree = e, this.degree && this.initialize(this.degree);
}
_t.prototype.initialize = function(t) {
  this.degree = t, this.genPoly = mn.generateECPolynomial(this.degree);
};
_t.prototype.encode = function(t) {
  if (!this.genPoly)
    throw new Error("Encoder not initialized");
  const n = new Uint8Array(t.length + this.degree);
  n.set(t);
  const a = mn.mod(n, this.genPoly), o = this.degree - a.length;
  if (o > 0) {
    const s = new Uint8Array(this.degree);
    return s.set(a, o), s;
  }
  return a;
};
var no = _t, hn = {}, pe = {}, Ct = {};
Ct.isValid = function(t) {
  return !isNaN(t) && t >= 1 && t <= 40;
};
var re = {};
const fn = "[0-9]+", ao = "[A-Z $%*+\\-./:]+";
let Se = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
Se = Se.replace(/u/g, "\\u");
const oo = "(?:(?![A-Z0-9 $%*+\\-./:]|" + Se + `)(?:.|[\r
]))+`;
re.KANJI = new RegExp(Se, "g");
re.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
re.BYTE = new RegExp(oo, "g");
re.NUMERIC = new RegExp(fn, "g");
re.ALPHANUMERIC = new RegExp(ao, "g");
const ro = new RegExp("^" + Se + "$"), so = new RegExp("^" + fn + "$"), io = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
re.testKanji = function(t) {
  return ro.test(t);
};
re.testNumeric = function(t) {
  return so.test(t);
};
re.testAlphanumeric = function(t) {
  return io.test(t);
};
(function(e) {
  const t = Ct, n = re;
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
  function a(o) {
    if (typeof o != "string")
      throw new Error("Param is not a string");
    switch (o.toLowerCase()) {
      case "numeric":
        return e.NUMERIC;
      case "alphanumeric":
        return e.ALPHANUMERIC;
      case "kanji":
        return e.KANJI;
      case "byte":
        return e.BYTE;
      default:
        throw new Error("Unknown mode: " + o);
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
})(pe);
(function(e) {
  const t = X, n = Ke, a = Ge, o = pe, s = Ct, i = 7973, c = t.getBCHDigit(i);
  function d(y, g, h) {
    for (let k = 1; k <= 40; k++)
      if (g <= e.getCapacity(k, h, y))
        return k;
  }
  function u(y, g) {
    return o.getCharCountIndicator(y, g) + 4;
  }
  function p(y, g) {
    let h = 0;
    return y.forEach(function(k) {
      const C = u(k.mode, g);
      h += C + k.getBitsLength();
    }), h;
  }
  function w(y, g) {
    for (let h = 1; h <= 40; h++)
      if (p(y, h) <= e.getCapacity(h, g, o.MIXED))
        return h;
  }
  e.from = function(g, h) {
    return s.isValid(g) ? parseInt(g, 10) : h;
  }, e.getCapacity = function(g, h, k) {
    if (!s.isValid(g))
      throw new Error("Invalid QR Code version");
    typeof k > "u" && (k = o.BYTE);
    const C = t.getSymbolTotalCodewords(g), b = n.getTotalCodewordsCount(g, h), f = (C - b) * 8;
    if (k === o.MIXED) return f;
    const x = f - u(k, g);
    switch (k) {
      case o.NUMERIC:
        return Math.floor(x / 10 * 3);
      case o.ALPHANUMERIC:
        return Math.floor(x / 11 * 2);
      case o.KANJI:
        return Math.floor(x / 13);
      case o.BYTE:
      default:
        return Math.floor(x / 8);
    }
  }, e.getBestVersionForData = function(g, h) {
    let k;
    const C = a.from(h, a.M);
    if (Array.isArray(g)) {
      if (g.length > 1)
        return w(g, C);
      if (g.length === 0)
        return 1;
      k = g[0];
    } else
      k = g;
    return d(k.mode, k.getLength(), C);
  }, e.getEncodedBits = function(g) {
    if (!s.isValid(g) || g < 7)
      throw new Error("Invalid QR Code version");
    let h = g << 12;
    for (; t.getBCHDigit(h) - c >= 0; )
      h ^= i << t.getBCHDigit(h) - c;
    return g << 12 | h;
  };
})(hn);
var gn = {};
const dt = X, bn = 1335, lo = 21522, Ut = dt.getBCHDigit(bn);
gn.getEncodedBits = function(t, n) {
  const a = t.bit << 3 | n;
  let o = a << 10;
  for (; dt.getBCHDigit(o) - Ut >= 0; )
    o ^= bn << dt.getBCHDigit(o) - Ut;
  return (a << 10 | o) ^ lo;
};
var yn = {};
const co = pe;
function we(e) {
  this.mode = co.NUMERIC, this.data = e.toString();
}
we.getBitsLength = function(t) {
  return 10 * Math.floor(t / 3) + (t % 3 ? t % 3 * 3 + 1 : 0);
};
we.prototype.getLength = function() {
  return this.data.length;
};
we.prototype.getBitsLength = function() {
  return we.getBitsLength(this.data.length);
};
we.prototype.write = function(t) {
  let n, a, o;
  for (n = 0; n + 3 <= this.data.length; n += 3)
    a = this.data.substr(n, 3), o = parseInt(a, 10), t.put(o, 10);
  const s = this.data.length - n;
  s > 0 && (a = this.data.substr(n), o = parseInt(a, 10), t.put(o, s * 3 + 1));
};
var uo = we;
const po = pe, et = [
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
function xe(e) {
  this.mode = po.ALPHANUMERIC, this.data = e;
}
xe.getBitsLength = function(t) {
  return 11 * Math.floor(t / 2) + 6 * (t % 2);
};
xe.prototype.getLength = function() {
  return this.data.length;
};
xe.prototype.getBitsLength = function() {
  return xe.getBitsLength(this.data.length);
};
xe.prototype.write = function(t) {
  let n;
  for (n = 0; n + 2 <= this.data.length; n += 2) {
    let a = et.indexOf(this.data[n]) * 45;
    a += et.indexOf(this.data[n + 1]), t.put(a, 11);
  }
  this.data.length % 2 && t.put(et.indexOf(this.data[n]), 6);
};
var mo = xe;
const ho = pe;
function Ne(e) {
  this.mode = ho.BYTE, typeof e == "string" ? this.data = new TextEncoder().encode(e) : this.data = new Uint8Array(e);
}
Ne.getBitsLength = function(t) {
  return t * 8;
};
Ne.prototype.getLength = function() {
  return this.data.length;
};
Ne.prototype.getBitsLength = function() {
  return Ne.getBitsLength(this.data.length);
};
Ne.prototype.write = function(e) {
  for (let t = 0, n = this.data.length; t < n; t++)
    e.put(this.data[t], 8);
};
var fo = Ne;
const go = pe, bo = X;
function ve(e) {
  this.mode = go.KANJI, this.data = e;
}
ve.getBitsLength = function(t) {
  return t * 13;
};
ve.prototype.getLength = function() {
  return this.data.length;
};
ve.prototype.getBitsLength = function() {
  return ve.getBitsLength(this.data.length);
};
ve.prototype.write = function(e) {
  let t;
  for (t = 0; t < this.data.length; t++) {
    let n = bo.toSJIS(this.data[t]);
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
var yo = ve, wn = { exports: {} };
(function(e) {
  var t = {
    single_source_shortest_paths: function(n, a, o) {
      var s = {}, i = {};
      i[a] = 0;
      var c = t.PriorityQueue.make();
      c.push(a, 0);
      for (var d, u, p, w, y, g, h, k, C; !c.empty(); ) {
        d = c.pop(), u = d.value, w = d.cost, y = n[u] || {};
        for (p in y)
          y.hasOwnProperty(p) && (g = y[p], h = w + g, k = i[p], C = typeof i[p] > "u", (C || k > h) && (i[p] = h, c.push(p, h), s[p] = u));
      }
      if (typeof o < "u" && typeof i[o] > "u") {
        var b = ["Could not find a path from ", a, " to ", o, "."].join("");
        throw new Error(b);
      }
      return s;
    },
    extract_shortest_path_from_predecessor_list: function(n, a) {
      for (var o = [], s = a; s; )
        o.push(s), n[s], s = n[s];
      return o.reverse(), o;
    },
    find_path: function(n, a, o) {
      var s = t.single_source_shortest_paths(n, a, o);
      return t.extract_shortest_path_from_predecessor_list(
        s,
        o
      );
    },
    /**
     * A very naive priority queue implementation.
     */
    PriorityQueue: {
      make: function(n) {
        var a = t.PriorityQueue, o = {}, s;
        n = n || {};
        for (s in a)
          a.hasOwnProperty(s) && (o[s] = a[s]);
        return o.queue = [], o.sorter = n.sorter || a.default_sorter, o;
      },
      default_sorter: function(n, a) {
        return n.cost - a.cost;
      },
      /**
       * Add a new item to the queue and ensure the highest priority element
       * is at the front of the queue.
       */
      push: function(n, a) {
        var o = { value: n, cost: a };
        this.queue.push(o), this.queue.sort(this.sorter);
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
})(wn);
var wo = wn.exports;
(function(e) {
  const t = pe, n = uo, a = mo, o = fo, s = yo, i = re, c = X, d = wo;
  function u(b) {
    return unescape(encodeURIComponent(b)).length;
  }
  function p(b, f, x) {
    const N = [];
    let S;
    for (; (S = b.exec(x)) !== null; )
      N.push({
        data: S[0],
        index: S.index,
        mode: f,
        length: S[0].length
      });
    return N;
  }
  function w(b) {
    const f = p(i.NUMERIC, t.NUMERIC, b), x = p(i.ALPHANUMERIC, t.ALPHANUMERIC, b);
    let N, S;
    return c.isKanjiModeEnabled() ? (N = p(i.BYTE, t.BYTE, b), S = p(i.KANJI, t.KANJI, b)) : (N = p(i.BYTE_KANJI, t.BYTE, b), S = []), f.concat(x, N, S).sort(function(T, R) {
      return T.index - R.index;
    }).map(function(T) {
      return {
        data: T.data,
        mode: T.mode,
        length: T.length
      };
    });
  }
  function y(b, f) {
    switch (f) {
      case t.NUMERIC:
        return n.getBitsLength(b);
      case t.ALPHANUMERIC:
        return a.getBitsLength(b);
      case t.KANJI:
        return s.getBitsLength(b);
      case t.BYTE:
        return o.getBitsLength(b);
    }
  }
  function g(b) {
    return b.reduce(function(f, x) {
      const N = f.length - 1 >= 0 ? f[f.length - 1] : null;
      return N && N.mode === x.mode ? (f[f.length - 1].data += x.data, f) : (f.push(x), f);
    }, []);
  }
  function h(b) {
    const f = [];
    for (let x = 0; x < b.length; x++) {
      const N = b[x];
      switch (N.mode) {
        case t.NUMERIC:
          f.push([
            N,
            { data: N.data, mode: t.ALPHANUMERIC, length: N.length },
            { data: N.data, mode: t.BYTE, length: N.length }
          ]);
          break;
        case t.ALPHANUMERIC:
          f.push([
            N,
            { data: N.data, mode: t.BYTE, length: N.length }
          ]);
          break;
        case t.KANJI:
          f.push([
            N,
            { data: N.data, mode: t.BYTE, length: u(N.data) }
          ]);
          break;
        case t.BYTE:
          f.push([
            { data: N.data, mode: t.BYTE, length: u(N.data) }
          ]);
      }
    }
    return f;
  }
  function k(b, f) {
    const x = {}, N = { start: {} };
    let S = ["start"];
    for (let v = 0; v < b.length; v++) {
      const T = b[v], R = [];
      for (let D = 0; D < T.length; D++) {
        const I = T[D], A = "" + v + D;
        R.push(A), x[A] = { node: I, lastCount: 0 }, N[A] = {};
        for (let M = 0; M < S.length; M++) {
          const F = S[M];
          x[F] && x[F].node.mode === I.mode ? (N[F][A] = y(x[F].lastCount + I.length, I.mode) - y(x[F].lastCount, I.mode), x[F].lastCount += I.length) : (x[F] && (x[F].lastCount = I.length), N[F][A] = y(I.length, I.mode) + 4 + t.getCharCountIndicator(I.mode, f));
        }
      }
      S = R;
    }
    for (let v = 0; v < S.length; v++)
      N[S[v]].end = 0;
    return { map: N, table: x };
  }
  function C(b, f) {
    let x;
    const N = t.getBestModeForData(b);
    if (x = t.from(f, N), x !== t.BYTE && x.bit < N.bit)
      throw new Error('"' + b + '" cannot be encoded with mode ' + t.toString(x) + `.
 Suggested mode is: ` + t.toString(N));
    switch (x === t.KANJI && !c.isKanjiModeEnabled() && (x = t.BYTE), x) {
      case t.NUMERIC:
        return new n(b);
      case t.ALPHANUMERIC:
        return new a(b);
      case t.KANJI:
        return new s(b);
      case t.BYTE:
        return new o(b);
    }
  }
  e.fromArray = function(f) {
    return f.reduce(function(x, N) {
      return typeof N == "string" ? x.push(C(N, null)) : N.data && x.push(C(N.data, N.mode)), x;
    }, []);
  }, e.fromString = function(f, x) {
    const N = w(f, c.isKanjiModeEnabled()), S = h(N), v = k(S, x), T = d.find_path(v.map, "start", "end"), R = [];
    for (let D = 1; D < T.length - 1; D++)
      R.push(v.table[T[D]].node);
    return e.fromArray(g(R));
  }, e.rawSplit = function(f) {
    return e.fromArray(
      w(f, c.isKanjiModeEnabled())
    );
  };
})(yn);
const Je = X, tt = Ge, xo = Xa, No = eo, vo = cn, ko = dn, ut = un, pt = Ke, _o = no, He = hn, Co = gn, Eo = pe, nt = yn;
function So(e, t) {
  const n = e.size, a = ko.getPositions(t);
  for (let o = 0; o < a.length; o++) {
    const s = a[o][0], i = a[o][1];
    for (let c = -1; c <= 7; c++)
      if (!(s + c <= -1 || n <= s + c))
        for (let d = -1; d <= 7; d++)
          i + d <= -1 || n <= i + d || (c >= 0 && c <= 6 && (d === 0 || d === 6) || d >= 0 && d <= 6 && (c === 0 || c === 6) || c >= 2 && c <= 4 && d >= 2 && d <= 4 ? e.set(s + c, i + d, !0, !0) : e.set(s + c, i + d, !1, !0));
  }
}
function To(e) {
  const t = e.size;
  for (let n = 8; n < t - 8; n++) {
    const a = n % 2 === 0;
    e.set(n, 6, a, !0), e.set(6, n, a, !0);
  }
}
function Po(e, t) {
  const n = vo.getPositions(t);
  for (let a = 0; a < n.length; a++) {
    const o = n[a][0], s = n[a][1];
    for (let i = -2; i <= 2; i++)
      for (let c = -2; c <= 2; c++)
        i === -2 || i === 2 || c === -2 || c === 2 || i === 0 && c === 0 ? e.set(o + i, s + c, !0, !0) : e.set(o + i, s + c, !1, !0);
  }
}
function Mo(e, t) {
  const n = e.size, a = He.getEncodedBits(t);
  let o, s, i;
  for (let c = 0; c < 18; c++)
    o = Math.floor(c / 3), s = c % 3 + n - 8 - 3, i = (a >> c & 1) === 1, e.set(o, s, i, !0), e.set(s, o, i, !0);
}
function at(e, t, n) {
  const a = e.size, o = Co.getEncodedBits(t, n);
  let s, i;
  for (s = 0; s < 15; s++)
    i = (o >> s & 1) === 1, s < 6 ? e.set(s, 8, i, !0) : s < 8 ? e.set(s + 1, 8, i, !0) : e.set(a - 15 + s, 8, i, !0), s < 8 ? e.set(8, a - s - 1, i, !0) : s < 9 ? e.set(8, 15 - s - 1 + 1, i, !0) : e.set(8, 15 - s - 1, i, !0);
  e.set(a - 8, 8, 1, !0);
}
function Bo(e, t) {
  const n = e.size;
  let a = -1, o = n - 1, s = 7, i = 0;
  for (let c = n - 1; c > 0; c -= 2)
    for (c === 6 && c--; ; ) {
      for (let d = 0; d < 2; d++)
        if (!e.isReserved(o, c - d)) {
          let u = !1;
          i < t.length && (u = (t[i] >>> s & 1) === 1), e.set(o, c - d, u), s--, s === -1 && (i++, s = 7);
        }
      if (o += a, o < 0 || n <= o) {
        o -= a, a = -a;
        break;
      }
    }
}
function Ao(e, t, n) {
  const a = new xo();
  n.forEach(function(d) {
    a.put(d.mode.bit, 4), a.put(d.getLength(), Eo.getCharCountIndicator(d.mode, e)), d.write(a);
  });
  const o = Je.getSymbolTotalCodewords(e), s = pt.getTotalCodewordsCount(e, t), i = (o - s) * 8;
  for (a.getLengthInBits() + 4 <= i && a.put(0, 4); a.getLengthInBits() % 8 !== 0; )
    a.putBit(0);
  const c = (i - a.getLengthInBits()) / 8;
  for (let d = 0; d < c; d++)
    a.put(d % 2 ? 17 : 236, 8);
  return Io(a, e, t);
}
function Io(e, t, n) {
  const a = Je.getSymbolTotalCodewords(t), o = pt.getTotalCodewordsCount(t, n), s = a - o, i = pt.getBlocksCount(t, n), c = a % i, d = i - c, u = Math.floor(a / i), p = Math.floor(s / i), w = p + 1, y = u - p, g = new _o(y);
  let h = 0;
  const k = new Array(i), C = new Array(i);
  let b = 0;
  const f = new Uint8Array(e.buffer);
  for (let T = 0; T < i; T++) {
    const R = T < d ? p : w;
    k[T] = f.slice(h, h + R), C[T] = g.encode(k[T]), h += R, b = Math.max(b, R);
  }
  const x = new Uint8Array(a);
  let N = 0, S, v;
  for (S = 0; S < b; S++)
    for (v = 0; v < i; v++)
      S < k[v].length && (x[N++] = k[v][S]);
  for (S = 0; S < y; S++)
    for (v = 0; v < i; v++)
      x[N++] = C[v][S];
  return x;
}
function Ro(e, t, n, a) {
  let o;
  if (Array.isArray(e))
    o = nt.fromArray(e);
  else if (typeof e == "string") {
    let u = t;
    if (!u) {
      const p = nt.rawSplit(e);
      u = He.getBestVersionForData(p, n);
    }
    o = nt.fromString(e, u || 40);
  } else
    throw new Error("Invalid data");
  const s = He.getBestVersionForData(o, n);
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
  const i = Ao(t, n, o), c = Je.getSymbolSize(t), d = new No(c);
  return So(d, t), To(d), Po(d, t), at(d, n, 0), t >= 7 && Mo(d, t), Bo(d, i), isNaN(a) && (a = ut.getBestMask(
    d,
    at.bind(null, d, n)
  )), ut.applyMask(a, d), at(d, n, a), {
    modules: d,
    version: t,
    errorCorrectionLevel: n,
    maskPattern: a,
    segments: o
  };
}
sn.create = function(t, n) {
  if (typeof t > "u" || t === "")
    throw new Error("No input text");
  let a = tt.M, o, s;
  return typeof n < "u" && (a = tt.from(n.errorCorrectionLevel, tt.M), o = He.from(n.version), s = ut.from(n.maskPattern), n.toSJISFunc && Je.setToSJISFunction(n.toSJISFunc)), Ro(t, o, a, s);
};
var xn = {}, Et = {};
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
    const o = parseInt(a.join(""), 16);
    return {
      r: o >> 24 & 255,
      g: o >> 16 & 255,
      b: o >> 8 & 255,
      a: o & 255,
      hex: "#" + a.slice(0, 6).join("")
    };
  }
  e.getOptions = function(a) {
    a || (a = {}), a.color || (a.color = {});
    const o = typeof a.margin > "u" || a.margin === null || a.margin < 0 ? 4 : a.margin, s = a.width && a.width >= 21 ? a.width : void 0, i = a.scale || 4;
    return {
      width: s,
      scale: s ? 4 : i,
      margin: o,
      color: {
        dark: t(a.color.dark || "#000000ff"),
        light: t(a.color.light || "#ffffffff")
      },
      type: a.type,
      rendererOpts: a.rendererOpts || {}
    };
  }, e.getScale = function(a, o) {
    return o.width && o.width >= a + o.margin * 2 ? o.width / (a + o.margin * 2) : o.scale;
  }, e.getImageWidth = function(a, o) {
    const s = e.getScale(a, o);
    return Math.floor((a + o.margin * 2) * s);
  }, e.qrToImageData = function(a, o, s) {
    const i = o.modules.size, c = o.modules.data, d = e.getScale(i, s), u = Math.floor((i + s.margin * 2) * d), p = s.margin * d, w = [s.color.light, s.color.dark];
    for (let y = 0; y < u; y++)
      for (let g = 0; g < u; g++) {
        let h = (y * u + g) * 4, k = s.color.light;
        if (y >= p && g >= p && y < u - p && g < u - p) {
          const C = Math.floor((y - p) / d), b = Math.floor((g - p) / d);
          k = w[c[C * i + b] ? 1 : 0];
        }
        a[h++] = k.r, a[h++] = k.g, a[h++] = k.b, a[h] = k.a;
      }
  };
})(Et);
(function(e) {
  const t = Et;
  function n(o, s, i) {
    o.clearRect(0, 0, s.width, s.height), s.style || (s.style = {}), s.height = i, s.width = i, s.style.height = i + "px", s.style.width = i + "px";
  }
  function a() {
    try {
      return document.createElement("canvas");
    } catch {
      throw new Error("You need to specify a canvas element");
    }
  }
  e.render = function(s, i, c) {
    let d = c, u = i;
    typeof d > "u" && (!i || !i.getContext) && (d = i, i = void 0), i || (u = a()), d = t.getOptions(d);
    const p = t.getImageWidth(s.modules.size, d), w = u.getContext("2d"), y = w.createImageData(p, p);
    return t.qrToImageData(y.data, s, d), n(w, u, p), w.putImageData(y, 0, 0), u;
  }, e.renderToDataURL = function(s, i, c) {
    let d = c;
    typeof d > "u" && (!i || !i.getContext) && (d = i, i = void 0), d || (d = {});
    const u = e.render(s, i, d), p = d.type || "image/png", w = d.rendererOpts || {};
    return u.toDataURL(p, w.quality);
  };
})(xn);
var Nn = {};
const Do = Et;
function Ot(e, t) {
  const n = e.a / 255, a = t + '="' + e.hex + '"';
  return n < 1 ? a + " " + t + '-opacity="' + n.toFixed(2).slice(1) + '"' : a;
}
function ot(e, t, n) {
  let a = e + t;
  return typeof n < "u" && (a += " " + n), a;
}
function Lo(e, t, n) {
  let a = "", o = 0, s = !1, i = 0;
  for (let c = 0; c < e.length; c++) {
    const d = Math.floor(c % t), u = Math.floor(c / t);
    !d && !s && (s = !0), e[c] ? (i++, c > 0 && d > 0 && e[c - 1] || (a += s ? ot("M", d + n, 0.5 + u + n) : ot("m", o, 0), o = 0, s = !1), d + 1 < t && e[c + 1] || (a += ot("h", i), i = 0)) : o++;
  }
  return a;
}
Nn.render = function(t, n, a) {
  const o = Do.getOptions(n), s = t.modules.size, i = t.modules.data, c = s + o.margin * 2, d = o.color.light.a ? "<path " + Ot(o.color.light, "fill") + ' d="M0 0h' + c + "v" + c + 'H0z"/>' : "", u = "<path " + Ot(o.color.dark, "stroke") + ' d="' + Lo(i, s, o.margin) + '"/>', p = 'viewBox="0 0 ' + c + " " + c + '"', y = '<svg xmlns="http://www.w3.org/2000/svg" ' + (o.width ? 'width="' + o.width + '" height="' + o.width + '" ' : "") + p + ' shape-rendering="crispEdges">' + d + u + `</svg>
`;
  return typeof a == "function" && a(null, y), y;
};
const $o = Qa, mt = sn, vn = xn, Fo = Nn;
function St(e, t, n, a, o) {
  const s = [].slice.call(arguments, 1), i = s.length, c = typeof s[i - 1] == "function";
  if (!c && !$o())
    throw new Error("Callback required as last argument");
  if (c) {
    if (i < 2)
      throw new Error("Too few arguments provided");
    i === 2 ? (o = n, n = t, t = a = void 0) : i === 3 && (t.getContext && typeof o > "u" ? (o = a, a = void 0) : (o = a, a = n, n = t, t = void 0));
  } else {
    if (i < 1)
      throw new Error("Too few arguments provided");
    return i === 1 ? (n = t, t = a = void 0) : i === 2 && !t.getContext && (a = n, n = t, t = void 0), new Promise(function(d, u) {
      try {
        const p = mt.create(n, a);
        d(e(p, t, a));
      } catch (p) {
        u(p);
      }
    });
  }
  try {
    const d = mt.create(n, a);
    o(null, e(d, t, a));
  } catch (d) {
    o(d);
  }
}
Pe.create = mt.create;
Pe.toCanvas = St.bind(null, vn.render);
Pe.toDataURL = St.bind(null, vn.renderToDataURL);
Pe.toString = St.bind(null, function(e, t, n) {
  return Fo.render(e, n);
});
const rt = (e) => `https://app.oneworldlabs.ai/rides/tour/${e}`;
function ir() {
  const { lang: e } = j(), t = de(), { id: n = "" } = Te(), a = Oe(() => Kt(n), [n]), o = K(null);
  if (G(() => {
    a && o.current && Pe.toCanvas(o.current, rt(a.code), { width: 520, margin: 2, errorCorrectionLevel: "Q" }).then(() => {
      const i = o.current?.style;
      i && (i.width = "100%", i.maxWidth = "260px", i.height = "auto");
    });
  }, [a]), !a) return null;
  const s = () => {
    const i = document.createElement("a");
    i.download = `QR ${a.title}.png`, i.href = o.current.toDataURL("image/png"), i.click();
  };
  return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { back: () => t("/rides/tours"), children: l(e, "Your QR code", "Su código QR") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-5 text-center", children: [
      /* @__PURE__ */ r("h2", { className: "text-[18px] font-extrabold", children: a.title }),
      /* @__PURE__ */ r("canvas", { ref: o, className: "mx-auto mt-3 rounded-2xl", "aria-label": rt(a.code) }),
      /* @__PURE__ */ r("p", { className: "mt-3 text-[15px] font-bold", style: { textWrap: "balance" }, children: l(e, "Scan, choose the time, get your ticket", "Escanee, elija la hora, reciba su tiquete") })
    ] }),
    /* @__PURE__ */ m("div", { className: "mt-3 grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ r("button", { type: "button", onClick: s, className: "btn-primary", children: l(e, "Save", "Guardar") }),
      /* @__PURE__ */ r("button", { type: "button", onClick: () => void navigator.clipboard?.writeText(rt(a.code)), className: "ow-tap min-h-12 rounded-2xl bg-ink/5 font-extrabold dark:bg-white/10", children: l(e, "Copy link", "Copiar enlace") })
    ] }),
    /* @__PURE__ */ r("p", { className: "mt-3 text-[13.5px] opacity-70", children: l(e, "Put it on the bus, on flyers and on your website. It never changes, even if you change the times.", "Póngalo en el bus, en volantes y en su página web. No cambia nunca, aunque cambie las horas.") })
  ] });
}
function lr() {
  const { lang: e } = j(), { departure: t = "" } = Te(), [n, a] = _(0), [o, s] = _(""), [i, c] = _(""), [d, u] = _(""), { data: p, error: w } = Ve(() => ba(t), [t, n]), [y, g] = _(null);
  p && p !== y && g(p);
  const h = p ?? y;
  if (!h) return w ? /* @__PURE__ */ r(J, { children: Y(w, e) }) : null;
  const k = h.people.reduce((f, x) => f + x.aboard, 0);
  async function C(f, x) {
    c(f.registration_id), s("");
    try {
      const N = await ya(t, f.registration_id, x);
      N.ok || s(N.reason === "not_paid" ? l(e, "Not paid yet.", "Todavía no ha pagado.") : N.reason === "already_aboard" ? l(e, "Everyone on this ticket is already aboard.", "Todos los de este tiquete ya subieron.") : N.reason === "other_departure" && N.starts_at ? U(e, "This ticket is for {0}, bus {1}.", "Este tiquete es para las {0}, bus {1}.", [le(N.starts_at, e, "America/Bogota"), N.bus]) : l(e, "This ticket is not valid.", "Este tiquete no es válido."));
    } catch (N) {
      s(Y(N, e));
    }
    c(""), a((N) => N + 1);
  }
  async function b(f) {
    c(f.registration_id), s("");
    try {
      await wa(f.registration_id, "cash");
    } catch (x) {
      s(Y(x, e));
    }
    c(""), u(""), a((x) => x + 1);
  }
  return /* @__PURE__ */ m("div", { className: "pb-24", children: [
    /* @__PURE__ */ r(Z, { children: `Bus ${h.bus} · ${le(h.starts_at, e, "America/Bogota")}` }),
    h.status === "cancelled" && /* @__PURE__ */ r(J, { children: l(e, "This departure was cancelled.", "Esta salida se canceló.") }),
    /* @__PURE__ */ m("section", { className: "card mt-3 !p-4", children: [
      /* @__PURE__ */ r("p", { className: "text-[15px] font-bold", children: h.tour }),
      /* @__PURE__ */ m("p", { className: "mt-1 text-[30px] font-extrabold leading-none", children: [
        k,
        " ",
        /* @__PURE__ */ r("span", { className: "text-[16px] opacity-60", children: U(e, "of {0} aboard", "de {0} a bordo", [h.sold]) })
      ] }),
      /* @__PURE__ */ r("div", { className: "mt-3 h-2 overflow-hidden rounded-full bg-ink/10 dark:bg-white/15", children: /* @__PURE__ */ r("div", { className: "h-full rounded-full bg-teal-deep dark:bg-teal", style: { width: `${h.sold ? k / h.sold * 100 : 0}%` } }) })
    ] }),
    /* @__PURE__ */ r(J, { children: o }),
    /* @__PURE__ */ r("ul", { className: "mt-3 space-y-2", children: h.people.map((f) => {
      const x = f.quantity - f.aboard;
      return /* @__PURE__ */ m("li", { className: "card flex items-center gap-2 !p-3", children: [
        /* @__PURE__ */ m("span", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ r("b", { className: "block text-[15px]", children: f.name }),
          /* @__PURE__ */ r("span", { className: "text-[13px] opacity-65", children: f.state === "held" ? l(e, "Reserved, not paid", "Reservado, sin pagar") : U(e, "{0} of {1} aboard", "{0} de {1} a bordo", [f.aboard, f.quantity]) })
        ] }),
        f.state === "held" && f.pay_mode === "direct" && h.status === "open" && (d === f.registration_id ? /* @__PURE__ */ r("button", { type: "button", disabled: !!i, onClick: () => b(f), className: "ow-tap min-h-11 rounded-xl bg-teal-deep px-3 text-[13.5px] font-extrabold text-white", children: U(e, "Yes, I have {0}", "Sí, recibí {0}", [Q(f.total_cop, e)]) }) : /* @__PURE__ */ r("button", { type: "button", onClick: () => u(f.registration_id), className: "ow-tap h-11 rounded-xl bg-ink/5 px-3.5 font-extrabold dark:bg-white/10", children: l(e, "Paid", "Pagó") })),
        f.state === "confirmed" && x > 0 && h.status === "open" && /* @__PURE__ */ m(V, { children: [
          x > 1 && /* @__PURE__ */ r("button", { type: "button", disabled: !!i, onClick: () => C(f, 1), className: "ow-tap h-11 w-12 rounded-xl bg-ink/5 font-extrabold dark:bg-white/10", children: "+1" }),
          /* @__PURE__ */ r("button", { type: "button", disabled: !!i, onClick: () => C(f, x), className: "ow-tap h-11 rounded-xl bg-teal-deep px-3.5 font-extrabold text-white", children: x > 1 ? U(e, "All {0}", "Los {0}", [x]) : l(e, "Aboard", "Subió") })
        ] }),
        f.state === "confirmed" && x === 0 && /* @__PURE__ */ r("span", { className: "px-2 text-[14px] font-extrabold text-teal-deep dark:text-teal", children: l(e, "Aboard", "A bordo") })
      ] }, f.registration_id);
    }) })
  ] });
}
export {
  lr as BoardList,
  tr as BuyTour,
  ar as HireBus,
  or as MyHires,
  er as MyTours,
  nr as PriceGuide,
  sr as ScheduleBuilder,
  ir as TourQr,
  rr as TourSetup
};
;(()=>{if(document.getElementById("ow-tours-css"))return;const s=document.createElement("style");s.id="ow-tours-css";s.textContent=".bottom-\\[calc\\(114px\\+env\\(safe-area-inset-bottom\\)\\)\\]{bottom:calc(114px + env(safe-area-inset-bottom))}.\\!mt-1{margin-top:.25rem!important}.aspect-\\[16\\/9\\]{aspect-ratio:16/9}.min-h-\\[58px\\]{min-height:58px}.min-w-\\[58px\\]{min-width:58px}.\\!border-0{border-width:0!important}.\\!bg-\\[\\#FDF1DC\\]{background-color:rgb(253 241 220/var(--tw-bg-opacity,1))!important}.\\!bg-white{background-color:rgb(255 255 255/var(--tw-bg-opacity,1))!important}.\\!p-6{padding:1.5rem!important}.pb-44{padding-bottom:11rem}.pb-56{padding-bottom:14rem}.\\!text-\\[14\\.5px\\]{font-size:14.5px!important}.shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.10\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.30\\)\\]{--tw-shadow:0 1px 2px rgba(0,0,0,.1),0 6px 14px -6px rgba(0,0,0,.3);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.first-letter\\:uppercase:first-letter{text-transform:uppercase}.focus\\:ring-teal\\/50:focus{--tw-ring-color:rgba(21,194,178,.5)}.dark\\:\\!bg-\\[\\#1E2026\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(30 32 38/var(--tw-bg-opacity,1))!important}.dark\\:\\!bg-\\[\\#3A2A10\\]:is(.dark *){--tw-bg-opacity:1!important;background-color:rgb(58 42 16/var(--tw-bg-opacity,1))!important}.dark\\:bg-teal:is(.dark *){--tw-bg-opacity:1;background-color:rgb(21 194 178/var(--tw-bg-opacity,1))}.dark\\:\\!text-ink:is(.dark *){--tw-text-opacity:1!important;color:rgb(11 15 26/var(--tw-text-opacity,1))!important}.dark\\:shadow-\\[0_1px_2px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.5\\)\\2c 0_6px_14px_-6px_rgba\\(0\\2c 0\\2c 0\\2c 0\\.7\\)\\]:is(.dark *){--tw-shadow:0 1px 2px rgba(0,0,0,.5),0 6px 14px -6px rgba(0,0,0,.7);--tw-shadow-colored:0 1px 2px var(--tw-shadow-color),0 6px 14px -6px var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}@media (min-width:1024px){.lg\\:static{position:static}}.\\[\\&\\:\\:-webkit-calendar-picker-indicator\\]\\:hidden::-webkit-calendar-picker-indicator{display:none}";document.head.appendChild(s)})();
