// cd1 (Lee, 24 Dec 2026): wherever someone has limited time to decide, show the number and a row of tick marks
// that empty from the right as the time runs out. Green, then yellow, then red. One component for every screen.
import { a as R } from "./index-DpAwH6VP.js";
const h = R.createElement;
const SCROLL = { whiteSpace: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" };
export const OW_CD_GREEN = "#16a34a", OW_CD_AMBER = "#f59e0b", OW_CD_RED = "#e11d48", OW_CD_TICKS = 18;
/** share of the time that is left -> stage */
export const owCdStage = (f) => (f > 0.5 ? "green" : f > 0.22 ? "yellow" : "red");
export const owCdColor = (f) => ({ green: OW_CD_GREEN, yellow: OW_CD_AMBER, red: OW_CD_RED })[owCdStage(f)];
/** full length of the clock in seconds. The server sends it for answer windows; otherwise the longest we have seen, never below `min`. */
const seen = new Map();
export function owCdTotal(k, left, total, min) {
  const t = Number(total);
  if (t > 0) return t;
  left = Math.max(0, Number(left) || 0);
  const p = seen.get(k) || 0, v = Math.max(p, Math.ceil(left), Number(min) || 0, 1);
  if (v !== p) { if (seen.size > 60) seen.clear(); seen.set(k, v); }
  return v;
}
/** the tick marks alone. f = share left (0..1). Ticks go out from the right. */
export function OwCdBar({ f, n, style }) {
  n = n || OW_CD_TICKS;
  f = Math.max(0, Math.min(1, Number(f) || 0));
  const on = Math.ceil(f * n - 1e-9), col = owCdColor(f);
  const a = [];
  for (let i = 0; i < n; i++) a.push(h("span", { key: i, style: { flex: "1 1 0", minWidth: 0, borderRadius: 2, background: i < on ? col : "rgba(127,127,127,.3)", transition: "background-color .35s ease" } }));
  return h("div", { "data-ow": "ow-cd-bar", "data-on": on, "data-stage": owCdStage(f), "aria-hidden": "true", style: { display: "flex", gap: 3, height: 8, marginTop: 6, ...(style || {}) } }, a);
}
/** number line (optional) + tick marks. left = seconds left; total = full length when known; k = a key for this clock. */
export function OwCd({ left, total, min, k, text, d, className, textClass, style }) {
  left = Number(left) || 0;
  const tot = owCdTotal(k || "x", left, total, min), f = tot > 0 ? Math.max(0, Math.min(1, left / tot)) : 0, st = owCdStage(f);
  return h("div", { "data-ow": "ow-cd", "data-stage": st, className: className || undefined, style },
    text != null && text !== false ? h("p", { "data-ow": d || "ow-cd-text", role: "timer", "aria-live": "off", className: textClass || "text-[14px] font-bold", style: { ...SCROLL, color: st === "red" ? OW_CD_RED : undefined } }, text) : null,
    h(OwCdBar, { f }));
}
