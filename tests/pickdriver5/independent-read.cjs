const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const src=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(x=>!x.startsWith('import ')).join('\n').replaceAll('export ','');
let now=Date.now(); class Clock extends Date { static now(){return now} }
const ls=new Map(),ss=new Map(),calls=[],committed=new Map();
let failRead=false; const store=m=>({getItem:k=>{if(failRead&&m===ls){failRead=false;throw Error("temporary read failure")}return m.get(k)??null},setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
let lose=true;
const sb={rpc:async(n,b)=>{calls.push({n,b});if(n==='ride_request_op_receipt')return {data:committed.has(b.p_op)?{outcome:'created',request_id:committed.get(b.p_op)}:{outcome:'none'}};
if(n==='ride_request_create_preferred'){if(!committed.has(b.p_op))committed.set(b.p_op,'R'+committed.size);if(lose)return{error:{code:'503'}};return{data:{ok:true,request_id:committed.get(b.p_op)}}}throw Error(n)}};
const ctx=vm.createContext({sb,Date:Clock,localStorage:store(ls),sessionStorage:store(ss),crypto:{randomUUID:crypto.randomUUID},window:{dispatchEvent(){}},Event:function(){},console});
vm.runInContext(src+';globalThis.api={pdmReserve,pdmResolve,pdmPending}',ctx);
const draft={pickup:{label:'A',lat:1,lng:2},dropoff:{label:'B',lat:3,lng:4},stops:[],pickupAt:new Date(now+300000),note:'n',mode:'offer',offer:12000,currency:'COP'};
const sel=()=>({ref:'r',until:now+60000});
(async()=>{try{await ctx.api.pdmReserve('A',sel(),draft,'regular',false)}catch{}; failRead=true;lose=false;let result=await ctx.api.pdmReserve('A',sel(),{...draft,note:'edited'},'regular',false);
console.log(JSON.stringify({temporaryReadFailure:true,creates:calls.filter(c=>c.n==='ride_request_create_preferred').length,receipts:calls.filter(c=>c.n==='ride_request_op_receipt').length,committed:[...committed.values()],result},null,2));
if(committed.size>1)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
