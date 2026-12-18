// Edge-function proof against a REAL Postgres 16 (claim/settle RPCs from the migration). COMBO2 (human-only decisions). Run: PGHOST=/tmp/cb2pg PGPORT=55470 PGDB=t node fn2.test.mjs   (ADV=1 also exercises the advisory model read)
import { build } from "esbuild"; import assert from "node:assert/strict"; import fs from "node:fs"; import pg from "pg";
const UID = "2bd6d61d-bfda-4dc3-ba24-96df80a931a5", ADMIN_UID = "0c1b834c-a63d-4841-81e6-4d93562f576e";
const pool = new pg.Pool({ host: process.env.PGHOST ?? "/tmp/drv3pg", port: +(process.env.PGPORT ?? 55454), user: "postgres", database: process.env.PGDB ?? "t", max: 8 });
fs.writeFileSync("mock-supabase.mjs", "export function createClient(){ return globalThis.__DB.client(); }");
await build({ entryPoints: [new URL("../../fn/index.ts", import.meta.url).pathname], bundle: true, format: "esm", outfile: "fn.bundle.mjs", platform: "node",
  plugins: [{ name: "alias", setup(b) { b.onResolve({ filter: /^https:\/\/esm\.sh\// }, () => ({ path: process.cwd() + "/mock-supabase.mjs" })); } }], logLevel: "error" });
const env = { SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "y", GEMINI_API_KEY: "g", RIDE_PROOF_ADVISORY: process.env.ADV === "1" ? "1" : "" };
const ADV = process.env.ADV === "1";
globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { globalThis.__handler = h; } };
let FETCHES = 0, MODEL = null;
globalThis.fetch = async () => { FETCHES++; return await MODEL(); };
const okModel = (over = {}) => async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ account: { platform_match: true, name_match: true, owner_only_view: true }, stats: { platform_match: true, rating: 4.93, trips: 1204, member_since: "2021-03-01" }, looks_edited: false, same_screen: false, confidence: 0.95, ...over }) } }] }));
const fail = { settle: 0, loseSettle: 0, download: false };
const files = new Set();
const rpc = async (name, args) => {
  if (name === "ride_platform_proof_settle") {
    if (fail.settle > 0) { fail.settle--; return { error: { message: "503" } }; }
  }
  const cl = await pool.connect();
  try {
    await cl.query("begin"); await cl.query("set local role service_role");
    const keys = Object.keys(args); const r = await cl.query(`select * from public.${name}(${keys.map((_, i) => "$" + (i + 1)).join(",")})`, keys.map((k) => args[k] != null && typeof args[k] === "object" ? JSON.stringify(args[k]) : args[k]));
    await cl.query("commit");
    if (name === "ride_platform_proof_orphans") return { data: r.rows };
    if (name === "ride_platform_proof_settle" && fail.loseSettle > 0) { fail.loseSettle--; throw new Error("response lost"); }
    return { data: r.rows[0][name] };
  } catch (e) { await cl.query("rollback").catch(() => {}); return { error: { message: String(e.message), code: e.code } }; } finally { cl.release(); }
};
globalThis.__DB = { client: () => ({
  auth: { getUser: async (t) => t === "good" ? { data: { user: { id: UID } } } : { error: { status: 401 } } },
  storage: { from: () => ({
    download: async (p) => fail.download || !files.has(p) ? { error: { message: "nf" } } : { data: { type: "image/jpeg", arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } },
    remove: async (names) => { for (const n of names) { files.delete(n); await pool.query("delete from storage.objects where name=$1", [n]); } return { data: [] }; } }) },
  rpc,
  from: (t) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => t === "ride_vehicles" ? { data: { owner_id: UID } } : { data: { full_name: "Driver B" } } }) }) }) }) };
await import(process.cwd() + "/fn.bundle.mjs");
let n = 0, f = 0; const T = async (name, fn) => { try { await reset(); await fn(); n++; console.log("ok  " + name); } catch (e) { f++; console.log("FAIL " + name + "\n   " + String(e.message).split("\n")[0]); } };
const q = async (s, a) => (await pool.query(s, a)).rows;
async function reset() {
  await q("delete from public.ride_platform_proofs"); await q("delete from public.ride_driver_platforms"); await q("delete from storage.objects");
  files.clear(); fail.settle = 0; fail.loseSettle = 0; fail.download = false; FETCHES = 0; MODEL = okModel(); env.GEMINI_API_KEY = "g";
}
const K = (i) => "key-test-" + String(i).padStart(4, "0");
const put = async (key, plat = "uber") => { for (const s of ["a", "r"]) { files.add(`${UID}/${plat}/${key}-${s}.jpg`); await q("insert into storage.objects(bucket_id,name) values ('ride-platform-proofs',$1)", [`${UID}/${plat}/${key}-${s}.jpg`]); } };
const call = async (key, plat = "uber", over = {}) => { const r = await globalThis.__handler(new Request("http://x", { method: "POST", headers: { authorization: "Bearer good" }, body: JSON.stringify({ platform: plat, submission_key: key, account_path: `${UID}/${plat}/${key}-a.jpg`, rating_path: `${UID}/${plat}/${key}-r.jpg`, ...over }) })); return { s: r.status, b: await r.json() }; };
const proofs = () => q("select * from public.ride_platform_proofs order by created_at");
const plat = () => q("select * from public.ride_driver_platforms");
const prior = () => q("insert into public.ride_driver_platforms(driver_id,platform,rating,trips,status) values ($1,'uber',4.5,100,'verified')", [UID]);
const age = (s) => q("update public.ride_platform_proofs set updated_at=now()-($1||' seconds')::interval", [String(s)]);

const open1 = async () => (await q("select count(*)::int c from public.ride_platform_proofs where status='verified'"))[0].c;
await T("normal proof: pending_review/human_review, one durable proof, NOTHING published, model " + (ADV ? "read as advice only" : "never called"), async () => {
  await put(K(1)); const r = await call(K(1)); assert.equal(r.s, 200); assert.equal(r.b.status, "pending_review"); assert.equal(r.b.reason, "human_review");
  const p = await proofs(); assert.equal(p.length, 1); assert.equal(p[0].status, "pending_review"); assert.equal((await plat()).length, 0); assert.equal(await open1(), 0);
  if (ADV) { assert.ok(FETCHES >= 1); assert.equal(+p[0].rating, 4.93); assert.equal(+p[0].trips, 1204); } else { assert.equal(FETCHES, 0); assert.equal(p[0].rating, null); }
});
await T("final settle write fails (503) x2: nothing published, proof stays checking, prior rating kept, client gets 503", async () => {
  await prior(); await put(K(2)); fail.settle = 2; const r = await call(K(2)); assert.equal(r.s, 503);
  assert.equal((await proofs())[0].status, "checking"); assert.equal(+(await plat())[0].rating, 4.5);
});
await T("after failed settle, same key finishes the same unit of work once stale (no 2nd proof)", async () => {
  await put(K(3)); fail.settle = 2; await call(K(3)); const early = await call(K(3)); assert.equal(early.s, 409);
  await age(200); const r = await call(K(3)); assert.equal(r.b.status, "pending_review"); assert.equal((await proofs()).length, 1);
});
await T("one settle failure is retried inside the request and succeeds", async () => { await put(K(4)); fail.settle = 1; const r = await call(K(4)); assert.equal(r.b.status, "pending_review"); });
await T("response lost after commit: retry replays same durable result, model not called again", async () => {
  await put(K(5)); fail.loseSettle = 1; const r1 = await call(K(5)); assert.ok(r1.s >= 200); const f0 = FETCHES;
  const r2 = await call(K(5)); assert.equal(r2.b.status, "pending_review"); assert.equal(r2.b.replay, true); assert.equal(FETCHES, f0); assert.equal((await proofs()).length, 1);
});
await T("no AI key: same human_review path, prior rating kept", async () => {
  env.GEMINI_API_KEY = ""; await prior(); await put(K(6)); const r = await call(K(6)); assert.equal(r.b.status, "pending_review"); assert.equal(r.b.reason, "human_review"); assert.equal(+(await plat())[0].rating, 4.5);
});
await T("model outage: still pending_review, nothing published", async () => {
  MODEL = async () => { throw new Error("down"); }; await put(K(7)); const r = await call(K(7)); assert.equal(r.b.status, "pending_review"); assert.equal((await plat()).length, 0); assert.equal(await open1(), 0);
});
await T("low confidence: pending_review; prior verified rating unchanged", async () => {
  MODEL = okModel({ confidence: 0.4 }); await prior(); await put(K(8)); const r = await call(K(8)); assert.equal(r.b.status, "pending_review"); assert.equal(+(await plat())[0].rating, 4.5);
});
await T("model says wrong screen: it can NOT reject; goes to a person; prior rating unchanged", async () => {
  MODEL = okModel({ account: { platform_match: false } }); await prior(); await put(K(9)); const r = await call(K(9)); assert.equal(r.b.status, "pending_review"); assert.equal(+(await plat())[0].rating, 4.5); assert.equal((await proofs())[0].status, "pending_review");
});
await T("model says all good: it can NOT verify or publish", async () => {
  MODEL = okModel(); await put(K(19)); const r = await call(K(19)); assert.notEqual(r.b.status, "verified"); assert.equal(await open1(), 0); assert.equal((await plat()).length, 0);
});
await T("missing file: rejected upload_missing (a validation fact, not a judgement), nothing published; a new key then works", async () => {
  const r = await call(K(10)); assert.equal(r.b.reason, "upload_missing"); await put(K(11)); const r2 = await call(K(11)); assert.equal(r2.b.status, "pending_review");
});
await T("duplicate click / parallel same key: one claim, one row" + (ADV ? ", one model call" : ", no model call"), async () => {
  await put(K(12)); const rs = await Promise.all([call(K(12)), call(K(12)), call(K(12))]);
  assert.equal(rs.filter((x) => x.s === 200).length >= 1, true); assert.equal((await proofs()).length, 1); assert.equal(FETCHES, ADV ? 1 : 0);
});
await T("parallel different keys: only one open proof", async () => {
  await put(K(13)); await put(K(14)); MODEL = async () => { await new Promise((r) => setTimeout(r, 150)); return okModel()(); };
  const rs = await Promise.all([call(K(13)), call(K(14))]); assert.equal(rs.filter((x) => x.s === 409).length, 1); assert.equal((await proofs()).length, 1);
});
await T("older slow response arriving after a newer proof cannot publish or verify anything" + (ADV ? "" : " (needs the advisory read to be slow; skipped in human-only mode, where an open proof blocks a second one)"), async () => {
  if (!ADV) return;
  await put(K(15)); await put(K(16)); let release; const gate = new Promise((r) => (release = r));
  MODEL = async () => { await gate; return okModel({ stats: { platform_match: true, rating: 3.1, trips: 5, member_since: "2021-03-01" } })(); };
  const slow = call(K(15)); await new Promise((r) => setTimeout(r, 200)); await age(400);
  MODEL = okModel(); const fresh = await call(K(16)); assert.equal(fresh.b.status, "pending_review");
  release(); const old = await slow; assert.notEqual(old.b.status, "verified");
  assert.equal((await plat()).length, 0); assert.equal(await open1(), 0);
});
await T("path/key tampering refused", async () => {
  assert.equal((await call(K(17), "uber", { account_path: `${ADMIN_UID}/uber/${K(17)}-a.jpg` })).s, 400); assert.equal((await call("bad key!", "uber")).s, 400); assert.equal((await call(K(17), "lyft")).s, 400);
});
await T("bounded orphan cleanup removes old unreferenced private objects only", async () => {
  await q("insert into storage.objects(bucket_id,name,created_at) values ('ride-platform-proofs','orph/uber/old-a.jpg',now()-interval '2 hours')"); files.add("orph/uber/old-a.jpg");
  await put(K(18)); await call(K(18)); assert.equal(files.has("orph/uber/old-a.jpg"), false); assert.equal(files.has(`${UID}/uber/${K(18)}-a.jpg`), true);
});
console.log(`\n${n} passed, ${f} failed`); await pool.end(); process.exit(f ? 1 : 0);
