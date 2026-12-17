#!/usr/bin/env python3
# RIDEFORM5 re-apply script. Run in repo root at candidate d946db0a (RIDEFORM4 files present).
# ONE quote state machine per leg (idle/pending/retrying/stale/ready/unusable/failed) + ONE view model
# (owQview) feeding Send gate, status line, red outline, Retry, aria-busy and the upper price row.
import hashlib,base64,json
BUILD="20261218240000-ridform5"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
REQ="Request-AJ1nmBG9.js";PS="PriceStepper-jPEl2Zno.js";IDX="index-WguBc3sX.js"
s=rd(REQ);ps=rd(PS);ix=rd(IDX)

# ================= PriceStepper =================
# (1) parser contract (Max handoff): every expected leg needs finite positive distance AND duration; traffic value only
#     when finite positive else that SAME leg's ordinary duration; exact seconds kept (sec); rounding only for display.
i=ps.index('function owLegs(res){');j=ps.index('const OWSW=new WeakMap')
NEWL='function owLegs(res,n){const g=res&&res.routes&&res.routes[0]&&res.routes[0].legs,ok=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;if(!Array.isArray(g)||!Number.isInteger(n)||n<1||g.length!==n)return null;const L=g.map(w=>{const t=w&&w.duration_in_traffic&&w.duration_in_traffic.value,tr=ok(t);return{m:w&&w.distance&&w.distance.value,s:tr?t:w&&w.duration&&w.duration.value,tr}});if(L.some(w=>!ok(w.m)||!ok(w.s)))return null;const m=L.reduce((M,w)=>M+w.m,0),s=L.reduce((M,w)=>M+w.s,0);return{km:m/1e3,minutes:Math.max(1,Math.round(s/60)),sec:s,...(L.every(w=>w.tr)?{}:{est:!0})}}'
ps=ps[:i]+NEWL+ps[j:]
ps=one(ps,'const N0=owLegs(res),','const N0=owLegs(res,pts.length-1),')
ps=one(ps,'return{km,minutes:Math.max(1,Math.round(km/25*60)),est:!0}','return{km,minutes:Math.max(1,Math.round(km/25*60)),sec:Math.max(60,km/25*3600),est:!0}')
# (2) a fallback MISS never settles the quote while the primary request is outstanding; bounded deadline settles to Retry
ps=one(ps,'let live=!0,done=!1;','let live=!0,done=!1,got=!1;')
ps=one(ps,'if(live&&!done)l(x&&{...x,pts:[P0,...mid,end]})','if(live&&!done&&x){got=!0;l({...x,pts:[P0,...mid,end]})}')
ps=one(ps,'},8e3);ptsP.then(','},8e3),dead=setTimeout(()=>{if(live&&!done&&!got)l(null)},2e4);ptsP.then(')
ps=one(ps,'clearTimeout(slow)','clearTimeout(slow),clearTimeout(dead)',3)
ps=one(ps,'f.set(o,N);if(live)l(N)})','f.set(o,N);if(live){N&&(got=!0);l(N)}})')
PS2="PriceStepper-"+h8(ps)+".js"
s=one(s,'from"./'+PS+'"','from"./'+PS2+'"')

# ================= Request =================
SM='/*RF5 quote state machine*/function owQs(act,v,rn){if(!act)return"idle";if(v===null)return"failed";if(v===void 0)return rn>0?"retrying":"pending";if(v.owStale)return"stale";return Number.isFinite(v.minutes)&&v.minutes>0&&Number.isFinite(v.km)&&v.km>0?"ready":"unusable"}function owQw(st){return st==="pending"||st==="retrying"||st==="stale"}function owQb(st){return st==="failed"||st==="unusable"}function owQview(act,re,tight,out,ret){const om=act&&!re&&tight&&out!=="ready"?(owQb(out)?"bad":"wait"):null,rm=act&&ret!=="ready"?(owQb(ret)?"bad":"wait"):null,busy=om==="wait"||rm==="wait";return{outMsg:om,retMsg:rm,block:!!(om||rm),outline:om==="bad",retry:om==="bad"||rm==="bad",busy,price:!act?"idle":om==="bad"||rm==="bad"?"unavailable":busy?(out==="stale"||ret==="stale"?"updating":"calculating"):"ready"}}'
s=one(s,'/*OWRT*/function owDK(','/*OWRT*/'+SM+'function owDK(')
s=one(s,'[owRn,owSRn]=r.useState(0),','[owRn,owSRn]=r.useState(0),OWQGr=r.useRef(!1),')
# the retry nonce reaches BOTH legs
s=one(s,'Number.isNaN(b.getTime())?null:b.toISOString(),VI?VI.c:null),p0=','Number.isNaN(b.getTime())?null:b.toISOString(),VI?VI.c:null,owRn),p0=')
s=one(s,'OWOP2=RT&&!LG&&OWRS&&!OWRS.owStale&&VI?','OWOP2=RT&&!LG&&OWRS&&!OWRS.owStale&&VI&&owQs(!0,OWRS,0)==="ready"?')
# states + exact-seconds arrival from the same pickup instant the create payload uses (effective Now)
s=one(s,'OWDUR=S&&!S.owStale&&Number.isFinite(S.minutes)?S.minutes:0,','OWPK=!LG&&!owLt?OWASf(b):b,OWACT=!!(RT&&!LG&&i.trim().length>=3&&u.trim().length>=3),OWQo=owQs(OWACT,S,owRn),OWQr=owQs(OWACT,OWRS,owRn),OWDUR=S&&!S.owStale&&Number.isFinite(S.sec||S.minutes*60)?(S.sec||S.minutes*60)/60:0,')
s=one(s,'<=b.getTime()+OWDUR*6e4,','<=OWPK.getTime()+OWDUR*6e4,')
DEL='OWSET=!!(S&&!S.owStale&&Number.isFinite(S.minutes)),OWRW=RT&&!LG&&!OWRE&&!OWSET&&i.trim().length>=3&&u.trim().length>=3&&new Date(OWRDv+"T"+owRK).getTime()<=b.getTime()+864e5,OWRWu=OWRW&&S===null,OWRWm=S===null?'
NEW='OWSET=OWQo==="ready",OWQV8=owQview(OWACT,OWRE,new Date(OWRDv+"T"+owRK).getTime()<=OWPK.getTime()+864e5,OWQo,OWQr),OWRW=OWQV8.outMsg!==null,OWRWu=OWQV8.outMsg==="bad",OWRWm=OWRWu?'
s=one(s,DEL,NEW)
s=one(s,'OWRQU=!!(RT&&!LG&&i.trim().length>=3&&u.trim().length>=3&&OWRS===null),','OWRQU=OWQV8.retMsg==="bad",OWQRW=OWQV8.retMsg==="wait",OWQRWm=a(e,"Checking the return price. One moment.","Calculando el precio del regreso. Un momento."),OWQGs=(OWQGr.current=OWQV8.block,0),')
s=one(s,'OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWUPD()?','OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWQV8.price==="unavailable"?a(e,"Price unavailable","Precio no disponible"):OWUPD()?')
s=one(s,'OWRQU&&c.push(OWRQUm),','OWRQU&&c.push(OWRQUm),OWQRW&&c.push(OWQRWm),')
s=one(s,'if(ae(!0),j||c.length||!P||BZ.current)return;','if(ae(!0),j||c.length||OWQGr.current||!P||BZ.current)return;')
s=one(s,'if(OWCUR.current!==OWSN0){w(a(e,"The addresses changed. Check them and send again.","Las direcciones cambiaron. Revise y envíe de nuevo."));return}','if(OWCUR.current!==OWSN0){w(a(e,"The addresses changed. Check them and send again.","Las direcciones cambiaron. Revise y envíe de nuevo."));return}if(OWQGr.current){w(a(e,"The ride quote changed. Check it and send again.","La cotización cambió. Revise y envíe de nuevo."));return}')
s=one(s,'"data-ow":"ride-send",onClick:UN?UCk:oe,"aria-busy":j,','"data-ow":"ride-send","data-qs":OWQo+"/"+OWQr,onClick:UN?UCk:oe,"aria-busy":j||OWQV8.busy,')
# create boundary: ONE effective pickup instant for validation and payload; timing re-checked after the awaited reads
s=one(s,'const OWSN0=OWCUR.current;','const OWSN0=OWCUR.current,OWPKs=!LG&&!owLt?OWASf(owAs):b;')
s=one(s,'pickupAt:(!LG&&!owLt?OWASf(owAs):b),','pickupAt:OWPKs,')
s=one(s,'if(OWQGr.current){w(a(e,"The ride quote changed.','if(RT&&!LG&&new Date(OWRDv+"T"+owRK).getTime()<=OWPKs.getTime()+OWDUR*6e4){w(OWREm);return}if(OWQGr.current){w(a(e,"The ride quote changed.')
RED='style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0}'
OLDW='OWRW&&(OWRWu?t.jsx("p",{role:"alert","data-ow":"ride-return-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:OWRWm}):t.jsx("p",{role:"status","aria-live":"polite","data-ow":"ride-return-wait",className:"text-[13px] opacity-65",style:{margin:0},children:OWRWm}))]})]}'
NEWW=('OWRW&&(OWRWu?t.jsx("p",{role:"alert","data-ow":"ride-return-error",'+RED+',children:OWRWm}):t.jsx("p",{role:"status","aria-live":"polite","aria-busy":"true","data-ow":"ride-return-wait",className:"text-[13px] opacity-65",style:{margin:0},children:OWRWm})),'
 'OWRQU&&t.jsx("p",{role:"alert","data-ow":"ride-return-quote-error",'+RED+',children:OWRQUm}),'
 'OWQRW&&t.jsx("p",{role:"status","aria-live":"polite","aria-busy":"true","data-ow":"ride-return-quote-wait",className:"text-[13px] opacity-65",style:{margin:0},children:OWQRWm}),'
 'OWQV8.retry&&t.jsx("button",{type:"button","data-ow":"ride-rt-retry",onClick:()=>owSRn(n=>n+1),className:"btn-secondary",style:{minHeight:40,padding:"0 16px",borderRadius:12,fontWeight:700},children:a(e,"Try again","Intentar de nuevo")})]})]}')
s=one(s,OLDW,NEWW)
# price areas show the settled state as text; the ONE Retry lives with the return controls (both price modes)
OLDB=',t.jsx("button",{type:"button","data-ow":"ride-rt-retry",onClick:()=>owSRn(n=>n+1),className:"btn-secondary",style:{minHeight:40,padding:"0 16px",borderRadius:12,fontWeight:700},children:a(e,"Try again","Intentar de nuevo")})]}):t.jsx("p",{className:"text-[13px] font-semibold opacity-65"'
s=one(s,OLDB,']}):t.jsx("p",{className:"text-[13px] font-semibold opacity-65"')

REQ2="Request-"+h8(s)+".js"
ix=one(ix,REQ,REQ2,2)
ix=one(ix,"20261218230000-ridform4",BUILD)
wr(REQ2,s);wr(PS2,ps);wr(IDX,ix)
wr("app-version.json",json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T23:59:00.000Z"},separators=(",",":")))
print(REQ2,PS2)
