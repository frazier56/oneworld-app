/* ---- D2d: ONE module-level single-flight queue per ride. Publish and stop live here, not in component state, so leaving the screen (Open messages, Back, remount) can never let a Stop overtake a publish that is still in flight. ---- */
const OWSH=new Map();
function owSh(id){let s=OWSH.get(id);if(!s){s={busy:!1,inflight:null,stopP:null,tries:0,timer:0,wake:null,fail:!1,subs:new Set()};OWSH.set(id,s)}return s}
function owShNote(s){s.subs.forEach(f=>{try{f()}catch{}})}
/* publish: refused (never sent) while a stop is pending or running, or while another publish is in flight */
function owShPub(id,lat,lng,acc){const s=owSh(id);if(s.busy||s.stopP||owLs("ow_ride_loc_stop_"+id)==="1")return null;s.busy=!0;
const p=Promise.resolve().then(()=>OWS.rpc("ride_share_location",{p_request:id,p_lat:lat,p_lng:lng,p_accuracy:acc==null?null:Math.round(acc)})).then(v=>v||{},er=>({error:er||{}})).finally(()=>{s.busy=!1;if(s.inflight===p)s.inflight=null});s.inflight=p;return p}
/* stop: single-flight per ride, always sequenced AFTER the in-flight publish settles; failures stay pending and retry here (survives unmount) */
function owShStop(id){const s=owSh(id),k="ow_ride_loc_stop_"+id;owLs(k,"1");if(s.stopP)return s.stopP;s.fail=!1;
s.stopP=(async()=>{try{for(;;){
while(s.inflight){try{await s.inflight}catch{}}
const x=await Promise.resolve().then(()=>OWS.rpc("ride_share_stop",{p_request:id})).then(v=>v&&v.error?{error:v.error}:{ok:!0},er=>({error:er||{}}));
if(!x.error){if(s.inflight)continue;owLs(k,null);s.tries=0;s.fail=!1;return}
s.fail=!0;owShNote(s);const n=++s.tries;if(n>12)return;
await new Promise(r=>{s.wake=r;s.timer=setTimeout(r,Math.min(3e4,2e3*n))});s.wake=null}}
finally{s.stopP=null;owShNote(s)}})();owShNote(s);return s.stopP}
function owShRetry(id){const s=owSh(id);s.tries=0;if(s.stopP){clearTimeout(s.timer);s.wake&&s.wake()}else owShStop(id)}
function OwShare({ride:e,other:i,lang:r}){
const id=e.id,drv=e.booked_driver_id||"",okK=OWLOC_OK+":"+drv,offK="ow_ride_loc_off_"+id,stopK="ow_ride_loc_stop_"+id,
elig=e.status==="booked"&&!!e.driver_on_way_at||e.status==="in_progress",
[,rerender]=m.useState(0),bump=()=>rerender(x=>x+1),
okv=!!drv&&owLs(okK)==="1",offv=owLs(offK)==="1",pend=owLs(stopK)==="1",sfail=owSh(id).fail,
[sheet,setSheet]=m.useState(!1),[st,setSt]=m.useState("idle"),
lastSend=m.useRef(0),shown=m.useRef(!1),wasElig=m.useRef(!1);
/* D2c: consent is stored per driver. D2d: the screen only reads shared per-ride state; "not sharing" shows once the stop is confirmed (pend clears), never before. */
m.useEffect(()=>{const s=owSh(id);s.subs.add(bump);return()=>{s.subs.delete(bump)}},[id]);
m.useEffect(()=>{lastSend.current=0;shown.current=!1;bump();if(owLs(stopK)==="1")owShRetry(id)},[id,drv]);
m.useEffect(()=>{if(elig&&!okv&&!offv&&!pend&&!shown.current){shown.current=!0;setSheet(!0)}},[elig,okv,offv,pend,id,drv]);
m.useEffect(()=>{if(!elig||!okv||offv||pend){setSt("idle");return}
let alive=!0;
const stop=owGeoWatch(p=>{const now=Date.now();if(!alive||now-lastSend.current<5e3||document.visibilityState==="hidden")return;
const pr=owShPub(id,p.lat,p.lng,p.acc);if(!pr)return;lastSend.current=now;
pr.then(({error:x})=>{if(!alive)return;if(x){const s=String(x.message||"")+(x.code||"");setSt(/not open|55000|not your ride|42501/i.test(s)?"idle":"retry")}else setSt("live")})},
x=>{if(!alive)return;setSt(x&&x.code===1?"denied":"unavail")});
return()=>{alive=!1;stop()}},[elig,okv,offv,pend,id,drv]);
m.useEffect(()=>{if(wasElig.current&&!elig&&okv&&!offv){owLs(stopK,"1");bump();owShStop(id)}wasElig.current=elig},[elig]);
if(!elig&&!pend)return null;
function yes(){owLs(okK,"1");owLs(offK,null);setSheet(!1);bump()}
function no(){owLs(offK,"1");setSheet(!1);bump()}
function stopNow(){owLs(offK,"1");owLs(stopK,"1");setSt("idle");bump();owShStop(id)}
function retryNow(){owShRetry(id)}
function again(){if(pend)return;owLs(offK,null);if(!okv)setSheet(!0);bump()}
const msg=pend?(sfail?c(r,"We couldn't stop sharing yet, so {0} can still see your last location. We keep trying.","Aún no pudimos detener el uso compartido, así que {0} todavía puede ver su última ubicación. Seguimos intentando.",[i]):t(r,"Stopping…","Deteniendo…")):offv?t(r,"You're not sharing your location.","No está compartiendo su ubicación."):st==="denied"?t(r,"Location is off for this app. Turn it on in your phone settings to share it.","La ubicación está apagada para esta app. Actívela en los ajustes del teléfono para compartirla."):st==="unavail"?t(r,"We can't read your location right now.","No podemos leer su ubicación en este momento."):st==="retry"?c(r,"Location isn't reaching {0} right now. We keep trying.","Su ubicación no está llegando a {0} en este momento. Seguimos intentando.",[i]):st==="live"?c(r,"{0} can see where you are.","{0} puede ver dónde está usted.",[i]):okv?t(r,"Sharing your location starts in a moment.","Compartir su ubicación empieza en un momento."):null;
return a.jsxs("div",{className:"space-y-1.5","data-ow":"ride-share","data-state":pend?(sfail?"stop-failed":"stopping"):offv?"off":st,children:[
msg&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","aria-live":"polite",children:msg}),
pend&&sfail&&a.jsx("button",{type:"button",onClick:retryNow,"data-ow":"ride-share-stop-retry",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Try again","Intentar de nuevo")}),
elig&&okv&&!offv&&!pend&&st!=="denied"&&a.jsx("button",{type:"button",onClick:stopNow,"data-ow":"ride-share-stop",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Stop sharing","Dejar de compartir")}),
elig&&offv&&!pend&&a.jsx("button",{type:"button",onClick:again,"data-ow":"ride-share-again",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Share my location","Compartir mi ubicación")}),
sheet&&a.jsx(OwShareSheet,{lang:r,rider:i,onYes:yes,onNo:no})]})}

