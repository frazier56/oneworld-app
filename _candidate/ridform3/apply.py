#!/usr/bin/env python3
# RIDEFORM3 re-apply script. Run in repo root checked out at main 6c3e65a0.
import re,hashlib,base64,json,os,sys
BUILD="20261218220000-ridform3"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old)
    assert n==cnt,(old[:80],n)
    return s.replace(old,new)
def h8(s):
    return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-pP8AVRYg.js";PS="PriceStepper-HNb8WMAu.js";IDX="index-WguBc3sX.js"
s=rd(REQ);ps=rd(PS);ix=rd(IDX)

# ---------- PriceStepper: optional owSub node inside the price box ----------
ps=one(ps,"prices:owPr}){","prices:owPr,owSub:owSb}){")
ps=one(ps,"children:owp},owi))]})","children:owp},owi)),owSb||null]})")
PS2="PriceStepper-"+h8(ps)+".js"
s=one(s,'from"./'+PS+'"','from"./'+PS2+'"')

# ---------- Request ----------
# module-level small switch
SW='''const OWSW=({on:o,onChange:cb,label:lb,id:id})=>t.jsxs("label",{"data-ow":id,style:{display:"inline-flex",alignItems:"center",gap:6,cursor:"pointer",minWidth:0,minHeight:32,fontSize:"clamp(11.5px,3.4vw,13.5px)",fontWeight:600,lineHeight:1.15},children:[t.jsx("span",{style:{minWidth:0},children:lb}),t.jsx("button",{type:"button",role:"switch","aria-checked":!!o,"aria-label":lb,onClick:ev=>{ev.preventDefault();cb(!o)},style:{position:"relative",flex:"0 0 auto",width:26,height:15,borderRadius:8,border:0,padding:0,background:o?"#14b8a6":"rgba(128,128,128,.55)",transition:"background .15s"},children:t.jsx("span",{style:{position:"absolute",top:2,left:o?13:2,width:11,height:11,borderRadius:"50%",background:"#fff",transition:"left .15s"}})})]});'''
s=one(s,'const OWFOC=s=>{',SW+'const OWFOC=s=>{')

# state
s=one(s,'[RT,setRT]=r.useState(!1),','[RT,setRT]=r.useState(!1),[owLt,owSLt]=r.useState(!1),[owSm,owSSm]=r.useState(!0),')
# original OWRDv out (re-added after b)
s=one(s,'OWRDv=owRD&&owRD>=E?owRD:X(new Date(new Date(E+"T12:00").getTime()+2592e5)),','')
# pickup now vs later everywhere
s=s.replace('!LG&&!RT','!LG&&!owLt')
assert s.count('!LG&&!owLt')==5
s=one(s,'b=!LG&&!owLt?owAs:new Date(`${E}T${$||"08:00"}`),S=ge(',
 'b=!LG&&!owLt?owAs:new Date(`${E}T${$||"08:00"}`),OWPD=Number.isNaN(b.getTime())?E:X(b),OWRDv=owSm?OWPD:(owRD&&owRD>=OWPD?owRD:X(new Date(new Date(OWPD+"T12:00").getTime()+2592e5))),S=ge(')
s=one(s,'(LG||RT)&&','(LG||owLt)&&')

# derived values before [H,O]
DER='''OWDUR=S&&!S.owStale&&Number.isFinite(S.minutes)?S.minutes:0,OWRE=RT&&!LG&&new Date(OWRDv+"T"+owRK).getTime()<=b.getTime()+OWDUR*6e4,OWPE=owLt&&!LG&&b.getTime()<=Date.now(),OWREm=OWDUR>0?v(e,"The return pickup must be after your first pickup plus the ride (about {0} min).","La recogida del regreso debe ser después de la primera recogida más el viaje (unos {0} min).",[Math.round(OWDUR)]):a(e,"The return pickup must be after your first pickup.","La recogida del regreso debe ser después de la primera recogida."),OWRQL=OWCB.map(o=>OWQV(o)).filter(z=>z!=null),OWQS=[...new Map(OWRQL.map(z=>[Math.round(z*100),z])).values()].sort((p,q)=>p-q),OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWUPD()?a(e,"Updating…","Actualizando…"):a(e,"Calculating…","Calculando…")],OWFX=e==="en"&&l==="COP"&&owRate?t.jsx("span",{"data-ow":"ride-fx",children:"Exchange rate 1 USD = "+new Intl.NumberFormat("en-US").format(Math.round(owRate))+" COP"}):null,OWSUB=t.jsxs("div",{"data-ow":"price-sub",children:[t.jsx("style",{children:"[data-ow=price-sub]{margin-top:4px;font-size:clamp(10px,3.1vw,11.5px);opacity:.75}[data-ow=price-sub] p{font-size:inherit!important;margin:0!important;opacity:1!important;white-space:nowrap}[data-ow=price-sub] [data-ow=sub-row]{display:flex;align-items:baseline;gap:6px;white-space:nowrap}"}),RT&&!LG&&t.jsx("p",{"data-ow":"ride-rt-note",children:a(e,"Round trip total: there and back.","Total de ida y vuelta.")}),OWQS.length===1?t.jsxs("div",{"data-ow":"sub-row",children:[t.jsx(Se,{amount:OWQS[0],currency:l}),OWFX]}):t.jsxs("div",{children:[OWQS.map(z=>t.jsx("div",{"data-ow":"sub-row",children:t.jsx(Se,{amount:z,currency:l})},z)),OWFX&&t.jsx("div",{"data-ow":"sub-row",children:OWFX})]})]}),'''
s=one(s,'[H,O]=r.useState(!1);r.useEffect(()=>{const f=()=>owSAs(OWASf)',DER+'[H,O]=r.useState(!1);r.useEffect(()=>{const f=()=>owSAs(OWASf)')

# validation
s=one(s,'RT&&!LG&&OWRDv+"T"+owRK<=E+"T"+$&&c.push(a(e,"The return must be after the pickup.","El regreso debe ser después de la recogida."))','OWRE&&c.push(OWREm)')

# save/restore
s=one(s,'function OWSX(){return{rd:owRD,rk:owRK,','function OWSX(){return{lt:owLt,sm:owSm,rd:owRD,rk:owRK,')
s=one(s,'const o=owDK(R0);o.rd&&owSRD(o.rd);','const o=owDK(R0);R0&&(typeof R0.lt=="boolean"?owSLt(R0.lt):R0.rt&&owSLt(!0),typeof R0.sm=="boolean"&&owSSm(R0.sm));o.rd&&owSRD(o.rd);')
s=one(s,'owPS,owPH]);/*OWPK*/','owPS,owPH,owLt,owSm]);/*OWPK*/')
# default return time when return is switched on
s=one(s,'function OWSX(){','function OWRTon(on){setRT(on);if(on){const g=new Date(b.getTime()+((OWDUR||0)+60)*6e4);g.setMinutes(Math.ceil(g.getMinutes()/15)*15,0,0);owSRK(String(g.getHours()).padStart(2,"0")+":"+String(g.getMinutes()).padStart(2,"0"))}}function OWSX(){')

# toggle row + fields UI
a0=s.index('!LG&&t.jsx(f,{label:a(e,"Is there a return trip?"')
a1=s.index(']}),OWFL.length>0&&t.jsx("section"')
UI='''!LG&&t.jsxs("div",{"data-ow":"ride-toggle-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"nowrap"},children:[t.jsx(OWSW,{id:"ride-later-toggle",on:owLt,onChange:owSLt,label:a(e,"Pick me up later","Recójame más tarde")}),t.jsx(OWSW,{id:"ride-return-toggle",on:RT,onChange:OWRTon,label:a(e,"Need a return trip","Necesito viaje de regreso")})]}),!LG&&RT&&t.jsx("div",{"data-ow":"ride-sameday-row",children:t.jsx(OWSW,{id:"ride-sameday-toggle",on:owSm,onChange:owSSm,label:a(e,"Same day","Mismo día")})}),t.jsx("style",{"data-ow":"ride-time-css",children:OWTCSS}),(LG||owLt)&&t.jsxs("div",{"data-ow":"ride-pickup-fields",className:"space-y-3",children:[t.jsx(f,{label:LG?a(e,"Date","Fecha"):RT?a(e,"First pickup date","Fecha de la primera recogida"):a(e,"Pickup date","Fecha de recogida"),lang:e,children:t.jsx(he,{value:E,onChange:OWKP(J),min:X(new Date)})}),t.jsx(f,{label:LG?a(e,"Time","Hora"):RT?a(e,"First pickup time","Hora de la primera recogida"):a(e,"Pickup time","Hora de recogida"),lang:e,children:t.jsx("div",{"data-ow":"ride-time-row","data-invalid":OWPE?"1":"0",style:OWPE?{outline:"2px solid #ef4444",outlineOffset:2,borderRadius:14}:void 0,children:t.jsx(xe,{value:$,onChange:OWKP(K),defaultTime:"08:00"})})}),OWPE&&t.jsx("p",{role:"alert","data-ow":"ride-pickup-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:a(e,"Pick a time from now on.","Elija una hora futura.")})]}),!LG&&RT&&t.jsxs("div",{"data-ow":"ride-return-fields",className:"space-y-3",children:[t.jsx("p",{"data-ow":"ride-return-title",style:{fontSize:14,fontWeight:700,margin:0},children:a(e,"Return trip pickup time","Hora de recogida del regreso")}),t.jsx("p",{className:"text-[12.5px] leading-snug opacity-65",children:a(e,"This is when the driver picks you up for the way back.","Es cuando el conductor lo recoge para el regreso.")}),!owSm&&t.jsx(f,{label:a(e,"Return pickup date","Fecha de recogida del regreso"),lang:e,children:t.jsx(he,{value:OWRDv,onChange:OWKP(owSRD),min:OWPD})}),t.jsx(f,{label:a(e,"Return pickup time","Hora de recogida del regreso"),lang:e,children:t.jsx("div",{"data-ow":"ride-time-row ride-return-time","data-invalid":OWRE?"1":"0",style:OWRE?{outline:"2px solid #ef4444",outlineOffset:2,borderRadius:14}:void 0,children:t.jsx(xe,{value:owRK,onChange:OWKP(owSRK),defaultTime:"08:00"})})}),OWRE&&t.jsx("p",{role:"alert","data-ow":"ride-return-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:OWREm})]})'''
s=s[:a0]+UI+s[a1:]
# data-ow="ride-time-row ride-return-time" would break the CSS attr selector; keep exact value
s=s.replace('"data-ow":"ride-time-row ride-return-time"','"data-ow":"ride-time-row"')

# price box: names out, conversion merged in
s=one(s,'prices:S&&VI?OWOP.map(o=>CN(e,o.c,o.l)+" "+W(o.p,l)):null','prices:S&&VI?OWPRL:null,owSub:S&&VI?OWSUB:null')
c0=s.index('t.jsxs("section",{className:"card mt-3 space-y-1 !p-4","data-ow":"ride-car-class"')
c1=s.index('t.jsxs("section",{className:"card mt-3 space-y-4 !p-4",children:[t.jsx(je,{value:m,onChange:V')
s=s[:c0]+s[c1:]
s=one(s,'x>0&&t.jsx(Se,{amount:x,currency:l,className:"text-center"})','x>0&&!OWQS.some(z=>Math.abs(z-x)<.005)&&OWOP.every(o=>Math.abs(o.p-x)>=.005)&&t.jsx(Se,{amount:x,currency:l,className:"text-center"})')

# driver bubble: car type + year make model, wraps instead of cutting off
old='t.jsxs("p",{className:"mt-0.5 truncate text-[12.5px] opacity-65",children:[s.year," ",s.make," ",s.model," · ",s.colour]})'
new='t.jsxs("p",{"data-ow":"driver-car",style:{marginTop:2,fontSize:12.5,opacity:.8,lineHeight:1.25,overflowWrap:"anywhere"},children:[CN(e,CL.includes(s.vehicle_class)?s.vehicle_class:"regular",!!s.is_luxury)," · ",[s.year,s.make,s.model].filter(Boolean).join(" "),s.colour?" · "+s.colour:""]})'
s=one(s,old,new)

# pet row: two small switches on one row
p0=s.index('t.jsx("p",{className:"text-[13px] font-semibold opacity-80",children:a(e,"Does your pet shed hair?"')
p1=s.index(']})]}),owNd.includes("other")&&')
PET='''t.jsxs("div",{"data-ow":"ride-pet-toggles",style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"nowrap"},children:[t.jsx(OWSW,{id:"ride-pet-sheds",on:owPS==="yes",onChange:z=>owSPS(z?"yes":"no"),label:a(e,"Sheds hair","Suelta pelo")}),t.jsx(OWSW,{id:"ride-pet-hypo",on:owPH==="yes",onChange:z=>owSPH(z?"yes":"no"),label:a(e,"Hypoallergenic?","¿Hipoalergénica?")})]})'''
s=s[:p0]+PET+s[p1+3:]  # drop options-end + je-close, keep details-close

# ---------- write ----------
REQ2="Request-"+h8(s)+".js"
ix=one(ix,REQ,REQ2,2)
assert ix.count('u2="20261218210000-commission9"')==1
ix=ix.replace('20261218210000-commission9',BUILD)
wr(PS2,ps);wr(REQ2,s);wr(IDX,ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T22:00:00.000Z"},separators=(',',':')))
print(REQ2,PS2)
