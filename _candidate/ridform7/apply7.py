#!/usr/bin/env python3
# RIDFORM7. Run in repo root at main 52634786. Rider form: driver first, no price toggle, read-only suggested price,
# collapsible notes. Driver counter: 50 percent band (UI). Server band is a separate NOT-applied migration file.
import hashlib,base64,json
BUILD="20261218360000-ridform7"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-BsRQL_hD.js";RDT="RideDetail-yt9xqN7N.js";IDX="index-WguBc3sX.js"
s=rd(REQ);d=rd(RDT);ix=rd(IDX)

# imports: toggle + stepper no longer used
s=one(s,'P as ve,','');s=one(s,'{F as f,a as je}','{F as f}')
# mode is always the rider's offer; toggle state and restores removed
s=one(s,'[m,V]=r.useState("offer")','m="offer"')
s=one(s,'(UN.md==="offer"||UN.md==="quotes")&&V(UN.md),','')
s=one(s,'(D.md==="offer"||D.md==="quotes")&&V(D.md);','')
# rider price is never typed: drop dirty flag and saved-price restores; price follows the suggestion, blank when none
s=one(s,'[H,O]=r.useState(!1);','H=!1,O=()=>{};')
s=one(s,'r.useEffect(()=>{p!=null&&!H&&C(String(p))},[p,H]);','r.useEffect(()=>{C(p!=null?String(p):"")},[p]);')
s=one(s,'UN.md==="offer"&&UN.of!=null&&UN.of!==""&&(O(!0),C(String(UN.of)))','0')
s=one(s,'D.md==="offer"&&D.of!=null&&D.of!==""&&(O(!0),C(String(D.of)),DRC.current={c:D.dc||null,ok:D.dc&&D.dc===l?1:0})','D.md==="offer"&&D.of!=null&&D.of!==""&&(DRC.current={c:D.dc||null,ok:D.dc&&D.dc===l?1:0})')
s=one(s,'a(e,"Name your price.","Ponga su precio.")','a(e,"The price is not ready yet.","El precio aún no está listo.")')
s=one(s,'m==="offer"&&x>0?W(x,l,!0):a(e,"Asking for prices","Pidiendo precios")','x>0?W(x,l,!0):""')
# state: notes open; gate
s=one(s,'[owOt,owSOt]=r.useState(""),','[owOt,owSOt]=r.useState(""),[owNO,owSNO]=r.useState(!1),')
s=one(s,'OWCB=(()=>{','OWG=!k.length,OWCB=(()=>{')
# toggle row + mode text -> one line
i0=s.index('t.jsx(je,{value:m,onChange:V,options:[');i1=s.index('m==="offer"&&!VI&&t.jsx("p",{"data-ow":"ride-price-pending"')
s=s[:i0]+'t.jsx("p",{className:"text-[12.5px] leading-snug opacity-65",children:a(e,"The first driver to accept gets the ride.","El primer conductor que acepte se lleva el viaje.")}),'+s[i1:]
s=one(s,'m==="offer"&&!VI&&t.jsx("p",{"data-ow":"ride-price-pending"','!VI&&t.jsx("p",{"data-ow":"ride-price-pending"')
s=one(s,'m==="offer"&&VI&&t.jsxs("div",{className:"space-y-2"','VI&&t.jsxs("div",{className:"space-y-2"')
# read-only suggested price (no stepper)
s=one(s,'children:a(e,"Your price","Su precio")}),t.jsx(ve,{value:L,onChange:s=>{O(!0),C(s)},currency:l,ariaLabel:a(e,"Your price","Su precio")}),',
 'children:a(e,"Suggested price","Precio sugerido")}),t.jsx("p",{"data-ow":"ride-price-suggested","aria-live":"polite",className:"text-center text-[26px] font-extrabold",children:x>0?W(x,l,!0):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…"):a(e,"Add pickup and drop-off to see the price","Agregue recogida y destino para ver el precio")}),')
s=one(s,':v(e,"Suggested for this route: {0}","Sugerido para esta ruta: {0}",[W(p,l,!0)])})',':null})')
# notes: collapsible
s=one(s,'t.jsx(f,{label:a(e,"Note for the driver","Nota para el conductor"),optional:!0,lang:e,children:',
 't.jsx(owNW,{lang:e,open:owNO||te&&owNd.length>0,onToggle:()=>owSNO(z=>!z),count:owNd.length+(B.trim()?1:0),children:')
s+='\nfunction owNW({lang:e,open:o,onToggle:g,count:n,children:c}){return t.jsxs("div",{"data-ow":"ride-notes",children:[t.jsxs("button",{type:"button","data-ow":"ride-notes-toggle","aria-expanded":o,onClick:g,className:"ow-tap ow-edge flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-3 text-left text-[14px] font-bold",children:[t.jsxs("span",{className:"flex items-center gap-2",children:[a(e,"Notes to driver","Notas para el conductor"),n>0&&t.jsx("span",{"data-ow":"ride-notes-count",className:"inline-grid min-w-[20px] place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold leading-5 text-white",children:n})]}),t.jsx("span",{"aria-hidden":"true",style:{transform:o?"rotate(90deg)":"none"},children:"›"})]}),t.jsx("div",{hidden:!o,className:"mt-2",children:c})]})}\n'
# driver first: gate everything but the drivers
s=one(s,'className:"card mt-4 space-y-4 !p-4",children:[t.jsx(f,{label:a(e,"Drivers"','className:"card mt-4 space-y-4 !p-4",children:[OWG&&t.jsx("p",{"data-ow":"ride-driver-first",className:"text-[14px] font-semibold leading-snug",children:a(e,"Step 1: choose your driver. The price depends on the driver.","Paso 1: elija su conductor. El precio depende del conductor.")}),t.jsx(f,{label:a(e,"Drivers"')
s=one(s,'"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold"','OWG?"btn-primary w-full text-center":"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold"')
for g in ['t.jsx(f,{label:a(e,"Pickup","Recogida"),','d.map((s,o)=>t.jsx(f,{label:v(e,"Stop {0}"','d.length<Te&&t.jsx("button",{type:"button",onClick:()=>N(s=>[...s,""])','t.jsx(f,{label:a(e,"Drop-off","Destino"),','i&&u&&t.jsx(ye,{pickup','!LG&&t.jsxs("div",{"data-ow":"ride-toggle-row"','!LG&&RT&&t.jsx("div",{"data-ow":"ride-sameday-row"','(LG||owLt)&&t.jsxs("div",{"data-ow":"ride-pickup-fields"','!LG&&RT&&t.jsxs("div",{"data-ow":"ride-return-fields"','t.jsxs("section",{className:"card mt-3 space-y-4 !p-4",children:[t.jsx("p",{className:"text-[12.5px]','P&&t.jsx("div",{className:"card mt-3 !p-3","data-ow":"ride-wallet-row"']:
    s=one(s,g,'!OWG&&'+g)
s=one(s,'OWCO&&OWSTALE&&!UN?t.jsx("div",{"data-ow":"ride-confirm-scrim"','OWG?null:OWCO&&OWSTALE&&!UN?t.jsx("div",{"data-ow":"ride-confirm-scrim"')

# driver counter: 50 percent band around the rider price (offer) or the route suggestion (legacy ask)
d=one(d,'e.offer_amount:null,[P,T]=m.useState("");','e.offer_amount:null,[OWB,SOWB]=m.useState(null),OWLO=OWB?OWB.lo:B!=null?Math.round(B*50)/100:e.price_mode!=="offer"&&C!=null?Math.round(C*50)/100:null,OWHI=OWB?OWB.hi:B!=null?Math.round(B*150)/100:e.price_mode!=="offer"&&C!=null?Math.round(C*150)/100:null,[P,T]=m.useState("");')
d=one(d,'OWS.rpc("oneride_my_fee_rate")','OWS.rpc("ride_counter_band",{p_request:e.id}).then(({data:q})=>{x&&q&&Number.isFinite(Number(q.lo))&&Number.isFinite(Number(q.hi))&&SOWB({lo:Number(q.lo),hi:Number(q.hi)})}).catch(()=>{}),OWS.rpc("oneride_my_fee_rate")')
d=one(d,'const p=Number(P),_=','const p=Number(P),OWOK=p>0&&(OWLO==null||p>=OWLO-.005&&p<=OWHI+.005),_=')
d=one(d,'a.jsx(se,{value:P,onChange:T,currency:e.currency,ariaLabel:t(r,"Your price","Su precio")})','OWLO!=null&&a.jsx("p",{"data-ow":"ride-band",className:"mb-2 text-[12.5px] opacity-65",children:c(r,"You can set a price from {0} to {1}.","Puede fijar un precio de {0} a {1}.",[i(OWLO),i(OWHI)])}),a.jsx(se,{value:P,onChange:T,currency:e.currency,ariaLabel:t(r,"Your price","Su precio")})')
d=one(d,'disabled:s||!(p>0),onClick:()=>v(p)','disabled:s||!OWOK,onClick:()=>v(p)')
d=one(d,'function ut(e,o){return/no longer open/i.test(o)?','function ut(e,o){return/within 50 percent/i.test(o)?t(e,"Your price must be within 50% of the suggested price.","Su precio debe estar a menos de 50% del precio sugerido."):/no longer open/i.test(o)?')

REQ2="Request-"+h8(s)+".js";RDT2="RideDetail-"+h8(d)+".js"
n1=ix.count(REQ);n2=ix.count(RDT);assert n1>0 and n2>0
ix=ix.replace(REQ,REQ2).replace(RDT,RDT2)
ix=one(ix,"20261218320000-payout3",BUILD)
wr(REQ2,s);wr(RDT2,d);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T01:00:00.000Z"},separators=(",",":")))
print(REQ2,RDT2,n1,n2)
