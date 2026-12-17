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
const P = n => Array.from({ length: n }, (_, i) => `http://h/storage/v1/object/sign/ride-vehicle-photos/${UID}/p${i}.jpg?token=t`);let pass = 0; const fail = []; const ok = (c, n) => { if (c) pass++; else fail.push(n); };
const ADV = process.env.ADVISORY === '1'; const MODE = ADV ? 'ADVISORY' : 'HUMAN-ONLY';
const rows = async () => (await pool.query(`select id,status,reason,photo_outside_count,submission_key,verdict from public.ride_vehicle_checks where status<>'error' order by created_at, id`)).rows;
const ver = async () => (await pool.query(`select verified_at is not null v from public.ride_vehicles where id='${VID}'`)).rows[0].v;
const alerts = async () => (await pool.query(`select count(*)::int c from public.ops_alerts where code='ride_vehicle_review'`)).rows[0].c;
async function reset() {
  await pool.query(`delete from public.ride_vehicle_checks; delete from public.ops_alerts; alter table public.ops_alerts drop constraint if exists zz_fail; update public.ride_vehicles set verified_at=null, year=2019, make='Toyota', model='4Runner', colour='White', plate='QRS456' where id='${VID}'`);
  model = { mode: 'ok', calls: 0, hold: null, holds: [], verdicts: [], verdict: vOK }; hooks.storageFail = hooks.storageThrow = false; hooks.beforeSettle = null;
}
const ADMIN = 'eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c', PID = '99999999-9999-9999-9999-999999999999';
const seedPending = () => pool.query(`insert into public.ride_vehicle_checks(id,vehicle_id,owner_id,photos,year,make,model,colour,plate,status,submission_key,created_at) select '${PID}',id,owner_id,array['a','b','c'],year,make,model,colour,plate,'needs_review','p0',now()-interval '30 minutes' from public.ride_vehicles where id='${VID}'`);
const personDecides = (status, id) => pool.query(`update public.ride_vehicle_checks set status='${status}', reason=${status === 'rejected' ? "'colour'" : 'null'}, reviewed_by='${ADMIN}', reviewed_at=now() where id='${id}'; ${status === 'approved' ? `update public.ride_vehicles set verified_at=now() where id='${VID}'` : 'select 1'}`);
// hold exactly the FIRST settle RPC (its state token was already read at request start); later settles pass straight through
function holdFirstSettle() { let rel; const gate = new Promise(r => rel = r); let first = true; hooks.beforeSettle = async () => { if (first) { first = false; await gate; } }; return rel; }
const tick = () => new Promise(r => setTimeout(r, 120));
let a, b, c;

// ---- config: people review every submission, so no AI key is needed for the My car section to appear
const cfg = await call({ action: 'config' }); ok(cfg.s === 200 && cfg.b.ready === true && cfg.b.advisory === ADV, `config ready:true advisory:${ADV} (${JSON.stringify(cfg.b)})`);
// ---- grouped uploads: stored, needs_review, one alert, never verified
for (const [o, k] of [[3, 'key-3plus4'], [4, 'key-4plus3']]) {
  await reset(); const r = await call({ photos: P(7), outside: o, key: k }); const rs = await rows();
  ok(r.s === 200 && r.b.status === 'needs_review' && r.b.reason === 'human_review' && rs.length === 1 && rs[0].photo_outside_count === o && rs[0].id === r.b.check_id && !(await ver()) && (await alerts()) === 1, `grouped ${o}+${7 - o} stored for a person ` + JSON.stringify([r.s, r.b]));
}
await reset(); const mc0 = model.calls; a = await call({ photos: P(7), outside: 3, key: 'key-model-use' });
ok(ADV ? model.calls >= 1 : model.calls === 0, `model call count ${model.calls} in ${MODE}`);
ok((ADV ? a.b.status === 'needs_review' : true) && !(await ver()), 'model answer (all yes) never verifies');
if (ADV) ok(!!(await rows())[0].verdict.advice && (await rows())[0].verdict.mode === 'advisory', 'advisory answer stored as advice only'); else ok((await rows())[0].verdict.mode === 'human_only' && !('advice' in (await rows())[0].verdict), 'human-only verdict recorded, no advice');
// ---- lost acknowledgement replay
await reset(); a = await call({ photos: P(7), outside: 3, key: 'key-lost-ack' }); model.calls = 0; b = await call({ photos: P(7), outside: 3, key: 'key-lost-ack' });
ok(b.b.check_id === a.b.check_id && b.b.status === 'needs_review' && b.b.replay === true && model.calls === 0 && (await rows()).length === 1 && (await alerts()) === 1, 'lost ack replay: same id, no model call, one row, one alert');
// ---- a verified car (by a person) is never touched; same key still replays the recorded row first
await personDecides('approved', a.b.check_id); b = await call({ photos: P(7), outside: 3, key: 'key-lost-ack' }); c = await call({ photos: P(7), outside: 3, key: 'key-another' });
ok(b.b.check_id === a.b.check_id && b.b.replay === true, 'recorded key replays even after a person approved'); ok(c.b.reason === 'already_verified' && (await rows()).length === 1 && await ver(), 'verified car shortcut, no new row');
// ---- daily limit
await reset(); for (let i = 0; i < 5; i++) { await pool.query(`insert into public.ride_vehicle_checks(vehicle_id,owner_id,photos,year,make,model,colour,plate,status,submission_key,created_at) select id,owner_id,array['a'],year,make,model,colour,plate,'needs_review','lim${i}',now()-interval '${i + 1} minutes' from public.ride_vehicles where id='${VID}'`); }
a = await call({ photos: P(7), outside: 3, key: 'key-limit-6' }); ok(a.s === 429 && a.b.reason === 'too_many_attempts' && (await rows()).length === 5, 'daily limit of five');
// ---- same-key concurrency (two overlapping calls)
await reset(); { const rel = holdFirstSettle(); const p1 = call({ photos: P(7), outside: 3, key: 'key-concurrent' }), p2 = call({ photos: P(7), outside: 3, key: 'key-concurrent' }); await tick(); rel(); const [c1, c2] = await Promise.all([p1, p2]);
  ok((await rows()).length === 1 && c1.b.check_id === c2.b.check_id && c1.b.status === c2.b.status && (await alerts()) === 1, 'same-key concurrency: one row, same id, one alert ' + JSON.stringify([c1.b, c2.b])); }
// ---- transport / storage failures
await reset(); hooks.storageThrow = true; a = await call({ photos: P(7), outside: 3, key: 'key-store-throw' }); ok(a.s === 503 && a.b.reason === 'check_unavailable' && (await rows()).length === 0, 'thrown storage transport -> 503, nothing stored');
await reset(); hooks.storageFail = true; a = await call({ photos: P(7), outside: 3, key: 'key-store-fail' }); ok(a.s === 400 && a.b.error === 'photo_unreadable' && (await rows()).length === 0, 'unreadable photo -> 400');
if (ADV) { await reset(); model.mode = 'throw'; a = await call({ photos: P(7), outside: 3, key: 'key-adv-throw' }); ok(a.s === 200 && a.b.status === 'needs_review' && !(await ver()), 'advisory provider thrown: still stored for a person'); 
  await reset(); model.mode = '503'; a = await call({ photos: P(7), outside: 3, key: 'key-adv-503' }); ok(a.s === 200 && a.b.status === 'needs_review' && !(await ver()), 'advisory provider 503: still stored for a person');
  await reset(); model.verdict = { ...vOK, is_car: false }; a = await call({ photos: P(7), outside: 3, key: 'key-adv-no' }); ok(a.b.status === 'needs_review' && (await rows())[0].status === 'needs_review', 'advisory "not a car" never rejects'); }
// ---- car edited while the call was in flight: car_changed, nothing verifiable
await reset(); hooks.beforeSettle = async () => { hooks.beforeSettle = null; await pool.query(`update public.ride_vehicles set plate='ZZZ999' where id='${VID}'`); };
a = await call({ photos: P(7), outside: 3, key: 'key-edit2' }); ok(a.s === 409 && a.b.reason === 'car_changed' && !(await ver()) && (await rows()).length === 0 && (await alerts()) === 0, 'edit just before settle -> car_changed, nothing recorded as a check');
// ---- MAX COMBO-B4CC1A11: A holds its token, a person rejects the pending check, B (started after the rejection) commits, A finishes LAST
for (const bOut of ['needs_review', 'rejected']) {
  await reset(); await seedPending(); const rel = holdFirstSettle();
  const pa = call({ photos: P(7), outside: 3, key: 'key-A-older' }); await tick();
  await personDecides('rejected', PID);
  b = await call({ photos: P(7), outside: 3, key: 'key-B-newer' }); ok(b.b.status === 'needs_review' && !b.b.superseded, `[${bOut}] B started after the rejection commits needs_review`);
  if (bOut === 'rejected') await personDecides('rejected', b.b.check_id);
  rel(); a = await pa; const rs = await rows();
  ok(a.b.superseded === true && a.b.check_id === b.b.check_id && a.b.status === bOut, `[${bOut}] A finishing last is superseded with B's canonical id/status ` + JSON.stringify(a.b));
  ok(rs.length === 2 && rs.every(x => x.submission_key !== 'key-A-older') && !(await ver()), `[${bOut}] exactly P and B, A never recorded, car never verified`);
  ok((await alerts()) === 1, `[${bOut}] one alert (B only)`);
  // approving/rejecting the OLD check is refused by the database (stale), the person path
  const fp = (await pool.query(`select public.ride_vehicle_fp(make, model, year::int, confirmed_class, is_luxury) f from public.ride_vehicles where id='${VID}'`)).rows[0].f;
  const stale = async (ap) => { try { await pool.query(`select set_config('request.jwt.claim.sub','${ADMIN}',false)`); await pool.query(`select public.admin_ride_car_decide('${VID}', ${ap}, ${ap ? 'null' : "'colour'"}, '${PID}', '${fp}')`); return 'accepted'; } catch (e) { return e.message; } };
  ok((await stale(true)) === 'stale_request' && (await stale(false)) === 'stale_request' && !(await ver()), `[${bOut}] approve/reject of the OLD check id refused (stale_request)`);
}
// ---- a person approves while a submission is in flight: superseded, canonical approved, no new row, car stays verified
await reset(); await seedPending(); { const rel = holdFirstSettle(); const pa = call({ photos: P(7), outside: 3, key: 'key-flight-approve' }); await tick(); await personDecides('approved', PID); rel(); a = await pa;
  ok(a.b.superseded === true && a.b.status === 'approved' && a.b.check_id === PID && (await rows()).length === 1 && (await ver()) && (await alerts()) === 0, 'person approves in flight: superseded canonical approved, nothing written ' + JSON.stringify(a.b)); }
await reset(); await seedPending(); { const rel = holdFirstSettle(); const pa = call({ photos: P(7), outside: 3, key: 'key-flight-reject' }); await tick(); await personDecides('rejected', PID); rel(); a = await pa;
  ok(a.b.superseded === true && a.b.status === 'rejected' && a.b.check_id === PID && (await rows()).length === 1 && !(await ver()) && (await alerts()) === 0, 'person rejects in flight: superseded canonical rejected, nothing written ' + JSON.stringify(a.b)); }
// ---- the NEXT submission after a person's rejection is a normal pending one, never an approval
await reset(); await seedPending(); await personDecides('rejected', PID); a = await call({ photos: P(7), outside: 3, key: 'key-after-human' }); ok(a.b.status === 'needs_review' && !a.b.superseded && !(await ver()) && (await rows()).length === 2 && (await alerts()) === 1, 'new upload after a rejection: pending, not superseded, car unverified');
// ---- two distinct in-flight submissions from the same start state: the first lands, the second is superseded by it
await reset(); { const rel = holdFirstSettle(); const pa = call({ photos: P(7), outside: 3, key: 'key-two-AAAA' }); await tick(); const pb = call({ photos: P(7), outside: 3, key: 'key-two-BBBB' }); b = await pb; rel(); a = await pa;
  ok(b.b.status === 'needs_review' && !b.b.superseded && a.b.superseded === true && a.b.check_id === b.b.check_id && (await rows()).length === 1 && (await alerts()) === 1, 'two in-flight submissions: one row, one alert, loser gets the canonical id ' + JSON.stringify([a.b, b.b])); }
// ---- alert write failure: whole settlement rolls back, same key retries, exactly one alert
await reset(); await pool.query(`alter table public.ops_alerts add constraint zz_fail check (code <> 'ride_vehicle_review')`);
a = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' }); ok(a.s === 503 && (await rows()).length === 0, 'alert failure rolls the whole settlement back ' + JSON.stringify([a.s, a.b]));
await pool.query(`alter table public.ops_alerts drop constraint zz_fail`);
b = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' }); const b2 = await call({ photos: P(7), outside: 3, key: 'key-alert-fail' });
ok(b.s === 200 && b.b.status === 'needs_review' && b2.b.replay === true && b2.b.check_id === b.b.check_id && (await alerts()) === 1 && (await rows()).length === 1, 'retry same key: one check, one alert, replay adds none');
console.log(`EDGE v14 fixtures (${MODE}): passed=${pass} failed=${fail.length}${fail.length ? ' ' + JSON.stringify(fail) : ''}`);
await pool.end(); process.exit(fail.length ? 1 : 0);
