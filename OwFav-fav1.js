/* fav1 (Lee, 23 Dec 2026): favorite drivers. Kept in saved_items (item_type ride_driver), private to the member.
   One store for the whole page, so the list, the passport and the driver page always agree. */
import { a as R, j as x, s as sb, W as tr, u as useAuth } from "./index-DpAwH6VP.js";
const T = "ride_driver", S = { uid: null, st: "idle", set: new Set(), subs: new Set(), busy: new Set() };
const say = () => S.subs.forEach((f) => f());
const late = (p) => Promise.race([Promise.resolve(p), new Promise((z) => setTimeout(() => z({ error: { code: "timeout" } }), 8e3))]);
const load = async (uid) => {
  const same = S.uid === uid && S.st === "ok"; S.uid = uid; if (!same) { S.st = "load"; S.set = new Set(); } say();
  let r; try { r = await late(sb.from("saved_items").select("item_id").eq("user_id", uid).eq("item_type", T).limit(500)); } catch { r = { error: 1 }; }
  if (S.uid !== uid) return;
  if (r && !r.error && Array.isArray(r.data)) { S.set = new Set(r.data.map((q) => q.item_id)); S.st = "ok"; } else if (!same) S.st = "err";
  say();
};
const toggle = async (id) => {
  const uid = S.uid; if (!uid || S.st !== "ok" || S.busy.has(id)) return null;
  const on = !S.set.has(id), put = (v) => { const n = new Set(S.set); v ? n.add(id) : n.delete(id); S.set = n; };
  S.busy.add(id); put(on); say();
  let r; try { r = await late(on ? sb.from("saved_items").upsert({ user_id: uid, item_type: T, item_id: id }, { onConflict: "user_id,item_type,item_id", ignoreDuplicates: !0 }) : sb.from("saved_items").delete().eq("user_id", uid).eq("item_type", T).eq("item_id", id)); } catch { r = { error: 1 }; }
  S.busy.delete(id);
  if (S.uid !== uid) return null;
  if (!r || r.error) { put(!on); say(); return !1; }
  say(); return !0;
};
/** the map card saves on the server by its own key; refresh the shared list after it */
export const owFavReload = () => { S.uid && load(S.uid); };
export function useFavs() {
  const { userId } = useAuth(), [, bump] = R.useState(0);
  R.useEffect(() => { const f = () => bump((n) => n + 1); S.subs.add(f); if (userId && (S.uid !== userId || S.st === "err" || S.st === "idle")) load(userId); if (!userId && S.uid) { S.uid = null; S.st = "idle"; S.set = new Set(); say(); } return () => { S.subs.delete(f); }; }, [userId]);
  return { ok: !!userId && S.uid === userId && S.st === "ok", set: userId && S.uid === userId ? S.set : new Set() };
}
export const Heart = ({ on, size = 18 }) => x.jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": !0, fill: on ? "#E11D48" : "none", stroke: on ? "#E11D48" : "currentColor", strokeWidth: 2.1, strokeLinejoin: "round", style: { flex: "0 0 auto" }, children: x.jsx("path", { d: "M12 20.5s-7.600-4.700-9.300-9C1.300 8 3.300 4.800 6.700 4.800c2.200 0 3.900 1.200 5.300 3.100 1.400-1.900 3.100-3.100 5.300-3.100 3.400 0 5.400 3.200 4 6.700-1.700 4.300-9.300 9-9.300 9z" }) });
/** "Add to favorites" row: passport sheet and driver page */
export function FavButton({ id, lang, style }) {
  const f = useFavs(), [bad, setBad] = R.useState(!1), on = f.set.has(id);
  if (!f.ok || !id) return null;
  return x.jsxs("div", { style, children: [
    x.jsxs("button", { type: "button", "data-ow": "fav-toggle", "aria-pressed": on, onClick: async () => { setBad(!1); (await toggle(id)) === !1 && setBad(!0); }, className: "ow-tap", style: { display: "flex", width: "100%", minHeight: 44, alignItems: "center", justifyContent: "center", gap: 8, border: 0, borderRadius: 999, background: "rgba(128,134,146,.16)", color: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }, children: [x.jsx(Heart, { on }), on ? tr(lang, "In your favorites", "En sus favoritos") : tr(lang, "Add to favorites", "Agregar a favoritos")] }),
    bad ? x.jsx("p", { role: "alert", "data-ow": "fav-err", style: { margin: "6px 0 0", fontSize: 12.5, fontWeight: 600, color: "#dc2626", textAlign: "center" }, children: tr(lang, "Not saved. Try again.", "No se guardó. Intente de nuevo.") }) : null] });
}
