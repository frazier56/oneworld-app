/* mx40 (Lee, 26 Dec 2026, 2:18 a.m.: a tip box showed 1000 with no COP and no separator). ONE money box for every app.
   Use it where <input> was: value = the plain number as text ("1500000", "10.5"), onChange gets the plain number back in e.target.value.
   So what is saved is a clean number whatever the person types or pastes: 1.500.000 / 1,500,000 / $ 1500000.
   cur = "COP" | "USD"...  bare = the label beside the box already names the currency.  as = another input component. */
import { a as R } from "./index-DpAwH6VP.js";
const WHOLE = /^(COP|CLP|PYG|JPY|KRW|VND|HUF|CRC|ISK)$/i;
export const isEs = () => /^(es|co)/i.test(document.documentElement.lang || "");
export const whole = (cur) => WHOLE.test(cur || "COP");
/* text on the screen -> plain number text. typed = a key press (our own separators are known); otherwise a paste, which may come in either style. */
export function raw(text, cur, es = isEs(), typed = !1) {
  let s = String(text ?? "").replace(/[^\d.,]/g, "");
  if (!s) return "";
  const dec = es ? "," : ".", th = es ? "." : ",", w = whole(cur);
  let at = -1;
  if (typed) { at = s.lastIndexOf(dec); if (at < 0 && !w && /[.,]$/.test(s)) at = s.length - 1; }
  else {
    const p = s.lastIndexOf("."), c = s.lastIndexOf(","), k = Math.max(p, c);
    if (k >= 0) {
      const tail = s.length - k - 1, many = s.split(s[k]).length > 2, two = p >= 0 && c >= 0;
      if (!many && tail !== 3 && tail <= 2) at = k; else if (two && !many && tail !== 3) at = k;
      if (s[k] === th && tail === 3) at = -1;
    }
  }
  let a = (at < 0 ? s : s.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, ""), b = at < 0 ? null : s.slice(at + 1).replace(/\D/g, "").slice(0, 2);
  a = a.slice(0, 12);
  if (w || b === null) return a;
  return (a || "0") + "." + b;
}
/* plain number text -> what the box shows */
export function show(value, cur, es = isEs(), bare = !1) {
  const s = String(value ?? ""); if (!s || !/\d/.test(s)) return "";
  const [a, b] = s.split("."), i = (a.replace(/\D/g, "") || "0").replace(/\B(?=(\d{3})+(?!\d))/g, es ? "." : ",");
  return (bare ? "" : (cur || "COP").toUpperCase() + " ") + i + (b === undefined || whole(cur) ? "" : (es ? "," : ".") + b);
}
export const Money = R.forwardRef(function Money({ value, onChange, cur, bare, as, type, min, step, max, ...rest }, fwd) {
  const el = R.useRef(null), keep = R.useRef(null), txt = show(value, cur, isEs(), bare);
  const set = (n) => { el.current = n; typeof fwd === "function" ? fwd(n) : fwd && (fwd.current = n); };
  /* the caret stays beside the same digit: count the characters that matter to its right */
  R.useLayoutEffect(() => {
    const n = el.current, k = keep.current; keep.current = null;
    if (k == null || !n || document.activeElement !== n) return;
    let i = n.value.length, r = k; while (i > 0 && r > 0) { i--; if (/\d/.test(n.value[i])) r--; }
    const first = n.value.search(/\d/); try { n.setSelectionRange(Math.max(i, first < 0 ? 0 : first), Math.max(i, first < 0 ? 0 : first)); } catch { /* not a text box */ }
  });
  const [, again] = R.useState(0);
  return R.createElement(as || "input", { ...rest, ref: set, type: "text", autoComplete: "off", inputMode: whole(cur) ? "numeric" : "decimal", value: txt,
    onChange: (e) => {
      const n = e.target, v = n.value, at = n.selectionStart ?? v.length, ty = (e.nativeEvent && e.nativeEvent.inputType) || "";
      let right = v.slice(at).replace(/\D/g, "").length, use = v;
      /* Backspace on a separator takes the digit before it, or nothing would seem to happen */
      if (ty === "deleteContentBackward" && v.replace(/\D/g, "") === txt.replace(/\D/g, "") && v.length < txt.length && !/[.,]$/.test(txt)) { const l = v.slice(0, at).replace(/\d(\D*)$/, "$1"); use = l + v.slice(at); }
      const x = raw(use, cur, isEs(), !/Paste|Drop|Replacement|Composition/i.test(ty) && ty !== "");
      keep.current = right; again((c) => c + 1);
      onChange && onChange({ target: { value: x, name: rest.name }, currentTarget: { value: x }, nativeEvent: e.nativeEvent, preventDefault() {}, stopPropagation() {}, persist() {} });
    } });
});
