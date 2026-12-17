// Supabase edge function "media-visibility" v2 (verify_jwt true), deployed 16 Dec 2026 Eastern.
// ezbr_sha256 f143e7c2a9aa79da9b3a06ab200db403eba4a7b14acd7d5752cd5a92508c18ef
import { createClient } from "npm:@supabase/supabase-js@2";

const PUB = "media";
const PRIV = "media-private";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

function objName(u?: string | null): string | null {
  if (!u) return null;
  const m = u.match(/\/storage\/v1\/object\/(?:public|sign)\/media\/([^?#]+)/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

// Idempotent single-object move between buckets. Returns moved | already | missing. Throws on failure.
async function moveOne(sb: any, name: string, src: string, dst: string): Promise<string> {
  const [a, b] = await Promise.all([sb.storage.from(src).exists(name), sb.storage.from(dst).exists(name)]);
  const inSrc = !!a.data, inDst = !!b.data;
  if (inSrc && inDst) {
    const { error } = await sb.storage.from(src).remove([name]);
    if (error) throw new Error("cleanup_failed:" + error.message);
    return "already";
  }
  if (!inSrc && inDst) return "already";
  if (!inSrc && !inDst) return "missing";
  const { error } = await sb.storage.from(src).move(name, name, { destinationBucket: dst });
  if (error) throw new Error("move_failed:" + error.message);
  const c = await sb.storage.from(dst).exists(name);
  if (!c.data) throw new Error("move_unverified");
  return "moved";
}

async function handle(admin: any, userId: string, ids: string[], visibility: string) {
  const updated: string[] = [];
  const failed: { id: string; reason: string }[] = [];
  const { data: posts, error: pe } = await admin
    .from("media_posts").select("id,user_id,media_url,thumbnail_url,visibility").in("id", ids);
  if (pe) return { updated, failed: ids.map((id) => ({ id, reason: "read_failed" })) };
  const owned = new Map<string, any>();
  for (const p of posts ?? []) if (p.user_id === userId) owned.set(p.id, p);
  for (const id of ids) if (!owned.has(id)) failed.push({ id, reason: "not_found" });
  const hide = visibility !== "public";
  const src = hide ? PUB : PRIV, dst = hide ? PRIV : PUB;
  for (const [id, p] of owned) {
    const moved: string[] = [];
    try {
      const { data: items, error: ie } = await admin.from("media_post_items").select("media_url,thumbnail_url").eq("post_id", id);
      if (ie) throw new Error("items_read_failed");
      const names = new Set<string>();
      for (const u of [p.media_url, p.thumbnail_url, ...(items ?? []).flatMap((i: any) => [i.media_url, i.thumbnail_url])]) {
        const n = objName(u);
        if (n && n.split("/")[0] === userId) names.add(n);
      }
      for (const n of names) {
        const r = await moveOne(admin, n, src, dst);
        if (r === "moved") moved.push(n);
      }
      const { data: up, error: ue } = await admin.from("media_posts").update({ visibility }).eq("id", id).eq("user_id", userId).select("id");
      if (ue || !up || up.length !== 1) throw new Error("flag_failed");
      updated.push(id);
    } catch (e) {
      for (const n of moved) { try { await moveOne(admin, n, dst, src); } catch (_) { /* best effort rollback */ } }
      failed.push({ id, reason: String((e as Error).message || e).slice(0, 80) });
    }
  }
  return { updated, failed };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: u, error: ue } = await admin.auth.getUser(jwt);
  if (ue || !u?.user) return json({ error: "unauthorized" }, 401);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const ids: string[] = Array.isArray(body?.ids) ? [...new Set<string>(body.ids.filter((x: unknown) => typeof x === "string"))].slice(0, 100) : [];
  const vis = body?.visibility;
  if (!ids.length || !["public", "private", "archived"].includes(vis)) return json({ error: "bad_request" }, 400);
  return json(await handle(admin, u.user.id, ids, vis));
});
