const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const src=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
const ls=new Map(),ss=new Map(),calls=[],committed=new Map();let defer=false,release;
const store=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
const sb={rpc:async(n,b)=>{calls.push({n,b});if(n==='ride_request_op_receipt'){let v=committed.has(b.p_op)?{outcome:'created',request_id:committed.get(b.p_op)}:{outcome:'none'};if(defer){defer=false;await new Promise(r=>release=r)}return{data:v}}
if(n==='ride_request_create_preferred'){if(!committed.has(b.p_op))committed.set(b.p_op,'R'+committed.size);return{error:{code:'503'}}}throw Error(n)}};
const ctx=vm.createContext({sb,Date,localStorage:store(ls),sessionStorage:store(ss),crypto:{randomUUID:crypto.randomUUID},window:{dispatchEvent(){}},Event:function(){},console});
vm.runInContext(src+';globalThis.api={pdmReserve,pdmResolve,pdmPending}',ctx);
const draft={pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(Date.now()+300000),note:'first',mode:'offer',offer:12000,currency:'COP'};
const sel=()=>({ref:'r',until:Date.now()+60000});
const send=async d=>{try{return await ctx.api.pdmReserve('A',sel(),d,'regular',false)}catch(e){return e.message}};
(async()=>{await send(draft);defer=true;const old=ctx.api.pdmResolve('A',{replay:false});while(!release)await new Promise(r=>setImmediate(r));await ctx.api.pdmResolve('A');await send({...draft,note:'second'});const before=ls.size;release();await old;const after=ls.size;await send({...draft,note:'second'});console.log(JSON.stringify({before,after,creates:calls.filter(c=>c.n==='ride_request_create_preferred').length,committed:[...committed.values()]},null,2));if(committed.size>2)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=2});
