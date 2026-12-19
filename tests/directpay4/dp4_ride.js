/* ===== DIRECTPAY4: rider pay shortcuts + driver "Payment received" for rides paid directly. Moves no money, takes no fee. ===== */
/* DIRECTPAY4: ride-keyed loading/error/ok state with a read-only Retry, refetch on focus/online/pageshow/visible, late results fenced by a sequence number, a verified amount is kept through a later failed read, state cleared when the ride or the eligibility changes. DIRECTPAY3 base: the driver's receipt amount for a ride paid directly. Reads the canonical paid_amount column on the ride row (the same row the app already reads);
   driver_amount / payout_status stay NULL and nothing here touches in-app payout fields. The shared money loader strips paid_amount for drivers, so it is read here. */
function OWdpPaidAmt(e){const on=!!e&&e.payment_rail==="direct"&&e.payment_status==="paid"&&e.paid_amount==null&&e.driver_amount==null,id=e&&e.id;
const[st,setSt]=m.useState({k:"load",id:null}),seq=m.useRef(0);
const load=m.useCallback(()=>{if(!on||!id)return;const my=++seq.current;
Promise.resolve(OWS.from("ride_requests").select("id, paid_amount").eq("id",id).maybeSingle()).then(({data:d,error:x})=>{if(my!==seq.current)return;
if(x){setSt(p=>p.id===id&&p.k==="ok"?p:{k:"err",id});return}
const n=d?Number(d.paid_amount):NaN;setSt(Number.isFinite(n)&&n>0?{k:"ok",id,n}:{k:"none",id})}).catch(()=>{if(my===seq.current)setSt(p=>p.id===id&&p.k==="ok"?p:{k:"err",id})})},[on,id]);
m.useEffect(()=>{if(!on){seq.current++;setSt({k:"load",id:null});return}load();
const f=()=>{document.visibilityState!=="hidden"&&load()};
window.addEventListener("focus",f);window.addEventListener("online",f);window.addEventListener("pageshow",f);document.addEventListener("visibilitychange",f);
return()=>{seq.current++;window.removeEventListener("focus",f);window.removeEventListener("online",f);window.removeEventListener("pageshow",f);document.removeEventListener("visibilitychange",f)}},[load,on]);
const cur=st.id===id?st:{k:"load",id};
return{n:cur.k==="ok"?cur.n:null,failed:on&&cur.k==="err",retry:load}}
const OWDPM=["paypal","wise","zelle","nequi","bancolombia"];
const OWDPN=(k,l)=>k==="cash"?t(l,"Cash","Efectivo"):k==="paypal"?"PayPal":k==="wise"?"Wise":k==="zelle"?"Zelle":k==="nequi"?"Nequi":k==="bancolombia"?"Bancolombia":t(l,"Other","Otro");
const OWDPABSENT=x=>/PGRST202|42883|Could not find the function|does not exist/i.test(String(x&&x.message||"")+" "+String(x&&x.code||""));
const OWDPHOST={paypal:["paypal.me","www.paypal.me","paypal.com","www.paypal.com"],wise:["wise.com","www.wise.com"]};
function OWdpLink(k,h,ride){if(k!=="paypal"&&k!=="wise")return null;let u;try{u=new URL(String(h))}catch{return null}
if(u.protocol!=="https:"||u.username||u.password||u.port||!OWDPHOST[k].includes(u.hostname.toLowerCase()))return null;
let s=u.origin+u.pathname.replace(/\/+$/,"");
if(k==="paypal"&&/^(www\.)?paypal\.me$/i.test(u.hostname)&&ride&&ride.currency==="USD"&&Number(ride.agreed_amount)>0&&u.pathname.split("/").filter(Boolean).length===1)s+="/"+Number(ride.agreed_amount).toFixed(2).replace(/\.00$/,"")+"USD";
return s}
async function OWdpCopy(x){try{await navigator.clipboard.writeText(x);return!0}catch{try{const q=document.createElement("textarea");q.value=x;q.setAttribute("readonly","");q.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";document.body.appendChild(q);q.select();const k=document.execCommand("copy");q.remove();return!!k}catch{return!1}}}
function OWdpUse(e){const on=e.payment_rail==="direct"&&(e.status==="booked"||e.status==="in_progress"||e.status==="completed");
const[st,setSt]=m.useState({k:"load",id:e.id}),seq=m.useRef(0);
const load=m.useCallback(()=>{if(!on)return;const my=++seq.current,id=e.id;
Promise.resolve(OWS.rpc("ride_direct_payment_get",{p_ride:id})).then(({data:d,error:x})=>{if(my!==seq.current)return;
if(x){setSt(p=>p.id===id&&p.k==="rec"?p:OWDPABSENT(x)?{k:"absent",id}:{k:"err",id});return}
setSt(d&&d.method?{k:"rec",id,rec:d}:{k:"none",id})}).catch(()=>{if(my===seq.current)setSt(p=>p.id===id&&p.k==="rec"?p:{k:"err",id})})},[e.id,on]);
m.useEffect(()=>{if(!on)return;load();const f=()=>{document.visibilityState!=="hidden"&&load()},iv=setInterval(f,2e4);
window.addEventListener("focus",f);window.addEventListener("online",f);window.addEventListener("pageshow",f);document.addEventListener("visibilitychange",f);
return()=>{seq.current++;clearInterval(iv);window.removeEventListener("focus",f);window.removeEventListener("online",f);window.removeEventListener("pageshow",f);document.removeEventListener("visibilitychange",f)}},[load,on]);
let cur=st.id===e.id?st:{k:"load",id:e.id};
if(on&&e.payment_status==="paid"&&cur.k!=="rec")cur={k:"rec",id:e.id,rec:{method:null,amount:e.paid_amount,recorded_at:e.paid_at}};
return{on,st:cur,load,set:r=>setSt({k:"rec",id:e.id,rec:r})}}
function OWdpMethods(rideId,on){const[s,setS]=m.useState({k:"load"}),seq=m.useRef(0);
const load=m.useCallback(()=>{if(!on)return;const my=++seq.current;
Promise.resolve(OWS.rpc("ride_direct_methods",{p_ride:rideId})).then(({data:d,error:x})=>{if(my!==seq.current)return;
if(x){setS(OWDPABSENT(x)?{k:"absent"}:{k:"err"});return}
const l=(Array.isArray(d)?d:[]).filter(r=>r&&OWDPM.includes(r.method_type)&&typeof r.handle==="string"&&r.handle.trim()).sort((p,q)=>OWDPM.indexOf(p.method_type)-OWDPM.indexOf(q.method_type));
setS({k:"ok",list:l})}).catch(()=>{my===seq.current&&setS({k:"err"})})},[rideId,on]);
m.useEffect(()=>{setS({k:"load"});load();return()=>{seq.current++}},[load]);
return[s,load]}
function OWdpPaid({ride:e,isRider:o,lang:l,money:r,other:i,rec:d}){const when=d.recorded_at?new Date(d.recorded_at).toLocaleString(l==="en"?"en":l==="co"?"es-CO":l,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}):"";
const amt=r(Number(d.amount)>0?Number(d.amount):e.agreed_amount).replace(/ /g," ");
return a.jsxs("section",{className:"card mt-3 space-y-1 !p-4","data-ow":"direct-paid",role:"status",children:[
a.jsxs("div",{className:"flex items-center gap-2",children:[a.jsx("span",{className:"rounded-full border border-teal/50 bg-teal/[0.08] px-3 py-1 text-[13px] font-extrabold",children:t(l,"Paid","Pagado")}),a.jsx("span",{className:"text-[13px] font-bold opacity-70",children:(d.method?OWDPN(d.method,l):"")+(d.method&&when?" · ":"")+when})]}),
a.jsx("p",{className:"text-[13.5px] font-bold",children:o?c(l,"You paid {0} {1} directly.","Usted le pagó {1} directamente a {0}.",[i,amt]):c(l,"{0} paid you {1} directly.","{0} le pagó {1} directamente.",[i,amt])}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-60",children:t(l,"Paid outside the app. One World charged no fee.","Pagado fuera de la app. One World no cobró comisión.")})]})}
function OWdpRider({ride:e,lang:l,money:r,other:i}){const[ms,reload]=OWdpMethods(e.id,!0),[cp,setCp]=m.useState(null),tm=m.useRef(0);
m.useEffect(()=>()=>clearTimeout(tm.current),[]);
const amt=r(e.agreed_amount).replace(/ /g," ");
const doCopy=async(k,h)=>{const ok=await OWdpCopy(h);if(!ok)return;setCp(k);clearTimeout(tm.current);tm.current=setTimeout(()=>setCp(null),2200)};
if(ms.k==="absent")return null;
const list=ms.k==="ok"?ms.list:[];
return a.jsxs("section",{className:"card mt-3 space-y-3 !p-4","data-ow":"direct-pay",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:t(l,"Pay the driver directly","Pague directamente al conductor")}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:c(l,"One World does not charge you for this payment. Pay {0} to {1}, then {1} marks it received.","One World no le cobra por este pago. Pague {0} a {1}; luego {1} lo marca como recibido.",[amt,i])}),
ms.k==="load"?a.jsx("div",{className:"ow-shimmer h-[56px] rounded-xl","aria-busy":"true"}):null,
ms.k==="err"?a.jsx("button",{type:"button",onClick:reload,className:"ow-tap ow-edge min-h-[44px] w-full rounded-xl border text-[14px] font-bold",children:t(l,"Try again","Intentar de nuevo")}):null,
ms.k==="ok"&&list.length===0?a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70","data-ow":"direct-pay-none",children:c(l,"{0} has not added a payment method yet. Ask in the ride chat, or pay in cash.","{0} aún no agregó un medio de pago. Pregunte en el chat del viaje, o pague en efectivo.",[i])}):null,
list.map(x=>{const k=x.method_type,h=x.handle.trim(),lk=OWdpLink(k,h,e),show=lk?h.replace(/^https:\/\//,"").replace(/\/+$/,""):h;
if((k==="paypal"||k==="wise")&&!lk)return null;
return a.jsxs("div",{className:"flex items-center gap-3 rounded-xl border border-ink/10 p-3 dark:border-white/[0.12]","data-ow":"direct-pay-method","data-method":k,children:[
a.jsxs("div",{className:"min-w-0 flex-1",children:[a.jsx("p",{className:"text-[13.5px] font-black",children:OWDPN(k,l)}),a.jsx("p",{className:"truncate text-[12px] opacity-65",children:show})]}),
lk?a.jsx("a",{href:lk,target:"_blank",rel:"noopener noreferrer",className:"btn-primary shrink-0 px-4 py-2 text-[13px]","data-ow":"direct-pay-open",children:c(l,"Open {0}","Abrir {0}",[OWDPN(k,l)])}):a.jsx("button",{type:"button",onClick:()=>void doCopy(k,h),className:"btn-ghost shrink-0 px-4 py-2 text-[13px]","data-ow":"direct-pay-copy",children:cp===k?t(l,"Copied","Copiado"):t(l,"Copy","Copiar")})]},k)}),
a.jsx("p",{className:"text-[11.5px] leading-snug opacity-60",children:t(l,"This turns to Paid when the driver confirms the money arrived. One World does not hold or guarantee direct payments.","Esto pasa a Pagado cuando el conductor confirma que llegó el dinero. One World no retiene ni garantiza los pagos directos.")})]})}
function OWdpDriver({ride:e,lang:l,money:r,other:i,dp:d}){const[pick,setPick]=m.useState(null),[busy,setBusy]=m.useState(!1),[err,setErr]=m.useState(""),lock=m.useRef(!1);
const started=e.status==="in_progress"||e.status==="completed";
if(!started)return null;
const amt=r(e.agreed_amount).replace(/ /g," ");
const go=async()=>{if(lock.current||!pick)return;lock.current=!0;setBusy(!0);setErr("");
try{const{data:x,error:y}=await OWS.rpc("ride_direct_payment_record",{p_ride:e.id,p_method:pick});
if(y)throw y;
if(x&&x.method)d.set(x);else{d.load();setErr(t(l,"We could not confirm that was saved. Try again.","No pudimos confirmar que se guardó. Intente de nuevo."))}}
catch(z){const s=String(z&&z.message||"");setErr(/not started|has not started/i.test(s)?t(l,"The ride has not started yet.","El viaje aún no ha empezado."):/turned off/i.test(s)?t(l,"Confirming direct payments is paused right now. Try again later.","Confirmar pagos directos está en pausa por ahora. Intente más tarde."):/in progress|still open/i.test(s)?t(l,"A card or app payment on this ride has not finished yet. Try again in a few minutes. If it stays this way, contact OneRide support.","Un pago con tarjeta o en la app de este viaje aún no termina. Intente de nuevo en unos minutos. Si sigue así, contacte a soporte de OneRide."):t(l,"That did not save. Try again.","No se guardó. Intente de nuevo."));d.load()}
finally{lock.current=!1;setBusy(!1)}};
const opts=["cash","paypal","wise","zelle","nequi","bancolombia","other"];
return a.jsxs("section",{className:"card mt-3 space-y-3 !p-4","data-ow":"direct-record",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:c(l,"{0} pays you directly: {1}.","{0} le paga directamente: {1}.",[i,amt])}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(l,"Pick how you were paid, then tap Payment received. One World takes no fee.","Elija cómo le pagaron y toque Pago recibido. One World no cobra comisión.")}),
a.jsx("div",{className:"flex flex-wrap gap-2",role:"group","aria-label":t(l,"How you were paid","Cómo le pagaron"),children:opts.map(k=>a.jsx("button",{type:"button",disabled:busy,"aria-pressed":pick===k,"data-ow":"direct-method-chip","data-method":k,onClick:()=>setPick(k),className:"ow-tap ow-edge min-h-[40px] rounded-full border px-3 text-[13px] font-bold disabled:opacity-50 "+(pick===k?"border-teal/60 bg-teal/[0.12]":""),children:OWDPN(k,l)},k))}),
err?a.jsx("p",{role:"alert",className:"rounded-xl bg-red-500/10 p-2.5 text-[12.5px] font-bold text-red-600 dark:text-red-300",children:err}):null,
a.jsx("button",{type:"button",disabled:busy||!pick,"aria-busy":busy?"true":void 0,onClick:()=>void go(),"data-ow":"direct-received",className:"btn-primary min-h-[44px] w-full disabled:opacity-50",children:busy?t(l,"Saving…","Guardando…"):t(l,"Payment received","Pago recibido")})]})}
function OWdpView({ride:e,isRider:o,lang:l,money:r,other:i,dp:d}){if(!d.on||d.st.k==="absent"||d.st.k==="load")return null;
if(d.st.k==="rec")return a.jsx(OWdpPaid,{ride:e,isRider:o,lang:l,money:r,other:i,rec:d.st.rec});
if(d.st.k==="err")return null;
return o?a.jsx(OWdpRider,{ride:e,lang:l,money:r,other:i}):a.jsx(OWdpDriver,{ride:e,lang:l,money:r,other:i,dp:d})}
function pt(P){const e=P.ride,d=OWdpUse(e),v=a.jsx(OWdpView,{ride:e,isRider:P.isRider,lang:P.lang,money:P.money,other:P.other,dp:d});
if(d.on&&d.st.k==="rec")return v;
return a.jsxs(a.Fragment,{children:[a.jsx(OWpt0,P),v]})}
/* ===== end DIRECTPAY4 ===== */
