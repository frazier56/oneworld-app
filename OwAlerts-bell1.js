import{b as LG,u as US,a as l,s as SB,j as a,b7 as H,W as t,X as NAV}from"./index-DpAwH6VP.js";
/* bell1 (Lee, 23 Dec 12:18): one bell for every app. Every alert shows here, and tapping it opens exactly what it is about. */
export function owAlertTo(n){
  let u=String(n&&n.action_url||"").trim(),k=String(n&&n.type||""),m;
  u=u.replace(/^https?:\/\/(app|www)\.oneworldlabs\.ai(?=\/|$)/i,"");
  if(!u.startsWith("/")||u.startsWith("//")||u.includes("\\"))u="";
  if(k.startsWith("identity_")&&(u===""||u==="/"))return"/verify";
  if((m=u.match(/^\/(?:hire-talent|hire|p)\/([^/?#]+)(.*)$/)))return"/social/p/"+m[1];
  if((m=u.match(/^\/discover-events\/([^/?#]+)(.*)$/)))return"/events/e/"+m[1]+(m[2]||"");
  if(/^\/discover-events/.test(u))return"/events";
  if((m=u.match(/^\/app\/events\/([^/?#]+)\/manage(.*)$/)))return"/events/events/"+m[1]+"/manage"+(m[2]||"");
  if((m=u.match(/^\/app\/jobs\/([^/?#]+)(.*)$/)))return"/jobs/j/"+m[1]+(m[2]||"");
  if(/^\/app(\/|$|\?)/.test(u)){const e=/^event/.test(k);u=u.replace(/^\/app\/events\b/,"/events/events").replace(/^\/app\/tickets\b/,"/events/tickets").replace(/^\/app\/my-jobs\b/,"/jobs/jobs").replace(/^\/app\/jobs\b/,"/jobs/find").replace(/^\/app\/home\b/,e?"/events":"/jobs").replace(/^\/app\/(calendar|messages|wallet|reviews|settings|qr|plans|pricing)\b/,(e?"/events/":"/jobs/")+"$1").replace(/^\/app(?=\/|$|\?)/,e?"/events":"/jobs")}
  return u||null
}
const RIDE=[["Ride request","Solicitud de viaje"],["Return ride request","Solicitud de viaje de regreso"],["As soon as possible","Lo antes posible"]];
const ride=(x,es)=>x.split(" · ").map(p=>{for(const r of RIDE)if(p===r[0]||p===r[1])return r[es?1:0];let m=/^(\d+) (stops|paradas)$/.exec(p);if(m)return m[1]+(es?" paradas":" stops");m=/^(Round trip total|Total ida y vuelta) (.*)$/.exec(p);return m?(es?"Total ida y vuelta ":"Round trip total ")+m[2]:p}).join(" · ");
export function owAlertText(v,n,es){
  const x=String(v||""),two=x.split(" · ");
  if(n&&n.type==="message_received")return v===n.body&&!/^(Photo or file|Shared something with you) · /.test(x)?x:(two.length===2?two[es?1:0]:x);
  if(/^(oneride|identity)_/.test(n&&n.type||""))return x;
  if(two.length===2)return two[es?1:0];
  if(/^ride_/.test(n&&n.type||""))return ride(x,es);
  return window.owLP?window.owLP(x,n):x
}
export function OwAlerts({top,pad}){
  const{lang:e}=LG(),{userId:u}=US(),nav=NAV(),es=e!=="en"&&(e==="es"||e==="co"||t(e,0,1)===1),[s,sS]=l.useState({u:null}),[n,sN]=l.useState(0),[bz,sB]=l.useState(!1),[er,sE]=l.useState(!1),lim=l.useRef(50);
  l.useEffect(()=>{if(!u){sS({u});return}let on=!0;const go=async()=>{let r;try{r=await SB.from("notifications").select("id, type, title, body, metadata, action_url, read_at, created_at").eq("user_id",u).order("created_at",{ascending:!1}).limit(lim.current)}catch{r={error:1}}on&&sS(o=>r&&!r.error?{u,rows:r.data||[]}:{u,rows:o.u===u?o.rows:void 0,bad:!0})};void go();const i=setInterval(go,3e4),v=()=>document.visibilityState==="visible"&&void go();document.addEventListener("visibilitychange",v);return()=>{on=!1;clearInterval(i);document.removeEventListener("visibilitychange",v)}},[u,n]);
  const rows=s.u===u?s.rows:void 0,un=(rows||[]).filter(x=>!x.read_at).length,rang=()=>{try{window.dispatchEvent(new Event("ow-notifications-changed"))}catch{}},
    when=v=>{try{return new Date(v).toLocaleString(es?"es-CO":e==="en"?"en-US":e,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}).replace(/\s([ap])\.\s?m\./i,"\u00a0$1.\u00a0m.")}catch{return""}};
  async function open(x){const to=owAlertTo(x);if(!x.read_at){const at=new Date().toISOString();sS(o=>({...o,rows:(o.rows||[]).map(r=>r.id===x.id?{...r,read_at:at}:r)}));Promise.resolve(SB.from("notifications").update({read_at:at}).eq("id",x.id).eq("user_id",u)).then(rang,()=>{})}to&&nav(to)}
  async function all(){if(bz)return;sB(!0);sE(!1);const at=new Date().toISOString();let r;try{r=await SB.from("notifications").update({read_at:at}).eq("user_id",u).is("read_at",null)}catch{r={error:1}}sB(!1);if(r&&r.error)return sE(!0);sS(o=>({...o,rows:(o.rows||[]).map(x=>({...x,read_at:x.read_at||at}))}));rang()}
  return a.jsxs("div",{className:"pb-10 "+(pad||""),"data-ow":"alerts",children:[a.jsx(H,{children:t(e,"Notifications","Notificaciones")}),top||null,
    un?a.jsx("div",{style:{display:"flex",justifyContent:"flex-end"},children:a.jsx("button",{type:"button","data-ow":"alerts-all",disabled:bz,onClick:()=>void all(),className:"text-[13.5px] font-bold text-teal-deep dark:text-teal disabled:opacity-50",style:{minHeight:44},children:t(e,"Mark all as read","Marcar todo como leído")})}):null,
    er?a.jsx("p",{role:"alert",className:"text-[13.5px] font-bold text-rose-600 dark:text-rose-300",children:t(e,"That did not save. Try again.","No se guardó. Intente de nuevo.")}):null,
    a.jsxs("div",{className:"mt-2 space-y-2",children:[
      s.bad?a.jsxs("p",{role:"alert","data-ow":"alerts-bad",className:"card p-4 text-[14px]",children:[t(e,"Your notifications did not load. ","Sus notificaciones no cargaron. "),a.jsx("button",{type:"button",onClick:()=>sN(x=>x+1),className:"font-bold underline",style:{minHeight:44},children:t(e,"Try again","Intentar de nuevo")})]}):null,
      !u?a.jsx("p",{className:"card p-6 text-center text-[14px]",children:t(e,"Sign in to see your notifications.","Inicie sesión para ver sus notificaciones.")}):rows===void 0?(s.bad?null:[0,1,2].map(x=>a.jsx("div",{className:"card ow-shimmer h-16"},x))):rows.length===0?a.jsx("p",{className:"card p-8 text-center text-[14px] font-bold",children:t(e,"Nothing yet.","Nada todavía.")}):null,
      (rows||[]).map(x=>{const to=owAlertTo(x),b=owAlertText(x.body,x,es);return a.jsxs(to?"button":"div",{...(to?{type:"button"}:{}),"data-ow":"alert-row","data-read":x.read_at?"1":"0","data-to":to||"",onClick:()=>void open(x),className:"card ow-tap",style:{display:"flex",width:"100%",alignItems:"flex-start",gap:12,padding:"12px 14px",textAlign:"left",opacity:x.read_at?.78:1},children:[
        a.jsx("span",{"aria-hidden":!0,style:{width:9,height:9,borderRadius:99,flex:"0 0 auto",marginTop:6,background:x.read_at?"transparent":"#14b8a6"}}),
        a.jsxs("span",{style:{minWidth:0,flex:1},children:[x.read_at?null:a.jsx("span",{className:"sr-only",children:t(e,"New. ","Nueva. ")}),a.jsx("span",{className:"text-[14px] font-bold",style:{display:"block",overflowWrap:"anywhere"},children:owAlertText(x.title,x,es)}),b?a.jsx("span",{className:"text-[13px]",style:{display:"block",marginTop:2,opacity:.76,whiteSpace:"pre-line",overflowWrap:"anywhere"},children:b}):null,a.jsx("span",{className:"text-[12px]",style:{display:"block",marginTop:4,opacity:.6},children:when(x.created_at)})]}),
        to?a.jsx("span",{"aria-hidden":!0,className:"text-[20px]",style:{flex:"0 0 auto",alignSelf:"center",opacity:.5,lineHeight:1},children:"›"}):null]},x.id)}),
      rows&&rows.length>=lim.current&&lim.current<200?a.jsx("button",{type:"button","data-ow":"alerts-more",onClick:()=>{lim.current+=50;sN(x=>x+1)},className:"card w-full text-[14px] font-bold",style:{minHeight:48},children:t(e,"Show older","Ver anteriores")}):null]})]})
}
export default function(){return a.jsx(OwAlerts,{})}
