/* nav2 (Lee, 24 Dec 2026 11:39): which directions this driver wants: Waze (until they choose), Google Maps or the map inside OneRide.
   Kept on the phone and, when there is a connection, with the account. */
import { a as R, j as t, W as tr, s as SB } from "./index-DpAwH6VP.js";
export const NAV_NAME = { waze: "Waze", maps: "Google Maps", oneride: "OneRide" };
export const navKind = (v) => { v = String(v == null ? "" : v).toLowerCase(); return v === "waze" || v === "oneride" ? v : v === "maps" || v === "google" || v === "google_maps" ? "maps" : null; };
const K = "ow_nav_pref_v1_", EV = "ow-nav-pref";
const read = (u) => { try { const j = JSON.parse(localStorage.getItem(K + u) || "null"), k = navKind(j && j.k); return k ? { k, t: +j.t || 0, s: j.s ? 1 : 0 } : null; } catch { return null; } };
const write = (u, o) => { try { localStorage.setItem(K + u, JSON.stringify(o)); } catch {} try { window.dispatchEvent(new Event(EV)); } catch {} };
const push = (u, o) => Promise.resolve(SB.from("ride_nav_prefs").upsert({ user_id: u, nav_app: o.k }, { onConflict: "user_id" })).then((r) => { const l = read(u); if (r && !r.error && l && l.t === o.t && l.k === o.k && !l.s) write(u, { ...l, s: 1 }); }, () => {});
export function useNavPref(uid) {
  const [v, set] = R.useState(() => (uid ? read(uid) : null));
  R.useEffect(() => {
    if (!uid) return void set(null);
    let live = !0; const f = () => live && set(read(uid)), sync = () => { const l = read(uid); if (l && !l.s) return void push(uid, l); Promise.resolve(SB.from("ride_nav_prefs").select("nav_app").eq("user_id", uid).maybeSingle()).then((r) => { const k = r && !r.error && r.data ? navKind(r.data.nav_app) : null, n = read(uid); if (live && k && (!n || n.s) && (!n || n.k !== k)) write(uid, { k, t: Date.now(), s: 1 }); }, () => {}); };
    f(); sync(); window.addEventListener(EV, f); window.addEventListener("storage", f); window.addEventListener("online", sync);
    return () => { live = !1; window.removeEventListener(EV, f); window.removeEventListener("storage", f); window.removeEventListener("online", sync); };
  }, [uid]);
  const choose = R.useCallback((x) => { const k = navKind(x); if (!uid || !k) return; const o = { k, t: Date.now(), s: 0 }; write(uid, o); push(uid, o); }, [uid]);
  return { k: v ? v.k : "waze", choose };
}
export function NavPrefCard({ lang: l, uid }) {
  const p = useNavPref(uid), T = (a, b) => tr(l, a, b);
  return t.jsxs("section", { "data-ow": "nav-pref", className: "card mt-4 !p-4", children: [
    t.jsx("p", { id: "ow-navpref", style: { fontSize: 16, fontWeight: 800 }, children: T("Directions", "Indicaciones") }),
    t.jsx("div", { role: "radiogroup", "aria-labelledby": "ow-navpref", style: { display: "grid", gridTemplateColumns: "1fr 1.35fr 1fr", gap: 4, marginTop: 10, padding: 4, borderRadius: 18, background: "rgba(128,128,128,.16)" }, children: ["waze", "maps", "oneride"].map((k) => { const on = p.k === k; return t.jsx("button", { type: "button", role: "radio", "aria-checked": on, "data-ow": "nav-pref-" + k, onClick: () => p.choose(k), style: { minHeight: 48, padding: "0 4px", border: 0, borderRadius: 15, fontSize: 14.5, fontWeight: 800, whiteSpace: "nowrap", color: on ? "#fff" : "inherit", background: on ? "linear-gradient(140deg,#0B5F58,#12A594)" : "transparent", boxShadow: on ? "0 4px 12px rgba(8,60,56,.35)" : "none" }, children: NAV_NAME[k] }, k); }) }),
    t.jsx("p", { style: { marginTop: 10, fontSize: 14, lineHeight: 1.35, opacity: 0.78 }, children: p.k === "oneride" ? T("Directions stay inside OneRide.", "Las indicaciones quedan dentro de OneRide.") : T("{n} opens by itself when you go to the pickup and when the ride starts.", "{n} se abre solo cuando va a la recogida y cuando empieza el viaje.").replace("{n}", NAV_NAME[p.k]) }),
  ] });
}
