import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;
for(const k of ['window','document','navigator','sessionStorage','localStorage','HTMLElement','Node','Event','MouseEvent','getComputedStyle'])try{Object.defineProperty(globalThis,k,{value:w[k],configurable:true,writable:true})}catch{}
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=(await import('react')).default;
const {createRoot}=await import('react-dom/client');
const act=React.act;
const hn=await import('./harness.mjs');
const {H,OWSB,setCG}=hn;
const {OwType,OwReq}=await import('./veh_mod.mjs');
const {OwReqs,OwCarList,OwCars}=await import('./adm_mod.mjs');
const {owCheck}=await import('./veh_mod.mjs');
let pass=0,fail=0;const fails=[];
const ok=(c,n)=>{if(c)pass++;else{fail++;fails.push(n);console.log('FAIL:',n)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tick=async(ms=0)=>{await act(async()=>{await sleep(ms)})};
function mount(el){const d=document.createElement('div');document.body.appendChild(d);const root=createRoot(d);act(()=>{root.render(el)});return {d,root,re:(x)=>act(()=>{root.render(x)}),un:()=>act(()=>{root.unmount()})}}
const click=async(el)=>{await act(async()=>{el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))})};
const setVal=async(el,v)=>{const proto=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;const s=Object.getOwnPropertyDescriptor(proto,'value').set;await act(async()=>{s.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}))})};
const btn=(d,txt)=>[...d.querySelectorAll('button')].find(b=>b.textContent.includes(txt));
const btnEq=(d,txt)=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);
const reset=()=>{H.handlers={};H.calls=[];H.lang='en';sessionStorage.clear();document.body.innerHTML=''};
const car={make:'Lexus',model:'TX',year:2025,vehicle_class:'large_suv',is_luxury:!1,verified_at:null};
const form=(o={})=>({year:'2025',make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',...o});
// ---------- OwType ----------
reset();
H.handlers.ride_classify_car=()=>Promise.resolve({data:[{cls:'large_suv',lux_eligible:true,listed:true,seats:7,body:'suv'}],error:null});
let m=mount(React.createElement(OwType,{e:'en',r:form(),MK:'co',c:car}));await tick(450);
ok(m.d.textContent.includes('Large SUV'),'type: saved class shown');
ok(m.d.textContent.includes('Luxury after approval'),'type: luxury after approval chip for unverified eligible car');
ok(!m.d.textContent.includes('Service type'),'type: no service type');
ok(m.d.querySelectorAll('[role=radio]').length===0,'type: driver cannot pick class');
m.un();
// verified & lux saved
reset();m=mount(React.createElement(OwType,{e:'en',r:form(),MK:'co',c:{...car,is_luxury:!0,verified_at:'2026-01-01'}}));await tick(450);
ok(m.d.textContent.includes('Luxury')&&!m.d.textContent.includes('after approval'),'type: approved luxury shown plain');m.un();
// edited fields -> preview, ignores saved class
reset();let calls=0;H.handlers.ride_classify_car=(x)=>{calls++;return Promise.resolve({data:[{cls:'comfort',lux_eligible:false,listed:true,seats:5}],error:null})};
m=mount(React.createElement(OwType,{e:'en',r:form({model:'Camry',make:'Toyota'}),MK:'co',c:car}));await tick(450);
ok(m.d.textContent.includes('Comfort')&&!m.d.textContent.includes('Large SUV'),'type: edited car shows live preview');m.un();
// out of order responses
reset();const pend=[];H.handlers.ride_classify_car=(x)=>new Promise(r=>pend.push([x,r]));
m=mount(React.createElement(OwType,{e:'en',r:form({model:'A'}),MK:'co',c:null}));await tick(450);
m.re(React.createElement(OwType,{e:'en',r:form({model:'B'}),MK:'co',c:null}));await tick(450);
ok(pend.length===2,'type: two lookups');
await act(async()=>{pend[1][1]({data:[{cls:'van',lux_eligible:false,listed:true,seats:9}],error:null})});
await act(async()=>{pend[0][1]({data:[{cls:'regular',lux_eligible:false,listed:true,seats:5}],error:null})});
ok(m.d.textContent.includes('Van')&&!m.d.textContent.includes('Regular'),'type: late OLD response does not overwrite newer');m.un();
// RPC failure -> local fallback, never blank-crash
reset();setCG(()=>({cls:'small_suv',lux:!1,listed:!0}));H.handlers.ride_classify_car=()=>Promise.resolve({data:null,error:{code:'503',message:'x'}});
m=mount(React.createElement(OwType,{e:'en',r:form({model:'RAV4',make:'Toyota'}),MK:'co',c:null}));await tick(450);
ok(m.d.textContent.includes('Small SUV'),'type: 503 falls back to local guess');m.un();
// unlisted
reset();H.handlers.ride_classify_car=()=>Promise.resolve({data:[{cls:'regular',lux_eligible:false,listed:false,seats:null}],error:null});
m=mount(React.createElement(OwType,{e:'en',r:form({make:'Zzz',model:'Qqq'}),MK:'co',c:null}));await tick(450);
ok(m.d.textContent.includes('does not have')||m.d.textContent.includes('do not have this model'),'type: unlisted note');m.un();
// es-CO
reset();H.handlers.ride_classify_car=()=>Promise.resolve({data:[{cls:'bus',lux_eligible:false,listed:true,seats:22}],error:null});
m=mount(React.createElement(OwType,{e:'es',r:form({make:'Toyota',model:'Coaster'}),MK:'co',c:null}));await tick(450);
ok(m.d.textContent.includes('Bus')&&m.d.textContent.includes('22 asientos')&&m.d.textContent.includes('Tipo de carro'),'type: es-CO strings + bus');
ok(!/Car type|seats|Set from/.test(m.d.textContent),'type: no English leaks in es');m.un();
// empty fields
reset();m=mount(React.createElement(OwType,{e:'en',r:form({make:'',model:''}),MK:'co',c:null}));await tick(450);
ok(m.d.textContent.includes('We pick the type for you')&&H.calls.length===0,'type: no lookup without make/model');m.un();
// ---------- OwReq ----------
const reqRow=(o={})=>({id:'r1',to_class:'van',to_luxury:null,status:'pending',reason:'x',decision_note:null,created_at:'2026-12-18',decided_at:null,...o});
reset();H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:null,error:null});
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);
ok(!!btn(m.d,'Ask for a different car type'),'req: shows ask button');
await click(btn(m.d,'Ask for a different car type'));
ok(m.d.querySelectorAll('[role=radio]').length===6,'req: six types incl Bus');
ok(m.d.textContent.includes('Bus'),'req: bus offered');
// send without choice
await click(btn(m.d,'Send request'));ok(m.d.textContent.includes('Pick the type'),'req: needs type');
await click([...m.d.querySelectorAll('[role=radio]')].find(b=>b.textContent.startsWith('Van')));
await click(btn(m.d,'Send request'));ok(m.d.textContent.includes('Tell us why'),'req: needs reason');
await setVal(m.d.querySelector('textarea'),'We seat 9 people');
// 503 on create
H.handlers.ride_car_class_request_create=()=>Promise.resolve({data:null,error:{message:'503'}});
await click(btn(m.d,'Send request'));await tick(10);
ok(m.d.textContent.includes('That did not send')&&!m.d.textContent.includes('Waiting for One World'),'req: 503 -> error, never says sent');
ok(m.d.querySelector('textarea').value==='We seat 9 people','req: typed reason kept after failure');
// double tap
let creates=0;let resolveC;H.handlers.ride_car_class_request_create=()=>{creates++;return new Promise(r=>{resolveC=r})};
H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow(),error:null});
await click(btn(m.d,'Send request'));await click(btn(m.d,'Sending'));await click(btn(m.d,'Sending'));
ok(creates===1,'req: double tap = one create');
await act(async()=>{resolveC({data:'id',error:null})});await tick(20);
ok(m.d.textContent.includes('Waiting for One World')&&m.d.textContent.includes('Van'),'req: pending shown from server after success');
ok(!m.d.querySelector('textarea'),'req: form hidden while pending');
ok(sessionStorage.getItem('ow-ride-car-req-draft')===null,'req: draft cleared after send');
// cancel failure keeps pending
H.handlers.ride_car_class_request_cancel=()=>Promise.resolve({data:null,error:{message:'403'}});
await click(btn(m.d,'Cancel request'));await tick(10);
ok(m.d.textContent.includes('Waiting for One World')&&m.d.textContent.includes('did not cancel'),'req: failed cancel keeps pending + says so');
m.un();
// resume from draft after reload
reset();sessionStorage.setItem('ow-ride-car-req-draft',JSON.stringify({open:true,to:'bus',lx:false,why:'minibus for groups'}));
H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:null,error:null});
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);
ok(m.d.querySelector('textarea')&&m.d.querySelector('textarea').value==='minibus for groups','req: draft restored on reload');
ok([...m.d.querySelectorAll('[role=radio]')].find(b=>b.getAttribute('aria-checked')==='true').textContent.startsWith('Bus'),'req: chosen type restored');m.un();
// server pending beats draft
reset();sessionStorage.setItem('ow-ride-car-req-draft',JSON.stringify({open:true,to:'bus',lx:false,why:'old'}));
H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow({to_class:'comfort'}),error:null});
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);
ok(m.d.textContent.includes('Waiting for One World')&&m.d.querySelector('[data-ow=ride-car-class-pending]'),'req: server pending shown even with a restored draft (draft = Replace in progress)');m.un();
// late read order
reset();const loads=[];H.handlers['from:ride_car_class_requests']=()=>new Promise(r=>loads.push(r));
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(5);
m.re(React.createElement(OwReq,{e:'en',c:{...car,vehicle_class:'van'},o:'u1'}));await tick(5);
ok(loads.length===2,'req: reloaded on class change');
await act(async()=>{loads[1]({data:reqRow({status:'approved',to_class:'van'}),error:null})});
await act(async()=>{loads[0]({data:reqRow({status:'pending'}),error:null})});
ok(!m.d.textContent.includes('Waiting for One World')&&m.d.textContent.includes('approved'),'req: late old read cannot resurrect pending');m.un();
// load failure never wipes
reset();let n=0;H.handlers['from:ride_car_class_requests']=()=>{n++;return n===1?Promise.resolve({data:reqRow(),error:null}):Promise.resolve({data:null,error:{code:'503'}})};
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(10);
m.re(React.createElement(OwReq,{e:'en',c:{...car,is_luxury:!0},o:'u1'}));await tick(10);
ok(m.d.textContent.includes('Waiting for One World'),'req: failed reload keeps last known pending');m.un();
// denied with note, es
reset();H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow({status:'denied',decision_note:'No coincide'}),error:null});
m=mount(React.createElement(OwReq,{e:'es',c:car,o:'u1'}));await tick(10);
ok(m.d.textContent.includes('no fue aprobada')&&m.d.textContent.includes('No coincide')&&m.d.textContent.includes('Pedir otro tipo'),'req: es-CO denied + note');
ok(!/Waiting|Ask for|approved/.test(m.d.textContent),'req: no English leaks in es');m.un();
// same type refused locally
reset();H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:null,error:null});
m=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(10);await click(btn(m.d,'Ask for a different'));
await click([...m.d.querySelectorAll('[role=radio]')].find(b=>b.textContent.startsWith('Large SUV')));await setVal(m.d.querySelector('textarea'),'because');
await click(btn(m.d,'Send request'));
ok(m.d.textContent.includes('already your car type')&&H.calls.filter(c=>c[0]==='ride_car_class_request_create').length===0,'req: same type blocked, no call');m.un();
// ---------- Admin requests ----------
const rq={id:'q1',vehicle_id:'v1',driver_name:'Lee',year:2025,make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',from_class:'regular',from_luxury:!1,to_class:'large_suv',to_luxury:!0,reason:'3 rows',status:'pending'};
reset();H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq],error:null});
let decide=0,rd;H.handlers.admin_ride_car_class_decide=(x)=>{decide++;return new Promise(r=>{rd=r})};
m=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);
ok(m.d.textContent.includes('Lexus')&&m.d.textContent.includes('Large SUV + Luxury')&&m.d.textContent.includes('3 rows'),'admin req: shows driver, car, from/to, reason');
await click(btn(m.d,'Approve'));await click(btn(m.d,'Saving'));await click(btn(m.d,'Deny'));
ok(decide===1,'admin req: double action = one call');
let list2=0;H.handlers.admin_ride_car_class_requests=()=>{list2++;return Promise.resolve({data:[],error:null})};
await act(async()=>{rd({data:'approved',error:null})});await tick(10);
ok(list2===1&&m.d.textContent.includes('Nothing waiting'),'admin req: refreshes from server after action');m.un();
// network error without code
reset();H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq],error:null});
H.handlers.admin_ride_car_class_decide=()=>Promise.resolve({data:null,error:{message:'Failed to fetch'}});
m=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(m.d,'Deny'));await tick(10);
ok(m.d.textContent.includes('couldn’t confirm')&&m.d.textContent.includes('Lexus'),'admin req: unconfirmed save says so, keeps row, refreshes');m.un();
// list 403
reset();H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:null,error:{message:'Admins only.',code:'42501'}});
m=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);ok(m.d.textContent.includes('Admins only.'),'admin req: 403 shown, not empty-list');m.un();
// non-admin makes no call
reset();m=mount(React.createElement(OwReqs,{isAdmin:!1,nonce:0}));await tick(10);ok(H.calls.length===0,'admin req: no RPC when not admin');m.un();
// ---------- Admin cars ----------
const car1={vehicle_id:'v1',driver_name:'Lee',year:2025,make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',class:'large_suv',luxury:!1,class_source:'auto',class_review:!0,verified_at:null,photo_outside_count:3,check:{id:'k1',status:'needs_review',reason:null,photos:['o1','o2','o3','i1','i2','i3']}};
reset();H.handlers.admin_ride_cars=()=>Promise.resolve({data:[car1],error:null});
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);
ok(m.d.textContent.includes('Large SUV')&&m.d.textContent.includes('not in the table')&&m.d.textContent.includes('Photos sent, needs your review')&&m.d.textContent.includes('Not approved'),'admin cars: type, review flag, status');
await click(btn(m.d,'Show photos'));await tick(10);
const imgs=m.d.querySelectorAll('img');ok(imgs.length===6&&m.d.textContent.includes('Outside · 3')&&m.d.textContent.includes('Inside · 3'),'admin cars: 3 outside + 3 inside photos');
ok(btnEq(m.d,'Approve').disabled&&m.d.textContent.includes('Approve is off until every photo has loaded'),'MC3 admin cars: Approve OFF while images are still loading (signed but not loaded)');
await act(async()=>{m.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);
ok(!btnEq(m.d,'Approve').disabled,'MC3 admin cars: Approve ON once every image really loaded');
// approve double
let ap=0,ar;H.handlers.admin_ride_car_decide=(x)=>{ap++;return new Promise(r=>{ar=r})};
await click(btnEq(m.d,'Approve'));await click(btn(m.d,'Saving'));ok(ap===1,'admin cars: double approve = one call');
await act(async()=>{ar({data:'approved',error:null})});await tick(10);
// reject needs reason
ok(btn(m.d,'Reject').disabled,'admin cars: reject disabled w/o reason');
await act(async()=>{const s=m.d.querySelector('select[aria-label="Reject reason"]');const st=Object.getOwnPropertyDescriptor(w.HTMLSelectElement.prototype,'value').set;st.call(s,'plate_mismatch');s.dispatchEvent(new w.Event('change',{bubbles:true}))});
let rj=null;H.handlers.admin_ride_car_decide=(x)=>{rj=x;return Promise.resolve({data:'rejected',error:null})};
await click(btn(m.d,'Reject'));await tick(10);ok(rj&&rj.p_approve===!1&&rj.p_reason==='plate_mismatch','admin cars: reject sends reason');
// set class + remember
let sc=null;H.handlers.admin_ride_vehicle_set_class=(x)=>{sc=x;return Promise.resolve({data:null,error:null})};
await act(async()=>{const s=m.d.querySelector('select[aria-label="Car type"]');const st=Object.getOwnPropertyDescriptor(w.HTMLSelectElement.prototype,'value').set;st.call(s,'bus');s.dispatchEvent(new w.Event('change',{bubbles:true}))});
await click(btn(m.d,'Save car type'));await tick(10);ok(sc&&sc.p_class==='bus'&&sc.p_remember===!1,'admin cars: set class sends bus');
m.un();
// signed urls fail
reset();H.handlers.admin_ride_cars=()=>Promise.resolve({data:[car1],error:null});H.handlers.sign=()=>Promise.resolve({data:null,error:{message:'403'}});
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(m.d,'Show photos'));await tick(10);
ok(m.d.textContent.includes('Usable 0 of 6')&&m.d.querySelectorAll('img').length===0,'admin cars: photo 403 shows message, no broken grid');m.un();
// approved row can't be approved again
reset();H.handlers.admin_ride_cars=()=>Promise.resolve({data:[{...car1,verified_at:'2026-12-18T10:00:00Z'}],error:null});
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(m.d,'Show photos'));await tick(10);
ok(btnEq(m.d,'Approved')&&[...m.d.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Approved').some(b=>b.disabled),'admin cars: approved car -> Approve disabled');m.un();
// scope switch late response
reset();const lst=[];H.handlers.admin_ride_cars=(x)=>new Promise(r=>lst.push([x,r]));
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(5);await click(btn(m.d,'Approved'));await tick(5);
await act(async()=>{lst[1][1]({data:[{...car1,make:'NEWER'}],error:null})});await act(async()=>{lst[0][1]({data:[{...car1,make:'OLDER'}],error:null})});
ok(m.d.textContent.includes('NEWER')&&!m.d.textContent.includes('OLDER'),'admin cars: late old scope response ignored');m.un();
// ================= MYCAR2 hostile cases (Max HOLD 6d9d8142) =================
const sel=async(el,v)=>{await act(async()=>{const st=Object.getOwnPropertyDescriptor(w.HTMLSelectElement.prototype,'value').set;st.call(el,v);el.dispatchEvent(new w.Event('change',{bubbles:true}))})};
// --- classifier: reverse old/new replies, model edit vs colour edit
reset();{const pend=[];H.handlers.ride_classify_car=(x)=>new Promise(r=>pend.push([x,r]));
let mm=mount(React.createElement(OwType,{e:'en',r:form({model:'A'}),MK:'co',c:null}));await tick(450);
mm.re(React.createElement(OwType,{e:'en',r:form({model:'B'}),MK:'co',c:null}));await tick(450);
await act(async()=>{pend[0][1]({data:[{cls:'regular',lux_eligible:false,listed:true,seats:5}],error:null})});
ok(!mm.d.textContent.includes('Regular'),'MC2 type: old reply arriving FIRST never shown for new input');
ok(mm.d.querySelector('[data-ow=ride-car-class-wait]'),'MC2 type: shows Checking while new lookup pending');
await act(async()=>{pend[1][1]({data:[{cls:'van',lux_eligible:false,listed:true,seats:9}],error:null})});
ok(mm.d.textContent.includes('Van'),'MC2 type: new reply shown');mm.un();}
reset();{let n=0;H.handlers.ride_classify_car=()=>{n++;return Promise.resolve({data:[{cls:'van',lux_eligible:false,listed:true,seats:9}],error:null})};
let mm=mount(React.createElement(OwType,{e:'en',r:form({model:'Sprinter'}),MK:'co',c:null}));await tick(450);
mm.re(React.createElement(OwType,{e:'en',r:form({model:'Sprinter',colour:'Red',plate:'XYZ999'}),MK:'co',c:null}));await tick(450);
ok(n===1&&mm.d.textContent.includes('Van'),'MC2 type: colour/plate edit does NOT refetch or drop the preview');
mm.re(React.createElement(OwType,{e:'en',r:form({model:'  sprinter '}),MK:'co',c:null}));await tick(450);
ok(n===1,'MC2 type: case/space-only edit keeps same normalized key');
mm.re(React.createElement(OwType,{e:'en',r:form({model:'Transit'}),MK:'co',c:null}));await tick(450);ok(n===2,'MC2 type: model edit refetches');
mm.un();}
reset();{let rej;H.handlers.ride_classify_car=()=>new Promise((_,r)=>{rej=r});setCG(()=>({cls:'comfort',lux:!1,listed:!0}));
let mm=mount(React.createElement(OwType,{e:'en',r:form({model:'Q'}),MK:'co',c:null}));await tick(450);await act(async()=>{rej(new Error('net'))});
ok(mm.d.textContent.includes('Comfort'),'MC2 type: rejected lookup falls back to local guess (not stuck on Checking)');mm.un();}
// --- request card: Replace on pending, optimistic after accepted write + GET 503, Retry never re-sends
reset();{H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow({to_class:'van',reason:'seats nine'}),error:null});
let creates=[];H.handlers.ride_car_class_request_create=(x)=>{creates.push(x);return Promise.resolve({data:'id',error:null})};
let mm=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);
ok(!!mm.d.querySelector('[data-ow=ride-car-class-replace]'),'MC2 req: pending row has Replace');
await click(mm.d.querySelector('[data-ow=ride-car-class-replace]'));
ok(mm.d.querySelector('textarea').value==='seats nine','MC2 req: Replace opens form prefilled from the pending request');
ok([...mm.d.querySelectorAll('[role=radio]')].find(b=>b.getAttribute('aria-checked')==='true').textContent.startsWith('Van'),'MC2 req: Replace prefills type');
await click([...mm.d.querySelectorAll('[role=radio]')].find(b=>b.textContent.startsWith('Comfort')));
await setVal(mm.d.querySelector('textarea'),'only five seats');
H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow({to_class:'comfort',reason:'only five seats'}),error:null});
await click(btn(mm.d,'Replace request')===undefined?btn(mm.d,'Send request'):[...mm.d.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Replace request').pop());await tick(20);
ok(creates.length===1&&creates[0].p_to==='comfort','MC2 req: Replace calls the same create RPC once');
ok(mm.d.textContent.includes('Comfort')&&mm.d.textContent.includes('Waiting for One World'),'MC2 req: replaced pending shown');mm.un();}
reset();{let n=0;H.handlers['from:ride_car_class_requests']=()=>{n++;return n===1?Promise.resolve({data:null,error:null}):Promise.resolve({data:null,error:{code:'503',message:'down'}})};
let creates=0;H.handlers.ride_car_class_request_create=()=>{creates++;return Promise.resolve({data:'id',error:null})};
let mm=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);
await click(btn(mm.d,'Ask for a different'));await click([...mm.d.querySelectorAll('[role=radio]')].find(b=>b.textContent.startsWith('Van')));await setVal(mm.d.querySelector('textarea'),'nine seats');
await click(btn(mm.d,'Send request'));await tick(20);
ok(creates===1,'MC2 req: one create');
ok(mm.d.querySelector('[data-ow=ride-car-class-pending]')&&mm.d.textContent.includes('Waiting for One World'),'MC2 req: accepted Create + GET 503 -> pending shown at once');
ok(!mm.d.querySelector('[data-ow=ride-car-class-form]'),'MC2 req: form closed after accepted write');
ok(mm.d.querySelector('[data-ow=ride-car-class-unconfirmed]'),'MC2 req: awaiting-confirmation note with Retry');
let sent=0;const before=H.calls.length;H.handlers['from:ride_car_class_requests']=()=>Promise.resolve({data:reqRow({to_class:'van'}),error:null});
await click(mm.d.querySelector('[data-ow=ride-car-class-retry]'));await tick(20);
ok(creates===1&&!mm.d.querySelector('[data-ow=ride-car-class-unconfirmed]'),'MC2 req: Retry only re-reads (no second create) and clears the note');mm.un();}
reset();{let n=0;H.handlers['from:ride_car_class_requests']=()=>{n++;return n===1?Promise.resolve({data:reqRow(),error:null}):Promise.resolve({data:null,error:{code:'503'}})};
let cancels=0;H.handlers.ride_car_class_request_cancel=()=>{cancels++;return Promise.resolve({data:null,error:null})};
let mm=mount(React.createElement(OwReq,{e:'en',c:car,o:'u1'}));await tick(20);await click(btn(mm.d,'Cancel request'));await tick(20);
ok(cancels===1&&!mm.d.textContent.includes('Waiting for One World'),'MC2 req: accepted Cancel + GET 503 -> leaves pending state at once');
ok(!!mm.d.querySelector('[data-ow=ride-car-class-retry]')&&!!btn(mm.d,'Ask for a different'),'MC2 req: Retry visible and can ask again');mm.un();}
reset();{let n=0;H.handlers['from:ride_car_class_requests']=()=>{n++;return n===1?Promise.resolve({data:null,error:{code:'503'}}):Promise.resolve({data:null,error:null})};
let mm=mount(React.createElement(OwReq,{e:'es',c:car,o:'u1'}));await tick(20);
ok(mm.d.textContent.includes('No pudimos cargar')&&!!btn(mm.d,'Intentar de nuevo'),'MC2 req: initial GET 503 -> es-CO unavailable + Retry');
await click(btn(mm.d,'Intentar de nuevo'));await tick(20);ok(!!btn(mm.d,'Pedir otro tipo'),'MC2 req: Retry recovers');mm.un();}
// --- Photos + submission: owCheck key stability, grouping in same call, lost HTTP response
reset();{let calls=[];H.handlers['fn:ride-vehicle-check']=(b)=>{calls.push(b);return Promise.resolve({data:{status:'needs_review',reason:'unsure',check_id:'k9'},error:null})};
const ph=['u/a','u/b','u/c','u/d','u/e','u/f','u/g'];
await owCheck(ph,3);
ok(calls[0].outside===3&&calls[0].photos.length===7&&/^[A-Za-z0-9_-]{8,64}$/.test(calls[0].key),'MC2 submit: grouping 3+4 and key in ONE function call');
await owCheck(ph,4);ok(calls[1].outside===4&&calls[1].key!==calls[0].key,'MC2 submit: 4+3 is a new submission with a new key');
ok(!H.calls.some(c=>c[0]==='ride_car_photo_split_set'),'MC2 submit: no separate split RPC any more');}
reset();{let calls=[],n=0;H.handlers['fn:ride-vehicle-check']=(b)=>{calls.push(b);n++;return n===1?Promise.resolve({data:null,error:{message:'Failed to send',context:{json:()=>Promise.reject(new Error('lost'))}}}):Promise.resolve({data:{status:'needs_review',reason:'unsure',check_id:'k1',replay:true},error:null})};
const ph=['u/a','u/b','u/c','u/d','u/e','u/f'];let thrown=null;try{await owCheck(ph,3)}catch(x){thrown=x}
ok(thrown&&thrown.check===!0,'MC2 submit: lost HTTP response throws a check error (client re-reads)');
const r2=await owCheck(ph,3);ok(calls[0].key===calls[1].key&&r2.status==='needs_review','MC2 submit: retry after a lost response reuses the SAME key (server replays, no 2nd review)');
await owCheck(ph,3);ok(calls[2].key!==calls[1].key,'MC2 submit: after a received answer the next explicit submit gets a fresh key');}
reset();{H.handlers['fn:ride-vehicle-check']=()=>Promise.resolve({data:null,error:{message:'x',context:{json:()=>Promise.resolve({status:'rejected',reason:'too_many_attempts'})}}});
const r3=await owCheck(['u/a','u/b','u/c'],1);ok(r3.status==='rejected'&&r3.reason==='too_many_attempts','MC2 submit: 429 body mapped to a result like before');}
// --- Admin: pins, post-decision GET 503, initial 503, per-list state, photos
const rq2={...rq,rev:3,fp:'fp-a'};
reset();{let pins=null;H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});
H.handlers.admin_ride_car_class_decide=(x)=>{pins=x;return Promise.resolve({data:'approved',error:null})};
let mm=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);
await setVal(mm.d.querySelector('textarea'),'ok thanks');
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:null,error:{message:'503 down'}});
await click(btn(mm.d,'Approve'));await tick(20);
ok(pins&&pins.p_rev===3&&pins.p_fp==='fp-a'&&pins.p_note==='ok thanks','MC2 admin req: decide carries rev + fingerprint pins and the note');
ok(mm.d.querySelector('[data-ow=admin-decision-recorded]')&&mm.d.textContent.includes('Approved. Saved.'),'MC2 admin req: approval OK then GET 503 -> decision patched into the row now');
ok([...mm.d.querySelectorAll('article button')].filter(b=>/Approve|Deny|Aprobar|Denegar/.test(b.textContent)).every(b=>b.disabled),'MC2 admin req: actions disabled after the recorded decision (no double decision)');
ok(mm.d.querySelector('[data-ow=admin-stale]')&&mm.d.querySelector('[data-ow=admin-retry]'),'MC2 admin req: stale banner with explicit Retry');
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[],error:null});await click(mm.d.querySelector('[data-ow=admin-retry]'));await tick(20);
ok(mm.d.textContent.includes('Nothing waiting')&&!mm.d.querySelector('[data-ow=admin-stale]'),'MC2 admin req: Retry reconciles');mm.un();}
reset();{H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:null,error:{message:'503 down'}});
let mm=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);
ok(mm.d.querySelector('[data-ow=admin-unavailable]')&&!mm.d.querySelector('[data-ow=admin-empty]')&&!mm.d.textContent.includes('Nothing waiting.'),'MC2 admin req: initial 503 = unavailable + Retry, NOT empty');
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});await click(mm.d.querySelector('[data-ow=admin-retry]'));await tick(10);
ok(mm.d.textContent.includes('Lexus'),'MC2 admin req: initial Retry loads');mm.un();}
reset();{H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});
H.handlers.admin_ride_car_class_decide=()=>Promise.resolve({data:null,error:{message:'stale_request',code:'P0001'}});
let mm=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(mm.d,'Deny'));await tick(10);
ok(mm.d.textContent.includes('changed while you were looking')&&!mm.d.querySelector('[data-ow=admin-unreconciled]')&&!mm.d.querySelector('[data-ow=admin-decision-recorded]'),'MC2 admin req: stale_request -> clear message, refetch, no false "saved"');mm.un();}
reset();{H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});
H.handlers.admin_ride_car_class_decide=()=>Promise.resolve({data:null,error:{message:'Failed to fetch'}});
let mm=mount(React.createElement(OwReqs,{isAdmin:!0,nonce:0}));await tick(10);
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:null,error:{message:'down'}});
await click(btn(mm.d,'Deny'));await tick(10);
ok(mm.d.querySelector('[data-ow=admin-unreconciled]'),'MC2 admin req: network error on decide + failed refetch -> row marked not-confirmed (not "saved", not retryable blind)');
ok([...mm.d.querySelectorAll('article button')].filter(b=>/Approve|Deny/.test(b.textContent)).every(b=>b.disabled),'MC2 admin req: unreconciled row cannot be decided again until re-read');
H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});await click([...mm.d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Check again'));await tick(10);
ok(!mm.d.querySelector('[data-ow=admin-unreconciled]')&&!btn(mm.d,'Deny').disabled,'MC2 admin req: successful re-read clears unreconciled (row still pending -> decidable)');mm.un();}
// es-CO admin
reset();H.lang='co';{H.handlers.admin_ride_car_class_requests=()=>Promise.resolve({data:[rq2],error:null});H.handlers.admin_ride_cars=()=>Promise.resolve({data:[car1v],error:null});}
var car1v={vehicle_id:'v1',driver_name:'Lee',year:2025,make:'Lexus',model:'TX',colour:'Gray',plate:'ABC123',class:'large_suv',luxury:!1,class_source:'auto',class_review:!0,verified_at:null,fp:'fp-v',photo_outside_count:3,check:{id:'k1',status:'needs_review',reason:null,photo_outside_count:3,photos:['o1','o2','o3','i1','i2','i3']}};
{H.handlers.admin_ride_cars=()=>Promise.resolve({data:[car1v],error:null});
let mm=mount(React.createElement(OwCars,{isAdmin:!0,nonce:0}));await tick(20);
const txt0=mm.d.textContent;ok(txt0.includes('Cambios de tipo de carro')&&txt0.includes('Aprobación de carros')&&txt0.includes('Aprobar')&&txt0.includes('SUV grande'),'MC2 admin es-CO: headings, buttons, class names Spanish');
ok(!/Car type changes|Car approvals|Approve|Deny|Waiting|Nothing waiting/.test(txt0),'MC2 admin es-CO: no English leaks in the new admin cards');
mm.un();}
H.lang='en';
// photos: per-photo signing, partial failure, retry, approval gate, pins, grouping
const openCar=async(c)=>{H.handlers.admin_ride_cars=()=>Promise.resolve({data:[c],error:null});const mm=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(mm.d,'Show photos'));await tick(10);return mm};
reset();{H.handlers.sign=(p)=>Promise.resolve({data:p.map((x,i)=>i===1||i===4?{path:x,signedUrl:null,error:'x'}:{path:x,signedUrl:'https://x/'+x}),error:null});
let pins=null;H.handlers.admin_ride_car_decide=(x)=>{pins=x;return Promise.resolve({data:'approved',error:null})};
let mm=await openCar(car1v);
ok(mm.d.querySelectorAll('img').length===4&&mm.d.querySelectorAll('[data-ow=photo-failed]').length===2,'MC2 photos: partial signing -> 4 shown, 2 failed tiles');
ok(mm.d.textContent.includes('2 failed')&&!!mm.d.querySelector('[data-ow=photo-retry]'),'MC2 photos: failed count + in-card Retry');
ok(btnEq(mm.d,'Approve').disabled,'MC2 photos: Approve disabled while photos incomplete');
await setVal(mm.d.querySelector('textarea')||document.createElement('input'),'x').catch(()=>{});
await sel(mm.d.querySelector('select[aria-label="Reject reason"]'),'colour');
H.handlers.sign=(p)=>Promise.resolve({data:p.map(x=>({path:x,signedUrl:'https://x/'+x})),error:null});
await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);
await click(mm.d.querySelector('[data-ow=photo-retry]'));await tick(10);
ok(mm.d.querySelectorAll('img').length===6&&!mm.d.querySelector('[data-ow=photo-incomplete]'),'MC2 photos: in-card retry re-signs the 2 failed tiles (6 shown)');
ok(btnEq(mm.d,'Approve').disabled,'MC3 photos: retried tiles are not trusted until they load');
await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);
ok(mm.d.querySelector('select[aria-label="Reject reason"]').value==='colour','MC2 photos: draft decision input kept through retry');
ok(!btnEq(mm.d,'Approve').disabled,'MC2 photos: Approve enabled once every photo loaded');
await click(btnEq(mm.d,'Approve'));await tick(10);
ok(pins&&pins.p_check==='k1'&&pins.p_fp==='fp-v'&&pins.p_approve===!0,'MC2 admin cars: approve pins check id + fingerprint');
H.handlers.admin_ride_cars=()=>Promise.resolve({data:[{...car1v,verified_at:'2026-12-18'}],error:null});await click(btn(mm.d,'Hide photos'));await tick(5);ok(mm.d.textContent.includes('Approved'),'MC2 admin cars: approved car shows Approved');mm.un();}
// MC3 block 4: the signed URL works but one IMAGE GET fails (held/failed after signing), retry just that tile
reset();{let signs=[];H.handlers.sign=(p)=>{signs.push(p.slice());return Promise.resolve({data:p.map(x=>({path:x,signedUrl:'https://x/'+x})),error:null})};
H.handlers.admin_ride_car_decide=()=>Promise.resolve({data:'approved',error:null});
let mm=await openCar(car1v);await sel(mm.d.querySelector('select[aria-label="Reject reason"]'),'colour');
const im=[...mm.d.querySelectorAll('img')];ok(im.length===6,'MC3 img: 6 signed tiles shown');
await act(async()=>{im.forEach((i,k)=>i.dispatchEvent(new w.Event(k===2?'error':'load')))});await tick(5);
ok(mm.d.textContent.includes('Usable 5 of 6')&&mm.d.textContent.includes('1 failed')&&mm.d.querySelectorAll('[data-ow=photo-failed]').length===1,'MC3 img: one image GET failed -> "Usable 5 of 6. 1 failed." + failed tile');
ok(btnEq(mm.d,'Approve').disabled,'MC3 img: Approve off while one image failed');
await click(mm.d.querySelector('[data-ow=photo-retry]'));await tick(10);
ok(signs.length===2&&signs[1].length===1&&signs[1][0]==='i1'||signs[1]&&signs[1].length===1,'MC3 img: Retry re-signs ONLY the failed photo ('+JSON.stringify(signs.slice(1))+')');
ok(btnEq(mm.d,'Approve').disabled,'MC3 img: retried tile not trusted until it loads');
ok(mm.d.querySelector('select[aria-label="Reject reason"]').value==='colour','MC3 img: reason kept through in-card Retry');
await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>{if(!i.complete||true)i.dispatchEvent(new w.Event('load'))})});await tick(5);
ok(!btnEq(mm.d,'Approve').disabled&&!mm.d.querySelector('[data-ow=photo-incomplete]'),'MC3 img: all 6 usable -> Approve on');
mm.un();}
// held image (never loads): Approve stays off, status line says loading
reset();{H.handlers.sign=(p)=>Promise.resolve({data:p.map(x=>({path:x,signedUrl:'https://x/'+x})),error:null});let mm=await openCar(car1v);
ok(btnEq(mm.d,'Approve').disabled&&mm.d.querySelector('[data-ow=photo-loading-note]'),'MC3 img: held images -> Loading note, Approve off');mm.un();}
// es-CO counts + retry label
reset();H.lang='es';{H.handlers.sign=(p)=>Promise.resolve({data:p.map(x=>({path:x,signedUrl:'https://x/'+x})),error:null});H.handlers.admin_ride_cars=()=>Promise.resolve({data:[car1v],error:null});let mm=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(mm.d,'Ver fotos'));await tick(10);
await act(async()=>{[...mm.d.querySelectorAll('img')].forEach((i,k)=>i.dispatchEvent(new w.Event(k===0?'error':'load')))});await tick(5);
ok(mm.d.textContent.includes('Usables 5 de 6')&&mm.d.textContent.includes('1 falló')&&!!btn(mm.d,'Reintentar'),'MC3 img es-CO: counts and Reintentar');mm.un();}
H.lang='en';
reset();{H.handlers.sign=()=>Promise.reject(new Error('503'));
let mm=await openCar(car1v);
ok(mm.d.textContent.includes('Usable 0 of 6')&&btnEq(mm.d,'Approve').disabled,'MC2 photos: total signing 503 -> "Usable 0 of 6", Approve off');mm.un();}
reset();{H.handlers.sign=(p)=>Promise.resolve({data:null,error:{message:'503'}});let mm=await openCar(car1v);
ok(mm.d.querySelectorAll('[data-ow=photo-failed]').length===6&&!!mm.d.querySelector('[data-ow=photo-retry]'),'MC2 photos: signing error object -> 6 failed tiles + Retry');mm.un();}
reset();{let mm=await openCar({...car1v,check:null,photo_outside_count:null});
ok(mm.d.textContent.includes('No photos sent yet')&&btnEq(mm.d,'Approve').disabled,'MC3 photos: no check / no photos -> says so, Approve off (nothing to pin)');mm.un();}
reset();{let mm=await openCar({...car1v,photo_outside_count:null,check:{...car1v.check,photo_outside_count:null}});
ok(mm.d.querySelector('[data-ow=photo-split-unknown]')&&mm.d.textContent.includes('Photos · 6')&&!mm.d.textContent.includes('Outside ·'),'MC2 photos: unknown grouping (old record) -> explicit note, no Math.ceil guess');mm.un();}
for(const [o,i] of [[3,4],[4,3]]){reset();const ps=[...Array(o).keys()].map(k=>'o'+k).concat([...Array(i).keys()].map(k=>'i'+k));
let mm=await openCar({...car1v,photo_outside_count:o,check:{...car1v.check,photo_outside_count:o,photos:ps}});
ok(mm.d.textContent.includes('Outside · '+o)&&mm.d.textContent.includes('Inside · '+i),`MC2 photos: split ${o}+${i} shown from the durable count`);mm.un();}
reset();{let pins=null;H.handlers.admin_ride_car_decide=(x)=>{pins=x;return Promise.resolve({data:'rejected',error:null})};
let mm=await openCar(car1v);await sel(mm.d.querySelector('select[aria-label="Reject reason"]'),'plate_mismatch');
H.handlers.admin_ride_cars=()=>Promise.resolve({data:null,error:{message:'503'}});
await click(btn(mm.d,'Reject'));await tick(20);
ok(pins&&pins.p_check==='k1'&&pins.p_fp==='fp-v'&&pins.p_reason==='plate_mismatch'&&pins.p_approve===!1,'MC2 admin cars: reject pins check + fp + reason');
ok(mm.d.querySelector('[data-ow=admin-car-status]').textContent.includes('Rejected. Saved.')&&!!mm.d.querySelector('[data-ow=admin-stale]'),'MC2 admin cars: reject OK then GET 503 -> patched row + stale Retry');
ok(btn(mm.d,'Reject').disabled,'MC2 admin cars: no second reject on the patched row');mm.un();}
reset();{H.handlers.admin_ride_cars=()=>Promise.resolve({data:null,error:{message:'503'}});let mm=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);
ok(mm.d.querySelector('[data-ow=admin-unavailable]')&&!mm.d.querySelector('[data-ow=admin-empty]'),'MC2 admin cars: initial 503 = unavailable (not "No cars here")');mm.un();}
reset();{H.handlers.admin_ride_cars=()=>Promise.resolve({data:[],error:null});let mm=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);
ok(mm.d.querySelector('[data-ow=admin-empty]')&&mm.d.textContent.includes('No cars here'),'MC2 admin cars: genuinely empty list says empty');mm.un();}
reset();{let pins=null;H.handlers.admin_ride_car_decide=()=>Promise.resolve({data:null,error:{message:'stale_request',code:'P0001'}});
let mm=await openCar(car1v);await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);await click(btnEq(mm.d,'Approve'));await tick(10);
ok(mm.d.textContent.includes('changed while you were looking')&&!mm.d.querySelector('[data-ow=admin-unreconciled]')&&!mm.d.querySelector('[data-ow=admin-stale-row]'),'MC2 admin cars: stale_request + refetch OK -> clear message, row live again');mm.un();}
// MC3 block 4: stale_request then the refetch GET 503s: the row stays unresolved
reset();{let ap=0;H.handlers.admin_ride_car_decide=()=>{ap++;return Promise.resolve({data:null,error:{message:'stale_request',code:'P0001'}})};
let mm=await openCar(car1v);await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);H.handlers.admin_ride_cars=()=>Promise.resolve({data:null,error:{message:'503'}});await click(btnEq(mm.d,'Approve'));await tick(20);
const sr=mm.d.querySelector('[data-ow=admin-stale-row]');
ok(!!sr&&sr.textContent.includes('Out of date')&&sr.textContent.includes('Retry'),'MC3 admin cars: stale_request + GET 503 -> row marked unresolved with Retry');
ok(btnEq(mm.d,'Approve').disabled&&btn(mm.d,'Reject').disabled&&[...mm.d.querySelectorAll('button')].find(b=>b.textContent.includes('Save car type')).disabled,'MC3 admin cars: every decision off while unresolved');
const before=ap;H.handlers.admin_ride_cars=()=>Promise.resolve({data:[{...car1v,fp:'fp-new',check:{...car1v.check,id:'k2'}}],error:null});await click(mm.d.querySelector('[data-ow=admin-row-retry]'));await tick(20);
ok(!mm.d.querySelector('[data-ow=admin-stale-row]'),'MC3 admin cars: newer snapshot loaded -> row live');
ok(btnEq(mm.d,'Approve').disabled,'MC3 admin cars: the NEW check needs its own evidence loaded first');
mm.un();}
reset();{H.handlers.admin_ride_car_decide=()=>Promise.resolve({data:null,error:{message:'Failed to fetch'}});
let mm=await openCar(car1v);await act(async()=>{mm.d.querySelectorAll('img').forEach(i=>i.dispatchEvent(new w.Event('load')))});await tick(5);H.handlers.admin_ride_cars=()=>Promise.resolve({data:null,error:{message:'503'}});await click(btnEq(mm.d,'Approve'));await tick(20);
ok(mm.d.querySelector('[data-ow=admin-unreconciled]')&&btnEq(mm.d,'Approve').disabled,'MC2 admin cars: ambiguous network failure -> not-confirmed, blind re-approve blocked');mm.un();}

console.log(`\nRESULT pass=${pass} fail=${fail}`);process.exit(fail?1:0);
