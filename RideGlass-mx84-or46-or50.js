/* mx84 (Lee, 27 Dec 2026, 1:11 p.m.): one glass look for the OneRide first pages.
   SideSwitch: Ride | Drive floats on the map just under the header, on BOTH sides, so it always goes both ways.
   GlassIcon: one glass tile per button (no gray box around a green box); the car is the footer's car. */
import { j as t, W as tr, X as useNav, y as path, ey as useMode } from "./index-DpAwH6VP.js";
const P = {
  search: ["M10.8 4.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2Z", "M20.2 20.2l-4.6-4.6"],
  car: ["", "M7.6 7.5h8.2c.5 0 .9.2 1.2.6l2.3 3 2.3.5c.8.2 1.4.9 1.4 1.7V16M12.4 16h4.4M21.2 16h.8M8 16.2a2.2 2.2 0 0 0 4.4 0M16.8 16.2a2.2 2.2 0 0 0 4.4 0M1 9.5h3.4M1.8 12h2.6M2.6 14.5h1.8"],
  cast: ["M12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z", "M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"],
  sort: ["", "M4.5 7h15M7.5 12h9M10.5 17h3"],
  gift: ["M4.5 12h15v8h-15z", "M3.5 8h17v4h-17zM12 8v12M12 8S10.5 3.6 8.2 4.4 8.8 8 12 8zM12 8s1.5-4.4 3.8-3.6S15.2 8 12 8z"],
  gear: ["M16 5.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM8 13.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z", "M4 8h9.6M18.4 8H20M4 16h1.6M10.4 16H20"],
  bus: ["M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V11H5z", "M5 11v6h14v-6M8 17v2M16 17v2M8.4 14h.1M15.6 14h.1"],
  hist: ["M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z", "M12 8v4.2l2.8 1.8"],
};
/* four neighbours on the teal scale, dark side first, so white lines always read */
const G = { a: ["#0B6B63", "#1FB8A6"], b: ["#0A5F6E", "#22A7BC"], c: ["#0C6A4E", "#2BB785"], d: ["#1F5A74", "#4497B6"] };
export function GlassIcon({ n, g = "a", s = 56, ink }) {
  const c = G[g], p = P[n];
  /* or46 (Lee, 27 Dec 4:03 p.m.): the four main buttons are black; the colour is the outline; the shadow stays so they stand off the page */
  if (ink) return t.jsx("span", { "aria-hidden": !0, "data-ow": "glass-icon", "data-ink": "1", style: { width: s, height: s, flex: "none", borderRadius: Math.round(s * 0.36), display: "grid", placeItems: "center", color: "#fff", border: "2.5px solid transparent",
    background: "linear-gradient(160deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,.03) 40%,rgba(255,255,255,0) 58%) padding-box,linear-gradient(180deg,#1C1C1F,#050506) padding-box,linear-gradient(135deg," + c[1] + "," + c[0] + ") border-box",
    boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.28),inset 0 -3px 0 rgba(0,0,0,.6)" }, children:
    t.jsxs("svg", { width: Math.round(s * 0.5), height: Math.round(s * 0.5), viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", children: [p[0] ? t.jsx("path", { d: p[0], fill: "currentColor", fillOpacity: 0.26 }) : null, t.jsx("path", { d: p[1] })] }) });
  return t.jsx("span", { "aria-hidden": !0, "data-ow": "glass-icon", style: { width: s, height: s, flex: "none", borderRadius: Math.round(s * 0.36), display: "grid", placeItems: "center", color: "#fff",
    background: "linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 42%,rgba(255,255,255,0) 60%),linear-gradient(135deg," + c[0] + "," + c[1] + ")",
    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.34),inset 0 1.5px 0 rgba(255,255,255,.5),0 10px 20px -8px " + c[0] + "B3" }, children:
    t.jsxs("svg", { width: Math.round(s * 0.5), height: Math.round(s * 0.5), viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", children: [p[0] ? t.jsx("path", { d: p[0], fill: "currentColor", fillOpacity: 0.26 }) : null, t.jsx("path", { d: p[1] })] }) });
}
export const GLASS_CSS = `
.ow-gl{background:linear-gradient(135deg,rgba(20,184,166,.17),rgba(20,184,166,.03) 58%),rgba(255,255,255,.86);border:1px solid rgba(255,255,255,.95);box-shadow:0 12px 26px -16px rgba(20,40,40,.4),inset 0 1px 0 #fff;border-radius:22px}
.dark .ow-gl{background:linear-gradient(135deg,rgba(45,212,191,.2),rgba(45,212,191,.03) 58%),rgba(255,255,255,.065);border-color:rgba(255,255,255,.13);box-shadow:0 14px 28px -18px #000,inset 0 1px 0 rgba(255,255,255,.1)}
.ow-side{position:fixed;z-index:20;left:50%;transform:translateX(-50%);top:calc(88px + env(safe-area-inset-top,0px));display:grid;grid-template-columns:1fr 1fr;gap:2px;padding:4px;width:min(236px,72vw);border-radius:999px;background:rgba(255,255,255,.86);border:1px solid rgba(255,255,255,.95);box-shadow:0 10px 26px -10px rgba(15,25,30,.42);-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);color:#1B1714}
.ow-side[data-flat="1"]{position:static;transform:none;margin:0 auto 12px}
.dark .ow-side{background:rgba(22,24,30,.84);border-color:rgba(255,255,255,.17);color:#F4F4F2}
.ow-side>*{display:grid;place-items:center;min-height:44px;border:0;border-radius:999px;background:none;color:inherit;font-size:15px;font-weight:700;line-height:1.1;padding:0 8px}
.ow-side>[aria-current]{font-weight:800;color:#fff;background:linear-gradient(160deg,rgba(255,255,255,.28),rgba(255,255,255,0) 55%),linear-gradient(135deg,#0B6B63,#149386);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28),0 5px 12px -5px rgba(11,107,99,.75)}`;
export function SideSwitch({ lang, side, uid, flat }) {
  const nav = useNav(), [, setMode] = useMode(), T = (a, b) => tr(lang, a, b);
  const go = (m) => { setMode(m); try { uid && localStorage.setItem("oneride-side:" + uid, m); } catch {} nav(path("oneride", m === "driver" ? "/vehicle" : "/rider")); };
  const One = (m, a, ow) => side === m ? t.jsx("span", { "aria-current": "true", "data-ow": ow, children: a }) : t.jsx("button", { type: "button", "data-ow": ow, className: "ow-tap", onClick: () => go(m), children: a });
  return t.jsxs(t.Fragment, { children: [t.jsx("style", { children: GLASS_CSS }), t.jsxs("div", { "data-ow": "rh-side", "data-side": side, "data-flat": flat ? "1" : void 0, role: "group", "aria-label": T("Ride or drive", "Viajar o conducir"), className: "ow-side", children: [One("rider", T("Ride", "Viajar"), "rh-side-ride"), One("driver", T("Drive", "Conducir"), "rh-side-drive")] })] });
}
