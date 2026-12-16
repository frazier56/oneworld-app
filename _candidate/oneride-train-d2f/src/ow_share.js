/* ---- D2f: every sharing interval has a SESSION id issued by ride_share_start; every publish carries it; the server refuses any other.
 D2e: sharing is ENFORCED ON THE SERVER (ride_location_sharing). The phone cannot turn it back on by accident:
 only ride_share_start (explicit, or automatic once and never after a Stop) turns it on; ride_share_stop turns it off and deletes the point
 in one transaction; ride_share_location is refused when it is off, from any tab, any phone, any late request. Module-level state per ride below. ---- */
const OWSH=new Map();
function owSh(id){let s=OWSH.get(id);if(!s){s={busy:!1,inflight:null,stopP:null,startP:null,srv:null,sess:null,sfail:!1,ep:0,tries:0,timer:0,wake:null,fail:!1,subs:new Set()};OWSH.set(id,s)}return s}
function owShNote(s){s.subs.forEach(f=>{try{f()}catch{}})}
function owShMsg(er){return String(er&&er.message||"")+" "+String(er&&er.code||"")}
/* the server said "off": remember it on this phone, stop the watch (the screen reads srv/off key) */
function owShOff(id,s){s.srv="off";s.sess=null;owLs("ow_ride_loc_off_"+id,"1");owShNote(s)}
/* start: single flight. force=false is the automatic start (server keeps a stopped ride off), force=true is the driver's explicit Yes / Share my location */
function owShStart(id,force){const s=owSh(id);if(s.startP)return force?s.startP.then(()=>owShStart(id,!0)):s.startP;const ep=s.ep;s.sfail=!1;
s.startP=Promise.resolve().then(()=>OWS.rpc("ride_share_start",{p_request:id,p_force:!!force})).then(v=>v||{},er=>({error:er||{}})).then(v=>{
if(ep!==s.ep||owLs("ow_ride_loc_stop_"+id)==="1")return;
if(v.error){s.sfail=!/not open|not your ride|55000|42501/i.test(owShMsg(v.error));if(!s.sfail){s.srv=null;s.sess=null}return}
const z=v.data&&v.data.state,ss=v.data&&v.data.session;if(z==="on"&&ss){s.srv="on";s.sess=ss}else if(z==="on")s.sfail=!0;else if(z==="off")owShOff(id,s);else s.sfail=!0}).finally(()=>{s.startP=null;owShNote(s)});owShNote(s);return s.startP}
/* publish: only while the server has said "on"; single flight; never while a stop is pending. A refusal "sharing is off" flips this phone to Off. */
function owShPub(id,lat,lng,acc){const s=owSh(id),sess=s.sess;if(s.srv!=="on"||!sess||s.busy||s.stopP||owLs("ow_ride_loc_stop_"+id)==="1")return null;s.busy=!0;
const p=Promise.resolve().then(()=>OWS.rpc("ride_share_location",{p_request:id,p_lat:lat,p_lng:lng,p_accuracy:acc==null?null:Math.round(acc),p_session:sess})).then(v=>v||{},er=>({error:er||{}})).then(v=>{
if(v.error){const m=owShMsg(v.error);
if(/sharing is off/i.test(m))owShOff(id,s);
else if(/session is stale/i.test(m)&&s.sess===sess){/* another interval started: drop the old session, ask the server what is current */s.srv=null;s.sess=null;owShNote(s);Promise.resolve().then(()=>owShStart(id,!1))}}
return v}).finally(()=>{s.busy=!1;if(s.inflight===p)s.inflight=null});s.inflight=p;return p}
/* stop: sent at once (never waits for a publish: the server orders them), single flight, failures stay pending and retry here (survives unmount) */
function owShStop(id){const s=owSh(id),k="ow_ride_loc_stop_"+id;owLs(k,"1");owLs("ow_ride_loc_off_"+id,"1");s.srv="off";s.sess=null;s.ep++;if(s.stopP)return s.stopP;s.fail=!1;
s.stopP=(async()=>{try{for(;;){
const x=await Promise.resolve().then(()=>OWS.rpc("ride_share_stop",{p_request:id})).then(v=>v&&v.error?{error:v.error}:{ok:!0},er=>({error:er||{}}));
if(!x.error){owLs(k,null);s.tries=0;s.fail=!1;return}
s.fail=!0;owShNote(s);const n=++s.tries;if(n>12)return;
await new Promise(r=>{s.wake=r;s.timer=setTimeout(r,Math.min(3e4,2e3*n))});s.wake=null}}
finally{s.stopP=null;owShNote(s)}})();owShNote(s);return s.stopP}
function owShRetry(id){const s=owSh(id);s.tries=0;if(s.stopP){clearTimeout(s.timer);s.wake&&s.wake()}else owShStop(id)}
function OwShare({ride:e,other:i,lang:r}){
const id=e.id,drv=e.booked_driver_id||"",okK=OWLOC_OK+":"+drv,offK="ow_ride_loc_off_"+id,stopK="ow_ride_loc_stop_"+id,
elig=e.status==="booked"&&!!e.driver_on_way_at||e.status==="in_progress",
[,rerender]=m.useState(0),bump=()=>rerender(x=>x+1),
okv=!!drv&&owLs(okK)==="1",offv=owLs(offK)==="1",pend=owLs(stopK)==="1",sfail=owSh(id).fail,
[sheet,setSheet]=m.useState(!1),[st,setSt]=m.useState("idle"),[sn,setSn]=m.useState(0),srv=owSh(id).srv,sess=owSh(id).sess,stFail=owSh(id).sfail,
lastSend=m.useRef(0),shown=m.useRef(!1),wasElig=m.useRef(!1);
/* D2c: consent is stored per driver. D2d: the screen only reads shared per-ride state; "not sharing" shows once the stop is confirmed (pend clears), never before. */
m.useEffect(()=>{const s=owSh(id);s.subs.add(bump);window.addEventListener("storage",bump);return()=>{s.subs.delete(bump);window.removeEventListener("storage",bump)}},[id]);
m.useEffect(()=>{lastSend.current=0;shown.current=!1;bump();if(owLs(stopK)==="1")owShRetry(id)},[id,drv]);
m.useEffect(()=>{if(elig&&!okv&&!offv&&!pend&&!shown.current){shown.current=!0;setSheet(!0)}},[elig,okv,offv,pend,id,drv]);
/* D2e: ask the server to start (automatic, never after a Stop); retry quietly if it fails */
m.useEffect(()=>{if(!elig||!okv||offv||pend||owSh(id).srv==="on")return;let alive=!0,tm=0;
owShStart(id,!1).then(()=>{if(alive&&owSh(id).sfail)tm=setTimeout(()=>setSn(x=>x+1),4e3)});
return()=>{alive=!1;clearTimeout(tm)}},[elig,okv,offv,pend,id,drv,sn,srv,sess]);
m.useEffect(()=>{if(!elig||!okv||offv||pend||srv!=="on"||!sess){setSt("idle");return}
let alive=!0;
const stop=owGeoWatch(p=>{const now=Date.now();if(!alive||now-lastSend.current<5e3||document.visibilityState==="hidden")return;
const pr=owShPub(id,p.lat,p.lng,p.acc);if(!pr)return;lastSend.current=now;
pr.then(({error:x})=>{if(!alive)return;if(x){const s=String(x.message||"")+(x.code||"");setSt(/session is stale|sharing is off|not open|55000|not your ride|42501/i.test(s)?"idle":"retry")}else setSt("live")})},
x=>{if(!alive)return;setSt(x&&x.code===1?"denied":"unavail")});
return()=>{alive=!1;stop()}},[elig,okv,offv,pend,id,drv,srv,sess]);
m.useEffect(()=>{if(wasElig.current&&!elig&&okv&&(!offv||owSh(id).srv==="on")){owLs(stopK,"1");bump();owShStop(id)}wasElig.current=elig},[elig]);
if(!elig&&!pend)return null;
function yes(){owLs(okK,"1");owLs(offK,null);setSheet(!1);bump();owShStart(id,!0)}
function no(){owLs(offK,"1");setSheet(!1);bump()}
function stopNow(){owLs(offK,"1");owLs(stopK,"1");setSt("idle");bump();owShStop(id)}
function retryNow(){owShRetry(id)}
function again(){if(pend)return;owLs(offK,null);if(!okv)setSheet(!0);else owShStart(id,!0);bump()}
const msg=pend?(sfail?c(r,"We couldn't stop sharing yet, so {0} can still see your last location. We keep trying.","Aún no pudimos detener el uso compartido, así que {0} todavía puede ver su última ubicación. Seguimos intentando.",[i]):t(r,"Stopping…","Deteniendo…")):offv?t(r,"You're not sharing your location.","No está compartiendo su ubicación."):st==="denied"?t(r,"Location is off for this app. Turn it on in your phone settings to share it.","La ubicación está apagada para esta app. Actívela en los ajustes del teléfono para compartirla."):st==="unavail"?t(r,"We can't read your location right now.","No podemos leer su ubicación en este momento."):st==="retry"||stFail?c(r,"Location isn't reaching {0} right now. We keep trying.","Su ubicación no está llegando a {0} en este momento. Seguimos intentando.",[i]):st==="live"?c(r,"{0} can see where you are.","{0} puede ver dónde está usted.",[i]):okv?t(r,"Sharing your location starts in a moment.","Compartir su ubicación empieza en un momento."):null;
return a.jsxs("div",{className:"space-y-1.5","data-ow":"ride-share","data-state":pend?(sfail?"stop-failed":"stopping"):offv?"off":stFail?"retry":st,children:[
msg&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","aria-live":"polite",children:msg}),
pend&&sfail&&a.jsx("button",{type:"button",onClick:retryNow,"data-ow":"ride-share-stop-retry",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Try again","Intentar de nuevo")}),
elig&&okv&&!offv&&!pend&&st!=="denied"&&a.jsx("button",{type:"button",onClick:stopNow,"data-ow":"ride-share-stop",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Stop sharing","Dejar de compartir")}),
elig&&offv&&!pend&&a.jsx("button",{type:"button",onClick:again,"data-ow":"ride-share-again",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Share my location","Compartir mi ubicación")}),
sheet&&a.jsx(OwShareSheet,{lang:r,rider:i,onYes:yes,onNo:no})]})}

