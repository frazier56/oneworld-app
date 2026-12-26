/* mx44 (Lee, 26 Dec 2026, 2:15 a.m.: his passenger's phone uses big letters and the pickup address could not be read).
   While nobody types in it, an address box shows the whole address as text, from its beginning: the place in bold, the rest under it, on as many lines as it needs.
   One tap anywhere on it goes into the search box, which then has the full width. The real input stays in the page the whole time, so everything that reads or focuses it works as before. */
import { a as R, j as t } from "./index-DpAwH6VP.js";
export const owSplit = (v) => { const s = String(v || "").trim().replace(/,\s*Colombia\.?$/i, ""), i = s.indexOf(","); return i > 2 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : [s, ""]; };
export function OwRead({ inputId, value, children }) {
  const box = R.useRef(null), [ed, setEd] = R.useState(!1), v = String(value || "").trim(), on = !!v && !ed, [a, b] = owSplit(v);
  const inp = () => document.getElementById(inputId);
  R.useEffect(() => { const e = box.current; if (!e) return; let tm = 0;
    const isIn = () => { const i = inp(); return !!i && document.activeElement === i; };
    const fi = () => { clearTimeout(tm); isIn() && setEd(!0); }, fo = () => { clearTimeout(tm); tm = setTimeout(() => setEd(isIn()), 140); };
    /* a place was picked from the list: the search is over, the address shows whole */
    const pk = (ev) => { const o = ev.target && ev.target.closest && ev.target.closest("[role=option]"); if (o && isIn()) setTimeout(() => { const i = inp(); i && i.value && document.activeElement === i && i.blur(); }, 80); };
    e.addEventListener("focusin", fi); e.addEventListener("focusout", fo); document.addEventListener("click", pk, !0); isIn() && setEd(!0);
    return () => { clearTimeout(tm); e.removeEventListener("focusin", fi); e.removeEventListener("focusout", fo); document.removeEventListener("click", pk, !0); }; }, [inputId]);
  /* the x can leave the page while it holds the keyboard; an address that arrives later (current location, a saved place) must still show whole */
  R.useEffect(() => { const e = box.current; e && !e.contains(document.activeElement) && setEd(!1); }, [value]);
  const go = () => { const i = inp(); if (!i || i.disabled) return; i.focus(); try { const n = i.value.length; i.setSelectionRange(n, n); } catch { /* keep the caret where the phone puts it */ } };
  return t.jsxs("div", { ref: box, "data-ow": "addr", "data-read": on ? "1" : "0", style: { display: "grid", minWidth: 0 }, children: [
    t.jsx("div", { style: { gridArea: "1/1", minWidth: 0, alignSelf: "center", ...(on ? { opacity: 0, pointerEvents: "none" } : null) }, children }),
    on && t.jsxs("div", { "aria-hidden": !0, "data-ow": "addr-read", onClick: go, className: "input", style: { gridArea: "1/1", width: "100%", minWidth: 0, height: "auto", minHeight: 58, padding: "9px 14px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 1, cursor: "text", zIndex: 1, overflow: "visible", whiteSpace: "normal" }, children: [
      t.jsx("span", { style: { display: "block", fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere" }, children: a }),
      b ? t.jsx("span", { style: { display: "block", fontSize: ".88em", fontWeight: 500, lineHeight: 1.3, opacity: .75, overflowWrap: "anywhere" }, children: b }) : null] })] });
}
