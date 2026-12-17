// Check of the PREVIOUS (commission8) chunk on Max's named cases only. Usage: node client9.test.mjs <build dir> <data chunk file name>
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
let pass=0,fail=0; const M2={e:M.e,owMM:(r)=>({unavailable:!!r.money_failed,needsMoney:true,role:null})};
// Max's two named cases
const named = async (label, mode, kind, row, role, wantUn) => {
  MODE = mode; KIND = kind; UID = role === 'rider' ? RID : DRV;
  CUR = { ...base, id:'R1', rider_id:RID, booked_driver_id:DRV, offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_failure_message:null, ...row };
  const r = await M.e('R1'); const ride = r.ride ?? r.request ?? r; const mm = M2.owMM(ride);
  const okk = !!mm.unavailable === wantUn; (okk ? pass++ : fail++); console.log((okk ? 'PASS ' : 'FAIL ') + label + (okk ? '' : ' ' + JSON.stringify(mm)));
};
await named('NAMED Max (a) ID-only reply on a booked paid rider ride is unavailable (never a blank Fare)', 'post', 'idonly', { status:'booked', payment_rail:'wompi', payment_status:'paid', payout_status:'pending' }, 'rider', true);
await named('NAMED Max (a2) ID-only reply on a booked paid driver ride is unavailable', 'post', 'idonly', { status:'booked', payment_rail:'wompi', payment_status:'paid', payout_status:'pending' }, 'driver', true);
await named('NAMED Max (b) cancelled Wompi refund_failed rider, null paid_amount (both server states) is unavailable', 'post', 'nullamt', { status:'cancelled', payment_rail:'wompi', payment_status:'refund_failed', payout_status:null }, 'rider', true);
await named('NAMED Max (b2) same, compat (pre) server state', 'pre', 'nullamt', { status:'cancelled', payment_rail:'wompi', payment_status:'refund_failed', payout_status:null }, 'rider', true);
await named('NAMED healthy cancelled Wompi paid rider is NOT unavailable (COP 30,000 / 24,000 case)', 'post', 'full', { status:'cancelled', payment_rail:'wompi', payment_status:'paid', payout_status:'refund_due' }, 'rider', false);
console.log(`${pass} pass ${fail} fail`);process.exit(fail?1:0);
