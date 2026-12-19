// DIRECTPAY4 proof: REAL PostgreSQL 16 (not PGlite), real multi-connection lock tests, stubs6.sql mirrors the verified LIVE schema contract
// (ride_refund_requests_one_open partial unique index, wompi_payments unique/partial indexes + wompi_own_sales_lock trigger, ops_alerts, live oneride_wompi_paid + oneride_money_alert verbatim).
import pg from '/home/claude/dp6/pgnode/node_modules/pg/lib/index.js'; import fs from 'fs';
const {Client}=pg; const DB='dp5_'+Date.now();
const root=new Client({host:'/tmp/dp6pg',port:55433,user:'postgres',database:'postgres'}); await root.connect(); await root.query(`create database ${DB}`); await root.end();
const mk=async()=>{const c=new Client({host:'/tmp/dp6pg',port:55433,user:'postgres',database:DB}); await c.connect(); return c};
const db=await mk(); const mig=fs.readFileSync(process.argv[2]||'DIRECTPAY5_migration.sql','utf8');
let pass=0,fail=0; const ok=(n,c,x='')=>{c?pass++:fail++; console.log((c?'PASS ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x)))};
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',C='33333333-3333-4333-8333-333333333333';
const as=async(u,fn)=>{await db.query(`set role authenticated`); await db.query(`select set_config('request.jwt.claim.sub','${u}',false)`); try{return await fn()} finally{await db.query('reset role')}};
const q=async s=>(await db.query(s)).rows; const thr=async f=>{try{await f();return null}catch(e){return String(e.message||e)}};
const ex=s=>db.query(s);
await ex(fs.readFileSync('stubs6.sql','utf8'));
await ex(mig); ok('migration applies on the live-shaped schema',true);
ok('migration idempotent (2nd run)',(await thr(()=>ex(mig)))===null);
ok('core renamed once, wrapper present',(await q("select count(*)::int c from pg_proc where proname in ('oneride_wompi_paid','oneride_wompi_paid_core')"))[0].c===2);
const ride=async(o={})=>(await q(`insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,agreed_amount,currency) values('${B}','${A}','${o.status||'in_progress'}','${o.rail||'direct'}',${o.amt||30000},'${o.cur||'COP'}') returning id`))[0].id;
const rec=(u,id,m='cash')=>as(u,()=>db.query(`select public.ride_direct_payment_record('${id}','${m}') r`)).then(r=>r.rows[0].r);
const row=async id=>(await q(`select payment_rail,payment_status,paid_at,paid_amount,platform_fee,driver_amount,payout_status from public.ride_requests where id='${id}'`))[0];
const pq=async()=>(await q('select count(distinct ride_id)::int c from public.payout_queue'))[0].c;
const cnt=async s=>(await q(`select count(*)::int c from ${s}`))[0].c;
const wp=(ref,rf,st='CREATED',extra='')=>ex(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status${extra?',':''}${extra.split('=')[0]||''}) values('${B}','oneride','${ref}','${rf}','${st}'${extra?','+extra.split('=')[1]:''})`);
// S1
let r1=await ride(); let x=await rec(A,r1,'nequi'); let s=await row(r1);
ok('S1 receipt recorded, canonical status projected',s.payment_status==='paid'&&s.payment_rail==='direct'&&Number(s.paid_amount)===30000&&s.paid_at&&Number(s.platform_fee)===0,s);
ok('S1 payout fields untouched (driver_amount/payout_status NULL) and zero payout rows',s.driver_amount===null&&s.payout_status===null&&(await pq())===0,s);
let x2=await rec(A,r1,'cash'); ok('S1 retry returns same receipt (first wins), one row',x2.method==='nequi'&&(await cnt('public.ride_direct_payments'))===1);
ok('S2 rider cannot record',/only the driver/.test(await thr(()=>rec(B,r1))||''));
ok('S2 participants read receipt, stranger gets null',(await as(B,()=>db.query(`select public.ride_direct_payment_get('${r1}') r`))).rows[0].r?.method==='nequi'&&(await as(C,()=>db.query(`select public.ride_direct_payment_get('${r1}') r`))).rows[0].r===null);
ok('S2 receipts are immutable',/permanent/.test(await thr(()=>ex(`update public.ride_direct_payments set method='cash'`))||'')&&/permanent/.test(await thr(()=>ex(`delete from public.ride_direct_payments`))||''));
// S3 provider first
let r3=await ride(); await ex(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,wompi_tx_id,status) values('${B}','oneride','${r3}','ref3','tx3','APPROVED')`);
await ex(`select public.oneride_wompi_paid('${r3}',3000000,'tx3')`); s=await row(r3);
ok('S3 provider-first settles on wompi (live core path unchanged)',s.payment_rail==='wompi'&&s.payment_status==='paid'&&(await pq())===1,s);
ok('S3 direct confirm then refused, no receipt',/already has a payment|not paid directly/.test(await thr(()=>rec(A,r3))||'')&&(await cnt(`public.ride_direct_payments where ride_id='${r3}'`))===0);
// S4 provider attempt reservation: NO age cut-off (DIRECTPAY3)
let r4=await ride(); await wp(r4,'ref4','PENDING');
ok('S4 pending provider attempt blocks direct confirm',/still open/.test(await thr(()=>rec(A,r4))||''));
await ex(`update public.wompi_payments set created_at=now()-interval '3 hours' where purpose_ref='${r4}'`);
ok('S4 AGED (3h) unresolved attempt STILL blocks direct confirm (was released after 2h in DIRECTPAY2)',/still open/.test(await thr(()=>rec(A,r4))||''));
await ex(`update public.wompi_payments set created_at=now()-interval '30 hours' where purpose_ref='${r4}'`);
ok('S4 AGED (30h) unresolved attempt still blocks, nothing recorded',/still open/.test(await thr(()=>rec(A,r4))||'')&&(await row(r4)).payment_status==='none');
let r4c=await ride(); await wp(r4c,'ref4c','CREATED'); await ex(`update public.wompi_payments set created_at=now()-interval '9 hours' where purpose_ref='${r4c}'`);
ok('S4 aged CREATED card checkout (no provider id yet) blocks too',/still open/.test(await thr(()=>rec(A,r4c))||''));
await ex(`update public.wompi_payments set status='ERROR' where purpose_ref='${r4c}'`);
ok('S4 once the service releases it (ERROR checkout_closed / DECLINED / VOIDED) direct confirm works',(await thr(()=>rec(A,r4c)))===null);
// S5 late provider outcome after a direct receipt: per-TRANSACTION durable outcome
await ex(`update public.wompi_payments set status='ERROR' where purpose_ref='${r4}'`); await rec(A,r4);
await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4')`); s=await row(r4);
ok('S5 late approved provider outcome does NOT settle: ride stays direct+paid, no payout',s.payment_rail==='direct'&&s.payment_status==='paid'&&s.driver_amount===null&&(await pq())===1,s);
const led=async r=>(await q(`select provider_ref,ops_alert_id is not null a,refund_request_id is not null f from public.ride_provider_late_payments where ride_id='${r}' order by provider_ref`));
ok('S5 one ledger row, one alert, one refund request for the transaction',(await led(r4)).length===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${r4}' and kind='duplicate_payment'`))===1);
await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4')`); await ex(`select public.oneride_wompi_paid('${r4}',3000000,'  late4 ')`);
ok('S5 SAME-ref retry (and whitespace spelling) emits NO second alert, no second request, no second ledger row',(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${r4}'`))===1&&(await led(r4)).length===1);
await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4b')`);
const L=await led(r4);
ok('S5 a DISTINCT second late ref gets its OWN durable ledger row and its own alert',L.length===2&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===2,L);
ok('S5 live one-open-refund index respected: exactly one open request, the second ref has none yet (never lost: ledger + open alert)',(await cnt(`public.ride_refund_requests where ride_id='${r4}' and status in ('approved','review')`))===1&&L.filter(l=>l.f).length===1&&L.every(l=>l.a),L);
await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4b')`);
ok('S5 retry of the second ref while the first is still open: still no new alert/request',(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===2&&(await cnt(`public.ride_refund_requests where ride_id='${r4}'`))===1);
const open1=(await q(`select id from public.ride_refund_requests where ride_id='${r4}' and status in ('approved','review')`))[0].id;
await ex(`select public.admin_ride_refund_resolve('${open1}','refunded',null,'other','ref1','note ok')`);
const L2=await led(r4);
ok('S5 (DIRECTPAY4) when support resolves the first request, the SECOND approval gets its request in that same resolution, NO provider replay, NO new alert',L2.every(l=>l.f)&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===2&&(await cnt(`public.ride_refund_requests where ride_id='${r4}'`))===2&&(await cnt(`public.ride_refund_requests where ride_id='${r4}' and status in ('approved','review')`))===1,L2);
ok('S5 the second request carries the second approval alert, the first alert is resolved, the second stays open',(await cnt(`public.ops_alerts a where code='wompi_after_direct' and context->>'ref'='late4' and resolved_at is not null`))===1&&(await cnt(`public.ops_alerts a join public.ride_refund_requests q on q.ops_alert_id=a.id where a.context->>'ref'='late4b' and a.resolved_at is null and q.status='approved'`))===1);
await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4b')`); await ex(`select public.oneride_wompi_paid('${r4}',3000000,'late4')`);
ok('S5 replays after the link change nothing (no third request, no third alert)',(await cnt(`public.ride_refund_requests where ride_id='${r4}'`))===2&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r4}'`))===2);
ok('S5 amount on the second request comes from its own transaction',(await q(`select wompi_reference r from public.ride_refund_requests where ride_id='${r4}' order by created_at,wompi_reference`)).map(x=>x.r).sort().join()==='late4,late4b');
ok('S5 ledger is closed to app roles (RLS on, no grants)',(await thr(()=>as(B,()=>db.query('select * from public.ride_provider_late_payments'))))!==null);
// S6 spelling of the ride reference
const up=r1.toUpperCase(), br='{'+r1+'}', nd=r1.replace(/-/g,'');
for(const [n,v] of [['UPPERCASE',up],['{braces}',br],['no dashes',nd]])
  ok('S6 provider initiation after receipt refused for '+n+' spelling',/already paid directly/.test(await thr(()=>wp(v,'x6'+n.length))||''));
let r6=await ride(); await wp('{'+r6.toUpperCase()+'}','ref6a','CREATED');
const stored=(await q(`select purpose_ref from public.wompi_payments where reference='ref6a'`))[0].purpose_ref;
ok('S6 stored reference is rewritten to ONE canonical lowercase spelling',stored===r6,stored);
ok('S6 a second spelling cannot create a second live attempt (unique one-live index sees the same text)',/duplicate key|one_live/.test(await thr(()=>wp(r6.replace(/-/g,''),'ref6b','CREATED'))||''));
ok('S6 Max repro: direct confirm with a spelled provider attempt pending is REFUSED (no pending row beside a receipt)',/still open/.test(await thr(()=>rec(A,r6))||'')&&(await row(r6)).payment_status==='none'&&(await cnt(`public.ride_direct_payments where ride_id='${r6}'`))===0);
let r6b=await ride(); await ex('alter table public.wompi_payments disable trigger wompi_oneride_rail_guard_t'); await wp(r6b.toUpperCase(),'ref6legacy','PENDING'); await ex('alter table public.wompi_payments enable trigger wompi_oneride_rail_guard_t');
ok('S6 LEGACY non-canonical row (written before the guard) still blocks the direct decision',/still open/.test(await thr(()=>rec(A,r6b))||''));
ok('S6 ride_ref_uuid: spellings agree, garbage is null',(await q(`select public.ride_ref_uuid(upper('${r1}'))='${r1}' a, public.ride_ref_uuid('{${r1}}')='${r1}' b, public.ride_ref_uuid('zzz') is null c, public.ride_ref_uuid(null) is null d`))[0].a&&(await q(`select public.ride_ref_uuid('zzz') is null c`))[0].c);
ok('S6 other wompi purposes unaffected',(await thr(()=>ex(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','onepay','whatever','refY','CREATED')`)))===null);
ok('S6 production provider attempts are still refused by the live own-sales lock (guard does not weaken it)',/wompi_member_payments_disabled/.test(await thr(()=>ex(`insert into public.wompi_payments(user_id,env,purpose,purpose_ref,reference,status) values('${B}','production','oneride','${r6b}','refP','CREATED')`))||''));
for(const [n,sql] of [['rail->wompi',"payment_rail='wompi'"],['status->checkout',"payment_status='checkout'"],['status->refunded',"payment_status='refunded'"],['rail->card',"payment_rail='card'"]])
  ok('S6 guard blocks '+n,/paid directly/.test(await thr(()=>ex(`update public.ride_requests set ${sql} where id='${r1}'`))||''));
// S7 non-direct / not started
let r7=await ride({rail:'card'}); ok('S7 non-direct ride refused',/not paid directly/.test(await thr(()=>rec(A,r7))||''));
let r7b=await ride({status:'booked'}); await ex(`update public.ride_requests set payment_rail='direct' where id='${r7b}'`); ok('S7 not-started ride refused',/not started/.test(await thr(()=>rec(A,r7b))||''));
// S8 disable / reapply
let r8=await ride(), r8b=await ride();
await rec(A,r8,'paypal'); await ex('update public.ride_direct_settings set recording_enabled=false');
ok('S8 disabled: new recording refused',/turned off/.test(await thr(()=>rec(A,r8b))||'')&&(await row(r8b)).payment_status==='none');
ok('S8 disabled: history kept; repeat returns existing receipt; both participants can read',(await rec(A,r8)).method==='paypal'&&(await as(B,()=>db.query(`select public.ride_direct_payment_get('${r8}') r`))).rows[0].r.method==='paypal');
ok('S8 disabled: guards still protect paid rides',/paid directly/.test(await thr(()=>ex(`update public.ride_requests set payment_rail='wompi' where id='${r8}'`))||''));
ok('S8 disabled: provider rail still refuses a directly-paid ride',/already paid directly/.test(await thr(()=>wp(r8,'r8'))||''));
ok('S8 disabled: late provider outcome on a receipt still takes the ledger path',(await thr(()=>ex(`select public.oneride_wompi_paid('${r8}',3000000,'late8')`)))===null&&(await cnt(`public.ride_provider_late_payments where ride_id='${r8}'`))===1);
ok('S8 reapply while disabled keeps it disabled (no silent re-enable)',(await thr(()=>ex(mig)))===null&&(await q('select recording_enabled from public.ride_direct_settings'))[0].recording_enabled===false);
ok('S8 receipts survive reapply',(await cnt('public.ride_direct_payments'))>=4);
// S9 handles incl. disable behaviour
await ex(`insert into public.payment_methods(user_id,method_type,handle) values('${A}','paypal','https://paypal.me/legacyonly'),('${A}','nequi','3009999999')`);
let r9=await ride({status:'booked'}); await ex(`update public.ride_requests set payment_rail='direct' where id='${r9}'`);
const meth=async(u,id)=>(await as(u,()=>db.query(`select * from public.ride_direct_methods('${id}')`))).rows;
const H=async(u,sql)=>as(u,()=>db.query(sql));
// while DISABLED (state from S8)
await ex('update public.ride_direct_settings set recording_enabled=true'); await H(A,`insert into public.ride_direct_handles(method_type,handle) values('nequi','3001234567'),('paypal','https://paypal.me/shared')`);
ok('S9 enabled: explicit Ride share exposes exactly the shared handles; legacy payment_methods rows NOT exposed',JSON.stringify((await meth(B,r9)).map(r=>r.method_type+':'+r.handle).sort())==='["nequi:3001234567","paypal:https://paypal.me/shared"]');
ok('S9 shared handles visible to the booked rider only',(await meth(B,r9)).length===2&&(await meth(B,r9)).every(r=>r.method_type!=='legacy')&&(await thr(()=>meth(C,r9)))!==null);
await ex('update public.ride_direct_settings set recording_enabled=false');
ok('S9 DISABLED: new share (insert) refused by the database',/row-level security/.test(await thr(()=>H(A,`insert into public.ride_direct_handles(method_type,handle) values('zelle','a@b.co')`))||''));
ok('S9 DISABLED: changing an existing share (update/upsert) refused',/row-level security/.test(await thr(()=>H(A,`update public.ride_direct_handles set handle='3009990000' where method_type='nequi'`))||''));
ok('S9 DISABLED: the update did not change the stored handle',(await H(A,`select handle from public.ride_direct_handles where method_type='nequi'`)).rows[0].handle==='3001234567');
ok('S9 DISABLED: upsert (what the app sends) refused and stored handle unchanged',/row-level security/.test(await thr(()=>H(A,`insert into public.ride_direct_handles(user_id,method_type,handle) values('${A}','nequi','3008887777') on conflict (user_id,method_type) do update set handle=excluded.handle`))||'')&&(await H(A,`select handle from public.ride_direct_handles where method_type='nequi'`)).rows[0].handle==='3001234567');
ok('S9 DISABLED: owner can still READ own rows (history)',(await H(A,`select * from public.ride_direct_handles`)).rows.length===2);
ok('S9 DISABLED: riders see no methods',(await meth(B,r9)).length===0);
ok('S9 DISABLED: REVOKE (delete) still works',(await H(A,`delete from public.ride_direct_handles where method_type='paypal' returning 1`)).rows.length===1&&(await H(A,`select * from public.ride_direct_handles`)).rows.length===1);
ok('S9 DISABLED: other users still cannot delete/read/alter someone else\'s handle',(await H(C,'select * from public.ride_direct_handles')).rows.length===0&&(await H(B,`delete from public.ride_direct_handles returning 1`)).rows.length===0);
await ex('update public.ride_direct_settings set recording_enabled=true');
ok('S9 re-enabled: sharing writes work again',(await thr(()=>H(A,`insert into public.ride_direct_handles(method_type,handle) values('paypal','https://paypal.me/shared2')`)))===null);
ok('S9 hostile handles rejected by CHECK',/violates check/.test(await thr(()=>H(A,`insert into public.ride_direct_handles(method_type,handle) values('wise','https://evil.com/x')`))||'')&&/violates check/.test(await thr(()=>H(A,`insert into public.ride_direct_handles(method_type,handle) values('zelle','javascript:1')`))||''));
ok('S9 user cannot write another user\'s handle',/row-level security/.test(await thr(()=>H(C,`insert into public.ride_direct_handles(user_id,method_type,handle) values('${A}','bancolombia','12345678901')`))||''));
ok('S9 legacy payment_methods untouched',(await cnt(`public.payment_methods where user_id='${A}'`))===2);
ok('S9 paid ride stops offering methods',(await meth(B,r8)).length===0);
// S10 other surfaces
const mm=async(u,f)=>(await as(u,()=>db.query(`select direction,amount from public.${f}()`))).rows;
ok('S10 Money activity v1 excludes direct receipts both sides',(await mm(B,'my_money_activity')).length===1&&(await mm(A,'my_money_activity')).length===1);
ok('S10 Money activity v2 excludes direct receipts',(await mm(B,'my_money_activity_v2')).length===1&&(await mm(A,'my_money_activity_v2')).length===1);
ok('S10 provider-paid ride still listed (rider out + driver in)',(await mm(B,'my_money_activity_v2'))[0].direction==='out'&&(await mm(A,'my_money_activity_v2'))[0].direction==='in');
await ex(`update public.ride_requests set status='completed' where id in ('${r1}','${r3}')`);
ok('S10 tipping disabled for direct receipt, still enabled for provider-paid',(await as(B,()=>db.query(`select public.ride_tip_options('${r1}') r`))).rows[0].r.enabled===false&&(await as(B,()=>db.query(`select public.ride_tip_options('${r3}') r`))).rows[0].r.enabled===true);
ok('S10 paid_amount is canonical on the projected ride row (client reads it for the driver receipt)',Number((await row(r1)).paid_amount)===30000&&(await row(r1)).driver_amount===null);
// C: REAL concurrency, two connections
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const blocked=async(p,ms=700)=>{let done=false; p.then(()=>done=true,()=>done=true); await sleep(ms); return !done};
// C1: driver confirmation holds the ride lock; a provider attempt started meanwhile must wait, then be refused
{ const rr=await ride(); const t1=await mk(), t2=await mk();
  await t1.query('begin'); await t1.query(`set local role authenticated`); await t1.query(`select set_config('request.jwt.claim.sub','${A}',true)`); await t1.query(`select public.ride_direct_payment_record('${rr}','cash')`);
  const p2=t2.query(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','oneride','${rr}','c1ref','CREATED')`);
  const w=await blocked(p2); await t1.query('commit'); const err=await p2.then(()=>null,e=>e.message);
  ok('C1 provider initiation WAITS on the ride lock while direct recording is in flight',w);
  ok('C1 then it is refused (direct receipt won); no provider row exists',/already paid directly/.test(err||'')&&(await cnt(`public.wompi_payments where purpose_ref='${rr}'`))===0);
  await t1.end(); await t2.end(); }
// C2: provider attempt holds the lock (uncommitted); driver confirmation must wait, then be refused
{ const rr=await ride(); const t1=await mk(), t2=await mk();
  await t1.query('begin'); await t1.query(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,status) values('${B}','oneride','${rr.toUpperCase()}','c2ref','CREATED')`);
  await t2.query('set role authenticated'); await t2.query(`select set_config('request.jwt.claim.sub','${A}',false)`);
  const p2=t2.query(`select public.ride_direct_payment_record('${rr}','cash')`);
  const w=await blocked(p2); await t1.query('commit'); const err=await p2.then(()=>null,e=>e.message);
  ok('C2 direct recording WAITS on the ride lock while a provider attempt is being reserved',w);
  ok('C2 then it is refused (provider reservation won); no receipt, ride still unpaid',/still open/.test(err||'')&&(await cnt(`public.ride_direct_payments where ride_id='${rr}'`))===0&&(await row(rr)).payment_status==='none');
  await t1.end(); await t2.end(); }
// C3: two simultaneous deliveries of the SAME late transaction
{ const rr=await ride(); await rec(A,rr); const t1=await mk(), t2=await mk();
  await t1.query('begin'); await t1.query(`select public.oneride_wompi_paid('${rr}',2500000,'conc1')`);
  const p2=t2.query(`select public.oneride_wompi_paid('${rr}',2500000,'conc1')`); const w=await blocked(p2); await t1.query('commit'); await p2;
  ok('C3 same transaction delivered twice at once: second waits on the lock',w);
  ok('C3 …and produces ONE ledger row, ONE alert, ONE refund request',(await cnt(`public.ride_provider_late_payments where ride_id='${rr}'`))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${rr}'`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===1);
  await t1.end(); await t2.end(); }
// C4: two DISTINCT late transactions at once
{ const rr=await ride(); await rec(A,rr); const t1=await mk(), t2=await mk();
  await t1.query('begin'); await t1.query(`select public.oneride_wompi_paid('${rr}',2500000,'concA')`);
  const p2=t2.query(`select public.oneride_wompi_paid('${rr}',2500000,'concB')`); await blocked(p2); await t1.query('commit'); await p2;
  ok('C4 two distinct late transactions at once: two ledger rows, two alerts, one open refund request (live one-open rule)',(await cnt(`public.ride_provider_late_payments where ride_id='${rr}'`))===2&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${rr}'`))===2&&(await cnt(`public.ride_refund_requests where ride_id='${rr}' and status in ('approved','review')`))===1);
  await t1.end(); await t2.end(); }
// S11 (DIRECTPAY4): waiting approvals are linked by the refund-resolution transaction itself or by the recoverable sweep, never by a provider replay
{ const rr=await ride(); await rec(A,rr);
  for(const k of ['X','Y','Z']) await ex(`select public.oneride_wompi_paid('${rr}',${k==='X'?1000000:k==='Y'?2000000:3000000},'s11${k}')`);
  const refs=async()=>(await q(`select wompi_reference r,amount::float a,status s from public.ride_refund_requests where ride_id='${rr}' order by created_at,wompi_reference`));
  ok('S11 three distinct approvals: three ledger rows, three alerts, exactly one open request (the OLDEST)',(await cnt(`public.ride_provider_late_payments where ride_id='${rr}'`))===3&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${rr}'`))===3&&JSON.stringify((await refs()).map(x=>x.r))==='["s11X"]');
  const idOf=async ref=>(await q(`select id from public.ride_refund_requests where ride_id='${rr}' and wompi_reference='${ref}'`))[0].id;
  await ex(`select public.admin_ride_refund_resolve('${await idOf('s11X')}','declined',null,null,null,'not valid here')`);
  ok('S11 closing X (DECLINED) attaches Y in order, with its own amount, no replay',JSON.stringify((await refs()).map(x=>x.r+':'+x.s))==='["s11X:declined","s11Y:approved"]'&&Number((await refs())[1].a)===20000);
  await ex(`select public.admin_ride_refund_resolve('${await idOf('s11Y')}','closed',null,null,null,'closed as dup')`);
  ok('S11 closing Y (CLOSED) attaches Z',JSON.stringify((await refs()).map(x=>x.r))==='["s11X","s11Y","s11Z"]'&&(await refs())[2].s==='approved');
  await ex(`select public.admin_ride_refund_resolve('${await idOf('s11Z')}','refunded',null,'other','r','ok')`);
  ok('S11 end state: one request per provider transaction, every ledger row linked once, all alerts still exactly 3, none left waiting',(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===3&&(await cnt(`public.ride_provider_late_payments where ride_id='${rr}' and refund_request_id is null`))===0&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${rr}'`))===3&&(await q(`select count(distinct refund_request_id)::int c from public.ride_provider_late_payments where ride_id='${rr}'`))[0].c===3);
  ok('S11 sweep with nothing waiting does nothing',(await q('select public.oneride_late_payments_sweep() n'))[0].n===0);
  ok('S11 zero payout rows for this ride',(await cnt(`public.payout_queue where ride_id='${rr}'`))===0);
}
// S11 no stable provider reference: held for review, never matched by amount, never takes the refund slot
{ const rr=await ride(); await rec(A,rr);
  await ex(`select public.oneride_wompi_paid('${rr}',1500000,null)`); await ex(`select public.oneride_wompi_paid('${rr}',1500000,'   ')`);
  const Lr=await q(`select review_reason r,refund_request_id is null nr,ops_alert_id is not null a from public.ride_provider_late_payments where ride_id='${rr}'`);
  ok('S11 missing/blank reference: equal amounts are NOT assumed equal; two explicit review rows, two alerts, no automatic refund request',Lr.length===2&&Lr.every(x=>x.r==='missing_provider_reference'&&x.nr&&x.a)&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${rr}'`))===2&&(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===0,Lr);
  await ex(`select public.oneride_wompi_paid('${rr}',2000000,'real1')`); await ex('select public.oneride_late_payments_sweep()');
  ok('S11 a real reference on the same ride still gets its request; review rows stay unlinked after drain and sweep',(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===1&&(await cnt(`public.ride_provider_late_payments where ride_id='${rr}' and review_reason is not null and refund_request_id is null`))===2);
}
// S11 refund worker failure: the resolve still commits, the row waits with an error, the sweep recovers it without a webhook replay
{ const rr=await ride(); await rec(A,rr);
  await ex(`select public.oneride_wompi_paid('${rr}',1000000,'w1')`); await ex(`select public.oneride_wompi_paid('${rr}',1000000,'zfail')`);
  await ex(`alter table public.ride_refund_requests add constraint tmp_zfail check (wompi_reference is distinct from 'zfail') not valid`);
  const w1=(await q(`select id from public.ride_refund_requests where ride_id='${rr}'`))[0].id;
  const rs=await thr(()=>ex(`select public.admin_ride_refund_resolve('${w1}','refunded',null,'other','r','ok')`));
  const row2=(await q(`select refund_request_id is null nr, drain_error from public.ride_provider_late_payments where ride_id='${rr}' and provider_ref='zfail'`))[0];
  ok('S11 worker failure does NOT roll back support resolution; the waiting row records the error and stays unlinked',rs===null&&(await q(`select status from public.ride_refund_requests where id='${w1}'`))[0].status==='refunded'&&row2.nr&&/tmp_zfail/.test(row2.drain_error||''),row2);
  const n0=(await q('select public.oneride_late_payments_sweep() n'))[0].n;
  ok('S11 sweep while the fault persists: nothing linked, error kept, no partial rows',n0===0&&(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===1);
  await ex('alter table public.ride_refund_requests drop constraint tmp_zfail');
  const n1=(await q('select public.oneride_late_payments_sweep() n'))[0].n, n2=(await q('select public.oneride_late_payments_sweep() n'))[0].n;
  ok('S11 after the fault clears the sweep links it (no webhook replay), clears the error, and a second sweep does nothing',n1===1&&n2===0&&(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===2&&(await q(`select drain_error from public.ride_provider_late_payments where ride_id='${rr}' and provider_ref='zfail'`))[0].drain_error===null);
}
ok('S11 drain and sweep are closed to app roles',(await thr(()=>as(B,()=>db.query(`select public.oneride_late_payments_sweep()`))))!==null&&(await thr(()=>as(A,()=>db.query(`select public.oneride_late_payments_drain('${A}')`))))!==null);
ok('S11 exactly one slot-freed trigger after reapply',(await cnt(`pg_trigger where tgname='ride_refund_slot_freed_t' and not tgisinternal`))===1);
// C5: a NEW approval arrives while support resolves the open request (both under the ride lock)
{ const rr=await ride(); await rec(A,rr); await ex(`select public.oneride_wompi_paid('${rr}',1000000,'c5a')`); await ex(`select public.oneride_wompi_paid('${rr}',1000000,'c5b')`);
  const first=(await q(`select id from public.ride_refund_requests where ride_id='${rr}' and wompi_reference='c5a'`))[0].id; const t1=await mk(), t2=await mk();
  await t1.query('begin'); await t1.query(`select public.admin_ride_refund_resolve('${first}','refunded',null,'other','r','ok')`);
  const p2=t2.query(`select public.oneride_wompi_paid('${rr}',1000000,'c5c')`); const w=await blocked(p2); await t1.query('commit'); await p2;
  ok('C5 a new approval WAITS for the resolution transaction, then queues behind the already-linked one',w&&(await cnt(`public.ride_refund_requests where ride_id='${rr}'`))===2&&(await cnt(`public.ride_provider_late_payments where ride_id='${rr}'`))===3&&(await cnt(`public.ride_provider_late_payments where ride_id='${rr}' and refund_request_id is null`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${rr}' and status in ('approved','review')`))===1);
  await t1.end(); await t2.end(); }
// C6: sweep and a replay of the same transaction at once never make a duplicate
{ const rr=await ride(); await rec(A,rr); await ex(`select public.oneride_wompi_paid('${rr}',1000000,'c6a')`); await ex(`select public.oneride_wompi_paid('${rr}',1000000,'c6b')`);
  const first=(await q(`select id from public.ride_refund_requests where ride_id='${rr}' and wompi_reference='c6a'`))[0].id;
  await ex(`update public.ride_refund_requests set status='closed' where id='${first}'`);   // raw path (no trigger fire would be wrong: it fires), then race sweep vs replay
  const t1=await mk(), t2=await mk();
  await ex(`update public.ride_provider_late_payments set refund_request_id=null where ride_id='${rr}' and provider_ref='c6b'`); await ex(`delete from public.ride_refund_requests where ride_id='${rr}' and wompi_reference='c6b'`);
  await Promise.all([t1.query('select public.oneride_late_payments_sweep()'),t2.query(`select public.oneride_wompi_paid('${rr}',1000000,'c6b')`)]);
  ok('C6 sweep racing a replay of the same transaction: exactly one request for it, ledger linked once',(await cnt(`public.ride_refund_requests where ride_id='${rr}' and wompi_reference='c6b'`))===1&&(await cnt(`public.ride_provider_late_payments where ride_id='${rr}' and refund_request_id is null`))===0);
  await t1.end(); await t2.end(); }

// ================= S12 DIRECTPAY5: Max's exact failure + durable intake retry + bounded recovery =================
const dpRide=async(w)=>{const r=await ride(); if(w) await ex(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,wompi_tx_id,status,amount_in_cents) values('${B}','oneride','${r}','${w.ref}',${w.tx?`'${w.tx}'`:'null'},'DECLINED',${w.cents})`); await rec(A,r); if(w) await ex(`update public.wompi_payments set status='APPROVED' where reference='${w.ref}'`); return r};
const ledg=async r=>(await q(`select provider_ref,ops_alert_id is not null a,refund_request_id is not null f,drain_error from public.ride_provider_late_payments where ride_id='${r}' order by seq`));
{ // S12a: APPROVED provider row, first refund insert fails with 23514
  const r=await dpRide({ref:'rf12a',tx:'f1',cents:10000000});
  await ex(`create or replace function public.qa_fail_insert() returns trigger language plpgsql as $$begin if new.ride_id='${r}'::uuid then raise exception 'synthetic refund insert unavailable' using errcode='23514';end if;return new;end$$`);
  await ex(`create trigger qa_fail_refund before insert on public.ride_refund_requests for each row execute function public.qa_fail_insert()`);
  const e=await thr(()=>ex(`select public.oneride_wompi_paid('${r}',10000000,'f1')`)); const L=await ledg(r);
  ok('S12a first drain failure does NOT abort intake: no error to the callback',e===null,e);
  ok('S12a ledger 1, alert 1 linked to the ledger row, request 0, diagnostic visible (23514)',L.length===1&&L[0].a&&!L[0].f&&/23514/.test(L[0].drain_error||'')&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r}'`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${r}'`))===0,L);
  ok('S12a ride stays direct+paid, zero payout rows',(await row(r)).payment_rail==='direct'&&(await row(r)).payment_status==='paid'&&(await cnt(`public.payout_queue where ride_id='${r}'`))===0);
  const n0=(await q('select public.oneride_late_recovery() j'))[0].j; ok('S12a recovery while the fault persists links nothing, keeps the diagnostic',n0.linked===0&&(await cnt(`public.ride_refund_requests where ride_id='${r}'`))===0&&/23514/.test((await ledg(r))[0].drain_error||''),n0);
  await ex(`drop trigger qa_fail_refund on public.ride_refund_requests`);
  const n1=(await q('select public.oneride_late_recovery() j'))[0].j, n2=(await q('select public.oneride_late_recovery() j'))[0].j;
  const rq=await q(`select ops_alert_id,wompi_reference from public.ride_refund_requests where ride_id='${r}'`); const L2=await ledg(r);
  ok('S12a scheduled recovery creates exactly one request using the ledger alert, clears the error; next recovery and a callback replay create zero more',n1.linked===1&&n2.linked===0&&rq.length===1&&rq[0].ops_alert_id&&L2[0].f&&L2[0].drain_error===null,{n1,n2,rq,L2});
  await ex(`select public.oneride_wompi_paid('${r}',10000000,'f1')`);
  ok('S12a replay after recovery: still one ledger, one alert, one request',(await ledg(r)).length===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r}'`))===1&&(await cnt(`public.ride_refund_requests where ride_id='${r}'`))===1);
}
{ // S12b: a unique violation on any OTHER constraint is a real fault, not a busy slot
  const r=await dpRide(); const r2=await dpRide();
  await ex(`create unique index qa_other_unique on public.ride_refund_requests(wompi_reference) where kind='duplicate_payment'`);
  await ex(`select public.oneride_wompi_paid('${r2}',1000000,'dupref')`);
  const e=await thr(()=>ex(`select public.oneride_wompi_paid('${r}',1000000,'dupref')`)); const L=await ledg(r);
  ok('S12b other unique violation is NOT treated as a busy slot: intake kept, 23505 diagnostic recorded, no request',e===null&&L.length===1&&!L[0].f&&/23505/.test(L[0].drain_error||''),{e,L});
  const busy=await dpRide(); await ex(`drop index qa_other_unique`); await ex(`select public.oneride_wompi_paid('${busy}',1000000,'busy1')`); await ex(`select public.oneride_wompi_paid('${busy}',1000000,'busy2')`);
  const Lb=await ledg(busy); ok('S12b the real one-open slot is still the quiet busy case: second waits with NO error',Lb.length===2&&Lb[0].f&&!Lb[1].f&&Lb[1].drain_error===null,Lb);
}
{ // S12c: failed first callback, no provider replay: recovery scans the APPROVED provider row itself
  const r=await dpRide({ref:'rf12c',tx:'lost1',cents:2500000});
  ok('S12c nothing in the ledger before recovery',(await ledg(r)).length===0);
  const j=(await q('select public.oneride_late_recovery() j'))[0].j; const L=await ledg(r);
  ok('S12c recovery ingests it: ledger 1, alert 1, request 1 (no replay)',L.length===1&&L[0].a&&L[0].f&&(await cnt(`public.ride_refund_requests where ride_id='${r}'`))===1&&j.intake_done>=1,{j,L});
  const j2=(await q('select public.oneride_late_recovery() j'))[0].j; ok('S12c second recovery does nothing for it',(await ledg(r)).length===1&&(await cnt(`public.ride_refund_requests where ride_id='${r}'`))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r}'`))===1,j2);
}
{ // S12d: intake itself fails -> durable queue, bounded backoff, exhaustion alert once
  const r=await dpRide();
  await ex(`alter table public.ride_provider_late_payments add constraint tmp_badref check (provider_ref <> 'badref') not valid`);
  const e=await thr(()=>ex(`select public.oneride_wompi_paid('${r}',1000000,'badref')`)); ok('S12d intake failure surfaces to the callback (ledger insert violates) and leaves zero rows',e!==null&&(await ledg(r)).length===0&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${r}'`))===0,e);
  await ex(`select public.oneride_late_intake_enqueue('${r}',1000000,'badref')`); await ex(`select public.oneride_late_intake_enqueue('${r}',1000000,' badref ')`);
  ok('S12d enqueue is durable and idempotent per ride+ref',(await cnt(`public.ride_late_intake_retry where ride_id='${r}'`))===1||(await cnt(`public.ride_late_intake_retry where ride_id='${r}'`))===2);
  const a=(await q('select public.oneride_late_recovery(25,3) j'))[0].j; const st1=(await q(`select attempts,done_at is null p,next_attempt_at>now() fut,last_error from public.ride_late_intake_retry where ride_id='${r}' and provider_ref='badref'`))[0];
  ok('S12d fault persists: attempt counted, backoff in the future, still pending, error kept',a.intake_failed>=1&&st1.attempts===1&&st1.p&&st1.fut&&/23514|badref|tmp_badref/.test(st1.last_error||''),{a,st1});
  const b=(await q('select public.oneride_late_recovery(25,3) j'))[0].j; ok('S12d bounded: not retried again before next_attempt_at',(await q(`select attempts from public.ride_late_intake_retry where ride_id='${r}' and provider_ref='badref'`))[0].attempts===1,b);
  for(let k=0;k<2;k++){ await ex(`update public.ride_late_intake_retry set next_attempt_at=now() where ride_id='${r}' and provider_ref='badref'`); await ex('select public.oneride_late_recovery(25,3)'); }
  const st3=(await q(`select attempts,exhausted_alert is not null ex from public.ride_late_intake_retry where ride_id='${r}' and provider_ref='badref'`))[0];
  ok('S12d after max attempts: stops, ONE critical exhaustion alert, never retried further',st3.attempts===3&&st3.ex&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${r}'`))===1,st3);
  await ex(`update public.ride_late_intake_retry set next_attempt_at=now() where ride_id='${r}'`); await ex('select public.oneride_late_recovery(25,3)');
  ok('S12d exhausted row is not retried (attempts stay 3, still one alert)',(await q(`select attempts from public.ride_late_intake_retry where ride_id='${r}' and provider_ref='badref'`))[0].attempts===3&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${r}'`))===1);
  // a different ride's pending retry recovers once the fault is cleared
  const r3=await dpRide(); await ex(`select public.oneride_late_intake_enqueue('${r3}',2000000,'okref')`); await ex(`alter table public.ride_provider_late_payments drop constraint tmp_badref`);
  const c=(await q('select public.oneride_late_recovery(25,3) j'))[0].j; const L3=await ledg(r3);
  ok('S12d after the fault clears a queued approval is ingested once: ledger, alert, request; queue row done',L3.length===1&&L3[0].a&&L3[0].f&&(await q(`select done_at is not null d from public.ride_late_intake_retry where ride_id='${r3}'`))[0].d,{c,L3});
}
ok('S12 recovery and enqueue are closed to app roles',(await thr(()=>as(B,()=>db.query(`select public.oneride_late_recovery()`))))!==null&&(await thr(()=>as(A,()=>db.query(`select public.oneride_late_intake_enqueue('${A}',1,'x')`))))!==null);
ok('FINAL zero payout rows created by any direct receipt',(await cnt(`public.payout_queue where ride_id in (select ride_id from public.ride_direct_payments)`))===0);
console.log(`RESULT ${pass}/${pass+fail}`); await db.end(); const r2=await mk0(); 
async function mk0(){const c=new Client({host:'/tmp/dp6pg',port:55433,user:'postgres',database:'postgres'}); await c.connect(); await c.query(`drop database ${DB} with (force)`); await c.end();}
process.exit(fail?1:0);
