import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;
for(const k of ['window','document','navigator','sessionStorage','localStorage','HTMLElement','Node','Event','MouseEvent','getComputedStyle'])try{Object.defineProperty(globalThis,k,{value:w[k],configurable:true,writable:true})}catch{}
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=(await import('react')).default;
const {createRoot}=await import('react-dom/client');
const act=React.act;
const hn=await import('./harness.mjs');
const {H}=hn;
globalThis.__W=function W({photos,onChange,max,emptyHint,lang}){return React.createElement('div',{'data-w':(/^(Start|Empie)/.test(emptyHint)?'out':'in')},React.createElement('button',{type:'button','data-add':(/^(Start|Empie)/.test(emptyHint)?'out':'in'),onClick:()=>onChange([...photos,'u/'+emptyHint.slice(0,3)+photos.length])},'add'),React.createElement('input',{type:'file','data-file':1}))};
const {ee,owPendGet,owPendSet}=await import('./veh2_mod.mjs');
let pass=0,fail=0;const ok=(c,n)=>{if(c)pass++;else{fail++;console.log('FAIL:',n)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tick=async(ms=0)=>{await act(async()=>{await sleep(ms)})};
function mount(el){const d=document.createElement('div');document.body.appendChild(d);const root=createRoot(d);act(()=>{root.render(el)});return {d,un:()=>act(()=>{root.unmount()})}}
const click=async(el)=>{await act(async()=>{el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))})};
const btn=(d,txt)=>[...d.querySelectorAll('button')].find(b=>b.textContent.includes(txt));
const FN='fn:ride-vehicle-check',RD='from:ride_vehicle_checks';
const car={id:'veh1'};
let reads;const lost=()=>Promise.resolve({data:null,error:{message:'Failed to send a request'}});
const body=(b)=>()=>Promise.resolve({data:null,error:{context:{json:()=>Promise.resolve(b)}}});
function reset(){H.handlers={};H.calls=[];try{localStorage.clear()}catch{}}
const fnCalls=()=>H.calls.filter(c=>c[0]===FN).map(c=>c[1]);
async function fill(m){for(let i=0;i<3;i++){await click(m.d.querySelector('[data-add="out"]'));await click(m.d.querySelector('[data-add="in"]'))}}
async function boot(lang='en',onA=()=>{}){const m=mount(React.createElement(ee,{car,lang,onApproved:onA}));await tick(20);return m}
const send=m=>[...m.d.querySelectorAll('button')].find(b=>/Send for approval|Enviar para aprobación/.test(b.textContent));
const pend=m=>m.d.querySelector('[data-ow=ride-car-pending]');
const filesOff=m=>[...m.d.querySelectorAll('input[type=file]')].every(i=>i.disabled);
// 1. lost response + repeated GET 503 -> durable pending state, Send unavailable, localized Check again / Retry
reset();H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'2026-12-17T10:00:00Z'},error:null});
let m=await boot();await fill(m);ok(send(m)&&!send(m).disabled,'MC3 baseline: Send enabled with 3+3');
H.handlers[FN]=lost;H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});
await click(send(m));await tick(30);
ok(!!pend(m),'MC3 lost response + GET 503 -> pending-confirmation panel');
ok(send(m).disabled&&filesOff(m),'MC3 pending: Send disabled and photo inputs closed');
ok(btn(m.d,'Check again')&&btn(m.d,'Retry'),'MC3 pending: Check again + Retry shown (EN)');
const rec=owPendGet('veh1');ok(rec&&rec.key&&rec.ph.length===6&&rec.out===3&&rec.prev==='c0','MC3 pending record persisted (key, exact photos, grouping 3, previous check id)');
const k1=fnCalls()[0].key;ok(k1&&rec.key===k1,'MC3 persisted key = the key that was sent');
// 2. Check again with GET 503 stays pending
await click(btn(m.d,'Check again'));await tick(30);
ok(!!pend(m)&&send(m).disabled&&m.d.textContent.includes("Still can't reach the check"),'MC3 Check again + GET 503 -> still pending, message, Send off');
// 3. GET OK but no NEW check yet -> still pending (an old check is not an answer)
H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'2026-12-17T10:00:00Z'},error:null});
await click(btn(m.d,'Check again'));await tick(30);
ok(!!pend(m)&&send(m).disabled,'MC3 read OK but no newer check -> pending kept, Send still off');
// 4. reload: unmount + remount keeps the pending state (reads still fail)
m.un();H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});m=await boot();
ok(!!pend(m)&&send(m).disabled&&filesOff(m),'MC3 reload: pending state restored from storage, submit unavailable');
// 5. Retry resumes with the SAME key and exact grouping/photos
H.handlers[FN]=()=>Promise.resolve({data:{status:'needs_review',reason:'unsure',check_id:'c1'},error:null});
await click(btn(m.d,'Retry'));await tick(30);
const last=fnCalls().at(-1);ok(last.key===k1&&last.outside===3&&last.photos.length===6&&last.photos.join()===rec.ph.join(),'MC3 Retry = same key + same photos + same grouping (server replays)');
ok(!pend(m)&&owPendGet('veh1')===null&&m.d.textContent.includes('with OneRide support'),'MC3 answer received -> pending cleared, result shown');m.un();
// 6. Check again finds the newer check -> resolved with its result
reset();H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'x'},error:null});m=await boot();await fill(m);
H.handlers[FN]=lost;H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});await click(send(m));await tick(30);
H.handlers[RD]=()=>Promise.resolve({data:{id:'c9',status:'needs_review',reason:null,created_at:'y'},error:null});
await click(btn(m.d,'Check again'));await tick(30);
ok(!pend(m)&&m.d.textContent.includes('with OneRide support')&&owPendGet('veh1')===null,'MC3 Check again finds the recorded check -> resolved');m.un();
// 7. approved found by read -> parent told
reset();let appr=0;H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot('en',()=>appr++);await fill(m);
H.handlers[FN]=lost;H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});await click(send(m));await tick(30);
H.handlers[RD]=()=>Promise.resolve({data:{id:'cA',status:'approved',reason:null,created_at:'z'},error:null});await click(btn(m.d,'Check again'));await tick(30);
ok(appr===1&&!pend(m),'MC3 pending resolved as approved -> onApproved once');m.un();
// 8. es-CO labels
reset();H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'x'},error:null});m=await boot('es');await fill(m);
H.handlers[FN]=lost;H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});await click(send(m));await tick(30);
ok(btn(m.d,'Revisar de nuevo')&&btn(m.d,'Reintentar')&&m.d.textContent.includes('Enviamos sus fotos')&&!/Check again|Retry/.test(m.d.textContent),'MC3 es-CO: Revisar de nuevo / Reintentar, no English');m.un();
// 9. definite server refusal (body.error) is NOT ambiguous: nothing pending
reset();H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'x'},error:null});m=await boot();await fill(m);
H.handlers[FN]=body({error:'photo_unreadable'});await click(send(m));await tick(30);
ok(!pend(m)&&owPendGet('veh1')===null&&!send(m).disabled,'MC3 definite refusal (photo_unreadable) -> no pending, can resend');m.un();
// 10. 503 status body keeps the same key for the next try (server may have recorded it)
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);
H.handlers[FN]=body({status:'error',reason:'check_unavailable'});await click(send(m));await tick(30);
const ka=fnCalls()[0].key;ok(!pend(m)&&!send(m).disabled,'MC3 status error -> not pending, Send enabled');
H.handlers[FN]=()=>Promise.resolve({data:{status:'needs_review',reason:'unsure',check_id:'c5'},error:null});await click(send(m));await tick(30);
ok(fnCalls()[1].key===ka,'MC3 retry after a 503 answer reuses the SAME key');m.un();
// 11. double click while sending = one call
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);let rel;H.handlers[FN]=()=>new Promise(r=>rel=r);
const sb=send(m);await click(sb);await click(sb);ok(fnCalls().length===1,'MC3 double Send = one call');
await act(async()=>{rel({data:{status:'needs_review',reason:'unsure',check_id:'c6'},error:null})});await tick(10);m.un();
console.log(`VEHICLE flow tests: pass=${pass} fail=${fail}`);process.exit(fail?1:0);
