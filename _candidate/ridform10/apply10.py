#!/usr/bin/env python3
# RIDFORM10 = rider-form part of RIDFORM8/9 only; the driver counter band (RideDetail, data, migration) is PARKED after three holds.
# Source was RIDFORM8 apply8.py (supersedes RIDFORM7 2b08479ba after Max HOLD). Run in repo root at main 52634786. Rider form: driver first, no price toggle,
# read-only suggested price, collapsible notes (BLOCK 1: the rider toggle always wins; a failed send opens Notes once).
# Driver counter: 50 percent band (UI) with band reconciliation (BLOCK 2). Server band stays a separate NOT-applied migration file.
import hashlib,base64,json,re
BUILD="20261218400000-ridform10"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-BsRQL_hD.js";RDT="RideDetail-yt9xqN7N.js";IDX="index-WguBc3sX.js"
s=rd(REQ);ix=rd(IDX)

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
 't.jsx(owNW,{lang:e,open:owNO,onToggle:()=>owSNO(z=>!z),count:owNd.length+(B.trim()?1:0),children:')
s+='\nfunction owNW({lang:e,open:o,onToggle:g,count:n,children:c}){return t.jsxs("div",{"data-ow":"ride-notes",children:[t.jsxs("button",{type:"button","data-ow":"ride-notes-toggle","aria-expanded":o,onClick:g,className:"ow-tap ow-edge flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-3 text-left text-[14px] font-bold",children:[t.jsxs("span",{className:"flex items-center gap-2",children:[a(e,"Notes to driver","Notas para el conductor"),n>0&&t.jsx("span",{"data-ow":"ride-notes-count",className:"inline-grid min-w-[20px] place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold leading-5 text-white",children:n})]}),t.jsx("span",{"aria-hidden":"true",style:{transform:o?"rotate(90deg)":"none"},children:"›"})]}),t.jsx("div",{hidden:!o,className:"mt-2",children:c})]})}\n'
# driver first: gate everything but the drivers
s=one(s,'className:"card mt-4 space-y-4 !p-4",children:[t.jsx(f,{label:a(e,"Drivers"','className:"card mt-4 space-y-4 !p-4",children:[OWG&&t.jsx("p",{"data-ow":"ride-driver-first",className:"text-[14px] font-semibold leading-snug",children:a(e,"Step 1: choose your driver. The price depends on the driver.","Paso 1: elija su conductor. El precio depende del conductor.")}),t.jsx(f,{label:a(e,"Drivers"')
s=one(s,'"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold"','OWG?"btn-primary w-full text-center":"ow-tap ow-edge self-start rounded-full border px-3 py-1.5 text-[13px] font-bold"')
for g in ['t.jsx(f,{label:a(e,"Pickup","Recogida"),','d.map((s,o)=>t.jsx(f,{label:v(e,"Stop {0}"','d.length<Te&&t.jsx("button",{type:"button",onClick:()=>N(s=>[...s,""])','t.jsx(f,{label:a(e,"Drop-off","Destino"),','i&&u&&t.jsx(ye,{pickup','!LG&&t.jsxs("div",{"data-ow":"ride-toggle-row"','!LG&&RT&&t.jsx("div",{"data-ow":"ride-sameday-row"','(LG||owLt)&&t.jsxs("div",{"data-ow":"ride-pickup-fields"','!LG&&RT&&t.jsxs("div",{"data-ow":"ride-return-fields"','t.jsxs("section",{className:"card mt-3 space-y-4 !p-4",children:[t.jsx("p",{className:"text-[12.5px]','P&&t.jsx("div",{className:"card mt-3 !p-3","data-ow":"ride-wallet-row"']:
    s=one(s,g,'!OWG&&'+g)
s=one(s,'OWCO&&OWSTALE&&!UN?t.jsx("div",{"data-ow":"ride-confirm-scrim"','OWG?null:OWCO&&OWSTALE&&!UN?t.jsx("div",{"data-ow":"ride-confirm-scrim"')

# BLOCK 1: a failed send (after the request started) opens Notes once if needs are set; the rider toggle then always wins
i0=s.index('async function oe(){');i1=s.index('async function UCk(){')
seg=s[i0:i1]
seg=one(seg,'let KP=!1;','let KP=!1,OWFL=!1;const OWW=OWWn=>{OWFL=!0,w(OWWn)};')
a0=seg.index('try{const OWRG');a1=seg.index('finally{')
body=seg[a0:a1]
body,nw=re.subn(r'(?<![\w$.])w\(','OWW(',body);assert nw>=6,nw
seg=seg[:a0]+body+seg[a1:]
seg=one(seg,'finally{if(!KP)try{localStorage.removeItem(PK())}catch{}','finally{OWFL&&owNd.length>0&&owSNO(!0);if(!KP)try{localStorage.removeItem(PK())}catch{}')
s=s[:i0]+seg+s[i1:]
REQ2="Request-"+h8(s)+".js"
n1=ix.count(REQ);assert n1>0
ix=ix.replace(REQ,REQ2)
assert ix.count(RDT)>0  # RideDetail reference stays pointing at main's chunk, untouched
ix=one(ix,"20261218320000-payout3",BUILD)
wr(REQ2,s);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T02:00:00.000Z"},separators=(",",":")))
print(REQ2,BUILD)
