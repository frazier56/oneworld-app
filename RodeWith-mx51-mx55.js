/* mx51 (Lee, 26 Dec 2026): a driver you have ridden with carries a small history mark that opens your rides together. One call for the whole list, kept five minutes. */
import { a as R, u as useAuth, j as t, W as tr, L as Link, y as path, s as SB } from "./index-DpAwH6VP.js";
const C = { u: "", at: 0, p: null, m: null };
export function owRode(uid) {
  if (!uid) return Promise.resolve(null);
  if (C.u === uid && C.p && Date.now() - C.at < 3e5) return C.p;
  C.u = uid; C.at = Date.now(); C.m = null;
  const p = Promise.resolve(SB.rpc("ride_my_driver_counts")).then((r) => { const m = r && !r.error && r.data && typeof r.data === "object" ? new Map(Object.entries(r.data).map(([k, v]) => [k, Number(v) || 0])) : null; if (C.p === p) { C.m = m; if (!m) C.at = Date.now() - 24e4; } return m; }, () => { if (C.p === p) C.at = Date.now() - 24e4; return null; });
  return (C.p = p);
}
/* mx55 (Max, 26 Dec, 5:26 a.m.): what is shown carries the account and the driver it was read for. Another account, another driver or nobody signed in shows nothing until its own answer is here. */
export function useRode(id) { const { userId: u } = useAuth(), key = (u || "") + "|" + id, [v, s] = R.useState(null); R.useEffect(() => { let live = !0; if (!u) { C.u = ""; C.p = null; C.m = null; s(null); return; } owRode(u).then((m) => live && s({ k: key, n: (m && m.get(id)) || 0 })); return () => { live = !1; }; }, [u, id]); if (!u) return 0; return v && v.k === key ? v.n : (C.u === u && C.m && C.m.get(id)) || 0; }
const Clock = () => t.jsx("svg", { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: { flex: "none" }, children: t.jsx("path", { d: "M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5M12 7v5l3.500 2" }) });
const words = (l, n) => (n === 1 ? tr(l, "1 ride with you", "1 viaje con usted") : tr(l, n + " rides with you", n + " viajes con usted"));
export function OwRode({ id, lang }) { const n = useRode(id); return n ? t.jsxs("span", { "data-ow": "driver-rode", className: "text-teal-deep dark:text-teal", style: { display: "flex", alignItems: "center", gap: 5, marginTop: 2, fontSize: 13.5, fontWeight: 700, lineHeight: 1.35 }, children: [t.jsx(Clock, {}), words(lang, n)] }) : null; }
export function OwRodeRow({ id, lang, onClick }) { const n = useRode(id); return n ? t.jsxs(Link, { to: path("oneride", "/history?driver=" + id), onClick, "data-ow": "driver-rode-open", className: "ow-tap flex items-center justify-between gap-3 text-[13.5px]", style: { minHeight: 46, padding: "4px 20px", color: "inherit", fontWeight: 700 }, children: [t.jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: 7 }, children: [t.jsx(Clock, {}), words(lang, n)] }), t.jsx("span", { style: { textDecoration: "underline", textUnderlineOffset: 4 }, children: tr(lang, "See them", "Verlos") })] }) : null; }
