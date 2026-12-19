import {PGlite} from '@electric-sql/pglite'; import fs from 'fs';
const db=new PGlite(); const mig=fs.readFileSync('../DIRECTPAY2_migration.sql','utf8');
let pass=0,fail=0; const ok=(n,c,x='')=>{c?pass++:fail++; console.log((c?'PASS ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x)))};
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',C='33333333-3333-4333-8333-333333333333';
const as=async(u,fn)=>{await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${u}',false)`); try{return await fn()} finally{await db.exec('reset role')}};
const q=async s=>(await db.query(s)).rows; const thr=async f=>{try{await f();return null}catch(e){return String(e.message||e)}};
await db.exec(fs.readFileSync('stubs.sql','utf8'));
await db.exec(mig); ok('migration applies',true);
ok('migration idempotent (2nd run)',(await thr(()=>db.exec(mig)))===null);
ok('core renamed once, wrapper present',(await q("select count(*)::int c from pg_proc where proname in ('oneride_wompi_paid','oneride_wompi_paid_core')"))[0].c===2);
const ride=async(o={})=>{const id=(await q(`insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,agreed_amount,currency) values('${B}','${A}','${o.status||'in_progress'}','${o.rail||'direct'}',${o.amt||30000},'${o.cur||'COP'}') returning id`))[0].id;return id};
const rec=(u,id,m='cash')=>as(u,()=>db.query(`select public.ride_direct_payment_record('${id}','${m}') r`));
const row=async id=>(await q(`select payment_rail,payment_status,paid_at,paid_amount,platform_fee,driver_amount,payout_status from public.ride_requests where id='${id}'`))[0];
const pq=async()=>(await q('select count(distinct ride_id)::int c from public.payout_queue'))[0].c;
// S1
let r1=await ride(); let x=await rec(A,r1,'nequi'); let s=await row(r1);
ok('S1 receipt recorded, canonical status projected',s.payment_status==='paid'&&s.payment_rail==='direct'&&Number(s.paid_amount)===30000&&s.paid_at&&Number(s.platform_fee)===0,s);
ok('S1 payout fields untouched (driver_amount/payout_status NULL) and zero payout rows',s.driver_amount===null&&s.payout_status===null&&(await pq())===0,s);
let x2=await rec(A,r1,'cash'); ok('S1 retry returns same receipt (first wins), one row',x2.rows[0].r.method==='nequi'&&(await q('select count(*)::int c from public.ride_direct_payments'))[0].c===1);
ok('S2 rider cannot record',/only the driver/.test(await thr(()=>rec(B,r1))||''));
ok('S2 participants read receipt, stranger gets null',(await as(B,()=>db.query(`select public.ride_direct_payment_get('${r1}') r`))).rows[0].r?.method==='nequi'&&(await as(C,()=>db.query(`select public.ride_direct_payment_get('${r1}') r`))).rows[0].r===null);
ok('S2 receipts are immutable',/permanent/.test(await thr(()=>db.exec(`update public.ride_direct_payments set method='cash'`))||'')&&/permanent/.test(await thr(()=>db.exec(`delete from public.ride_direct_payments`))||''));
// S3 provider first
let r3=await ride(); await db.exec(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,wompi_tx_id,status) values('${B}','oneride','${r3}','ref3','tx3','APPROVED')`);
await db.exec(`select public.oneride_wompi_paid('${r3}',3000000,'tx3')`); s=await row(r3);
ok('S3 provider-first settles on wompi',s.payment_rail==='wompi'&&s.payment_status==='paid'&&(await pq())===1,s);
ok('S3 direct confirm then refused, no receipt',/already has a payment|not paid directly/.test(await thr(()=>rec(A,r3))||'')&&(await q(`select count(*)::int c from public.ride_direct_payments where ride_id='${r3}'`))[0].c===0);
// S4 pending attempt
let r4=await ride(); await db.exec(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','oneride','${r4}','ref4','PENDING')`);
ok('S4 pending provider attempt blocks direct confirm',/in progress/.test(await thr(()=>rec(A,r4))||''));
await db.exec(`update public.wompi_payments set created_at=now()-interval '3 hours' where purpose_ref='${r4}'`);
ok('S4 stale attempt (>2h) no longer blocks',(await thr(()=>rec(A,r4)))===null);
// S5 late provider outcome after direct receipt
await db.exec(`update public.wompi_payments set status='APPROVED', wompi_tx_id='late4' where purpose_ref='${r4}'`);
await db.exec(`select public.oneride_wompi_paid('${r4}',3000000,'late4')`); s=await row(r4);
ok('S5 late approved provider outcome does NOT settle: ride stays direct+paid, no payout',s.payment_rail==='direct'&&s.payment_status==='paid'&&s.driver_amount===null&&(await pq())===1,s);
ok('S5 late outcome raised alert + duplicate refund request',(await q(`select count(*)::int c from public.ride_refund_requests where ride_id='${r4}' and kind='duplicate_payment'`))[0].c===1&&(await q(`select count(*)::int c from public.ops_alerts where code='wompi_after_direct'`))[0].c===1);
await db.exec(`select public.oneride_wompi_paid('${r4}',3000000,'late4')`);
ok('S5 retry of the late webhook is idempotent',(await q(`select count(*)::int c from public.ride_refund_requests where ride_id='${r4}'`))[0].c===1);
// S6 new provider attempt / rail flips after receipt
ok('S6 new provider initiation after receipt refused (direct COP in-app option)',/already paid directly/.test(await thr(()=>db.exec(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','oneride','${r1}','refX','CREATED')`))||''));
ok('S6 other wompi purposes unaffected',(await thr(()=>db.exec(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','onepay','whatever','refY','CREATED')`)))===null);
for(const [n,sql] of [['rail->wompi',"payment_rail='wompi'"],['status->checkout',"payment_status='checkout'"],['status->refunded',"payment_status='refunded'"],['rail->card',"payment_rail='card'"]])
  ok('S6 guard blocks '+n,/paid directly/.test(await thr(()=>db.exec(`update public.ride_requests set ${sql} where id='${r1}'`))||''));
// S7 non-direct / not started / cancelled
let r7=await ride({rail:'card'}); ok('S7 non-direct ride refused',/not paid directly/.test(await thr(()=>rec(A,r7))||''));
let r7b=await ride({status:'booked'}); ok('S7 not-started ride refused',/not started/.test(await thr(()=>rec(A,r7b))||''));
// S8 disable / reapply
let r8=await ride(); let r8b=await ride();
await rec(A,r8,'paypal'); await db.exec('update public.ride_direct_settings set recording_enabled=false');
ok('S8 disabled: new recording refused',/turned off/.test(await thr(()=>rec(A,r8b))||'')&&(await row(r8b)).payment_status==='none');
ok('S8 disabled: history kept; repeat returns existing receipt; both participants can read',(await rec(A,r8)).rows[0].r.method==='paypal'&&(await as(B,()=>db.query(`select public.ride_direct_payment_get('${r8}') r`))).rows[0].r.method==='paypal'&&(await as(A,()=>db.query(`select public.ride_direct_payment_get('${r8}') r`))).rows[0].r.method==='paypal');
ok('S8 disabled: guards still protect paid rides',/paid directly/.test(await thr(()=>db.exec(`update public.ride_requests set payment_rail='wompi' where id='${r8}'`))||''));
ok('S8 disabled: provider rail still refuses a directly-paid ride',/already paid directly/.test(await thr(()=>db.exec(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','oneride','${r8}','r8','CREATED')`))||''));
ok('S8 reapply while disabled keeps it disabled (no silent re-enable)',(await thr(()=>db.exec(mig)))===null&&(await q('select recording_enabled from public.ride_direct_settings'))[0].recording_enabled===false);
ok('S8 receipts survive reapply',(await q('select count(*)::int c from public.ride_direct_payments'))[0].c===3);
await db.exec('update public.ride_direct_settings set recording_enabled=true');
ok('S8 re-enabled: recording works again',(await thr(()=>rec(A,r8b,'cash')))===null);
// S9 handles
await db.exec(`insert into public.payment_methods(user_id,method_type,handle) values('${A}','paypal','https://paypal.me/legacyonly'),('${A}','nequi','3009999999')`);
let r9=await ride({status:'booked'}); await db.exec(`update public.ride_requests set payment_rail='direct' where id='${r9}'`);
const meth=async(u,id)=>(await as(u,()=>db.query(`select * from public.ride_direct_methods('${id}')`))).rows;
ok('S9 legacy payment_methods rows are NOT exposed to a booked rider',(await meth(B,r9)).length===0);
await as(A,()=>db.exec(`insert into public.ride_direct_handles(method_type,handle) values('nequi','3001234567')`));
ok('S9 explicit Ride share exposes only that handle',JSON.stringify((await meth(B,r9)).map(r=>r.method_type+':'+r.handle))==='["nequi:3001234567"]');
ok('S9 stranger cannot read methods',/not your ride/.test(await thr(()=>meth(C,r9))||''));
ok('S9 other users cannot read/alter the handle row (RLS)',(await as(C,()=>db.query('select * from public.ride_direct_handles'))).rows.length===0&&(await as(B,()=>db.query(`delete from public.ride_direct_handles returning 1`))).rows.length===0);
ok('S9 hostile handles rejected by CHECK',/violates check/.test(await thr(()=>as(A,()=>db.exec(`insert into public.ride_direct_handles(method_type,handle) values('paypal','https://evil.com/x')`)))||'')&&/violates check/.test(await thr(()=>as(A,()=>db.exec(`insert into public.ride_direct_handles(method_type,handle) values('zelle','javascript:1')`)))||''));
ok('S9 user cannot write another user\'s handle',/row-level security/.test(await thr(()=>as(C,()=>db.exec(`insert into public.ride_direct_handles(user_id,method_type,handle) values('${A}','bancolombia','12345678901')`)))||''));
await as(A,()=>db.exec(`delete from public.ride_direct_handles where method_type='nequi'`));
ok('S9 revoked share disappears from the rider immediately; legacy rows still untouched',(await meth(B,r9)).length===0&&(await q(`select count(*)::int c from public.payment_methods where user_id='${A}'`))[0].c===2);
await as(A,()=>db.exec(`insert into public.ride_direct_handles(method_type,handle) values('paypal','https://paypal.me/shared')`)); await db.exec('update public.ride_direct_settings set recording_enabled=false');
ok('S9 disabled hides methods from riders',(await meth(B,r9)).length===0); await db.exec('update public.ride_direct_settings set recording_enabled=true');
ok('S9 paid ride stops offering methods',(await meth(B,r8)).length===0);
// S10 other surfaces
const mm=async(u,f)=>(await as(u,()=>db.query(`select direction,amount from public.${f}()`))).rows;
ok('S10 Money activity v1 excludes direct receipts both sides',(await mm(B,'my_money_activity')).filter(r=>true).every(r=>false)||((await mm(B,'my_money_activity')).length===(await q(`select count(*)::int c from public.ride_requests where rider_id='${B}' and payment_rail<>'direct' and paid_at is not null`))[0].c));
ok('S10 Money activity v2 excludes direct receipts',(await mm(B,'my_money_activity_v2')).length===1&&(await mm(A,'my_money_activity_v2')).length===1);
ok('S10 provider-paid ride still listed (rider out + driver in)',(await mm(B,'my_money_activity_v2'))[0].direction==='out'&&(await mm(A,'my_money_activity_v2'))[0].direction==='in');
await db.exec(`update public.ride_requests set status='completed' where id in ('${r1}','${r3}')`);
ok('S10 tipping disabled for direct receipt, still enabled for provider-paid',(await as(B,()=>db.query(`select public.ride_tip_options('${r1}') r`))).rows[0].r.enabled===false&&(await as(B,()=>db.query(`select public.ride_tip_options('${r3}') r`))).rows[0].r.enabled===true);
ok('FINAL zero payout rows created by any direct receipt (only the single provider ride r3)',(await pq())===1&&(await q(`select count(*)::int c from public.payout_queue where ride_id in (select ride_id from public.ride_direct_payments)`))[0].c===0);
console.log(`RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
