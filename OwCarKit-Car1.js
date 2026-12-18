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

function Panel({ lang, value, min, max, clearable, onPick, onClose, title }) {
  const es = owEs(lang),
    dk = isDark(),
    loc = owLoc(lang),
    sel = owParse(value),
    mn = min || "",
    mx = max || "",
    base = sel || owParse(owToday()) || new Date(),
    [vy, setVy] = R.useState(base.getFullYear()),
    [vm, setVm] = R.useState(base.getMonth()),
    ref = R.useRef(null);
  R.useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    if (el) {
      const f =
        el.querySelector('[data-sel="1"]') || el.querySelector("button");
      f && f.focus();
    }
    const key = (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        ev.preventDefault();
        onClose();
        return;
      }
      if (ev.key === "Tab" && ref.current) {
        const bs = Array.from(
          ref.current.querySelectorAll("button:not([disabled])"),
        );
        if (!bs.length) return;
        const first = bs[0],
          last = bs[bs.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    const ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key, true);
      document.body.style.overflow = ov;
      try {
        prev && prev.focus && prev.focus();
      } catch {}
    };
  }, []);
  const first = new Date(vy, vm, 1),
    lead = es ? (first.getDay() + 6) % 7 : first.getDay(),
    dim = new Date(vy, vm + 1, 0).getDate(),
    cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const wk = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(2024, 0, (es ? 1 : 7) + i);
    try {
      wk.push(
        new Intl.DateTimeFormat(loc, { weekday: "narrow" }).format(d),
      );
    } catch {
      wk.push("");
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
  const monthStart = owIso(vy, vm, 1),
    monthEnd = owIso(vy, vm, dim),
    canPrev = !mn || mn < monthStart,
    canNext = !mx || mx > monthEnd,
    go = (n) => {
      const d = new Date(vy, vm + n, 1);
      setVy(d.getFullYear());
      setVm(d.getMonth());
    },
    today = owToday();
  const fg = dk ? "#F3F6FB" : "#0B0F1A";
  return DOM.createPortal(
    a.jsxs("div", {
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
                  style: {
                    flex: 1,
                    textAlign: "center",
                    fontSize: 15,
                    fontWeight: 800,
                    lineHeight: 1.2,
                  },
                  children: mtitle.charAt(0).toUpperCase() + mtitle.slice(1),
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
            a.jsx("div", {
              role: "grid",
              style: {
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: 2,
                textAlign: "center",
              },
              children: wk
                .map((w, i) =>
                  a.jsx(
                    "div",
                    {
                      "aria-hidden": "true",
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
                )
                .concat(
                  cells.map((d, i) => {
                    if (!d) return a.jsx("div", {}, "e" + i);
                    const iso = owIso(vy, vm, d),
                      off = (mn && iso < mn) || (mx && iso > mx),
                      on = iso === value,
                      td = iso === today;
                    return a.jsx(
                      "button",
                      {
                        type: "button",
                        disabled: !!off,
                        "data-sel": on ? "1" : void 0,
                        "data-day": iso,
                        "aria-pressed": on,
                        "aria-label": owFmtDate(iso, lang),
                        onClick: () => onPick(iso),
                        style: {
                          minHeight: 40,
                          borderRadius: 9999,
                          fontSize: 14.5,
                          fontWeight: on ? 800 : 600,
                          cursor: off ? "default" : "pointer",
                          opacity: off ? 0.28 : 1,
                          border: td && !on ? "1.5px solid #14B8A6" : "1.5px solid transparent",
                          background: on ? "#14B8A6" : "transparent",
                          color: on ? "#fff" : "inherit",
                        },
                        children: d,
                      },
                      iso,
                    );
                  }),
                ),
            }),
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

/* Branded replacement for <input type="date">. value is "YYYY-MM-DD" or "". */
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
  const [open, setOpen] = R.useState(false);
  const txt = value ? owFmtDate(value, lang) : "";
  return a.jsxs(a.Fragment, {
    children: [
      a.jsxs("button", {
        type: "button",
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
            title: title || t(lang, "Choose a date", "Elegir una fecha"),
            onClose: () => setOpen(false),
            onPick: (v) => {
              setOpen(false);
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
export function OwCarStatus({ lang, vehicle, dataOw, tick, here }) {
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
    head = t(lang, "Add your car", "Agregue su carro");
  } else if (ver) {
    head = t(lang, "Approved", "Aprobado");
    tone = "ok";
  } else if (st.s === "load") {
    return null;
  } else if (st.s === "err") {
    return null;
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
  memo = {};
function idb() {
  return new Promise((res, rej) => {
    try {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(ST);
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    } catch (x) {
      rej(x);
    }
  });
}
export async function owDraftsLoad(uid) {
  if (!uid) return {};
  try {
    const db = await idb();
    const v = await new Promise((res, rej) => {
      const r = db.transaction(ST).objectStore(ST).get(uid);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    db.close();
    const out = {};
    if (v && typeof v === "object")
      for (const k of Object.keys(v)) {
        const o = {};
        for (const w of ["a", "r"]) {
          const x = v[k] && v[k][w];
          if (x && x.blob)
            o[w] = new File([x.blob], x.name || w + ".jpg", {
              type: x.type || "image/jpeg",
              lastModified: x.lastModified || 0,
            });
        }
        if (o.a || o.r) out[k] = o;
      }
    return out;
  } catch {
    return memo[uid] || {};
  }
}
export async function owDraftsSave(uid, map) {
  if (!uid) return;
  memo[uid] = map;
  try {
    const rec = {};
    for (const k of Object.keys(map || {})) {
      const o = {};
      for (const w of ["a", "r"]) {
        const f = map[k] && map[k][w];
        if (f)
          o[w] = {
            blob: f,
            name: f.name,
            type: f.type,
            lastModified: f.lastModified,
          };
      }
      if (o.a || o.r) rec[k] = o;
    }
    const db = await idb();
    await new Promise((res, rej) => {
      const tx = db.transaction(ST, "readwrite");
      const os = tx.objectStore(ST);
      Object.keys(rec).length ? os.put(rec, uid) : os.delete(uid);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {}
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
