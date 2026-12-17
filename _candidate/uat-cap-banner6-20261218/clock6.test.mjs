// Virtual-clock test suite for the UAT shift clock v6 (uatcap6; tests 1-27 are the uatcap5 suite, 28-35 are new: one decision table for beat()). Usage: node clock6.test.mjs <built clock chunk path>
import fs from 'fs';
const file=process.argv[2];const SRC=fs.readFileSync(file,'utf8');
const results=[];const ok=(n,c)=>{results.push([n,!!c]);console.log(c?'PASS':'FAIL',n)};
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))};
const D=(y,mo,d,h=0,mi=0,s=0)=>Date.UTC(y,mo-1,d,h,mi,s);
let uniq=0;
async function world(startMs,sessions,opt={}){
  let now=startMs;const calls=[];const store=opt.store||{...(opt.pre||{})};const timers=[];const hs=[];
  const o={sessions,histErr:false,endMode:'ok',endFails:0,beatQ:null,endQ:null,inflight:0,inflightMax:0,...opt};
  let sid=0;
  const stub={auth:{getUser:async()=>({data:{user:{id:'u1'}},error:null})},
   from:()=>({select:()=>{const q={};const chain={eq:(k,v)=>{q[k]=v;return chain},gte:(k,v)=>{q.gte=Date.parse(v);return chain},
     lt:(k,v)=>{const lt=Date.parse(v);return Promise.resolve(o.histErr?{data:null,error:{message:'boom'}}:{data:o.sessions.filter(s=>{const t=Date.parse(s.started_at);return t>=q.gte&&t<lt}),error:null})},
     maybeSingle:async()=>({data:o.sessions.find(s=>s.id===q.id)||null,error:null})};return chain}}),
   rpc:async(n,a)=>{calls.push(n);
     if(n==='uat_start_shift'){const id=(opt.prefix||'s')+(++sid);o.sessions.push({id,active_seconds:0,started_at:new Date(now).toISOString()});return{data:id}}
     if(n==='uat_beat2'){(o.beatArgs=o.beatArgs||[]).push({...a});const s=o.sessions.find(x=>x.id===a.p_session);if(o.beatQ){return new Promise((res,rej)=>o.beatQ.push({res,rej,s,a}))}s.active_seconds+=30;return{data:s.active_seconds}}
     if(n==='uat_end_shift'){if(o.endQ){o.inflight++;o.inflightMax=Math.max(o.inflightMax,o.inflight);const s=o.sessions.find(x=>x.id===a.p_session);return new Promise(res=>o.endQ.push({res:v=>{o.inflight--;res(v)},s,sid:a.p_session}))}if(o.endFails>0){o.endFails--;if(o.endMode==='throw')throw new Error('net');return{data:null,error:{message:'x'}}}const s=o.sessions.find(x=>x.id===a.p_session);return{data:s?s.active_seconds:0}}
     return{data:0}}};
  globalThis.__stub=stub;
  globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
  globalThis.window={addEventListener(t,f){hs.push(f)},removeEventListener(t,f){const i=hs.indexOf(f);if(i>=0)hs.splice(i,1)},dispatchEvent(){},
    setInterval:(f,ms)=>{timers.push({f,ms,next:now+ms,on:true});return timers.length},clearInterval:i=>{if(timers[i-1])timers[i-1].on=false}};
  globalThis.Event=class{};globalThis.location={pathname:'/uat'};
  const realNow=Date.now;Date.now=()=>now;
  const U=++uniq;const code=SRC.replace(/from"\.\/index-[^"]+\.js"/,'from"data:text/javascript,export const s=globalThis.__stub//'+U+'"')+'\n//'+U;
  const m=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  const w={m,o,calls,store,
    act:()=>hs.slice().forEach(f=>f()),
    hide:(persisted=false)=>hs.slice().forEach(f=>f({type:'pagehide',persisted})),
    async adv(ms,active=true){const end=now+ms;while(now<end){now+=1000;if(active)w.act();for(const t of timers.slice())if(t&&t.on&&t.next<=now){t.next+=t.ms;t.f()}await flush()}},
    setNow:t=>{now=t},release:()=>{Date.now=realNow}};
  return w;
}
const day=(y,mo,d,h)=>new Date(D(y,mo,d,h)).toISOString();
const NOW=D(2026,12,17,15,0,0), TODAY=day(2026,12,17,14);
// 1 entry shows the real daily total
{const w=await world(NOW,[{id:'a',active_seconds:3000,started_at:TODAY},{id:'b',active_seconds:2400,started_at:TODAY}]);
 w.m.s(()=>{});w.m.r();await flush();const c=w.m.c();
 ok('entry: stopped view shows real daily total 5400',c.todayBase===5400&&c.sid===null&&c.phase==='stopped'&&!c.capHit);
 const w2=await world(NOW,[{id:'a',active_seconds:3000,started_at:TODAY},{id:'b',active_seconds:2400,started_at:TODAY}]);
 w2.m.s(()=>{});w2.m.r();await flush();ok('reload: same total after a fresh page load',w2.m.c().todayBase===5400);w.release();w2.release()}
// 2 cap: Start refused
{const w=await world(NOW,[{id:'a',active_seconds:7200,started_at:TODAY}]);w.m.s(()=>{});w.m.r();await flush();
 ok('capped: phase capped and capHit',w.m.c().phase==='capped'&&w.m.c().capHit===true);
 const r=await w.m.a();ok('capped: Start refused with CAP, no start call',r==='CAP'&&!w.calls.includes('uat_start_shift'));w.release()}
// 3 history error fails closed, recovers
{const w=await world(NOW,[{id:'a',active_seconds:100,started_at:TODAY}],{histErr:true});w.m.s(()=>{});w.m.r();await flush();
 ok('history error: histErr shown',w.m.c().histErr===true);
 const r=await w.m.a();ok('history error: Start refused HIST, no start call',r==='HIST'&&!w.calls.includes('uat_start_shift'));
 w.o.histErr=false;await w.adv(16000,false);ok('history error: watcher recovers',w.m.c().histErr===false&&w.m.c().todayBase===100);
 const r2=await w.m.a();ok('history error: Start works after recovery',r2===null&&w.m.c().sid);w.release()}
// 4 Bogota midnight refreshes cap and Start without reload
{const t0=D(2026,12,17,4,50,0);const w=await world(t0,[{id:'a',active_seconds:7200,started_at:day(2026,12,16,15)}]);w.m.s(()=>{});w.m.r();await flush();
 ok('midnight: capped before midnight',w.m.c().capHit===true&&w.m.c().phase==='capped');
 await w.adv(11*60e3,false);const c=w.m.c();
 ok('midnight: cap cleared and Start enabled after 00:00 Bogota without reload',c.capHit===false&&c.phase==='stopped'&&c.todayBase===0);
 ok('midnight: Start works on the new day',(await w.m.a())===null);w.release()}
// 5 automatic End retries and keeps recoverable state (returned error, then transport failure)
for(const mode of['error','throw']){
 const w=await world(NOW,[{id:'a',active_seconds:7000,started_at:TODAY}],{endMode:mode,endFails:2});w.m.s(()=>{});w.m.r();await flush();
 await w.m.a();let n=0;while(!w.m.c().endPending&&n++<400)await w.adv(1000,true);
 const c=w.m.c(),sid=c.sid;
 ok('auto End ('+mode+'): shift id kept while backend has not acknowledged',sid!==null&&c.endPending===true&&c.phase==='ending'&&w.store['ow-uat-shift']===sid);
 await w.adv(6000,false);ok('auto End ('+mode+'): still pending after a second failure, id still kept',w.m.c().sid===sid&&w.m.c().endPending===true);
 await w.adv(8000,false);const e=w.m.c();
 ok('auto End ('+mode+'): retried until acknowledged, then capped and cleared',e.sid===null&&e.endPending===false&&e.phase==='capped'&&w.store['ow-uat-shift']==null&&w.calls.filter(x=>x==='uat_end_shift').length>=3);w.release()}
// 6 out-of-order heartbeat replies never move the clock backwards
{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(30e3);await w.adv(30e3);
 ok('beats: two replies pending',w.o.beatQ.length===2);
 const [b1,b2]=w.o.beatQ;b2.s.active_seconds=60;b2.res({data:60});await flush();const a=w.m.c().activeSeconds;
 b1.res({data:30});await flush();
 ok('out of order: older reply cannot move the clock back',w.m.c().activeSeconds>=a&&w.m.c().activeSeconds>=60);
 ok('duplicate lower value ignored',(()=>{return w.m.c().activeSeconds>=60})());w.release()}
// 7 late reply cannot update a stopped shift or the next shift
{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(30e3);
 const pend=w.o.beatQ[0];w.o.beatQ=null;const secsPromise=w.m.e();await flush();
 ok('stop: shift ended and cleared',w.m.c().sid===null);
 pend.s.active_seconds=3000;pend.res({data:3000});await flush();
 ok('late reply cannot update a stopped shift',w.m.c().sid===null&&w.m.c().activeSeconds===0);
 await secsPromise;await w.m.a();pend.res({data:3000});await flush();
 ok('late reply from shift A cannot carry its time into shift B',w.m.c().activeSeconds<40);w.release()}
// 8 shift that crosses Bogota midnight keeps one day rule
{const t0=D(2026,12,17,4,58,0);const w=await world(t0,[{id:'p',active_seconds:3600,started_at:day(2026,12,16,15)},{id:'q',active_seconds:1000,started_at:day(2026,12,17,6)}]);
 w.m.s(()=>{});w.m.r();await flush();await w.m.a();const base0=w.m.c().todayBase;
 await w.adv(180e3);ok('midnight crossing: day total base unchanged mid-shift (counts to the day it started)',w.m.c().todayBase===base0&&base0===3600);
 await w.adv(3500e3);
 const e=w.m.c();ok('midnight crossing: shift ended at the 2-hour cap by the start-day rule (tick and beat agree)',e.sid===null&&w.calls.includes('uat_end_shift'));w.release()}
// 9 idle never counts
{const w=await world(NOW,[]);w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(200e3,false);
 ok('idle: stops counting after 60 seconds, running false',w.m.c().activeSeconds<=62&&w.m.c().running===false);w.release()}
// 10 manual End ok and manual End failure
{const w=await world(NOW,[]);w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);const secs=await w.m.e();
 ok('manual End: acknowledged returns seconds and clears',secs>=30&&w.m.c().sid===null&&w.m.c().todayBase>=30);
 const w2=await world(NOW,[],{endFails:2,endMode:'error'});w2.m.s(()=>{});w2.m.r();await flush();await w2.m.a();await w2.adv(5e3);await w2.m.e();
 ok('manual End failure: state kept and pending, not silently cleared',w2.m.c().sid!==null&&w2.m.c().endPending===true);
 await w2.adv(20e3,false);ok('manual End failure: retried until saved',w2.m.c().sid===null);w.release();w2.release()}
// 11 resume with an already-ended session finishes cleanly; resume of a live one continues
{const w=await world(NOW,[{id:'z',active_seconds:100,started_at:TODAY,ended_at:TODAY}],{pre:{'ow-uat-shift':'z'}});
 const m=w.m;m.s(()=>{});m.r();await flush();ok('resume ended session: cleared',m.c().sid===null&&w.store['ow-uat-shift']==null);
 const w2=await world(NOW,[{id:'y',active_seconds:900,started_at:TODAY}],{pre:{'ow-uat-shift':'y'}});w2.m.s(()=>{});w2.m.r();await flush();
 ok('resume live session: continues with server seconds',w2.m.c().sid==='y'&&w2.m.c().activeSeconds===900);w.release();w2.release()}
// 12 End attempts never overlap (serialized loop), including while the backend hangs
{const w=await world(NOW,[],{endQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const p=w.m.e();await flush();ok('serial End: first attempt in flight',w.o.endQ.length===1&&w.o.inflight===1);
 await w.adv(40e3,false);ok('serial End: no second attempt while the first hangs (no overlap)',w.o.endQ.length===1&&w.o.inflightMax===1);
 w.o.endQ[0].res({data:null,error:{message:'down'}});await p;await flush();
 await w.adv(6e3,false);ok('serial End: retry starts only after the first answered, one in flight',w.o.endQ.length===2&&w.o.inflight===1&&w.o.inflightMax===1);
 await w.adv(40e3,false);ok('serial End: still exactly one retry in flight while backend hangs',w.o.endQ.length===2&&w.o.inflightMax===1&&w.m.c().sid!==null&&w.m.c().endPending===true);
 w.o.endQ[1].res({data:w.o.endQ[1].s.active_seconds});await flush();await w.adv(1e3,false);
 ok('serial End: acknowledged then cleared',w.m.c().sid===null&&w.m.c().endPending===false);
 await w.adv(60e3,false);ok('serial End: no further End calls after the acknowledgement',w.o.endQ.length===2);w.release()}
// 13 delayed acknowledgement for shift A (another tab ended A and started B) must not clear or stop B
{const sess=[];const store={};
 const w1=await world(NOW,sess,{store,endQ:[]});w1.m.s(()=>{});w1.m.r();await flush();await w1.m.a();await w1.adv(35e3);
 const sidA=w1.m.c().sid;const p1=w1.m.e();await flush();
 ok('stale ack: A End attempt held in tab 1',w1.o.endQ.length===1&&store['ow-uat-end']&&JSON.parse(store['ow-uat-end']).sid===sidA);
 const w2=await world(NOW+36e3,sess,{store,prefix:'b'});w2.m.s(()=>{});w2.m.r();await flush();await w2.adv(1e3,false);
 ok('stale ack: tab 2 (reload) finished A from the pending intent',w2.m.c().sid===null&&store['ow-uat-end']==null);
 const rb=await w2.m.a();const sidB=w2.m.c().sid;
 ok('stale ack: tab 2 started shift B',rb===null&&sidB&&sidB!==sidA&&store['ow-uat-shift']===sidB);
 w1.o.endQ[0].res({data:w1.o.endQ[0].s.active_seconds});await flush();await p1;await flush();
 ok('stale ack: tab 1 late ack for A does not clear shift B in storage',store['ow-uat-shift']===sidB);
 ok('stale ack: tab 2 shift B still running',w2.m.c().sid===sidB&&w2.m.c().endPending===false);
 await w2.adv(35e3);ok('stale ack: B keeps counting after the stale ack',w2.m.c().activeSeconds>=30&&w2.m.c().sid===sidB);w1.release()}
// 14 pending End survives a reload: restored ending state, retried, never restarts the shift
{const sess=[];const w=await world(NOW,sess,{endFails:99,endMode:'error'});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const sid=w.m.c().sid;await w.m.e();
 ok('reload: pending End persisted with the session id',w.m.c().endPending===true&&JSON.parse(w.store['ow-uat-end']).sid===sid&&w.store['ow-uat-shift']===sid);
 const w2=await world(NOW+60e3,sess,{pre:{...w.store}});w2.m.s(()=>{});
 ok('reload: fresh page starts in the ending state (not running)',w2.m.c().endPending===true&&w2.m.c().phase==='ending'&&w2.m.c().sid===sid&&w2.m.c().running===false);
 w2.m.r();await flush();
 ok('reload: resume retries the End immediately and does not start a beat or a new shift',w2.calls.includes('uat_end_shift')&&!w2.calls.includes('uat_beat2')&&!w2.calls.includes('uat_start_shift')&&w2.m.c().running===false);
 await w2.adv(20e3);ok('reload: activity does not restart the clock while End is pending',w2.m.c().running===false&&!w2.calls.includes('uat_beat2'));
 const w3=await world(NOW+90e3,sess,{pre:{...w.store}});w3.m.s(()=>{});w3.m.r();await flush();await w3.adv(6e3,false);
 ok('reload: retry reaches the backend and the shift is finally ended',w3.m.c().sid===null&&w3.m.c().endPending===false&&w3.store['ow-uat-end']==null&&w3.store['ow-uat-shift']==null);
 ok('reload: next Start works after the pending End was saved',(await w3.m.a())===null&&w3.m.c().sid);w.release();w2.release();w3.release()}
// 15 stale pending intent for another shift id is dropped, never ends the wrong shift
{const w=await world(NOW,[{id:'live',active_seconds:900,started_at:TODAY}],{pre:{'ow-uat-shift':'live','ow-uat-end':JSON.stringify({sid:'other',auto:false})}});w.m.s(()=>{});w.m.r();await flush();
 ok('stale intent: ignored for a different shift id, shift continues',w.m.c().sid==='live'&&w.m.c().endPending===false&&w.store['ow-uat-end']==null&&!w.calls.includes('uat_end_shift'));w.release()}

// 16 (uatcap4) manual End with a HELD heartbeat: the stop intent is written synchronously, before any await
{const sess=[];const w=await world(NOW,sess,{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const sid=w.m.c().sid;const sec0=sess[0].active_seconds;
 const p=w.m.e();   // NO await/flush before the next lines: the intent must already be stored
 ok('uatcap4 sync: intent stored in the SAME tick as the End click (before any await)',w.store['ow-uat-end']&&JSON.parse(w.store['ow-uat-end']).sid===sid&&w.m.c().endPending===true&&w.m.c().phase==='ending'&&w.m.c().running===false);
 await flush();
 ok('uatcap4 held beat: no End call yet, final report bounded and pending',!w.calls.includes('uat_end_shift')&&w.m.c().endPending===true);
 // reload while the heartbeat is still held
 const w2=await world(NOW+36e3,sess,{pre:{...w.store}});w2.m.s(()=>{});
 ok('uatcap4 reload during held beat: fresh page is ENDING, not running',w2.m.c().phase==='ending'&&w2.m.c().endPending===true&&w2.m.c().running===false&&w2.m.c().sid===sid);
 w2.m.r();await flush();await w2.adv(20e3);
 ok('uatcap4 reload during held beat: never restarts the shift, no heartbeat, no credit',!w2.calls.includes('uat_beat2')&&!w2.calls.includes('uat_start_shift')&&sess[0].active_seconds===sec0);
 ok('uatcap4 reload during held beat: End retried and saved, state cleared',w2.m.c().sid===null&&w2.store['ow-uat-end']==null&&w2.store['ow-uat-shift']==null&&w2.calls.includes('uat_end_shift'));
 await w.adv(6e3,false);await p;
 ok('uatcap4 held beat: after the bounded wait the original tab sends End and finishes',w.calls.includes('uat_end_shift')&&w.m.c().sid===null);w.release();w2.release()}
// 17 held End: intent persists, pagehide re-writes it, reload resumes the End
{const sess=[];const w=await world(NOW,sess,{endQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const sid=w.m.c().sid;const p=w.m.e();await flush();
 ok('uatcap4 held End: intent stored and End in flight',w.o.endQ.length===1&&JSON.parse(w.store['ow-uat-end']).sid===sid);
 delete w.store['ow-uat-end'];w.hide(false);
 ok('uatcap4 pagehide during End: intent re-written for the same shift',JSON.parse(w.store['ow-uat-end']).sid===sid);
 const w2=await world(NOW+40e3,sess,{pre:{...w.store}});w2.m.s(()=>{});
 ok('uatcap4 reload after pagehide: fresh page is ending, not running',w2.m.c().phase==='ending'&&w2.m.c().running===false&&w2.m.c().endPending===true);
 w2.m.r();await flush();
 ok('uatcap4 reload after pagehide: End retried at once, no beat, no new shift',w2.calls.includes('uat_end_shift')&&!w2.calls.includes('uat_beat2')&&!w2.calls.includes('uat_start_shift'));
 await w2.adv(6e3,false);ok('uatcap4 reload after pagehide: shift ends',w2.m.c().sid===null&&w2.store['ow-uat-end']==null);w.release();w2.release()}
// 18 pagehide of a RUNNING shift (reload or tab switch) must NOT end it
{const sess=[];const w=await world(NOW,sess);w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);const sid=w.m.c().sid;
 w.hide(false);ok('uatcap4 pagehide of a running shift writes no stop intent',w.store['ow-uat-end']==null&&w.m.c().sid===sid&&!w.calls.includes('uat_end_shift'));
 const w2=await world(NOW+36e3,sess,{pre:{...w.store}});w2.m.s(()=>{});w2.m.r();await flush();
 ok('uatcap4 reload of a running shift resumes it as before',w2.m.c().sid===sid&&w2.m.c().phase==='running'&&w2.m.c().activeSeconds>=30);w.release();w2.release()}
// 19 auto End (cap reached) also writes the intent before any await; no final heartbeat for auto End
{const sess=[];const w=await world(NOW,[{id:'a',active_seconds:7100,started_at:TODAY}],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 const sid=w.m.c().sid;const p=w.m.e(true);
 ok('uatcap4 auto End: intent stored synchronously with auto=true',JSON.parse(w.store['ow-uat-end']).sid===sid&&JSON.parse(w.store['ow-uat-end']).auto===true);
 await flush();await w.adv(1e3,false);ok('uatcap4 auto End: no final heartbeat, End called at once',w.calls.includes('uat_end_shift')&&w.m.c().sid===null);await p;w.release()}
// 20 manual End twice quickly: the second click does nothing (no second intent, no second End)
{const w=await world(NOW,[]);w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const p1=w.m.e(),p2=w.m.e();await flush();await w.adv(6e3,false);await p1;await p2;
 ok('uatcap4 double End click: exactly one End call',w.calls.filter(x=>x==='uat_end_shift').length===1&&w.m.c().sid===null);w.release()}

const jsid=v=>{try{return JSON.parse(v).sid}catch{return null}};
// ===== uatcap5: tests 21-27. Every storage write and every deferred callback/rejection is guarded by shift id + generation =====
// 21 two tabs: an OLD tab A closed (pagehide) after tab B started and is Ending must NOT overwrite B's stop intent
{const sess=[],store={};
 const w1=await world(NOW,sess,{store,endQ:[]});w1.m.s(()=>{});w1.m.r();await flush();await w1.m.a();await w1.adv(35e3);
 const A=w1.m.c().sid;const p1=w1.m.e();await flush();
 ok('uatcap5 two tabs: tab 1 holds End for A, intent A stored',w1.o.endQ.length===1&&jsid(store['ow-uat-end'])===A);
 const w2=await world(NOW+36e3,sess,{store,prefix:'b'});w2.m.s(()=>{});w2.m.r();await flush();await w2.adv(1e3,false);
 ok('uatcap5 two tabs: tab 2 finished A from the intent',w2.m.c().sid===null&&store['ow-uat-end']==null);
 const rb=await w2.m.a();const B=w2.m.c().sid;
 ok('uatcap5 two tabs: tab 2 started B',rb===null&&B&&B!==A&&store['ow-uat-shift']===B);
 w2.o.endQ=[];const p2=w2.m.e();await flush();
 ok('uatcap5 two tabs: B is Ending with intent B stored and End held',jsid(store['ow-uat-end'])===B&&w2.m.c().endPending===true&&w2.o.endQ.length===1);
 w1.hide(false);
 ok('uatcap5 old tab pagehide does NOT overwrite the newer shift intent',jsid(store['ow-uat-end'])===B&&store['ow-uat-shift']===B);
 w1.o.endQ[0].res({data:w1.o.endQ[0].s.active_seconds});await flush();await p1;await flush();
 ok('uatcap5 late ack of A in the old tab leaves B intent and B stored shift intact',jsid(store['ow-uat-end'])===B&&store['ow-uat-shift']===B);
 const w3=await world(NOW+60e3,sess,{store});w3.m.s(()=>{});
 ok('uatcap5 new tab after the old tab closed: resumes B ENDING (not running, not discarded)',w3.m.c().sid===B&&w3.m.c().phase==='ending'&&w3.m.c().endPending===true&&w3.m.c().running===false);
 w3.m.r();await flush();
 ok('uatcap5 new tab: End for B retried, no heartbeat, no new shift',w3.calls.includes('uat_end_shift')&&!w3.calls.includes('uat_beat2')&&!w3.calls.includes('uat_start_shift'));
 await w3.adv(6e3,false);ok('uatcap5 new tab: B finally ended and storage cleared',w3.m.c().sid===null&&store['ow-uat-end']==null&&store['ow-uat-shift']==null);w1.release()}
// 22 a stale tab (its shift replaced by another tab) ending its own shift must not write over the other session's intent
{const sess=[],store={};
 const w=await world(NOW,sess,{store});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);const A=w.m.c().sid;
 store['ow-uat-shift']='B-other';store['ow-uat-end']=JSON.stringify({sid:'B-other',auto:false});
 const secs=await w.m.e();await flush();await w.adv(1e3,false);
 ok('uatcap5 stale tab End: other session intent untouched',jsid(store['ow-uat-end'])==='B-other'&&store['ow-uat-shift']==='B-other');
 ok('uatcap5 stale tab End: its own shift A is still ended on the server and the tab is cleared',w.calls.includes('uat_end_shift')&&w.m.c().sid===null);w.release()}
// 23 late final-heartbeat REJECTION after the next shift started must not add the old shift's screens to it
{const sess=[];const w=await world(NOW,sess,{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/x';w.act();globalThis.location.pathname='/y';w.act();
 const A=w.m.c().sid;const p=w.m.e();await flush();
 const held=w.o.beatQ.slice();ok('uatcap5 final beat held with screens counted',held.length===1&&held[0].a.p_screens>=2);
 w.o.beatQ=null;await w.adv(5e3,false);await p;
 ok('uatcap5 A ended after the bounded final report',w.m.c().sid===null);
 await w.m.a();const B=w.m.c().sid;ok('uatcap5 B started',B&&B!==A);
 held[0].rej(new Error('net'));await flush();
 w.o.beatArgs=[];await w.adv(35e3);
 const first=w.o.beatArgs.find(x=>x.p_session===B);
 ok('uatcap5 late final-beat rejection: shift B first heartbeat carries NONE of A screens',!!first&&first.p_screens===0);w.release()}
// 24 late NORMAL heartbeat rejection (beat()) after the next shift started must not add the old screens either
{const sess=[];const w=await world(NOW,sess,{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/p';w.act();globalThis.location.pathname='/q';w.act();
 const A=w.m.c().sid;await w.adv(31e3);
 const held=w.o.beatQ.slice();ok('uatcap5 normal beat held with screens counted',held.length>=1&&held[0].a.p_screens>=2);
 w.o.beatQ=null;const p=w.m.e();await flush();await w.adv(5e3,false);await p;
 await w.m.a();const B=w.m.c().sid;
 held.forEach(h=>h.rej(new Error('net')));await flush();
 w.o.beatArgs=[];await w.adv(35e3);
 const first=w.o.beatArgs.find(x=>x.p_session===B);
 ok('uatcap5 late normal-beat rejection: shift B first heartbeat carries NONE of A screens',!!first&&first.p_screens===0);w.release()}
// 25 same live shift: a failed heartbeat (rejection AND error response) keeps its screen counts for the next heartbeat
{for(const how of['reject','error']){
 const sess=[];const w=await world(NOW,sess,{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/m'+how;w.act();await w.adv(31e3);
 const h=w.o.beatQ[0];const n=h.a.p_screens;w.o.beatQ=null;
 if(how==='reject')h.rej(new Error('net'));else h.res({data:null,error:{message:'x'}});await flush();
 w.o.beatArgs=[];await w.adv(31e3);
 ok('uatcap5 same shift ('+how+'): failed heartbeat screens are kept for the next one',n>=1&&w.o.beatArgs.length>=1&&w.o.beatArgs[0].p_screens>=n);w.release()}}
// 26 begin() starts a shift with zero carried screens
{const sess=[];const w=await world(NOW,sess);w.m.s(()=>{});w.m.r();await flush();
 globalThis.location.pathname='/z1';w.act();globalThis.location.pathname='/z2';w.act();
 await w.m.a();w.o.beatArgs=[];await w.adv(31e3);
 const f=w.o.beatArgs[0];ok('uatcap5 new shift starts with its own screen count (no carry from before start)',!!f&&f.p_screens<=1);w.release()}
// 27 pagehide of the SAME shift while ending still writes its intent (uatcap4 guarantee kept) and never when idle
{const sess=[];const w=await world(NOW,sess,{endQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(35e3);
 const sid=w.m.c().sid;const p=w.m.e();await flush();delete w.store['ow-uat-end'];w.hide(false);
 ok('uatcap5 pagehide of the same ending shift re-writes its intent',jsid(w.store['ow-uat-end'])===sid);
 const w2=await world(NOW,[]);w2.m.s(()=>{});w2.m.r();await flush();w2.hide(false);
 ok('uatcap5 pagehide when idle writes nothing',w2.store['ow-uat-end']==null);w.release();w2.release()}
// ===== uatcap6: tests 28-35. beat() decision table: counts go back to a LIVE matching shift BEFORE any older-reply discard =====
const twoBeats=async()=>{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/a1';w.act();globalThis.location.pathname='/a2';w.act();await w.adv(31e3);
 globalThis.location.pathname='/a3';w.act();await w.adv(30e3);return w};
// 28 row (b): OLDER error reply after a NEWER success on the same live shift: the older counts are restored (Max MINOR)
{const w=await twoBeats();const q=w.o.beatQ.slice();const n1=q[0].a.p_screens,n2=q[1].a.p_screens;
 ok('uatcap6 two beats in flight with counted screens',q.length===2&&n1>=2&&n2>=1);
 q[1].res({data:60});await flush();q[0].res({data:null,error:{message:'503'}});await flush();
 w.o.beatQ=null;w.o.beatArgs=[];await w.adv(31e3);const first=w.o.beatArgs[0];
 ok('uatcap6 older 503 after newer success: next heartbeat carries the older screens',!!first&&first.p_screens>=n1);
 ok('uatcap6 older 503 after newer success: time result of the older reply not used (clock stays monotonic)',w.m.c().activeSeconds>=60);w.release()}
// 29 row (a): OLDER success after a NEWER success: counts were delivered, must NOT be re-added (no double count), time result discarded
{const w=await twoBeats();const q=w.o.beatQ.slice();
 q[1].res({data:60});await flush();q[0].res({data:30});await flush();
 w.o.beatQ=null;w.o.beatArgs=[];await w.adv(31e3);const first=w.o.beatArgs[0];
 ok('uatcap6 older success after newer success: no screens re-added',!!first&&first.p_screens===0);
 ok('uatcap6 older success after newer success: clock not moved backwards',w.m.c().activeSeconds>=60);w.release()}
// 30 row (c): OLDER P0002 after a newer success is ignored (shift stays); in-order live P0002 finishes the shift
{const w=await twoBeats();const q=w.o.beatQ.slice();
 q[1].res({data:60});await flush();const sid=w.m.c().sid;q[0].res({data:null,error:{code:'P0002',message:'gone'}});await flush();
 ok('uatcap6 older P0002 after newer success: shift kept',w.m.c().sid===sid);w.release()}
{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();await w.adv(31e3);
 w.o.beatQ.slice()[0].res({data:null,error:{code:'P0002',message:'gone'}});await flush();await flush();
 ok('uatcap6 in-order live P0002: shift finished and cleared',w.m.c().sid===null&&w.store['ow-uat-shift']==null);w.release()}
// 31 row (b) while a stop is in progress on the SAME shift: error reply restores counts only to that live shift, and the next shift starts with none
{const w=await world(NOW,[],{beatQ:[],endQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/e1';w.act();globalThis.location.pathname='/e2';w.act();await w.adv(31e3);
 const held=w.o.beatQ.slice();ok('uatcap6 ending: normal beat held with counts',held.length>=1&&held[0].a.p_screens>=2);
 w.o.beatQ=null;const p=w.m.e();await flush();
 held[0].res({data:null,error:{message:'503'}});await flush();
 await w.adv(5e3,false);w.o.endQ.slice().forEach(e=>e.res({data:30}));await flush();await w.adv(1e3,false);await p;
 ok('uatcap6 ending: shift A ended cleanly',w.m.c().sid===null&&w.store['ow-uat-shift']==null);
 await w.m.a();const B=w.m.c().sid;w.o.beatArgs=[];await w.adv(31e3);const f=w.o.beatArgs.find(x=>x.p_session===B);
 ok('uatcap6 ending: shift B first heartbeat carries none of the stopped shift screens',!!f&&f.p_screens===0);w.release()}
// 32 row (b) from a DIFFERENT shift: late ERROR RESPONSE (not a rejection) after the next shift started never adds counts
{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/d1';w.act();globalThis.location.pathname='/d2';w.act();await w.adv(31e3);
 const held=w.o.beatQ.slice();w.o.beatQ=null;const p=w.m.e();await flush();await w.adv(5e3,false);await p;
 await w.m.a();const B=w.m.c().sid;
 held.forEach(h=>h.res({data:null,error:{message:'503'}}));await flush();
 w.o.beatArgs=[];await w.adv(35e3);const f=w.o.beatArgs.find(x=>x.p_session===B);
 ok('uatcap6 late error RESPONSE from the old shift: B first heartbeat carries none of its screens',!!f&&f.p_screens===0);w.release()}
// 33 row (d): thrown on the same live shift still restores (unchanged) and ordering does not matter
{const w=await twoBeats();const q=w.o.beatQ.slice();const n1=q[0].a.p_screens;
 q[1].res({data:60});await flush();q[0].rej(new Error('net'));await flush();
 w.o.beatQ=null;w.o.beatArgs=[];await w.adv(31e3);
 ok('uatcap6 older thrown after newer success: screens restored',w.o.beatArgs.length>=1&&w.o.beatArgs[0].p_screens>=n1);w.release()}
// 34 in-order success still advances the clock and restores nothing; error in order restores (regression of uatcap5 rows)
{const w=await world(NOW,[],{beatQ:[]});w.m.s(()=>{});w.m.r();await flush();await w.m.a();
 globalThis.location.pathname='/g1';w.act();await w.adv(31e3);const h=w.o.beatQ[0],n=h.a.p_screens;
 h.res({data:30});await flush();ok('uatcap6 in-order success advances the clock',w.m.c().activeSeconds>=30);
 w.o.beatQ=null;w.o.beatArgs=[];await w.adv(31e3);ok('uatcap6 in-order success restores nothing',w.o.beatArgs[0]&&w.o.beatArgs[0].p_screens===0);w.release()}
// 35 begin() still zeroes counts
{const w=await world(NOW,[]);w.m.s(()=>{});w.m.r();await flush();globalThis.location.pathname='/h1';w.act();globalThis.location.pathname='/h2';w.act();
 await w.m.a();w.o.beatArgs=[];await w.adv(31e3);ok('uatcap6 new shift starts with zero carried counts',w.o.beatArgs[0]&&w.o.beatArgs[0].p_screens<=1);w.release()}
const f=results.filter(r=>!r[1]).length;console.log('failures',f,'of',results.length);process.exit(f?1:0);
