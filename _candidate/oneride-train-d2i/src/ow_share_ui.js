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
