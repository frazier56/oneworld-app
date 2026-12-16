import{j as a,a as m,s as OWS,bN as OWMAPS}from"./index-DpAwH6VP.js";
/* Public, read-only live trip page (D3). No sign-in. Shows only what ride_trip_public returns. */
const ES=/^es/i.test(String(navigator.language||"")),T=(en,es)=>ES?es:en;
const TOK=/^[0-9a-f]{64}$/,STALE_S=90,GONE_S=300,MONO=()=>{try{if(typeof performance!=="undefined"&&performance&&typeof performance.now==="function")return performance.now()}catch{}return Date.now()}; /* D2j: age = server age_ms at receipt + MONOTONIC time since receipt; the viewer's wall clock is never compared with the server (Max hold D3e) */ /* one rule, same as the signed-in rider map (ow_nav.js): dim after 90 s, remove after 5 min (Max hold D3 611bc952) */
function tokenFromPath(){const x=/^\/trip\/([^/?#]+)\/?$/.exec(location.pathname);return x?x[1]:""}
function meta(name,content){let el=document.head.querySelector('meta[name="'+name+'"]');const made=!el;if(!el){el=document.createElement("meta");el.setAttribute("name",name);document.head.appendChild(el)}const old=el.getAttribute("content");el.setAttribute("content",content);return()=>{if(made)el.remove();else if(old==null)el.removeAttribute("content");else el.setAttribute("content",old)}}
const DARK=[{elementType:"geometry",stylers:[{color:"#141a2a"}]},{elementType:"labels.text.fill",stylers:[{color:"#9aa3b5"}]},{elementType:"labels.text.stroke",stylers:[{color:"#0b0f1a"}]},{featureType:"road",elementType:"geometry",stylers:[{color:"#2a3245"}]},{featureType:"water",elementType:"geometry",stylers:[{color:"#0e1424"}]},{featureType:"poi",elementType:"labels",stylers:[{visibility:"off"}]}];
const LIGHT=[{featureType:"poi",elementType:"labels",stylers:[{visibility:"off"}]}];
function TripShare(){
const token=tokenFromPath(),valid=TOK.test(token),
[row,setRow]=m.useState(null),[st,setSt]=m.useState(valid?"loading":"gone"),[off,setOff]=m.useState(!1),[now,setNow]=m.useState(()=>MONO()),rcv=m.useRef(null),
dark=typeof matchMedia==="function"&&matchMedia("(prefers-color-scheme: dark)").matches,
box=m.useRef(null),mp=m.useRef(null),seq=m.useRef(0),stop=m.useRef(!1),empty=m.useRef(0);
m.useEffect(()=>{const u1=meta("robots","noindex, nofollow, noarchive"),u2=meta("referrer","no-referrer"),ot=document.title;document.title=T("Live trip · OneRide","Viaje en vivo · OneRide");
return()=>{u1();u2();document.title=ot}},[]);
m.useEffect(()=>{if(!valid)return;let dead=!1;stop.current=!1;empty.current=0;
const tick=()=>{if(stop.current||document.visibilityState==="hidden")return;const my=++seq.current;
Promise.resolve(OWS.rpc("ride_trip_public",{p_token:token})).then(({data:d,error:x})=>{if(dead||my!==seq.current||stop.current)return;
if(x){setOff(!0);setNow(MONO());return}setOff(!1);
const r=Array.isArray(d)?d[0]:d,mt=MONO();
if(!r){empty.current+=1;if(empty.current>=90)stop.current=!0;setRow(null);setSt("gone");return}empty.current=0;rcv.current={m:mt,age:Number.isFinite(Number(r.age_ms))&&r.age_ms!=null?Number(r.age_ms)/1e3:null,clk:Date.now()};setNow(mt);
if(r.ended){stop.current=!0;setRow(null);setSt("ended");return}
setRow(r);setSt("live")},()=>{if(!dead&&my===seq.current){setOff(!0);setNow(MONO())}})};
tick();const iv=setInterval(tick,8e3),vis=()=>{document.visibilityState==="visible"&&tick()};document.addEventListener("visibilitychange",vis);
return()=>{dead=!0;clearInterval(iv);document.removeEventListener("visibilitychange",vis)}},[token,valid]);
const locAt=row&&row.located_at?Date.parse(row.located_at):NaN,rc=rcv.current,ageS=!row||!row.located_at?null:rc&&rc.age!=null?Math.max(0,rc.age+(now-rc.m)/1e3):Number.isFinite(locAt)?Math.max(0,(rc?rc.clk+(now-rc.m):Date.now())-locAt)/1e3:null,
hasDot=!!row&&st==="live"&&Number.isFinite(row.lat)&&Number.isFinite(row.lng)&&ageS!=null&&ageS<=GONE_S,stale=hasDot&&ageS>STALE_S;
m.useEffect(()=>{if(!hasDot)return;const iv=setInterval(()=>setNow(MONO()),1e3);return()=>clearInterval(iv)},[hasDot]); /* D2j: the 5-minute cutoff does not wait for the next 8 s read */
m.useEffect(()=>{if(!hasDot||!box.current)return;let dead=!1;
OWMAPS().then(g=>{if(dead||!box.current)return;let s=mp.current;
if(!s||s.el!==box.current){const map=new g.maps.Map(box.current,{disableDefaultUI:!0,gestureHandling:"cooperative",clickableIcons:!1,styles:dark?DARK:LIGHT,backgroundColor:dark?"#141a2a":"#f2f2f0"});
s=mp.current={el:box.current,map,car:new g.maps.Marker({map,position:{lat:row.lat,lng:row.lng},icon:{path:g.maps.SymbolPath.CIRCLE,scale:9,fillColor:"#0ea5a4",fillOpacity:1,strokeColor:"#ffffff",strokeWeight:3}}),dest:null,fit:!1}}
s.car.setPosition({lat:row.lat,lng:row.lng});
const hasD=Number.isFinite(row.drop_lat)&&Number.isFinite(row.drop_lng);
if(hasD){if(s.dest)s.dest.setPosition({lat:row.drop_lat,lng:row.drop_lng});else s.dest=new g.maps.Marker({map:s.map,position:{lat:row.drop_lat,lng:row.drop_lng}})}else if(s.dest){s.dest.setMap(null);s.dest=null}
const b=new g.maps.LatLngBounds();b.extend({lat:row.lat,lng:row.lng});hasD&&b.extend({lat:row.drop_lat,lng:row.drop_lng});
const vb=s.map.getBounds&&s.map.getBounds();if(!s.fit||vb&&!vb.contains({lat:row.lat,lng:row.lng})){if(hasD)s.map.fitBounds(b,48);else{s.map.setCenter({lat:row.lat,lng:row.lng});s.map.setZoom(15)}s.fit=!0}}).catch(()=>{});
return()=>{dead=!0}},[hasDot,row&&row.lat,row&&row.lng,row&&row.drop_lat,row&&row.drop_lng,dark]);
m.useEffect(()=>{if(!hasDot)mp.current=null},[hasDot]);
const fg=dark?"#f3f5f9":"#111318",bg=dark?"#0B0F1A":"#FAFAF8",mut=dark?"#9aa3b5":"#5b6270",card=dark?"#141a2a":"#ffffff",edge=dark?"#2a3245":"#e3e3df",
wrap={position:"fixed",inset:0,overflowY:"auto",zIndex:50,background:bg,color:fg,fontFamily:"system-ui,-apple-system,Segoe UI,Roboto,sans-serif",padding:"16px",boxSizing:"border-box"},
box1={maxWidth:"480px",margin:"0 auto"},cardS={background:card,border:"1px solid "+edge,borderRadius:"16px",padding:"16px",marginTop:"12px"};
const first=row&&row.driver_first?row.driver_first:T("Your driver","El conductor"),
car=row?[row.car_colour,row.car_make,row.car_model].filter(Boolean).join(" "):"",plate=row&&row.car_plate?String(row.car_plate).toUpperCase():"",
mins=ageS!=null?Math.max(1,Math.round(ageS/60)):1,pct=row&&Number.isFinite(row.progress_pct)?Math.max(0,Math.min(100,Math.round(row.progress_pct))):null;
let head,sub=null;
if(st==="loading"){head=off?T("Can't reach the trip right now. Retrying…","No se pudo conectar. Reintentando…"):T("Loading the trip…","Cargando el viaje…")}
else if(st==="gone"){head=T("This link isn't active.","Este enlace no está activo.");sub=T("The trip may have ended, or sharing was turned off. Ask the person who sent it for a new link.","Puede que el viaje haya terminado o que se apagó compartir. Pida un enlace nuevo a quien se lo envió.")}
else if(st==="ended"){head=T("This trip has ended.","Este viaje terminó.");sub=T("Live sharing is over and the location is no longer shown.","Terminó de compartirse en vivo y ya no se muestra la ubicación.")}
else if(row.status==="in_progress"){head=T("On the way to the drop-off","En camino al destino");sub=row.eta_min!=null&&!stale?T("About "+row.eta_min+" min left (estimate)","Faltan unos "+row.eta_min+" min (estimado)"):null}
else{head=T(first+" is heading to the pickup","El conductor "+first+" va a la recogida")}
return a.jsx("div",{style:wrap,"data-ow":"trip-page",children:a.jsxs("div",{style:box1,children:[
a.jsx("p",{style:{margin:"4px 0 0",fontSize:"13px",fontWeight:700,color:mut,letterSpacing:".04em"},children:"ONERIDE · "+T("LIVE TRIP","VIAJE EN VIVO")}),
a.jsx("h1",{style:{margin:"6px 0 0",fontSize:"22px",lineHeight:1.25},"data-ow":"trip-head",children:head}),
sub&&a.jsx("p",{style:{margin:"6px 0 0",fontSize:"15px",color:mut},"data-ow":"trip-sub",children:sub}),
st==="live"&&row.status==="in_progress"&&pct!=null&&a.jsxs("div",{style:{marginTop:"12px"},"data-ow":"trip-progress",children:[a.jsx("div",{role:"progressbar","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":pct,"aria-label":T("Trip progress","Avance del viaje"),style:{height:"10px",borderRadius:"6px",background:edge,overflow:"hidden"},children:a.jsx("div",{style:{height:"100%",width:pct+"%",background:"#0ea5a4"}})}),a.jsx("p",{style:{margin:"6px 0 0",fontSize:"13px",color:mut},children:T(pct+"% of the trip done",pct+"% del viaje")})]}),
st==="live"&&a.jsxs("div",{style:cardS,children:[
hasDot?a.jsx("div",{ref:box,"data-ow":"trip-map","data-stale":stale?"1":"0",style:{height:"260px",borderRadius:"12px",overflow:"hidden",background:edge,opacity:stale?.5:1},"aria-label":T("Map","Mapa")}):a.jsx("p",{style:{margin:0,fontSize:"14px",color:mut},"data-ow":"trip-nodot",children:T("The map shows up when the driver's location is available.","El mapa aparece cuando la ubicación del conductor esté disponible.")}),
stale&&a.jsx("p",{role:"status",style:{margin:"10px 0 0",fontSize:"14px",fontWeight:700},"data-ow":"trip-stale",children:T("Last seen "+mins+" min ago. The driver may have the app in the background. The dot is removed after 5 minutes without an update.","Visto hace "+mins+" min. Puede que el conductor tenga la app en segundo plano. El punto se quita tras 5 minutos sin actualización.")}),
a.jsxs("p",{style:{margin:"12px 0 0",fontSize:"15px"},"data-ow":"trip-car",children:[a.jsx("b",{children:first}),car?" · "+car:"",plate?" · ":"",plate&&a.jsx("b",{style:{letterSpacing:".06em"},children:plate})]}),
row.drop_label&&a.jsx("p",{style:{margin:"8px 0 0",fontSize:"14px",color:mut},"data-ow":"trip-dest",children:T("Going to: ","Va hacia: ")+row.drop_label})]}),
off&&st!=="gone"&&st!=="ended"&&a.jsx("p",{role:"status",style:{marginTop:"12px",fontSize:"13px",fontWeight:700,color:mut},"data-ow":"trip-offline",children:T("Reconnecting… showing the last update.","Reconectando… se muestra la última actualización.")}),
a.jsx("p",{style:{marginTop:"20px",fontSize:"12px",color:mut},children:T("Read-only page. It shows the trip only while the ride is happening.","Página de solo lectura. Muestra el viaje solo mientras ocurre.")})]})})}
export{TripShare as default};
