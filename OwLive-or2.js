/* or2: one shout, "a driver came or went". It carries nothing. Every open list and map asks again, at most once every two seconds, and once more
   six seconds later because the car reaches the map a moment after the driver goes online. The slow polls stay as the safety net. */
import { s as sb } from "./index-DpAwH6VP.js";
const T = "oneride-presence", subs = new Set();
let ch = null, last = 0, tm = 0, tm2 = 0, bye = 0, late = !1, was = !1;
const seen = () => typeof document === "undefined" || document.visibilityState === "visible";
const fire = () => { if (!seen()) { late = !0; return; } late = !1; last = Date.now(); subs.forEach((f) => { try { f(); } catch {} }); };
export const hear = () => {
  if (!tm) tm = setTimeout(() => { tm = 0; fire(); }, Math.max(0, 2000 - (Date.now() - last)) + Math.random() * 300);
  clearTimeout(tm2); tm2 = setTimeout(() => { tm2 = 0; fire(); }, 6000 + Math.random() * 1000);
};
const join = () => {
  if (ch) return;
  try { ch = sb.channel(T).on("broadcast", { event: "changed" }, hear).subscribe((st) => { if (st === "SUBSCRIBED") { was && hear(); was = !0; } }); } catch { ch = null; }
};
try {
  document.addEventListener("visibilitychange", () => { late && seen() && fire(); });
  window.addEventListener("ow-presence-saved", () => { hear(); shout(); });
} catch {}
export function onPresence(f) {
  clearTimeout(bye); subs.add(f); join();
  return () => { subs.delete(f); if (!subs.size) { clearTimeout(bye); clearTimeout(tm2); bye = setTimeout(() => { if (subs.size || !ch) return; const c = ch; ch = null; was = !1; try { sb.removeChannel(c); } catch {} }, 5000); } };
}
/* from the driver's own phone, beside the one the server sends */
export function shout() {
  try { const c = ch || sb.channel(T), own = !ch; Promise.resolve(c.send({ type: "broadcast", event: "changed", payload: {} })).catch(() => {}).then(() => { own && c !== ch && sb.removeChannel(c); }); } catch {}
}
