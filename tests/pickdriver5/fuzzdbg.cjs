// WEB5 seeded randomized interleaving harness (header of store5 reused)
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

const N=+process.argv[3]||2000;
const U='u1',K='ow-pdm-op:'+U;
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let LASTS='';let CUR=null;const tick=()=>new Promise(r=>setImmediate(r)).then(()=>{if(CUR&&process.env.DBG==String(CUR.seed)){const st=stored(CUR.W);const x=st?((st.op||'?').slice(0,4)+'/'+(st.body&&st.body.p_op||'').slice(0,4)):'-';if(x!==LASTS){LASTS=x;(CUR.W._ev=CUR.W._ev||[]).push('STORE='+x+' calls='+CUR.W.calls.length)}}});
const sel=(W,ref)=>({ref,until:W.now+60000});
const draft=(W,n)=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(W.now+3e5),note:n,mode:'offer',offer:12000,currency:'COP'});
const stored=W=>{const r=W.data.get(K);try{return r?JSON.parse(r):null}catch{return 'BAD'}};
async function one(seed){
 const R=rng(seed),W=server();CUR={seed,W};const tabs=[W.tab(),W.tab()],pick=a=>a[Math.floor(R()*a.length)];
 const term=new Map();const orpc=W.sb.rpc;W.sb.rpc=async(n,b)=>{ // contract: create is idempotent on op INCLUDING definite refusals (terminal per op)
  if(n==='ride_request_create_preferred'&&term.has(b.p_op)){W.calls.push({n,b});return term.get(b.p_op)}
  if(n==='ride_request_create_preferred'&&!W.committed.has(b.p_op)&&(W.createMode==='refuse'||W.createMode==='owrefuse'))term.set(b.p_op,W.createMode==='refuse'?{data:[{ok:false,reason:'driver_unavailable'}]}:{error:{code:'OW409',message:'refused'}}); // decision recorded at arrival, atomically
  if(n==='ride_request_create_preferred'&&term.has(b.p_op)){W.calls.push({n,b});return term.get(b.p_op)}
  const wasM=W.createMode;const r=await orpc(n,b);
  if(n==='ride_request_create_preferred'&&!W.committed.has(b.p_op)&&r&&r.data&&r.data[0]&&r.data[0].ok===false||r&&r.error&&r.error.code==='OW409')term.set(b.p_op,r);
  return r};
 const allg=[];const og=W.gate;W.gate=k=>{const g=og(k);allg.push(g);return g};const observed=new Set(),opOfNote=new Map(),pend=[],viol=[];
 const done=new Set(); // intents whose ride was observed -> user does not resubmit
 const intents=['n0','n1','n2'];
 const noteOf=op=>{for(const c of W.calls)if(c.b&&c.b.p_op===op&&c.n==='ride_request_create_preferred')return c.b.p_note||c.b.p_message||JSON.stringify(c.b).match(/n[0-9]/)?.[0]};
 const ev=()=>{const k=R();(W._ev=W._ev||[]).push(k<.35?'go':k<.6?'resolve':k<.75?'gate':k<.9?'rel':'time');
  if(k<.35){const n=pick(intents),t=tabs[intents.indexOf(n)%2];if(done.has(n))return;{const st0=stored(W);const bound=st0&&st0!=='BAD'&&JSON.stringify(st0.body||st0).includes(n);const has=[...W.committed.keys()].some(op=>{const c=W.calls.find(c=>c.b&&c.b.p_op===op);return c&&JSON.stringify(c.b).includes('"'+n+'"')||c&&(JSON.stringify(c.b).match(/n[0-2]/)||[])[0]===n});if(has&&!bound)return}
    W.createMode=pick(['ok','lost','503','refuse','owrefuse']);
    const ti=tabs.indexOf(t);(W._ev=W._ev||[]).push('GO tab'+ti+' '+n+' mode='+W.createMode+' st='+((stored(W)||{}).op||'-').slice(0,4));pend.push(t.api.pdmReserve(U,sel(W,'ref-'+n),draft(W,n),'regular',false).then(id=>{(W._ev=W._ev||[]).push('GOok '+n+' '+id);observed.add(id);done.add(n)},e=>{(W._ev=W._ev||[]).push('GOerr '+n+' '+String(e&&e.message).slice(0,30))}))}
  else if(k<.6){const t=pick(tabs);(W._ev=W._ev||[]).push('RES tab'+tabs.indexOf(t)+' st='+((stored(W)||{}).op||'-').slice(0,4));pend.push(t.api.pdmResolve(U,R()<.5?{replay:false}:undefined).then(r=>{(W._ev=W._ev||[]).push('RESdone '+(r&&r.state)+' '+(r&&r.op||'').slice(0,4));if(r&&r.state==='created'){observed.add(r.id);const c=W.calls.find(c=>c.b&&c.b.p_op===r.op);const m=c&&JSON.stringify(c.b).match(/n[0-2]/);if(m)done.add(m[0])}},()=>{}))}
  else if(k<.75){W.gate(pick(['receipt','create']))}
  else if(k<.9){for(const kind of ['receipt','create']){if(allg.length&&R()<.7){pick(allg).release()}}}
  else {W.now+=Math.floor(R()*40000)}
 };
 for(let i=0;i<14;i++){ev();for(let j=Math.floor(R()*3);j>0;j--)await tick()}
 let settled=false;const all=Promise.all(pend).then(()=>{settled=true});
 for(let i=0;i<60&&!settled;i++){for(const g of allg)g.release();await tick()}
 if(!settled)viol.push('hang');
 // drain: resolve until stable
 W.createMode='ok';W.receiptMode='ok';
 for(let i=0;i<3;i++){const r=await tabs[0].api.pdmResolve(U).catch(()=>null);if(r&&r.state==='created')observed.add(r.id)}
 // I1 at most one committed ride per intent (note)
 const per=new Map();for(const op of W.committed.keys()){const c=W.calls.find(c=>c.b&&c.b.p_op===op&&c.n==='ride_request_create_preferred');const n=c&&JSON.stringify(c.b).match(/n[0-2]/)?.[0];per.set(n,(per.get(n)||0)+1)}
 for(const [n,c] of per)if(c>1)viol.push('I1 '+n+' committed '+c);
 // I2 no committed ride lost: every committed request was returned to some caller or is still bound
 const st=stored(W);
 for(const [op,id] of W.committed)if(!observed.has(id)&&!(st&&st!=='BAD'&&st.op===op))viol.push('I2 ride '+id+' committed but never surfaced and binding gone');
 if(process.env.DBG==String(seed))console.log(JSON.stringify(W.calls.map(c=>[c.n.slice(-8),c.b.p_op&&c.b.p_op.slice(0,4),(JSON.stringify(c.b).match(/n[0-2]/)||[''])[0]])),'COMMITTED',JSON.stringify([...W.committed].map(([op,id])=>[op.slice(0,4),id,(JSON.stringify(W.calls.find(c=>c.b&&c.b.p_op===op).b).match(/n[0-2]/)||[''])[0]])),'CALLS',JSON.stringify(W.calls.map(c=>[c.n.slice(-7,-4),(c.b.p_op||'').slice(0,4),(JSON.stringify(c.b).match(/n[0-2]/)||[''])[0]])),'ev',JSON.stringify(W._ev));return viol;
}
(async()=>{let bad=0,first=[];for(let s=1;s<=N;s++){const v=await one(s);if(s==+process.env.DBG){};if(v.length){bad++;if(first.length<3)first.push({seed:s,v:v.slice(0,3)})}}
 console.log('seeds='+N+' violating='+bad,JSON.stringify(first));process.exitCode=bad?1:0})();
