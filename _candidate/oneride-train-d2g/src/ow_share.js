/*OWCORE-BEGIN*/
/* ---- D2g: location sharing is a VERSIONED STATE MACHINE. The server (ride_location_sharing) numbers every state change (version). Every reply carries
 {state,session,version,session_age_ms}. This phone keeps ONE shared record per ride (localStorage ow_ride_srv_<ride>, read by every tab) and a reply may only
 move it FORWARD (higher version). A Start carries the version it last saw (compare-and-swap): if anything newer happened (a Stop!) the server refuses it and says what is true.
 Stop always wins. A fix is only sent if it was acquired after this session began (session age comes from the server, measured on the phone clock only). ---- */
const OWSH=new Map();
function owSh(id){let s=OWSH.get(id);if(!s){s={drv:"",busy:!1,startP:null,stopP:null,sfail:!1,fail:!1,tries:0,timer:0,wake:null,subs:new Set()};OWSH.set(id,s)}return s}
function owShNote(s){s.subs.forEach(f=>{try{f()}catch{}})}
function owShMsg(er){return String(er&&er.message||"")+" "+String(er&&er.code||"")}
function owShKey(id){return"ow_ride_srv_"+id}
/* the shared record. Another driver (shared phone) never reads this driver's record. */
function owShRd(id,drv){try{const j=JSON.parse(owLs(owShKey(id))||"null");if(j&&Number.isFinite(j.v)&&String(j.drv||"")===String(drv||""))return j}catch{}return{v:0,st:null,sess:null,t0:0,drv:String(drv||"")}}
/* a reply moves the record forward only. Equal or lower version = old news, ignored. t0 = when this session began, in THIS phone's clock (receive time minus the age the server reported). */
function owShAdopt(id,r,tRecv){const s=owSh(id);if(!r||r.version==null||!Number.isFinite(Number(r.version)))return!1;
const v=Number(r.version),cur=owShRd(id,s.drv);if(v<=cur.v)return!1;
const on=r.state==="on"&&!!r.session,age=Number.isFinite(Number(r.session_age_ms))?Math.max(0,Number(r.session_age_ms)):0,rec=JSON.stringify({v,st:on?"on":"off",sess:on?r.session:null,t0:on?tRecv-age:0,drv:String(s.drv||"")});
owLs(owShKey(id),rec);for(let i=0;i<3;i++){const x=owShRd(id,s.drv);if(x.v>=v)break;owLs(owShKey(id),rec)}
try{window.dispatchEvent(new Event("storage"))}catch{}
owShNote(s);return!0}
/* what the screen and the GPS watch may do right now (one answer, from the shared record + this phone's own flags): the session id to publish with, or null */
function owShArmed(id,drv,elig,okKey){if(!elig||owLs(okKey)!=="1"||owLs("ow_ride_loc_off_"+id)==="1"||owLs("ow_ride_loc_stop_"+id)==="1")return null;const r=owShRd(id,drv);return r.st==="on"&&r.sess?r.sess:null}
/* every tap of the driver (Share, Stop) takes the next INTENT number, shared by all tabs of this phone. A Share that had to wait (behind another request) is abandoned if a later tap happened meanwhile:
 the driver's latest tap always wins, locally and on the server (every Share/Stop carries its intent number; the server refuses an older one). */
function owShIntent(id){const n=Math.max((parseInt(owLs("ow_ride_int_"+id)||"0",10)||0)+1,Date.now());owLs("ow_ride_int_"+id,String(n));return n}
function owShLive(id,n){return n==null||owLs("ow_ride_int_"+id)===String(n)}
/* start. force=false is the automatic start; force=true is the driver's own tap (intent n) and carries the version this phone last saw. Single flight per tab. */
function owShStart(id,force,n){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1"||!owShLive(id,n))return Promise.resolve();
if(s.startP)return force?s.startP.then(()=>owShStart(id,!0,n)):s.startP;
return owShStart2(id,force,n)}
function owShStart2(id,force,n){const s=owSh(id);if(owLs("ow_ride_loc_stop_"+id)==="1"||!owShLive(id,n))return Promise.resolve();if(s.startP)return force?s.startP.then(()=>owShStart2(id,!0,n)):s.startP;
if(force&&owShRd(id,s.drv).st==="on")return Promise.resolve();
s.sfail=!1;
s.startP=Promise.resolve().then(()=>OWS.rpc("ride_share_start",{p_request:id,p_force:!!force,p_intent:force?n:null})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(v.error){s.sfail=!/not open|not your ride|55000|42501/i.test(owShMsg(v.error));if(force&&s.sfail&&(s.rtries||0)<4&&owShLive(id,n)){const k=++s.rtries>0?s.rtries:1;clearTimeout(s.rt);s.rt=setTimeout(()=>{owShStart(id,!1,n)},Math.min(8e3,1e3*k))}return}
if(!v.data||v.data.version==null){s.sfail=!0;return}
s.rtries=0;owShAdopt(id,v.data,t)}).finally(()=>{s.startP=null;owShNote(s)});owShNote(s);return s.startP}
/* publish one fix {lat,lng,acc,ts}. Returns null (nothing sent) or a promise of the server's verdict. */
function owShPub(id,p){const s=owSh(id),r=owShRd(id,s.drv);
if(r.st!=="on"||!r.sess||s.busy||s.stopP||owLs("ow_ride_loc_stop_"+id)==="1"||owLs("ow_ride_loc_off_"+id)==="1")return null;
const ts=p&&Number.isFinite(p.ts)?p.ts:null;if(ts==null||ts<r.t0)return null;
s.busy=!0;const sess=r.sess,age=Math.max(0,Math.round(Date.now()-ts));
const pr=Promise.resolve().then(()=>OWS.rpc("ride_share_location",{p_request:id,p_lat:p.lat,p_lng:p.lng,p_accuracy:p.acc==null?null:Math.round(p.acc),p_session:sess,p_age_ms:age})).then(v=>v||{},er=>({error:er||{}})).then(v=>{const t=Date.now();
if(!v.error&&v.data&&v.data.version!=null)owShAdopt(id,v.data,t);return v}).finally(()=>{s.busy=!1});return pr}
/* stop: sent at once, never waits for a publish, always wins on the server, retries here until confirmed (survives unmount).
 A retry is abandoned if the driver tapped Share after the Stop (a newer intent): an old Stop must never undo a newer Share. */
function owShStop(id,n){const s=owSh(id),k="ow_ride_loc_stop_"+id;if(n==null)n=parseInt(owLs("ow_ride_int_"+id)||"0",10)||0;s.stopN=n;owLs(k,"1");owLs("ow_ride_loc_off_"+id,"1");if(s.stopP){owShNote(s);return s.stopP}s.fail=!1;
const alive=()=>owLs("ow_ride_int_"+id)===String(s.stopN)||(parseInt(owLs("ow_ride_int_"+id)||"0",10)||0)<=s.stopN;
s.stopP=(async()=>{try{for(;;){
if(!alive())return;
const sent=s.stopN,x=await Promise.resolve().then(()=>OWS.rpc("ride_share_stop",{p_request:id,p_intent:sent})).then(v=>v&&v.error?{error:v.error}:{ok:!0,d:v&&v.data},er=>({error:er||{}}));
if(!x.error){const t=Date.now();if(x.d&&x.d.version!=null)owShAdopt(id,x.d,t);if(s.stopN!==sent&&alive())continue;if(alive())owLs(k,null);s.tries=0;s.fail=!1;return}
s.fail=!0;owShNote(s);const n2=++s.tries;if(n2>12)return;
await new Promise(r=>{s.wake=r;s.timer=setTimeout(r,Math.min(3e4,2e3*n2))});s.wake=null}}
finally{s.stopP=null;owShNote(s)}})();owShNote(s);return s.stopP}
function owShRetry(id){const s=owSh(id);s.tries=0;if(s.stopP){clearTimeout(s.timer);s.wake&&s.wake()}else owShStop(id)}
/* the driver's taps (the screen calls these; the checker calls the same code) */
function owShUiYes(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const n=owShIntent(id);owLs(okKey,"1");owLs("ow_ride_loc_off_"+id,null);owShStart(id,!0,n);return"started"}
function owShUiNo(id){owLs("ow_ride_loc_off_"+id,"1")}
function owShUiStop(id){if(owLs("ow_ride_loc_stop_"+id)==="1"&&owSh(id).stopP)return;owShStop(id,owShIntent(id))}
function owShUiAgain(id,okKey){if(owLs("ow_ride_loc_stop_"+id)==="1")return"busy";const n=owShIntent(id);owLs("ow_ride_loc_off_"+id,null);if(owLs(okKey)!=="1")return"sheet";owShStart(id,!0,n);return"started"}
/* rider side: a reply older (lower version) than one already applied is ignored; one row per reply, with or without a point */
function owRdAccept(ref,row){const vv=row&&row.version!=null&&Number.isFinite(Number(row.version))?Number(row.version):null;if(vv!=null){if(vv<ref.ver)return!1;ref.ver=vv}return!0}
/*OWCORE-END*/
function OwShare({ride:e,other:i,lang:r}){
const id=e.id,drv=e.booked_driver_id||"",okK=OWLOC_OK+":"+drv,offK="ow_ride_loc_off_"+id,stopK="ow_ride_loc_stop_"+id,
elig=e.status==="booked"&&!!e.driver_on_way_at||e.status==="in_progress",
[,rerender]=m.useState(0),bump=()=>rerender(x=>x+1);
owSh(id).drv=drv;
const okv=!!drv&&owLs(okK)==="1",rec=owShRd(id,drv),srvOff=rec.st==="off",offv=owLs(offK)==="1"||srvOff,pend=owLs(stopK)==="1",sfail=owSh(id).fail,
[sheet,setSheet]=m.useState(!1),[st,setSt]=m.useState("idle"),[sn,setSn]=m.useState(0),stFail=owSh(id).sfail,
sess=owShArmed(id,drv,elig,okK),
lastSend=m.useRef(0),shown=m.useRef(!1),wasElig=m.useRef(!1);
/* the screen only READS the shared record; "not sharing" shows once the stop is confirmed (pend clears), never before. */
m.useEffect(()=>{const s=owSh(id);s.subs.add(bump);window.addEventListener("storage",bump);return()=>{s.subs.delete(bump);window.removeEventListener("storage",bump)}},[id]);
m.useEffect(()=>{lastSend.current=0;shown.current=!1;bump();if(owLs(stopK)==="1")owShRetry(id)},[id,drv]);
m.useEffect(()=>{if(elig&&!okv&&!offv&&!pend&&!shown.current){shown.current=!0;setSheet(!0)}},[elig,okv,offv,pend,id,drv]);
/* automatic start (never after a Stop, never when the record says Off); retry quietly if it fails */
m.useEffect(()=>{if(!elig||!okv||offv||pend||rec.st==="on")return;let alive=!0,tm=0;
owShStart(id,!1).then(()=>{if(alive&&owSh(id).sfail)tm=setTimeout(()=>setSn(x=>x+1),4e3)});
return()=>{alive=!1;clearTimeout(tm)}},[elig,okv,offv,pend,id,drv,sn,rec.st,rec.v]);
/* the GPS watch exists only while the shared record says ON for a session this phone may publish to */
m.useEffect(()=>{if(!sess){setSt("idle");return}
let alive=!0;
const stop=owGeoWatch(p=>{const now=Date.now();if(!alive||now-lastSend.current<5e3||document.visibilityState==="hidden")return;
const pr=owShPub(id,p);if(!pr)return;lastSend.current=now;
pr.then(v=>{if(!alive)return;const x=v.error,d=v.data;if(x){const s=String(x.message||"")+(x.code||"");setSt(/not open|55000|not your ride|42501/i.test(s)?"idle":"retry")}else if(d&&d.accepted)setSt("live");else if(d&&d.reason==="off")setSt("idle")})},
x=>{if(!alive)return;setSt(x&&x.code===1?"denied":"unavail")});
return()=>{alive=!1;stop()}},[sess,id,drv]);
m.useEffect(()=>{if(wasElig.current&&!elig&&okv&&(!offv||rec.st==="on")){owLs(stopK,"1");bump();owShUiStop(id)}wasElig.current=elig},[elig]);
if(!elig&&!pend)return null;
function yes(){setSheet(!1);owShUiYes(id,okK);bump()}
function no(){owShUiNo(id);setSheet(!1);bump()}
function stopNow(){setSt("idle");owShUiStop(id);bump()}
function retryNow(){owShRetry(id)}
function again(){const z=owShUiAgain(id,okK);if(z==="sheet")setSheet(!0);bump()}
const msg=pend?(sfail?c(r,"We couldn't stop sharing yet, so {0} can still see your last location. We keep trying.","Aún no pudimos detener el uso compartido, así que {0} todavía puede ver su última ubicación. Seguimos intentando.",[i]):t(r,"Stopping…","Deteniendo…")):offv?t(r,"You're not sharing your location.","No está compartiendo su ubicación."):st==="denied"?t(r,"Location is off for this app. Turn it on in your phone settings to share it.","La ubicación está apagada para esta app. Actívela en los ajustes del teléfono para compartirla."):st==="unavail"?t(r,"We can't read your location right now.","No podemos leer su ubicación en este momento."):st==="retry"||stFail?c(r,"Location isn't reaching {0} right now. We keep trying.","Su ubicación no está llegando a {0} en este momento. Seguimos intentando.",[i]):st==="live"?c(r,"{0} can see where you are.","{0} puede ver dónde está usted.",[i]):okv?t(r,"Sharing your location starts in a moment.","Compartir su ubicación empieza en un momento."):null;
return a.jsxs("div",{className:"space-y-1.5","data-ow":"ride-share","data-state":pend?(sfail?"stop-failed":"stopping"):offv?"off":stFail?"retry":st,children:[
msg&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","aria-live":"polite",children:msg}),
pend&&sfail&&a.jsx("button",{type:"button",onClick:retryNow,"data-ow":"ride-share-stop-retry",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Try again","Intentar de nuevo")}),
elig&&okv&&!offv&&!pend&&st!=="denied"&&a.jsx("button",{type:"button",onClick:stopNow,"data-ow":"ride-share-stop",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Stop sharing","Dejar de compartir")}),
elig&&offv&&!pend&&a.jsx("button",{type:"button",onClick:again,"data-ow":"ride-share-again",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Share my location","Compartir mi ubicación")}),
sheet&&a.jsx(OwShareSheet,{lang:r,rider:i,onYes:yes,onNo:no})]})}
