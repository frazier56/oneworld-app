/* ---- D3: hand-off to Waze / Google Maps, live map to the drop-off, Share trip ---- */
const OWSITE="https://app.oneworldlabs.ai";
/* one cutoff rule for signed-in and public: dim after 90 s, remove after 5 min (public page: trip_page.js GONE_S; server: ride_trip_public 5 min) */
const OW_STALE_S=90,OW_GONE_S=300;
/* D2j: ages are the server's age at receipt + monotonic time since; the phone wall clock is never compared with a server time (Max hold D3e) */
function OWMONO(){try{if(typeof performance!=="undefined"&&performance&&typeof performance.now==="function")return performance.now()}catch{}return Date.now()}
function owNavPt(p){if(!p||typeof p!=="object")return null;const label=typeof p.label==="string"?p.label.trim().slice(0,200):"",
has=p.lat!=null&&p.lng!=null&&p.lat!==""&&p.lng!=="",lat=has?Number(p.lat):NaN,lng=has?Number(p.lng):NaN,
ok=has&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180&&!(lat===0&&lng===0);
return ok?{lat,lng,label}:label?{lat:null,lng:null,label}:null}
function owNavUrls(pt){const has=pt.lat!=null,ll=has?pt.lat.toFixed(6)+","+pt.lng.toFixed(6):"",q=encodeURIComponent(pt.label||"");
return{wazeApp:has?"waze://?ll="+ll+"&navigate=yes":"waze://?q="+q+"&navigate=yes",
wazeWeb:has?"https://waze.com/ul?ll="+ll+"&navigate=yes":"https://waze.com/ul?q="+q+"&navigate=yes",
maps:"https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+(has?ll:q)}}
function owGo(u,sys){let w=null;try{w=window.open(u,sys?"_system":"_blank")}catch{}
if(w){try{w.opener=null}catch{}return!0}
if(sys)return!1;try{window.location.assign(u);return!0}catch{return!1}}
/* iPhone Safari + desktop: the https link (opens the Waze app if it is installed, else the Waze page).
   Capacitor / Android WebView: the same https link through the system opener, never a custom scheme inside the app view.
   Android Chrome: waze:// first, and the https link if the app did not take over within 1.6 s. */
function owNavOpen(kind,pt){if(!pt)return!1;const u=owNavUrls(pt);if(kind==="maps")return owGo(u.maps,!1)||!1;
const ua=String(navigator.userAgent||""),native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())||/;\s*wv\)/i.test(ua);
if(native)return owGo(u.wazeWeb,!0);
if(/Android/i.test(ua)){let left=!1;const hide=()=>{if(document.visibilityState==="hidden")left=!0};document.addEventListener("visibilitychange",hide);
setTimeout(()=>{document.removeEventListener("visibilitychange",hide);if(!left&&document.visibilityState==="visible")owGo(u.wazeWeb,!1)},1600);
try{window.location.assign(u.wazeApp);return!0}catch{document.removeEventListener("visibilitychange",hide);return owGo(u.wazeWeb,!1)}}
return owGo(u.wazeWeb,!1)}
function owNavAuto(ride){const key="ow_nav_auto_"+ride.id;try{if(localStorage.getItem(key))return!1;localStorage.setItem(key,String(Date.now()))}catch{}
const pt=owNavPt(ride.dropoff);if(!pt)return!1;const ok=owNavOpen("waze",pt);
try{sessionStorage.setItem("ow_nav_note_"+ride.id,String(Date.now()));window.dispatchEvent(new Event("ow-nav-note"))}catch{}return ok}
const owGeoC=new Map;
function owGeocode(label,country){const k=String(label||"").trim().toLowerCase();if(!k)return Promise.resolve(null);
const hit=owGeoC.get(k);if(hit&&(hit.v||Date.now()-hit.t<6e4))return Promise.resolve(hit.v);
return Promise.race([OWMAPS().then(g=>new g.maps.Geocoder().geocode({address:String(label).trim(),...(country?{region:country}:{})})).then(res=>{const r=res&&res.results&&res.results[0],l=r&&r.geometry&&r.geometry.location,
lat=l&&(typeof l.lat==="function"?l.lat():l.lat),lng=l&&(typeof l.lng==="function"?l.lng():l.lng);return Number.isFinite(lat)&&Number.isFinite(lng)?{lat,lng}:null}),new Promise(z=>setTimeout(()=>z(null),4e3))]).catch(()=>null).then(v=>{owGeoC.set(k,{v,t:Date.now()});return v})}
function owKm(v,lang){return v==null?"":(v<10?v.toFixed(1):String(Math.round(v)))}
function OwNav({ride:e,isRider:o,lang:r}){
const inP=e.status==="in_progress",toPick=!o&&e.status==="booked",
target=toPick?owNavPt(e.pickup):inP?owNavPt(e.dropoff):null,
[hint,setHint]=m.useState(!1),[bad,setBad]=m.useState(!1),lock=m.useRef(!1);
m.useEffect(()=>{let tm=null;const chk=()=>{let ts=0;try{ts=+sessionStorage.getItem("ow_nav_note_"+e.id)||0}catch{}
const left=ts?2e4-(Date.now()-ts):0;if(left>0){setHint(!0);clearTimeout(tm);tm=setTimeout(()=>setHint(!1),left)}};
chk();window.addEventListener("ow-nav-note",chk);return()=>{clearTimeout(tm);window.removeEventListener("ow-nav-note",chk)}},[e.id]);
if(!target||!o&&!toPick&&!inP)return null;
const noPt=target.lat==null;
function tap(kind){if(lock.current)return;lock.current=!0;setTimeout(()=>{lock.current=!1},700);setBad(!owNavOpen(kind,target))}
const main=o?t(r,"Open in Waze","Abrir en Waze"):toPick?t(r,"Navigate to pickup","Navegar a la recogida"):t(r,"Navigate","Navegar");
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-nav",children:[
a.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr auto",gap:"8px"},children:[
a.jsx("button",{type:"button",onClick:()=>tap("waze"),"data-ow":"ride-nav-waze",className:"btn-primary min-h-[44px] w-full",children:main}),
a.jsx("button",{type:"button",onClick:()=>tap("maps"),"data-ow":"ride-nav-maps",className:"ow-tap ow-edge min-h-[44px] rounded-xl border px-3 text-[14px] font-bold",children:"Google Maps"})]}),
noPt&&a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","data-ow":"ride-nav-text",children:c(r,"No map point saved, so the app gets the address text: {0}","No hay punto en el mapa; la app recibe el texto de la dirección: {0}",[target.label])}),
hint&&a.jsx("p",{role:"status",className:"text-[13px] font-bold","data-ow":"ride-nav-hint",children:t(r,"Opening Waze. If it didn't open, tap Navigate.","Abriendo Waze. Si no abrió, toque Navegar.")}),
bad&&a.jsx("p",{role:"alert",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300","data-ow":"ride-nav-bad",children:c(r,"Couldn't open the app. Address: {0}","No se pudo abrir la app. Dirección: {0}",[target.label])})]})}
function OwLiveMap({ride:e,other:i,lang:r}){
const inP=e.status==="in_progress",show=e.status==="booked"&&!!e.driver_on_way_at||inP,arrived=!inP&&!!e.driver_arrived_at,
[loc0,setLoc]=m.useState(null),[now,setNow]=m.useState(()=>OWMONO()),[etaD,setEtaD]=m.useState(null),[kmD,setKmD]=m.useState(null),[path,setPath]=m.useState(null),[geo,setGeo]=m.useState(null),[mapOk,setMapOk]=m.useState(!0),
rcv=m.useRef(null),box=m.useRef(null),mp=m.useRef(null),seq=m.useRef(0),seqE=m.useRef(0),lastAt=m.useRef(0),ver=m.useRef({ver:0}),skew=m.useRef(0),dir=m.useRef({t:0,k:""}),dark=OWTH().theme==="dark",
dk=inP?"d":"p",raw=(inP?e.dropoff:e.pickup)||{},own=owNavPt(raw),gk=dk+"|"+(own&&own.label||""),
dest=own&&own.lat!=null?own:geo&&geo.k===gk?geo:null,pLat=dest?dest.lat:null,pLng=dest?dest.lng:null;
m.useEffect(()=>{lastAt.current=0;ver.current={ver:0};if(!show){setLoc(null);return}
let dead=!1;const tick=()=>{if(document.visibilityState==="hidden")return;const my=++seq.current;
Promise.resolve(OWS.rpc("ride_driver_location_get",{p_request:e.id})).then(({data:d,error:x})=>{if(dead||my!==seq.current||x)return;const row=Array.isArray(d)?d[0]:d,okr0=owRdAccept(ver.current,row);if(!okr0)return;const okr=!!(row&&Number.isFinite(row.lat)&&Number.isFinite(row.lng)),ts=okr?Date.parse(row.updated_at):NaN,sn=okr?Date.parse(row.server_now):NaN;if(Number.isFinite(sn))skew.current=sn-Date.now();if(okr&&Number.isFinite(ts)){if(ts<lastAt.current)return;lastAt.current=ts}rcv.current={m:OWMONO(),age:okr&&Number.isFinite(sn)&&Number.isFinite(ts)?Math.max(0,(sn-ts)/1e3):null};setLoc(okr?row:null);setNow(OWMONO())},()=>{})};
tick();const iv=setInterval(tick,6e3),vis=()=>{document.visibilityState==="visible"&&tick()};document.addEventListener("visibilitychange",vis);window.addEventListener("focus",vis);window.addEventListener("online",vis);
return()=>{dead=!0;clearInterval(iv);document.removeEventListener("visibilitychange",vis);window.removeEventListener("focus",vis);window.removeEventListener("online",vis)}},[show,e.id]);
m.useEffect(()=>{seqE.current++;dir.current={t:0,k:""};setEtaD(null);setKmD(null);setPath(null)},[dk,e.id]);
m.useEffect(()=>{if(!show||own&&own.lat!=null||!own||!own.label){return}let dead=!1;
owGeocode(own.label,"co").then(v=>{if(!dead&&v)setGeo({...v,k:gk})});return()=>{dead=!0}},[show,gk]);
m.useEffect(()=>{if(!show)return;const iv=setInterval(()=>setNow(OWMONO()),5e3);return()=>clearInterval(iv)},[show]);
const ts0=loc0?Date.parse(loc0.updated_at):NaN,age0=loc0?(rcv.current&&rcv.current.age!=null?Math.max(0,rcv.current.age+(now-rcv.current.m)/1e3):Number.isFinite(ts0)?Math.max(0,(Date.now()+skew.current-ts0)/1e3):1e9):null,gone=age0!=null&&age0>OW_GONE_S,loc=gone?null:loc0,ageS=gone?null:age0,stale=ageS!=null&&ageS>OW_STALE_S,
lat=loc?loc.lat:null,lng=loc?loc.lng:null;
m.useEffect(()=>{if(!show||arrived||lat==null||pLat==null||stale)return;const dd=pLat.toFixed(5)+","+pLng.toFixed(5),k=lat.toFixed(4)+","+lng.toFixed(4)+">"+dd,n=Date.now();if(dir.current.k===k||n-dir.current.t<45e3&&dir.current.d===dd)return;dir.current={t:n,k,d:dd};const my=++seqE.current;
OWMAPS().then(g=>new g.maps.DirectionsService().route({origin:{lat,lng},destination:{lat:pLat,lng:pLng},travelMode:g.maps.TravelMode.DRIVING,drivingOptions:{departureTime:new Date(Date.now()+6e4),trafficModel:"bestguess"}})).then(res=>{if(my!==seqE.current)return;const rt=res&&res.routes&&res.routes[0],l=rt&&rt.legs&&rt.legs[0],s=l&&(l.duration_in_traffic||l.duration);
if(s&&Number.isFinite(s.value))setEtaD(Math.max(1,Math.round(s.value/60)));if(l&&l.distance&&Number.isFinite(l.distance.value))setKmD(l.distance.value/1e3);
const op=rt&&rt.overview_path;if(op&&op.length){const st=Math.max(1,Math.ceil(op.length/300));setPath(op.filter((_,ix)=>ix%st===0||ix===op.length-1).map(p=>({lat:typeof p.lat==="function"?p.lat():p.lat,lng:typeof p.lng==="function"?p.lng():p.lng})))}}).catch(()=>{});
},[show,arrived,lat,lng,stale,pLat,pLng]);
const showMap=!!loc&&mapOk&&(!stale||inP);
m.useEffect(()=>{if(!show||lat==null||!showMap||!box.current)return;let dead=!1;
OWMAPS().then(g=>{if(dead||!box.current)return;let s=mp.current;
if(!s||s.el!==box.current){const map=new g.maps.Map(box.current,{disableDefaultUI:!0,gestureHandling:"cooperative",clickableIcons:!1,styles:dark?OWMAP_DARK:OWMAP_LIGHT,backgroundColor:dark?"#141a2a":"#f2f2f0"});
s=mp.current={el:box.current,map,car:new g.maps.Marker({map,position:{lat,lng},icon:{path:g.maps.SymbolPath.CIRCLE,scale:9,fillColor:"#0ea5a4",fillOpacity:1,strokeColor:"#ffffff",strokeWeight:3},title:i}),pick:null,line:null,fit:!1}}
s.car.setPosition({lat,lng});s.map.setOptions({styles:dark?OWMAP_DARK:OWMAP_LIGHT,backgroundColor:dark?"#141a2a":"#f2f2f0"});
if(pLat!=null){if(s.pick)s.pick.setPosition({lat:pLat,lng:pLng});else s.pick=new g.maps.Marker({map:s.map,position:{lat:pLat,lng:pLng}})}else if(s.pick){s.pick.setMap(null);s.pick=null}
if(path&&path.length>1){if(!s.line)s.line=new g.maps.Polyline({map:s.map,strokeColor:dark?"#2dd4bf":"#0ea5a4",strokeWeight:5,strokeOpacity:.9});s.line.setPath(path)}else if(s.line){s.line.setMap(null);s.line=null}
const b=new g.maps.LatLngBounds();b.extend({lat,lng});pLat!=null&&b.extend({lat:pLat,lng:pLng});
const vb=s.map.getBounds&&s.map.getBounds();if(!s.fit||vb&&!vb.contains({lat,lng})){s.map.fitBounds(b,48);s.fit=!0}}).catch(()=>{!dead&&setMapOk(!1)});
return()=>{dead=!0}},[show,showMap,lat,lng,pLat,pLng,path,dark,i]);
m.useEffect(()=>()=>{mp.current=null},[]);
if(!show)return null;
const eta=loc&&!arrived&&!stale?etaD??(Number.isFinite(loc.eta_min)?loc.eta_min:null):null,
mins=ageS!=null?String(Math.max(1,Math.round(ageS/60))):"1",
line=arrived?c(r,"{0} has arrived.","{0} llegó.",[i]):!loc?(inP?c(r,"{0} is driving you. The map shows up once their location is shared.","{0} lo lleva. El mapa aparece cuando comparta su ubicación.",[i]):c(r,"{0} is on the way. The map shows up once their location is shared.","{0} va en camino. El mapa aparece cuando comparta su ubicación.",[i])):
stale?c(r,"{0}'s location was last updated {1} min ago. The dot is removed after 5 minutes without an update.","La ubicación de {0} se actualizó hace {1} min. El punto se quita tras 5 minutos sin actualización.",[i,mins]):
eta!=null?(inP?(kmD!=null?c(r,"{1} min to the drop-off · {2} km","{1} min al destino · {2} km",[i,String(eta),owKm(kmD)]):c(r,"{1} min to the drop-off","{1} min al destino",[i,String(eta)])):c(r,"{0} is {1} min away.","{0} está a {1} min.",[i,String(eta)])):
(inP?c(r,"{0} is driving you.","{0} lo lleva.",[i]):c(r,"{0} is on the way.","{0} va en camino.",[i]));
return a.jsxs("div",{className:"space-y-2","data-ow":"ride-live",children:[
showMap&&a.jsx("div",{ref:box,"data-ow":"ride-live-map","data-stale":stale?"1":"0","aria-label":t(r,"Map with your driver","Mapa con su conductor"),className:"h-44 w-full overflow-hidden rounded-2xl bg-ink/[0.05] dark:bg-white/[0.06]"+(stale?" opacity-50":"")}),
a.jsx("p",{className:"text-[14px] font-bold","aria-live":"polite","data-ow":"ride-live-line",children:line})]})}
function owCopy(txt){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).then(()=>!0,()=>!1)}catch{}
try{const ta=document.createElement("textarea");ta.value=txt;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();const ok=document.execCommand&&document.execCommand("copy");document.body.removeChild(ta);return Promise.resolve(!!ok)}catch{return Promise.resolve(!1)}}
function OwTripShare({ride:e,isRider:o,lang:r}){
const live=e.status==="booked"||e.status==="in_progress",
[tok,setTok]=m.useState(null),[showD,setShowD]=m.useState(!1),[ph,setPh]=m.useState("idle"),[err,setErr]=m.useState(null),[note,setNote]=m.useState(null),[loaded,setLoaded]=m.useState(!1),
lock=m.useRef(!1),op=m.useRef(0),nt=m.useRef(null);
m.useEffect(()=>()=>{clearTimeout(nt.current)},[]);
m.useEffect(()=>{setTok(null);setShowD(!1);setPh("idle");setErr(null);setNote(null);setLoaded(!1);const my=++op.current;if(!live)return;
Promise.resolve(OWS.rpc("ride_trip_share_info",{p_request:e.id})).then(({data:d,error:x})=>{if(my!==op.current)return;const w=Array.isArray(d)?d[0]:d;if(!x&&w&&typeof w.token==="string"&&/^[0-9a-f]{64}$/.test(w.token)){setTok(w.token);setShowD(w.show_destination===!0)}setLoaded(!0)},()=>{my===op.current&&setLoaded(!0)});
return()=>{op.current++}},[e.id,live]);
if(!live)return null;
const url=tok?OWSITE+"/trip/"+tok:"",
text=c(r,"Follow my trip live: {0}","Siga mi viaje en vivo: {0}",[url]),
flash=s=>{setNote(s);clearTimeout(nt.current);nt.current=setTimeout(()=>setNote(null),4e3)};
function errText(x){const code=String(x&&x.code||""),s=String(x&&x.message||"");
if(code==="42501"||/not your ride|sign in/i.test(s))return t(r,"Only the rider or the driver of this trip can share it.","Solo el pasajero o el conductor de este viaje puede compartirlo.");
if(code==="55000"||/not active/i.test(s))return t(r,"This trip isn't active, so it can't be shared.","Este viaje no está activo, no se puede compartir.");
if(code==="54000"||/too many/i.test(s))return t(r,"Too many links are on for this trip. Turn one off first.","Hay demasiados enlaces activos en este viaje. Apague uno primero.");
return t(r,"Couldn't do that. Check your connection and try again.","No se pudo. Revise su conexión e intente de nuevo.")}
async function create(){if(lock.current)return;lock.current=!0;setPh("busy");setErr(null);const my=++op.current;
try{const{data:d,error:x}=await OWS.rpc("ride_trip_share_create",{p_request:e.id});if(x)throw x;if(my!==op.current)return;
if(typeof d!=="string"||!/^[0-9a-f]{64}$/.test(d))throw new Error("bad token");let sd=!1;try{const{data:i}=await OWS.rpc("ride_trip_share_info",{p_request:e.id});const w=Array.isArray(i)?i[0]:i;sd=!!(w&&w.token===d&&w.show_destination===!0)}catch{}if(my!==op.current)return;setShowD(sd);setTok(d);setPh("idle")}
catch(x){if(my===op.current){setErr(errText(x));setPh("idle")}}finally{setTimeout(()=>{lock.current=!1},600)}}
async function send(){if(!url||lock.current)return;lock.current=!0;setTimeout(()=>{lock.current=!1},700);setErr(null);
try{if(typeof navigator.share==="function"){try{await navigator.share({title:t(r,"My trip","Mi viaje"),text,url});return}catch(x){if(x&&x.name==="AbortError")return}}
const ok=await owCopy(text);if(ok)flash(t(r,"Link copied.","Enlace copiado."));else flash(t(r,"Couldn't copy. Press and hold the link below.","No se pudo copiar. Mantenga presionado el enlace de abajo."))}catch{flash(t(r,"Couldn't share. Copy the link below.","No se pudo compartir. Copie el enlace de abajo."))}}
async function copy(){if(!url)return;const ok=await owCopy(url);flash(ok?t(r,"Link copied.","Enlace copiado."):t(r,"Couldn't copy. Press and hold the link below.","No se pudo copiar. Mantenga presionado el enlace de abajo."))}
async function off(){if(lock.current)return;lock.current=!0;setPh("busy");setErr(null);const my=++op.current;
try{const{error:x}=await OWS.rpc("ride_trip_share_revoke",{p_request:e.id});if(x)throw x;if(my!==op.current)return;setTok(null);setShowD(!1);setPh("idle");flash(t(r,"Sharing is off. The link no longer works.","Compartir está apagado. El enlace ya no funciona."))}
catch(x){if(my===op.current){setErr(errText(x));setPh("idle")}}finally{setTimeout(()=>{lock.current=!1},600)}}
async function toggleDest(){if(!o||lock.current)return;lock.current=!0;setTimeout(()=>{lock.current=!1},500);setErr(null);const want=!showD,my=++op.current;
try{const{error:x}=await OWS.rpc("ride_trip_share_set_destination",{p_request:e.id,p_show:want});if(x)throw x;if(my!==op.current)return;setShowD(want);flash(want?t(r,"The link now shows the drop-off.","El enlace ahora muestra el destino."):t(r,"The drop-off is hidden on the link.","El destino queda oculto en el enlace."))}
catch(x){if(my===op.current)setErr(errText(x))}}
const busy=ph==="busy";
return a.jsxs("div",{className:"space-y-2","data-ow":"trip-share",children:[
!tok&&ph!=="consent"&&a.jsx("button",{type:"button",disabled:!loaded||busy,onClick:()=>{setErr(null);setPh("consent")},"data-ow":"trip-share-open",className:"ow-tap ow-edge min-h-[44px] w-full rounded-xl border text-[14px] font-bold disabled:opacity-50",children:t(r,"Share trip","Compartir viaje")}),
!tok&&ph==="consent"&&a.jsxs("div",{role:"dialog","aria-label":t(r,"Share trip","Compartir viaje"),"data-ow":"trip-share-consent",className:"rounded-2xl p-3 space-y-2",style:{border:"2px solid rgba(20,184,166,.5)"},children:[
a.jsx("p",{className:"text-[14px] font-bold",children:t(r,"Anyone with the link can watch this trip.","Cualquiera con el enlace puede ver este viaje.")}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(r,"They see the driver's first name, the car and plate, where the car is, how far along the trip is and the minutes left. The drop-off stays hidden unless the rider turns on Show destination. They don't see phone numbers, email or payment. The link stops working when the ride ends, or when you turn it off.","Ven el primer nombre del conductor, el carro y la placa, dónde va el carro, cuánto lleva del viaje y los minutos que faltan. El destino queda oculto salvo que el pasajero active Mostrar destino. No ven teléfonos, correo ni pagos. El enlace deja de funcionar cuando termina el viaje, o cuando lo apague.")}),
a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
a.jsx("button",{type:"button",disabled:busy,onClick:()=>setPh("idle"),"data-ow":"trip-share-no",className:"ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",children:t(r,"Not now","Ahora no")}),
a.jsx("button",{type:"button",disabled:busy,onClick:()=>void create(),"data-ow":"trip-share-yes",className:"btn-primary min-h-[44px] disabled:opacity-50",children:busy?t(r,"Making the link…","Creando el enlace…"):t(r,"Create link","Crear enlace")})]})]}),
tok&&a.jsxs("div",{className:"rounded-2xl border p-3 space-y-2 ow-edge","data-ow":"trip-share-on",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:o?t(r,"Trip sharing is on.","Compartir viaje está activo."):t(r,"Your trip link is on.","Su enlace del viaje está activo.")}),
a.jsx("input",{readOnly:!0,value:url,"aria-label":t(r,"Trip link","Enlace del viaje"),"data-ow":"trip-share-url",onFocus:z=>z.target.select(),style:{width:"100%",border:"1px solid rgba(128,128,128,.4)",borderRadius:"8px",background:"transparent",color:"inherit",padding:"8px",fontSize:"13px"}}),
o?a.jsxs("button",{type:"button",role:"switch","aria-checked":showD,onClick:()=>void toggleDest(),"data-ow":"trip-share-dest","data-on":showD?"1":"0",className:"ow-tap ow-edge flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-3 text-left text-[14px] font-bold",children:[a.jsx("span",{children:t(r,"Show destination","Mostrar destino")}),a.jsx("span",{"aria-hidden":"true",className:"rounded-full px-2 py-0.5 text-[12px]",style:{background:showD?"rgba(20,184,166,.25)":"rgba(128,128,128,.25)"},children:showD?t(r,"On","Sí"):t(r,"Off","No")})]}):a.jsx("p",{className:"text-[12.5px] opacity-70","data-ow":"trip-share-dest-note",children:t(r,"The drop-off is hidden. Only the rider can show it.","El destino está oculto. Solo el pasajero puede mostrarlo.")}),
a.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
a.jsx("button",{type:"button",onClick:()=>void send(),"data-ow":"trip-share-send",className:"btn-primary min-h-[44px]",children:t(r,"Send link","Enviar enlace")}),
a.jsx("button",{type:"button",onClick:()=>void copy(),"data-ow":"trip-share-copy",className:"ow-tap ow-edge min-h-[44px] rounded-xl border text-[14px] font-bold",children:t(r,"Copy link","Copiar enlace")})]}),
a.jsx("a",{href:"https://wa.me/?text="+encodeURIComponent(text),target:"_blank",rel:"noopener noreferrer","data-ow":"trip-share-wa",className:"ow-tap ow-edge block min-h-[44px] rounded-xl border py-2.5 text-center text-[14px] font-bold",children:"WhatsApp"}),
a.jsx("button",{type:"button",disabled:busy,onClick:()=>void off(),"data-ow":"trip-share-off",className:"min-h-[44px] w-full rounded-xl text-[14px] font-bold text-rose-600 dark:text-rose-300 disabled:opacity-50",children:busy?t(r,"Turning off…","Apagando…"):t(r,"Turn sharing off","Apagar compartir")})]}),
note&&a.jsx("p",{role:"status",className:"text-[13px] font-bold","data-ow":"trip-share-note",children:note}),
err&&a.jsx("p",{role:"alert",className:"text-[13px] font-bold text-rose-600 dark:text-rose-300","data-ow":"trip-share-err",children:err})]})}

