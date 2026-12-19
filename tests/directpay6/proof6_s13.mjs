// DIRECTPAY6 hostile proof (S13). REAL PostgreSQL 16, one FRESH database per group so counts are exact.
// usage: node proof6_s13.mjs <migration.sql> [stubs6.sql]
import pg from '/home/claude/dp6/pgnode/node_modules/pg/lib/index.js'; import fs from 'fs';
const {Client}=pg; const MIGF=process.argv[2]; const STUBF=process.argv[3]||'stubs6.sql';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
let pass=0,fail=0; const ok=(n,c,x='')=>{c?pass++:fail++; console.log((c?'PASS ':'FAIL ')+n+(c?'':' :: '+JSON.stringify(x)))};
const cfg=d=>({host:'/tmp/dp6pg',port:55433,user:'postgres',database:d});
const thr=async f=>{try{await f();return null}catch(e){return String(e.message||e)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function newDb(mig=MIGF,stubs=STUBF){
  const DB='dp6_'+Math.random().toString(36).slice(2,9); const root=new Client(cfg('postgres')); await root.connect(); await root.query(`create database ${DB}`); await root.end();
  const mk=async()=>{const c=new Client(cfg(DB)); await c.connect(); return c};
  const db=await mk(); await db.query(fs.readFileSync(stubs,'utf8')); if(mig) await db.query(fs.readFileSync(mig,'utf8'));
  const ex=s=>db.query(s); const q=async s=>(await db.query(s)).rows; const cnt=async s=>(await q(`select count(*)::int c from ${s}`))[0].c;
  const ride=async()=>(await q(`insert into public.ride_requests(rider_id,booked_driver_id,status,payment_rail,agreed_amount,currency) values('${B}','${A}','in_progress','direct',30000,'COP') returning id`))[0].id;
  const rec=async id=>{await db.query(`set role authenticated`); await db.query(`select set_config('request.jwt.claim.sub','${A}',false)`); try{await db.query(`select public.ride_direct_payment_record('${id}','cash')`)} finally{await db.query('reset role')}};
  // direct-paid ride with an APPROVED provider row (inserted before the receipt, approved after: the rail guard forbids a provider attempt after a receipt)
  const dpRide=async(tx,cents=1000000,fin=null)=>{const r=await ride(); await ex(`insert into public.wompi_payments(user_id,purpose,purpose_ref,reference,wompi_tx_id,status,amount_in_cents) values('${B}','oneride','${r}','rf_${tx.trim()}_${r.slice(0,4)}',${tx===null?'null':`'${tx}'`},'DECLINED',${cents})`); await rec(r);
    await ex(`update public.wompi_payments set status='APPROVED'${fin?`, finalized_at=now()-interval '${fin}'`:''} where purpose_ref='${r}'`); return r};
  const ledg=async r=>q(`select provider_ref,ops_alert_id is not null a,refund_request_id is not null f,drain_error,seq from public.ride_provider_late_payments where ride_id='${r}' order by seq`);
  const reqs=async r=>cnt(`public.ride_refund_requests where ride_id='${r}'`);
  const rc=async(l=25,m=6,c=db)=>(await c.query(`select public.oneride_late_recovery(${l},${m}) j`)).rows[0].j;
  const resetDue=()=>ex(`update public.ride_late_intake_retry set next_attempt_at=now()`);
  const failRefunds=async()=>{await ex(`create or replace function public.qa_fail_all() returns trigger language plpgsql as $$begin raise exception 'synthetic refund insert unavailable' using errcode='23514';end$$`); await ex(`create trigger qa_fail_all_t before insert on public.ride_refund_requests for each row execute function public.qa_fail_all()`)};
  const okRefunds=()=>ex(`drop trigger if exists qa_fail_all_t on public.ride_refund_requests`);
  // n rides, each with an UNLINKED ledger row + alert, in call order (seq order)
  const waiting=async(n,prefix)=>{const out=[]; await failRefunds(); for(let i=0;i<n;i++){const r=await dpRide(`${prefix}${i}`); await ex(`select public.oneride_wompi_paid('${r}',1000000,'${prefix}${i}')`); out.push(r)} await okRefunds(); return out};
  const close=async()=>{await db.end(); const c=new Client(cfg('postgres')); await c.connect(); await c.query(`drop database ${DB} with (force)`); await c.end()};
  return {db,mk,ex,q,cnt,ride,rec,dpRide,ledg,reqs,rc,resetDue,waiting,failRefunds,okRefunds,close,DB};
}
// ---------- S13a: Max's exact scenario: first item exhausts at supported limit 1; later approvals must still be discovered, ingested and linked
{ const t=await newDb(); const {ex,q,cnt,dpRide,ledg,reqs,rc,resetDue}=t;
  await ex(`alter table public.ride_provider_late_payments add constraint tmp_bad check (provider_ref <> 'bad1') not valid`);
  const R1=await dpRide('bad1',1000000,'3 minutes'), R2=await dpRide('good2',1000000,'2 minutes');
  const p1=await rc(1,2); const t1=(await q(`select attempts,done_at is null p from public.ride_late_intake_retry where ride_id='${R1}'`))[0];
  ok('S13a pass1 at limit 1: discovers the OLDEST approval only and fails it once',p1.scanned===1&&t1.attempts===1&&t1.p&&(await cnt(`public.ride_late_intake_retry`))===1,{p1,t1});
  await resetDue(); const p2=await rc(1,2);
  ok('S13a pass2: the failing row is NOT rediscovered (it no longer occupies the scan budget): the NEXT approval is discovered; first row exhausts with ONE alert',p2.scanned===1&&(await cnt(`public.ride_late_intake_retry where ride_id='${R2}'`))===1&&(await q(`select attempts from public.ride_late_intake_retry where ride_id='${R1}'`))[0].attempts===2&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${R1}'`))===1,{p2});
  await resetDue(); const p3=await rc(1,2); const L2=await ledg(R2);
  ok('S13a pass3: the later approval is ingested AND linked: ledger 1, alert 1, request 1 (this is the refund Max found missing)',L2.length===1&&L2[0].a&&L2[0].f&&(await reqs(R2))===1&&p3.linked===1,{p3,L2});
  ok('S13a the exhausted one stays exhausted: ledger 0, no request, never retried again',(await ledg(R1)).length===0&&(await reqs(R1))===0);
  const attemptsBefore=(await q(`select attempts from public.ride_late_intake_retry where ride_id='${R1}'`))[0].attempts;
  await resetDue(); const p4=await rc(1,2), p5=await rc(1,2);
  ok('S13a further passes: nothing new, no extra alerts, exhausted row untouched',p4.scanned===0&&p5.scanned===0&&(await q(`select attempts from public.ride_late_intake_retry where ride_id='${R1}'`))[0].attempts===attemptsBefore&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted'`))===1);
  // exhausted/backing-off rows never consume the scan budget: three more approvals, three passes at limit 1, one new ingest each
  const G=[]; for(let i=0;i<3;i++) G.push(await dpRide('late'+i,1000000,(2-i)+' seconds'));
  const got=[]; for(let i=0;i<3;i++){ const j=await rc(1,2); got.push(j.scanned+'/'+j.intake_done+'/'+j.linked); }
  let n=0; for(const g of G){ if((await ledg(g)).length===1) n++; }
  ok('S13a steady progress: each limit-1 pass discovers, ingests and links exactly one more approval (3 passes, 3 approvals) with an exhausted row in the queue',n===3&&got.every(x=>x==='1/1/1'),{got,n});
  await t.close(); }
// ---------- S13b: ONE normalised key for a provider transaction (whitespace spellings must not create a second retry row or a second alert)
{ const t=await newDb(); const {ex,q,cnt,dpRide,ledg,reqs,rc,resetDue}=t;
  const R=await dpRide(' nk1 ',1000000); await ex(`select public.oneride_late_intake_enqueue('${R}',1000000,'nk1')`);
  await rc(); const rows=await q(`select provider_ref from public.ride_late_intake_retry where ride_id='${R}'`);
  ok('S13b enqueue(nk1) + scan of the stored " nk1 " = ONE retry row, key trimmed',rows.length===1&&rows[0].provider_ref==='nk1',rows);
  const L=await ledg(R); ok('S13b one ledger row (trimmed), one alert, one request',L.length===1&&L[0].provider_ref==='nk1'&&(await reqs(R))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${R}'`))===1,L);
  await ex(`alter table public.ride_provider_late_payments add constraint tmp_bad2 check (provider_ref <> 'nk2') not valid`);
  const R2=await dpRide(' nk2 ',1000000); await ex(`select public.oneride_late_intake_enqueue('${R2}',1000000,'nk2')`);
  for(let i=0;i<4;i++){ await resetDue(); await rc(25,2); }
  ok('S13b a failing transaction known under two spellings: ONE retry row and ONE exhaustion alert (not two)',(await cnt(`public.ride_late_intake_retry where ride_id='${R2}'`))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${R2}'`))===1,{rows:await q(`select provider_ref,attempts from public.ride_late_intake_retry where ride_id='${R2}'`)});
  await t.close(); }
// ---------- S13c: order = approval time (finalized_at), then row identity
{ const t=await newDb(); const {ex,q,dpRide,rc}=t;
  await dpRide('o3',1000000,'1 minute'); await dpRide('o1',1000000,'4 minutes'); await dpRide('o2',1000000,'3 minutes'); await dpRide('o2b',1000000,'3 minutes');
  await ex(`update public.wompi_payments set finalized_at=(select finalized_at from public.wompi_payments where wompi_tx_id='o2') where wompi_tx_id='o2b'`);
  const exp=(await q(`select wompi_tx_id t from public.wompi_payments order by coalesce(finalized_at,updated_at,created_at), id`)).map(x=>x.t);
  for(let i=0;i<4;i++) await rc(1,6);
  const got=(await q(`select provider_ref r from public.ride_provider_late_payments order by seq`)).map(x=>x.r);
  ok('S13c limit-1 passes ingest in approval-time order, ties by identity',got.join()===exp.join()&&exp[0]==='o1'&&exp[3]==='o3',{got,exp});
  await t.close(); }
// ---------- S13d: refund links are bounded by the call's budget, FIFO, steady progress
{ const t=await newDb(); const {q,cnt,ledg,reqs,rc,waiting,ex}=t;
  const [R1,R2,R3]=await waiting(3,'wd');
  const a=await rc(1,6); ok('S13d recovery(limit 1) with two+ available links links EXACTLY ONE (the oldest)',a.linked===1&&(await reqs(R1))===1&&(await reqs(R2))===0&&(await reqs(R3))===0,a);
  const b=await rc(1,6); const b2=(await reqs(R2))===1&&(await reqs(R3))===0;
  const c=await rc(1,6); const c2=(await reqs(R3))===1; const d=await rc(1,6);
  ok('S13d steady progress: next calls link the next oldest, then nothing',b.linked===1&&b2&&c.linked===1&&c2&&d.linked===0,{b,c,d,b2,c2});
  ok('S13d one link per ledger row, one request per ride, no leftover diagnostics',(await cnt(`public.ride_refund_requests`))===3&&(await cnt(`public.ride_provider_late_payments where refund_request_id is not null and drain_error is null`))===3);
  const [S1,S2,S3]=await waiting(3,'we');
  ok('S13d sweep_bounded(2) links two, in FIFO order',(await q(`select public.oneride_late_payments_sweep_bounded(2) n`))[0].n===2&&(await reqs(S1))===1&&(await reqs(S2))===1&&(await reqs(S3))===0);
  ok('S13d the zero-argument sweep (manual / DIRECTPAY5 callers) is still unbounded and unambiguous',(await q(`select public.oneride_late_payments_sweep() n`))[0].n===1&&(await reqs(S3))===1);
  await t.close(); }
// ---------- S13e: a busy one-open slot at the front of the queue neither starves later rides nor spends budget
{ const t=await newDb(); const {ex,q,dpRide,ledg,reqs,rc}=t;
  const X=await dpRide('xa'); await ex(`select public.oneride_wompi_paid('${X}',1000000,'xa')`); await ex(`select public.oneride_wompi_paid('${X}',1000000,'xb')`);
  const Y=await dpRide('ya'); await ex(`select public.oneride_wompi_paid('${Y}',1000000,'ya')`);
  const j=await rc(1,6);
  ok('S13e ride X (slot busy, second approval waiting) does not block ride Y at limit 1; X keeps waiting without error',(await reqs(X))===1&&(await reqs(Y))===1&&(await ledg(X)).filter(l=>!l.f).length===1&&(await ledg(X)).every(l=>l.drain_error===null),{j});
  await t.close(); }
// ---------- S13f: concurrency
{ const t=await newDb(); const {ex,q,cnt,ledg,reqs,rc,waiting,mk}=t;
  const [R1,R2]=await waiting(2,'wf'); const c1=await mk(), c2=await mk();
  await c1.query('begin'); const a=await rc(1,6,c1);
  const b=await Promise.race([rc(1,6,c2),sleep(4000).then(()=>'TIMEOUT')]);
  ok('S13f while caller 1 holds ride 1 (uncommitted), caller 2 does NOT wait: it completes and links ride 2',b!=='TIMEOUT'&&b.linked===1,{a,b});
  await c1.query('commit');
  ok('S13f after commit: both rides have exactly one request, each ledger row linked once',(await reqs(R1))===1&&(await reqs(R2))===1&&(await cnt(`public.ride_provider_late_payments where refund_request_id is not null`))===2);
  await c1.end(); await c2.end(); await t.close(); }
{ const t=await newDb(); const {ex,q,cnt,reqs,rc,waiting,mk}=t; const rides=await waiting(6,'wg'); const cs=[]; for(let i=0;i<6;i++) cs.push(await mk());
  let errs=[],tot=0; for(let round=0;round<6&&tot<6;round++){ const res=await Promise.all(cs.map(c=>rc(1,6,c).catch(e=>{errs.push(String(e.message));return {linked:0}}))); tot+=res.reduce((s,x)=>s+x.linked,0); }
  const per=[]; for(const r of rides) per.push(await reqs(r));
  ok('S13g six concurrent limit-1 callers, repeated: no error, no deadlock, every ride exactly one request, total reported links = 6',errs.length===0&&per.every(x=>x===1)&&tot===6&&(await cnt(`public.ride_provider_late_payments where refund_request_id is not null`))===6&&(await cnt(`public.ride_refund_requests`))===6,{errs,per,tot});
  for(const c of cs) await c.end(); await t.close(); }
{ const t=await newDb(); const {ex,q,cnt,dpRide,reqs,rc,mk}=t; const rides=[]; for(let i=0;i<4;i++) rides.push(await dpRide('h'+i+'a'));
  for(let i=0;i<4;i++){ await ex(`select public.oneride_late_intake_enqueue('${rides[i]}',1000000,'h${i}a')`); await ex(`select public.oneride_late_intake_enqueue('${rides[i]}',1000000,'h${i}b')`); await ex(`select public.oneride_late_intake_enqueue('${rides[(i+1)%4]}',1000000,'h${i}c')`); }
  const c1=await mk(),c2=await mk(),c3=await mk(); const errs=[];
  for(let round=0;round<8;round++){ await ex(`update public.ride_late_intake_retry set next_attempt_at=now() where done_at is null`); await Promise.all([c1,c2,c3].map(c=>rc(4,6,c).catch(e=>errs.push(String(e.message))))); }
  ok('S13h three concurrent callers over queued intake rows spanning shared rides: no deadlock or error, all 12 rows done, one ledger row each',errs.length===0&&(await cnt(`public.ride_late_intake_retry where done_at is null`))===0&&(await cnt(`public.ride_provider_late_payments`))===12,{errs});
  const per=[]; for(const r of rides) per.push(await reqs(r)); ok('S13h each ride has at most one open request (live one-open slot respected), the rest wait',per.every(x=>x===1),per);
  await c1.end();await c2.end();await c3.end(); await t.close(); }
{ const t=await newDb(); const {ex,q,cnt,dpRide,reqs,rc,mk}=t; const R=await dpRide('cb1'); const c1=await mk(),c2=await mk();
  await ex(`select public.oneride_late_intake_enqueue('${R}',1000000,'cb1')`);
  const rs=await Promise.all([c1.query(`select public.oneride_wompi_paid('${R}',1000000,'cb1')`).then(()=>null,e=>String(e.message)),rc(5,6,c2).then(()=>null,e=>String(e.message)),c1.query(`select public.oneride_wompi_paid('${R}',1000000,'cb1')`).then(()=>null,e=>String(e.message))]);
  ok('S13i callback replay racing the recovery worker: no error, ONE ledger row, ONE alert, ONE request',rs.every(x=>x===null)&&(await cnt(`public.ride_provider_late_payments where ride_id='${R}'`))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct' and context->>'ride'='${R}'`))===1&&(await reqs(R))===1,rs);
  await c1.end();await c2.end(); await t.close(); }
// ---------- S13j: per-stage limits hold
{ const t=await newDb(); const {ex,q,cnt,dpRide,rc}=t; for(let i=0;i<5;i++) await dpRide('lim'+i,1000000,(5-i)+' minutes');
  const j=await rc(2,6); ok('S13j limit 2: at most 2 discovered, at most 2 intake attempts, at most 2 links',j.scanned===2&&j.intake_done===2&&j.linked===2&&(await cnt(`public.ride_late_intake_retry`))===2,j); await t.close(); }
// ---------- S13k: pause (disable-first rollback), support requeue, closed to app roles
{ const t=await newDb(); const {ex,q,cnt,dpRide,ledg,reqs,rc,resetDue,mk}=t;
  const R=await dpRide('pz1'); await ex(`update public.ride_late_recovery_settings set enabled=false`); const p=await rc();
  ok('S13k paused: recovery is a harmless no-op (a scheduled job keeps working), nothing discovered or linked',p.paused===true&&(await ledg(R)).length===0&&(await cnt(`public.ride_late_intake_retry`))===0,p);
  ok('S13k paused: callback intake and Edge enqueue still work (nothing is lost while paused)',(await thr(()=>ex(`select public.oneride_late_intake_enqueue('${R}',1000000,'pz-q')`)))===null&&(await thr(()=>ex(`select public.oneride_wompi_paid('${R}',1000000,'pz1')`)))===null&&(await ledg(R)).length===1);
  await ex(`update public.ride_late_recovery_settings set enabled=true`); const j=await rc(); ok('S13k re-enabled: recovery resumes and processes the queued row',j.paused===undefined&&(await cnt(`public.ride_late_intake_retry where done_at is not null`))===1,j);
  await ex(`alter table public.ride_provider_late_payments add constraint tmp_bad3 check (provider_ref <> 'ex1') not valid`);
  const E=await dpRide('ex1'); for(let i=0;i<3;i++){ await resetDue(); await rc(25,2); }
  const row=(await q(`select id,attempts,exhausted_alert is not null a from public.ride_late_intake_retry where ride_id='${E}'`))[0];
  ok('S13k exhausted: attempts at max, exactly one alert',row.attempts===2&&row.a&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${E}'`))===1,row);
  await ex(`alter table public.ride_provider_late_payments drop constraint tmp_bad3`);
  await rc(25,2); ok('S13k an exhausted row stays untouched until support acts',(await ledg(E)).length===0);
  ok('S13k support requeue is explicit, returns true once',(await q(`select public.oneride_late_intake_requeue('${row.id}') r`))[0].r===true);
  await rc(25,2); ok('S13k after requeue the row is ingested and linked once (ledger 1, request 1), still ONE exhaustion alert',(await ledg(E)).length===1&&(await reqs(E))===1&&(await cnt(`public.ops_alerts where code='wompi_after_direct_intake_exhausted' and context->>'ride'='${E}'`))===1);
  const roles=[]; for(const role of ['authenticated','anon']){ for(const call of [`select public.oneride_late_recovery()`,`select public.oneride_late_intake_requeue('${row.id}')`,`select public.oneride_late_payments_sweep_bounded(1)`,`select public.oneride_late_payments_drain_bounded('${E}',1)`,`select public.oneride_late_intake('${E}',1,'x',false)`,`select public.oneride_late_payments_sweep()`]){ await ex(`set role ${role}`); roles.push(await thr(()=>ex(call))); await ex('reset role'); } }
  ok('S13k every new entry point is closed to app roles (authenticated and anon)',roles.every(x=>x!==null&&/permission denied/.test(x)),roles);
  await t.close(); }
console.log(`S13 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
