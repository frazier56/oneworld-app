// WEB6 shared harness: a fake server that follows the V6 SQL contract, and "tabs" (module instances sharing one localStorage).
// V6 contract (see 20261219_oneride_pick_driver_map_v6.sql):
//  - create is idempotent per (rider, op): a committed op always answers its ride; a RECORDED definite refusal always answers the same refusal.
//  - returned refusals (createMode 'refuse') are recorded. Exception refusals (createMode 'owrefuse', rolled back) are NOT recorded.
//  - ride_request_op_abandon: created if it committed, otherwise records a refusal 'abandoned' (final).
//  - ride_request_op_receipt: created | refused | none.
// Two tabs = two vm contexts (own module memory + own sessionStorage) over ONE localStorage and ONE server.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const {AsyncLocalStorage}=require('async_hooks');
function load(file){
 const src=fs.readFileSync(file,'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
 const has=n=>src.includes('function '+n)||src.includes('const '+n);
 function server(){
  const W={now:Date.now(),data:new Map(),calls:[],committed:new Map(),refused:new Map(),at:new Map(),createMode:'ok',receiptMode:'ok',gates:{receipt:[],create:[],abandon:[]},rflag:{throwAll:false,throwNext:0},rmNoop:false,hang:{create:false,receipt:false,abandon:false},V5:false};
  W.consumed=new Map();W.seqN=0;W.cseq=new Map();W.commit=op=>{W.committed.set(op,'REQ-'+W.committed.size);W.at.set(op,W.now);W.cseq.set(op,++W.seqN)};
  const wait=async(kind,v)=>{const g=W.gates[kind].shift();if(g){g.arrived();await g.p}return v};
  W.gate=kind=>{let release,arrived;const p=new Promise(r=>release=r),a=new Promise(r=>arrived=r);const g={p,arrived,release,arrivedP:a};W.gates[kind].push(g);return g};
  const never=()=>new Promise(()=>{});
  W.als=new AsyncLocalStorage();
  W.sb={rpc:async(n,b)=>{W.calls.push({n,b,by:W.als.getStore()});
   if(n==='ride_request_create_preferred'){
    if(W.hang.create){ // the request reaches the server and commits, the reply never comes (worst case for a timeout)
     if(!W.committed.has(b.p_op)&&!W.refused.has(b.p_op)&&W.createMode==='ok'&&!W.consumed.has(b.p_ref)){W.commit(b.p_op);W.consumed.set(b.p_ref,b.p_op)}
     return never()}
    const m=W.createMode;let v;
    if(W.committed.has(b.p_op)) v={data:[{ok:true,request_id:W.committed.get(b.p_op)}]};
    else if(!W.V5&&W.refused.has(b.p_op)) v=W.refused.get(b.p_op).ret;
    else{
     if((m==='ok'||m==='lost')&&W.consumed.has(b.p_ref)){v={data:[{ok:false,reason:'selection_used'}]};if(!W.V5)W.refused.set(b.p_op,{reason:'selection_used',ret:v});return wait('create',v)} // the ref is single use (V5 consumed_at)
     if(m==='ok'||m==='lost'){W.commit(b.p_op);W.consumed.set(b.p_ref,b.p_op)}
     if(m==='refuse'){v={data:[{ok:false,reason:'driver_unavailable'}]};if(!W.V5)W.refused.set(b.p_op,{reason:'driver_unavailable',ret:v})}
     else v=m==='ok'?{data:[{ok:true,request_id:W.committed.get(b.p_op)}]}:m==='lost'||m==='503'?{error:{code:'503',message:'ambiguous'}}:m==='owrefuse'?{error:{code:'OW409',message:'refused'}}:{error:{code:'X'}};
    }
    return wait('create',v)}
   if(n==='ride_request_op_receipt'){
    if(W.hang.receipt)return never();
    const v=W.receiptMode==='error'?{error:{code:'503'}}:{data:W.committed.has(b.p_op)?{outcome:'created',request_id:W.committed.get(b.p_op)}:W.refused.has(b.p_op)&&!W.V5?{outcome:'refused',reason:W.refused.get(b.p_op).reason}:{outcome:'none'}};
    return wait('receipt',v)}
   if(n==='ride_request_op_abandon'){
    if(W.hang.abandon)return never();
    if(W.V5)return{error:{code:'PGRST202',message:'Could not find the function'}};
    let v;
    if(W.committed.has(b.p_op))v={data:{outcome:'created',request_id:W.committed.get(b.p_op)}};
    else{if(!W.refused.has(b.p_op))W.refused.set(b.p_op,{reason:'abandoned',ret:{data:[{ok:false,reason:'abandoned',replayed:true}]}});v={data:{outcome:'abandoned',reason:W.refused.get(b.p_op).reason}}}
    return wait('abandon',v)}
   return{error:{code:'X'}}}};
  W.tab=(opts={})=>{const T={session:new Map()};
   const L={getItem:k=>{if(W.rflag.throwAll||W.rflag.throwNext>0){if(W.rflag.throwNext>0)W.rflag.throwNext--;throw Error('read')}return W.data.get(k)??null},setItem:(k,v)=>{(W.slog=W.slog||[]).push('SET '+(String(v).match(/"op":"(\w{4})/)||[])[1]);W.data.set(k,v)},removeItem:k=>{(W.slog=W.slog||[]).push('DEL '+((W.data.get(k)||'').match(/"op":"(\w{4})/)||[])[1]);if(W.rmNoop)return;W.data.delete(k)}};
   const S={getItem:k=>T.session.get(k)??null,setItem:(k,v)=>T.session.set(k,v),removeItem:k=>T.session.delete(k)};
   const D=class extends Date{constructor(...a){a.length?super(...a):super(W.now)}static now(){return W.now}};
   const ctx=vm.createContext({sb:W.sb,localStorage:L,sessionStorage:S,crypto:{randomUUID:crypto.randomUUID},Date:D,Math,JSON,Number,String,Error,Object,Event:function(){},Promise,Map,Set,window:{dispatchEvent(){}},console,setTimeout,clearTimeout,AbortController});
   const names=['pdmReserve','pdmPending','pdmResolve','pdmDiscard','pdmNeedsReconcile','pdmOpClear','pdmSelClear','pdmIntentClear','pdmSelWrite','pdmIntentWrite','pdmSelPeek','pdmIntentPeek','pdmReconcileTarget','pdmAbandon','pdmTune'].filter(has);
   vm.runInContext(src+';globalThis.api={'+names.join(',')+'};',ctx);
   if(ctx.api.pdmTune)ctx.api.pdmTune({rpcMs:opts.rpcMs||2000});
   T.api=ctx.api;T.S=S;return T};
  return W;
 }
 return {server,src,has};
}
module.exports={load};
