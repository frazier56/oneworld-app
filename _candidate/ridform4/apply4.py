#!/usr/bin/env python3
# RIDEFORM4 re-apply script. Run in repo root at candidate dd300c1a (RIDEFORM3 files present).
import hashlib,base64,json,os,re
BUILD="20261218230000-ridform4"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-jnwyCBes.js";PS="PriceStepper-1HgR1X9B.js";IDX="index-WguBc3sX.js"
s=rd(REQ);ps=rd(PS);ix=rd(IDX)

# ---- PriceStepper: retry nonce in key; a null (terminal) prior value is never shown as the answer for a new key
ps=one(ps,"function q(e,r,a,t,region){","function q(e,r,a,t,region,owN){")
ps=one(ps,"@${Math.round(m/9e5)}`:\"\"","@${Math.round(m/9e5)}${owN?\"#r\"+owN:\"\"}`:\"\"")
ps=one(ps,"v:z.b===G(c,i,s)?z.v:void 0,b:G(c,i,s),owS:z.b===G(c,i,s)}","v:z.b===G(c,i,s)&&z.v!==null?z.v:void 0,b:G(c,i,s),owS:z.b===G(c,i,s)}")
ps=one(ps,"(d.b===G(c,i,s)?OWSTL(d.v):void 0)","(d.b===G(c,i,s)&&d.v!==null?OWSTL(d.v):void 0)")
PS2="PriceStepper-"+h8(ps)+".js"
s=one(s,'from"./'+PS+'"','from"./'+PS2+'"')

# ---- Request
s=one(s,'[owLt,owSLt]=r.useState(!1),','[owLt,owSLt]=r.useState(!1),[owRn,owSRn]=r.useState(0),')
# return route gets the retry nonce
s=one(s,'new Date(OWRDv+"T"+owRK).toISOString():null,VI?VI.c:null),OWOP2=','new Date(OWRDv+"T"+owRK).toISOString():null,VI?VI.c:null,owRn),OWOP2=')
# derived states
DER='''OWSET=!!(S&&!S.owStale&&Number.isFinite(S.minutes)),OWRW=RT&&!LG&&!OWRE&&!OWSET&&i.trim().length>=3&&u.trim().length>=3&&new Date(OWRDv+"T"+owRK).getTime()<=b.getTime()+864e5,OWRWu=OWRW&&S===null,OWRWm=S===null?a(e,"We could not work out the ride time. Change the addresses, or pick a return more than a day after the first pickup.","No pudimos calcular el tiempo del viaje. Cambie las direcciones o elija un regreso más de un día después de la primera recogida."):a(e,"Checking the ride time. One moment.","Calculando el tiempo del viaje. Un momento."),OWRQU=!!(RT&&!LG&&i.trim().length>=3&&u.trim().length>=3&&OWRS===null),OWRQUm=a(e,"We could not price the return trip. Try again, or change the return time or addresses.","No pudimos calcular el precio del regreso. Intente de nuevo, o cambie la hora o las direcciones del regreso."),'''
s=one(s,'OWRQL=OWCB.map(o=>OWQV(o))',DER+'OWRQL=OWCB.map(o=>OWQV(o))')
# validation: unsettled outbound estimate or unavailable return quote blocks Send
s=one(s,'OWRE&&c.push(OWREm),','OWRE&&c.push(OWREm),OWRW&&c.push(OWRWm),OWRQU&&c.push(OWRQUm),')
# (a) resume of older round-trip drafts keeps the effective return date
s=one(s,'typeof R0.sm=="boolean"&&owSSm(R0.sm));','typeof R0.sm=="boolean"?owSSm(R0.sm):R0.rt&&R0.dt&&owSSm(!!(o.rd&&o.rd===R0.dt)));')
# (b) later-only / not-same-day drafts persist
s=one(s,'||owPH||m!=="offer"||H)){sessionStorage.removeItem(DK)','||owPH||owLt||!owSm||m!=="offer"||H)){sessionStorage.removeItem(DK)')
# (c) UI
s=one(s,'"data-invalid":OWRE?"1":"0",style:OWRE?{','"data-invalid":OWRE||OWRWu?"1":"0",style:OWRE||OWRWu?{')
OLDE='OWRE&&t.jsx("p",{role:"alert","data-ow":"ride-return-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:OWREm})]})]}'
NEWE='OWRE&&t.jsx("p",{role:"alert","data-ow":"ride-return-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:OWREm}),OWRW&&(OWRWu?t.jsx("p",{role:"alert","data-ow":"ride-return-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:OWRWm}):t.jsx("p",{role:"status","aria-live":"polite","data-ow":"ride-return-wait",className:"text-[13px] opacity-65",style:{margin:0},children:OWRWm}))]})]}'
s=one(s,OLDE,NEWE)
# (d) settled unavailable return quote with recovery
OLDW='"data-ow":"ride-rt-total-wait","aria-live":"polite","aria-busy":"true",className:"text-center",children:[t.jsx("p",{className:"text-[13px] font-semibold opacity-65",children:a(e,OWWAIT()[0],OWWAIT()[1])}),'
NEWW='"data-ow":OWRQU?"ride-rt-total-unavailable":"ride-rt-total-wait","aria-live":"polite","aria-busy":OWRQU?"false":"true",className:"text-center",children:[OWRQU?t.jsxs("div",{role:"alert",className:"space-y-2",children:[t.jsx("p",{className:"text-[13px] font-semibold",style:{color:"#ef4444",margin:0},children:OWRQUm}),t.jsx("button",{type:"button","data-ow":"ride-rt-retry",onClick:()=>owSRn(n=>n+1),className:"btn-secondary",style:{minHeight:40,padding:"0 16px",borderRadius:12,fontWeight:700},children:a(e,"Try again","Intentar de nuevo")})]}):t.jsx("p",{className:"text-[13px] font-semibold opacity-65",children:a(e,OWWAIT()[0],OWWAIT()[1])}),'
s=one(s,OLDW,NEWW)
s=one(s,'children:RT&&!LG?(OWp2!=null?','children:RT&&!LG?(OWRQU?a(e,"Return price unavailable","Precio del regreso no disponible"):OWp2!=null?')
# invisible placeholder must not take space when unavailable
s=one(s,'t.jsx("div",{"aria-hidden":"true",className:"invisible",children:t.jsx(Se,{amount:x,currency:l,className:"text-center"})})]}),p!=null','OWRQU?null:t.jsx("div",{"aria-hidden":"true",className:"invisible",children:t.jsx(Se,{amount:x,currency:l,className:"text-center"})})]}),p!=null')

REQ2="Request-"+h8(s)+".js"
ix=one(ix,REQ,REQ2,2)
ix=one(ix,"20261218220000-ridform3",BUILD)
wr(REQ2,s);wr(PS2,ps);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T23:00:00.000Z"},separators=(",",":")))
print(REQ2,PS2)
