import{d$ as O,u as R,e0 as P,l as j,e1 as D,s as OBS,j as e,aM as I,b7 as _,L as m,y as x,dh as b,a as RX}from"./index-DpAwH6VP.js";import{l as A,m as N,p as B}from"./moneyRows-CIsyPFY1.js";const OBSU=RX.lazy(()=>import("./Setup-DS5yFa4V-lng1-ob6.js"));
function OBF(p){const{copy:s}=O();return e.jsxs("div",{className:"pb-10","data-ow":"ob-first-setup",children:[e.jsx("p",{className:"mb-3 text-[14px] opacity-75",children:s("Start with your profile. It is the first thing customers see.","Empiece con su perfil. Es lo primero que ven sus clientes.")}),e.jsx(RX.Suspense,{fallback:e.jsx("p",{className:"py-8 text-center text-sm opacity-60",children:s("Loading…","Cargando…")}),children:e.jsx(OBSU,{onCreated:p.onCreated})})]})}
function OBG(p){
 const{copy:s}=O(),biz=p.biz,uid=p.uid,sk="ob-gs:"+uid+":"+biz.id,tk="ob-tour1:"+uid+":"+biz.id,shk="ob-share:"+uid+":"+biz.id;
 const[st,setSt]=RX.useState(()=>{try{return JSON.parse(localStorage.getItem(sk)||"{}")}catch{return{}}});
 const[tour,setTour]=RX.useState(-1),[box,setBox]=RX.useState(null);
 const save=n=>{setSt(n);try{localStorage.setItem(sk,JSON.stringify(n))}catch{}};
 const[md,setMd]=RX.useState(null),[sb,setSb]=RX.useState(null);
 const[pf,setPf]=RX.useState(null),[shared,setShared]=RX.useState(()=>{try{return localStorage.getItem(shk)==="1"}catch{return!1}}),[msg,setMsg]=RX.useState("");
 const load=()=>{OBS.from("media_posts").select("id,media_type").eq("user_id",uid).eq("moderation_status","visible").limit(50).then(r=>{if(r.error){setMd(0);return}const d=r.data||[];setMd({n:d.length,img:d.filter(x=>!/video/i.test(String(x.media_type||""))).length})},()=>setMd(0));OBS.from("profiles").select("photo_url").eq("id",uid).maybeSingle().then(r=>{setPf(r&&!r.error&&r.data&&r.data.photo_url?1:0)},()=>setPf(0));OBS.from("ob_entries").select("id").eq("kind","in").is("removed_at",null).limit(1).then(r=>{if(!r.error)setSb(r.data||[])},()=>{})};
 const doShare=async()=>{const url=location.origin+x("onebusiness","/p/"+encodeURIComponent(uid)),ttl=biz.name||biz.legal_name||"One Business";let ok=!1,cp=!1,ab=!1;const cb=navigator.clipboard&&navigator.clipboard.writeText,clip=async()=>{await navigator.clipboard.writeText(url);ok=!0;cp=!0};try{if(navigator.share){try{await navigator.share({title:ttl,url});ok=!0}catch(er){if(er&&er.name==="AbortError")ab=!0;else if(cb)await clip()}}else if(cb)await clip()}catch{}
  if(ok){try{localStorage.setItem(shk,"1")}catch{}setShared(!0);setMsg(cp?s("Link copied.","Enlace copiado."):"")}else if(ab)setMsg("");else setMsg(s("Could not share. Try again.","No se pudo compartir. Intente de nuevo."))};
 RX.useEffect(()=>{load();const v=()=>{document.visibilityState==="visible"&&load()};document.addEventListener("visibilitychange",v);window.addEventListener("focus",v);return()=>{document.removeEventListener("visibilitychange",v);window.removeEventListener("focus",v)}},[uid]);
 /* ob6: the step is the first sale, not a service */const subOk=Array.isArray(sb)||!!p.sold,sold=!!p.sold||!!(Array.isArray(sb)&&sb.length);
 const items=[
  {k:"website",done:!!biz.website,to:x("onebusiness","/services?edit=1"),t:s("Add your website","Agregue su sitio web"),d:s("So customers can find you","Para que sus clientes lo encuentren"),tip:s("Add your website. Customers trust a business they can look up.","Agregue su sitio web. Los clientes confían en un negocio que pueden consultar.")},
  {k:"photo",done:!!pf,to:x("onebusiness","/profile"),t:s("Add a profile photo or logo","Agregue una foto de perfil o logo"),d:s("Photos build trust faster","Las fotos generan confianza más rápido"),tip:s("Add your logo and photos here. A profile with photos gets noticed.","Agregue su logo y fotos aquí. Un perfil con fotos se nota más.")},
  {k:"feed",done:!!(md&&md.n>0),to:"/feed",t:s("Post to the feed","Publique en el feed"),d:s("Free advertising to people nearby","Publicidad gratis para personas cercanas"),tip:s("Post to the feed. It is free advertising to people nearby.","Publique en el feed. Es publicidad gratis para personas cercanas.")},
  {k:"sale",done:sold,to:x("onebusiness","/sell"),t:s("Write down your first sale","Anote su primera venta"),d:s("Even cash. It takes one minute","Aunque sea en efectivo. Toma un minuto"),tip:s("Write down what came in today. We add up your month for you.","Anote lo que entró hoy. Nosotros le sumamos el mes.")},
  {k:"share",done:shared,act:1,t:s("Share your page","Comparta su página"),d:s("One tap to send it to customers","Un toque para enviarla a sus clientes"),tip:s("Share your page with customers. It takes one tap.","Comparta su página con sus clientes. Toma un toque.")}
 ];
 const left=items.filter(i=>!i.done).length,ready=md!==null&&pf!==null&&subOk,show=!st.hide&&left>0&&(subOk||items.some(i=>!i.done&&i.k!=="sale"));
 RX.useEffect(()=>{if(!ready)return;try{if(localStorage.getItem(tk))return;if(left===0){localStorage.setItem(tk,"1");return}if(!st.hide){localStorage.setItem(tk,"1");setTour(0)}}catch{}},[tk,ready,left,st.hide]);
 RX.useEffect(()=>{if(left===0&&tour>=0){setTour(-1);setBox(null)}},[left,tour]);
 RX.useLayoutEffect(()=>{
  if(tour<0||!items[tour])return;
  const el=document.querySelector('[data-ow="gs-'+items[tour].k+'"]');
  if(!el){setBox(null);return}
  el.scrollIntoView({block:"center"});
  const m=()=>{const r=el.getBoundingClientRect();setBox({t:r.top,l:r.left,w:r.width,h:r.height})};
  m();const id=setTimeout(m,250);window.addEventListener("resize",m);window.addEventListener("scroll",m,!0);
  return()=>{clearTimeout(id);window.removeEventListener("resize",m);window.removeEventListener("scroll",m,!0)}
 },[tour]);
 const stop=()=>{setTour(-1);setBox(null)};
 const dk=typeof document!=="undefined"&&document.documentElement.classList.contains("dark"),pc=dk?{bg:"#151B2B",fg:"#FAFAF8",mu:"#B8C2D4"}:{bg:"#FFFFFF",fg:"#0B0F1A",mu:"#475569"};
 const vh=typeof window!=="undefined"?window.innerHeight:800;
 const below=box?box.t+box.h+190<vh:!0;
 return e.jsxs(e.Fragment,{children:[
  show&&e.jsxs("section",{"data-ow":"ob-getstarted","aria-label":s("Get started","Primeros pasos"),className:"card mt-3 !p-4",children:[
   e.jsxs("div",{className:"flex items-start gap-3",children:[e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsx("h2",{className:"text-[17px] font-extrabold leading-tight",children:s("Get started","Primeros pasos")}),e.jsx("p",{className:"mt-0.5 text-[13px] opacity-70",children:s(left+" of 5 steps left","Faltan "+left+" de 5 pasos")})]}),
    e.jsx("button",{type:"button",onClick:()=>setTour(0),className:"ow-edge ow-tap shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-semibold",children:s("Take the tour","Ver la guía")})]}),
   e.jsx("ul",{className:"mt-3 space-y-2",children:items.map(i=>e.jsx("li",{children:e.jsxs(i.act?"button":m,{...(i.act?{type:"button",onClick:doShare,className:"ow-tap flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-ink/20 dark:border-white/25 px-3 py-2 text-left"}:{to:i.to,className:"ow-tap flex min-h-[56px] items-center gap-3 rounded-2xl border border-ink/20 dark:border-white/25 px-3 py-2"}),"data-ow":"gs-"+i.k,children:[
    e.jsx("span",{"aria-hidden":"true",className:"grid h-7 w-7 shrink-0 place-items-center rounded-full text-[15px] font-bold "+(i.done?"bg-brand text-white":"border-2 border-ink/20 dark:border-white/25"),children:i.done?"✓":""}),
    e.jsxs("span",{className:"min-w-0 flex-1",children:[e.jsx("span",{className:"block text-[15px] font-bold leading-snug",children:i.t}),e.jsx("span",{className:"block text-[12.5px] leading-snug opacity-65",children:i.d}),i.note&&e.jsx("span",{className:"block text-[12px] leading-snug opacity-65",children:i.note})]}),
    e.jsx("span",{"aria-hidden":"true",className:"opacity-40",children:"›"}),
    i.done&&e.jsx("span",{className:"sr-only",children:s(" (done)"," (hecho)")})]})},i.k))}),
   e.jsx("button",{type:"button",onClick:()=>save({...st,hide:1}),className:"ow-tap mt-2 w-full py-2 text-[13px] font-semibold opacity-70",children:s("Hide this list","Ocultar esta lista")})]}),
  msg&&e.jsx("p",{role:"status","data-ow":"gs-msg",className:"mt-3 text-center text-[13px] font-semibold",children:msg}),
  tour>=0&&items[tour]&&e.jsxs("div",{role:"dialog","aria-modal":"true","aria-label":s("Guide","Guía"),"data-ow":"ob-tour",style:{position:"fixed",inset:0,zIndex:90},children:[
   box?e.jsx("div",{style:{position:"fixed",top:box.t-6,left:box.l-6,width:box.w+12,height:box.h+12,borderRadius:18,boxShadow:"0 0 0 9999px rgba(11,15,26,.62)",border:"2px solid #14B8A6",pointerEvents:"none"}}):e.jsx("div",{style:{position:"fixed",inset:0,background:"rgba(11,15,26,.62)"}}),
   e.jsxs("div",{style:{position:"fixed",left:16,right:16,margin:"0 auto",maxWidth:360,background:pc.bg,color:pc.fg,...(below?{top:box?box.t+box.h+16:"30%"}:{bottom:Math.max(16,vh-(box?box.t:0)+16)})},className:"rounded-3xl p-4 shadow-2xl","data-theme":dk?"dark":"light",children:[
    e.jsx("p",{style:{color:pc.mu},className:"text-[12px] font-bold uppercase tracking-wide",children:s((tour+1)+" of "+items.length,(tour+1)+" de "+items.length)}),
    e.jsx("p",{style:{color:pc.fg},className:"mt-1 text-[16px] font-bold leading-snug",children:items[tour].tip}),
    e.jsxs("div",{className:"mt-4 flex items-center justify-between gap-3",children:[
     e.jsx("button",{type:"button",onClick:stop,style:{color:pc.mu},className:"ow-tap rounded-xl px-3 py-2 text-[14px] font-semibold",children:s("Skip tour","Omitir guía")}),
     e.jsx("button",{type:"button",onClick:()=>tour+1<items.length?setTour(tour+1):stop(),className:"btn-primary !px-6",children:tour+1<items.length?s("Next","Siguiente"):s("Got it","Entendido")})]})]})]})]})}
const $=["awaiting_info","quoted","ready_for_review","failed"],g=(s,i)=>s.replace(/\{(\w+)\}/g,(t,o)=>String(i[o]??""));function E(s,i,t){return new Intl.NumberFormat(t==="en"?"en-US":t==="es"||t==="co"?"es-CO":t,{style:"currency",currency:i,currencyDisplay:"code",maximumFractionDigits:i==="COP"?0:2}).format(s)}function F(s,i){const t=Date.now(),o=864e5;let r=0,d=0,p=0;for(const a of s){if(a.currency!==i||a.state==="refunded")continue;const l=new Date(a.occurred_at).getTime();a.direction==="in"&&l>=t-30*o?r+=a.amount:a.direction==="in"&&l>=t-60*o?d+=a.amount:a.direction==="out"&&l>=t-30*o&&(p+=a.amount)}return{earned:r,last:d,out:p}}export{g as fill,E as money,OBF,OBG,OBNAT};

function OBNAT(){try{const c=globalThis.Capacitor;return!!(c&&typeof c=="object"&&c.isNativePlatform&&c.isNativePlatform())}catch{return!1}}
