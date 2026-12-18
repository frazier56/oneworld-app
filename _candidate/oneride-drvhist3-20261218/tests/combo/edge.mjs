// Edge fixtures for ride-vehicle-check v13 (COMBO) against REAL Postgres (settle function from the repair migration).
import pg from 'pg'; import fs from 'fs'; import esbuild from 'esbuild';
const pool = new pg.Pool({ host: '/tmp/combopg', port: 55460, user: 'postgres', database: process.env.EDB || 'e' });
const UID = '22f15c21-2d4d-4d54-bea4-dfe546b22e7e', VID = 'f319a52c-6e97-41da-984a-564cee2c31ed';
let src = fs.readFileSync('/tmp/combo/_candidate/oneride-drvhist3-20261218/mycar3/ride-vehicle-check_index.ts', 'utf8');
src = src.replace(/import \{ createClient \} from "[^"]+";/, 'const { createClient } = globalThis.__sb;');
fs.writeFileSync('/tmp/combot/fn_v13.mjs', esbuild.transformSync(src, { loader: 'ts', format: 'esm', target: 'es2022' }).code);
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
let handler; globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 's', SUPABASE_ANON_KEY: 'a', GEMINI_API_KEY: 'g' })[k] }, serve: (h) => { handler = h; } };
await import('/tmp/combot/fn_v13.mjs');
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
let pass = 0; const fail = []; const ok = (c, n) => { if (c) pass++; else fail.push(n); };
await pool.query(`alter table public.ops_alerts drop constraint if exists zz_fail`);
async function reset() {
  await pool.query(`drop trigger if exists t_fail on public.ride_vehicles; delete from public.ride_vehicle_checks; delete from public.ops_alerts; alter table public.ops_alerts drop constraint if exists zz_fail; update public.ride_vehicles set verified_at=null, year=2019, make='Toyota', model='4Runner', colour='White', plate='QRS456' where id='${VID}'`);
  model = { mode: 'ok', calls: 0, hold: null, holds: [], verdicts: [], verdict: vOK }; hooks.storageFail = hooks.storageThrow = false; hooks.beforeSettle = null;
}
const rows = async () => (await pool.query(`select id,status,reason,photo_outside_count,submission_key from public.ride_vehicle_checks order by created_at`)).rows;
const ver = async () => (await pool.query(`select verified_at is not null v from public.ride_vehicles where id='${VID}'`)).rows[0].v;
let a, b, rel;
for (const [o, k] of [[3, 'key-3plus4'], [4, 'key-4plus3']]) {
  await reset(); const r = await call({ photos: P(7), outside: o, key: k }); const rs = await rows();
  ok(r.s === 200 && r.b.status === 'approved' && rs.length === 1 && rs[0].photo_outside_count === o && rs[0].id === r.b.check_id && await ver(), `grouped ${o}+${7 - o}`);
}
await reset(); a = await call({ photos: P(7), outside: 3, key: 'key-lost-ack' }); model.calls = 0; b = await call({ photos: P(7), outside: 3, key: 'key-lost-ack' });
ok(b.b.check_id === a.b.check_id && b.b.status === 'approved' && b.b.reason === a.b.reason && b.b.replay === true && model.calls === 0 && (await rows()).length === 1, 'terminal replay ahead of already_verified');
b = await call({ photos: P(7) }); ok(b.b.reason === 'already_verified', 'no key on verified car still shortcuts');
await reset(); model.verdict = { ...vOK, plate_visible: false }; a = await call({ photos: P(7), outside: 3, key: 'key-pending-x' }); b = await call({ photos: P(7), outside: 3, key: 'key-pending-x' });
ok(a.b.status === 'needs_review' && b.b.check_id === a.b.check_id && b.b.status === 'needs_review' && b.b.replay === true && (await rows()).length === 1 && !(await ver()), 'lost pending ack replay');
ok((await pool.query(`select count(*)::int c from public.ops_alerts`)).rows[0].c === 1, 'one ops alert, none on replay');
await reset(); model.hold = new Promise(r => rel = r);
const p1 = call({ photos: P(7), outside: 3, key: 'key-concurrent' }), p2 = call({ photos: P(7), outside: 3, key: 'key-concurrent' }); await new Promise(r => setTimeout(r, 150)); rel(); const [c1, c2] = await Promise.all([p1, p2]);
ok((await rows()).length === 1 && c1.b.check_id === c2.b.check_id && c1.b.status === c2.b.status && await ver(), 'same-key concurrency: one row, same id/status');
await reset(); model.mode = 'throw-first'; a = await call({ photos: P(7), outside: 3, key: 'key-throw-1' }); ok(a.s === 200 && a.b.status === 'approved' && model.calls === 2, 'thrown first model uses fallback');
await reset(); model.mode = 'throw'; a = await call({ photos: P(7), outside: 3, key: 'key-throw-all' });
ok(a.s === 502 || a.s === 503, 'both providers thrown -> retryable ' + a.s); ok(!(await ver()), 'not verified after provider throw');
model.mode = 'ok'; b = await call({ photos: P(7), outside: 3, key: 'key-throw-all' }); ok(b.s === 200 && b.b.status === 'approved' && await ver(), 'retry same key after error row');
await reset(); model.mode = '503'; a = await call({ photos: P(7), outside: 3, key: 'key-prov-503' }); ok(a.s >= 500 && a.b.status === 'error', 'provider 503 -> retryable '+JSON.stringify([a.s,a.b,model.calls]));
await reset(); hooks.storageThrow = true; a = await call({ photos: P(7), outside: 3, key: 'key-store-throw' }); ok(a.s === 503 && a.b.reason === 'check_unavailable', 'thrown storage transport -> 503');
await reset(); await pool.query(`create or replace function public.t_fail_fn() returns trigger language plpgsql as $f$ begin return null; end $f$; create trigger t_fail before update on public.ride_vehicles for each row execute function public.t_fail_fn()`);
a = await call({ photos: P(7), outside: 3, key: 'key-upd-fail' }); const rs5 = await rows();
ok(a.s === 503 && a.b.status === 'error' && rs5.filter(x => x.status === 'approved').length === 0 && !(await ver()), 'update matched 0 rows -> no approved check, 503 ' + JSON.stringify([a.s, a.b, rs5.length]));
await pool.query(`drop trigger t_fail on public.ride_vehicles`);
await reset(); model.hold = new Promise(r => rel = r); const pe = call({ photos: P(7), outside: 3, key: 'key-edit' }); await new Promise(r => setTimeout(r, 150));
await pool.query(`update public.ride_vehicles set model='Hilux' where id='${VID}'`); rel(); const re = await pe; const rs6 = await rows();
ok(re.s === 409 && re.b.status === 'error' && re.b.reason === 'car_changed' && !(await ver()) && rs6.every(x => x.status !== 'approved'), 'edit while model held -> car_changed, not verified ' + JSON.stringify([re.s, re.b, rs6]));
await reset(); hooks.beforeSettle = async () => { hooks.beforeSettle = null; await pool.query(`update public.ride_vehicles set plate='ZZZ999' where id='${VID}'`); };
const r7 = await call({ photos: P(7), outside: 3, key: 'key-edit2' }); ok(r7.s === 409 && !(await ver()), 'edit just before settle refused');
await reset(); model.verdict = { ...vOK, is_car: false }; const rj = await call({ photos: P(7), outside: 3, key: 'key-reject' }); const rs8 = await rows();
ok(rj.b.status === 'rejected' && rj.b.reason === 'not_a_car' && rs8[0].id === rj.b.check_id && rs8[0].status === 'rejected' && !(await ver()), 'rejected agrees');

// ===== COMBO: two DISTINCT in-flight submissions; the OLDER provider response lands LAST =====
const alerts = async () => (await pool.query(`select count(*)::int c from public.ops_alerts`)).rows[0].c;
async function overlap(older, newer, label) {
  await reset(); let relA; const holdA = new Promise(r => relA = r);
  model.holds = [holdA, null]; model.verdicts = [older, newer];
  const pa = call({ photos: P(7), outside: 3, key: 'key-older-AAAA' }); await new Promise(r => setTimeout(r, 120));
  const pb = call({ photos: P(7), outside: 3, key: 'key-newer-BBBB' }); const rb = await pb; relA(); const ra = await pa;
  return { ra, rb, rs: await rows(), v: await ver(), al: await alerts(), label };
}
const vReview = { ...vOK, plate_visible: false }, vReject = { ...vOK, is_car: false };
let o = await overlap(vReview, vOK, 'older needs_review last');
ok(o.rb.b.status === 'approved' && o.ra.b.status === 'approved' && o.ra.b.superseded === true && o.ra.b.check_id === o.rb.b.check_id && o.rs.length === 1 && o.v && o.al === 0, 'older needs_review last after newer approved: superseded, canonical id, one row, no alert ' + JSON.stringify(o));
o = await overlap(vReject, vOK, 'older rejected last');
ok(o.ra.b.status === 'approved' && o.ra.b.superseded === true && o.ra.b.check_id === o.rb.b.check_id && o.rs.length === 1 && o.v && o.al === 0, 'older rejected last after newer approved: cannot reopen ' + JSON.stringify(o));
o = await overlap(vOK, vReview, 'older approved last');
ok(o.rb.b.status === 'needs_review' && o.ra.b.status === 'approved' && !o.ra.b.superseded && o.rs.length === 2 && o.v && o.al === 1, 'older approved last after newer needs_review: approval lands (decisive), one alert ' + JSON.stringify(o));
o = await overlap(vReject, vReview, 'older rejected last after newer review');
ok(o.rs.length === 2 && !o.v && o.al === 1 && o.ra.b.status === 'rejected', 'two unreviewed outcomes both record, one alert ' + JSON.stringify(o));
// human decision lands while an AI submission is in flight
await reset(); { let relA; model.holds = [new Promise(r => relA = r)]; model.verdicts = [vOK];
  await pool.query(`insert into public.ride_vehicle_checks(id,vehicle_id,owner_id,photos,year,make,model,colour,plate,status,submission_key) select '99999999-9999-9999-9999-999999999999',id,owner_id,array['a'],year,make,model,colour,plate,'needs_review','old-pending' from public.ride_vehicles where id='${VID}'`);
  const pa = call({ photos: P(7), outside: 3, key: 'key-human-flight' }); await new Promise(r => setTimeout(r, 120));
  await pool.query(`update public.ride_vehicle_checks set status='rejected', reason='colour', reviewed_by='eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c', reviewed_at=now() where id='99999999-9999-9999-9999-999999999999'`);
  relA(); const ra = await pa;
  ok(ra.b.status === 'rejected' && ra.b.superseded === true && ra.b.check_id === '99999999-9999-9999-9999-999999999999' && !(await ver()) && (await rows()).length === 1, 'human reject in flight: AI approval superseded, car stays closed ' + JSON.stringify(ra)); }
// the NEXT submission after that human decision is a normal one
model.holds = []; model.verdicts = []; { const n = await call({ photos: P(7), outside: 3, key: 'key-after-human' }); ok(n.b.status === 'approved' && !n.b.superseded && await ver(), 'new upload after a human decision is not superseded'); }
// alert write failure: nothing recorded, retry with the same key, exactly one alert
await reset(); model.verdict = vReview; await pool.query(`alter table public.ops_alerts add constraint zz_fail check (code <> 'ride_vehicle_review')`);
a = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' }); ok(a.s === 503 && (await rows()).filter(x => x.status !== 'error').length === 0, 'alert failure rolls the whole settlement back ' + JSON.stringify([a.s, a.b, await rows()]));
await pool.query(`alter table public.ops_alerts drop constraint zz_fail`);
b = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' }); const b2 = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' });
ok(b.s === 200 && b.b.status === 'needs_review' && b2.b.replay === true && b2.b.check_id === b.b.check_id && (await alerts()) === 1, 'retry same key: one check, one alert, replay adds none');
console.log(`EDGE v13 fixtures: passed=${pass} failed=${fail.length}${fail.length ? ' ' + JSON.stringify(fail) : ''}`);
await pool.end(); process.exit(fail.length ? 1 : 0);
