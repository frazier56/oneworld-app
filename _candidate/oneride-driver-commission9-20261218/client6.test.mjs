// Commission6 client fixture test (extends commission5). Usage: node client6.test.mjs <build dir> <data chunk file name>
// Runs the REAL shipped data chunk against a fake Supabase in BOTH states: 'pre' (privacy migration not applied: rpc missing, money columns readable)
// and 'post' (migration applied: money columns revoked -> 42501, role-checked rpc present). Roles: rider, booked driver, invited driver, stranger.
import fs from 'fs'; import path from 'path'; import os from 'os';
const dir = process.argv[2];
const dataFile = process.argv[3];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c5t-'));
fs.copyFileSync(path.join(dir, dataFile), path.join(tmp, 'data.mjs'));
let src = fs.readFileSync(path.join(tmp, 'data.mjs'), 'utf8').replace('"./index-DpAwH6VP.js"', '"./stub.mjs"'); fs.writeFileSync(path.join(tmp, 'data.mjs'), src);
const RID = 'rider-1', DRV = 'driver-1', DRV2 = 'driver-2', STR = 'stranger-1';
const MONEY = ['offer_amount','agreed_amount','paid_amount','driver_amount','payout_status','payout_failure_message','platform_fee','fee_rate'];
const base = { pickup:{}, dropoff:{}, stops:[], pickup_at:'2026-12-20T15:00:00Z', created_at:'2026-12-18T00:00:00Z', currency:'COP', note:'' };
const ROWS = [
  { ...base, id:'R1', rider_id:RID, booked_driver_id:DRV, status:'completed', price_mode:'offer', payment_rail:'card', payment_status:'paid', offer_amount:'100000', agreed_amount:'100000', paid_amount:'100000', driver_amount:'80000', platform_fee:'20000', fee_rate:'0.2', payout_status:'pending', payout_failure_message:null },
  { ...base, id:'R2', rider_id:RID, booked_driver_id:null, status:'open', price_mode:'offer', payment_rail:null, payment_status:null, offer_amount:'60000', agreed_amount:null, paid_amount:null, driver_amount:null, platform_fee:null, fee_rate:null, payout_status:null, payout_failure_message:null },
  { ...base, id:'R3', rider_id:RID, booked_driver_id:DRV, status:'booked', price_mode:'offer', payment_rail:'direct', payment_status:null, offer_amount:'50000', agreed_amount:'50000', paid_amount:null, driver_amount:null, platform_fee:null, fee_rate:null, payout_status:null, payout_failure_message:null },
  { ...base, id:'R4', rider_id:RID, booked_driver_id:DRV, status:'cancelled', price_mode:'offer', payment_rail:'wompi', payment_status:'paid', offer_amount:'90000', agreed_amount:'90000', paid_amount:'90000', driver_amount:'72000', platform_fee:'18000', fee_rate:'0.2', payout_status:'refund_due', payout_failure_message:'refund_due_ride_cancelled' },
  { ...base, id:'R5', rider_id:RID, booked_driver_id:DRV, status:'cancelled', price_mode:'offer', payment_rail:'wompi', payment_status:'refund_failed', offer_amount:'30000', agreed_amount:'30000', paid_amount:'30000', driver_amount:'24000', platform_fee:'6000', fee_rate:'0.2', payout_status:null, payout_failure_message:null }
];
const INV = [{ request_id:'R2', driver_id:DRV, state:'sent' }, { request_id:'R1', driver_id:DRV, state:'accepted' }, { request_id:'R3', driver_id:DRV, state:'accepted' }, { request_id:'R4', driver_id:DRV, state:'accepted' }, { request_id:'R5', driver_id:DRV, state:'accepted' }, { request_id:'R1', driver_id:DRV, state:'won' }, { request_id:'R4', driver_id:DRV, state:'won' }, { request_id:'R5', driver_id:DRV, state:'won' }];
let MODE = 'pre', UID = RID; const selects = [];
const pick = (r, cols) => { const o = {}; for (const c of cols) o[c] = r[c] ?? null; return o; };
function from(table) {
  let rows = table === 'ride_requests' ? ROWS : table === 'ride_request_drivers' ? INV : [];
  let cols = null, single = false;
  const b = { select(c) { cols = String(c).split(',').map(x => x.trim()); if (table === 'ride_requests') selects.push(cols); return b; },
    eq(k, v) { rows = rows.filter(r => r[k] === v); return b; }, in(k, v) { rows = rows.filter(r => v.includes(r[k])); return b; },
    order() { return b; }, limit() { return b; }, maybeSingle() { single = true; return b; },
    then(res, rej) { return Promise.resolve().then(() => {
      if (table === 'ride_requests' && MODE === 'post' && cols.some(c => MONEY.includes(c))) return { data: null, error: { code: '42501', message: 'permission denied for table ride_requests' } };
      const out = rows.map(r => cols ? pick(r, cols) : r);
      return { data: single ? (out[0] ?? null) : out, error: null }; }).then(res, rej); } };
  return b;
}
function rpc(name, args) {
  if (name === 'ride_money_for_me') {
    if (MODE === 'pre') return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.ride_money_for_me' } });
    const out = ROWS.filter(r => args.p_rides.includes(r.id) && (r.rider_id === UID || r.booked_driver_id === UID)).map(r => r.rider_id === UID
      ? { id: r.id, offer_amount: r.offer_amount, agreed_amount: r.agreed_amount, paid_amount: r.paid_amount, payment_status: r.payment_status, refund_due: r.payout_failure_message === 'refund_due_ride_cancelled' }
      : { id: r.id, driver_amount: r.driver_amount, payout_status: r.payout_status, payout_failure_message: r.payout_failure_message, agreed_amount: r.payment_rail && !['card','wompi'].includes(r.payment_rail) ? r.agreed_amount : null });
    return Promise.resolve({ data: out, error: null });
  }
  return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
}
fs.writeFileSync(path.join(tmp, 'stub.mjs'), 'export const s = globalThis.__s;');
globalThis.__s = { from, rpc, auth: { getSession: async () => ({ data: { session: { user: { id: UID } } } }) } };
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
let M; try { M = await import(path.join(tmp, 'data.mjs')); } catch (e) { console.log('FAIL import data chunk', e.message); process.exit(1); }
let pass = 0, fail = 0; const ck = (n, v, extra) => { (v ? pass++ : fail++); console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' ' + JSON.stringify(extra))); };
const nul = v => v == null;
const flat = x => JSON.stringify(x);
for (const mode of ['pre', 'post']) {
  MODE = mode;
  // post state: the client never even asks for a money column from the ride row
  selects.length = 0; UID = RID; await M.e('R1');
  if (mode === 'post') ck('post: no ride_requests SELECT names a money column', selects.every(c => !c.some(x => MONEY.includes(x))), selects);
  // RIDER on R1
  UID = RID; let r = await M.e('R1'); const row = r.request ?? r.ride ?? r;
  const R1 = row.id ? row : (r.request || row);
  const rr = R1;
  ck(mode + ' rider: sees own price paid', rr.paid_amount === 100000 && rr.offer_amount === 100000 && rr.agreed_amount === 100000, rr);
  ck(mode + ' rider: never receives driver_amount/platform_fee/fee_rate/payout_status', nul(rr.driver_amount) && nul(rr.platform_fee) && nul(rr.fee_rate) && nul(rr.payout_status), rr);
  // DRIVER on R1 (card rail)
  UID = DRV; r = await M.e('R1'); const dr = r.request ?? r.ride ?? r;
  ck(mode + ' driver: sees only what the driver receives (80000)', dr.driver_amount === 80000, dr);
  ck(mode + ' driver: never receives passenger price or fee fields on a card ride', nul(dr.offer_amount) && nul(dr.agreed_amount) && nul(dr.paid_amount) && nul(dr.platform_fee) && nul(dr.fee_rate), dr);
  ck(mode + ' driver: nothing in the row can reveal the 20 percent', !/"fee_rate"\s*:\s*0\.2|20000|"platform_fee"\s*:\s*\d/.test(flat(dr)), dr);
  // DRIVER on R3 (direct rail: no platform fee exists, agreed price is the driver's own money)
  r = await M.e('R3'); const d3 = r.request ?? r.ride ?? r;
  ck(mode + ' driver direct rail: agreed price shown, no offer/paid/fee', d3.agreed_amount === 50000 && nul(d3.paid_amount) && nul(d3.platform_fee) && nul(d3.fee_rate), d3);
  // INVITED driver on open R2 (not booked): no money at all
  UID = DRV; r = await M.e('R2'); const d2 = r.request ?? r.ride ?? r;
  ck(mode + ' invited driver on an open ride: no money fields', MOVES(d2), d2);
  // STRANGER
  UID = STR; r = await M.e('R1'); const sr = r.request ?? r.ride ?? r;
  ck(mode + ' stranger: no money fields', MOVES(sr), sr);
  // LISTS (history + asked/forMe): same rules on every row
  UID = RID; const hr = await M.I(RID); const rows = (hr.asRider ?? hr.rider ?? hr.asked ?? Object.values(hr).flat().filter(x => x && x.id));
  const all = rows.length ? rows : Object.values(hr).flat().filter(x => x && x.id);
  ck(mode + ' rider history: rows loaded and no driver money', all.length > 0 && all.every(x => nul(x.driver_amount) && nul(x.platform_fee) && nul(x.fee_rate)), all);
  UID = DRV; const hd = await M.I(DRV); const alld = Object.values(hd).flat().filter(x => x && x.id);
  ck(mode + ' driver history: rows loaded, no passenger price/paid/fee (agreed only on direct rail)', alld.length > 0 && alld.every(x => nul(x.offer_amount) && nul(x.paid_amount) && nul(x.platform_fee) && nul(x.fee_rate) && (nul(x.agreed_amount) || x.payment_rail === 'direct')), alld);
  const fm = await M.m(DRV); const allm = [...(fm.asked ?? []), ...(fm.forMe ?? [])];
  ck(mode + ' driver offers list: no passenger price anywhere (open offers carry no money)', allm.every(x => nul(x.paid_amount) && nul(x.platform_fee) && nul(x.fee_rate) && (x.status !== 'open' || nul(x.offer_amount))), allm);
  // ---- commission6: refund_due for the rider, driver payout for the driver, in BOTH server states ----
  UID = RID; const rh = await M.I(RID); const rall = Object.values(rh).flat().filter(x => x && x.id);
  const byId = (arr, id) => arr.find(x => x.id === id);
  ck(mode + ' rider history: cancelled paid Wompi ride carries refund_due=true (badge: Refund due)', byId(rall, 'R4') && byId(rall, 'R4').refund_due === true, byId(rall, 'R4'));
  ck(mode + ' rider history: ordinary paid ride is not refund_due', byId(rall, 'R1') && byId(rall, 'R1').refund_due !== true, byId(rall, 'R1'));
  ck(mode + ' rider history: refund_failed ride keeps payment_status for the badge', byId(rall, 'R5') && byId(rall, 'R5').payment_status === 'refund_failed', byId(rall, 'R5'));
  ck(mode + ' rider history: no payout_failure_message / payout_status / driver_amount leaks in any row', rall.every(x => nul(x.payout_failure_message) && nul(x.payout_status) && nul(x.driver_amount) && nul(x.platform_fee) && nul(x.fee_rate)), rall);
  UID = RID; const r4 = await M.e('R4'); const r4r = r4.request ?? r4.ride ?? r4;
  ck(mode + ' rider ride detail: R4 refund_due=true and no payout fields', r4r.refund_due === true && nul(r4r.payout_failure_message) && nul(r4r.driver_amount), r4r);
  UID = DRV; const dh2 = await M.I(DRV); const dall = Object.values(dh2).flat().filter(x => x && x.id);
  ck(mode + ' driver history: R1 shows driver_amount 80000 (driving card amount), no rider price', byId(dall, 'R1') && byId(dall, 'R1').driver_amount === 80000 && nul(byId(dall, 'R1').paid_amount) && nul(byId(dall, 'R1').offer_amount), byId(dall, 'R1'));
  ck(mode + ' driver history: R4 (cancelled, refund due) has driver_amount but NO refund_due marker and no rider price', byId(dall, 'R4') && byId(dall, 'R4').refund_due === undefined && nul(byId(dall, 'R4').paid_amount), byId(dall, 'R4'));
  ck(mode + ' driver: never receives refund_due on any row', dall.every(x => x.refund_due === undefined), dall);
}
function MOVES(x) { return MONEY.every(k => nul(x[k])); }
console.log(`${pass} pass ${fail} fail`); process.exit(fail ? 1 : 0);
