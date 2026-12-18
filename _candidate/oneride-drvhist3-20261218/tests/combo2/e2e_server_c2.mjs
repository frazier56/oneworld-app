// E2E bridge: real Postgres 16 (migrations applied, RLS + roles), the REAL edge function bundle, an in-memory private bucket.
// The browser pages run the shipped client code against this. Control endpoint /ctl injects faults.
import { build } from "esbuild"; import http from "node:http"; import fs from "node:fs"; import pg from "pg";
const PORT = +(process.env.E2E_PORT ?? 55490);
const pool = new pg.Pool({ host: process.env.E2E_PGHOST ?? "/tmp/combopg", port: +(process.env.E2E_PGPORT ?? 55460), user: "postgres", database: process.env.PGDB ?? "t", max: 8 });
fs.writeFileSync("mock-supabase.mjs", "export function createClient(){ return globalThis.__DB.client(); }");
await build({ entryPoints: [new URL("../../fn/index.ts", import.meta.url).pathname], bundle: true, format: "esm", outfile: "fn.bundle.mjs", platform: "node",
  plugins: [{ name: "alias", setup(b) { b.onResolve({ filter: /^https:\/\/esm\.sh\// }, () => ({ path: process.cwd() + "/mock-supabase.mjs" })); } }], logLevel: "error" });
const ctl = { model: "ok", aiKey: true, failSettle: 0, failUpload: 0, failUploadN: 0, uploads: 0, dropFn: 0, fnCalls: 0, delayProofsMs: 0, calls: [], rating: 4.93, trips: 1204 };
const env = { SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "y" };
globalThis.Deno = { env: { get: (k) => k === "GEMINI_API_KEY" ? (ctl.aiKey ? "g" : "") : env[k] }, serve: (h) => { globalThis.__handler = h; } };
globalThis.fetch = async () => {
  ctl.modelCalls = (ctl.modelCalls ?? 0) + 1;
  if (ctl.model === "down") throw new Error("down");
  const v = { account: { platform_match: true, name_match: true, owner_only_view: true }, stats: { platform_match: true, rating: ctl.rating, trips: ctl.trips, member_since: "2021-03-01" }, looks_edited: false, same_screen: false, confidence: ctl.model === "low" ? 0.4 : 0.95 };
  if (ctl.model === "wrong") v.account.platform_match = false;
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(v) } }] }));
};
const files = new Map(); // path -> bytes
const rpcSvc = async (name, args) => {
  if (name === "ride_platform_proof_settle" && ctl.failSettle > 0) { ctl.failSettle--; return { error: { message: "503" } }; }
  const cl = await pool.connect();
  try { await cl.query("begin"); await cl.query("set local role service_role");
    const ks = Object.keys(args); const r = await cl.query(`select * from public.${name}(${ks.map((_, i) => "$" + (i + 1)).join(",")})`, ks.map((k) => args[k] != null && typeof args[k] === "object" ? JSON.stringify(args[k]) : args[k]));
    await cl.query("commit"); return { data: name.endsWith("orphans") ? r.rows : r.rows[0][name] };
  } catch (e) { await cl.query("rollback").catch(() => {}); return { error: { message: String(e.message) } }; } finally { cl.release(); }
};
globalThis.__DB = { client: () => ({
  auth: { getUser: async (t) => /^tok:/.test(t) ? { data: { user: { id: t.slice(4) } } } : { error: { status: 401 } } },
  storage: { from: () => ({ download: async (p) => files.has(p) ? { data: { type: "image/jpeg", arrayBuffer: async () => files.get(p).buffer } } : { error: { message: "nf" } },
    remove: async (ns) => { for (const n of ns) { files.delete(n); await pool.query("delete from storage.objects where name=$1", [n]); } return { data: [] }; } }) },
  rpc: rpcSvc,
  from: (t) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { const r = await pool.query(t === "ride_vehicles" ? "select owner_id from public.ride_vehicles limit 1" : "select full_name from public.profiles limit 1"); return { data: r.rows[0] }; } }) }) }) }) };
await import(process.cwd() + "/fn.bundle.mjs");
const asUser = async (uid, fn) => { const cl = await pool.connect(); try { await cl.query("begin"); await cl.query("select set_config('request.jwt.claim.sub',$1,true)", [uid]); await cl.query("set local role authenticated"); const r = await fn(cl); await cl.query("commit"); return r; } catch (e) { await cl.query("rollback").catch(() => {}); return { error: { message: e.message, code: e.code } }; } finally { cl.release(); } };
const ok = /^[a-z_]+$/, okCols = /^[a-z_,]+$/;
const body = (req) => new Promise((r) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => r(s ? JSON.parse(s) : {})); });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
http.createServer(async (req, res) => {
  const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" };
  if (req.method === "OPTIONS") { res.writeHead(204, H); return res.end(); }
  const u = new URL(req.url, "http://x"); let send = (o, st = 200) => { res.writeHead(st, H); res.end(JSON.stringify(o)); };
  try {
    if (u.pathname.startsWith("/img/")) { const nm = decodeURIComponent(u.pathname.slice(5)); ctl.imgGets = ctl.imgGets ?? []; ctl.imgGets.push(nm);
      const rule = Object.entries(ctl.imgRules ?? {}).find(([k]) => nm.includes(k))?.[1];  // {status, hold (ms), bad, once}
      if (rule) { if (rule.once) delete ctl.imgRules[Object.keys(ctl.imgRules).find((k) => nm.includes(k))];
        if (rule.hold) await new Promise((r) => setTimeout(r, rule.hold));
        if (rule.status) { res.writeHead(rule.status, { "access-control-allow-origin": "*" }); return res.end("no"); }
        if (rule.bad) { res.writeHead(200, { "content-type": "image/jpeg", "access-control-allow-origin": "*" }); return res.end(Buffer.from("this is not an image at all")); } }
      res.writeHead(200, { "content-type": "image/svg+xml", "access-control-allow-origin": "*" }); return res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#243"/><text x="20" y="200" fill="#fff" font-size="22">${decodeURIComponent(u.pathname.slice(5)).split("/").pop()}</text></svg>`); }
    const b = await body(req);
    if (u.pathname === "/ctl") { Object.assign(ctl, b.set ?? {}); if (b.reset) { await pool.query("delete from public.ride_platform_proofs"); await pool.query("delete from public.ride_driver_platforms"); await pool.query("delete from storage.objects"); files.clear(); Object.assign(ctl, { model: "ok", aiKey: true, failSettle: 0, failUpload: 0, failUploadN: 0, uploads: 0, dropFn: 0, fnCalls: 0, delayProofsMs: 0, calls: [], modelCalls: 0, imgRules: {}, imgGets: [] }); }
      if (b.sql) { const r = await pool.query(b.sql); return send({ rows: r.rows, ctl }); } return send({ ctl, files: [...files.keys()] }); }
    if (u.pathname === "/from") { ctl.calls.push(b.table); if (b.table === "ride_platform_proofs" && ctl.delayProofsMs) { const d = ctl.delayProofsMs; ctl.delayProofsMs = 0; await new Promise((r) => setTimeout(r, d)); }
      if (!ok.test(b.table) || !okCols.test(b.cols)) return send({ error: { message: "bad" } });
      const eqs = (b.eq ?? []).filter(([c]) => ok.test(c)); const where = eqs.length ? " where " + eqs.map(([c], i) => `${c}=$${i + 1}`).join(" and ") : "";
      const ord = b.order && ok.test(b.order[0]) ? ` order by ${b.order[0]} ${b.order[1] ? "asc" : "desc"}` : ""; const lim = b.limit ? ` limit ${+b.limit}` : "";
      return send(await asUser(b.uid, async (cl) => { const r = await cl.query(`select ${b.cols} from public.${b.table}${where}${ord}${lim}`, eqs.map(([, v]) => v)); return { data: b.single ? (r.rows[0] ?? null) : r.rows, error: null }; })); }
    if (u.pathname === "/rpc") { ctl.calls.push("rpc:" + b.name); if (b.name === "ride_platform_proof_review" && ctl.dropReview) { const d = ctl.dropReview; const first = !d.seen; d.seen = true; if (!first || !d.apply) { res.destroy(); return; } send = () => res.destroy(); } const args = b.args ?? {}; const ks = Object.keys(args); if (!ok.test(b.name)) return send({ error: { message: "bad" } }); if (/^admin_ride_car/.test(b.name)) return send({ data: [], error: null });
      if (b.name === "ride_platform_proofs_admin" && ctl.failRpc > 0) { ctl.failRpc--; return send({ error: { message: "503" } }); }
      return send(await asUser(b.uid, async (cl) => { const r = await cl.query(`select * from public.${b.name}(${ks.map((k, i) => `${k}:=$${i + 1}`).join(",")})`, ks.map((k) => Array.isArray(args[k]) && k !== "p_upsert" ? "{" + args[k].join(",") + "}" : args[k] != null && typeof args[k] === "object" ? JSON.stringify(args[k]) : args[k])); return { data: r.rows.length === 1 && r.rows[0][b.name] !== undefined ? r.rows[0][b.name] : r.rows, error: null }; })); }
    if (u.pathname === "/upload") { ctl.uploads++; if (ctl.failUpload > 0) { ctl.failUpload--; return send({ error: { message: "network down" } }); } if (ctl.failUploadN && ctl.uploads === ctl.failUploadN) return send({ error: { message: "network down" } });
      if (!b.path.startsWith(b.uid + "/")) return send({ error: { message: "new row violates row-level security policy", statusCode: "403" } });
      if (files.has(b.path)) return send({ error: { message: "The resource already exists", statusCode: "409", error: "Duplicate" } });
      files.set(b.path, Buffer.from(b.b64, "base64")); await pool.query("insert into storage.objects(bucket_id,name) values ('ride-platform-proofs',$1)", [b.path]); return send({ data: { path: b.path } }); }
    if (u.pathname === "/sign") { const adm = (await pool.query("select 1 from public.platform_admins where user_id=$1", [b.uid])).rowCount > 0; ctl.calls.push("sign:" + b.bucket); if (!adm) return send({ error: { message: "denied" } });
      return send({ data: b.paths.map((p) => ({ path: p, signedUrl: `http://127.0.0.1:${PORT}/img/${encodeURIComponent(p)}?t=${Date.now()}-${Math.random().toString(36).slice(2)}` })), error: null }); }
    if (u.pathname === "/fn") { ctl.fnCalls++; const r = await globalThis.__handler(new Request("http://x", { method: "POST", headers: { authorization: "Bearer tok:" + b.uid }, body: JSON.stringify(b.body) })); const j = await r.json();
      if (ctl.dropFn > 0) { ctl.dropFn--; res.destroy(); return; } return send({ status: r.status, body: j }); }
    if (u.pathname === "/card") return send(await asUser(b.uid, async (cl) => ({ data: (await cl.query("select * from public.ride_driver_card($1)", [b.driver])).rows[0] })));
    send({ error: "404" }, 404);
  } catch (e) { send({ error: { message: String(e) } }, 500); }
}).listen(PORT, "127.0.0.1", () => console.log("e2e bridge on", PORT));
