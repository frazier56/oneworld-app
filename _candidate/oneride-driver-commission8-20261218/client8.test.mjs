// Commission8 client fixture test (commission7 suite + completeness table per role x payment state, Max supplement 36497): FAILED reads must never look like ABSENT data. Usage: node client7.test.mjs <build dir> <data chunk file name>
// Runs the REAL shipped data chunk against a fake Supabase with injected failures (503 and network failure) on every money/refund reader,
// as rider and driver, in BOTH server states: 'pre' (privacy migration not applied) and 'post' (applied). Healthy reads must be unchanged.
import fs from 'fs'; import path from 'path'; import os from 'os';
const dir = process.argv[2], dataFile = process.argv[3];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c7t-'));
fs.writeFileSync(path.join(tmp, 'data.mjs'), fs.readFileSync(path.join(dir, dataFile), 'utf8').replace('"./index-DpAwH6VP.js"', '"./stub.mjs"'));
const RID = 'rider-1', DRV = 'driver-1';
const MONEY = ['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate'];
const base = { pickup:{}, dropoff:{}, stops:[], pickup_at:'2026-12-20T15:00:00Z', created_at:'2026-12-18T00:00:00Z', currency:'COP', note:'' };
const ROWS = [{ ...base, id:'R5', rider_id:RID, booked_driver_id:DRV, status:'cancelled', price_mode:'offer', payment_rail:'wompi', payment_status:'paid',
  offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_status:'refund_due', payout_failure_message:'refund_due_ride_cancelled' }];
const CANC = { actor_id:RID, actor_role:'rider', reason_code:'other', reason_note:null, fault_side:'rider', fee_pct:20, fee_amount:'6000', fee_collected:true, paid_amount:'30000', refund_amount:'24000', needs_review:false, created_at:'2026-12-18T01:00:00Z' };
const REFS = [{ id:'rf1', kind:'cancel_refund', requested_by:RID, reason_code:'other', status:'review', amount:'24000', refunded_amount:null, refunded_at:null, reference:null, resolution_note:null, created_at:'2026-12-18T01:00:00Z', wants_refund:true }];
let MODE = 'pre', UID = RID, FAIL = {};   // FAIL.hang: the cancellation read never answers   // FAIL keys: rpc, compat, canc, refs, net
const err503 = { code: '503', message: 'upstream unavailable' };
function from(table) {
  let rows = table === 'ride_requests' ? ROWS : table === 'ride_cancellations' ? [CANC] : table === 'ride_refund_requests' ? REFS : table === 'ride_request_drivers' ? [{ request_id:'R5', driver_id:'driver-1', state:'won' }] : [];
  let cols = null, single = false;
  const b = { select(c) { cols = String(c).split(',').map(x => x.trim()); return b; }, eq(k, v) { if (table === 'ride_requests' || table === 'ride_request_drivers') rows = rows.filter(r => r[k] === v); return b; },
    in(k, v) { rows = rows.filter(r => v.includes(r[k])); return b; }, order() { return b; }, limit() { return b; }, maybeSingle() { single = true; return b; },
    then(res, rej) { return Promise.resolve().then(() => {
      if (FAIL.net && table !== 'ride_requests') throw new TypeError('Failed to fetch');
      if (table === 'ride_cancellations' && FAIL.hang) return new Promise(() => {});
      if (table === 'ride_cancellations' && FAIL.canc) return { data: null, error: err503 };
      if (table === 'ride_refund_requests' && FAIL.refs) return { data: null, error: err503 };
      if (table === 'ride_requests' && cols.some(c => MONEY.includes(c))) {
        if (MODE === 'post') return { data: null, error: { code: '42501', message: 'permission denied' } };
        if (FAIL.compat) return { data: null, error: err503 };
      }
      const out = rows.map(r => cols ? Object.fromEntries(cols.map(c => [c, r[c] ?? null])) : r);
      return { data: single ? (out[0] ?? null) : out, error: null }; }).then(res, rej); } };
  return b;
}
function rpc(name, args) {
  if (name !== 'ride_money_for_me') return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
  if (MODE === 'pre') return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ride_money_for_me' } });
  if (FAIL.rpc === '503') return Promise.resolve({ data: null, error: err503 });
  if (FAIL.rpc === 'empty') return Promise.resolve({ data: [], error: null });
  if (FAIL.rpc === 'nodata') return Promise.resolve({ data: null, error: null });
  const r = ROWS[0];
  return Promise.resolve({ data: [UID === RID ? { id: r.id, offer_amount: r.offer_amount, agreed_amount: r.agreed_amount, paid_amount: r.paid_amount, payment_status: r.payment_status, refund_due: true }
    : { id: r.id, driver_amount: r.driver_amount, payout_status: r.payout_status, payout_failure_message: r.payout_failure_message, agreed_amount: null }], error: null });
}
fs.writeFileSync(path.join(tmp, 'stub.mjs'), 'export const s = globalThis.__s;');
globalThis.__s = { from, rpc, auth: { getSession: async () => ({ data: { session: { user: { id: UID } } } }) } };
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
const M = await import(path.join(tmp, 'data.mjs'));
let pass = 0, fail = 0; const ck = (n, v, extra) => { (v ? pass++ : fail++); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' ' + JSON.stringify(extra))); };
const nul = v => v == null;
for (const mode of ['pre', 'post']) {
  MODE = mode;
  for (const role of ['rider', 'driver']) {
    UID = role === 'rider' ? RID : DRV;
    const detail = async () => { const r = await M.e('R5'); return r.ride ?? r.request ?? r; };
    const hist = async () => { const h = await M.I(UID); return Object.values(h).flat().filter(x => x && x.id).find(x => x.id === 'R5'); };
    // HEALTHY: unchanged, no failed marker, real numbers
    FAIL = {}; let d = await detail(), hh = await hist();
    ck(`${mode} ${role} healthy: money loaded, money_failed not set`, !d.money_failed && !hh.money_failed && (role === 'rider' ? d.paid_amount === 30000 : d.driver_amount === 24000), d);
    // MONEY PROJECTION FAILS (the cases that used to silently drop money)
    const cases = mode === 'post' ? [['rpc 503', { rpc: '503' }], ['rpc returns no rows', { rpc: 'empty' }], ['rpc returns null data', { rpc: 'nodata' }]] : [['compat read 503', { compat: true }]];
    for (const [nm, f] of cases) {
      FAIL = f; d = await detail(); hh = await hist();
      ck(`${mode} ${role} ${nm}: ride row marked money_failed (detail and history)`, d.money_failed === true && hh.money_failed === true, { d, hh });
      ck(`${mode} ${role} ${nm}: no amount survives or is invented (null, never 0)`, MONEY.every(k => nul(d[k]) || k === 'payout_status') && nul(d.paid_amount) && nul(d.driver_amount), d);
      ck(`${mode} ${role} ${nm}: no refund_due claim from a failed read`, d.refund_due !== true && hh.refund_due !== true, d);
    }
  }
  // REFUND / CANCELLATION DETAIL READER (rider and driver use the same reader)
  FAIL = {}; let u = await M.h('R5');
  ck(`${mode} detail healthy: cancellation 24000 refund / 6000 fee, no failed flags`, u.cancellation && u.cancellation.refund_amount === 24000 && u.cancellation.fee_amount === 6000 && u.cancellation_failed === false && u.refunds_failed === false && u.refunds.length === 1, u);
  FAIL = { canc: true }; u = await M.h('R5');
  ck(`${mode} detail cancellation read 503: cancellation_failed, cancellation null (never an invented record)`, u.cancellation_failed === true && u.cancellation === null && u.refunds_failed === false, u);
  FAIL = { refs: true }; u = await M.h('R5');
  ck(`${mode} detail refunds read 503: refunds_failed, cancellation still loaded`, u.refunds_failed === true && u.refunds.length === 0 && u.cancellation && u.cancellation_failed === false, u);
  FAIL = { canc: true, refs: true }; u = await M.h('R5');
  ck(`${mode} detail both reads 503: both failed flags`, u.cancellation_failed === true && u.refunds_failed === true, u);
  FAIL = { hang: true }; const t0 = Date.now(); u = await M.h('R5');
  ck(`${mode} detail cancellation read that never answers: gives up in about 10 s as cancellation_failed, refunds still loaded`, u.cancellation_failed === true && u.refunds.length === 1 && u.refunds_failed === false && Date.now() - t0 < 13000 && Date.now() - t0 >= 9000, { u, ms: Date.now() - t0 });
  FAIL = { net: true }; let threw = false; try { await M.h('R5'); } catch { threw = true; }
  ck(`${mode} detail network failure: reader throws (the screen turns that into the failed state, never 'absent')`, threw);
}

// ---- commission8: COMPLETENESS table per role x payment state (ID-only / partial / full projection, both server states) ----
// spec: [key, mustBeNonNull] required to render that state's money sentence. Empty = nothing required (pending/failed/direct amounts may be empty).
const CELLS = [
  { n:'rider paid (booked)',            role:'rider',  ov:{ status:'booked',    payment_status:'paid',     payment_rail:'wompi', payout_status:'pending' },         req:[['paid_amount',1]] },
  { n:'rider paid (cancelled)',         role:'rider',  ov:{ status:'cancelled', payment_status:'paid',     payment_rail:'wompi' },                                   req:[['paid_amount',1],['refund_due',0]] },
  { n:'rider refunded (cancelled)',     role:'rider',  ov:{ status:'cancelled', payment_status:'refunded', payment_rail:'wompi' },                                   req:[['paid_amount',1]] },
  { n:'rider pending (open)',           role:'rider',  ov:{ status:'open',      payment_status:'pending',  payment_rail:'wompi' },                                   req:[] },
  { n:'rider failed (open)',            role:'rider',  ov:{ status:'open',      payment_status:'failed',   payment_rail:'wompi' },                                   req:[] },
  { n:'rider direct rail paid (booked)',role:'rider',  ov:{ status:'booked',    payment_status:'paid',     payment_rail:'direct' },                                  req:[] },
  { n:'driver paid (booked)',           role:'driver', ov:{ status:'booked',    payment_status:'paid',     payment_rail:'wompi', payout_status:'pending' },         req:[['driver_amount',1],['payout_status',0]] },
  { n:'driver paid+transferred (completed)', role:'driver', ov:{ status:'completed', payment_status:'paid', payment_rail:'wompi', payout_status:'transferred' },    req:[['driver_amount',1],['payout_status',0]] },
  { n:'driver paid (cancelled)',        role:'driver', ov:{ status:'cancelled', payment_status:'paid',     payment_rail:'wompi', payout_status:'refund_due' },      req:[['driver_amount',0],['payout_status',0]] },
  { n:'driver refunded (cancelled)',    role:'driver', ov:{ status:'cancelled', payment_status:'refunded', payment_rail:'wompi', payout_status:'refund_due' },      req:[['driver_amount',0],['payout_status',0]] },
  { n:'driver pending (open)',          role:'driver', ov:{ status:'open',      payment_status:'pending',  payment_rail:'wompi', payout_status:null },               req:[] },
  { n:'driver direct rail paid (booked)',role:'driver',ov:{ status:'booked',    payment_status:'paid',     payment_rail:'direct', payout_status:null },              req:[] },
];
const BASE0 = JSON.stringify(ROWS[0]);
const fullZ = (role, c) => role === 'rider' ? { id:'R5', offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', payment_status:c.ov.payment_status, refund_due:true }
  : { id:'R5', driver_amount:'24000', payout_status:c.ov.payout_status ?? 'pending', payout_failure_message:null, agreed_amount:null };
const origRpc = globalThis.__s.rpc;
for (const mode of ['pre', 'post']) {
  MODE = mode;
  for (const c of CELLS) {
    UID = c.role === 'rider' ? RID : DRV; FAIL = {};
    const detail = async () => { const r = await M.e('R5'); return r.ride ?? r.request ?? r; };
    const setRow = (money) => { Object.assign(ROWS[0], JSON.parse(BASE0), c.ov, { offer_amount:null, agreed_amount:null, paid_amount:null, driver_amount:null }, money); };
    const run1 = async (zOrRow) => {   // post: rpc answer z; pre: money columns of the compat read
      if (mode === 'post') { setRow({}); globalThis.__s.rpc = async () => ({ data: [zOrRow], error: null }); }
      else { setRow(zOrRow); globalThis.__s.rpc = origRpc; }
      const d = await detail(); globalThis.__s.rpc = origRpc; return !!d.money_failed;
    };
    const z = fullZ(c.role, c);
    const pre = (zz) => c.role === 'rider' ? { offer_amount:zz.offer_amount ?? null, agreed_amount:zz.agreed_amount ?? null, paid_amount:zz.paid_amount ?? null, payout_failure_message: zz.refund_due === false ? null : 'refund_due_ride_cancelled' }
      : { driver_amount:zz.driver_amount ?? null, payout_status:zz.payout_status ?? null, payout_failure_message:null };
    ck(`${mode} ${c.n}: FULL projection is healthy (money_failed not set)`, (await run1(mode === 'post' ? z : pre(z))) === false);
    const idOnly = mode === 'post' ? { id:'R5' } : pre({ id:'R5' });
    const exp = mode === 'post' ? c.req.length > 0 : c.req.some(r => r[1]);   // compat read always carries the keys (null), so only non-null requirements can fail there
    ck(`${mode} ${c.n}: ID-only/empty projection ${exp ? 'is a FAILED state' : 'is fine (nothing non-null required in this state/server state)'}`, (await run1(idOnly)) === exp);
    for (const [k, nn] of c.req) {
      if (mode === 'post') {
        const zp = { ...z }; delete zp[k];
        ck(`${mode} ${c.n}: PARTIAL projection without ${k} is a FAILED state`, (await run1(zp)) === true);
        if (nn) { const zn = { ...z, [k]: null }; ck(`${mode} ${c.n}: ${k} present but null is a FAILED state`, (await run1(zn)) === true); }
      } else if (nn) {
        const zn = { ...z, [k]: null }; ck(`${mode} ${c.n}: PARTIAL (${k} null) is a FAILED state`, (await run1(pre(zn))) === true);
      }
    }
  }
}
Object.assign(ROWS[0], JSON.parse(BASE0));
console.log(`${pass} pass ${fail} fail`); process.exit(fail ? 1 : 0);
