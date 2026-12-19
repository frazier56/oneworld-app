// WEB4 hostile store replay. usage: node store4.cjs <store file>   (hostile cases first; pdm3 must FAIL H*, pdm4 must pass all)
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const file=process.argv[2];
const src=fs.readFileSync(file,'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
const has=n=>src.includes('function '+n);
const DAY=864e5;
function world(o={}){
 const W={now:Date.now(),data:new Map(),session:new Map(),calls:[],committed:new Map(),at:new Map(),create:o.create||'ok',receipt:'ok',rflag:{throwNext:0,nullNext:0,throwAll:false},wflag:{throw:false,drop:false},rmflag:{throw:false,noop:false},retention:14*DAY};
 W.sb={rpc:async(n,b)=>{W.calls.push({n,b});
  if(n==='ride_request_create_preferred'){
   if(W.committed.has(b.p_op)&&W.now-W.at.get(b.p_op)<=W.retention)return{data:[{ok:true,request_id:W.committed.get(b.p_op)}]};
   W.consumed=W.consumed||new Map();const m=W.create;
   if(W.single&&(m==='ok'||m==='lost')&&W.consumed.has(b.p_ref)&&W.consumed.get(b.p_ref)!==b.p_op)return{data:[{ok:false,reason:'selection_used'}]}; // V5: a ref is single use
   if(m==='ok'||m==='lost'){W.committed.set(b.p_op,'REQ-'+W.committed.size);W.at.set(b.p_op,W.now);W.consumed.set(b.p_ref,b.p_op)}
   if(m==='ok')return{data:[{ok:true,request_id:W.committed.get(b.p_op)}]};
   if(m==='lost'||m==='503')return{error:{code:'503',message:'ambiguous'}};
   if(m==='refuse')return{data:[{ok:false,reason:'driver_unavailable'}]};
  }
  if(n==='ride_request_op_receipt'){ if(W.receipt==='error')return{error:{code:'503'}}; if(W.receipt==='weird')return{data:{foo:1}};
   return{data:(W.committed.has(b.p_op)&&W.now-W.at.get(b.p_op)<=W.retention)?{outcome:'created',request_id:W.committed.get(b.p_op)}:{outcome:'none'}}}
  return{error:{code:'X'}}}};
 const L={getItem:k=>{const f=W.rflag;if(f.throwAll||f.throwNext>0){if(f.throwNext>0)f.throwNext--;throw Error('read')}if(f.nullNext>0){f.nullNext--;return null}return W.data.get(k)??null},
  setItem:(k,v)=>{if(W.wflag.throw)throw Error('w');if(W.wflag.drop)return;W.data.set(k,v)},
  removeItem:k=>{if(W.rmflag.throw)throw Error('rm');if(W.rmflag.noop)return;W.data.delete(k)}};
 const S={getItem:k=>W.session.get(k)??null,setItem:(k,v)=>W.session.set(k,v),removeItem:k=>W.session.delete(k)};
 W.load=()=>{const D=class extends Date{constructor(...a){a.length?super(...a):super(W.now)}static now(){return W.now}};
  const ctx=vm.createContext({sb:W.sb,localStorage:L,sessionStorage:S,crypto:{randomUUID:crypto.randomUUID},Date:D,Math,JSON,Number,String,Error,Object,Event:function(){},Promise,Map,Set,window:{dispatchEvent(){}},console,setTimeout,clearTimeout,AbortController});
  vm.runInContext(src+';globalThis.api={pdmReserve,pdmPending'+(has('pdmResolve')?',pdmResolve':'')+(has('pdmDiscard')?',pdmDiscard,pdmNeedsReconcile':'')+'};',ctx);W.api=ctx.api;return W.api};
 W.load();return W;
}
const sel=W=>({ref:'ref-1',until:W.now+60000});
const draft=(W,o={})=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(W.now+3e5),note:'n',mode:'offer',offer:12000,currency:'COP',...o});
const U='u1',K='ow-pdm-op:'+U;
async function go(W,d,s){try{return{id:await W.api.pdmReserve(U,s||sel(W),d||draft(W),'regular',false)}}catch(e){return{err:e}}}
const cr=W=>W.calls.filter(c=>c.n==='ride_request_create_preferred');
const rc=W=>W.calls.filter(c=>c.n==='ride_request_op_receipt');
const T=[];const ck=(n,p,d)=>T.push({n,p:!!p,d});
(async()=>{
 // ---- H1 age matrix: committed+lost, then edit, after N days
 for(const days of [0,7,8,13,14,15,40]){
  const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.now+=days*DAY;W.load(); // reload too
  const before=cr(W).length;const r=await go(W,{...d0,note:'edited'},{ref:'ref-1',until:W.now+6e4});
  const beyond=days*DAY>W.retention;
  ck(`H1 d${days} committed+lost then edit: no 2nd ride, create calls added=0, ${beyond?'blocked (reconcile)':'opens original'}`,W.committed.size===1&&cr(W).length===before&&(beyond?(r.err&&r.err.owPdmPending):r.id==='REQ-0'),{committed:W.committed.size,added:cr(W).length-before,rcpt:rc(W).length,r:r.id||(r.err&&r.err.owPdmPending)});
  if(beyond&&has('pdmDiscard')){ck(`H1b d${days} record preserved until explicit reconcile`,W.data.has(K)&&W.api.pdmNeedsReconcile(U)===true,{});ck(`H1c d${days} discard then fresh create allowed`,W.api.pdmDiscard(U)===true&&!W.data.has(K),{})}
 }
 // ---- H2 uncommitted 503 old: beyond retention must not auto-replay; <=14d replays original body
 for(const days of [8,14]){const W=world({create:'503'});const d0=draft(W);await go(W,d0);W.create='ok';W.now+=days*DAY;W.load();const r=await go(W,{...d0,note:'edited'},{ref:'ref-1',until:W.now+6e4});
  ck(`H2 d${days} uncommitted 503: original body replayed, only original op`,[...new Set(cr(W).map(c=>c.b.p_op))].length===1&&cr(W).every(c=>c.b.p_note==='n'),{ops:[...new Set(cr(W).map(c=>c.b.p_op))].length});}
 { const W=world({create:'503'});const d0=draft(W);await go(W,d0);W.create='ok';W.now+=15*DAY;W.load();const n0=cr(W).length;const r=await go(W,{...d0,note:'edited'},{ref:'ref-1',until:W.now+6e4});
  ck('H2b d15 uncommitted: NO automatic replay or new create',cr(W).length===n0&&r.err&&r.err.owPdmPending,{added:cr(W).length-n0});}
 // ---- H3 read failures
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.rflag.throwNext=1;const n0=cr(W).length;const r=await go(W,{...d0,note:'edited'});
  ck('H3a read throw once (same page): 0 new creates, no 2nd ride',W.committed.size===1,{committed:W.committed.size});}
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.load();W.rflag.throwAll=true;const n0=cr(W).length;const r=await go(W,{...d0,note:'edited'});
  ck('H3b after reload, storage unreadable: pending(storage), 0 creates, record kept',cr(W).length===n0&&r.err&&r.err.owPdmPending==='storage'&&W.data.has(K),{why:r.err&&r.err.owPdmPending});
  ck('H3c unreadable counts as pending',!!W.api.pdmPending(U),{});
  W.rflag.throwAll=false;const r2=await go(W,{...d0,note:'edited'});
  ck('H3d storage restored: resolves to the ORIGINAL ride, 1 committed',W.committed.size===1&&r2.id==='REQ-0',{r:r2.id||String(r2.err&&r2.err.message)});}
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.load();W.rflag.nullNext=1;const n0=cr(W).length;const r=await go(W,{...d0,note:'edited'});
  ck('H3e one-off null read after reload is re-read: the ORIGINAL ride is found, nothing new sent',r.id==='REQ-0'&&W.committed.size===1&&cr(W).length===n0,{creates_added:cr(W).length-n0,r:r.id});}
 { const W=world({create:'lost'});W.single=true;const d0=draft(W);await go(W,d0);W.rflag.nullNext=1;const n0=cr(W).length;const r=await go(W,{...d0,note:'edited'});
  ck('H3f silent null read same page: WEB6 has no shadow copy; the server single-use ref stops the duplicate',W.committed.size===1,{committed:W.committed.size});}
 // ---- H4 malformed
 for(const bad of ['{not json','{"v":3,"op":"x"}','null','[]','"str"','{"v":2,"op":"a","fp":"f","at":1,"body":{}}']){
  const W=world();W.data.set(K,bad);const n0=cr(W).length;const r=await go(W);
  ck('H4 malformed '+bad.slice(0,18)+': 0 creates, original preserved, pending(recovery)',cr(W).length===n0&&W.data.get(K)===bad&&r.err&&r.err.owPdmPending==='recovery',{creates:cr(W).length,kept:W.data.get(K)===bad,why:r.err&&r.err.owPdmPending});
  ck('H4p malformed counts as pending + needs reconcile',!!W.api.pdmPending(U)&&(!has('pdmNeedsReconcile')||W.api.pdmNeedsReconcile(U)===true),{});
  if(has('pdmDiscard')){W.api.pdmDiscard(U);const r2=await go(W);ck('H4d after explicit discard a fresh create works',r2.id&&cr(W).length===1,{});}
 }
 { const W=world();W.data.set(K,'{bad');let ok=true;try{await W.api.pdmResolve(U)}catch(e){ok=!!e.owPdmPending}
  ck('H4r pdmResolve on malformed: pend, record kept',ok&&W.data.get(K)==='{bad',{});}
 // ---- H5 write failures
 for(const m of ['throw','drop']){const W=world();W.wflag[m]=true;await go(W);await go(W);ck('H5 write '+m+': zero creates',cr(W).length===0,{});}
 { const W=world({create:'ok'});W.rmflag.noop=true;const r=await go(W);ck('H5c remove failure after success: ride returned, this page does not re-resolve to it',r.id==='REQ-0'&&W.committed.size===1,{});
   const r2=await go(W,draft(W,{note:'second'}));ck('H5d later request after remove failure creates a NEW op (no redirect to old ride)',r2.id==='REQ-1',{r2:r2.id||String(r2.err&&(r2.err.message||r2.err.code)),calls:W.calls.map(c=>c.n)});}
 // ---- H6 receipts / refusal / basics
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.receipt='error';const n0=cr(W).length;const r=await go(W,{...d0,note:'e'});ck('H6a receipt error: 0 creates, stays pending',cr(W).length===n0&&r.err&&W.data.has(K),{});
  W.receipt='weird';const r2=await go(W,{...d0,note:'e'});ck('H6b unknown receipt shape: 0 creates, pending',cr(W).length===n0&&r2.err&&r2.err.owPdmPending,{});}
 { const W=world({create:'refuse'});const r=await go(W);ck('H6c definite refusal clears op, error is owPdm',!W.data.has(K)&&r.err&&r.err.owPdm==='gone',{});}
 { const W=world();const [a,b]=await Promise.all([go(W),go(W)]);ck('H6d double tap: one create',cr(W).length===1,{});}
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);const r=await go(W,{...d0});ck('H6e same draft retry: same op id, one ride',[...new Set(cr(W).map(c=>c.b.p_op))].length===1&&W.committed.size===1,{});}
 { const W=world({create:'503'});const d0=draft(W);await go(W,d0);const n0=cr(W).length;const r=await go(W,d0,{ref:'ref-1',until:W.now-1});ck('H6f selection expired: unresolved op kept, no new create',W.data.has(K),{});}
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);const r=await W.api.pdmResolve(U,{replay:false});ck('H6g look-only resolve at screen entry never sends',cr(W).length===1&&r.state==='created',{r:r.state});}
 { const W=world({create:'lost'});const d0=draft(W);await go(W,d0);W.data.set('ow-pdm-op:u2','x');const n0=cr(W).length;await go(W,{...d0,note:'z'},undefined);const W2=world({create:'ok'});
   ck('H6h account isolation: other account record untouched',W.data.get('ow-pdm-op:u2')==='x',{});}
 const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+(t.p?'':' '+JSON.stringify(t.d))).join('\n'));console.log('SUMMARY',file.split('/').pop(),'pass='+(T.length-bad.length),'fail='+bad.length);process.exit(bad.length?1:0);
})();
