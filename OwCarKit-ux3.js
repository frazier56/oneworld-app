import { j as a, a as R, W as t, s as SB, d as DOM } from "./index-DpAwH6VP.js";

/* OneRide car-flow kit (CARFLOW1): glass date picker, My car status, draft store. */

const owEs = (l) => /^(es|co)/i.test(String(l || ""));
const owLoc = (l) => (owEs(l) ? "es-CO" : "en-US");
const p2 = (n) => String(n).padStart(2, "0");
export const owToday = () => {
  const d = new Date();
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
};
const owParse = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1
    ? d
    : null;
};
const owIso = (y, m, d) => y + "-" + p2(m + 1) + "-" + p2(d);
export const owFmtDate = (s, lang) => {
  const d = owParse(s);
  if (!d) return "";
  try {
    return new Intl.DateTimeFormat(owLoc(lang), {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return s;
  }
};
export const owFmtStamp = (iso, lang) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const same = d.getFullYear() === new Date().getFullYear();
  try {
    return new Intl.DateTimeFormat(owLoc(lang), {
      day: "numeric",
      month: "short",
      ...(same ? {} : { year: "numeric" }),
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  } catch {
    return String(iso);
  }
};

const isDark = () => {
  try {
    return (
      document.documentElement.classList.contains("dark") ||
      document.documentElement.getAttribute("data-theme") === "dark"
    );
  } catch {
    return false;
  }
};

const Cal = () =>
  a.jsxs("svg", {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children: [
      a.jsx("rect", { x: 3, y: 4.5, width: 18, height: 16.5, rx: 3 }),
      a.jsx("path", { d: "M8 2.5v4M16 2.5v4M3 10h18" }),
    ],
  });

const Chev = ({ dir }) =>
  a.jsx("svg", {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.4,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children: a.jsx("path", { d: dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7" }),
  });

const circleBtn = (dk) => ({
  width: 40,
  height: 40,
  minWidth: 40,
  borderRadius: 9999,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1.5px solid " + (dk ? "rgba(255,255,255,.28)" : "rgba(11,15,26,.22)"),
  background: dk ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.55)",
  color: "inherit",
  cursor: "pointer",
});

const owBound = (v) => (v === "today" ? owToday() : v || "");
const owMsUntilMidnight = () => {
  const n = new Date(),
    m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1);
  return Math.max(1000, m.getTime() - n.getTime());
};
const owShift = (iso, days) => {
  const d = owParse(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + days);
  return owIso(d.getFullYear(), d.getMonth(), d.getDate());
};
const owShiftMonth = (iso, n) => {
  const d = owParse(iso);
  if (!d) return iso;
  const day = d.getDate(),
    t0 = new Date(d.getFullYear(), d.getMonth() + n, 1),
    dim = new Date(t0.getFullYear(), t0.getMonth() + 1, 0).getDate();
  return owIso(t0.getFullYear(), t0.getMonth(), Math.min(day, dim));
};
const FOC = 'button:not([disabled]):not([tabindex="-1"])';

function Panel({ lang, value, min, max, clearable, onPick, onClose, title, back }) {
  const es = owEs(lang),
    dk = isDark(),
    loc = owLoc(lang),
    sel = owParse(value),
    [today, setToday] = R.useState(owToday()),
    mn = owBound(min === "today" ? today : min),
    mx = owBound(max === "today" ? today : max),
    inB = (iso) => !((mn && iso < mn) || (mx && iso > mx)),
    clampB = (iso) => (mn && iso < mn ? mn : mx && iso > mx ? mx : iso),
    start = (() => {
      const pick =
        value && owParse(value) && inB(value)
          ? value
          : inB(today)
            ? today
            : clampB(today);
      return pick;
    })(),
    [fd, setFd] = R.useState(start),
    [warn, setWarn] = R.useState(""),
    [yo, setYo] = R.useState(false),
    yoR = R.useRef(false),
    ybtn = R.useRef(null),
    ref = R.useRef(null),
    ovr = R.useRef(null),
    mv = R.useRef(false),
    fdd = owParse(fd) || owParse(today) || new Date(),
    vy = fdd.getFullYear(),
    vm = fdd.getMonth();
  yoR.current = yo;
  /* today / bounds follow the local clock: on open, at local midnight, on focus */
  R.useEffect(() => {
    let id = 0;
    const tick = () => {
      setToday(owToday());
      id = setTimeout(tick, owMsUntilMidnight());
    };
    id = setTimeout(tick, owMsUntilMidnight());
    const sync = () => setToday(owToday());
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);
  /* what kind of control had focus last: a disabled day drops browser focus to BODY, so remember it */
  const fk = R.useRef("day"),
    fq = R.useRef(null);
  R.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (ev) => {
      const t0 = ev.target;
      fk.current = t0 && t0.hasAttribute && t0.hasAttribute("data-day") ? "day" : "other";
    };
    el.addEventListener("focusin", on);
    return () => el.removeEventListener("focusin", on);
  }, []);
  /* a bound moved (midnight): keep the focused day inside it, and keep keyboard focus on the replacement day */
  R.useEffect(() => {
    if (!inB(fd)) {
      const nd = clampB(fd);
      const ae = document.activeElement,
        el = ref.current;
      const lost = !ae || ae === document.body || (el && el.contains(ae) && ae.hasAttribute && ae.hasAttribute("data-day"));
      if (fk.current === "day" && lost) fq.current = nd;
      setFd(nd);
    }
  }, [mn, mx]);
  R.useEffect(() => {
    const prev = document.activeElement;
    const ov = ovr.current;
    const hid = [];
    if (ov) {
      Array.from(document.body.children).forEach((n) => {
        if (n === ov || n.contains(ov) || ov.contains(n)) return;
        hid.push([
          n,
          n.getAttribute("aria-hidden"),
          n.hasAttribute("inert") ? n.getAttribute("inert") : null,
        ]);
        n.setAttribute("aria-hidden", "true");
        n.setAttribute("inert", "");
      });
    }
    const key = (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        ev.preventDefault();
        if (yoR.current) {
          setYo(false);
          return;
        }
        onClose();
        return;
      }
      if (ev.key === "Tab" && ref.current) {
        const bs = Array.from(ref.current.querySelectorAll(FOC));
        if (!bs.length) return;
        const first = bs[0],
          last = bs[bs.length - 1];
        if (!ref.current.contains(document.activeElement)) {
          ev.preventDefault();
          first.focus();
        } else if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    const ob = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key, true);
      document.body.style.overflow = ob;
      hid.forEach(([n, ah, ie]) => {
        ah === null ? n.removeAttribute("aria-hidden") : n.setAttribute("aria-hidden", ah);
        ie === null ? n.removeAttribute("inert") : n.setAttribute("inert", ie);
      });
      try {
        const b = back && back.current;
        const tgt = b && b.isConnected ? b : prev;
        tgt && tgt.focus && tgt.focus();
      } catch {}
    };
  }, []);
  /* focus the roving day on open and whenever keys move it */
  R.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!mv.current) {
      mv.current = true;
      const d = el.querySelector('[data-day="' + fd + '"]:not([disabled])');
      const f =
        d ||
        el.querySelector('[data-day]:not([disabled])') ||
        el.querySelector('[data-ow="glass-date-close"]');
      f && f.focus();
    }
  }, []);
  const setView = (iso) => {
    const n = clampB(iso);
    setWarn("");
    setFd(n);
    return n;
  };
  const moveTo = (iso) => {
    const n = setView(iso);
    fq.current = n;
    return n;
  };
  R.useEffect(() => {
    if (fq.current && fq.current === fd) {
      const el =
        ref.current && ref.current.querySelector('[data-day="' + fd + '"]');
      fq.current = null;
      el && !el.disabled && el.focus();
    }
  }, [fd]);
  const dayKey = (ev) => {
    const cur = owParse(fd) ? fd : start;
    let n = null;
    switch (ev.key) {
      case "ArrowLeft":
        n = owShift(cur, -1);
        break;
      case "ArrowRight":
        n = owShift(cur, 1);
        break;
      case "ArrowUp":
        n = owShift(cur, -7);
        break;
      case "ArrowDown":
        n = owShift(cur, 7);
        break;
      case "PageUp":
        n = ev.shiftKey ? owShiftMonth(cur, -12) : owShiftMonth(cur, -1);
        break;
      case "PageDown":
        n = ev.shiftKey ? owShiftMonth(cur, 12) : owShiftMonth(cur, 1);
        break;
      case "Home": {
        const d = owParse(cur);
        n = owShift(cur, -(es ? (d.getDay() + 6) % 7 : d.getDay()));
        break;
      }
      case "End": {
        const d = owParse(cur);
        n = owShift(cur, 6 - (es ? (d.getDay() + 6) % 7 : d.getDay()));
        break;
      }
      default:
        return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    moveTo(n);
  };
  const first = new Date(vy, vm, 1),
    lead = es ? (first.getDay() + 6) % 7 : first.getDay(),
    dim = new Date(vy, vm + 1, 0).getDate(),
    cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const wk = [],
    wkl = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(2024, 0, (es ? 1 : 7) + i);
    try {
      wk.push(new Intl.DateTimeFormat(loc, { weekday: "narrow" }).format(d));
      wkl.push(new Intl.DateTimeFormat(loc, { weekday: "long" }).format(d));
    } catch {
      wk.push("");
      wkl.push("");
    }
  }
  let mtitle = "";
  try {
    mtitle = new Intl.DateTimeFormat(loc, {
      month: "long",
      year: "numeric",
    }).format(first);
  } catch {
    mtitle = vy + "-" + p2(vm + 1);
  }
  mtitle = mtitle.charAt(0).toUpperCase() + mtitle.slice(1);
  const monthStart = owIso(vy, vm, 1),
    monthEnd = owIso(vy, vm, dim),
    canPrev = !mn || mn < monthStart,
    canNext = !mx || mx > monthEnd,
    go = (n) => setView(owShiftMonth(fd, n)),
    cy = Number(today.slice(0, 4)),
    y0 = mn ? Number(mn.slice(0, 4)) : cy - 100,
    y1 = mx ? Number(mx.slice(0, 4)) : cy + 10,
    years = [];
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) years.push(y);
  const fg = dk ? "#F3F6FB" : "#0B0F1A";
  const pick = (iso) => {
    const ntoday = owToday(),
      nmn = owBound(min === "today" ? ntoday : min),
      nmx = owBound(max === "today" ? ntoday : max);
    if (iso && ((nmn && iso < nmn) || (nmx && iso > nmx))) {
      setToday(ntoday);
      setWarn(
        t(
          lang,
          "That date is no longer available. Pick another.",
          "Esa fecha ya no está disponible. Elija otra.",
        ),
      );
      return;
    }
    onPick(iso);
  };
  return DOM.createPortal(
    a.jsxs("div", {
      ref: ovr,
      "data-ow": "glass-date-overlay",
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 2147483000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      },
      children: [
        a.jsx("div", {
          "aria-hidden": "true",
          onClick: onClose,
          style: {
            position: "absolute",
            inset: 0,
            background: dk ? "rgba(2,6,14,.62)" : "rgba(11,15,26,.38)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
          },
        }),
        a.jsxs("div", {
          ref,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title,
          "data-ow": "glass-date",
          className: "glass-modal",
          style: {
            position: "relative",
            width: "min(100%, 340px)",
            maxHeight: "92vh",
            overflowY: "auto",
            borderRadius: 28,
            padding: 16,
            color: fg,
            background: dk ? "rgba(14,20,34,.78)" : "rgba(250,250,248,.82)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            border:
              "1px solid " +
              (dk ? "rgba(255,255,255,.14)" : "rgba(11,15,26,.10)"),
            boxShadow: "0 24px 64px rgba(0,0,0,.35)",
          },
          children: [
            a.jsxs("div", {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 8,
              },
              children: [
                a.jsx("button", {
                  type: "button",
                  "aria-label": t(lang, "Previous month", "Mes anterior"),
                  "data-ow": "glass-date-prev",
                  disabled: !canPrev,
                  onClick: () => go(-1),
                  style: { ...circleBtn(dk), opacity: canPrev ? 1 : 0.35 },
                  children: a.jsx(Chev, { dir: -1 }),
                }),
                a.jsx("div", {
                  "aria-live": "polite",
                  "data-ow": "glass-date-title",
                  style: {
                    flex: 1,
                    textAlign: "center",
                    fontSize: 15,
                    fontWeight: 800,
                    lineHeight: 1.2,
                  },
                  children: mtitle,
                }),
                a.jsx("button", {
                  type: "button",
                  "aria-label": t(lang, "Next month", "Mes siguiente"),
                  "data-ow": "glass-date-next",
                  disabled: !canNext,
                  onClick: () => go(1),
                  style: { ...circleBtn(dk), opacity: canNext ? 1 : 0.35 },
                  children: a.jsx(Chev, { dir: 1 }),
                }),
                a.jsx("button", {
                  type: "button",
                  "aria-label": t(lang, "Close", "Cerrar"),
                  "data-ow": "glass-date-close",
                  onClick: onClose,
                  style: { ...circleBtn(dk), marginLeft: 4 },
                  children: a.jsx("svg", {
                    width: 16,
                    height: 16,
                    viewBox: "0 0 24 24",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: 2.6,
                    strokeLinecap: "round",
                    "aria-hidden": "true",
                    children: a.jsx("path", { d: "M6 6l12 12M18 6L6 18" }),
                  }),
                }),
              ],
            }),
            a.jsxs("div", {
              "data-ow": "glass-date-year-row",
              style: {
                display: "flex",
                alignItems: "center",
                gap: 10,
                margin: "0 0 8px",
                fontSize: 13,
                fontWeight: 700,
              },
              children: [
                a.jsx("span", { children: t(lang, "Year", "Año") }),
                a.jsxs("button", {
                  type: "button",
                  ref: ybtn,
                  "data-ow": "glass-date-year",
                  "aria-haspopup": "listbox",
                  "aria-expanded": yo,
                  "aria-label": t(lang, "Year", "Año") + " " + vy,
                  onClick: () => setYo((v) => !v),
                  style: {
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    minHeight: 40,
                    minWidth: 108,
                    padding: "0 16px 0 18px",
                    borderRadius: 9999,
                    fontSize: 15,
                    fontWeight: 700,
                    color: "inherit",
                    cursor: "pointer",
                    background: dk ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.7)",
                    border: "1.5px solid " + (dk ? "rgba(255,255,255,.28)" : "rgba(11,15,26,.22)"),
                  },
                  children: [
                    a.jsx("span", { children: vy }),
                    a.jsx("svg", {
                      width: 14,
                      height: 14,
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: 2.6,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                      "aria-hidden": "true",
                      style: { flexShrink: 0, transform: yo ? "rotate(180deg)" : "none" },
                      children: a.jsx("path", { d: "M6 9l6 6 6-6" }),
                    }),
                  ],
                }),
              ],
            }),
            yo
              ? a.jsx("div", {
                  role: "listbox",
                  "data-ow": "glass-date-year-list",
                  "aria-label": t(lang, "Year", "Año"),
                  ref: (el) => {
                    if (el && !el.__ow) {
                      el.__ow = 1;
                      const sl = el.querySelector('[aria-selected="true"]');
                      if (sl) el.scrollTop = Math.max(0, sl.offsetTop - el.clientHeight / 2 + sl.offsetHeight / 2);
                    }
                  },
                  style: {
                    position: "relative",
                    maxHeight: 264,
                    overflowY: "auto",
                    overscrollBehavior: "contain",
                    margin: "0 0 8px",
                    borderRadius: 16,
                    border: "1.5px solid " + (dk ? "rgba(255,255,255,.22)" : "rgba(11,15,26,.16)"),
                    background: dk ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.6)",
                  },
                  children: years.map((y, yi) =>
                    a.jsxs(
                      "button",
                      {
                        type: "button",
                        role: "option",
                        "aria-selected": y === vy,
                        "data-year": y,
                        onClick: () => {
                          const d = owParse(fd) || new Date();
                          setView(
                            owIso(
                              y,
                              d.getMonth(),
                              Math.min(d.getDate(), new Date(y, d.getMonth() + 1, 0).getDate()),
                            ),
                          );
                          setYo(false);
                          setTimeout(() => ybtn.current && ybtn.current.focus(), 0);
                        },
                        style: {
                          display: "flex",
                          width: "100%",
                          alignItems: "center",
                          justifyContent: "space-between",
                          minHeight: 44,
                          padding: "0 18px",
                          fontSize: 15,
                          fontWeight: y === vy ? 800 : 600,
                          color: "inherit",
                          cursor: "pointer",
                          border: 0,
                          borderTop: yi ? "1px solid " + (dk ? "rgba(255,255,255,.12)" : "rgba(11,15,26,.08)") : 0,
                          background: y === vy ? "rgba(20,184,166,.2)" : "transparent",
                        },
                        children: [
                          a.jsx("span", { children: y }),
                          y === vy
                            ? a.jsx("svg", {
                                width: 16,
                                height: 16,
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "#14B8A6",
                                strokeWidth: 3,
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                "aria-hidden": "true",
                                children: a.jsx("path", { d: "M5 12l5 5L20 7" }),
                              })
                            : null,
                        ],
                      },
                      y,
                    ),
                  ),
                })
              : null,
            a.jsxs("div", {
              role: "grid",
              "aria-label": mtitle,
              "data-ow": "glass-date-grid",
              onKeyDown: dayKey,
              style: { textAlign: "center", display: yo ? "none" : undefined },
              children: [
                a.jsx("div", {
                  role: "row",
                  style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    gap: 2,
                  },
                  children: wk.map((w, i) =>
                    a.jsx(
                      "div",
                      {
                        role: "columnheader",
                        "aria-label": wkl[i],
                        style: {
                          fontSize: 11.5,
                          fontWeight: 700,
                          opacity: 0.55,
                          padding: "6px 0",
                          textTransform: "uppercase",
                        },
                        children: w,
                      },
                      "w" + i,
                    ),
                  ),
                }),
                rows.map((row, ri) =>
                  a.jsx(
                    "div",
                    {
                      role: "row",
                      style: {
                        display: "grid",
                        gridTemplateColumns: "repeat(7, 1fr)",
                        gap: 2,
                      },
                      children: row.map((d, i) => {
                        if (!d)
                          return a.jsx(
                            "div",
                            { role: "gridcell", "aria-hidden": "true" },
                            "e" + ri + "-" + i,
                          );
                        const iso = owIso(vy, vm, d),
                          off = !inB(iso),
                          on = iso === value,
                          td = iso === today,
                          rov = iso === fd;
                        return a.jsx(
                          "div",
                          {
                            role: "gridcell",
                            "aria-selected": on,
                            "aria-disabled": off ? "true" : void 0,
                            children: a.jsx("button", {
                              type: "button",
                              disabled: !!off,
                              tabIndex: rov && !off ? 0 : -1,
                              "data-sel": on ? "1" : void 0,
                              "data-day": iso,
                              "aria-current": td ? "date" : void 0,
                              "aria-label": owFmtDate(iso, lang),
                              onClick: () => pick(iso),
                              onFocus: () => iso !== fd && setFd(iso),
                              style: {
                                width: "100%",
                                minHeight: 40,
                                borderRadius: 9999,
                                fontSize: 14.5,
                                fontWeight: on ? 800 : 600,
                                cursor: off ? "default" : "pointer",
                                opacity: off ? 0.28 : 1,
                                border:
                                  td && !on
                                    ? "1.5px solid #14B8A6"
                                    : "1.5px solid transparent",
                                background: on ? "#14B8A6" : "transparent",
                                color: on ? "#fff" : "inherit",
                              },
                              children: d,
                            }),
                          },
                          iso,
                        );
                      }),
                    },
                    "r" + ri,
                  ),
                ),
              ],
            }),
            warn
              ? a.jsx("p", {
                  role: "alert",
                  "data-ow": "glass-date-warn",
                  style: { margin: "8px 0 0", fontSize: 13, fontWeight: 700 },
                  children: warn,
                })
              : null,
            clearable && value
              ? a.jsx("button", {
                  type: "button",
                  "data-ow": "glass-date-clear",
                  onClick: () => onPick(""),
                  style: {
                    marginTop: 12,
                    width: "100%",
                    minHeight: 44,
                    borderRadius: 9999,
                    fontSize: 14,
                    fontWeight: 700,
                    border:
                      "1.5px solid " +
                      (dk ? "rgba(255,255,255,.28)" : "rgba(11,15,26,.22)"),
                    background: "transparent",
                    color: "inherit",
                    cursor: "pointer",
                  },
                  children: t(lang, "Clear date", "Quitar fecha"),
                })
              : null,
          ],
        }),
      ],
    }),
    document.body,
  );
}

/* Branded replacement for <input type="date">. value is "YYYY-MM-DD" or "".
   min/max may be a date or "today" (kept live through local midnight). */
export function OwDate({
  lang,
  value,
  onChange,
  min,
  max,
  clearable,
  disabled,
  dataOw,
  placeholder,
  title,
}) {
  const [open, setOpen] = R.useState(false),
    btn = R.useRef(null);
  const txt = value ? owFmtDate(value, lang) : "";
  const close = () => {
    setOpen(false);
    setTimeout(() => {
      try {
        btn.current && btn.current.isConnected && btn.current.focus();
      } catch {}
    }, 0);
  };
  return a.jsxs(a.Fragment, {
    children: [
      a.jsxs("button", {
        type: "button",
        ref: btn,
        "data-ow": dataOw,
        "data-value": value || "",
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        disabled: !!disabled,
        onClick: () => setOpen(true),
        className:
          "input ow-tap mt-1 flex w-full min-h-12 items-center justify-between gap-2 text-left text-base disabled:opacity-60",
        children: [
          a.jsx("span", {
            className: txt ? "" : "opacity-55",
            children:
              txt ||
              placeholder ||
              t(lang, "Choose a date", "Elegir una fecha"),
          }),
          a.jsx("span", {
            className: "text-teal-deep dark:text-teal",
            children: a.jsx(Cal, {}),
          }),
        ],
      }),
      open
        ? a.jsx(Panel, {
            lang,
            value,
            min,
            max,
            clearable,
            back: btn,
            title: title || t(lang, "Choose a date", "Elegir una fecha"),
            onClose: close,
            onPick: (v) => {
              close();
              onChange(v);
            },
          })
        : null,
    ],
  });
}

const REASON = (l, c) => {
  switch (c) {
    case "not_a_car":
      return t(l, "We couldn't see a car in the photos.", "No pudimos ver un carro en las fotos.");
    case "edited":
      return t(l, "The photos look edited. Use photos straight from your camera.", "Las fotos parecen editadas. Use fotos tomadas con su cámara.");
    case "same_photo":
      return t(l, "Some photos are the same. Take each from a different side.", "Algunas fotos son iguales. Tome cada una desde un lado distinto.");
    case "make_model":
      return t(l, "The car in the photos doesn't match the make and model.", "El carro de las fotos no coincide con la marca y el modelo.");
    case "colour":
      return t(l, "The color in the photos doesn't match.", "El color de las fotos no coincide.");
    case "plate_not_visible":
      return t(l, "Add a photo where the plate can be read.", "Agregue una foto donde se pueda leer la placa.");
    case "plate_mismatch":
      return t(l, "The plate in the photos doesn't match.", "La placa de las fotos no coincide.");
    case "need_inside_and_outside":
      return t(l, "Add photos from outside and of the seats inside.", "Agregue fotos por fuera y de los asientos por dentro.");
    case "too_many_attempts":
      return t(l, "You've tried five times today. Try again tomorrow.", "Ya lo intentó cinco veces hoy. Intente de nuevo mañana.");
    default:
      return t(l, "We couldn't decide from these photos.", "No pudimos decidir con estas fotos.");
  }
};

/* One status for the whole car review, from existing data only:
   vehicle.verified_at + latest ride_vehicle_checks row (status, reason, created_at). */
export function OwCarStatus({ lang, vehicle, dataOw, tick, here, auth, onRetry, hideNone }) {
  const [st, setSt] = R.useState({ s: "load" }),
    seq = R.useRef(0),
    vid = vehicle ? vehicle.id : null,
    ver = vehicle ? vehicle.verified_at || "" : "";
  const read = () => {
    if (!vid) return;
    const my = ++seq.current;
    Promise.race([
      SB.from("ride_vehicle_checks")
        .select("id,status,reason,created_at")
        .eq("vehicle_id", vid)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 12000)),
    ]).then(
      (r) => {
        if (my !== seq.current) return;
        if (r && r.error) setSt({ s: "err" });
        else setSt({ s: "ok", c: (r && r.data) || null });
      },
      () => {
        if (my === seq.current) setSt({ s: "err" });
      },
    );
  };
  R.useEffect(() => {
    setSt({ s: "load" });
    read();
    const go = () => {
      if (document.visibilityState === "visible") read();
    };
    let last = owReg.car ? owReg.car.sig : "";
    const sub = () => {
      const now = owReg.car ? owReg.car.sig : "";
      if (now !== last) {
        last = now;
        read();
      }
    };
    owReg.subs.add(sub);
    document.addEventListener("visibilitychange", go);
    window.addEventListener("focus", go);
    return () => {
      owReg.subs.delete(sub);
      seq.current++;
      document.removeEventListener("visibilitychange", go);
      window.removeEventListener("focus", go);
    };
  }, [vid, ver, tick]);
  let head = null,
    sub = null,
    tone = "";
  if (!vehicle) {
    if (auth === "err" || auth === "load" || (auth !== void 0 && auth !== "empty")) {
      if (auth !== "err") return null;
      head = t(lang, "We could not check your car right now.", "No pudimos revisar su carro ahora.");
      tone = "wait";
      return a.jsxs("div", {
        role: "status",
        "data-ow": dataOw || "ride-car-status",
        "data-state": "unavailable",
        className: "mt-2 text-[13px] leading-snug",
        children: [
          a.jsx("span", { className: "font-extrabold", children: head }),
          onRetry
            ? a.jsx("button", {
                type: "button",
                "data-ow": "ride-car-status-retry",
                onClick: onRetry,
                className: "ow-tap ml-2 min-h-11 px-2 text-[13px] font-bold underline underline-offset-4",
                children: t(lang, "Try again", "Intentar de nuevo"),
              })
            : null,
        ],
      });
    }
    head = t(lang, "Add your car", "Agregue su carro");
  } else if (ver) {
    head = t(lang, "Approved", "Aprobado");
    tone = "ok";
  } else if (st.s === "load") {
    return null;
  } else if (st.s === "err") {
    return a.jsxs("div", {
      role: "status",
      "data-ow": dataOw || "ride-car-status",
      "data-state": "unavailable",
      className: "mt-2 text-[13px] leading-snug",
      children: [
        a.jsx("span", {
          className: "font-extrabold",
          children: t(lang, "We could not check your car's review right now.", "No pudimos revisar el estado de su carro ahora."),
        }),
        a.jsx("button", {
          type: "button",
          "data-ow": "ride-car-status-retry",
          onClick: () => { setSt({ s: "load" }); read(); },
          className: "ow-tap ml-2 min-h-11 px-2 text-[13px] font-bold underline underline-offset-4",
          children: t(lang, "Try again", "Intentar de nuevo"),
        }),
      ],
    });
  } else {
    const c = st.c;
    if (c && c.status === "needs_review") {
      head = t(lang, "Pending review", "Pendiente de revisión");
      sub =
        t(lang, "Submitted ", "Enviado ") +
        owFmtStamp(c.created_at, lang) +
        " · " +
        t(lang, "being reviewed", "en revisión");
      tone = "wait";
    } else if (c && c.status === "approved") {
      head = t(lang, "Approved", "Aprobado");
      tone = "ok";
    } else if (c && c.status === "rejected") {
      head = t(lang, "Not approved", "No aprobado");
      sub =
        REASON(lang, c.reason) +
        " " +
        (here
          ? t(lang, "Add new photos below and send again.", "Agregue fotos nuevas abajo y envíe de nuevo.")
          : t(lang, "Open My car to send your photos again.", "Abra Mi carro para enviar sus fotos de nuevo."));
      tone = "bad";
    } else {
      if (hideNone) return null;
      head = t(lang, "Add your photos", "Agregue sus fotos");
      sub = t(
        lang,
        "Your car is saved. Add photos to get it approved.",
        "Su carro está guardado. Agregue fotos para que lo aprueben.",
      );
    }
  }
  return a.jsxs("div", {
    role: "status",
    "data-ow": dataOw || "ride-car-status",
    "data-state": tone || "none",
    className: "mt-2 text-[13px] leading-snug",
    children: [
      a.jsx("span", {
        className:
          "font-extrabold " +
          (tone === "ok"
            ? "text-teal-deep dark:text-teal"
            : tone === "bad"
              ? "text-rose-600 dark:text-rose-300"
              : ""),
        children: head,
      }),
      sub
        ? a.jsx("span", { className: "block opacity-75", children: sub })
        : null,
    ],
  });
}

/* Drafts of the ride-app screenshots survive a reload (IndexedDB, in memory if unavailable). */
const DB = "ow-ride-app-drafts",
  ST = "d",
  PS = "p",
  memo = {},
  memoRev = {},
  BCN = "ow-ride-app-drafts-sync",
  PING = "ow-draft-ping";
function idb() {
  return new Promise((res, rej) => {
    try {
      const q = indexedDB.open(DB, 2);
      q.onupgradeneeded = () => {
        const d = q.result;
        if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST);
        if (!d.objectStoreNames.contains(PS)) d.createObjectStore(PS);
      };
      q.onsuccess = () => {
        const d = q.result;
        d.onversionchange = () => d.close();
        res(d);
      };
      q.onerror = () => rej(q.error);
      q.onblocked = () => {};
    } catch (x) {
      rej(x);
    }
  });
}
const pkey = (uid, k) => uid + "|" + k;
const owEnc = (m) => {
  const o = {};
  for (const w of ["a", "r"]) {
    const f = m && m[w];
    if (f)
      o[w] = { blob: f, name: f.name, type: f.type, lastModified: f.lastModified };
  }
  return o;
};
const owDec = (v) => {
  const o = {};
  for (const w of ["a", "r"]) {
    const x = v && v[w];
    if (x && x.blob)
      o[w] = new File([x.blob], x.name || w + ".jpg", {
        type: x.type || "image/jpeg",
        lastModified: x.lastModified || 0,
      });
  }
  return o.a || o.r ? o : null;
};
const owRevNew = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
const rq = (r) =>
  new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
const txd = (tx) =>
  new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error || new Error("abort"));
  });
let bc = null;
try {
  if (typeof BroadcastChannel !== "undefined") bc = new BroadcastChannel(BCN);
} catch {}
const owPing = (uid, k, rev) => {
  const msg = { uid, k, rev: rev || "", n: Math.random() };
  try {
    bc && bc.postMessage(msg);
  } catch {}
  try {
    localStorage.setItem(PING, JSON.stringify(msg));
  } catch {}
};
/* Cross-tab: cb({uid,k}) when another tab changed one platform's draft. */
export function owDraftsSub(uid, cb) {
  const fire = (m) => {
    if (m && m.uid === uid && m.k) {
      try {
        cb(m);
      } catch {}
    }
  };
  const onB = (ev) => fire(ev.data);
  const onS = (ev) => {
    if (ev.key !== PING || !ev.newValue) return;
    try {
      fire(JSON.parse(ev.newValue));
    } catch {}
  };
  let bc2 = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      bc2 = new BroadcastChannel(BCN);
      bc2.onmessage = onB;
    }
  } catch {}
  window.addEventListener("storage", onS);
  return () => {
    try {
      bc2 && bc2.close();
    } catch {}
    window.removeEventListener("storage", onS);
  };
}
/* Reads one owner's drafts. ok=false means the store could not be read (not "empty"). */
export async function owDraftsLoadX(uid) {
  if (!uid) return { map: {}, rev: {}, ok: true };
  try {
    const db = await idb();
    try {
      const tx = db.transaction([ST, PS], "readwrite");
      const od = tx.objectStore(ST),
        op = tx.objectStore(PS);
      const legacy = await rq(od.get(uid));
      const keys = await rq(op.getAllKeys());
      const mine = keys.filter((x) => String(x).indexOf(uid + "|") === 0);
      const recs = {};
      for (const key of mine) recs[String(key).slice(uid.length + 1)] = await rq(op.get(key));
      if (legacy && typeof legacy === "object") {
        for (const k of Object.keys(legacy)) {
          if (!recs[k] && legacy[k]) {
            const rec = { ...owEnc(owDec(legacy[k]) || {}), rev: owRevNew(), legacy: 1 };
            if (rec.a || rec.r) {
              op.put(rec, pkey(uid, k));
              recs[k] = rec;
            }
          }
        }
        od.delete(uid);
      }
      await txd(tx);
      const map = {},
        rev = {},
        att = {};
      for (const k of Object.keys(recs)) {
        const d = owDec(recs[k]);
        if (d) {
          map[k] = d;
          rev[k] = recs[k].rev || "";
          if (recs[k].att && recs[k].att.key) att[k] = recs[k].att;
        }
      }
      return { map, rev, att, ok: true };
    } finally {
      db.close();
    }
  } catch {
    return { map: memo[uid] || {}, rev: memoRev[uid] || {}, ok: false };
  }
}
export async function owDraftsLoad(uid) {
  return (await owDraftsLoadX(uid)).map;
}
export async function owDraftGet(uid, k) {
  try {
    const db = await idb();
    try {
      const v = await rq(db.transaction(PS).objectStore(PS).get(pkey(uid, k)));
      const d = owDec(v);
      return { ok: true, d, rev: d ? v.rev || "" : "" };
    } finally {
      db.close();
    }
  } catch {
    const m = (memo[uid] || {})[k];
    return { ok: false, d: m || null, rev: (memoRev[uid] || {})[k] || "" };
  }
}
/* One platform's draft, one record. Returns {s:"committed"|"failed", rev}. Nothing is published unless it committed.
   sg is the file signature of this draft: an unresolved send attempt (att) survives only while it still matches. */
export async function owDraftPut(uid, k, m, sg) {
  if (!uid || !k) return { s: "failed", rev: "" };
  const rev = owRevNew();
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      const rec = { ...owEnc(m), rev, sg: sg || "" };
      if (cur && cur.att && cur.att.key && sg && cur.att.sig === sg) rec.att = cur.att;
      os.put(rec, pkey(uid, k));
      await txd(tx);
    } finally {
      db.close();
    }
  } catch {
    return { s: "failed", rev: "" };
  }
  (memo[uid] || (memo[uid] = {}))[k] = m;
  (memoRev[uid] || (memoRev[uid] = {}))[k] = rev;
  owPing(uid, k, rev);
  return { s: "committed", rev };
}
/* Removes one platform's draft only if it is still the revision this tab knows.
   Returns "committed", "stale" (another tab changed it, nothing removed) or "failed". */
export async function owDraftDel(uid, k, ifRev) {
  if (!uid || !k) return "failed";
  let s = "committed";
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (cur && ifRev && cur.rev && cur.rev !== ifRev) s = "stale";
      else os.delete(pkey(uid, k));
      await txd(tx);
    } finally {
      db.close();
    }
  } catch {
    s = "failed";
  }
  if (s === "committed") {
    if (memo[uid]) delete memo[uid][k];
    if (memoRev[uid]) delete memoRev[uid][k];
    owPing(uid, k, "");
  }
  return s;
}
/* Unresolved send attempt for one platform, kept inside that platform's draft record so it survives a reload and is shared by every tab. */
export async function owAttGet(uid, k) {
  try {
    const db = await idb();
    try {
      const v = await rq(db.transaction(PS).objectStore(PS).get(pkey(uid, k)));
      return { ok: true, att: v && v.att && v.att.key ? v.att : null };
    } finally {
      db.close();
    }
  } catch {
    return { ok: false, att: null };
  }
}
/* The durable revision this tab last wrote or read for one platform's draft ("" when unknown). */
export const owDraftRev = (uid, k) => (memoRev[uid] || {})[k] || "";
/* Reserves the unresolved send attempt inside this platform's draft record, with a COMPARE in the same transaction:
   the record that is stored right now must still be the one the sender means (same file signature, and the same durable revision
   when the sender knows it). Returns {s, key}:
   "committed" (written now), "existing" (an attempt for the same files is already stored and is reused),
   "stale" (a newer or different draft is stored: nothing is written and the newer draft is untouched),
   "nodraft" (no draft record) or "failed" (storage did not answer or did not write). */
export async function owAttSet(uid, k, att) {
  if (!uid || !k || !att || !att.key) return { s: "failed", key: "" };
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (!cur) {
        await txd(tx);
        return { s: "nodraft", key: "" };
      }
      /* compare step: the stored draft must be exactly what the sender saw */
      if ((att.rev && cur.rev && cur.rev !== att.rev) || (cur.sg && att.sig && cur.sg !== att.sig)) {
        await txd(tx);
        return { s: "stale", key: "" };
      }
      if (cur.att && cur.att.key && cur.att.sig === att.sig) {
        await txd(tx);
        return { s: "existing", key: cur.att.key };
      }
      os.put({ ...cur, att: { key: att.key, sig: att.sig } }, pkey(uid, k));
      await txd(tx);
      return { s: "committed", key: att.key };
    } finally {
      db.close();
    }
  } catch {
    return { s: "failed", key: "" };
  }
}
export async function owAttClear(uid, k, key) {
  if (!uid || !k) return false;
  try {
    const db = await idb();
    try {
      const tx = db.transaction(PS, "readwrite");
      const os = tx.objectStore(PS);
      const cur = await rq(os.get(pkey(uid, k)));
      if (cur && cur.att && (!key || cur.att.key === key)) {
        const n = { ...cur };
        delete n.att;
        os.put(n, pkey(uid, k));
      }
      await txd(tx);
      return true;
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

/* Tiny registry so ONE send button can drive the car photos and the ride apps. */
export const owReg = { car: null, apps: null, subs: new Set() };
export const owRegSet = (k, v) => {
  const same = owReg[k] && v && owReg[k].sig === v.sig;
  owReg[k] = v;
  if (same) return;
  owReg.subs.forEach((f) => {
    try {
      f();
    } catch {}
  });
};
