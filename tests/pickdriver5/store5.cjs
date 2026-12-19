// WEB5 hostile store replay (stale async completion class). usage: node store5.cjs <store file>
// Hostile cases first. pdmStore-pdm4 must FAIL the S* race cases; pdmStore-pdm5 must pass all.
// Two "tabs" = two module instances (own memory + own sessionStorage) sharing one localStorage and one server.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const file=process.argv[2];
const src=fs.readFileSync(file,'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
const has=n=>src.includes('function '+n);
const DAY=864e5;
function server(){
 const W={now:Date.now(),data:new Map(),calls:[],committed:new Map(),at:new Map(),createMode:'ok',receiptMode:'ok',gates:{receipt:[],create:[]},rflag:{throwAll:false,throwNext:0},rmNoop:false};
 const wait=async(kind,v)=>{const g=W.gates[kind].shift();if(g){g.arrived();await g.p}return v};
 W.gate=kind=>{let release,arrived;const p=new Promise(r=>release=r),a=new Promise(r=>arrived=r);const g={p,arrived,release,arrivedP:a};W.gates[kind].push(g);return g};
 W.sb={rpc:async(n,b)=>{W.calls.push({n,b});
  if(n==='ride_request_create_preferred'){
   const m=W.createMode;let v;
   if(W.committed.has(b.p_op)) v={data:[{ok:true,request_id:W.committed.get(b.p_op)}]};
   else{
    if(m==='ok'||m==='lost'){W.committed.set(b.p_op,'REQ-'+W.committed.size);W.at.set(b.p_op,W.now)}
    v=m==='ok'?{data:[{ok:true,request_id:W.committed.get(b.p_op)}]}:m==='lost'||m==='503'?{error:{code:'503',message:'ambiguous'}}:m==='refuse'?{data:[{ok:false,reason:'driver_unavailable'}]}:m==='owrefuse'?{error:{code:'OW409',message:'refused'}}:{error:{code:'X'}};
   }
   return wait('create',v)}
  if(n==='ride_request_op_receipt'){
   const v=W.receiptMode==='error'?{error:{code:'503'}}:{data:W.committed.has(b.p_op)?{outcome:'created',request_id:W.committed.get(b.p_op)}:{outcome:'none'}};
   return wait('receipt',v)}
  return{error:{code:'X'}}}};
 W.tab=()=>{const T={session:new Map()};
  const L={getItem:k=>{if(W.rflag.throwAll||W.rflag.throwNext>0){if(W.rflag.throwNext>0)W.rflag.throwNext--;throw Error('read')}return W.data.get(k)??null},setItem:(k,v)=>W.data.set(k,v),removeItem:k=>{if(W.rmNoop)return;W.data.delete(k)}};
  const S={getItem:k=>T.session.get(k)??null,setItem:(k,v)=>T.session.set(k,v),removeItem:k=>T.session.delete(k)};
  const D=class extends Date{constructor(...a){a.length?super(...a):super(W.now)}static now(){return W.now}};
  const ctx=vm.createContext({sb:W.sb,localStorage:L,sessionStorage:S,crypto:{randomUUID:crypto.randomUUID},Date:D,Math,JSON,Number,String,Error,Object,Event:function(){},Promise,Map,Set,window:{dispatchEvent(){}},console});
  vm.runInContext(src+';globalThis.api={pdmReserve,pdmPending,pdmResolve,pdmDiscard,pdmNeedsReconcile,pdmOpClear,pdmSelClear,pdmIntentClear,pdmSelWrite,pdmIntentWrite,pdmSelPeek,pdmIntentPeek'+(has('pdmReconcileTarget')?',pdmReconcileTarget':'')+'};',ctx);
  T.api=ctx.api;T.S=S;return T};
 return W;
}
const sel=(W,ref='ref-1')=>({ref,until:W.now+60000});
const draft=(W,o={})=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(W.now+3e5),note:'n',mode:'offer',offer:12000,currency:'COP',...o});
const U='u1',K='ow-pdm-op:'+U;
const go=async(W,T,d,s)=>{try{return{id:await T.api.pdmReserve(U,s||sel(W),d||draft(W),'regular',false)}}catch(e){return{err:e}}};
const cr=W=>W.calls.filter(c=>c.n==='ride_request_create_preferred');
const stored=W=>{const r=W.data.get(K);try{return r?JSON.parse(r):null}catch{return 'BAD'}};
const T=[];const ck=(n,p,d)=>T.push({n,p:!!p,d});
const tick=()=>new Promise(r=>setImmediate(r));
let finished=false;
process.on('exit',c=>{if(!finished){const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+(t.p?'':' '+JSON.stringify(t.d))).join('\n'));console.log('INCOMPLETE (a hostile case never settled = hang = FAIL) pass='+(T.length-bad.length),'fail='+bad.length);process.exitCode=1}});
(async()=>{
 // ---- S1 Max's race: delayed look-only receipt returns after the op was resolved elsewhere and a NEWER lost-reply op exists
 { const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;
   const x1=await T1.api.pdmResolve(U);               // same op resolved + cleared meanwhile
   await go(W,T1,draft(W,{note:'second'}),sel(W,'ref-2'));  // newer intent, lost reply: record Y committed server-side
   const before=stored(W);g.release();const r=await old;const after=stored(W);
   ck('S1a stale look-only receipt does not delete the newer record',before&&after&&after.op===before.op,{before:before&&before.op,after:after&&after.op});
   ck('S1b stale result is superseded (not created, not clear)',r.state==='superseded',{r:r.state});
   await go(W,T1,draft(W,{note:'second'}),sel(W,'ref-2'));
   ck('S1c retry of newer request replays ITS op: 2 committed rides total',W.committed.size===2&&[...new Set(cr(W).map(c=>c.b.p_op))].length===2,{committed:W.committed.size,ops:[...new Set(cr(W).map(c=>c.b.p_op))].length});
 }
 // ---- S2 same, but old resolve was FULL (replay allowed) and the receipt says none, then a newer op appears
 { const W=server();W.createMode='503';const T1=W.tab();await go(W,T1,draft(W));
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U);await g.arrivedP;       // receipt for X in flight
   // another tab concludes X (server had it committed meanwhile), starts Y
   const T2=W.tab();W.createMode='ok';const x=[...W.committed.keys()];
   const rr=await T2.api.pdmResolve(U);
   W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   g.release();const r=await old;
   const n=cr(W).length;
   ck('S2a stale full resolve returns superseded, sends nothing more',r.state==='superseded'&&cr(W).length===n,{r:r.state});
   ck('S2b newer record kept after stale full resolve',stored(W)&&y&&stored(W).op===y.op,{});
 }
 // ---- S3 delayed create SUCCESS: the reply for X arrives after a newer op Y was written (other tab). X result must not clear Y.
 { const W=server();const T1=W.tab(),T2=W.tab();W.createMode='ok';const g=W.gate('create');
   T1.api.pdmSelWrite(U,{ref:'ref-1',until:W.now+60000,name:'n'});T1.api.pdmIntentWrite(U,'n');
   const p=go(W,T1,draft(W));await g.arrivedP;const x=stored(W);
   // another tab: X is committed -> resolve concludes + clears X, then it starts a NEW intent Y (lost reply)
   const rr=await T2.api.pdmResolve(U);W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   // meanwhile in T1 the user made a newer pick
   T1.api.pdmSelWrite(U,{ref:'ref-9',until:W.now+60000,name:'m'});
   g.release();const r=await p;
   ck('S3a delayed create success returns its own ride',r.id==='REQ-0',{r:r.id||String(r.err&&r.err.message)});
   ck('S3b newer stored op kept',stored(W)&&y&&stored(W).op===y.op,{});
   ck('S3c newer selection in the tab kept (only the consumed ref is cleared)',T1.api.pdmSelPeek(U)&&T1.api.pdmSelPeek(U).ref==='ref-9',{sel:T1.api.pdmSelPeek(U)});
 }
 // ---- S4 delayed definite REFUSAL for X while a newer op Y was written by another tab: Y kept
 { const W=server();const T1=W.tab(),T2=W.tab();W.createMode='503';await go(W,T1,draft(W));const x=stored(W);   // X unresolved (uncommitted)
   W.createMode='owrefuse';const g=W.gate('create');const p=T1.api.pdmResolve(U);                  // full resolve: receipt none -> replay create (held)
   await g.arrivedP;
   // other tab discards? simulate: X cleared by another tab through a different conclusive path, then Y written
   W.data.delete(K);W.createMode='lost';await go(W,T2,draft(W,{note:'second'}),sel(W,'ref-2'));const y=stored(W);
   g.release();let r;try{r=await p}catch(e){r={err:e}}
   ck('S4a delayed refusal for X leaves newer record Y',stored(W)&&y&&stored(W).op===y.op,{});
   ck('S4b delayed refusal for X is reported as superseded (or the refusal), never as clear over Y',!(r&&r.state==='clear'),{r:r&&r.state});
 }
 // ---- S5 concurrent entry look-only + submit with edited draft (resolve path) in one tab
 { const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);
   const g=W.gate('receipt');const lo=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;
   const sub=await go(W,T1,draft(W,{note:'edited'}));           // submit while look-only in flight: resolves X -> created, opens X
   g.release();const r=await lo;
   ck('S5a submit opened the original ride, one committed ride',sub.id==='REQ-0'&&W.committed.size===1,{sub:sub.id||String(sub.err&&sub.err.message),n:W.committed.size});
   ck('S5b late look-only reports the SAME ride (idempotent) or superseded; never a new create',(r.state==='created'&&r.id==='REQ-0'||r.state==='superseded')&&cr(W).length===1,{r:r.state,creates:cr(W).length});
 }
 // ---- S6 account isolation across tabs
 { const W=server();W.createMode='lost';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));W.data.set('ow-pdm-op:u2','{"keep":1}');
   const g=W.gate('receipt');const old=T1.api.pdmResolve(U,{replay:false});await g.arrivedP;await T2.api.pdmResolve(U);g.release();await old;
   ck('S6 other account record untouched',W.data.get('ow-pdm-op:u2')==='{"keep":1}',{});
 }
 // ---- S7 storage becomes unreadable / malformed while a receipt is in flight: preserved, superseded, no clear, no send
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W));const x0=W.data.get(K);
   const g=W.gate('receipt');const p=T1.api.pdmResolve(U);await g.arrivedP;W.rflag.throwAll=true;g.release();const r=await p;W.rflag.throwAll=false;
   ck('S7a unreadable storage at completion: superseded, record preserved',r.state==='superseded'&&W.data.get(K)===x0,{r:r.state});
   const g2=W.gate('receipt');const p2=T1.api.pdmResolve(U);await g2.arrivedP;W.data.set(K,'{bad');g2.release();const r2=await p2;
   ck('S7b malformed at completion: superseded, raw kept',r2.state==='superseded'&&W.data.get(K)==='{bad',{r:r2.state});
 }
 // ---- S8 pdmOpClear needs the op id and compares both bindings
 { const W=server();W.createMode='lost';const T1=W.tab();await go(W,T1,draft(W));const x=stored(W);
   const a=T1.api.pdmOpClear(U),b=T1.api.pdmOpClear(U,'not-it');
   ck('S8a clear without op or with a different op keeps the record',a===false&&b===false&&stored(W)&&stored(W).op===x.op,{a,b});
   const c=T1.api.pdmOpClear(U,x.op);ck('S8b clear with its own op removes it',c===true&&!W.data.has(K),{c});
   // stored op differs from the page's shadow (other tab rewrote it): even the shadow's own op must not delete the stored one
   const W2=server();W2.createMode='lost';const A=W2.tab(),B=W2.tab();await go(W2,A,draft(W2));const ax=stored(W2);
   W2.data.set(K,JSON.stringify({...ax,op:'other-op'}));
   const e=A.api.pdmOpClear(U,ax.op);ck('S8c shadow says X, stored says Y: nothing cleared',e===false&&stored(W2)&&stored(W2).op==='other-op',{e});
 }
 // ---- S9 reconcile bound to the displayed record
 if(has('pdmReconcileTarget')){ const W=server();W.createMode='lost';const T1=W.tab();const d0=draft(W);await go(W,T1,d0);W.now+=15*DAY;const T1b=W.tab();
   const tk=T1b.api.pdmReconcileTarget(U);ck('S9a old unresolved op exposes a reconcile target',typeof tk==='string'&&tk.startsWith('op:'),{tk});
   // a different (newer) record replaces it before the click
   const x=stored(W);W.data.set(K,JSON.stringify({...x,op:'newer-op',at:W.now-DAY*20}));
   const T1c=W.tab();const r=T1c.api.pdmDiscard(U,tk);
   ck('S9b stale reconcile click does not discard the newer record',r===false&&stored(W)&&stored(W).op==='newer-op',{r});
   const tk2=T1c.api.pdmReconcileTarget(U);ck('S9c click with the displayed token discards',T1c.api.pdmDiscard(U,tk2)===true&&!W.data.has(K),{});
   const W3=server();W3.data.set(K,'{bad');const T3=W3.tab();const tm=T3.api.pdmReconcileTarget(U);
   ck('S9d malformed record token; changed raw record not discarded by a stale click',typeof tm==='string'&&(W3.data.set(K,'{other bad'),T3.api.pdmDiscard(U,tm)===false)&&W3.data.get(K)==='{other bad',{tm});
 }
 // ---- S10 conditional selection / intent clear
 { const W=server();const T1=W.tab();T1.api.pdmSelWrite(U,{ref:'a',until:W.now+6e4,name:'n'});T1.api.pdmIntentWrite(U,'n');
   T1.api.pdmSelClear(U,'b');ck('S10a selection with another ref survives a clear for ref b',!!T1.api.pdmSelPeek(U),{});
   T1.api.pdmSelClear(U,'a');ck('S10b matching ref cleared',!T1.api.pdmSelPeek(U),{});
   const at=T1.api.pdmIntentPeek(U).at;T1.api.pdmIntentClear(U,at-1);ck('S10c newer intent survives older clear',!!T1.api.pdmIntentPeek(U),{});
   T1.api.pdmIntentClear(U,at);ck('S10d intent at/before the cutoff cleared',!T1.api.pdmIntentPeek(U),{});
   T1.api.pdmSelWrite(U,{ref:'a',until:W.now+6e4,name:'n'});T1.api.pdmSelClear(U);ck('S10e unconditional clear still clears (explicit choices)',!T1.api.pdmSelPeek(U),{});
 }
 // ---- S11 resolve awaited inside reserve, then another tab wrote a newer record: never write over it
 { const W=server();W.createMode='503';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));   // X unresolved, uncommitted
   W.createMode='refuse';const g=W.gate('create');                               // replay of X will be refused definitively, held
   const p=go(W,T1,draft(W,{note:'edited'}),sel(W,'ref-2'));await g.arrivedP;
   W.data.delete(K);W.createMode='lost';await go(W,T2,draft(W,{note:'third'}),sel(W,'ref-3'));const y=stored(W);
   const n0=cr(W).length;g.release();const r=await p;
   ck('S11a newer record from another tab kept, edited draft not sent over it',stored(W)&&y&&stored(W).op===y.op&&cr(W).length===n0&&r.err&&r.err.owPdmPending,{why:r.err&&r.err.owPdmPending,added:cr(W).length-n0});
 }
 // ---- S13 two tabs replay the SAME op at once: server is idempotent per op, both get the same ride, one committed
 { const W=server();W.createMode='503';const T1=W.tab(),T2=W.tab();await go(W,T1,draft(W));W.createMode='ok';
   const [a,b]=await Promise.all([T1.api.pdmResolve(U),T2.api.pdmResolve(U)]);
   ck('S13 same op resolved from two tabs: one committed ride, same id both, record gone',W.committed.size===1&&a.state==='created'&&b.state==='created'&&a.id===b.id&&!W.data.has(K),{a:a.state,b:b.state,n:W.committed.size});
 }
 // ---- S12 unchanged behaviours replayed: reserve success clears its own sel/intent; refusal clears only its own op
 { const W=server();const T1=W.tab();T1.api.pdmSelWrite(U,{ref:'ref-1',until:W.now+6e4,name:'n'});T1.api.pdmIntentWrite(U,'n');const r=await go(W,T1,draft(W));
   ck('S12a success: ride, op cleared, selection+intent consumed',r.id==='REQ-0'&&!W.data.has(K)&&!T1.api.pdmSelPeek(U)&&!T1.api.pdmIntentPeek(U),{});
   const W2=server();W2.createMode='refuse';const T2=W2.tab();const r2=await go(W2,T2,draft(W2));ck('S12b definite refusal clears own op, owPdm',!W2.data.has(K)&&r2.err&&r2.err.owPdm==='gone',{});
 }
 finished=true;const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+(t.p?'':' '+JSON.stringify(t.d))).join('\n'));console.log('SUMMARY',file.split('/').pop(),'pass='+(T.length-bad.length),'fail='+bad.length);process.exit(bad.length?1:0);
})().catch(e=>{console.error('HARNESS ERROR',e);process.exit(2)});
