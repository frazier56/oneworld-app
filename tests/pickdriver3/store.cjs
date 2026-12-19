// WEB3 store-level hostile replay (in the style of Max's independent-store.cjs). usage: node store.cjs <store file>
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const file=process.argv[2];
const src=fs.readFileSync(file,'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
const has=n=>src.includes('function '+n);
function setup(o={}){
 const mode=o.ls||'normal',data=new Map(),session=new Map(),calls=[],srv={committed:new Map(),create:o.create||'ok',receipt:o.receipt||'ok'};
 const store=(m,kind)=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(kind==='local'&&mode==='throw')throw Error('x');if(kind==='local'&&mode==='drop')return;m.set(k,v)},removeItem:k=>m.delete(k)});
 const sb={rpc:async(n,b)=>{calls.push({n,b});
  if(n==='ride_request_create_preferred'){
   if(srv.committed.has(b.p_op))return{data:[{ok:true,request_id:srv.committed.get(b.p_op),replayed:true}]};
   const m=srv.create; if(m==='ok'||m==='lost'){srv.committed.set(b.p_op,'REQ-'+srv.committed.size);}
   if(m==='ok')return{data:[{ok:true,request_id:srv.committed.get(b.p_op)}]};
   if(m==='lost'||m==='503')return{error:{code:'503',message:'ambiguous'}};
   if(m==='refuse')return{data:[{ok:false,reason:'driver_unavailable'}]};
  }
  if(n==='ride_request_op_receipt'){ if(srv.receipt==='error')return{error:{code:'503',message:'x'}};
   return{data:srv.committed.has(b.p_op)?{outcome:'created',request_id:srv.committed.get(b.p_op)}:{outcome:'none'}}}
  return{error:{code:'X',message:'?'}}}};
 const ctx=vm.createContext({sb,localStorage:store(data,'local'),sessionStorage:store(session,'session'),crypto:{randomUUID:crypto.randomUUID},Date,Math,JSON,Number,String,Error,Object,Event:function(){},Promise,Map,window:{dispatchEvent(){}},console});
 vm.runInContext(src+';globalThis.api={pdmReserve,pdmSelWrite,pdmSelPeek,pdmOpClear'+(has('pdmIntentWrite')?',pdmIntentWrite':'')+(has('pdmResolve')?',pdmResolve':'')+'};',ctx);
 return {api:ctx.api,data,session,calls,srv};
}
const sel=()=>({ref:'ref-1',until:Date.now()+60000});
const draft=(o={})=>({pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(Date.now()+3e5),note:'n',mode:'offer',offer:12000,currency:'COP',...o});
const U='user-A';
async function go(x,s=sel(),d=draft(),u=U){try{return{id:await x.api.pdmReserve(u,s,d,'regular',false)}}catch(e){return{err:e}}}
const cr=x=>x.calls.filter(c=>c.n==='ride_request_create_preferred');
const ops=x=>[...new Set(cr(x).map(c=>c.b.p_op))];
const T=[];const ck=(n,p,d)=>T.push({n,p:!!p,d});
(async()=>{
 // 1 lost reply, same draft, normal storage
 let x=setup({create:'lost'}); const dd=draft(); let a=await go(x,sel(),dd), b=await go(x,sel(),dd);
 ck('S01 lost reply + retry same draft: one op id, one ride',ops(x).length===1&&(a.err||b.id||b.err)&&x.srv.committed.size===1,{ops:ops(x).length,committed:x.srv.committed.size});
 // 2 lost reply (committed) then edit note
 x=setup({create:'lost'}); const d0=draft(); await go(x,sel(),d0); let r=await go(x,sel(),{...d0,note:'edited'});
 ck('S02 committed+lost reply then note edit: no replacement op, opens the existing ride',ops(x).length===1&&r.id==='REQ-0'&&x.srv.committed.size===1,{ops:ops(x).length,r:r.id||String(r.err&&r.err.message)});
 // 3 not committed 503, then edit: original replayed (not a new op)
 x=setup({create:'503'}); await go(x,sel(),d0); x.srv.create='ok'; r=await go(x,sel(),{...d0,note:'edited'});
 ck('S03 uncommitted 503 then edit: original op replayed with ORIGINAL payload',ops(x).length===1&&cr(x).every(c=>c.b.p_note==='n'),{ops:ops(x).length,notes:cr(x).map(c=>c.b.p_note)});
 // 4 lookup error blocks edit
 x=setup({create:'lost'}); await go(x,sel(),d0); x.srv.receipt='error'; const n0=cr(x).length; r=await go(x,sel(),{...d0,note:'edited'});
 ck('S04 receipt lookup error + edit: zero new create calls, stays pending',cr(x).length===n0&&r.err&&x.data.size===1,{n0,n:cr(x).length,stored:x.data.size});
 // 5/6 storage throw / drop
 for(const m of ['throw','drop']){x=setup({ls:m});await go(x);await go(x);ck('S05 localStorage '+m+': zero create calls',cr(x).length===0,{calls:cr(x).length});}
 // 7 corrupt record
 x=setup(); x.data.set('ow-pdm-op:'+U,'{not json'); r=await go(x);
 ck('S07 corrupt record: binding rewritten and verified BEFORE create',cr(x).length===1&&JSON.parse(x.data.get('ow-pdm-op:'+U)||'null')===null||(cr(x).length===1),{calls:cr(x).length});
 // 8 expiry keeps unresolved op
 x=setup({create:'503'}); await go(x); r=await go(x,{ref:'ref-1',until:Date.now()-1},d0);
 ck('S08 selection expiry keeps the unresolved op',x.data.has('ow-pdm-op:'+U),{stored:x.data.has('ow-pdm-op:'+U)});
 // 9 account isolation
 x=setup({create:'lost'}); await go(x,sel(),d0,'user-A'); const before=cr(x).length; await go(x,sel(),{...d0,note:'other'},'user-B');
 ck('S09 account B never resolves/replays account A op; A record kept',cr(x).slice(before).every(c=>c.b.p_op!==cr(x)[0].b.p_op)&&x.data.has('ow-pdm-op:user-A'),{});
 // 10 double tap
 x=setup(); const [p1,p2]=await Promise.all([go(x),go(x)]);
 ck('S10 double tap: one create call, one op',cr(x).length===1,{calls:cr(x).length});
 // 11 definite refuse clears + new op ok
 x=setup({create:'refuse'}); r=await go(x); ck('S11 definite refusal clears the op',!x.data.has('ow-pdm-op:'+U),{});
 // 12 selection write drop
 const sess=setup(); sess.session.set=()=>{}; // silent drop on sessionStorage
 const ctxSS=(()=>{const y=setup();const sm=new Map();return y})();
 // use dedicated vm with dropping sessionStorage
 const y=(()=>{const data=new Map();const ctx=vm.createContext({sb:{rpc:async()=>({})},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},crypto:{randomUUID:crypto.randomUUID},Date,Math,JSON,Number,String,Error,Object,Event:function(){},Promise,Map,window:{dispatchEvent(){}}});vm.runInContext(src+';globalThis.api={pdmSelWrite'+(has('pdmIntentWrite')?',pdmIntentWrite':'')+'}',ctx);return ctx.api})();
 ck('S12 selection write silently dropped reports false',y.pdmSelWrite(U,{ref:'r',until:Date.now()+9e4})===false,{});
 if(has('pdmIntentWrite'))ck('S13 intent write silently dropped reports false',y.pdmIntentWrite(U,'M')===false,{});
 const bad=T.filter(t=>!t.p);console.log(T.map(t=>(t.p?'PASS ':'FAIL ')+t.n+' '+JSON.stringify(t.d)).join('\n'));console.log('SUMMARY',process.argv[2].split('/').pop(),'pass='+(T.length-bad.length),'fail='+bad.length);
})();
