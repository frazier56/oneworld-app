// Supabase edge function "media-visibility" v4 (verify_jwt true).
// Actions: set (visibility change), reconcile (finish journaled work + sweep hidden rows), delete (owner-authorized delete).
// Rules: every confirmed mutation is journaled BEFORE verification; absence is accepted only when a listing call succeeds
// and does not contain the object; a hidden row's objects are never left public; an unhide keeps the row hidden until the
// objects are verified public; hide stays "pending" until the retired public URL is CONFIRMED denied (400/403/404);
// 5xx/429/network = inconclusive = still pending. The ROW step is journaled (progress.$row) and every recovery decision
// follows the row's ACTUAL state, read back: a hide whose flag never landed is aborted (never moves files private under a
// public row), an unhide whose row went public is forward-completed (never moves files private under a public row).
// Shared-object checks compare canonical object keys and fail closed (the delete is aborted) when references cannot be read completely.
import { createClient } from "npm:@supabase/supabase-js@2";

const PUB = "media";
const PRIV = "media-private";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "private, no-store" } });

export function objName(u?: string | null): string | null {
  if (!u) return null;
  const m = u.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/(?:media|media-private)\/([^?#]+)/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}
const isExternal = (u?: string | null) => !!u && !/\/storage\/v1\/object\/(?:public|sign|authenticated)\/(?:media|media-private)\//.test(u);

// Presence: true/false only when the provider answered; any error THROWS (never read as absence).
export async function present(sb: any, bucket: string, name: string): Promise<boolean> {
  const i = name.lastIndexOf("/");
  const dir = i < 0 ? "" : name.slice(0, i), base = name.slice(i + 1);
  const { data, error } = await sb.storage.from(bucket).list(dir, { limit: 100, search: base });
  if (error || !Array.isArray(data)) throw new Error("meta_error:" + String(error?.message ?? "no_data").slice(0, 60));
  return data.some((o: any) => o.name === base);
}

type Progress = Record<string, string>;
type Job = { id?: string; user_id: string; post_id: string; target: string; names: string[]; progress: Progress; state: string; attempts: number; last_error?: string | null; visibility?: string | null };

async function jsave(admin: any, job: Job) {
  const row = { user_id: job.user_id, post_id: job.post_id, target: job.target, names: job.names, progress: job.progress, state: job.state, attempts: job.attempts, last_error: job.last_error ?? null, visibility: job.visibility ?? null, updated_at: new Date().toISOString() };
  if (job.id) {
    const { error } = await admin.from("media_visibility_journal").update(row).eq("id", job.id);
    if (error) throw new Error("journal_failed");
  } else {
    const { data, error } = await admin.from("media_visibility_journal").insert(row).select("id").single();
    if (error || !data) throw new Error("journal_failed");
    job.id = data.id;
  }
}

// Idempotent: ensure `name` lives in dst (and not src). Journals before and right after each mutation.
async function ensureAt(admin: any, job: Job, name: string, src: string, dst: string): Promise<void> {
  const [a, b] = [await present(admin, src, name), await present(admin, dst, name)];
  if (!a && !b) { job.progress[name] = "missing"; return; }
  if (!a && b) { job.progress[name] = "verified"; return; }
  job.progress[name] = "moving"; await jsave(admin, job);          // journal BEFORE the mutation
  if (a && b) {                                                        // duplicate: dst already holds a copy; drop src only after dst is confirmed present
    const { error } = await admin.storage.from(src).remove([name]);
    if (error) throw new Error("cleanup_failed:" + String(error.message).slice(0, 50));
    job.progress[name] = "src_removed"; await jsave(admin, job);       // journal the confirmed mutation BEFORE verifying
  } else {
    const { error } = await admin.storage.from(src).move(name, name, { destinationBucket: dst });
    if (error) throw new Error("move_failed:" + String(error.message).slice(0, 50));
    job.progress[name] = "moved"; await jsave(admin, job);             // journal BEFORE verification
  }
  if (!(await present(admin, dst, name)) || (await present(admin, src, name))) throw new Error("move_unverified");
  job.progress[name] = "verified"; await jsave(admin, job);
}

type Legacy = "denied" | "serving" | "unknown";
async function legacyCheck(name: string): Promise<Legacy> {
  const url = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/${PUB}/${name.split("/").map(encodeURIComponent).join("/")}`;
  try {
    const r = await fetch(url, { method: "HEAD", headers: { "Cache-Control": "no-cache" } });
    if (r.status === 200 || r.status === 206 || r.status === 304) return "serving";
    if (r.status === 400 || r.status === 403 || r.status === 404) return "denied"; // storage answers 400/404 for an absent/private object
    return "unknown"; // 5xx, 429, anything else: cannot conclude
  } catch { return "unknown"; }
}

type RowVis = "public" | "hidden" | "missing";
// Actual row state. Errors THROW (never read as a state).
async function readRow(admin: any, job: Job): Promise<RowVis> {
  const { data, error } = await admin.from("media_posts").select("id,visibility").eq("id", job.post_id).eq("user_id", job.user_id);
  if (error || !Array.isArray(data)) throw new Error("row_read_failed");
  if (!data.length) return "missing";
  return data[0].visibility === "public" ? "public" : "hidden";
}
async function closeJob(admin: any, job: Job, state: string, why: string) {
  job.state = state; job.last_error = why;
  try { await jsave(admin, job); } catch (_) { /* nothing safe left to do */ }
}

// Drive one journal job to its target. Never throws: "done" | "pending" | "aborted" (the row no longer wants this job).
async function settle(admin: any, job: Job): Promise<"done" | "pending" | "aborted"> {
  job.attempts++;
  let phase = "read";
  try {
    const rv = await readRow(admin, job);
    if (rv === "missing") { await closeJob(admin, job, "aborted", "row_missing"); return "aborted"; }
    if (job.target === "public") {
      phase = "files";
      for (const n of job.names) await ensureAt(admin, job, n, PRIV, PUB);
      if (rv === "hidden") {
        phase = "row";
        job.progress.$row = "writing"; await jsave(admin, job);                       // journal BEFORE the row write
        const { data: up, error: ue } = await admin.from("media_posts").update({ visibility: "public" }).eq("id", job.post_id).eq("user_id", job.user_id).select("id");
        if (ue || !up || up.length !== 1) { if ((await readRow(admin, job)) !== "public") throw new Error("flag_failed"); }
        else if ((await readRow(admin, job)) !== "public") throw new Error("flag_unverified");
        phase = "after_row";                                                          // the row IS public from here on: only forward
      }
      job.progress.$row = "public"; job.state = "done"; job.last_error = null; await jsave(admin, job); return "done";
    }
    // target private: only valid while the row is actually hidden
    if (rv === "public") { await closeJob(admin, job, "aborted", "row_public_hide_not_applied"); return "aborted"; }
    phase = "files";
    for (const n of job.names) await ensureAt(admin, job, n, PUB, PRIV);
    let unknown = false;
    for (const n of job.names) {
      if (job.progress[n] === "missing") continue;
      const l = await legacyCheck(n);
      if (l === "serving") { job.state = "retiring"; job.last_error = "legacy_url_still_serving"; await jsave(admin, job); return "pending"; }
      if (l === "unknown") unknown = true;
    }
    if (unknown) { job.state = "retiring"; job.last_error = "legacy_check_inconclusive"; await jsave(admin, job); return "pending"; }
    job.state = "done"; job.last_error = null; await jsave(admin, job); return "done";
  } catch (e) {
    job.last_error = String((e as Error).message || e).slice(0, 80);
    if (job.target === "public") {
      // unhide failed somewhere. Decide from the row's ACTUAL state, never from where the code was.
      let rv: RowVis | null = null;
      try { rv = await readRow(admin, job); } catch (_) { rv = null; }
      if (rv === "public") { job.state = "pending"; try { await jsave(admin, job); } catch (_) { /* reconcile re-reads the row and forward-completes */ } return "pending"; }
      if (rv === null) { job.state = "pending"; try { await jsave(admin, job); } catch (_) { /* row unknown: mutate nothing; reconcile re-reads */ } return "pending"; }
      // row hidden (or gone): keep the media unpublished and put anything we published back into the private bucket
      job.target = "private"; job.state = "rollback_pending";
      try { await jsave(admin, job); } catch (_) { /* journal unavailable: row stays hidden */ }
      try {
        for (const n of job.names) if (job.progress[n] !== "missing") await ensureAt(admin, job, n, PUB, PRIV);
        job.state = "pending"; await jsave(admin, job);
      } catch (_) { /* rollback_pending persisted; reconcile retries and re-checks the row first */ }
    } else {
      job.state = "pending";
      try { await jsave(admin, job); } catch (_) { /* hidden row; reconcile sweep finds public objects of hidden rows */ }
    }
    return "pending";
  }
}

function namesOf(userId: string, p: any, items: any[]): { names: string[]; external: boolean } {
  const names = new Set<string>(); let external = false;
  for (const u of [p.media_url, p.thumbnail_url, ...items.flatMap((i: any) => [i.media_url, i.thumbnail_url])]) {
    if (!u) continue;
    const n = objName(u);
    if (n && n.split("/")[0] === userId) names.add(n); else if (isExternal(u)) external = true;
  }
  return { names: [...names], external };
}

async function loadOwned(admin: any, userId: string, ids: string[]) {
  const { data: posts, error } = await admin.from("media_posts").select("id,user_id,media_url,thumbnail_url,visibility").in("id", ids);
  if (error) return null;
  const owned = new Map<string, any>();
  for (const p of posts ?? []) if (p.user_id === userId) owned.set(p.id, p);
  return owned;
}
async function itemsOf(admin: any, id: string) {
  const { data, error } = await admin.from("media_post_items").select("media_url,thumbnail_url").eq("post_id", id);
  if (error) throw new Error("items_read_failed");
  return data ?? [];
}

async function doSet(admin: any, userId: string, ids: string[], visibility: string) {
  const updated: string[] = [], pending: { id: string; reason: string }[] = [], failed: { id: string; reason: string }[] = [], external: string[] = [];
  const owned = await loadOwned(admin, userId, ids);
  if (!owned) return { updated, pending, failed: ids.map((id) => ({ id, reason: "read_failed" })), external };
  for (const id of ids) if (!owned.has(id)) failed.push({ id, reason: "not_found" });
  const hide = visibility !== "public";
  for (const [id, p] of owned) {
    try {
      const { names, external: ext } = namesOf(userId, p, await itemsOf(admin, id));
      if (ext) external.push(id);
      // supersede any unfinished job for this post
      await admin.from("media_visibility_journal").update({ state: "superseded" }).eq("post_id", id).neq("state", "done").neq("state", "superseded");
      const job: Job = { user_id: userId, post_id: id, target: hide ? "private" : "public", names, progress: {}, state: "pending", attempts: 0, visibility };
      await jsave(admin, job); // durable intent BEFORE the first storage mutation
      if (hide) {
        job.progress.$row = "writing"; await jsave(admin, job);                      // journal the row step BEFORE the row write
        const { data: up, error: ue } = await admin.from("media_posts").update({ visibility }).eq("id", id).eq("user_id", userId).select("id");
        if (ue || !up || up.length !== 1) {
          let rv: RowVis | null = null;
          try { rv = await readRow(admin, job); } catch (_) { rv = null; }
          if (rv === null) { job.state = "pending"; job.last_error = "row_unverified"; try { await jsave(admin, job); } catch (_) { /* reconcile re-reads the row */ } pending.push({ id, reason: "row_unverified" }); continue; }
          if (rv !== "hidden") { await closeJob(admin, job, "aborted", "flag_failed"); failed.push({ id, reason: "flag_failed" }); continue; }
        }
        job.progress.$row = "hidden";                                                  // verified (write ack or read-back); persisted with the next journal save
      }
      const r = await settle(admin, job);
      if (r === "done") updated.push(id); else if (r === "aborted") failed.push({ id, reason: job.last_error ?? "aborted" }); else pending.push({ id, reason: job.last_error ?? "pending" });
    } catch (e) { failed.push({ id, reason: String((e as Error).message || e).slice(0, 80) }); }
  }
  return { updated, pending, failed, external };
}

async function doReconcile(admin: any, userId: string) {
  const done: string[] = [], pending: string[] = [];
  // 1) finish journaled work
  const { data: jobs } = await admin.from("media_visibility_journal").select("*").eq("user_id", userId).in("state", ["pending", "retiring", "rollback_pending", "failed"]).limit(50);
  for (const j of jobs ?? []) {
    const job: Job = { id: j.id, user_id: j.user_id, post_id: j.post_id, target: j.target, names: j.names ?? [], progress: j.progress ?? {}, state: j.state, attempts: j.attempts ?? 0, visibility: j.visibility };
    if (job.target === "delete") { (await settleDelete(admin, job)) === "done" ? done.push(job.post_id) : pending.push(job.post_id); continue; }
    const sr = await settle(admin, job); if (sr === "done") done.push(job.post_id); else if (sr === "pending") pending.push(job.post_id);
  }
  // 2) sweep: this owner's hidden rows that still have public objects and no open job (hidden before this build)
  const { data: hidden } = await admin.from("media_posts").select("id,user_id,media_url,thumbnail_url,visibility").eq("user_id", userId).neq("visibility", "public").limit(200);
  for (const p of hidden ?? []) {
    const { data: open } = await admin.from("media_visibility_journal").select("id").eq("post_id", p.id).in("state", ["pending", "retiring", "rollback_pending", "failed"]).limit(1);
    if (open && open.length) continue;
    try {
      const { names } = namesOf(userId, p, await itemsOf(admin, p.id));
      let exposed = false; for (const n of names) if (await present(admin, PUB, n)) exposed = true;
      if (!exposed) continue;
      const job: Job = { user_id: userId, post_id: p.id, target: "private", names, progress: {}, state: "pending", attempts: 0, visibility: p.visibility };
      await jsave(admin, job);
      const sr = await settle(admin, job); if (sr === "done") done.push(p.id); else if (sr === "pending") pending.push(p.id);
    } catch (_) { pending.push(p.id); }
  }
  return { done, pending };
}

// Owner-authorized delete. Objects removed from BOTH buckets by canonical key; shared objects (still referenced elsewhere) are kept.
async function settleDelete(admin: any, job: Job): Promise<"done" | "pending"> {
  job.attempts++;
  try {
    for (const n of job.names) {
      for (const b of [PUB, PRIV]) {
        if (await present(admin, b, n)) {
          job.progress[n] = "removing"; await jsave(admin, job);
          const { error } = await admin.storage.from(b).remove([n]);
          if (error) throw new Error("cleanup_failed:" + String(error.message).slice(0, 50));
          job.progress[n] = "removed"; await jsave(admin, job);
          if (await present(admin, b, n)) throw new Error("cleanup_unverified");
        }
      }
      job.progress[n] = "gone";
    }
    job.state = "done"; job.last_error = null; await jsave(admin, job); return "done";
  } catch (e) {
    job.last_error = String((e as Error).message || e).slice(0, 80); job.state = "pending";
    try { await jsave(admin, job); } catch (_) { /* nothing more */ }
    return "pending";
  }
}

const esc = (s: string) => s.replace(/[\\%_]/g, (c) => "\\" + c);
const CAND = 50;
// True when ANY other row references the same canonical object key (any URL form: public/sign/authenticated, encoded or raw).
// Candidates are found by the basename in raw and encoded form, then compared by canonical key. Throws (=> caller aborts the
// delete) when a read fails or the candidate list may be truncated: an incomplete answer never counts as "not shared".
async function sharedElsewhere(admin: any, name: string, exceptPostIds: string[]): Promise<boolean> {
  const base = name.slice(name.lastIndexOf("/") + 1);
  const needles = [...new Set([base, encodeURIComponent(base)])];
  for (const [table, idCol] of [["media_posts", "id"], ["media_post_items", "post_id"]] as const) {
    for (const col of ["media_url", "thumbnail_url"]) for (const nd of needles) {
      const { data, error } = await admin.from(table).select(idCol === "id" ? "id,media_url,thumbnail_url" : "id,post_id,media_url,thumbnail_url").ilike(col, "%" + esc(nd) + "%").limit(CAND);
      if (error || !Array.isArray(data)) throw new Error("reference_read_failed");
      if (data.length >= CAND) throw new Error("reference_list_truncated");
      for (const r of data) {
        if (exceptPostIds.includes(table === "media_posts" ? r.id : r.post_id)) continue;
        for (const u of [r.media_url, r.thumbnail_url]) {
          if (!u) continue;
          const k = objName(u);
          if (k === name) return true;
          if (k === null && (u.includes(base) || u.includes(encodeURIComponent(base)))) return true; // unparseable form naming the file: assume shared
        }
      }
    }
  }
  return false;
}

async function doDelete(admin: any, userId: string, ids: string[]) {
  const deleted: string[] = [], cleanup_pending: string[] = [], failed: { id: string; reason: string }[] = [];
  const owned = await loadOwned(admin, userId, ids);
  if (!owned) return { deleted, cleanup_pending, failed: ids.map((id) => ({ id, reason: "read_failed" })) };
  for (const id of ids) if (!owned.has(id)) failed.push({ id, reason: "not_found" });
  for (const [id, p] of owned) {
    try {
      const items = await itemsOf(admin, id);
      const { names: all } = namesOf(userId, p, items);
      const names: string[] = [];
      for (const n of all) if (!(await sharedElsewhere(admin, n, [id]))) names.push(n);
      const job: Job = { user_id: userId, post_id: id, target: "delete", names, progress: {}, state: "pending", attempts: 0 };
      await jsave(admin, job); // durable cleanup work BEFORE anything is removed
      const r = await settleDelete(admin, job);
      const { error: ie } = await admin.from("media_post_items").delete().eq("post_id", id);
      const { error: pe } = ie ? { error: ie } : await admin.from("media_posts").delete().eq("id", id).eq("user_id", userId);
      if (pe) { failed.push({ id, reason: "row_delete_failed" }); continue; }
      deleted.push(id);
      if (r !== "done") cleanup_pending.push(id);
    } catch (e) { failed.push({ id, reason: String((e as Error).message || e).slice(0, 80) }); }
  }
  return { deleted, cleanup_pending, failed };
}

if (typeof Deno !== "undefined" && (Deno as any).serve) Deno.serve(async (req: Request) => {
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
  if (action === "reconcile") return json(await doReconcile(admin, u.user.id));
  const ids: string[] = Array.isArray(body?.ids) ? [...new Set<string>(body.ids.filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x as string)))].slice(0, 100) : [];
  if (!ids.length) return json({ error: "bad_request" }, 400);
  if (action === "delete") return json(await doDelete(admin, u.user.id, ids));
  const vis = body?.visibility;
  if (action !== "set" || !["public", "private", "archived"].includes(vis)) return json({ error: "bad_request" }, 400);
  return json(await doSet(admin, u.user.id, ids, vis));
});

export { doSet, doReconcile, doDelete, settle, settleDelete, ensureAt };
