// Commission9 EXHAUSTIVE money-model test. Usage: node client9.test.mjs <build dir> <data chunk file name>
// Runs the REAL shipped data chunk (owMoney + owMM) over the full generated matrix:
//   role x ride status x payment rail x payment_status x payout_status x projection kind x server state.
// The expected answer comes from an independent first-principles SPEC written below (not from the implementation).
import fs from 'fs'; import path from 'path'; import os from 'os';
const dir = process.argv[2], dataFile = process.argv[3];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c9t-'));
fs.writeFileSync(path.join(tmp, 'data.mjs'), fs.readFileSync(path.join(dir, dataFile), 'utf8').replace('"./index-DpAwH6VP.js"', '"./stub.mjs"'));
const RID = 'rider-1', DRV = 'driver-1';
const base = { pickup:{}, dropoff:{}, stops:[], pickup_at:'2026-12-20T15:00:00Z', created_at:'2026-12-18T00:00:00Z', currency:'COP', note:'', price_mode:'offer' };
let CUR = null, MODE = 'post', KIND = 'full', UID = RID;
const err503 = { code:'503', message:'upstream unavailable' };
const MONEY = ['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate'];
function from(table) {
  let cols = null, single = false;
  const b = { select(c) { cols = String(c).split(',').map(x => x.trim()); return b; }, eq() { return b; }, in() { return b; }, order() { return b; }, limit() { return b; }, maybeSingle() { single = true; return b; },
    then(res, rej) { return Promise.resolve().then(() => {
      if (table === 'ride_requests') {
        if (cols.some(c => MONEY.includes(c))) {                // the compat money read (pre-migration)
          if (MODE === 'post') return { data: null, error: { code: '42501', message: 'permission denied' } };
          if (KIND === 'compat503') return { data: null, error: err503 };
          const row = { ...CUR };
          if (KIND === 'nullamt' || KIND === 'idonly') { row.paid_amount = null; row.driver_amount = null; row.agreed_amount = null; row.offer_amount = null; }
          if (KIND === 'zero') { row.paid_amount = 0; row.driver_amount = 0; }
          const out = Object.fromEntries(cols.map(c => [c, row[c] ?? null]));
          return { data: single ? out : [out], error: null };
        }
        const out = Object.fromEntries(cols.filter(c => !MONEY.includes(c)).map(c => [c, CUR[c] ?? null]));
        return { data: single ? out : [out], error: null };
      }
      return { data: single ? null : [], error: null }; }).then(res, rej); } };
  return b;
}
function rpc(name) {
  if (name !== 'ride_money_for_me') return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
  if (MODE === 'pre') return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ride_money_for_me' } });
  if (KIND === 'rpc503') return Promise.resolve({ data: null, error: err503 });
  if (KIND === 'rpcempty') return Promise.resolve({ data: [], error: null });
  if (KIND === 'rpcnodata') return Promise.resolve({ data: null, error: null });
  const r = CUR, id = r.id; const amt = { full:[30000, 24000], nullamt:[null, null], zero:[0, 0], partial:[30000, 24000], idonly:[null, null] }[KIND];
  if (KIND === 'idonly') return Promise.resolve({ data: [{ id }], error: null });
  const z = UID === RID ? { id, offer_amount:30000, agreed_amount:30000, paid_amount:amt[0], payment_status:r.payment_status } : { id, driver_amount:amt[1], agreed_amount:null, payment_status:r.payment_status };
  if (UID === RID) { if (KIND !== 'partial') z.refund_due = true; } else if (KIND !== 'partial') { z.payout_status = r.payout_status; z.payout_failure_message = null; }
  return Promise.resolve({ data: [z], error: null });
}
fs.writeFileSync(path.join(tmp, 'stub.mjs'), 'export const s = globalThis.__s;');
globalThis.__s = { from, rpc, auth: { getSession: async () => ({ data: { session: { user: { id: UID } } } }) } };
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
const M = await import(path.join(tmp, 'data.mjs'));
// ---- independent SPEC (first principles) ----
const PAYISH = ['paid','refunded','refund_failed'];
const pos = v => v != null && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0;
function specUnavailable(role, status, rail, ps, pst0, mode, kind) {
  const pst = (role === 'rider' || (mode === 'post' && (kind === 'idonly' || kind === 'partial'))) ? null : pst0;   // riders never receive payout_status (privacy rule); an ID-only/partial projection does not carry it
  if (['rpc503','rpcempty','rpcnodata','compat503'].includes(kind)) return true;       // a failed/empty read is never data
  const inApp = rail === 'card' || rail === 'wompi';
  const needs = inApp && (PAYISH.includes(ps) || pst === 'transferred');
  if (!needs) return false;
  let k = kind; if (mode === 'pre') k = ({ full:'full', nullamt:'nullamt', idonly:'nullamt', zero:'zero', partial:'full' })[kind];
  const has = { amountPaid: k === 'full' || k === 'partial' ? 30000 : k === 'zero' ? 0 : null, amountDrv: k === 'full' || k === 'partial' ? 24000 : k === 'zero' ? 0 : null,
    refundKey: !(mode === 'post' && (k === 'partial' || k === 'idonly')), payoutKey: !(mode === 'post' && (k === 'partial' || k === 'idonly')) };
  if (k === 'idonly' && mode === 'post') return true;
  if (role === 'rider') {
    if (PAYISH.includes(ps)) { if (!pos(has.amountPaid)) return true; if (status === 'cancelled' && ps !== 'refunded' && !has.refundKey) return true; }
    return false;
  }
  const needPos = (ps === 'paid' && status !== 'cancelled') || pst === 'transferred';
  if (PAYISH.includes(ps) || pst === 'transferred') { if (!has.payoutKey) return true; if (needPos && !pos(has.amountDrv)) return true; }
  return false;
}
let pass = 0, fail = 0; const fails = [];
const roles = ['rider','driver'], statuses = ['open','booked','in_progress','completed','cancelled'], rails = ['card','wompi','direct',null];
const pss = [null,'checkout','paid','refunded','refund_failed','weird_new'], psts = [null,'pending','pending_connect','failed','transferred','paid_out_new'];
const kindsPost = ['full','idonly','partial','nullamt','zero','rpc503','rpcempty','rpcnodata'], kindsPre = ['full','nullamt','idonly','zero','compat503'];
let n = 0;
for (const mode of ['post','pre']) for (const role of roles) for (const status of statuses) for (const rail of rails) for (const ps of pss) for (const pst of psts)
  for (const kind of (mode === 'post' ? kindsPost : kindsPre)) {
    MODE = mode; KIND = kind; UID = role === 'rider' ? RID : DRV;
    CUR = { ...base, id:'R1', rider_id:RID, booked_driver_id:DRV, status, payment_rail:rail, payment_status:ps, payout_status:pst, offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_failure_message:null };
    const r = await M.e('R1'); const ride = r.ride ?? r.request ?? r;
    const mm = M.owMM(ride); n++;
    const exp = specUnavailable(role, status, rail, ps, pst, mode, kind);
    const inApp = rail === 'card' || rail === 'wompi', needs = inApp && (PAYISH.includes(ps) || (role !== 'rider' && pst === 'transferred' && !(mode === 'post' && (kind === 'idonly' || kind === 'partial'))));
    const got = !!mm.unavailable;
    // expected unavailable flag for the model: spec-unavailable (failures flag even non-money states, matching the money_failed rule)
    const FAILK = ['rpc503','rpcempty','rpcnodata','compat503'].includes(kind);   // a failed read carries no state, so only the unavailable flag is judged
    let ok = got === exp && mm.role === role && (FAILK || mm.needsMoney === needs);
    // SAFETY INVARIANT: when the model says OK and money is needed, the numbers the UI may show are real (positive where spec demands it)
    if (ok && !got && needs) {
      if (role === 'rider' && PAYISH.includes(ps)) ok = pos(ride.paid_amount);
      if (role === 'driver' && ((ps === 'paid' && status !== 'cancelled') || pst === 'transferred')) ok = ok && pos(ride.driver_amount);
    }
    // CROSS-ELEMENT CONSISTENCY (Max addendum): heading, receipt, banner and History badge all read the one verdict
    const cw = status === 'cancelled' && rail === 'wompi' && PAYISH.includes(ps);
    if (mm.showAmount !== !mm.unavailable) ok = false;                                   // heading/receipt/card may show an amount iff the banner is absent
    if (cw && (mm.refund === 'unavailable') !== !!mm.unavailable) ok = false;            // badge says unavailable iff banner says unavailable
    if (!cw && mm.refund !== null) ok = false;                                           // no refund claim outside cancelled paid Wompi
    if (mm.refund === 'due' && (mm.unavailable || (role === 'rider' && !pos(ride.paid_amount)))) ok = false;   // never 'Refund due' without a verified fare
    const cell = `${mode} ${role} ${status} ${rail} ${ps} ${pst} ${kind}`;
    if (ok) pass++; else { fail++; if (fails.length < 25) fails.push(`${cell} exp=${exp} got=${got} mm=${JSON.stringify(mm)}`); }
  }
// Max's two named cases
const named = async (label, mode, kind, row, role, wantUn) => {
  MODE = mode; KIND = kind; UID = role === 'rider' ? RID : DRV;
  CUR = { ...base, id:'R1', rider_id:RID, booked_driver_id:DRV, offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_failure_message:null, ...row };
  const r = await M.e('R1'); const ride = r.ride ?? r.request ?? r; const mm = M.owMM(ride);
  const okk = !!mm.unavailable === wantUn; (okk ? pass++ : fail++); console.log((okk ? 'PASS ' : 'FAIL ') + label + (okk ? '' : ' ' + JSON.stringify(mm)));
};
await named('NAMED Max (a) ID-only reply on a booked paid rider ride is unavailable (never a blank Fare)', 'post', 'idonly', { status:'booked', payment_rail:'wompi', payment_status:'paid', payout_status:'pending' }, 'rider', true);
await named('NAMED Max (a2) ID-only reply on a booked paid driver ride is unavailable', 'post', 'idonly', { status:'booked', payment_rail:'wompi', payment_status:'paid', payout_status:'pending' }, 'driver', true);
await named('NAMED Max (b) cancelled Wompi refund_failed rider, null paid_amount (both server states) is unavailable', 'post', 'nullamt', { status:'cancelled', payment_rail:'wompi', payment_status:'refund_failed', payout_status:null }, 'rider', true);
await named('NAMED Max (b2) same, compat (pre) server state', 'pre', 'nullamt', { status:'cancelled', payment_rail:'wompi', payment_status:'refund_failed', payout_status:null }, 'rider', true);
await named('NAMED healthy cancelled Wompi paid rider is NOT unavailable (COP 30,000 / 24,000 case)', 'post', 'full', { status:'cancelled', payment_rail:'wompi', payment_status:'paid', payout_status:'refund_due' }, 'rider', false);
const named2 = async (label, mode, kind, row, role, want) => {
  MODE = mode; KIND = kind; UID = role === 'rider' ? RID : DRV;
  CUR = { ...base, id:'R1', rider_id:RID, booked_driver_id:DRV, offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_failure_message:null, ...row };
  const r = await M.e('R1'); const ride = r.ride ?? r.request ?? r; const mm = M.owMM(ride);
  const okk = Object.entries(want).every(([k, v]) => mm[k] === v); (okk ? pass++ : fail++); console.log((okk ? 'PASS ' : 'FAIL ') + label + (okk ? '' : ' ' + JSON.stringify(mm)));
};
const cwr = { status:'cancelled', payment_rail:'wompi', payment_status:'paid', payout_status:'refund_due' };
await named2("NAMED addendum (a) History badge: cancelled paid Wompi, partial reply paid_amount null + refund_due true => 'Refund status unavailable'", 'post', 'nullamt', cwr, 'rider', { unavailable:true, refund:'unavailable', showAmount:false });
await named2("NAMED addendum (a) History badge: healthy reply => 'Refund due' with COP 30,000", 'post', 'full', cwr, 'rider', { unavailable:false, refund:'due', showAmount:true });
await named2("NAMED addendum (b) driver partial (driver_amount, NO payout_status) => unavailable everywhere (heading+receipt+banner)", 'post', 'partial', { status:'booked', payment_rail:'wompi', payment_status:'paid', payout_status:'pending' }, 'driver', { unavailable:true, showAmount:false });
await named2("NAMED addendum (b) rider partial on a cancelled paid ride (no refund_due key) => unavailable (no agreed price / refund beside the warning)", 'post', 'partial', cwr, 'rider', { unavailable:true, showAmount:false });
console.log(`cells=${n}`); for (const f of fails) console.log('FAILCELL ' + f);
console.log(`${pass} pass ${fail} fail`); process.exit(fail ? 1 : 0);
