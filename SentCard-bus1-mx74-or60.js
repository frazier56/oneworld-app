/* closed1: cards load for the rider on any request status (polling only while open); the car line auto-scrolls sideways. */
import{j as a,W as t,a as m,s as OWS,A as OWAv,S as OWSc}from"./index-DpAwH6VP.js";
import{OwVerBadge as OWVB}from"./OwVerBadge-v3.js";
import{owClsList as CL,owClsName as CN}from"./data-bus1.js";import{OWMq}from"./OwMarquee-map2-or60.js";import{owColourName as OWCN}from"./owColour-pick2.js";
const WAZE="#33CCFF",GRAY="#8A93A0";
/* our own check marks: one = sent, two = delivered, two in the Waze blue = seen */
export function OwChecks({n,seen,size=18}){const col=seen?"#14b8a6":GRAY,p={fill:"none",stroke:col,strokeWidth:2.2,strokeLinecap:"round",strokeLinejoin:"round"},d="M1.5 8.5 L5.5 12.5 L13 3.5";
return a.jsxs("svg",{"data-ow":"ticks",width:n===2?size*1.3125:size*0.875,height:size,viewBox:n===2?"0 0 21 16":"0 0 14 16","aria-hidden":"true",focusable:"false",style:{flexShrink:0,display:"block"},children:[a.jsx("path",{...p,d}),n===2&&a.jsx("path",{...p,d,transform:"translate(6 0)"})]})}
const tm=(p,ms)=>Promise.race([Promise.resolve(p),new Promise((_,j)=>setTimeout(()=>j(new Error("t")),ms))]);
export function OwUseCards(rid,active,poll=!0){const[st,set]=m.useState({id:null,d:null,err:!1}),[k,setK]=m.useState(0);
m.useEffect(()=>{if(!rid||!active)return;let on=!0,tmr=null;const go=()=>{tm(OWS.rpc("ride_rider_driver_cards",{p_request:rid}),10000).then(r=>{if(!on)return;if(!r||r.error||!Array.isArray(r.data))throw 0;set({id:rid,d:r.data,err:!1})}).catch(()=>{on&&set(q=>({id:rid,d:q.id===rid?q.d:null,err:!0}))}).finally(()=>{on&&poll&&(tmr=setTimeout(go,15000))})};go();return()=>{on=!1;clearTimeout(tmr)}},[rid,active,poll,k]);
return{cards:st.id===rid?st.d:null,err:st.id===rid||st.err?st.err:!1,retry:()=>setK(x=>x+1)}}
const seenSet=new Set();
export function owMarkSeen(rid){if(!rid||seenSet.has(rid))return;seenSet.add(rid);Promise.resolve(OWS.rpc("ride_driver_mark_seen",{p_request:rid})).then(r=>{if(!r||r.error)seenSet.delete(rid)}).catch(()=>seenSet.delete(rid))}
export function OwCancelReq({lang,busy,onCancel}){const[ask,setAsk]=m.useState(!1);
return a.jsx("section",{"data-ow":"sent-cancel",className:"mt-3",children:ask?a.jsxs("div",{role:"alertdialog","aria-label":t(lang,"Cancel this request?","¿Cancelar esta solicitud?"),className:"card !p-4",children:[a.jsx("p",{className:"text-[17px] font-extrabold leading-snug",children:t(lang,"Cancel this request?","¿Cancelar esta solicitud?")}),a.jsx("p",{className:"mt-1 text-[14px] leading-snug opacity-80",children:t(lang,"It is free. No driver has accepted yet.","Es gratis. Ningún conductor ha aceptado todavía.")}),a.jsxs("div",{className:"mt-3 grid gap-2",style:{gridTemplateColumns:"repeat(auto-fit,minmax(142px,1fr))"},children:[a.jsx("button",{type:"button","data-ow":"sent-cancel-keep",disabled:busy,onClick:()=>setAsk(!1),className:"ow-tap ow-edge rounded-xl border text-[15px] font-bold",style:{minHeight:52},children:t(lang,"Keep waiting","Seguir esperando")}),a.jsx("button",{type:"button","data-ow":"sent-cancel-yes",disabled:busy,onClick:onCancel,className:"ow-tap rounded-xl bg-rose-600 text-[15px] font-bold text-white disabled:opacity-50",style:{minHeight:52},children:t(lang,"Yes, cancel","Sí, cancelar")})]})]}):a.jsx("button",{type:"button","data-ow":"sent-cancel-open",disabled:busy,onClick:()=>setAsk(!0),className:"ow-tap w-full rounded-2xl border border-rose-500/60 text-[16px] font-extrabold text-rose-600 dark:text-rose-300",style:{minHeight:56,background:"var(--ow-surface-1,#fff)"},children:t(lang,"Cancel request","Cancelar solicitud")})})}
export function OwSentHead({lang}){return a.jsxs("section",{"data-ow":"sent-head",className:"card mt-4 !p-4",role:"status",children:[
a.jsxs("div",{className:"flex items-center justify-between gap-3",children:[a.jsx("h2",{className:"text-[22px] font-black leading-tight",children:t(lang,"Request sent","Solicitud enviada")}),
a.jsx("span",{"data-ow":"sent-status",className:"shrink-0 rounded-full px-3 py-1 text-[12px] font-extrabold uppercase tracking-wide",style:{background:"rgba(128,136,148,.18)"},children:t(lang,"Pending","Pendiente")})]}),
a.jsx("p",{className:"mt-1.5 text-[14px] leading-snug opacity-80",children:t(lang,"Your request has been sent to the driver. Please give the driver a moment to respond.","Su solicitud fue enviada. Por favor espere la respuesta un momento.")})]})}
export function OwDriverPill({lang,driverId,state,card,name,verified,resp,delivered,children}){const w=typeof innerWidth<"u"&&innerWidth<=340,sz=w?80:96,nm=(((card&&card.full_name)||"").trim()||name||"").replace(/\s+Test\b.*$/,"").trim()||t(lang,"Driver","Conductor"),
cls=card&&card.vehicle_class&&CL.includes(card.vehicle_class)?card.vehicle_class:"comfort",
car=card&&(card.make||card.model)?[card.year,card.make,card.model].filter(Boolean).join(" "):"",
seen=!!(card&&card.seen_at),online=!!(card&&card.online),answered=["quoted","declined","won","lost"].includes(state),
lvl=answered||seen?3:(delivered===!0?2:1);
const label=lvl===3?(answered?null:t(lang,"Seen by driver","Vista")):lvl===2?t(lang,"Delivered","Entregada"):t(lang,"Sent","Enviada");
const sub=state==="sent"?(lvl===3?t(lang,"The driver has opened your request. Waiting for a reply.","Su solicitud fue abierta. Esperando respuesta."):lvl===2?t(lang,"Your request reached the driver's phone. Waiting for a reply.","Su solicitud llegó al otro teléfono. Esperando respuesta."):t(lang,"Sent. The driver will see it in the app.","Enviada. Se verá en la app.")):null;
return a.jsxs("div",{"data-ow":"driver-pill","data-driver":driverId,children:[
a.jsxs("div",{style:{position:"relative",display:"flex",boxSizing:"border-box",minWidth:0,width:"100%",alignItems:"center",gap:10,borderRadius:16,padding:6,background:"linear-gradient(90deg,rgba(13,148,136,.46) 0%,rgba(20,184,166,.24) 45%,rgba(20,184,166,.07) 100%)",border:0,boxShadow:"0 6px 18px rgba(8,60,56,.20), 0 1px 3px rgba(8,60,56,.14)"},children:[
a.jsx(OWAv,{src:card&&card.photo_url,name:nm,size:sz,rounded:card&&card.photo_url?"rounded-2xl":"rounded-full",textSize:"text-[28px]"}),
a.jsxs("div",{className:"min-w-0 flex-1",children:[a.jsxs("div",{style:{paddingRight:card&&card.score!=null?(w?50:60):0},children:[a.jsx("p",{style:{whiteSpace:"nowrap",overflowX:"auto",scrollbarWidth:"none",fontSize:14,fontWeight:700,lineHeight:1.2},children:nm}),
(verified===!0||verified===!1)&&a.jsx("div",{className:"mt-0.5",children:a.jsx(OWVB,{verified,lang})})]}),
car&&a.jsx(OWMq,{as:"p",d:"driver-car",k:driverId+car,s:{marginTop:9,paddingRight:6,fontSize:12,opacity:.8,lineHeight:1.25},c:[CN(lang,cls,!!(card&&card.is_luxury))," · ",car,card.colour?" · "+OWCN(lang,card.colour):""]})]}),
card&&card.score!=null&&!Number.isNaN(Number(card.score))?a.jsx("span",{"data-ow":"pill-score",style:{position:"absolute",top:10,right:10,lineHeight:0},children:a.jsx(OWSc,{score:Number(card.score),size:w?42:50})}):null]}),
a.jsxs("div",{"data-ow":"delivery",className:"mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[13px]",children:[
a.jsx(OwChecks,{n:lvl===1?1:2,seen:lvl===3}),
label&&a.jsx("span",{"data-ow":"delivery-label","data-level":String(lvl),className:"font-bold",style:lvl===3?{color:"#0E7FA6"}:void 0,children:label}),
a.jsxs("span",{"data-ow":"driver-online","data-online":online?"1":"0",className:"inline-flex items-center gap-1.5 font-semibold opacity-80",children:[a.jsx("span",{"aria-hidden":"true",style:{width:8,height:8,borderRadius:99,background:online?"#22C55E":GRAY}}),online?t(lang,"Driver online","Conductor en línea"):t(lang,"Driver offline","Conductor sin conexión")]})]}),
sub&&a.jsx("p",{className:"mt-1 px-1 text-[12.5px] opacity-70",children:sub}),
resp&&a.jsx("p",{"data-ow":"driver-response",className:"mt-1 px-1 text-[13.5px] font-bold",children:resp}),
children]})}
export function OwMapRetry({lang,onRetry}){return a.jsx("button",{type:"button","data-ow":"route-retry",onClick:onRetry,className:"ow-tap ow-edge mt-3 w-full rounded-xl border py-2.5 text-[13.5px] font-bold",children:t(lang,"Try the map again","Intentar el mapa de nuevo")})}
