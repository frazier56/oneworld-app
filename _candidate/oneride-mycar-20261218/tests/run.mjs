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
let pass=0,fail=0;const fails=[];
const ok=(c,n)=>{if(c)pass++;else{fail++;fails.push(n);console.log('FAIL:',n)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tick=async(ms=0)=>{await act(async()=>{await sleep(ms)})};
function mount(el){const d=document.createElement('div');document.body.appendChild(d);const root=createRoot(d);act(()=>{root.render(el)});return {d,root,re:(x)=>act(()=>{root.render(x)}),un:()=>act(()=>{root.unmount()})}}
const click=async(el)=>{await act(async()=>{el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))})};
const setVal=async(el,v)=>{const proto=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;const s=Object.getOwnPropertyDescriptor(proto,'value').set;await act(async()=>{s.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}))})};
const btn=(d,txt)=>[...d.querySelectorAll('button')].find(b=>b.textContent.includes(txt));
const btnEq=(d,txt)=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);
const reset=()=>{H.handlers={};H.calls=[];sessionStorage.clear();document.body.innerHTML=''};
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
ok(m.d.textContent.includes('Waiting for One World')&&!m.d.querySelector('textarea'),'req: server pending wins over local draft');m.un();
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
ok(m.d.textContent.includes('Photos did not load')&&m.d.querySelectorAll('img').length===0,'admin cars: photo 403 shows message, no broken grid');m.un();
// approved row can't be approved again
reset();H.handlers.admin_ride_cars=()=>Promise.resolve({data:[{...car1,verified_at:'2026-12-18T10:00:00Z'}],error:null});
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(10);await click(btn(m.d,'Show photos'));await tick(10);
ok(btnEq(m.d,'Approved')&&[...m.d.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Approved').some(b=>b.disabled),'admin cars: approved car -> Approve disabled');m.un();
// scope switch late response
reset();const lst=[];H.handlers.admin_ride_cars=(x)=>new Promise(r=>lst.push([x,r]));
m=mount(React.createElement(OwCarList,{isAdmin:!0,nonce:0}));await tick(5);await click(btn(m.d,'Approved'));await tick(5);
await act(async()=>{lst[1][1]({data:[{...car1,make:'NEWER'}],error:null})});await act(async()=>{lst[0][1]({data:[{...car1,make:'OLDER'}],error:null})});
ok(m.d.textContent.includes('NEWER')&&!m.d.textContent.includes('OLDER'),'admin cars: late old scope response ignored');m.un();
console.log(`\nRESULT pass=${pass} fail=${fail}`);process.exit(fail?1:0);
