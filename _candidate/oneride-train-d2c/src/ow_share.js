function OwShare({ride:e,other:i,lang:r}){
const id=e.id,drv=e.booked_driver_id||"",okK=OWLOC_OK+":"+drv,offK="ow_ride_loc_off_"+id,stopK="ow_ride_loc_stop_"+id,
elig=e.status==="booked"&&!!e.driver_on_way_at||e.status==="in_progress",
[,rerender]=m.useState(0),bump=()=>rerender(x=>x+1),
okv=!!drv&&owLs(okK)==="1",offv=owLs(offK)==="1",pend=owLs(stopK)==="1",
[sheet,setSheet]=m.useState(!1),[st,setSt]=m.useState("idle"),[sfail,setSfail]=m.useState(!1),
lastSend=m.useRef(0),sending=m.useRef(!1),shown=m.useRef(!1),inflight=m.useRef(null),stopBusy=m.useRef(!1),stopTimer=m.useRef(0),stopTry=m.useRef(0),alive0=m.useRef(!0),wasElig=m.useRef(!1);
/* D2c: consent is stored per driver (a different driver in the same browser is asked again). A stop that fails stays pending and is retried: the screen never says "off" while the server still holds the location. */
async function stopServer(rid){if(stopBusy.current)return;stopBusy.current=!0;
try{try{await inflight.current}catch{}
const x=await Promise.resolve(OWS.rpc("ride_share_stop",{p_request:rid})).then(v=>v&&v.error?{error:v.error}:{ok:!0},er=>({error:er||{}}));
if(x.error){owLs("ow_ride_loc_stop_"+rid,"1");if(alive0.current){setSfail(!0);bump()}
const n=++stopTry.current;if(n<=12&&alive0.current){clearTimeout(stopTimer.current);stopTimer.current=setTimeout(()=>{stopBusy.current=!1;stopServer(rid)},Math.min(3e4,2e3*n))}else stopBusy.current=!1;return}
owLs("ow_ride_loc_stop_"+rid,null);stopTry.current=0;stopBusy.current=!1;if(alive0.current){setSfail(!1);bump()}}
catch{stopBusy.current=!1}}
const stopRef=m.useRef(stopServer);stopRef.current=stopServer;
m.useEffect(()=>{alive0.current=!0;return()=>{alive0.current=!1;clearTimeout(stopTimer.current)}},[]);
m.useEffect(()=>{lastSend.current=0;shown.current=!1;stopTry.current=0;setSfail(!1);bump();if(owLs(stopK)==="1"){stopBusy.current=!1;stopRef.current(id)}},[id,drv]);
m.useEffect(()=>{if(elig&&!okv&&!offv&&!pend&&!shown.current){shown.current=!0;setSheet(!0)}},[elig,okv,offv,pend,id,drv]);
m.useEffect(()=>{if(!elig||!okv||offv||pend){setSt("idle");return}
let alive=!0;
const stop=owGeoWatch(p=>{const now=Date.now();if(!alive||sending.current||now-lastSend.current<5e3||document.visibilityState==="hidden")return;lastSend.current=now;sending.current=!0;
const pr=Promise.resolve(OWS.rpc("ride_share_location",{p_request:id,p_lat:p.lat,p_lng:p.lng,p_accuracy:p.acc==null?null:Math.round(p.acc)})).then(({error:x})=>{if(!alive)return;if(x){const s=String(x.message||"")+(x.code||"");setSt(/not open|55000|not your ride|42501/i.test(s)?"idle":"retry")}else setSt("live")},()=>{alive&&setSt("retry")}).finally(()=>{sending.current=!1});inflight.current=pr},
x=>{if(!alive)return;setSt(x&&x.code===1?"denied":"unavail")});
return()=>{alive=!1;stop()}},[elig,okv,offv,pend,id,drv]);
m.useEffect(()=>{if(wasElig.current&&!elig&&okv&&!offv){owLs(stopK,"1");bump();stopRef.current(id)}wasElig.current=elig},[elig]);
if(!elig&&!pend)return null;
function yes(){owLs(okK,"1");owLs(offK,null);setSheet(!1);bump()}
function no(){owLs(offK,"1");setSheet(!1);bump()}
function stopNow(){owLs(offK,"1");owLs(stopK,"1");setSt("idle");stopTry.current=0;stopBusy.current=!1;bump();stopRef.current(id)}
function retryNow(){clearTimeout(stopTimer.current);stopTry.current=0;stopBusy.current=!1;stopRef.current(id)}
function again(){if(pend)return;owLs(offK,null);if(!okv)setSheet(!0);bump()}
const msg=pend?(sfail?c(r,"We couldn't stop sharing yet, so {0} can still see your last location. We keep trying.","Aún no pudimos detener el uso compartido, así que {0} todavía puede ver su última ubicación. Seguimos intentando.",[i]):t(r,"Stopping…","Deteniendo…")):offv?t(r,"You're not sharing your location.","No está compartiendo su ubicación."):st==="denied"?t(r,"Location is off for this app. Turn it on in your phone settings to share it.","La ubicación está apagada para esta app. Actívela en los ajustes del teléfono para compartirla."):st==="unavail"?t(r,"We can't read your location right now.","No podemos leer su ubicación en este momento."):st==="retry"?c(r,"Location isn't reaching {0} right now. We keep trying.","Su ubicación no está llegando a {0} en este momento. Seguimos intentando.",[i]):st==="live"?c(r,"{0} can see where you are.","{0} puede ver dónde está usted.",[i]):okv?t(r,"Sharing your location starts in a moment.","Compartir su ubicación empieza en un momento."):null;
return a.jsxs("div",{className:"space-y-1.5","data-ow":"ride-share","data-state":pend?(sfail?"stop-failed":"stopping"):offv?"off":st,children:[
msg&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","aria-live":"polite",children:msg}),
pend&&sfail&&a.jsx("button",{type:"button",onClick:retryNow,"data-ow":"ride-share-stop-retry",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Try again","Intentar de nuevo")}),
elig&&okv&&!offv&&!pend&&st!=="denied"&&a.jsx("button",{type:"button",onClick:stopNow,"data-ow":"ride-share-stop",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Stop sharing","Dejar de compartir")}),
elig&&offv&&!pend&&a.jsx("button",{type:"button",onClick:again,"data-ow":"ride-share-again",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Share my location","Compartir mi ubicación")}),
sheet&&a.jsx(OwShareSheet,{lang:r,rider:i,onYes:yes,onNo:no})]})}

