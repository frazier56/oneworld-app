/* NAV3: driver arrival loop. Plain JS, no React. Flag-gated by owCv2On() (OFF by default). Never logs coordinates. */
import{owCv2On,owArrReport,owArrStatus}from"./RideCancelV2.js";
const MIN_GAP_MS=5000,STALE_FIX_MS=20000,SYNC_MS=10000;
/* cb(state): {k:"idle"|"approaching"|"arrived"|"away"|"poor_accuracy"|"stale_fix"|"perm_denied"|"gps_unavailable"|"storage_unavailable"|"offline"|"paused"|"not_applicable"|"error", tier?, rev?}
   env (tests): {geo, doc, win, now, setT, clrT} */
export function owArrLoop(sb,id,cb,env){
 env=env||{};
 const geo=env.geo||(typeof navigator!=="undefined"?navigator.geolocation:null),doc=env.doc||(typeof document!=="undefined"?document:null),win=env.win||(typeof window!=="undefined"?window:null),now=env.now||Date.now,sT=env.setT||setTimeout,cT=env.clrT||clearTimeout;
 let dead=false,rev=null,watch=null,last=0,busy=false,timer=null,paused=false,gated=null,lastState=null;
 const emit=s=>{if(dead)return;lastState=s.k;try{cb(s)}catch{}};
 const offline=()=>!!(win&&win.navigator&&win.navigator.onLine===false);
 const gStop=()=>{if(watch!=null&&geo){try{geo.clearWatch(watch)}catch{}}watch=null};
 function map(st){if(!st)return;if(st.arrived||st.status==="arrived")emit({k:"arrived",tier:st.tier,rev});else if(st.status==="away")emit({k:"away",rev});else emit({k:"approaching",tier:st.tier,rev})}
 async function sync(){if(dead)return;
  if(offline()){emit({k:"offline"});return}
  try{const s=await owArrStatus(sb,id);if(dead)return;
   if(!s||s.gated===false||s.gated==null&&s.ok===false){gated=false;gStop();emit({k:"not_applicable"});return}
   gated=true;rev=s.dest_rev??rev;if(s.completed){gStop();emit({k:"idle"});return}
   if(watch==null&&!paused)startWatch();map(s)}
  catch{if(!dead)emit({k:offline()?"offline":"error"})}}
 async function onFix(pos,again){if(dead||paused||busy||gated===false)return;
  const t=now();if(t-last<MIN_GAP_MS)return;
  if(offline()){emit({k:"offline"});return}
  if(t-(pos.timestamp||t)>STALE_FIX_MS){emit({k:"stale_fix"});return}
  if(rev==null){await sync();if(rev==null)return}
  busy=true;last=t;
  try{const r=await owArrReport(sb,id,rev,pos);if(dead||!r)return;
   if(r.ok){map({status:r.status,tier:r.tier,arrived:r.status==="arrived"});return}
   switch(r.reason){
    case"storage_unavailable":gStop();emit({k:"storage_unavailable"});break;
    case"stale_destination":{const old=rev;rev=r.dest_rev??null;last=0;busy=false;await sync();if(!again&&rev!=null&&rev!==old)await onFix(pos,!0);break}
    case"not_applicable":await sync();break;
    case"poor_accuracy":case"stale":emit({k:"poor_accuracy"});break;
    case"replayed":case"out_of_order":break;
    default:emit({k:"error"})}}
  catch{if(!dead)emit({k:offline()?"offline":"error"})}
  finally{busy=false}}
 function onErr(e){if(dead)return;if(e&&e.code===1){gStop();emit({k:"perm_denied"})}else emit({k:"gps_unavailable"})}
 function startWatch(){if(dead||paused||watch!=null)return;if(!geo){emit({k:"gps_unavailable"});return}
  try{watch=geo.watchPosition(onFix,onErr,{enableHighAccuracy:true,maximumAge:2000,timeout:20000})}catch{emit({k:"gps_unavailable"})}}
 const vis=()=>{if(!doc)return;if(doc.visibilityState==="hidden"){paused=true;gStop();emit({k:"paused"})}else{paused=false;sync()}};
 const on=()=>{sync()},off=()=>{emit({k:"offline"})};
 function tick(){if(dead)return;sync();timer=sT(tick,SYNC_MS)}
 if(!owCv2On()){emit({k:"idle"});return{stop(){dead=true}}}
 if(doc)doc.addEventListener("visibilitychange",vis);
 if(win){win.addEventListener("online",on);win.addEventListener("offline",off)}
 tick();
 return{stop(){if(dead)return;dead=true;gStop();if(timer)cT(timer);if(doc)doc.removeEventListener("visibilitychange",vis);if(win){win.removeEventListener("online",on);win.removeEventListener("offline",off)}},state:()=>lastState}}
