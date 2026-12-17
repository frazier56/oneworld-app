#!/usr/bin/env python3
# ONERIDE MY-CAR + ADMIN re-apply script. Run in repo root at dbb25893 (build 20261218250000-ridform6).
# Vehicle (My car): no Service type, no driver-chosen car type; the server sets the type from year+make+model;
#   read-only Car type panel (live preview via ride_classify_car), request-a-different-type card, photo split count.
# AdminScreen: new People > "OneRide cars" tab: Car type changes + Car approvals.
import hashlib,base64,json
BUILD="20261218270000-mycar"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
VEH="Vehicle-My0dSBmq.js";ADM="AdminScreen-D4qlBk86.js";IDX="index-WguBc3sX.js"
v=rd(VEH);ad=rd(ADM);ix=rd(IDX)

# ---------------- Vehicle ----------------
# drafts are always private / no class
v=one(v,'return e?{...C,...JSON.parse(e)}:null','return e?{...C,...JSON.parse(e),serviceType:"private",operationCard:"",vehicleClass:"",luxury:!1,clsTouched:!1}:null')
v=one(v,'serviceType:e.service_type,operationCard:e.operation_card??""','serviceType:"private",operationCard:""')
# no auto-class on typing
v=one(v,'if(s==="make"||s==="model"||s==="year"){const z=CG(g.make,g.model,g.year,MK);z&&!f.clsTouched&&(g.vehicleClass=z.cls);g.luxury=!1}','')
# submit: no class pick, no public card
v=one(v,'if(!CL.includes(r.vehicleClass))return d(t(e,"Pick your car type.","Elija el tipo de su carro."));','')
i0=v.index('if(r.serviceType==="public"&&!/^[A-Z0-9-]{3,30}$/');i1=v.index('v(!0),d(null);try{const f=await U(')
v=v[:i0]+v[i1:]
v=one(v,'serviceType:r.serviceType,operationCard:r.operationCard,vehicleClass:r.vehicleClass,luxury:r.luxury});G("driver"),m(f),p(k(f)),h(!0),I(null);{const z=CG(r.make,r.model,n,MK);z&&!z.listed&&!z.ai&&void AQ(r.make,r.model,n,MK)}}',
 'serviceType:"private",operationCard:"",vehicleClass:"",luxury:!1});G("driver");let f2=f;try{f2=await E(o)||f}catch{}m(f2),p(k(f2)),h(!0),I(null)}')
# remove Service type block
a0=v.index('a.jsxs("div",{children:[a.jsx("span",{className:"mb-1.5 block text-[14px] font-semibold opacity-70",children:t(e,"Service type","Tipo de servicio")})')
a1=v.index('a.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[b("year"')
v=v[:a0]+v[a1:]
# replace class radiogroup + luxury + note with the automatic panel
c0=v.index('a.jsxs("div",{"data-ow":"ride-car-class",children:[a.jsx("span"')
c1=v.index('a.jsxs("div",{children:[b("plate"')
v=v[:c0]+'a.jsx(OwType,{e:e,r:r,MK:MK,c:c}),'+v[c1:]
# remove operation card block
o0=v.index('r.serviceType==="public"&&a.jsxs("div",{children:[b("operationCard"')
o1=v.index('x&&a.jsx("p",{role:"alert"')
v=v[:o0]+v[o1:]
# request card after the form
v=one(v,'c&&a.jsxs("section",{className:"card mt-3 !p-4","data-ow":"ride-payout-prompt"','c&&a.jsx(OwReq,{e:e,c:c,o:o},"ow-req"),c&&a.jsxs("section",{className:"card mt-3 !p-4","data-ow":"ride-payout-prompt"')
# photo split for the admin screen
v=one(v,'const u=await Q(r.concat(owIn));','OWSB.rpc("ride_car_photo_split_set",{p_outside:r.length}).then(()=>{},()=>{});const u=await Q(r.concat(owIn));')

NEW_V=r'''
const OWCLS=[...CL,"bus"];
const owCN=(e,k)=>k==="bus"?t(e,"Bus","Bus"):CN(e,k,!1);
const owCI=(e,k)=>k==="bus"?t(e,"A private bus that groups hire. More than 8 seats. Riders cannot book buses yet.","Un bus privado que los grupos contratan. Más de 8 puestos. Los pasajeros aún no pueden reservar buses."):CI(e,k);
const owNrm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const OWRK="ow-ride-car-req-draft";
const owChip="rounded-full bg-teal/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-teal-deep dark:text-teal";
function OwType({e,r,MK,c}){
  const[pv,setPv]=l.useState(null),sq=l.useRef(0),y=Number(r.year),ok=r.make.trim().length>0&&r.model.trim().length>0&&Number.isInteger(y)&&y>=1980&&y<=new Date().getFullYear()+1;
  const dirty=!c||owNrm(c.make)!==owNrm(r.make)||owNrm(c.model)!==owNrm(r.model)||Number(c.year)!==y;
  l.useEffect(()=>{if(!ok){sq.current++;setPv(null);return}const my=++sq.current,tm=setTimeout(()=>{OWSB.rpc("ride_classify_car",{p_make:r.make.trim(),p_model:r.model.trim(),p_year:y,p_market:MK}).then(({data:d,error:er})=>{if(my!==sq.current)return;const x=Array.isArray(d)?d[0]:d;if(er||!x){const z=CG(r.make,r.model,y,MK);setPv(z?{cls:z.cls,lux:!!z.lux,listed:!!(z.listed||z.ai),seats:null}:{cls:"regular",lux:!1,listed:!1,seats:null})}else setPv({cls:x.cls,lux:!!x.lux_eligible,listed:!!x.listed,seats:x.seats})},()=>{if(my===sq.current)setPv(null)})},350);return()=>clearTimeout(tm)},[r.make,r.model,r.year,MK]);
  const saved=!dirty&&c&&c.vehicle_class?c.vehicle_class:null,cls=saved||(pv&&ok?pv.cls:null),luxNow=!!(saved&&c.is_luxury),luxSoon=!luxNow&&!!(pv&&ok&&pv.lux)&&!(!dirty&&c&&c.verified_at),unlisted=!!(pv&&ok&&!pv.listed);
  return a.jsxs("div",{"data-ow":"ride-car-class",children:[a.jsx("span",{className:"mb-1.5 block text-[14px] font-semibold opacity-70",children:t(e,"Car type","Tipo de carro")}),
    a.jsx("div",{"data-ow":"ride-car-class-auto",className:"ow-edge rounded-2xl border-2 px-3 py-3",children:cls?a.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[a.jsx("span",{className:"text-[15px] font-extrabold",children:owCN(e,cls)}),pv&&pv.seats&&pv.cls===cls?a.jsx("span",{className:"text-[12.5px] opacity-65",children:t(e,pv.seats+" seats",pv.seats+" asientos")}):null,luxNow?a.jsx("span",{className:owChip,children:t(e,"Luxury","Lujo")}):luxSoon?a.jsx("span",{className:owChip,children:t(e,"Luxury after approval","Lujo al aprobar")}):null]}):a.jsx("span",{className:"text-[13px] opacity-65",children:t(e,"Add the year, make and model. We pick the type for you.","Escriba el año, la marca y el modelo. Nosotros elegimos el tipo.")})}),
    a.jsx("p",{"data-ow":"ride-car-class-note",className:"mt-1.5 text-[12.5px] leading-snug opacity-60",children:unlisted&&!saved?t(e,"We do not have this model yet. It starts as Regular while we check.","Aún no tenemos este modelo. Empieza como Estándar mientras lo revisamos."):t(e,"Set from your year, make and model. Riders are priced by this type. Think it is wrong? Ask for a change below after you save.","Se asigna según el año, la marca y el modelo. A los pasajeros se les cobra según este tipo. ¿Cree que es otro? Pida un cambio abajo después de guardar.")})]})
}
function owDraftGet(){try{const x=sessionStorage.getItem(OWRK);return x?JSON.parse(x):null}catch{return null}}
function owDraftSet(x){try{x?sessionStorage.setItem(OWRK,JSON.stringify(x)):sessionStorage.removeItem(OWRK)}catch{}}
function OwReq({e,c,o}){
  const dr=owDraftGet()||{},[open,setOpen]=l.useState(!!dr.open),[to,setTo]=l.useState(dr.to||""),[lx,setLx]=l.useState(!!dr.lx),[why,setWhy]=l.useState(dr.why||""),[req,setReq]=l.useState(void 0),[bz,setBz]=l.useState(!1),[er,setEr]=l.useState(null),[le,setLe]=l.useState(!1),bzr=l.useRef(!1),sq=l.useRef(0),cur=c.vehicle_class||"regular";
  const load=()=>{const my=++sq.current;return OWSB.from("ride_car_class_requests").select("id, to_class, to_luxury, status, reason, decision_note, created_at, decided_at").eq("owner_id",o).order("created_at",{ascending:!1}).limit(1).maybeSingle().then(({data:d,error:x})=>{if(my!==sq.current)return;if(x){setLe(!0);return}setLe(!1);setReq(d??null)},()=>{if(my===sq.current)setLe(!0)})};
  l.useEffect(()=>{load();return()=>{sq.current++}},[o,c.vehicle_class,c.is_luxury]);
  l.useEffect(()=>{open||why||to||lx?owDraftSet({open,to,lx,why}):owDraftSet(null)},[open,to,lx,why]);
  const pending=req&&req.status==="pending";
  async function send(){if(bzr.current)return;const rs=why.trim();if(!to)return setEr(t(e,"Pick the type you want.","Elija el tipo que quiere."));if(to===cur&&!(lx&&!c.is_luxury))return setEr(t(e,"That is already your car type.","Ese ya es el tipo de su carro."));if(rs.length<3)return setEr(t(e,"Tell us why in a few words.","Cuéntenos por qué en pocas palabras."));bzr.current=!0;setBz(!0);setEr(null);try{const{error:x}=await OWSB.rpc("ride_car_class_request_create",{p_to:to,p_luxury:lx&&!c.is_luxury?!0:null,p_reason:rs});if(x)throw x;owDraftSet(null);setOpen(!1);setTo("");setLx(!1);setWhy("");await load()}catch{setEr(t(e,"That did not send. Try again.","No se envió. Intente de nuevo."))}finally{bzr.current=!1;setBz(!1)}}
  async function cancel(){if(bzr.current)return;bzr.current=!0;setBz(!0);setEr(null);try{const{error:x}=await OWSB.rpc("ride_car_class_request_cancel");if(x)throw x;await load()}catch{setEr(t(e,"That did not cancel. Try again.","No se canceló. Intente de nuevo."))}finally{bzr.current=!1;setBz(!1)}}
  const nm=k=>owCN(e,k);
  return a.jsxs("section",{className:"card mt-3 !p-4","data-ow":"ride-car-class-request",children:[
    a.jsx("h2",{className:"text-[15px] font-extrabold",children:t(e,"Car type change","Cambio de tipo de carro")}),
    a.jsx("p",{className:"mt-1 text-[13px] leading-snug opacity-70",children:t(e,"Your car type is set from your car. If it is wrong, ask One World to change it. It changes only when we approve.","El tipo de su carro se asigna según su carro. Si está mal, pida a One World que lo cambie. Cambia solo cuando lo aprobamos.")}),
    req===void 0&&!le?a.jsx("div",{className:"card ow-shimmer mt-3 h-12"}):null,
    le&&req===void 0?a.jsxs("p",{className:"mt-3 text-[13px] opacity-70",children:[t(e,"We could not load your requests. ","No pudimos cargar sus solicitudes. "),a.jsx("button",{type:"button",className:"font-bold underline",onClick:()=>{load()},children:t(e,"Try again","Intentar de nuevo")})]}):null,
    pending?a.jsxs("div",{className:"ow-edge mt-3 rounded-2xl border-2 p-3","data-ow":"ride-car-class-pending",children:[a.jsx("p",{className:"text-[14px] font-bold",children:t(e,"Waiting for One World","Esperando a One World")}),a.jsx("p",{className:"mt-0.5 text-[13px] opacity-75",children:t(e,"You asked for ","Usted pidió ")+nm(req.to_class)+(req.to_luxury?t(e," + Luxury"," + Lujo"):"")+". "+t(e,"We will tell you when we answer.","Le avisaremos cuando respondamos.")}),a.jsx("button",{type:"button",disabled:bz,onClick:cancel,className:"btn-ghost mt-2 h-10 w-full text-[13.5px] disabled:opacity-50",children:t(e,"Cancel request","Cancelar solicitud")})]}):null,
    !pending&&req&&req.status!=="cancelled"&&!open?a.jsx("p",{"data-ow":"ride-car-class-last",className:"mt-3 text-[13px] opacity-75",children:req.status==="approved"?t(e,"Your last request was approved.","Su última solicitud fue aprobada."):t(e,"Your last request was not approved.","Su última solicitud no fue aprobada.")+(req.decision_note?" "+req.decision_note:"")}):null,
    !pending&&req!==void 0&&!open?a.jsx("button",{type:"button",onClick:()=>{setOpen(!0);setEr(null)},className:"btn-ghost mt-3 h-10 w-full text-[13.5px]",children:t(e,"Ask for a different car type","Pedir otro tipo de carro")}):null,
    !pending&&req!==void 0&&open?a.jsxs("div",{className:"mt-3 space-y-3","data-ow":"ride-car-class-form",children:[
      a.jsx("div",{className:"space-y-2",role:"radiogroup","aria-label":t(e,"Car type you want","Tipo de carro que quiere"),children:OWCLS.map(k=>{const on=to===k;return a.jsxs("div",{className:`rounded-2xl border-2 ${on?"border-teal bg-teal/10":"ow-edge border"}`,children:[a.jsxs("button",{type:"button",role:"radio","aria-checked":on,onClick:()=>{setTo(k);setEr(null)},className:"ow-tap block w-full px-3 py-2.5 text-left text-[14px] font-bold",children:[nm(k),k===cur?a.jsx("span",{className:"ml-2 text-[12px] font-semibold opacity-60",children:t(e,"(now)","(ahora)")}):null]}),on?a.jsx("p",{className:"px-3 pb-3 text-[13px] leading-snug opacity-75",children:owCI(e,k)}):null]},k)})}),
      c.is_luxury?null:a.jsxs("label",{className:"flex items-center gap-2 text-[14px] font-semibold",children:[a.jsx("input",{type:"checkbox",checked:lx,onChange:ev=>{setLx(ev.target.checked);setEr(null)}}),t(e,"Also ask for Luxury","Pedir también Lujo")]}),
      a.jsxs("div",{children:[a.jsx("label",{htmlFor:"ride-req-why",className:"mb-1.5 block text-[14px] font-semibold opacity-70",children:t(e,"Why? (a few words)","¿Por qué? (pocas palabras)")}),a.jsx("textarea",{id:"ride-req-why",className:"input min-h-[72px] w-full py-2 text-base",maxLength:500,value:why,onChange:ev=>{setWhy(ev.target.value);setEr(null)}}),a.jsx("p",{className:"mt-1 text-right text-[12px] opacity-50",children:why.length+"/500"})]}),
      er?a.jsx("p",{role:"alert",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:er}):null,
      a.jsxs("div",{className:"flex gap-2",children:[a.jsx("button",{type:"button",disabled:bz,onClick:()=>{setOpen(!1);setEr(null)},className:"btn-ghost h-10 flex-1 text-[13.5px]",children:t(e,"Close","Cerrar")}),a.jsx("button",{type:"button","aria-busy":bz,disabled:bz,onClick:send,className:"btn-primary h-10 flex-[2] text-[13.5px] disabled:opacity-50",children:bz?t(e,"Sending…","Enviando…"):t(e,"Send request","Enviar solicitud")})]})]}):null,
    !open&&er?a.jsx("p",{role:"alert",className:"mt-2 text-sm font-bold text-rose-600 dark:text-rose-300",children:er}):null]})
}
'''
v=one(v,'const C={year:"",make:"",model:"",colour:"",plate:"",','NEW_V_MARK\nconst C={year:"",make:"",model:"",colour:"",plate:"",')
v=v.replace('NEW_V_MARK\n',NEW_V.strip('\n')+'\n')
VEH2="Vehicle-"+h8(v)+".js"

# ---------------- AdminScreen ----------------
NEW_A=r'''
const OWAC=[["regular","Regular"],["comfort","Comfort"],["small_suv","Small SUV"],["large_suv","Large SUV"],["van","Van"],["bus","Bus"]],owACn=k=>(OWAC.find(x=>x[0]===k)||[0,k||"—"])[1];
const OWRS=[["not_a_car","Not a car"],["edited","Photos look edited"],["same_photo","Same photo twice"],["make_model","Does not match make and model"],["colour","Does not match colour"],["plate_not_visible","Plate not visible"],["plate_mismatch","Plate does not match"],["need_inside_and_outside","Need inside and outside photos"],["other","Other"]];
function owAcErr(x){return x&&!x.code?"We couldn’t confirm whether that was saved. Refreshing to check.":(x&&x.message)||"That did not work."}
function OwCars({isAdmin:t,nonce:s}){
  return e.jsxs("div",{className:"space-y-5","data-ow":"admin-oneride-cars",children:[e.jsx(OwReqs,{isAdmin:t,nonce:s}),e.jsx(OwCarList,{isAdmin:t,nonce:s})]})
}
function OwReqs({isAdmin:t,nonce:s}){
  const[d,setD]=g.useState(null),[er,setEr]=g.useState(null),[n,setN]=g.useState(0),[bz,setBz]=g.useState(null),[note,setNote]=g.useState({}),[msg,setMsg]=g.useState(null),sq=g.useRef(0),bzr=g.useRef(!1);
  g.useEffect(()=>{if(!t)return;const my=++sq.current;M.rpc("admin_ride_car_class_requests",{p_scope:"pending"}).then(({data:x,error:y})=>{if(my!==sq.current)return;if(y){setEr(y.message);return}setEr(null);setD(x??[])},()=>{if(my===sq.current)setEr("Network problem. Try again.")});return()=>{sq.current++}},[t,s,n]);
  async function act(r,ok){if(bzr.current)return;bzr.current=!0;setBz(r.id);setMsg(null);const{error:x}=await M.rpc("admin_ride_car_class_decide",{p_id:r.id,p_approve:ok,p_note:(note[r.id]||"").trim()||null});bzr.current=!1;setBz(null);if(x){setMsg(owAcErr(x));setN(i=>i+1);return}setN(i=>i+1)}
  return e.jsxs("section",{className:"space-y-3","data-ow":"admin-car-type-changes",children:[
    e.jsxs("div",{className:"card p-4",children:[e.jsx("h3",{className:"text-sm font-extrabold",children:"Car type changes"}),e.jsx("p",{className:"mt-1 text-[12.5px] leading-relaxed opacity-65",children:"Drivers ask to change the type the system gave their car. Approve and the driver’s default car type changes. The driver is told either way."}),e.jsx("p",{className:"mt-2 text-[12.5px] font-bold",children:d?(d.length?d.length+" waiting":"Nothing waiting"):"Loading…"})]}),
    er&&!d?e.jsx("div",{className:"card p-4 text-[13px]",children:er+" — this tab needs the OneRide cars database release."}):null,
    msg?e.jsx("p",{role:"alert",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:msg}):null,
    !d&&!er?e.jsx("div",{className:"card h-24 animate-pulse"}):null,
    (d||[]).map(r=>e.jsxs("article",{className:"card space-y-2 p-4","data-ow":"admin-car-type-request",children:[
      e.jsx("p",{className:"text-[15px] font-black",children:r.driver_name}),
      e.jsx("p",{className:"[overflow-wrap:anywhere] text-[12.5px] opacity-70",children:[r.year,r.make,r.model].join(" ")+" · "+r.colour+" · "+r.plate}),
      e.jsx("p",{className:"text-[13.5px]",children:"Now "+owACn(r.from_class)+(r.from_luxury?" + Luxury":"")+"  →  wants "+owACn(r.to_class)+(r.to_luxury?" + Luxury":"")}),
      e.jsx("p",{className:"[overflow-wrap:anywhere] rounded-xl bg-black/5 p-2 text-[13px] dark:bg-white/10",children:r.reason}),
      e.jsx("textarea",{className:"input min-h-[56px] w-full py-2 text-[13.5px]",placeholder:"Note to the driver (optional)",maxLength:500,value:note[r.id]||"",onChange:ev=>setNote(o=>({...o,[r.id]:ev.target.value}))}),
      e.jsxs("div",{className:"flex gap-2",children:[e.jsx("button",{type:"button",disabled:!!bz,onClick:()=>act(r,!1),className:"btn-ghost h-10 flex-1 text-[13.5px] disabled:opacity-50",children:"Deny"}),e.jsx("button",{type:"button",disabled:!!bz,"aria-busy":bz===r.id,onClick:()=>act(r,!0),className:"btn-primary h-10 flex-[2] text-[13.5px] disabled:opacity-50",children:bz===r.id?"Saving…":"Approve"})]})]},r.id))]})
}
function OwPhotos({paths,outside}){
  const[u,setU]=g.useState(null),[er,setEr]=g.useState(null),sq=g.useRef(0),k=(paths||[]).join("|");
  g.useEffect(()=>{if(!paths||!paths.length){setU([]);return}const my=++sq.current;setU(null);setEr(null);M.storage.from("ride-vehicle-photos").createSignedUrls(paths,3600).then(({data:x,error:y})=>{if(my!==sq.current)return;if(y||!x){setEr("Photos did not load.");return}setU(x.map(i=>i.signedUrl||null))},()=>{if(my===sq.current)setEr("Photos did not load.")});return()=>{sq.current++}},[k]);
  if(er)return e.jsx("p",{className:"text-[12.5px] font-bold text-rose-600 dark:text-rose-300",children:er});
  if(!u)return e.jsx("div",{className:"card h-24 animate-pulse"});
  if(!u.length)return e.jsx("p",{className:"text-[12.5px] opacity-65",children:"No photos sent yet."});
  const o=Math.min(outside,u.length),grid=(arr,label)=>e.jsxs("div",{children:[e.jsx("p",{className:"mb-1 text-[12px] font-extrabold uppercase tracking-wide opacity-60",children:label+" · "+arr.length}),e.jsx("div",{className:"grid grid-cols-3 gap-1.5",children:arr.map((x,i)=>x?e.jsx("a",{href:x,target:"_blank",rel:"noopener noreferrer",children:e.jsx("img",{src:x,alt:label+" photo "+(i+1),loading:"lazy",className:"aspect-square w-full rounded-lg object-cover"})},i):e.jsx("div",{className:"aspect-square rounded-lg bg-black/10"},i))})]});
  return e.jsxs("div",{className:"space-y-2",children:[grid(u.slice(0,o),"Outside"),grid(u.slice(o),"Inside")]})
}
function OwCarList({isAdmin:t,nonce:s}){
  const[sc,setSc]=g.useState("waiting"),[d,setD]=g.useState(null),[er,setEr]=g.useState(null),[n,setN]=g.useState(0),[open,setOpen]=g.useState(null),[bz,setBz]=g.useState(null),[rs,setRs]=g.useState({}),[cl,setCl]=g.useState({}),[msg,setMsg]=g.useState(null),sq=g.useRef(0),bzr=g.useRef(!1);
  g.useEffect(()=>{if(!t)return;const my=++sq.current;M.rpc("admin_ride_cars",{p_scope:sc}).then(({data:x,error:y})=>{if(my!==sq.current)return;if(y){setEr(y.message);return}setEr(null);setD(x??[])},()=>{if(my===sq.current)setEr("Network problem. Try again.")});return()=>{sq.current++}},[t,s,n,sc]);
  async function run(id,fn){if(bzr.current)return;bzr.current=!0;setBz(id);setMsg(null);const{error:x}=await fn();bzr.current=!1;setBz(null);if(x){setMsg(owAcErr(x));setN(i=>i+1);return}setN(i=>i+1)}
  const status=r=>r.verified_at?"Approved":!r.check?"No photos yet":r.check.status==="rejected"?"Rejected"+(r.check.reason?": "+((OWRS.find(x=>x[0]===r.check.reason)||[0,r.check.reason])[1]):""):r.check.status==="needs_review"?"Photos sent, needs your review":r.check.status==="error"?"Photo check failed, needs your review":"Waiting";
  return e.jsxs("section",{className:"space-y-3","data-ow":"admin-car-approvals",children:[
    e.jsxs("div",{className:"card p-4",children:[e.jsx("h3",{className:"text-sm font-extrabold",children:"Car approvals"}),e.jsx("p",{className:"mt-1 text-[12.5px] leading-relaxed opacity-65",children:"Each driver’s car with the photos they sent, the type the system gave it, and your decision. Approving does not change who can take rides today. It shows the driver as verified."}),
      e.jsx("div",{className:"mt-3 flex gap-2",children:[["waiting","Waiting"],["approved","Approved"],["all","All"]].map(x=>e.jsx("button",{type:"button",onClick:()=>{setD(null);setSc(x[0])},className:`h-9 flex-1 rounded-xl text-[13px] font-bold ${sc===x[0]?"btn-primary":"btn-ghost"}`,children:x[1]},x[0]))})]}),
    er&&!d?e.jsx("div",{className:"card p-4 text-[13px]",children:er+" — this tab needs the OneRide cars database release."}):null,
    msg?e.jsx("p",{role:"alert",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:msg}):null,
    !d&&!er?e.jsx("div",{className:"space-y-2",children:[0,1].map(i=>e.jsx("div",{className:"card h-24 animate-pulse"},i))}):null,
    d&&!d.length?e.jsx("div",{className:"card p-4 text-[13px] opacity-70",children:"No cars here."}):null,
    (d||[]).map(r=>{const isO=open===r.vehicle_id,photos=r.check&&r.check.photos||[],outside=r.photo_outside_count!=null?r.photo_outside_count:Math.ceil(photos.length/2),ck=cl[r.vehicle_id]||{c:r.class||"regular",l:!!r.luxury,m:!1};return e.jsxs("article",{className:"card space-y-2 p-4","data-ow":"admin-car",children:[
      e.jsxs("div",{className:"flex items-start justify-between gap-3",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsx("p",{className:"text-[15px] font-black",children:r.driver_name}),e.jsx("p",{className:"[overflow-wrap:anywhere] text-[12.5px] opacity-70",children:[r.year,r.make,r.model].join(" ")+" · "+r.colour+" · "+r.plate})]}),e.jsx("span",{className:`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${r.verified_at?"bg-teal/15 text-teal-deep dark:text-teal":"bg-amber-500/15 text-amber-700 dark:text-amber-300"}`,children:r.verified_at?"Approved":"Not approved"})]}),
      e.jsxs("p",{className:"text-[13.5px]",children:["Type: ",e.jsx("b",{children:owACn(r.class)+(r.luxury?" + Luxury":"")}),r.class_source==="admin"?" · set by you":" · automatic",r.class_review?" · model not in the table, check it":""]}),
      e.jsx("p",{className:"text-[12.5px] opacity-70",children:status(r)}),
      e.jsx("button",{type:"button",onClick:()=>setOpen(isO?null:r.vehicle_id),"aria-expanded":isO,className:"btn-ghost h-10 w-full text-[13.5px]",children:isO?"Hide photos and actions":"Show photos ("+photos.length+") and actions"}),
      isO?e.jsxs("div",{className:"space-y-3",children:[
        e.jsx(OwPhotos,{paths:photos,outside:outside}),
        r.photo_outside_count==null&&photos.length?e.jsx("p",{className:"text-[12px] opacity-55",children:"Outside / inside split is a guess for this car."}):null,
        e.jsxs("div",{className:"flex gap-2",children:[
          e.jsx("button",{type:"button",disabled:!!bz||!!r.verified_at,"aria-busy":bz===r.vehicle_id,onClick:()=>run(r.vehicle_id,()=>M.rpc("admin_ride_car_decide",{p_vehicle:r.vehicle_id,p_approve:!0,p_reason:null})),className:"btn-primary h-10 flex-[2] text-[13.5px] disabled:opacity-50",children:r.verified_at?"Approved":bz===r.vehicle_id?"Saving…":"Approve"})]}),
        e.jsxs("div",{className:"flex gap-2",children:[e.jsxs("select",{className:"input h-10 min-w-0 flex-1 text-[13.5px]","aria-label":"Reject reason",value:rs[r.vehicle_id]||"",onChange:ev=>setRs(o=>({...o,[r.vehicle_id]:ev.target.value})),children:[e.jsx("option",{value:"",children:"Reject because…"}),OWRS.map(x=>e.jsx("option",{value:x[0],children:x[1]},x[0]))]}),e.jsx("button",{type:"button",disabled:!!bz||!rs[r.vehicle_id],onClick:()=>run(r.vehicle_id,()=>M.rpc("admin_ride_car_decide",{p_vehicle:r.vehicle_id,p_approve:!1,p_reason:rs[r.vehicle_id]})),className:"btn-ghost h-10 px-4 text-[13.5px] disabled:opacity-50",children:"Reject"})]}),
        e.jsxs("div",{className:"space-y-2 rounded-xl border border-black/10 p-3 dark:border-white/15",children:[e.jsx("p",{className:"text-[12.5px] font-extrabold",children:"Set the car type yourself"}),
          e.jsx("select",{className:"input h-10 w-full text-[13.5px]","aria-label":"Car type",value:ck.c,onChange:ev=>setCl(o=>({...o,[r.vehicle_id]:{...ck,c:ev.target.value}})),children:OWAC.map(x=>e.jsx("option",{value:x[0],children:x[1]},x[0]))}),
          e.jsxs("label",{className:"flex items-center gap-2 text-[13px] font-semibold",children:[e.jsx("input",{type:"checkbox",checked:ck.l,onChange:ev=>setCl(o=>({...o,[r.vehicle_id]:{...ck,l:ev.target.checked}}))}),"Luxury"]}),
          e.jsxs("label",{className:"flex items-center gap-2 text-[13px] font-semibold",children:[e.jsx("input",{type:"checkbox",checked:ck.m,onChange:ev=>setCl(o=>({...o,[r.vehicle_id]:{...ck,m:ev.target.checked}}))}),"Remember this model for next time"]}),
          e.jsx("button",{type:"button",disabled:!!bz,onClick:()=>run(r.vehicle_id,()=>M.rpc("admin_ride_vehicle_set_class",{p_vehicle:r.vehicle_id,p_class:ck.c,p_luxury:ck.l,p_remember:ck.m})),className:"btn-ghost h-10 w-full text-[13.5px] disabled:opacity-50",children:"Save car type"})]})]}):null]},r.vehicle_id)})]})
}
'''
ad=one(ad,'function Zt({isAdmin:t,nonce:s}){','NEW_A_MARK\nfunction Zt({isAdmin:t,nonce:s}){')
ad=ad.replace('NEW_A_MARK\n',NEW_A.strip('\n')+'\n')
ad=one(ad,'tabs:["Directory","Incomplete","Kickstarter","Arena","Careers"]','tabs:["Directory","Incomplete","Kickstarter","Arena","Careers","OneRide cars"]')
ad=one(ad,'r==="money"&&H==="Ride refunds"&&e.jsx(Zt,{isAdmin:a,nonce:l}),','r==="money"&&H==="Ride refunds"&&e.jsx(Zt,{isAdmin:a,nonce:l}),r==="people"&&H==="OneRide cars"&&e.jsx(OwCars,{isAdmin:a,nonce:l}),')
ad=one(ad,'H!=="Ride refunds"&&H!=="OnePay sends"','H!=="Ride refunds"&&H!=="OneRide cars"&&H!=="OnePay sends"')
ad=one(ad,'showProduct:r==="people",','showProduct:r==="people"&&H!=="OneRide cars",')
ADM2="AdminScreen-"+h8(ad)+".js"

# ---------------- index + version ----------------
ix=one(ix,VEH,VEH2,2)
ix=one(ix,ADM,ADM2,1)
ix=one(ix,"20261218250000-ridform6",BUILD)
wr(VEH2,v);wr(ADM2,ad);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T23:59:00.000Z"},separators=(",",":")))
print(VEH2,ADM2,BUILD)
