const OWQ_T=[["I'll be right there","Ya voy para allá"],["I'm here waiting on you","Estoy aquí esperando"],["I can't see you","No logro verle"]];
function owFindPair(me,to){
return OWS.from("conversations").select("id,participant_ids,last_message_at").contains("participant_ids",[me,to]).order("last_message_at",{ascending:!1,nullsFirst:!1}).limit(5).then(({data:d,error:x})=>{if(x)throw x;const c=(d||[]).find(z=>(z.participant_ids||[]).length===2);return c?c.id:null})}
function OwQuick({ride:e,isRider:o,other:i,lang:r,onChanged:ch0}){
const me=o?e.rider_id:e.booked_driver_id,to=o?e.booked_driver_id:e.rider_id,
[conv,setConv]=m.useState(null),[sent,setSent]=m.useState(null),[err,setErr]=m.useState(null),[busy,setBusy]=m.useState(!1),[last,setLast]=m.useState(null),[tick,setTick]=m.useState(()=>Date.now()),
lock=m.useRef(!1),chRef=m.useRef(ch0),sentT=m.useRef(null),pairP=m.useRef(null),top=m.useRef(0),seen=m.useRef(new Set());
chRef.current=ch0;
const findPair=()=>{if(!pairP.current){const p=owFindPair(me,to).then(v=>{if(!v&&pairP.current===p)pairP.current=null;return v},x=>{if(pairP.current===p)pairP.current=null;throw x});pairP.current=p}return pairP.current};
m.useEffect(()=>{const q=setInterval(()=>setTick(Date.now()),3e4);return()=>clearInterval(q)},[]);
m.useEffect(()=>()=>{if(sentT.current)clearTimeout(sentT.current)},[]);
m.useEffect(()=>{if(!me||!to||me===to)return;let dead=!1;
top.current=0;seen.current=new Set();pairP.current=null;setLast(null);setConv(null);
const ts=n=>{const v=Date.parse(n&&n.created_at);return Number.isFinite(v)?v:null},
key=n=>n&&n.id!=null?"i"+n.id:"c"+(n&&n.conversation_id)+"|"+(n&&n.created_at)+"|"+(n&&n.content),
mine=(n,pc)=>!!(n&&pc&&n.conversation_id===pc&&n.sender_id===to&&n.sender_id!==me&&!n.deleted_at&&(n.metadata||{}).ride_request_id===e.id),
accept=(n,live)=>{const k=key(n);if(seen.current.has(k))return!1;seen.current.add(k);const tt=ts(n)??(live?Date.now():0);if(tt<top.current)return!1;top.current=Math.max(top.current,tt);setLast(String(n.content||"").split("\n")[0]);setConv(n.conversation_id);return!0};
const pcP=findPair().catch(()=>null);
pcP.then(pc=>{if(dead||!pc)return;setConv(c=>c||pc);
OWS.from("messages").select("id,content,conversation_id,sender_id,created_at,metadata,deleted_at").eq("conversation_id",pc).eq("sender_id",to).contains("metadata",{ride_request_id:e.id}).is("deleted_at",null).order("created_at",{ascending:!1}).limit(1).then(({data:d})=>{if(dead||!d||!d[0]||!mine(d[0],pc))return;accept(d[0],!1)},()=>{})});
let ch=null;
try{ch=OWS.channel("owride-"+e.id+"-"+Math.random().toString(36).slice(2,8)).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},p=>{const n=p&&p.new;if(!n||n.sender_id===me)return;
pcP.then(pc=>{if(dead||!mine(n,pc))return;if(!accept(n,!0))return;try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch{}try{chRef.current&&chRef.current()}catch{}})}).subscribe()}catch{}
return()=>{dead=!0;try{ch&&OWS.removeChannel(ch)}catch{}}},[e.id,me,to]);
if(!me||!to||me===to||e.status!=="booked"&&e.status!=="in_progress")return null;
async function send(k){if(lock.current)return;lock.current=!0;setBusy(!0);setErr(null);
try{const c0=conv||await findPair();if(!c0){setErr(t(r,"Open Messages to start the chat, then try again.","Abra Mensajes para iniciar el chat y vuelva a intentar."));return}
setConv(c0);const x=OWQ_T[k][r==="en"?0:1],res=await OWSEND(c0,me,x+"\nhttps://app.oneworldlabs.ai/rides/r/"+e.id,{metadata:{ride_request_id:e.id,event:"quick_reply"}});
if(res&&res.error)throw new Error(res.error);
setSent(k);if(sentT.current)clearTimeout(sentT.current);sentT.current=setTimeout(()=>{sentT.current=null;setSent(null)},4e3)}
catch{setErr(t(r,"Couldn't send. Check your connection and try again.","No se pudo enviar. Revise su conexión e intente de nuevo."))}
finally{setTimeout(()=>{lock.current=!1;setBusy(!1)},1500)}}
const pk=e.pickup||{},q=encodeURIComponent(pk.lat!=null&&pk.lng!=null?pk.lat+","+pk.lng:pk.label||""),
mins=e.driver_on_way_at&&!e.driver_arrived_at?Math.max(0,Math.round((tick-new Date(e.driver_on_way_at).getTime())/6e4)):null;
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-quick",children:[
mins!=null&&a.jsx("p",{className:"text-[12.5px] opacity-60","aria-live":"polite","data-ow":"ride-left-line",children:o?c(r,"{0} left {1} min ago.","{0} salió hace {1} min.",[i,String(mins)]):c(r,"You left {0} min ago.","Usted salió hace {0} min.",[String(mins)])}),
last&&a.jsx("p",{className:"rounded-xl bg-ink/[0.04] px-3 py-2 text-[13px] font-semibold dark:bg-white/[0.06]","aria-live":"polite","data-ow":"ride-last-msg",children:i+": "+last}),
a.jsx("p",{className:"text-[12.5px] font-bold opacity-70",children:t(r,"Quick message","Mensaje rápido")}),
a.jsx("div",{className:"flex flex-wrap gap-2",children:OWQ_T.map((z,k)=>a.jsx("button",{type:"button",disabled:busy,onClick:()=>void send(k),className:"ow-tap ow-edge min-h-[44px] rounded-xl border px-3 py-2 text-[13.5px] font-semibold disabled:opacity-50",children:sent===k?t(r,"Sent ✓","Enviado ✓"):z[r==="en"?0:1]},k))}),
err&&a.jsx("p",{role:"alert",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300",children:err}),
a.jsxs("div",{className:"flex flex-wrap gap-3 text-[13px] font-bold",children:[
a.jsx(ae,{to:oe("oneride",conv?"/messages/"+conv:"/messages"),className:"ow-tap min-h-[44px] inline-flex items-center underline",children:t(r,"Open messages","Abrir mensajes")}),
q&&a.jsx("a",{href:"https://www.google.com/maps/search/?api=1&query="+q,target:"_blank",rel:"noopener noreferrer",className:"ow-tap min-h-[44px] inline-flex items-center underline",children:t(r,"Open pickup in Maps","Abrir recogida en Mapas")})]})]})}

/* ---- D2b: geolocation helpers (Capacitor plugin if the native shell registers one, else the browser) ---- */
function owNativeGeo(){try{const g=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Geolocation;return g&&typeof g.watchPosition==="function"?g:null}catch{return null}}
function owPt(p){return p&&p.coords&&Number.isFinite(p.coords.latitude)&&Number.isFinite(p.coords.longitude)?{lat:p.coords.latitude,lng:p.coords.longitude,acc:Number.isFinite(p.coords.accuracy)?p.coords.accuracy:null}:null}
function owGeoOnce(ms){return new Promise(res=>{let done=!1;const fin=v=>{if(!done){done=!0;clearTimeout(to);res(v)}},to=setTimeout(()=>fin(null),ms+500);
try{const n=owNativeGeo();
if(n&&typeof n.getCurrentPosition==="function"){n.getCurrentPosition({enableHighAccuracy:!0,timeout:ms}).then(p=>fin(owPt(p)),()=>fin(null));return}
if(!navigator.geolocation){fin(null);return}
navigator.geolocation.getCurrentPosition(p=>fin(owPt(p)),()=>fin(null),{enableHighAccuracy:!0,timeout:ms,maximumAge:10000})}catch{fin(null)}})}
function owGeoWatch(onPos,onErr){let stopped=!1,id=null;const n=owNativeGeo();
if(n){try{n.watchPosition({enableHighAccuracy:!0,timeout:2e4,maximumAge:4e3},(p,e)=>{if(stopped)return;const v=owPt(p);if(e||!v){onErr&&onErr(e||{code:2});return}onPos(v)}).then(v=>{if(stopped){try{n.clearWatch({id:v})}catch{}}else id=v},e=>onErr&&onErr(e||{code:2}))}catch(e){onErr&&onErr({code:2})}
return()=>{stopped=!0;if(id!=null){try{n.clearWatch({id})}catch{}}}}
if(!navigator.geolocation){onErr&&onErr({code:2});return()=>{}}
let w=null;try{w=navigator.geolocation.watchPosition(p=>{if(stopped)return;const v=owPt(p);v&&onPos(v)},e=>{if(!stopped)onErr&&onErr(e)},{enableHighAccuracy:!0,timeout:2e4,maximumAge:4e3})}catch{onErr&&onErr({code:2})}
return()=>{stopped=!0;try{w!=null&&navigator.geolocation.clearWatch(w)}catch{}}}
const OWLOC_OK="ow_ride_loc_ok_v1";
function owLs(k,v){try{if(v===void 0)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}return null}

/* ---- D2b: driver shares location while On the way / Arrived / In progress ---- */
function OwShareSheet({lang:r,rider:i,onYes:y,onNo:n}){
const ref=me(!0,n);
return he.createPortal(a.jsx("div",{ref,tabIndex:-1,"data-ow":"ride-share-sheet",className:"fixed inset-0 z-[1000] flex items-end justify-center p-4 sm:items-center",style:{background:"rgba(11,15,26,.42)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)"},onClick:n,role:"dialog","aria-modal":"true","aria-labelledby":"ow-share-title",children:a.jsxs("div",{onClick:d=>d.stopPropagation(),className:"w-full max-w-sm rounded-3xl border border-white/40 p-5 dark:border-white/[0.12]",style:{background:"var(--overlay-bg)",boxShadow:"var(--frostedge), var(--glass-shadow)"},children:[
a.jsx("p",{id:"ow-share-title",className:"text-[16px] font-extrabold",children:c(r,"Share your location with {0}?","¿Compartir su ubicación con {0}?",[i])}),
a.jsx("p",{className:"mt-2 text-[14px] leading-snug opacity-75",children:c(r,"While you're on the way, {0} sees a dot for your car on a map and how many minutes away you are.","Mientras va en camino, {0} ve un punto con su carro en un mapa y cuántos minutos le faltan.",[i])}),
a.jsx("p",{className:"mt-2 text-[13.5px] leading-snug opacity-75",children:t(r,"We only share it from On the way until the ride ends or is cancelled, then we delete it. You can stop any time.","Solo se comparte desde En camino hasta que el viaje termine o se cancele, y luego se borra. Puede detenerlo cuando quiera.")}),
a.jsx("button",{type:"button",onClick:y,"data-ow":"ride-share-yes",className:"btn-primary mt-4 w-full",children:t(r,"Share my location","Compartir mi ubicación")}),
a.jsx("button",{type:"button",onClick:n,"data-ow":"ride-share-no",className:"ow-tap mt-2 min-h-[44px] w-full text-[14px] font-bold underline underline-offset-4",children:t(r,"Not now","Ahora no")})]})}),document.body)}
function OwShare({ride:e,other:i,lang:r}){
const id=e.id,elig=e.status==="booked"&&!!e.driver_on_way_at||e.status==="in_progress",
[ok,setOk]=m.useState(()=>owLs(OWLOC_OK)==="1"),[off,setOff]=m.useState(()=>owLs("ow_ride_loc_off_"+id)==="1"),
[sheet,setSheet]=m.useState(!1),[st,setSt]=m.useState("idle"),lastSend=m.useRef(0),sending=m.useRef(!1),shown=m.useRef(!1);
m.useEffect(()=>{setOff(owLs("ow_ride_loc_off_"+id)==="1");lastSend.current=0;shown.current=!1},[id]);
m.useEffect(()=>{if(elig&&!ok&&!off&&!shown.current){shown.current=!0;setSheet(!0)}},[elig,ok,off]);
m.useEffect(()=>{if(!elig||!ok||off){setSt("idle");return}
let alive=!0;
const stop=owGeoWatch(p=>{const now=Date.now();if(!alive||sending.current||now-lastSend.current<5e3||document.visibilityState==="hidden")return;lastSend.current=now;sending.current=!0;
Promise.resolve(OWS.rpc("ride_share_location",{p_request:id,p_lat:p.lat,p_lng:p.lng,p_accuracy:p.acc==null?null:Math.round(p.acc)})).then(({error:x})=>{if(!alive)return;if(x){const s=String(x.message||"")+(x.code||"");setSt(/not open|55000|not your ride|42501/i.test(s)?"idle":"retry")}else setSt("live")},()=>{alive&&setSt("retry")}).finally(()=>{sending.current=!1})},
x=>{if(!alive)return;setSt(x&&x.code===1?"denied":"unavail")});
return()=>{alive=!1;stop()}},[elig,ok,off,id]);
const wasElig=m.useRef(!1);m.useEffect(()=>{wasElig.current&&!elig&&ok&&Promise.resolve(OWS.rpc("ride_share_stop",{p_request:id})).catch(()=>{});wasElig.current=elig},[elig]);
if(!elig)return null;
function yes(){owLs(OWLOC_OK,"1");owLs("ow_ride_loc_off_"+id,null);setOk(!0);setOff(!1);setSheet(!1)}
function no(){owLs("ow_ride_loc_off_"+id,"1");setOff(!0);setSheet(!1)}
function stopNow(){owLs("ow_ride_loc_off_"+id,"1");setOff(!0);setSt("idle");Promise.resolve(OWS.rpc("ride_share_stop",{p_request:id})).catch(()=>{})}
function again(){owLs("ow_ride_loc_off_"+id,null);setOff(!1);if(!ok)setSheet(!0)}
const msg=off?t(r,"You're not sharing your location.","No está compartiendo su ubicación."):st==="denied"?t(r,"Location is off for this app. Turn it on in your phone settings to share it.","La ubicación está apagada para esta app. Actívela en los ajustes del teléfono para compartirla."):st==="unavail"?t(r,"We can't read your location right now.","No podemos leer su ubicación en este momento."):st==="retry"?c(r,"Location isn't reaching {0} right now. We keep trying.","Su ubicación no está llegando a {0} en este momento. Seguimos intentando.",[i]):st==="live"?c(r,"{0} can see where you are.","{0} puede ver dónde está usted.",[i]):ok?t(r,"Sharing your location starts in a moment.","Compartir su ubicación empieza en un momento."):null;
return a.jsxs("div",{className:"space-y-1.5","data-ow":"ride-share","data-state":off?"off":st,children:[
msg&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","aria-live":"polite",children:msg}),
(ok||sheet)&&!off&&st!=="denied"&&a.jsx("button",{type:"button",onClick:stopNow,"data-ow":"ride-share-stop",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Stop sharing","Dejar de compartir")}),
off&&a.jsx("button",{type:"button",onClick:again,"data-ow":"ride-share-again",className:"ow-tap min-h-[44px] text-[13px] font-bold underline underline-offset-4",children:t(r,"Share my location","Compartir mi ubicación")}),
sheet&&a.jsx(OwShareSheet,{lang:r,rider:i,onYes:yes,onNo:no})]})}

/* ---- D2b: driver starts the ride (server checks 300 m from pickup, or records an override) ---- */
function OwStart({ride:e,other:i,lang:r,onChanged:ch}){
const [busy,setBusy]=m.useState(!1),[msg,setMsg]=m.useState(null),[far,setFar]=m.useState(null),lock=m.useRef(!1);
async function go(override){if(lock.current)return;lock.current=!0;setBusy(!0);setMsg(null);
try{const pos=await owGeoOnce(1e4);
const{error:x}=await OWS.rpc("ride_start",{p_request:e.id,p_lat:pos?pos.lat:null,p_lng:pos?pos.lng:null,p_override:!!override});
if(x)throw x;setFar(null);ch&&ch()}
catch(x){const s=String(x&&x.message||"");
if(/too far from pickup/i.test(s)){const mm=/\((\d+)\)/.exec(s);setFar({m:mm?+mm[1]:null})}
else if(/arrived first/i.test(s))setMsg(t(r,"Tap Arrived first.","Toque Llegué primero."));
else if(/not paid/i.test(s))setMsg(t(r,"The rider hasn't paid yet.","El pasajero aún no ha pagado."));
else if(/not booked/i.test(s)){setMsg(t(r,"This ride is no longer booked.","Este viaje ya no está reservado."));ch&&ch()}
else setMsg(t(r,"Couldn't start the ride. Check your connection and try again.","No se pudo iniciar el viaje. Revise su conexión e intente de nuevo."))}
finally{setTimeout(()=>{lock.current=!1;setBusy(!1)},800)}}
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-start",children:[
!far&&a.jsx("button",{type:"button",disabled:busy,onClick:()=>void go(!1),"data-ow":"ride-start-btn",className:"btn-primary min-h-[44px] w-full disabled:opacity-50",children:busy?t(r,"Checking where you are…","Revisando dónde está…"):t(r,"Start ride","Iniciar viaje")}),
far&&a.jsxs("div",{role:"alertdialog","data-ow":"ride-start-far",className:"rounded-2xl border-2 border-amber-500/60 bg-amber-500/10 p-3 space-y-2",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:far.m!=null?c(r,"You're {0} m from the pickup point. Start anyway?","Está a {0} m del punto de recogida. ¿Iniciar de todos modos?",[String(far.m)]):t(r,"We couldn't read your location. Start anyway?","No pudimos leer su ubicación. ¿Iniciar de todos modos?")}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(r,"We record that you started the ride away from the pickup point.","Queda registrado que inició el viaje lejos del punto de recogida.")}),
a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
a.jsx("button",{type:"button",disabled:busy,onClick:()=>setFar(null),"data-ow":"ride-start-no",className:"ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",children:t(r,"Not yet","Todavía no")}),
a.jsx("button",{type:"button",disabled:busy,onClick:()=>void go(!0),"data-ow":"ride-start-yes",className:"btn-primary min-h-[44px] disabled:opacity-50",children:t(r,"Start anyway","Iniciar igual")})]})]}),
msg&&a.jsx("p",{role:"alert",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300",children:msg})]})}

/* ---- D2b: rider sees the driver's dot and minutes away ---- */
const OWMAP_DARK=[{elementType:"geometry",stylers:[{color:"#141a2a"}]},{elementType:"labels.text.fill",stylers:[{color:"#9aa3b5"}]},{elementType:"labels.text.stroke",stylers:[{color:"#0b0f1a"}]},{featureType:"road",elementType:"geometry",stylers:[{color:"#2a3245"}]},{featureType:"water",elementType:"geometry",stylers:[{color:"#0e1424"}]},{featureType:"poi",elementType:"labels",stylers:[{visibility:"off"}]}];
const OWMAP_LIGHT=[{featureType:"poi",elementType:"labels",stylers:[{visibility:"off"}]},{featureType:"transit",elementType:"labels.icon",stylers:[{visibility:"off"}]}];
function OwLiveMap({ride:e,other:i,lang:r}){
const show=e.status==="booked"&&!!e.driver_on_way_at,arrived=!!e.driver_arrived_at,
[loc,setLoc]=m.useState(null),[now,setNow]=m.useState(()=>Date.now()),[etaD,setEtaD]=m.useState(null),[mapOk,setMapOk]=m.useState(!0),
box=m.useRef(null),mp=m.useRef(null),seq=m.useRef(0),dir=m.useRef({t:0,k:""}),dark=OWTH().theme==="dark",
pk=e.pickup||{},pLat=typeof pk.lat==="number"?pk.lat:null,pLng=typeof pk.lng==="number"?pk.lng:null;
m.useEffect(()=>{if(!show){setLoc(null);return}
let dead=!1;const tick=()=>{if(document.visibilityState==="hidden")return;const my=++seq.current;
Promise.resolve(OWS.rpc("ride_driver_location_get",{p_request:e.id})).then(({data:d,error:x})=>{if(dead||my!==seq.current||x)return;const row=Array.isArray(d)?d[0]:d;setLoc(row&&Number.isFinite(row.lat)&&Number.isFinite(row.lng)?row:null);setNow(Date.now())},()=>{})};
tick();const iv=setInterval(tick,6e3),vis=()=>{document.visibilityState==="visible"&&tick()};document.addEventListener("visibilitychange",vis);
return()=>{dead=!0;clearInterval(iv);document.removeEventListener("visibilitychange",vis)}},[show,e.id]);
const ageS=loc&&loc.updated_at?Math.max(0,(now-Date.parse(loc.updated_at))/1e3):null,stale=ageS!=null&&ageS>90,
lat=loc?loc.lat:null,lng=loc?loc.lng:null;
m.useEffect(()=>{if(!show||arrived||lat==null||pLat==null||stale)return;const k=lat.toFixed(4)+","+lng.toFixed(4),n=Date.now();if(dir.current.k===k||n-dir.current.t<45e3)return;dir.current={t:n,k};let dead=!1;
OWMAPS().then(g=>new g.maps.DirectionsService().route({origin:{lat,lng},destination:{lat:pLat,lng:pLng},travelMode:g.maps.TravelMode.DRIVING,drivingOptions:{departureTime:new Date(Date.now()+6e4),trafficModel:"bestguess"}})).then(res=>{const l=res&&res.routes&&res.routes[0]&&res.routes[0].legs&&res.routes[0].legs[0],s=l&&(l.duration_in_traffic||l.duration);if(!dead&&s&&Number.isFinite(s.value))setEtaD(Math.max(1,Math.round(s.value/60)))}).catch(()=>{});
return()=>{dead=!0}},[show,arrived,lat,lng,stale,pLat,pLng]);
m.useEffect(()=>{if(!show||lat==null||!box.current)return;let dead=!1;
OWMAPS().then(g=>{if(dead||!box.current)return;let s=mp.current;
if(!s||s.el!==box.current){const map=new g.maps.Map(box.current,{disableDefaultUI:!0,gestureHandling:"cooperative",clickableIcons:!1,styles:dark?OWMAP_DARK:OWMAP_LIGHT,backgroundColor:dark?"#141a2a":"#f2f2f0"});
s=mp.current={el:box.current,map,car:new g.maps.Marker({map,position:{lat,lng},icon:{path:g.maps.SymbolPath.CIRCLE,scale:9,fillColor:"#0ea5a4",fillOpacity:1,strokeColor:"#ffffff",strokeWeight:3},title:i}),pick:pLat!=null?new g.maps.Marker({map,position:{lat:pLat,lng:pLng}}):null,fit:!1}}
s.car.setPosition({lat,lng});s.map.setOptions({styles:dark?OWMAP_DARK:OWMAP_LIGHT,backgroundColor:dark?"#141a2a":"#f2f2f0"});
const b=new g.maps.LatLngBounds();b.extend({lat,lng});pLat!=null&&b.extend({lat:pLat,lng:pLng});
const vb=s.map.getBounds&&s.map.getBounds();if(!s.fit||vb&&!vb.contains({lat,lng})){s.map.fitBounds(b,48);s.fit=!0}}).catch(()=>{!dead&&setMapOk(!1)});
return()=>{dead=!0}},[show,lat,lng,pLat,pLng,dark,i]);
m.useEffect(()=>()=>{mp.current=null},[]);
if(!show)return null;
const eta=loc&&!arrived&&!stale?etaD??(Number.isFinite(loc.eta_min)?loc.eta_min:null):null,
line=arrived?c(r,"{0} has arrived.","{0} llegó.",[i]):!loc?c(r,"{0} is on the way. The map shows up once their location is shared.","{0} va en camino. El mapa aparece cuando comparta su ubicación.",[i]):stale?c(r,"{0}'s location was last updated {1} min ago.","La ubicación de {0} se actualizó hace {1} min.",[i,String(Math.max(1,Math.round(ageS/60)))]):eta!=null?c(r,"{0} is {1} min away.","{0} está a {1} min.",[i,String(eta)]):c(r,"{0} is on the way.","{0} va en camino.",[i]);
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-live",children:[
loc&&mapOk&&a.jsx("div",{ref:box,"data-ow":"ride-live-map","aria-label":t(r,"Map with your driver","Mapa con su conductor"),className:"h-44 w-full overflow-hidden rounded-2xl bg-ink/[0.05] dark:bg-white/[0.06]"}),
a.jsx("p",{className:"text-[14px] font-bold","aria-live":"polite","data-ow":"ride-live-line",children:line})]})}
