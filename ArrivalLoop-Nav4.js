/* NAV4: driver arrival loop. Plain JS, no React. Flag-gated by owCv2On() (OFF by default). Never logs coordinates.
   NAV4 fixes NAV3 stale async: every watch callback and every in-flight status/report result is fenced by a
   generation token g and a request order q. g is bumped (and the watch cleared) on stop, terminal state,
   hidden, offline, permission denial, storage failure and flag off. A result is applied only if g is unchanged
   and no newer request has already been applied. Permission denial is latched until recover(). */
import{owCv2On,owArrReport,owArrStatus}from"./RideCancelV2.js";
const MIN_GAP_MS=5000,STALE_FIX_MS=20000,SYNC_MS=10000;
/* cb(state): {k:"idle"|"approaching"|"arrived"|"away"|"poor_accuracy"|"stale_fix"|"perm_denied"|"gps_unavailable"|"storage_unavailable"|"offline"|"paused"|"not_applicable"|"error", tier?, rev?}
   env (tests): {geo, doc, win, now, setT, clrT} */
export function owArrLoop(sb,id,cb,env){
 env=env||{};
 const geo=env.geo||(typeof navigator!=="undefined"?navigator.geolocation:null),doc=env.doc||(typeof document!=="undefined"?document:null),win=env.win||(typeof window!=="undefined"?window:null),now=env.now||Date.now,sT=env.setT||setTimeout,cT=env.clrT||clearTimeout;
 let dead=false,term=false,denied=false,storeBad=false,rev=null,watch=null,last=0,busy=false,timer=null,paused=false,gated=null,lastState=null,g=0,sq=0,applied=0;
 const emit=s=>{if(dead)return;lastState=s.k;try{cb(s)}catch{}};
 const offline=()=>!!(win&&win.navigator&&win.navigator.onLine===false);
 const gStop=()=>{if(watch!=null&&geo){try{geo.clearWatch(watch)}catch{}}watch=null};
 /* invalidate everything in flight: stop the watch, move the generation, free the busy gate */
 const halt=()=>{gStop();g++;busy=false};
 const tStop=()=>{if(timer){cT(timer);timer=null}};
 function teardown(){if(dead)return;dead=true;halt();tStop();if(doc)doc.removeEventListener("visibilitychange",vis);if(win){win.removeEventListener("online",on);win.removeEventListener("offline",off)}}
 /* false once stopped, terminal, or the flag turned off (then it ends the loop with one idle) */
 function alive(){if(dead||term)return false;if(!owCv2On()){emit({k:"idle"});teardown();return false}return true}
 function finish(k){term=true;halt();tStop();emit({k})}
 const blocked=()=>denied||storeBad;
 function map(st){if(!st||blocked()||term)return;if(st.arrived||st.status==="arrived")emit({k:"arrived",tier:st.tier,rev});else if(st.status==="away")emit({k:"away",rev});else emit({k:"approaching",tier:st.tier,rev})}
 async function sync(){if(!alive())return;
  if(denied)return;
  if(offline()){halt();emit({k:"offline"});return}
  const w=g,q=++sq;
  try{const s=await owArrStatus(sb,id);if(w!==g||!alive()||q<applied)return;applied=q;
   if(!s||s.gated===false||s.gated==null&&s.ok===false){gated=false;finish("not_applicable");return}
   gated=true;rev=s.dest_rev??rev;if(s.completed){finish("idle");return}
   if(watch==null&&!paused&&!blocked())startWatch();map(s)}
  catch{if(w===g&&alive()&&!denied)emit({k:offline()?"offline":"error"})}}
 async function onFix(pos,again,w){if(w!==g||!alive()||paused||busy||gated===false||blocked())return;
  const t=now();if(t-last<MIN_GAP_MS)return;
  if(offline()){halt();emit({k:"offline"});return}
  if(t-(pos.timestamp||t)>STALE_FIX_MS){emit({k:"stale_fix"});return}
  if(rev==null){await sync();if(w!==g||rev==null||!alive())return}
  busy=true;last=t;const q=++sq;
  try{const r=await owArrReport(sb,id,rev,pos);if(w!==g||!alive()||!r||q<applied)return;applied=q;
   if(r.ok){map({status:r.status,tier:r.tier,arrived:r.status==="arrived"});return}
   switch(r.reason){
    case"storage_unavailable":storeBad=true;halt();emit({k:"storage_unavailable"});break;
    case"stale_destination":{const old=rev;rev=r.dest_rev??null;last=0;busy=false;await sync();if(w!==g||!alive())return;if(!again&&rev!=null&&rev!==old)await onFix(pos,!0,w);break}
    case"not_applicable":await sync();break;
    case"poor_accuracy":case"stale":emit({k:"poor_accuracy"});break;
    case"replayed":case"out_of_order":break;
    default:emit({k:"error"})}}
  catch{if(w===g&&alive()&&!blocked())emit({k:offline()?"offline":"error"})}
  finally{if(w===g)busy=false}}
 function onErr(e,w){if(w!==g||!alive())return;if(e&&e.code===1){denied=true;halt();emit({k:"perm_denied",recover})}else emit({k:"gps_unavailable"})}
 function startWatch(){if(dead||term||paused||watch!=null||blocked())return;if(!geo){emit({k:"gps_unavailable"});return}
  const w=g;try{watch=geo.watchPosition(p=>{onFix(p,false,w)},e=>onErr(e,w),{enableHighAccuracy:true,maximumAge:2000,timeout:20000})}catch{emit({k:"gps_unavailable"})}}
 /* ordinary resume is allowed; denial stays latched, a storage failure is retried once per resume */
 function resume(){if(!alive())return;if(denied){halt();emit({k:"perm_denied",recover});return}storeBad=false;halt();sync()}
 function vis(){if(!doc||!alive())return;if(doc.visibilityState==="hidden"){paused=true;halt();if(!denied)emit({k:"paused"})}else{paused=false;resume()}}
 function on(){resume()}
 function off(){if(!alive())return;halt();if(!denied)emit({k:"offline"})}
 function recover(){if(!alive())return;denied=false;storeBad=false;halt();sync()}
 function tick(){if(!alive())return;sync();timer=sT(tick,SYNC_MS)}
 if(!owCv2On()){emit({k:"idle"});return{stop(){dead=true},recover(){},state:()=>lastState}}
 if(doc)doc.addEventListener("visibilitychange",vis);
 if(win){win.addEventListener("online",on);win.addEventListener("offline",off)}
 tick();
 return{stop(){teardown()},state:()=>lastState,
  /* explicit recovery after the person fixed location permission: the only way out of the denial latch */
  recover}}
