/* or2: a driver's approved car photos, from his passport or his card. The button shows only when there are photos. */
import { a as R, d as RD, W as tr, s as sb, j as t } from "./index-DpAwH6VP.js";
const seen = new Map();
/* the same short links the driver map uses; one hour, and only for photos that are approved and public */
const links = async (l) => {
  const own = l.filter((p) => !/^https:/.test(p.path)).map((p) => p.path); let m = new Map();
  if (own.length) { const g = await sb.storage.from("ride-vehicle-photos").createSignedUrls(own, 3600); if (g && g.error) throw g.error; m = new Map(((g && g.data) || []).map((x, k) => [x.path || own[k], x.error ? "" : x.signedUrl])); }
  return l.map((p) => ({ kind: p.kind, url: /^https:/.test(p.path) ? p.path : m.get(p.path) })).filter((p) => p.url);
};
export function useCarPhotos(id) {
  const [l, setL] = R.useState(() => (seen.get(id) || {}).l || []);
  R.useEffect(() => {
    let live = !0; const e = seen.get(id); setL(e ? e.l : []);
    if (!id || (e && Date.now() - e.at < 12e4)) return;
    const ask = (n) => Promise.resolve(sb.rpc("ride_car_photos_public", { p_driver: id })).then((r) => { if (r && r.error) throw r.error; return links((Array.isArray(r && r.data) ? r.data : []).filter((p) => p && p.path)); }).then((x) => { seen.set(id, { l: x, at: Date.now() }); live && setL(x); }).catch(() => { n && live && setTimeout(() => live && ask(n - 1), 1500); });
    ask(1);
    return () => { live = !1; };
  }, [id]);
  return l;
}
function Viewer({ lang, list, name, onClose }) {
  const T = (a, b) => tr(lang, a, b), box = R.useRef(null), rail = R.useRef(null), [i, setI] = R.useState(0), [bad, setBad] = R.useState({}), n = list.length;
  R.useEffect(() => {
    const pv = document.activeElement, ov = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current && box.current.focus();
    const k = (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); onClose(); } if (ev.key === "ArrowRight") go(1); if (ev.key === "ArrowLeft") go(-1); if (ev.key === "Tab") { const l = [...box.current.querySelectorAll("button")], a = l[0], z = l[l.length - 1]; if (ev.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } } };
    document.addEventListener("keydown", k, !0);
    return () => { document.removeEventListener("keydown", k, !0); document.body.style.overflow = ov; pv && pv.isConnected && pv.focus && pv.focus({ preventScroll: !0 }); };
  }, []);
  const go = (d) => { const r = rail.current; r && r.scrollBy({ left: d * r.clientWidth, behavior: "smooth" }); };
  const word = (k) => (k === "interior" ? T("Inside", "Por dentro") : T("Outside", "Por fuera"));
  const arrow = (d) => (n > 1 && (d > 0 ? i < n - 1 : i > 0) ? t.jsx("button", { type: "button", "data-ow": d > 0 ? "car-photos-next" : "car-photos-prev", "aria-label": d > 0 ? T("Next photo", "Foto siguiente") : T("Previous photo", "Foto anterior"), onClick: () => go(d), className: "ow-tap", style: { position: "absolute", top: "50%", [d > 0 ? "right" : "left"]: 10, transform: "translateY(-50%)", width: 48, height: 48, borderRadius: 24, border: 0, background: "rgba(255,255,255,.18)", color: "#fff", display: "grid", placeItems: "center" }, children: t.jsx("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: t.jsx("path", { d: d > 0 ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7" }) }) }) : null);
  return RD.createPortal(t.jsxs("div", { ref: box, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": T("Photos of the car", "Fotos del carro"), "data-ow": "car-photos", onClick: (ev) => ev.stopPropagation(), style: { position: "fixed", inset: 0, zIndex: 1000, background: "#0B0C0F", color: "#fff", display: "flex", flexDirection: "column", outline: "none" }, children: [
    t.jsxs("div", { style: { flex: "none", display: "flex", alignItems: "center", gap: 10, padding: "calc(10px + env(safe-area-inset-top)) 10px 8px 18px" }, children: [
      t.jsxs("p", { style: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: 800, lineHeight: 1.25 }, "aria-live": "polite", children: [name, t.jsx("span", { style: { display: "block", fontSize: 13.5, fontWeight: 600, opacity: 0.75 }, children: word(list[i] && list[i].kind) + (n > 1 ? " \u00b7 " + (i + 1) + T(" of ", " de ") + n : "") })] }),
      t.jsx("button", { type: "button", "data-ow": "car-photos-x", "aria-label": T("Close", "Cerrar"), onClick: onClose, className: "ow-tap", style: { width: 48, height: 48, flex: "none", borderRadius: 24, border: 0, background: "rgba(255,255,255,.16)", color: "#fff", display: "grid", placeItems: "center" }, children: t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": !0, children: t.jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }) }) ] }),
    t.jsxs("div", { style: { position: "relative", flex: "1 1 0", minHeight: 0 }, children: [
      t.jsx("div", { ref: rail, "data-ow": "car-photos-rail", onScroll: (ev) => { const e = ev.currentTarget, x = Math.round(e.scrollLeft / Math.max(1, e.clientWidth)); x !== i && setI(Math.max(0, Math.min(n - 1, x))); }, style: { height: "100%", display: "flex", overflowX: "auto", overflowY: "hidden", scrollSnapType: "x mandatory", scrollbarWidth: "none" }, children: list.map((p, j) => t.jsx("div", { style: { flex: "0 0 100%", scrollSnapAlign: "center", scrollSnapStop: "always", display: "grid", placeItems: "center", padding: "0 6px" }, children: bad[p.url] ? t.jsx("p", { style: { opacity: 0.8 }, children: T("This photo didn't load.", "Esta foto no cargó.") }) : t.jsx("img", { src: p.url, alt: word(p.kind), draggable: !1, loading: j < 2 ? "eager" : "lazy", onError: () => setBad((b) => ({ ...b, [p.url]: 1 })), style: { maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 14 } }) }, p.url)) }),
      arrow(-1), arrow(1) ] }),
    t.jsx("div", { "aria-hidden": !0, style: { flex: "none", display: "flex", justifyContent: "center", gap: 7, padding: "14px 0 calc(18px + env(safe-area-inset-bottom))", minHeight: 8 }, children: n > 1 ? list.map((p, j) => t.jsx("span", { style: { width: j === i ? 20 : 8, height: 8, borderRadius: 4, background: j === i ? "#15C2B2" : "rgba(255,255,255,.4)", transition: "width .15s" } }, j)) : null }) ] }), document.body);
}
export function CarPhotosButton({ id, name, lang, style }) {
  const l = useCarPhotos(id), [open, setOpen] = R.useState(!1);
  if (!l.length) return null;
  return t.jsxs(R.Fragment, { children: [
    t.jsxs("button", { type: "button", "data-ow": "car-photos-open", "aria-haspopup": "dialog", "aria-label": tr(lang, "Photos of the car", "Fotos del carro") + " (" + l.length + ")", onClick: (ev) => { ev.stopPropagation(); setOpen(!0); }, className: "ow-tap", style: { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 60, padding: 6, borderRadius: 16, border: 0, background: "rgba(128,134,146,.16)", color: "inherit", font: "inherit", textAlign: "left", ...style }, children: [
      t.jsx("span", { "aria-hidden": !0, style: { display: "flex", gap: 5, flex: "none" }, children: l.slice(0, 3).map((p) => t.jsx("img", { src: p.url, alt: "", draggable: !1, style: { width: 54, height: 48, objectFit: "cover", borderRadius: 11, background: "rgba(128,128,128,.25)" }, onError: (ev) => { ev.currentTarget.style.display = "none"; } }, p.url)) }),
      t.jsx("span", { style: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: 800 }, children: tr(lang, "Photos", "Fotos") }),
      t.jsx("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none", marginRight: 6 }, children: t.jsx("path", { d: "m9 6 6 6-6 6" }) }) ] }),
    open ? t.jsx(Viewer, { lang, list: l, name, onClose: () => setOpen(!1) }) : null ] });
}
