// TOGGLE5 client hostile tests. usage: node client_test.mjs <chunk.js> [label]
import fs from 'fs';
const file=process.argv[2], label=process.argv[3]||file;
const src=fs.readFileSync(file,'utf8');
const sect=src.slice(src.indexOf('const owKey='),src.indexOf('const q=(i,a,d)=>new Intl'));
const U='aaaaaaaa-0000-4000-8000-00000000000a', V='bbbbbbbb-0000-4000-8000-00000000000b';
const FIRST='00000000-0000-4000-8000-000000000013', NEXT='00000000-0000-4000-8000-000000000014', P='00000000-0000-4000-8000-000000000011';
let pass=0,fail=0; const out=[];
const ck=(n,ok,d='')=>{ok?pass++:fail++;const l=(ok?'PASS ':'FAIL ')+n+(d!==''?'  -- '+d:'');console.log(l);};
function mkStore(o={}){const m=new Map(); return {getItem:k=>{if(o.getThrows)throw new Error('get');return m.has(k)?m.get(k):null},
  setItem:(k,v)=>{if(o.quota)throw Object.assign(new Error('quota'),{name:'QuotaExceededError'});if(o.drop)return;m.set(k,String(v))},
  removeItem:k=>{if(o.noRemove)throw new Error('remove denied');m.delete(k)},_m:m}}
function load(store,extra={}){
  const g={localStorage:store,crypto:globalThis.crypto,Date,setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,5)),Intl};
  const f=new Function(...Object.keys(g),sect+';return {owRole,owLoad,owKey,owDefinite}');return f(...Object.values(g))}
// fake server with revision/receipts semantics
function server(o={}){const s={rev:3,prim:P,sec:null,ops:new Map(),calls:[],applied:0,busy:o.busy||0,errOnce:o.errOnce||null,lose:o.lose||0,snapFail:o.snapFail||0,noExpected:o.noExpected||false};
  s.sb={rpc:async(n,a)=>{s.calls.push([n,a]);
    if(n==='wallet_role_snapshot'){if(s.snapFail){return {data:null,error:{code:'',status:503,message:'503'}}}return {data:{revision:s.rev,primary:s.prim,secondary:s.sec},error:null}}
    if(n==='wallet_role_op_status'){if(o.statusFail)return {data:null,error:{status:503,code:''}};return {data:s.ops.get(a.p_op)||null,error:null}}
    if(n==='wallet_set_method_role'){
      if(s.noExpected&&'p_expected' in a)return {data:null,error:{code:'PGRST202',status:404,message:'no function'}};
      if(s.errOnce){const e=s.errOnce;s.errOnce=null;return {data:null,error:e}}
      if(s.busy>0){s.busy--;return {data:{status:'busy'},error:null}}
      if(s.ops.has(a.p_op)){return {data:{...s.ops.get(a.p_op),replayed:true},error:null}}
      let out; if(a.p_expected_rev!==s.rev||(a.p_expected&&(a.p_expected.primary!==s.prim||a.p_expected.secondary!==s.sec))){out={status:'conflict',revision:s.rev,primary:s.prim,secondary:s.sec}}
      else{s.applied++;if(a.p_role==='secondary')s.sec=a.p_on?a.p_method:null;s.rev++;out={status:'applied',revision:s.rev,primary:s.prim,secondary:s.sec}}
      s.ops.set(a.p_op,out); if(s.lose>0){s.lose--;throw new Error('network lost ACK')} return {data:out,error:null}}
    throw new Error('unexpected rpc '+n)}}; s.writes=()=>s.calls.filter(c=>c[0]==='wallet_set_method_role');return s}
const t={id:FIRST};
// ---- hostile 1: quota failure => ZERO dispatch + 'storage'
{const st=mkStore({quota:true}),sv=server(),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('Q1 storage quota: zero wallet_set_method_role dispatch',sv.writes().length===0,'writes='+sv.writes().length);
 ck('Q1 storage quota: returns "storage" (localized recovery path)',r==='storage',r);
 ck('Q1 no server mutation',sv.applied===0&&sv.sec===null)}
{const st=mkStore({drop:true}),sv=server(),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('Q2 silent write drop (setItem no-ops): zero dispatch',sv.writes().length===0&&r==='storage',r+' writes='+sv.writes().length)}
{const st=mkStore({getThrows:true}),sv=server(),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('Q3 storage unreadable: zero dispatch',sv.writes().length===0,r)}
// ---- lost ACK then reload: op id stable, replay once
{const st=mkStore(),sv=server({lose:1});let m=load(st);let r=await m.owRole(sv.sb,U,t,'secondary',true);
 const rec=JSON.parse(st.getItem('ow_wr_intent:'+U)||'null');
 ck('L1 lost ACK -> unknown, durable record kept',r==='unknown'&&!!rec,r);
 const op1=sv.writes()[0][1].p_op; m=load(st);// reload
 r=await m.owRole(sv.sb,U,{id:rec.m},rec.r,rec.on); const w=sv.writes();
 ck('L1 reload retry reuses SAME op id (no second ID)',w.length===2&&w[1][1].p_op===op1,'ops='+w.map(x=>x[1].p_op.slice(0,4)));
 ck('L1 replay side-effect free (applied once)',sv.applied===1&&r==='ok',r+' applied='+sv.applied);
 ck('L1 record cleared after definite outcome',st.getItem('ow_wr_intent:'+U)===null)}
// ---- hostile: retryable SQLSTATEs must NOT be treated as definite rejection
for(const code of ['40P01','40001','55P03','57014','53300','08006']){
 const st=mkStore(),sv=server({errOnce:{code,status:409,message:'x'}}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('E '+code+' is retryable: "unknown" and durable record kept',r==='unknown'&&!!st.getItem('ow_wr_intent:'+U),r)}
{const st=mkStore(),sv=server({errOnce:{code:'22023',status:400,message:'bad'}}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('E 22023 definite rejection still "rejected", record cleared',r==='rejected'&&st.getItem('ow_wr_intent:'+U)===null,r)}
// ---- busy retry same op
{const st=mkStore(),sv=server({busy:2}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);const w=sv.writes();
 ck('B1 busy x2 then applied: result ok',r==='ok',r);
 ck('B1 all dispatches reuse the same op id and revision',w.length===3&&new Set(w.map(x=>x[1].p_op)).size===1&&new Set(w.map(x=>x[1].p_expected_rev)).size===1,w.length)}
{const st=mkStore(),sv=server({busy:9}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('B2 busy persists: "unknown" with durable record (Retry reachable)',r==='unknown'&&!!st.getItem('ow_wr_intent:'+U)&&sv.applied===0,r)}
// ---- snapshot failure: zero write
{const st=mkStore(),sv=server({snapFail:1}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('N1 snapshot 503: unknown, zero write, no record',r==='unknown'&&sv.writes().length===0&&st.getItem('ow_wr_intent:'+U)===null,r)}
// ---- invalid / foreign / corrupt persisted data
{const st=mkStore(),sv=server(),m=load(st);const foreignOp='11111111-1111-4111-8111-111111111111';
 st.setItem('ow_wr_intent:'+U,JSON.stringify({op:foreignOp,m:FIRST,k:FIRST+':secondary:1',r:'secondary',on:true,rev:3,u:V,t:Date.now()}));
 const r=await m.owRole(sv.sb,U,t,'secondary',true);const w=sv.writes();
 ck('V1 record stamped for another account never dispatched',w.length===1&&w[0][1].p_op!==foreignOp,w.map(x=>x[1].p_op.slice(0,4)))}
{const st=mkStore(),sv=server(),m=load(st);st.setItem('ow_wr_intent:'+U,'{not json');const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('V2 corrupt record replaced by a verified new intent, one dispatch',r==='ok'&&sv.writes().length===1,r)}
{const st=mkStore(),sv=server(),m=load(st);st.setItem('ow_wr_intent:'+U,JSON.stringify({op:'not-a-uuid',m:FIRST,k:'x',r:'secondary',on:true,rev:3}));const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('V3 invalid-shape record (bad op id) never dispatched as-is',sv.writes().length===1&&sv.writes()[0][1].p_op!=='not-a-uuid',r)}
{const st=mkStore({quota:true}),sv=server(),m=load(st);st._m.set('ow_wr_intent:'+U,'{corrupt');const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('V4 corrupt record + storage cannot save: zero dispatch',sv.writes().length===0&&r==='storage',r)}
{const st=mkStore(),sv=server({statusFail:true}),m=load(st);const old=Date.now()-3*864e5;
 st.setItem('ow_wr_intent:'+U,JSON.stringify({op:'22222222-2222-4222-8222-222222222222',m:FIRST,k:FIRST+':secondary:1',r:'secondary',on:true,rev:3,u:U,t:old}));
 const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('X1 expired intent + status check 503: unknown, record kept, zero write, no second id',r==='unknown'&&sv.writes().length===0&&!!st.getItem('ow_wr_intent:'+U),r)}
{const st=mkStore(),sv=server(),m=load(st);const old=Date.now()-3*864e5;
 st.setItem('ow_wr_intent:'+U,JSON.stringify({op:'22222222-2222-4222-8222-222222222222',m:FIRST,k:FIRST+':secondary:1',r:'secondary',on:true,rev:3,u:U,t:old}));
 const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('X2 expired same-switch intent verified, cleared, NOT re-sent ("conflict": choose again), zero write',r==='conflict'&&sv.writes().length===0&&st.getItem('ow_wr_intent:'+U)===null,r)}
{const st=mkStore(),sv=server(),m=load(st);const old=Date.now()-3*864e5;
 st.setItem('ow_wr_intent:'+U,JSON.stringify({op:'22222222-2222-4222-8222-222222222222',m:NEXT,k:NEXT+':secondary:1',r:'secondary',on:true,rev:3,u:U,t:old}));
 const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('X3 expired other-switch intent verified+cleared, new deliberate toggle proceeds with a new op',r==='ok'&&sv.writes().length===1&&sv.writes()[0][1].p_op!=='22222222-2222-4222-8222-222222222222',r)}
// ---- cleanup failure after definite outcome
{const st=mkStore({noRemove:true}),sv=server(),m=load(st);let r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('K1 applied, cleanup fails: result ok, one apply',r==='ok'&&sv.applied===1,r);
 // other device switches backup off; user deliberately taps the same switch again
 sv.sec=null;sv.rev++; r=await m.owRole(sv.sb,U,t,'secondary',true);const w=sv.writes();
 ck('K2 deliberate re-toggle after failed cleanup uses a NEW op (not a stale replay)',w.length===2&&w[0][1].p_op!==w[1][1].p_op&&sv.sec===FIRST&&r==='ok','applied='+sv.applied+' r='+r)}
{const st=mkStore({noRemove:true}),sv=server(),m1=load(st);await m1.owRole(sv.sb,U,t,'secondary',true);const rec=JSON.parse(st.getItem('ow_wr_intent:'+U));
 const m2=load(st);const r=await m2.owRole(sv.sb,U,{id:rec.m},rec.r,rec.on);
 ck('K3 after reload with undeleted completed record, Retry replays side-effect-free',r==='ok'&&sv.applied===1&&sv.writes()[1][1].p_op===rec.op,r+' applied='+sv.applied)}
// ---- p_expected
{const st=mkStore(),sv=server(),m=load(st);await m.owRole(sv.sb,U,t,'secondary',true);const a=sv.writes()[0][1];
 ck('P1 selected set (primary/secondary) sent for server-side validation',a.p_expected&&a.p_expected.primary===P&&a.p_expected.secondary===null,JSON.stringify(a.p_expected))}
{const st=mkStore(),sv=server({noExpected:true}),m=load(st);const r=await m.owRole(sv.sb,U,t,'secondary',true);
 ck('P2 older server without p_expected: retried same op without it, applies once',r==='ok'&&sv.applied===1&&new Set(sv.writes().map(x=>x[1].p_op)).size===1,r)}
{const st=mkStore(),sv=server();sv.sec=NEXT;const m=load(st);const r=await m.owRole(sv.sb,U,{id:FIRST},'primary',true);
 ck('P3 promote to primary still works',r==='ok',r)}
console.log(`== ${label}: ${pass} passed, ${fail} failed of ${pass+fail}`);process.exit(fail);
