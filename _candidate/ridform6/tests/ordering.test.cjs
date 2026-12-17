// RIDEFORM6 ordering test: runs Max's generated 13,824 schedules (ONERIDE_RIDEFORM6_ORDERING_FIXTURES.cjs)
// against the SHIPPED q() quote hook, extracted from the built PriceStepper chunk, with a fake React runtime,
// controlled provider callbacks and a fake clock. usage: node ordering.test.cjs <PriceStepper chunk> <fixtures.cjs>
'use strict';
const fs=require('fs'),assert=require('assert');
const [psF,fixF]=process.argv.slice(2);
const ps=fs.readFileSync(psF,'utf8');
const cut=(a,b)=>{const i=ps.indexOf(a),j=ps.indexOf(b,i);if(i<0||j<0)throw new Error('missing '+a);return ps.slice(i,j)};
const qSrc=cut('function q(','const O=(e,r,a)=>');
const legsSrc=cut('function owLegs(','const OWSW');
const NOW0=Date.parse('2026-12-17T15:00:00.000Z');
// ---- fake clock
let clock=NOW0,timers=[],tid=0;
const fsetTimeout=(fn,ms)=>{const id=++tid;timers.push({id,at:clock+ms,fn});return id};
const fclear=id=>{timers=timers.filter(t=>t.id!==id)};
const tick=()=>new Promise(r=>setImmediate(r));
async function flush(n=4){for(let i=0;i<n;i++)await tick()}
async function advance(ms){const end=clock+ms;for(;;){const due=timers.filter(t=>t.at<=end).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!due)break;timers=timers.filter(t=>t!==due);clock=due.at;due.fn();await flush()}clock=end;await flush()}
class FDate extends Date{constructor(...a){a.length?super(...a):super(clock)}static now(){return clock}}
// ---- fake providers
let calls=[];let fallbackMode='none',estCalls=0;
const D=()=>Promise.resolve({maps:{TravelMode:{DRIVING:'DRIVING'},DirectionsService:function(){this.route=rq=>new Promise((res,rej)=>{calls.push({rq,res,rej,t:clock})})}}});
const owEst=()=>{estCalls++;return fallbackMode==='none'?Promise.resolve(null):Promise.resolve({km:12,minutes:30,sec:1800,est:true})};
const owGeo=()=>Promise.resolve(null);
const OWSTL=x=>x&&{...x,owStale:true};
const f=new Map(),owAtt=new Map();
const gAll=new Function('f','owAtt','return {legs:(function(){'+legsSrc+';return owLegs})()}');
const owLegs=gAll(f,owAtt).legs;
// ---- fake React runtime
let cur=null;
const v={useState(init){const c=cur;if(!c.slots[c.si])c.slots[c.si]={val:typeof init==='function'?init():init};const sl=c.slots[c.si++];return[sl.val,x=>{sl.val=typeof x==='function'?x(sl.val):x;c.dirty=true;schedule(c)}]},
  useEffect(fn,deps){const c=cur;c.effs.push({fn,deps,i:c.ei++})}};
const q=new Function('v','f','owAtt','G','owGeo','owEst','D','owLegs','OWSTL','setTimeout','clearTimeout','Date',qSrc+';return q')(v,f,owAtt,()=>'g',owGeo,owEst,D,owLegs,OWSTL,fsetTimeout,fclear,FDate);
let queue=[],draining=false;
function schedule(c){if(c.dead)return;if(!queue.includes(c))queue.push(c);drain()}
function drain(){if(draining)return;draining=true;try{while(queue.length){const x=queue.shift();render(x,true)}}finally{draining=false}}
function render(c,fromQueue){if(c.dead)return;const wasD=draining;draining=true;try{renderInner(c)}finally{draining=wasD}if(!wasD)drain()}
function renderInner(c){cur=c;c.si=0;c.ei=0;c.effs=[];c.out=q(...c.args);cur=null;
  c.effs.forEach(e=>{const old=c.prev[e.i];if(!old||!old.deps||!e.deps||e.deps.length!==old.deps.length||e.deps.some((d,k)=>d!==old.deps[k])){if(old&&old.cleanup)old.cleanup();c.prev[e.i]=e;e.cleanup=e.fn();}else{e.cleanup=old.cleanup;c.prev[e.i]=e}})}
function mount(args){const c={args,slots:[],prev:[],effs:[],dead:false};render(c);return c}
function setArgs(c,args){c.args=args;render(c)}
function unmount(c){c.dead=true;c.prev.forEach(e=>e&&e.cleanup&&e.cleanup())}
// props: pickup, stops, dropoff, at, region, retryNonce
const P=(label,lat,lng)=>({label,ll:{lat,lng}});
const route=(iso,n=0)=>[P('Pickup',6.2,-75.57),[],P('Dest',6.17,-75.42),iso,'CO',n];
const legRes=r=>({routes:[{legs:[{distance:{value:r.distanceMeters},duration:{value:r.durationSeconds},duration_in_traffic:{value:r.durationSeconds}}]}]});
const zeroErr=()=>{const e=new Error('ZERO_RESULTS');e.code='ZERO_RESULTS';return e};
function reset(){f.clear();owAtt.clear();clock=NOW0;timers=[];calls=[];fallbackMode='none';estCalls=0;queue=[]}
const view=c=>{if(!c||c.dead)return{state:'idle',value:null};const o=c.out;if(o===undefined)return{state:'pending',value:null};if(o===null)return{state:'unavailable',value:null};if(o.owStale)return{state:'pending',value:null};return{state:'ready',value:o.km}};
const fx=require(fixF);
let n=0,bad=[],byDim={};
(async()=>{
 for(const fix of fx.allCases()){
  reset();n++;
  const[A,B]=fix.journey==='A-B-A'?[fix.schedules.A,fix.schedules.B]:[fix.schedules.B,fix.schedules.A];
  // journey A-B-A: key=A(first), alt=B ; B-A-B mirrored: key=B..., schedules object is {A:..,B:..}; the keyed side is the first letter
  const keyed=fix.journey==='A-B-A'?'A':'B',alt=keyed==='A'?'B':'A';
  const fld=fix.leg==='return'?'return':'pickup',kS=fix.schedules[keyed][fld],aS=fix.schedules[alt][fld];
  const c=mount(route(kS));await flush();   // attempt 1 of the key
  setArgs(c,route(aS));await flush();       // alternate key (canceled attempt 1)
  setArgs(c,route(kS));await flush();       // attempt 2 of the key (owner)
  const names={};const nm=fix.start;        // start = [X1, alternate, X2] in call order
  const idx=new Map(nm.map((x,i)=>[x,i]));
  let ok=true,why='';
  if(calls.length!==3){ok=false;why='expected 3 provider calls, got '+calls.length}
  const results=fx.allCases?null:null;
  const prov=[{distanceMeters:8000,durationSeconds:1500},{distanceMeters:9000,durationSeconds:1740},{distanceMeters:14000,durationSeconds:2400}];
  let consumer=c,canceled=false;
  for(let k=0;ok&&k<fix.events.length;k++){
    const e=fix.events[k];
    if(e.type==='cancel'){unmount(c);canceled=true}
    else if(e.type==='expire'){await advance(20001)}
    else{const call=calls[idx.get(e.attempt)];if(e.outcome==='ready')call.res(legRes(e.value));else call.rej(zeroErr());await flush()}
    const exp=fix.expected[k],got=view(canceled?null:c);
    if(got.state!==exp.state||(exp.state==='ready'&&Math.abs(got.value-exp.visibleValue.distanceMeters/1000)>1e-9)){ok=false;why=`event ${k} ${JSON.stringify(e)} expected ${exp.state}/${exp.visibleValue&&exp.visibleValue.distanceMeters} got ${JSON.stringify(got)}`}
    // cache may only ever hold the authoritative outcome of the live owner
    if(ok){const ck=[...f.keys()];if(ck.length>1){ok=false;why='cache holds >1 entries '+ck.length}
      else if(ck.length===1){const cv=f.get(ck[0]);const ao=exp.authoritativeOutcome;
        if(!ao){ok=false;why='cache written with no authoritative outcome'}
        else if(ao.outcome==='ready'?(!cv||Math.abs(cv.km-ao.value.distanceMeters/1000)>1e-9):cv!==null){ok=false;why='cache differs from authoritative outcome'}}
      else if(exp.authoritativeOutcome&&exp.state!=='idle'){ok=false;why='authoritative outcome missing from cache'}}
  }
  // leave and revisit the key: older results must stay absent
  if(ok){if(!canceled)unmount(c);const last=fix.expected[fix.expected.length-1];
    const r=mount(route(kS));await flush();const g=view(r);
    const ao=last.authoritativeOutcome;
    const allowed=g.state==='pending'||(ao&&((ao.outcome==='ready'&&g.state==='ready'&&Math.abs(g.value-ao.value.distanceMeters/1000)<1e-9)||(ao.outcome!=='ready'&&g.state==='unavailable')));
    if(!allowed){ok=false;why='revisit shows '+JSON.stringify(g)}
    unmount(r)}
  // after unmount nothing may be left running that can publish
  if(ok&&owAtt.size!==0){ok=false;why='attempt registry not empty after all consumers left: '+owAtt.size}
  if(ok&&timers.length!==0){ok=false;why='timers left running: '+timers.length}
  if(!ok){bad.push(fix.id+' :: '+why)}
  const dk=fix.journey+'/'+fix.priceMode+'/'+fix.locale+'/'+fix.theme;byDim[dk]=byDim[dk]||{n:0,bad:0};byDim[dk].n++;if(!ok)byDim[dk].bad++;
 }

 // ---------------- phase 2: lifecycle fixtures (Max acceptance table)
 const T=[];const t=(name,fn)=>T.push([name,fn]);
 const R=legRes({distanceMeters:8000,durationSeconds:1500});
 const KS='2026-12-20T15:15:00Z',KB='2026-12-20T15:45:00Z';
 t('two consumers share ONE provider call; first leaving keeps the second live',async()=>{reset();const a=mount(route(KS)),b=mount(route(KS));await flush();assert.equal(calls.length,1);unmount(a);calls[0].res(R);await flush();assert.deepEqual(view(b),{state:'ready',value:8});assert(f.size===1)});
 t('last subscriber leaving cancels: late result writes nothing',async()=>{reset();const a=mount(route(KS)),b=mount(route(KS));await flush();unmount(a);unmount(b);calls[0].res(R);await flush();assert.equal(f.size,0);assert.equal(owAtt.size,0)});
 t('abandoned generation cannot clear tracking of its replacement',async()=>{reset();const a=mount(route(KS));await flush();unmount(a);const b=mount(route(KS));await flush();assert.equal(calls.length,2);calls[0].rej(zeroErr());await flush();assert.equal(owAtt.size,1);assert.equal(f.size,0);assert.equal(view(b).state,'pending');calls[1].res(R);await flush();assert.equal(view(b).state,'ready')});
 t('slow primary + unusable fallback: pending until primary or deadline; deadline settles to Retry',async()=>{reset();const a=mount(route(KS));await flush();await advance(8001);assert.equal(view(a).state,'pending');await advance(11990);assert.equal(view(a).state,'pending');await advance(20);assert.equal(view(a).state,'unavailable');calls[0].res(R);await flush();assert.equal(view(a).state,'unavailable');assert.equal(f.get([...f.keys()][0]),null)});
 t('after deadline, Retry (nonce) starts a NEW owner; settled error key untouched',async()=>{reset();const a=mount(route(KS));await flush();await advance(20001);assert.equal(view(a).state,'unavailable');const before=calls.length;setArgs(a,route(KS,1));await flush();assert.equal(calls.length,before+1);calls[before].res(R);await flush();assert.equal(view(a).state,'ready')});
 t('accepted usable fallback publishes once and is retained when the primary later fails',async()=>{reset();fallbackMode='ok';const a=mount(route(KS));await flush();await advance(8001);assert.deepEqual(view(a),{state:'ready',value:12});calls[0].rej(new Error('503'));await flush();assert.deepEqual(view(a),{state:'ready',value:12})});
 t('primary success after an accepted fallback replaces it once, cache holds the primary',async()=>{reset();fallbackMode='ok';const a=mount(route(KS));await flush();await advance(8001);calls[0].res(R);await flush();assert.deepEqual(view(a),{state:'ready',value:8});assert.equal([...f.values()][0].km,8)});
 t('transient provider failure (503) with unusable fallback settles to unavailable at once',async()=>{reset();const a=mount(route(KS));await flush();calls[0].rej(new Error('503'));await flush();assert.equal(view(a).state,'unavailable')});
 t('NOT_FOUND settles like ZERO_RESULTS',async()=>{reset();const a=mount(route(KS));await flush();const e=new Error('NOT_FOUND');e.code='NOT_FOUND';calls[0].rej(e);await flush();assert.equal(view(a).state,'unavailable')});
 t('incomplete / zero / non-numeric legs never become ready',async()=>{for(const bad of [{routes:[{legs:[]}]},{routes:[{legs:[{distance:{value:8000}}]}]},{routes:[{legs:[{distance:{value:0},duration:{value:100}}]}]},{routes:[{legs:[{distance:{value:'8'},duration:{value:100}}]}]},{routes:[]}]){reset();const a=mount(route(KS));await flush();calls[0].res(bad);await flush();assert.equal(view(a).state,'unavailable',JSON.stringify(bad))}});
 t('deadline tie: provider answer before the deadline task wins, after it loses (and is ignored)',async()=>{reset();let a=mount(route(KS));await flush();await advance(19999);calls[0].res(R);await flush();await advance(5);assert.equal(view(a).state,'ready');reset();a=mount(route(KS));await flush();await advance(20000);assert.equal(view(a).state,'unavailable');calls[0].res(R);await flush();assert.equal(view(a).state,'unavailable')});
 t('distinct departure / waypoint / market never reuse a result',async()=>{reset();const a=mount(route(KS));await flush();calls[0].res(R);await flush();const b=mount(route(KB));await flush();assert.equal(calls.length,2);assert.equal(view(b).state,'pending');const st=[P('Pickup',6.2,-75.57),[P('Stop',6.19,-75.5)],P('Dest',6.17,-75.42),KS,'CO',0];const c=mount(st);await flush();assert.equal(calls.length,3);assert.equal(view(c).state,'pending')});
 t('clearing the drop-off while pending: late callback cannot restore a price',async()=>{reset();const a=mount(route(KS));await flush();setArgs(a,[P('Pickup',6.2,-75.57),[],{label:'',ll:null},KS,'CO',0]);await flush();assert.equal(a.out,null);calls[0].res(R);await flush();assert.equal(a.out,null);assert.equal(f.size,0)});
 t('revisit after settled success reuses cache without a provider read',async()=>{reset();const a=mount(route(KS));await flush();calls[0].res(R);await flush();unmount(a);const b=mount(route(KS));await flush();assert.equal(calls.length,1);assert.equal(view(b).state,'ready')});
 let p2=0,p2bad=[];
 for(const [name,fn] of T){reset();try{await fn();p2++;console.log('PASS',name)}catch(e){p2bad.push(name+' :: '+(e&&e.message||e).toString().slice(0,200));console.log('FAIL',name,'::',(e&&e.message||e).toString().slice(0,200))}}
 console.log('LIFECYCLE',T.length,'FAILED',p2bad.length);
 if(p2bad.length)bad.push(...p2bad);
 console.log('SCHEDULES',n,'FAILED',bad.length);
 console.log(JSON.stringify(byDim));
 bad.slice(0,15).forEach(x=>console.log('FAIL',x));
 process.exit(bad.length?1:0);
})();
