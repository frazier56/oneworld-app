/* flt2 (Lee, 24 Dec 2026): the Drivers sort and filter sheet, redesigned, plus "Save my choices".
   One control per job: car pictures for the car type, one row to sort, a slider for "Pickup within",
   one row for seats, switches for show-only. Nothing wraps into ragged rows. */
import { a as R, j as t, W as tr } from "./index-DpAwH6VP.js";

const TEAL = "linear-gradient(110deg,#0a5f58,#0e8177)", SOFT = "rgba(128,128,128,.14)";
const PIC = { comfort: "/ow-cls-sedan-van1.webp", small_suv: "/ow-cls-small-van1.webp", large_suv: "/ow-cls-large-van1.webp", van: "/ow-cls-van-color1.webp", bus: "/ow-cls-bus-flt2.webp" };
const SEAT = { comfort: "1–4", small_suv: "1–4", large_suv: "1–7", van: "8–12", bus: "13+" };
const SORT = [["", "Closest", "Cerca", "Closest first", "Más cerca primero"], ["score", "OneScore", "OneScore", "Best OneScore first", "Mejor OneScore primero"], ["rides", "Rides", "Viajes", "Most rides first", "Más viajes primero"], ["rating", "Reviews", "Reseñas", "Best reviews first", "Mejores reseñas primero"]];
const KEYS = ["sort", "ver", "star", "en", "seats", "cls", "lux", "fav", "eta"];

/* remembers the choices on this phone when the member turns "Save my choices" on */
export function useSortSave(uid, c, d) {
  const key = "ow:drv-sort:" + (uid || "");
  const read = () => { try { return uid ? JSON.parse(localStorage.getItem(key) || "null") : null; } catch { return null; } };
  const [on, setOn0] = R.useState(!1), [rdy, setRdy] = R.useState(!1), did = R.useRef(!1);
  R.useEffect(() => {
    if (did.current || !uid) return;
    did.current = !0;
    const s = read(), sv = !!(s && s.on);
    setOn0(sv);
    if (sv && s.q && !KEYS.some((k) => c.get(k))) {
      const x = new URLSearchParams(c), q = new URLSearchParams(s.q); let n = 0;
      KEYS.forEach((k) => { const v = q.get(k); if (v) { x.set(k, v); n++; } });
      n && d(x, { replace: !0 });
    }
    const z = setTimeout(() => setRdy(!0), 60);
    return () => clearTimeout(z);
  }, [uid]);
  const cur = KEYS.map((k) => (c.get(k) ? k + "=" + encodeURIComponent(c.get(k)) : "")).filter(Boolean).join("&");
  R.useEffect(() => { if (!uid || !on || !rdy) return; try { localStorage.setItem(key, JSON.stringify({ on: !0, q: cur })); } catch {} }, [uid, on, rdy, cur]);
  const setOn = (v) => { setOn0(!!v); try { v ? localStorage.setItem(key, JSON.stringify({ on: !0, q: cur })) : localStorage.removeItem(key); } catch {} };
  /* the big map opens at once: fetch its code while the list is on screen */
  R.useEffect(() => { const z = setTimeout(() => { import("./PickDriverMap-or2-mx61-mx62-mx91.js").catch(() => {}); }, 1200); return () => clearTimeout(z); }, []);
  return [on, setOn];
}

function Switch({ on, onChange, label, ow }) {
  return t.jsx("button", { type: "button", role: "switch", "aria-checked": !!on, "aria-label": label, "data-ow": ow, onClick: () => onChange(!on),
    style: { flex: "none", width: 48, height: 44, padding: 0, border: 0, background: "transparent", display: "grid", placeItems: "center" },
    children: t.jsx("span", { "aria-hidden": !0, style: { width: 46, height: 28, borderRadius: 14, background: on ? "#0e8177" : "rgba(128,128,128,.38)", position: "relative", transition: "background .18s" },
      children: t.jsx("span", { style: { position: "absolute", top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.35)", transition: "left .18s" } }) }) });
}

export function OwSortSheet2({ s, v, set, onClose, n, x: X, CL, CN, enLabel, lim, etaOk, onLim, save, setSave }) {
  const T = (a, b) => tr(s, a, b), bx = R.useRef(null);
  R.useEffect(() => {
    const pv = document.activeElement;
    bx.current && bx.current.focus();
    const k = (ev) => {
      if (ev.key === "Escape") onClose();
      if (ev.key === "Tab" && bx.current) {
        const l = [...bx.current.querySelectorAll("button,input")].filter((q) => !q.disabled), a = l[0], z = l[l.length - 1];
        if (ev.shiftKey && (document.activeElement === a || document.activeElement === bx.current)) { ev.preventDefault(); z.focus(); }
        else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("keydown", k); pv && pv.focus && pv.isConnected && pv.focus(); };
  }, []);
  const sel = X && X.cls ? X.cls.split(",") : [];
  const tog = (k) => { const z = sel.includes(k) ? sel.filter((q) => q !== k) : [...sel, k]; X.sf("cls", z.length >= CL.length ? "" : CL.filter((q) => z.includes(q)).join(",")); };
  const H = (txt, right, first) => t.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 30, margin: (first ? "0" : "14px") + " 0 6px" }, children: [t.jsx("h3", { style: { fontSize: 15, fontWeight: 800 }, children: txt }), right || null] });
  const tile = (k, on, cb, name, sub, pic) => t.jsxs("button", { type: "button", role: "checkbox", "aria-checked": on, "data-ow": "cls-" + k, onClick: cb,
    style: { minWidth: 0, minHeight: 84, padding: "7px 9px 8px", textAlign: "center", borderRadius: 16, border: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, color: on ? "#fff" : "inherit", background: on ? TEAL : SOFT, boxShadow: on ? "0 4px 12px rgba(10,95,88,.35)" : "none" },
    children: [
      pic ? t.jsx("img", { src: pic, alt: "", width: 70, height: 40, draggable: !1, style: { width: 70, height: 40, objectFit: "contain", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.28))" } })
        : t.jsx("svg", { width: 40, height: 40, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M4 5h6v6H4zM14 5h6v6h-6zM4 13h6v6H4zM14 13h6v6h-6z" }) }),
      t.jsx("span", { style: { maxWidth: "100%", fontSize: 13.5, fontWeight: 800, lineHeight: 1.12, textWrap: "balance" }, children: name }),
      t.jsx("span", { style: { maxWidth: "100%", fontSize: 11.5, fontWeight: 600, opacity: 0.75, lineHeight: 1.12, textWrap: "balance" }, children: sub }),
    ] }, k);
  const seg = (items, cur, pick, owPre, group) => t.jsx("div", { role: "radiogroup", "aria-label": group, style: { display: "grid", gridTemplateColumns: "repeat(" + items.length + ",minmax(0,1fr))", gap: 3, padding: 3, borderRadius: 16, background: SOFT },
    children: items.map(([k, txt, aria]) => t.jsx("button", { type: "button", role: "radio", "aria-checked": cur === k, "aria-label": aria || txt, "data-ow": owPre + (k || (owPre === "sort-" ? "near" : "any")), onClick: () => pick(k),
      style: { minWidth: 0, minHeight: 44, padding: "0 2px", borderRadius: 13, border: 0, fontSize: "clamp(11px,3.5vw,13.5px)", fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", color: cur === k ? "#fff" : "inherit", background: cur === k ? TEAL : "transparent", boxShadow: cur === k ? "0 2px 8px rgba(10,95,88,.35)" : "none" }, children: txt }, k || "0")) });
  const only = (on, txt, cb, ow) => t.jsxs("button", { type: "button", role: "checkbox", "aria-checked": !!on, "data-ow": ow, onClick: cb,
    style: { minWidth: 0, minHeight: 46, padding: "0 10px", borderRadius: 14, border: 0, display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, textAlign: "left", color: on ? "#fff" : "inherit", background: on ? TEAL : SOFT },
    children: [
      t.jsx("span", { "aria-hidden": !0, style: { flex: "none", width: 20, height: 20, borderRadius: 6, display: "grid", placeItems: "center", background: on ? "rgba(255,255,255,.25)" : "transparent", boxShadow: on ? "none" : "inset 0 0 0 2px rgba(128,128,128,.55)" },
        children: on ? t.jsx("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round", children: t.jsx("path", { d: "M5 12.5l4.500 4.500L19 7.500" }) }) : null }),
      t.jsx("span", { style: { minWidth: 0, lineHeight: 1.15 }, children: txt }),
    ] }, ow);
  const ttl = T("Sort and filter", "Ordenar y filtrar"), sv = lim == null ? 65 : Math.min(60, Math.max(5, Math.round(lim / 5) * 5));
  const onlyItems = [
    X && X.favOk ? only(X.fav, T("Favorites", "Favoritos"), () => X.sf("fav", X.fav ? "" : "1"), "drivers-fav") : null,
    only(v.ver, T("Verified", "Verificados"), () => set("ver", v.ver ? "" : "1"), "only-ver"),
    only(v.star, T("4 stars or more", "4 estrellas o más"), () => set("star", v.star ? "" : "1"), "only-star"),
    only(v.en, enLabel, () => set("en", v.en ? "" : "1"), "only-en"),
  ].filter(Boolean);
  return t.jsx("div", { style: { position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, onClick: (ev) => ev.target === ev.currentTarget && onClose(),
    children: t.jsxs("section", { ref: bx, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": ttl, "data-ow": "drivers-sheet", className: "card", style: { width: "100%", maxWidth: 520, maxHeight: "92%", display: "flex", flexDirection: "column", overflow: "hidden", margin: 0, borderRadius: "24px 24px 0 0", padding: 0, outline: "none" }, children: [
      t.jsxs("div", { style: { flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 10px 4px 18px" }, children: [
        t.jsx("h2", { style: { fontSize: 20, fontWeight: 800 }, children: ttl }),
        t.jsx("button", { type: "button", "data-ow": "sheet-x", "aria-label": T("Close", "Cerrar"), onClick: onClose, className: "ow-tap", style: { width: 44, height: 44, flex: "none", border: 0, borderRadius: 22, background: SOFT, color: "inherit", display: "grid", placeItems: "center" },
          children: t.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }) }),
      ] }),
      t.jsxs("div", { "data-ow": "sort-body", style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: "2px 18px 14px" }, children: [
        X && X.hasF ? H(T("Car type", "Tipo de carro"), t.jsxs("label", { style: { display: "flex", alignItems: "center", gap: 2, fontSize: 13.5, fontWeight: 700 }, children: [T("Luxury only", "Solo de lujo"), t.jsx(Switch, { on: X.lux, onChange: (z) => X.sf("lux", z ? "1" : ""), label: T("Luxury only", "Solo de lujo"), ow: "drivers-lux" })] }), !0) : null,
        X && X.hasF ? t.jsx("div", { role: "group", "data-ow": "drivers-class", "aria-label": T("Car type", "Tipo de carro"), style: { display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 },
          children: [tile("all", !sel.length, () => X.sf("cls", ""), T("All", "Todos"), T("Any car", "Cualquiera"), null), ...CL.map((k) => tile(k, sel.includes(k), () => tog(k), CN(s, k), SEAT[k] ? SEAT[k] + T(" seats", " puestos") : "", PIC[k] || null))] }) : null,
        H(T("Sort by", "Ordenar por"), null, !(X && X.hasF)),
        seg(SORT.map((q) => [q[0], s === "en" ? q[1] : q[2], s === "en" ? q[3] : q[4]]), v.sort || "", (k) => set("sort", k), "sort-", T("Sort by", "Ordenar por")),
        etaOk ? H(T("Pickup within", "Recogida en"), t.jsx("span", { "data-ow": "eta-value", style: { fontSize: 14.5, fontWeight: 800, color: lim == null ? "inherit" : "#0e8177" }, children: lim == null ? T("No limit", "Sin límite") : lim + " min" })) : null,
        etaOk ? t.jsxs("div", { children: [
          t.jsx("input", { type: "range", min: 5, max: 65, step: 5, value: sv, "data-ow": "eta-slider", "aria-label": T("Pickup within, minutes", "Recogida en, minutos"), "aria-valuetext": lim == null ? T("No limit", "Sin límite") : lim + " min",
            onChange: (ev) => { const z = Number(ev.target.value); onLim(z >= 65 ? null : z); }, style: { width: "100%", height: 44, margin: 0, accentColor: "#0e8177", touchAction: "pan-y" } }),
          t.jsxs("div", { "aria-hidden": !0, style: { display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, opacity: 0.7, marginTop: -6 }, children: [t.jsx("span", { children: "5 min" }), t.jsx("span", { children: T("No limit", "Sin límite") })] }),
        ] }) : null,
        H(T("Passenger seats", "Puestos para pasajeros")),
        seg([["", T("Any", "Todos")], ["4", "4+"], ["6", "6+"], ["8", "8+"], ["13", "13+"]], v.seats || "", (k) => set("seats", k), "seats-", T("Passenger seats", "Puestos para pasajeros")),
        H(T("Show only", "Mostrar solo")),
        t.jsx("div", { style: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }, children: onlyItems }),
        t.jsxs("div", { "data-ow": "save-row", style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 16, padding: "6px 4px 6px 14px", borderRadius: 16, boxShadow: "inset 0 0 0 1.5px rgba(128,128,128,.3)" }, children: [
          t.jsxs("div", { style: { minWidth: 0 }, children: [
            t.jsx("p", { style: { fontSize: 14.5, fontWeight: 800 }, children: T("Save my choices", "Guardar mis preferencias") }),
            t.jsx("p", { style: { fontSize: 12.5, opacity: 0.72, lineHeight: 1.25 }, children: save ? T("Used every time you look for a driver.", "Se usan cada vez que busque conductor.") : T("Off: you see every driver next time.", "Apagado: la próxima vez verá a todos.") }),
          ] }),
          t.jsx(Switch, { on: save, onChange: setSave, label: T("Save my choices", "Guardar mis preferencias"), ow: "save-sort" }),
        ] }),
      ] }),
      t.jsxs("div", { "data-ow": "sort-foot", style: { flex: "none", display: "flex", gap: 8, padding: "10px 18px calc(12px + var(--ow-sab,env(safe-area-inset-bottom)))", boxShadow: "0 -1px 0 rgba(128,128,128,.22)" }, children: [
        t.jsx("button", { type: "button", "data-ow": "sheet-clear", onClick: () => set(null), style: { flex: "0 0 auto", minHeight: 50, padding: "0 20px", borderRadius: 16, border: 0, fontWeight: 700, fontSize: 15.5, whiteSpace: "nowrap", background: "rgba(128,128,128,.16)", color: "inherit" }, children: T("Clear", "Quitar") }),
        t.jsx("button", { type: "button", "data-ow": "sheet-done", onClick: onClose, className: "btn-primary", style: { flex: "1 1 0", minWidth: 0, minHeight: 50, padding: "0 12px", whiteSpace: "nowrap" }, children: n === 1 ? T("Show 1 driver", "Ver 1 conductor") : T("Show {0} drivers", "Ver {0} conductores").replace("{0}", String(n)) }),
      ] }),
    ] }) });
}
