import{a as m,s as OWS,b as OWL,W as t,j as a,c as fmt}from"./index-DpAwH6VP.js";
/* DIRECTPAY3: Ride-only direct-payment handles. Own table (ride_direct_handles); never reads or writes payment_methods.
   A saved row here IS the explicit choice to show that handle to riders booked with you on Ride; Remove revokes it. */
const KINDS=["paypal","wise","zelle","nequi","bancolombia"];
const NAME=k=>k==="paypal"?"PayPal":k==="wise"?"Wise":k==="zelle"?"Zelle":k==="nequi"?"Nequi":"Bancolombia";
const L={paypal:["paypal.me","www.paypal.me","paypal.com","www.paypal.com"],wise:["wise.com","www.wise.com"]};
function zel(e){const i=e.trim().replace(/\s+/g,"");if(!i)return null;if(/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/.test(i)&&i.length<=120)return i.toLowerCase();const h=i.replace(/[()\-.]/g,"").replace(/^\+?1/,"");return/^[2-9]\d{2}[2-9]\d{6}$/.test(h)&&/^[+\d()\-.]+$/.test(i)?"+1"+h:null}
function norm(k,e){if(k==="zelle")return zel(e);
if(k==="nequi"){const n=e.replace(/[\s().+-]/g,"").replace(/^57(?=3\d{9}$)/,"");return/^3\d{9}$/.test(n)?n:null}
if(k==="bancolombia"){const n=e.replace(/[\s.-]/g,"");return/^\d{9,16}$/.test(n)?n:null}
const h=e.trim().replace(/\s+/g,"");if(!h)return null;
if(/^https?:\/\//i.test(h)){let p;try{p=new URL(h)}catch{return null}
if(p.protocol!=="https:"&&p.protocol!=="http:"||p.username||p.password||p.port||!L[k].includes(p.hostname.toLowerCase().replace(/\.$/,"")))return null;
const o=`https://${p.hostname.toLowerCase().replace(/\.$/,"")}${p.pathname}${p.search}`;return o.length<=200&&/^https:\/\/[^\s]+$/.test(o)&&p.pathname.length>1?o:null}
let y=h.replace(/^@/,"");for(const p of L[k]){const q=y.toLowerCase();if(q.startsWith(p+"/")){y=y.slice(p.length+1);break}if(q===p)return null}
k==="wise"&&(y=y.replace(/^pay\/me\//i,""));
return/^[A-Za-z0-9._-]{2,60}$/.test(y)?k==="paypal"?`https://paypal.me/${encodeURIComponent(y)}`:`https://wise.com/pay/me/${encodeURIComponent(y)}`:null}
function DirectHandles({userId:uid}){const{lang:l}=OWL();
const[st,setSt]=m.useState({k:"load"}),[add,setAdd]=m.useState(null),[val,setVal]=m.useState(""),[err,setErr]=m.useState(""),[busy,setBusy]=m.useState(!1),seq=m.useRef(0),lock=m.useRef(!1);
const load=m.useCallback(async()=>{const my=++seq.current;setSt({k:"load"});
try{const en=await OWS.rpc("ride_direct_enabled");if(my!==seq.current)return;
const enabled=!en.error&&en.data===!0;
const{data:d,error:x}=await OWS.from("ride_direct_handles").select("method_type, handle").eq("user_id",uid);
if(my!==seq.current)return;if(x){setSt({k:"off"});return}
const rows=(d||[]).filter(r=>KINDS.includes(r.method_type));
if(!enabled&&!rows.length){setSt({k:"off"});return}
if(!enabled){setAdd(null);setVal("")}
setSt({k:"ok",enabled,rows})}catch{my===seq.current&&setSt({k:"off"})}},[uid]);
m.useEffect(()=>{setAdd(null);setVal("");setErr("");load();return()=>{seq.current++}},[load]);
if(!uid||st.k==="off"||st.k==="load")return null;
const have=k=>st.rows.find(r=>r.method_type===k);
const open=k=>{setAdd(k);setVal("");setErr("")};
const save=async()=>{if(lock.current||!add||!st.enabled)return;const n=norm(add,val);
if(!n){setErr(add==="nequi"?t(l,"That doesn't look like a Nequi number. Use the 10-digit mobile number that starts with 3.","Eso no parece un número de Nequi. Use el celular de 10 dígitos que empieza por 3."):add==="bancolombia"?t(l,"That doesn't look like an account number. Use 9 to 16 digits, no letters.","Eso no parece un número de cuenta. Use de 9 a 16 dígitos, sin letras."):add==="zelle"?t(l,"That doesn't look like a Zelle email or US mobile number.","Eso no parece un correo o celular de EE. UU. de Zelle."):t(l,"That doesn't look like a valid link or name.","Eso no parece un enlace o nombre válido."));return}
lock.current=!0;setBusy(!0);setErr("");
try{const{error:x}=await OWS.from("ride_direct_handles").upsert({user_id:uid,method_type:add,handle:n},{onConflict:"user_id,method_type"});
if(x)throw x;setAdd(null);setVal("");await load()}catch{setErr(t(l,"That did not save. Try again.","No se guardó. Intente de nuevo."))}finally{lock.current=!1;setBusy(!1)}};
const del=async k=>{if(lock.current)return;lock.current=!0;setBusy(!0);setErr("");
try{const{error:x}=await OWS.from("ride_direct_handles").delete().eq("user_id",uid).eq("method_type",k);if(x)throw x;await load()}catch{setErr(t(l,"That did not remove. Try again.","No se quitó. Intente de nuevo."))}finally{lock.current=!1;setBusy(!1)}};
const lab=k=>k==="nequi"?t(l,"Your Nequi mobile number","Su número de celular de Nequi"):k==="bancolombia"?t(l,"Your Bancolombia account number","Su número de cuenta Bancolombia"):k==="zelle"?t(l,"Your Zelle email or US mobile number","Su correo o celular de EE. UU. en Zelle"):k==="paypal"?t(l,"Your PayPal.Me link or name","Su enlace o nombre de PayPal.Me"):t(l,"Your Wise pay link or name","Su enlace o nombre de pago de Wise");
return a.jsxs("section",{className:"card mt-1 space-y-3 !p-4","data-ow":"ride-direct-handles",children:[
a.jsx("p",{className:"text-[14px] font-bold",children:t(l,"Get paid directly on Ride","Cobre directamente en Ride")}),
a.jsx("p",{className:"text-[12.5px] leading-snug opacity-70",children:t(l,"Optional. What you add here is shown only to riders booked with you on Ride, so they can pay you directly. It is separate from your other payout methods. One World holds no money and charges no fee on direct payments.","Opcional. Lo que agregue aquí solo lo ven los pasajeros con viaje reservado con usted en Ride, para pagarle directamente. Es independiente de sus otros medios de cobro. One World no retiene dinero ni cobra comisión por pagos directos.")}),
st.enabled?null:a.jsx("p",{role:"status","data-ow":"ride-handle-paused",className:"text-[12.5px] font-bold leading-snug",children:t(l,"Sharing new payment details is paused for now. What you already shared is listed below and you can remove it.","Compartir nuevos datos de pago está en pausa por ahora. Lo que ya compartió aparece abajo y puede quitarlo.")}),
KINDS.map(k=>{const h=have(k);
if(!st.enabled&&!h)return null;
if(add===k&&st.enabled)return a.jsxs("div",{className:"space-y-2 rounded-xl border border-ink/10 p-3 dark:border-white/[0.12]","data-ow":"ride-handle-form",children:[
a.jsx("label",{htmlFor:"ride-handle-input",className:"text-[12.5px] font-bold",children:lab(k)}),
a.jsx("input",{id:"ride-handle-input",value:val,onChange:e=>{setVal(e.target.value);setErr("")},inputMode:k==="nequi"||k==="bancolombia"?"numeric":"text",autoComplete:"off",className:"input w-full",placeholder:k==="nequi"?"300 123 4567":k==="bancolombia"?"123 456789 01":k==="zelle"?"johana@email.com  ·  +1 555 123 4567":"paypal.me/yourname"}),
err?a.jsx("p",{role:"alert","data-ow":"ride-handle-error",className:"text-[12.5px] font-bold text-red-600 dark:text-red-300",children:err}):null,
a.jsxs("div",{className:"flex gap-2",children:[a.jsx("button",{type:"button",disabled:busy||!val.trim(),onClick:()=>void save(),"data-ow":"ride-handle-save",className:"btn-primary min-h-[44px] flex-1 disabled:opacity-50",children:t(l,"Save","Guardar")}),a.jsx("button",{type:"button",disabled:busy,onClick:()=>{setAdd(null);setErr("")},className:"btn-ghost min-h-[44px] px-4",children:t(l,"Cancel","Cancelar")})]})]},k);
return a.jsxs("div",{className:"flex items-center gap-3 rounded-xl border border-ink/10 p-3 dark:border-white/[0.12]","data-ow":"ride-handle-row","data-method":k,children:[
a.jsxs("div",{className:"min-w-0 flex-1",children:[a.jsx("p",{className:"text-[13.5px] font-black",children:NAME(k)}),h?a.jsx("p",{className:"truncate text-[12px] opacity-65",children:h.handle.replace(/^https:\/\//,"")}):null]}),
h?a.jsx("button",{type:"button",disabled:busy,onClick:()=>void del(k),"data-ow":"ride-handle-remove",className:"btn-ghost shrink-0 px-3 py-2 text-[12px]",children:t(l,"Remove","Quitar")}):st.enabled?a.jsx("button",{type:"button",disabled:busy,onClick:()=>open(k),"data-ow":"ride-handle-add","data-method":k,className:"btn-ghost shrink-0 px-3 py-2 text-[12px]",children:fmt(l,"+ Add {0}","+ Agregar {0}",[NAME(k)])}):null]},k)}),
err&&!add?a.jsx("p",{role:"alert",className:"text-[12.5px] font-bold text-red-600 dark:text-red-300",children:err}):null]})}
export{DirectHandles as default};
