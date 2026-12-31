import{j as a,a as m,s as OWS,ez as useTheme,f as useLocation}from"./index-DpAwH6VP.js";
import{owColourName as COL}from"./owColour-pick2.js";
/* Public, read-only live trip page. No sign-in. Shows only what ride_trip_public and ride_trip_public_live return.
   mx59 (Lee, 26 Dec 2026, 12:48 a.m.): the car moves on a map while the passenger is inside, light by default, big words. The server decides whether there is a place to show (driver agreed, ride running, newer than 5 minutes). */
const ES=/^es/i.test(String(navigator.language||"")),T=(en,es)=>ES?es:en,MAP=m.lazy(()=>import("./RideMap-fix1-mx49-mx61-mx62-or46-or50-mx91-or65.js").then(x=>({default:x.RideMap})));
const TOK=/^[0-9a-f]{64}$/,STALE_S=90,GONE_S=300; /* dim after 90 s, remove after 5 min */
const LEASE_S=120; /* mx60 (Max, 7:10 a.m.): without a good answer for 2 minutes the page hides the trip */
function tokenFromPath(p){const x=/\/trip\/([^/?#]+)\/?$/.exec(p);return x?x[1]:""}
/* One question at a time: the next one leaves only after the answer (or 12 seconds). Stops with the page. */
function lane(ask,gap,got){let dead=!1,tm=0,ab=null,busy=!1;
const go=async()=>{if(dead||busy)return;clearTimeout(tm);if(document.visibilityState==="hidden"){tm=setTimeout(go,gap);return}
busy=!0;ab=typeof AbortController==="function"?new AbortController:null;let q=null,lim=0;
try{let c=ask();if(ab&&c.abortSignal)c=c.abortSignal(ab.signal);q=await Promise.race([c,new Promise(z=>{lim=setTimeout(()=>{z({error:{code:""},data:null});ab&&ab.abort()},12e3)})])}catch{q={error:{code:""},data:null}}
clearTimeout(lim);busy=!1;if(dead)return;if(got(q)===!1){dead=!0;return}tm=setTimeout(go,gap)},
wake=()=>{document.visibilityState==="visible"&&go()};go();document.addEventListener("visibilitychange",wake);window.addEventListener("online",wake);
return()=>{dead=!0;clearTimeout(tm);ab&&ab.abort();document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake)}}
const denied=q=>!!q.error&&(q.status===401||q.status===403||/^(42501|PGRST30\d)$/.test(String(q.error.code||"")));
function meta(name,content){let el=document.head.querySelector('meta[name="'+name+'"]');const made=!el;if(!el){el=document.createElement("meta");el.setAttribute("name",name);document.head.appendChild(el)}const old=el.getAttribute("content");el.setAttribute("content",content);return()=>{if(made)el.remove();else if(old==null)el.removeAttribute("content");else el.setAttribute("content",old)}}
const rad=x=>x*Math.PI/180;
function turn(p,q){const y=Math.sin(rad(q.lng-p.lng))*Math.cos(rad(q.lat)),x=Math.cos(rad(p.lat))*Math.sin(rad(q.lat))-Math.sin(rad(p.lat))*Math.cos(rad(q.lat))*Math.cos(rad(q.lng-p.lng));return(Math.atan2(y,x)*180/Math.PI+360)%360}
const far=(p,q)=>Math.hypot((p.lat-q.lat)*111e3,(p.lng-q.lng)*110e3);
class Safe extends m.Component{constructor(p){super(p);this.state={bad:!1}}static getDerivedStateFromError(){return{bad:!0}}render(){return this.state.bad?this.props.fallback:this.props.children}}
/* The page belongs to ONE link: another link is another page, with nothing left over from the one before */
function TripShare(){const token=tokenFromPath(useLocation().pathname);return a.jsx(Trip,{token},token||"-")}
function Trip({token}){
const valid=TOK.test(token),dark=useTheme().theme==="dark",
[row,setRow]=m.useState(null),[st,setSt]=m.useState(valid?"loading":"gone"),[off,setOff]=m.useState(!1),[pos,setPos]=m.useState(null),[now,setNow]=m.useState(()=>Date.now()),
empty=m.useRef(0),was=m.useRef(!1),good=m.useRef(0),riding=st==="live"&&!!row&&row.status==="in_progress";
m.useEffect(()=>{const u1=meta("robots","noindex, nofollow, noarchive"),u2=meta("referrer","no-referrer"),ot=document.title;document.title=T("Trip · OneRide","Viaje · OneRide");
return()=>{u1();u2();document.title=ot}},[]);
const clear=to=>{setPos(null);setRow(null);setSt(to)};
m.useEffect(()=>{if(!valid)return;return lane(()=>OWS.rpc("ride_trip_public",{p_token:token}),8e3,q=>{
if(q.error){if(denied(q)){setOff(!1);clear("gone");return}setOff(!0);good.current&&Date.now()-good.current>LEASE_S*1e3&&clear("loading");return}
setOff(!1);good.current=Date.now();const r=Array.isArray(q.data)?q.data[0]:q.data;
if(!r){empty.current+=1;clear(was.current?"ended":"gone");return empty.current<90}empty.current=0;
if(r.ended){clear("ended");return!1}
was.current=!0;setRow(r);setSt("live")})},[token,valid]);
/* offline the answers stop: the clock alone hides the trip */
m.useEffect(()=>{if(st!=="live")return;const k=setInterval(()=>{setNow(Date.now());good.current&&Date.now()-good.current>LEASE_S*1e3&&(setOff(!0),clear("loading"))},5e3);return()=>clearInterval(k)},[st]);
/* the car's place: every 5 seconds, only while the passenger is in the car */
m.useEffect(()=>{if(!riding){setPos(null);return}return lane(()=>OWS.rpc("ride_trip_public_live",{p_token:token}),5e3,q=>{setNow(Date.now());const d=q.data;
if(q.error){denied(q)&&setPos(null);return}
if(!d||!Number.isFinite(d.lat)||!Number.isFinite(d.lng)){setPos(null);return}
setPos(o=>{const p={lat:d.lat,lng:d.lng,at:Date.now()-1e3*(Number(d.age)||0),cls:d.cls||"comfort",eta:Number.isFinite(d.eta_min)?d.eta_min:null,hd:o?o.hd:null};if(o&&far(o,p)>8)p.hd=turn(o,p);return p})})},[riding,token]);
const age=pos?Math.max(0,(now-pos.at)/1e3):null,car=riding&&pos&&age<=GONE_S?pos:null,late=!!car&&age>STALE_S,mins=age!=null?Math.max(1,Math.round(age/60)):1,
spot=m.useMemo(()=>car?{lat:car.lat,lng:car.lng,hd:car.hd}:null,[car&&car.lat,car&&car.lng,car&&car.hd]),view=m.useMemo(()=>car?{lat:car.lat,lng:car.lng,zoom:15}:null,[car&&car.lat,car&&car.lng]);
const look=m.useMemo(()=>car?{cls:car.cls,col:row&&row.car_colour||""}:null,[car&&car.cls,row&&row.car_colour]),
fg=dark?"#f3f5f9":"#111318",bg=dark?"#0B0F1A":"#FAFAF8",mut=dark?"#A9B1C1":"#565D6A",card=dark?"#141a2a":"#ffffff",
wrap={position:"fixed",inset:0,overflowY:"auto",zIndex:50,background:bg,color:fg,fontFamily:"Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif",padding:"16px",boxSizing:"border-box"},
cardS={background:card,boxShadow:dark?"0 8px 24px rgba(0,0,0,.35)":"0 8px 24px rgba(17,19,24,.08)",borderRadius:"20px",padding:"16px",marginTop:"14px"};
const first=row&&row.driver_first?row.driver_first:T("Your driver","El conductor"),
name=row?[row.car_make,row.car_model].filter(Boolean).join(" "):"",col=row&&row.car_colour?COL(ES?"es":"en",row.car_colour):"",plate=row&&row.car_plate?String(row.car_plate).toUpperCase():"";
let head,sub=null;
if(st==="loading"){head=off?T("Can't reach the trip right now. Trying again…","No pudimos conectar. Intentando otra vez…"):T("Loading the trip…","Cargando el viaje…")}
else if(st==="gone"){head=T("This link isn't active.","Este enlace no está activo.");sub=T("The trip may have ended, or sharing was turned off. Ask the person who sent it for a new link.","Puede que el viaje haya terminado o que se apagó compartir. Pida un enlace nuevo a quien se lo envió.")}
else if(st==="ended"){head=T("This trip is over.","Este viaje terminó.");sub=T("The link no longer shows the trip.","El enlace ya no muestra el viaje.")}
else if(riding){head=T("On the way to the drop-off","En camino al destino");sub=car&&car.eta!=null&&!late?T("About "+car.eta+" min left","Faltan unos "+car.eta+" min"):null}
else{head=T(first+" is on the way to the pickup",first+" va a la recogida")}
const wait=t=>a.jsx("p",{style:{margin:0,fontSize:"15px",lineHeight:1.4,color:mut},"data-ow":"trip-nodot",children:t}),noMap=wait(T("The map didn't load.","El mapa no cargó."));
return a.jsx("div",{style:wrap,"data-ow":"trip-page",children:a.jsxs("div",{style:{maxWidth:"560px",margin:"0 auto"},children:[
a.jsx("p",{style:{margin:"4px 0 0",fontSize:"13px",fontWeight:800,color:mut,letterSpacing:".04em"},children:"ONERIDE"}),
a.jsx("h1",{style:{margin:"6px 0 0",fontSize:"25px",fontWeight:800,lineHeight:1.2},"data-ow":"trip-head",children:head}),
sub&&a.jsx("p",{role:"status",style:{margin:"6px 0 0",fontSize:"17px",fontWeight:600,color:mut,lineHeight:1.35},"data-ow":"trip-sub",children:sub}),
car&&a.jsx("div",{"data-ow":"trip-map","data-stale":late?"1":"0",style:{position:"relative",transform:"translateZ(0)",height:"min(48vh,420px)",marginTop:"14px",borderRadius:"20px",overflow:"hidden",background:dark?"#141a2a":"#ECEAE6",boxShadow:cardS.boxShadow,opacity:late?.55:1},children:a.jsx(Safe,{fallback:noMap,children:a.jsx(m.Suspense,{fallback:null,children:a.jsx(MAP,{lang:ES?"es":"en",car:spot,look,view,pad:{top:10,bottom:0}})})})}),
late&&a.jsx("p",{role:"status",style:{margin:"10px 0 0",fontSize:"15px",fontWeight:700},"data-ow":"trip-stale",children:T("Last seen "+mins+" min ago.","Visto hace "+mins+" min.")}),
st==="live"&&a.jsxs("div",{style:cardS,children:[
a.jsxs("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px 14px"},"data-ow":"trip-car",children:[
a.jsxs("div",{style:{minWidth:0,flex:"1 1 150px"},children:[a.jsx("p",{style:{margin:0,fontSize:"19px",fontWeight:800,overflowWrap:"anywhere"},children:first}),(name||col)&&a.jsx("p",{style:{margin:"3px 0 0",fontSize:"15px",color:mut,overflowWrap:"anywhere"},children:[name,col].filter(Boolean).join(" · ")})]}),
plate&&a.jsx("span",{"data-ow":"trip-plate",style:{padding:"8px 12px",borderRadius:"10px",background:"#FFD54A",color:"#17130F",fontSize:"19px",fontWeight:800,letterSpacing:".06em",whiteSpace:"nowrap"},children:plate})]}),
row.drop_label&&a.jsxs("p",{style:{margin:"12px 0 0",fontSize:"15px",lineHeight:1.4,overflowWrap:"anywhere"},"data-ow":"trip-dest",children:[a.jsx("span",{style:{color:mut},children:T("Going to: ","Va hacia: ")}),row.drop_label]}),
!car&&a.jsx("div",{style:{marginTop:"12px"},children:wait(riding?T("The map shows up when we get the car's location.","El mapa aparece cuando recibamos la ubicación del carro."):T("The map opens when the ride starts.","El mapa se abre cuando empiece el viaje."))})]}),
off&&st==="live"&&a.jsx("p",{role:"status",style:{marginTop:"12px",fontSize:"14px",fontWeight:700,color:mut},"data-ow":"trip-offline",children:T("No signal. This is the last update.","Sin señal. Esta es la última actualización.")})]})})}
export{TripShare as default};
