/* comf1 (Lee, 23 Dec 2026): temperature and conversation are 1 to 10 sliders for the passenger;
   the driver gets the number, what it means and one line of coaching. One file so both sides always agree. */
import { j as a } from "./index-DpAwH6VP.js";
const sp = (l) => l === "es" || l === "co";
export const cfLevel = (v) => (Number.isInteger(v) && v >= 1 && v <= 10 ? v : null);
/* choices saved before the sliders existed */
export const cfOld = (kind, w) => (kind === "temp" ? { cooler: 3, warmer: 8 } : { no: 2, yes: 8 })[w] || null;
const W = {
  temp: [
    [2, "Very cool", "Muy fresco", "Turn the air up before pickup.", "Suba el aire antes de recoger."],
    [4, "Cool", "Fresco", "Keep the air on, a little cool.", "Deje el aire encendido, un poco fresco."],
    [6, "Comfortable", "Agradable", "Keep it mild. No strong air.", "Déjelo templado. Sin aire fuerte."],
    [8, "Warm", "Cálido", "Keep the air low or off.", "Deje el aire bajo o apagado."],
    [10, "Very warm", "Muy cálido", "No air conditioning. Windows closed.", "Sin aire acondicionado. Ventanas cerradas."],
  ],
  talk: [
    [1, "Complete silence", "Silencio total", "Say hello and confirm the trip. Then no talking, no calls, no loud audio.", "Salude y confirme el viaje. Después, sin charla, sin llamadas y sin audio alto."],
    [3, "Quiet, please", "Tranquilo, por favor", "Say hello, then only what the trip needs.", "Salude y luego hable solo de lo necesario del viaje."],
    [5, "A few words", "Unas palabras", "Talk a little, then pause. If they stop talking, you stop too.", "Hable un poco y haga una pausa. Si la persona deja de hablar, usted también."],
    [7, "Some conversation", "Algo de charla", "Easy conversation is welcome. Let them lead.", "Una charla ligera está bien. Deje que la persona lleve el tema."],
    [9, "Happy to chat", "Con ganas de charlar", "They enjoy talking. Ask friendly questions and skip politics and religion.", "Le gusta conversar. Haga preguntas amables y evite política y religión."],
    [10, "Let's get to know each other", "Conozcámonos", "They want a real conversation. Share about yourself too, and keep it respectful.", "Quiere una conversación de verdad. Cuente también de usted, siempre con respeto."],
  ],
};
const T = { temp: ["Temperature", "Temperatura", "Cool", "Fresco", "Warm", "Cálido"], talk: ["Conversation", "Conversación", "Silence", "Silencio", "Let's talk", "Charlemos"] };
const row = (k, v) => W[k].find((x) => v <= x[0]);
export const cfWord = (k, v, l) => (cfLevel(v) ? row(k, v)[sp(l) ? 2 : 1] : sp(l) ? "Sin preferencia" : "No preference");
export const cfCoach = (k, v, l) => (cfLevel(v) ? row(k, v)[sp(l) ? 4 : 3] : "");
export const cfTitle = (k, l) => T[k][sp(l) ? 1 : 0];
const G = { temp: "linear-gradient(90deg,#3B82F6 0%,#7DB4F0 30%,#D9D3C7 52%,#F2A65A 74%,#E4572E 100%)", talk: "linear-gradient(90deg,#64748B 0%,#8FB8B4 45%,#14B8A6 75%,#0B6B62 100%)" };
const C = { temp: (v) => (v <= 4 ? "#2563EB" : v >= 7 ? "#D9480F" : "#7A6F5F"), talk: (v) => (v <= 3 ? "#475569" : "#0D9488") };
const CSS = ".owcf-r{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;background:transparent;cursor:pointer;touch-action:pan-y}" +
  ".owcf-r::-webkit-slider-runnable-track{height:10px;border-radius:99px;background:var(--g);box-shadow:inset 0 1px 2px rgba(0,0,0,.18)}.owcf-r::-moz-range-track{height:10px;border-radius:99px;background:var(--g)}" +
  ".owcf-r::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:30px;height:30px;margin-top:-10px;border-radius:50%;background:#fff;border:3px solid var(--c);box-shadow:0 3px 8px rgba(0,0,0,.32)}" +
  ".owcf-r::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:3px solid var(--c);box-shadow:0 3px 8px rgba(0,0,0,.32)}" +
  ".owcf-r.owcf-none::-webkit-slider-runnable-track{opacity:.45}.owcf-r.owcf-none::-webkit-slider-thumb{border-color:#9AA3AF}.owcf-r:focus-visible{outline:2px solid #14B8A6;outline-offset:2px;border-radius:12px}";
/* passenger: null means "no preference" until they touch it */
export function CfSlider({ kind, value, onChange, lang, disabled }) {
  const v = cfLevel(value), t = T[kind], e = sp(lang), set = (x) => { const n = Number(x); cfLevel(n) && onChange(n); }, w = cfWord(kind, v, lang);
  return a.jsxs("div", { "data-ow": "cf-" + kind, style: { marginTop: 14 }, children: [
    a.jsx("style", { children: CSS }),
    a.jsxs("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }, children: [
      a.jsx("span", { style: { fontSize: 13.5, fontWeight: 700 }, children: t[e ? 1 : 0] }),
      a.jsx("span", { "data-ow": "cf-" + kind + "-word", "aria-hidden": "true", style: { fontSize: 13.5, fontWeight: v ? 800 : 500, opacity: v ? 1 : 0.65, textAlign: "right" }, children: w }) ] }),
    a.jsx("input", { type: "range", min: 1, max: 10, step: 1, value: v || 5, disabled, "data-ow": "cf-" + kind + "-slider", className: "owcf-r" + (v ? "" : " owcf-none"),
      style: { "--g": G[kind], "--c": C[kind](v || 5) }, "aria-label": t[e ? 1 : 0], "aria-valuetext": v ? v + " / 10, " + w : w,
      onChange: (x) => set(x.target.value), onClick: (x) => { v || set(x.currentTarget.value); } }),
    a.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12, minHeight: 22, marginTop: -6 }, children: [
      a.jsx("span", { style: { opacity: 0.7 }, children: t[e ? 3 : 2] }),
      v ? a.jsx("button", { type: "button", disabled, "data-ow": "cf-" + kind + "-clear", onClick: () => onChange(null), className: "ow-tap", style: { background: "none", border: 0, padding: "11px 12px", margin: "-11px 0", fontSize: 12, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }, children: e ? "Quitar" : "Clear" }) : null,
      a.jsx("span", { style: { opacity: 0.7 }, children: t[e ? 5 : 4] }) ] }),
  ] });
}
/* driver: number, meaning, what to do */
export function CfCoach({ kind, value, lang }) {
  const v = cfLevel(value); if (!v) return null;
  return a.jsxs("div", { "data-ow": "cf-coach-" + kind, style: { display: "flex", gap: 12, alignItems: "center", marginTop: 12 }, children: [
    a.jsxs("div", { style: { flex: "0 0 auto", width: 56, height: 56, borderRadius: 16, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", background: "linear-gradient(145deg," + C[kind](v) + ",#14161C 190%)", border: "1px solid rgba(255,255,255,.7)", boxShadow: "0 8px 18px -8px rgba(11,15,26,.5)" }, children: [
      a.jsx("b", { style: { fontSize: 22, lineHeight: 1 }, children: v }), a.jsx("span", { style: { fontSize: 10.5, opacity: 0.9, marginTop: 2 }, children: sp(lang) ? "de 10" : "of 10" }) ] }),
    a.jsxs("div", { style: { minWidth: 0 }, children: [
      a.jsxs("div", { style: { fontSize: 14, fontWeight: 800, lineHeight: 1.25 }, children: [cfTitle(kind, lang), ": ", cfWord(kind, v, lang)] }),
      a.jsx("div", { style: { fontSize: 13, lineHeight: 1.4, opacity: 0.8, marginTop: 2 }, children: cfCoach(kind, v, lang) }) ] }),
  ] });
}
