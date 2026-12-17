// Edge fixtures for ride-vehicle-check v14 (COMBO2) against REAL Postgres (settle function from the repair migration).
import pg from 'pg'; import fs from 'fs'; import esbuild from 'esbuild';
const pool = new pg.Pool({ host: '/tmp/cb2pg', port: 55470, user: 'postgres', database: process.env.EDB || 'e2' });
const UID = '22f15c21-2d4d-4d54-bea4-dfe546b22e7e', VID = 'f319a52c-6e97-41da-984a-564cee2c31ed';
let src = fs.readFileSync(new URL('../../mycar3/ride-vehicle-check_index.ts', import.meta.url), 'utf8');
src = src.replace(/import \{ createClient \} from "[^"]+";/, 'const { createClient } = globalThis.__sb;');
fs.writeFileSync('/tmp/cb2pg/fn_v14.mjs', esbuild.transformSync(src, { loader: 'ts', format: 'esm', target: 'es2022' }).code);
const hooks = { storageFail: false, storageThrow: false, beforeSettle: null };
function q(table) {
  const st = { cols: '*', where: [], head: false, ins: null };
  const b = {
    select(c, o) { st.cols = c; if (o?.head) st.head = true; return b; },
    eq(k, v) { st.where.push([k, '=', v]); return b; }, neq(k, v) { st.where.push([k, '<>', v]); return b; }, gte(k, v) { st.where.push([k, '>=', v]); return b; },
    insert(o) { st.ins = o; return b; },
    maybeSingle() { return run(true); }, single() { return run(true); },
    then(res, rej) { return run(false).then(res, rej); },
  };
  async function run(one) {
    try {
      if (st.ins) {
        const ks = Object.keys(st.ins); const vals = ks.map(k => (st.ins[k] !== null && typeof st.ins[k] === 'object' && !Array.isArray(st.ins[k])) ? JSON.stringify(st.ins[k]) : st.ins[k]);
        await pool.query(`insert into public.${table}(${ks.join(',')}) values(${ks.map((_, i) => '$' + (i + 1)).join(',')})`, vals);
        return { data: null, error: null };
      }
      let n = 0; const wc = st.where.map(x => `${x[0]} ${x[1]} $${++n}`);
      const r = await pool.query(`select ${st.head ? 'count(*)::int c' : st.cols} from public.${table}${wc.length ? ' where ' + wc.join(' and ') : ''}`, st.where.map(x => x[2]));
      if (st.head) return { count: r.rows[0].c, data: null, error: null };
      return { data: one ? (r.rows[0] ?? null) : r.rows, error: null };
    } catch (e) { return { data: null, error: { message: e.message, code: e.code } }; }
  }
  return b;
}
globalThis.__sb = { createClient(url, key, opts) {
  const auth = opts?.global?.headers?.Authorization;
  return {
    auth: { getUser: async () => ({ data: { user: auth ? { id: auth.replace('Bearer ', '') } : null } }) },
    from: q,
    storage: { from: () => ({ download: async () => {
      if (hooks.storageThrow) throw new Error('socket hang up');
      if (hooks.storageFail) return { data: null, error: { message: 'nope' } };
      return { data: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }), error: null }; } }) },
    async rpc(name, args) {
      if (hooks.beforeSettle && name === 'ride_vehicle_check_settle') await hooks.beforeSettle();
      try {
        const keys = Object.keys(args); const cast = { p_outside: '::smallint', p_verdict: '::jsonb', p_photos: '::text[]' };
        const r = await pool.query(`select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}${cast[k] || ''}`).join(',')}) as r`, keys.map(k => k === 'p_verdict' ? JSON.stringify(args[k]) : args[k]));
        return { data: r.rows[0].r, error: null };
      } catch (e) { return { data: null, error: { message: e.message, code: e.code } }; }
    } }; } };
let handler; globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 's', SUPABASE_ANON_KEY: 'a', GEMINI_API_KEY: process.env.WITH_KEY === '1' ? 'g' : undefined, RIDE_VEHICLE_CHECK_ADVISORY: process.env.ADVISORY === '1' ? '1' : undefined })[k] }, serve: (h) => { handler = h; } };
await import('/tmp/cb2pg/fn_v14.mjs');
const vOK = { is_car: true, make_model_match: true, colour_match: true, plate_visible: true, plate_match: true, distinct_photos: true, exterior_and_interior: true, looks_edited: false, confidence: 0.95, reason: 'ok' };
let model = { mode: 'ok', calls: 0, hold: null, holds: [], verdicts: [], verdict: vOK };
globalThis.fetch = async (url, init) => {
  model.calls++; const m = JSON.parse(init.body).model;
  const qh = model.holds && model.holds.length ? model.holds.shift() : null; const qv = model.verdicts && model.verdicts.length ? model.verdicts.shift() : null;
  if (model.hold) await model.hold; if (qh) await qh;
  if (model.mode === 'throw') throw new TypeError('fetch failed');
  if (model.mode === 'throw-first' && m.startsWith('gemini-flash-latest')) throw new TypeError('fetch failed');
  if (model.mode === '503') return new Response('unavailable', { status: 503 });
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(qv || model.verdict) } }] }), { status: 200 });
};
const call = async (b, uid = UID) => { const r = await handler(new Request('http://x', { method: 'POST', headers: { Authorization: 'Bearer ' + uid }, body: JSON.stringify(b) })); return { s: r.status, b: await r.json() }; };
const P = n => Array.from({ length: n }, (_, i) => `http://h/storage/v1/object/sign/ride-vehicle-photos/${UID}/p${i}.jpg?token=t`);