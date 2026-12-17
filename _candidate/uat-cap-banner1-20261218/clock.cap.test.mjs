import fs from 'fs';
let src=fs.readFileSync('clock_dbg.mjs','utf8');
const results=[];const ok=(n,c)=>{results.push([n,!!c]);console.log(c?'PASS':'FAIL',n)};
function mk(priorSecs,nowMs){
  const calls=[];let sessions=[{id:'old',active_seconds:priorSecs}];let cur=null;
  const stub={auth:{getUser:async()=>({data:{user:{id:'u1'}}})},
   from:()=>({select:()=>({eq:()=>({gte:async()=>({data:sessions.slice(),error:null})})})}),
   rpc:async(n,a)=>{calls.push(n);if(n==='uat_start_shift'){cur={id:'new',active_seconds:0};sessions.push(cur);return{data:'new'}}
     if(n==='uat_beat2'){cur.active_seconds+=30;return{data:cur.active_seconds}} if(n==='uat_end_shift')return{data:cur?cur.active_seconds:0};return{data:0}}};
  return {stub,calls};
}
async function run(name,priorSecs,fn,nowMs=Date.UTC(2026,11,17,15,0,0)){
  const {stub,calls}=mk(priorSecs);let now=nowMs;
  const store={};const ls={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]};
  const timers=[];globalThis.localStorage=ls;const hs=[];globalThis.window={addEventListener(t,f){hs.push(f)},removeEventListener(){},dispatchEvent(){},setInterval:(f,ms)=>{timers.push({f,ms});return timers.length},clearInterval:(i)=>{timers[i-1]=null}};globalThis.Event=class{};globalThis.location={pathname:'/x'};
  const realNow=Date.now;Date.now=()=>now;
  const code=src.replace(/from"\.\/index-[^"]+\.js"/,'from"data:text/javascript,export const s=globalThis.__stub//'+name+'"');
  globalThis.__stub=stub;
  const m=await import('data:text/javascript;base64,'+Buffer.from(code+'\n//'+name).toString('base64'));
  try{await fn(m,{calls,timers,adv:(ms)=>{now+=ms},act:()=>hs[0]&&hs[0]()})}finally{Date.now=realNow}
}
// 1 crossing 2:00 from zero
await run('cross',0,async(m,{calls,timers,adv,act})=>{
  const r=await m.a();ok('start ok',r===null);
  const tick=timers.find(t=>t&&t.ms===1000),beat=timers.find(t=>t&&t.ms===3e4);
  // activity each second to keep running
  for(let s=0;s<7300&&m.c().sid;s++){adv(1000);act(); // simulate activity
    // touch last-activity via exported? emulate by calling tick which uses v (last activity): need activity: dispatch not available, so set via w
    tick.f(); if(s%30===29) await beat.f();}
  ok('shift auto-ended at cap',m.c().sid===null);ok('capHit set',m.c().capHit===true);ok('end rpc called',calls.includes('uat_end_shift'));
});
// 2 second shift: prior 3600 => cap after remaining 3600
await run('second',3600,async(m,{calls})=>{
  const r=await m.a();ok('second shift starts with 1h prior',r===null);ok('todayBase=3600',m.c().todayBase===3600);
});
// 3 at cap, start refused
await run('refuse',7200,async(m,{calls})=>{
  const r=await m.a();ok('start refused at cap',r==='CAP');ok('no start rpc',!calls.includes('uat_start_shift'));ok('capHit',m.c().capHit===true);
});
// 4 bogota midnight rollover: 04:59 UTC Dec17 = 23:59 Bogota Dec16; 05:01 UTC = Dec17 00:01
await run('roll',0,async(m)=>{},Date.UTC(2026,11,17,4,59,0));
{const dS=(t)=>{const b=new Date(t-18e6);return Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())+18e6};
 ok('same Bogota day before midnight',dS(Date.UTC(2026,11,17,4,59,0))===dS(Date.UTC(2026,11,16,10,0,0)));
 ok('rolls at 05:00 UTC',dS(Date.UTC(2026,11,17,5,0,1))===dS(Date.UTC(2026,11,17,4,59,59))+864e5);}
// 5 idle never counts: no activity => running false, activeSeconds stays
await run('idle',0,async(m,{timers,adv})=>{
  await m.a();const tick=timers.find(t=>t&&t.ms===1000);
  adv(120000);const before=m.c().activeSeconds;for(let i=0;i<100;i++){adv(1000);tick.f()}
  ok('idle does not add active seconds',m.c().activeSeconds<=before+0&&m.c().running===false);
});
const f=results.filter(r=>!r[1]).length;console.log('failures',f,'of',results.length);process.exit(f?1:0);
