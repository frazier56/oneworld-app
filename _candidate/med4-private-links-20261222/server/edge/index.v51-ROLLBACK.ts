// Supabase edge function "media-visibility" v5.1 (verify_jwt true), med1, 22 Dec 2026.
// v5.1 = v5 + the small grid copy ("name-t.ext") follows its photo on hide, unhide, sweep, heal and delete.
// The logic lives in core.ts, pinned by commit in frazier56/oneworld-app (bundled at deploy time).
// Full single-file source and the v5 rollback are in the same folder of branch candidate/med1-media-visibility-20261222.
import { createClient } from "npm:@supabase/supabase-js@2";
import { doSet, doReconcile, doDelete, json, cors, UUID } from "https://raw.githubusercontent.com/frazier56/oneworld-app/98496db35151a3bc8e7b8fc571a9bca860d2e479/_candidate/med1-media-visibility-20261222/core.ts";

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
