// Supabase edge function "media-visibility" v5.2 (verify_jwt true), med4, 22 Dec 2026. CANDIDATE, not deployed.
// v5.2 = v5.1 + a file that is also a profile photo, banner, event picture or listing photo is never moved or removed, and a file
// outside the owner's own folder is reported in `external` instead of being silently counted as done.
// Rollback: redeploy v5.1 (index.ts pinned to 98496db35151a3bc8e7b8fc571a9bca860d2e479, core sha256 49a43091...).
import { createClient } from "npm:@supabase/supabase-js@2";
import { doSet, doReconcile, doDelete, json, cors, UUID } from "https://raw.githubusercontent.com/frazier56/oneworld-app/80b23d3b08473bfa4028d19b2ea2056a9a9c9d1a/_candidate/med4-private-links-20261222/server/core.v52.ts";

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
  const action = body?.action ?? "set";
  if (action === "reconcile") return json(await doReconcile(admin, u.user.id, typeof body?.cursor === "string" && UUID.test(body.cursor) ? body.cursor : null));
  const ids: string[] = Array.isArray(body?.ids) ? [...new Set<string>(body.ids.filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x as string)))].slice(0, 100) : [];
  if (!ids.length) return json({ error: "bad_request" }, 400);
  if (action === "delete") return json(await doDelete(admin, u.user.id, ids));
  const vis = body?.visibility;
  if (action !== "set" || !["public", "private", "archived"].includes(vis)) return json({ error: "bad_request" }, 400);
  return json(await doSet(admin, u.user.id, ids, vis));
});
