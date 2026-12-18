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
globalThis.__W=function W({photos,onChange,max,emptyHint,lang}){return React.createElement('div',{'data-w':(/^(Start|Empie)/.test(emptyHint)?'out':'in'),'data-n':photos.length},React.createElement('button',{type:'button','data-add':(/^(Start|Empie)/.test(emptyHint)?'out':'in'),onClick:()=>onChange([...photos,'u/'+emptyHint.slice(0,3)+photos.length])},'add'),React.createElement('input',{type:'file','data-file':1}))};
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

// ---- COMBO2: after a canonical rejection (or any decided/needs_review answer) the staged photo group is cleared before a new submission is enabled
const n=(m,k)=>[...m.d.querySelectorAll('[data-w="'+k+'"]')].map(x=>+x.getAttribute('data-n')).reduce((p,c)=>p+c,0);
// C2-1 submit answer says rejected -> staged photos cleared, Send disabled until a fresh 3+3 is chosen
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);ok(n(m,'out')===3&&n(m,'in')===3,'C2 baseline: 3 outside + 3 inside staged');
H.handlers[FN]=()=>Promise.resolve({data:{status:'rejected',reason:'colour',check_id:'cR'},error:null});await click(send(m));await tick(30);
ok(n(m,'out')===0&&n(m,'in')===0,'C2 rejected answer clears BOTH staged groups');
ok(!send(m)||send(m).disabled,'C2 after rejection Send is off until new photos are chosen');
await fill(m);ok(send(m)&&!send(m).disabled&&n(m,'out')===3&&n(m,'in')===3,'C2 new 3+3 can be chosen after rejection and Send is on again');m.un();
// C2-2 too_many_attempts rejection keeps what the person staged (nothing was checked)
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);
H.handlers[FN]=()=>Promise.resolve({data:null,error:{context:{status:429,json:()=>Promise.resolve({status:'rejected',reason:'too_many_attempts'})}}});await click(send(m));await tick(30);
ok(n(m,'out')===3&&n(m,'in')===3,'C2 too_many_attempts keeps staged photos (nothing was reviewed)');m.un();
// C2-3 lost response, then Check again finds a newer REJECTED canonical check -> pending cleared AND staged photos cleared
reset();H.handlers[RD]=()=>Promise.resolve({data:{id:'c0',status:'rejected',reason:'colour',created_at:'x'},error:null});m=await boot();await fill(m);
H.handlers[FN]=lost;H.handlers[RD]=()=>Promise.resolve({data:null,error:{message:'503'}});await click(send(m));await tick(30);ok(!!pend(m),'C2 setup: pending after lost response');
H.handlers[RD]=()=>Promise.resolve({data:{id:'c7',status:'rejected',reason:'plate',created_at:'y'},error:null});await click(btn(m.d,'Check again'));await tick(30);
ok(!pend(m)&&n(m,'out')===0&&n(m,'in')===0&&owPendGet('veh1')===null,'C2 read path: canonical rejected found -> staged photos cleared, pending cleared');
ok(!send(m)||send(m).disabled,'C2 read path: Send off until new photos chosen');m.un();
// C2-4 superseded submit answer (server returned the canonical NEWER rejected check) -> cleared too
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);
H.handlers[FN]=()=>Promise.resolve({data:{id:'cB',check_id:'cB',status:'rejected',reason:'colour',superseded:true},error:null});await click(send(m));await tick(30);
ok(n(m,'out')===0&&n(m,'in')===0,'C2 superseded canonical rejected answer clears staged photos');m.un();
// C2-5 needs_review (a person will read it) clears them too: the photos were consumed
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot();await fill(m);
H.handlers[FN]=()=>Promise.resolve({data:{status:'needs_review',reason:'human_review',check_id:'cN'},error:null});await click(send(m));await tick(30);
ok(n(m,'out')===0&&n(m,'in')===0&&m.d.textContent.includes('with OneRide support'),'C2 needs_review (human_review) clears staged photos and shows the review message');
ok(!/automatic|AI|IA/.test(m.d.textContent.replace(/An automatic check compares[^.]*\./,'')),'C2 no automatic-decision wording in the result');m.un();
// C2-6 es-CO rejection copy not English
reset();H.handlers[RD]=()=>Promise.resolve({data:null,error:null});m=await boot('es');await fill(m);
H.handlers[FN]=()=>Promise.resolve({data:{status:'rejected',reason:'colour',check_id:'cR2'},error:null});await click(send(m));await tick(30);
ok(n(m,'out')===0&&n(m,'in')===0&&!/Send for approval|rejected/i.test(m.d.textContent),'C2 es-CO rejected: cleared, no English');m.un();

console.log(`VEHICLE flow tests: pass=${pass} fail=${fail}`);process.exit(fail?1:0);
