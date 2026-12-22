// Supabase edge function "media-visibility" v5.3 (verify_jwt true), med4b, 22 Dec 2026. CANDIDATE, not deployed.
// v5.3 = v5.1 + a file used anywhere else (another post, chat, job, event, listing, profile photo...) is never moved or removed, the answer
// names those places, and a file outside the owner's own folder is reported in `external`. New read-only action "status".
// NEEDS the database lookup first: 20261222_med4b_media_file_uses.sql. Without it nothing moves and every hide answers "pending".
// Rollback: redeploy v5.1 (index.ts pinned to 98496db35151a3bc8e7b8fc571a9bca860d2e479, core sha256 49a43091...).
import { createClient } from "npm:@supabase/supabase-js@2";
import { doStatus, doSet, doReconcile, doDelete, json, cors, UUID } from "https://raw.githubusercontent.com/frazier56/oneworld-app/8297cf28433f52f29744395bad9198259277981a/_candidate/med4b-20261222/server/core.v53.ts";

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
  if (action === "status") return json(await doStatus(admin, u.user.id, ids));
  const vis = body?.visibility;
  if (action !== "set" || !["public", "private", "archived"].includes(vis)) return json({ error: "bad_request" }, 400);
  return json(await doSet(admin, u.user.id, ids, vis));
});
