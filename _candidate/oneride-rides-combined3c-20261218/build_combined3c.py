#!/usr/bin/env python3
"""combined3c on combined3b (8eb31603): spaced-variant search for no-space queries (real Google has no space tolerance) and no client-side counter range in the driver view. Never deletes a chunk.
Usage: python3 build_combined3c.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
OLDPA=re.search(r'PlacesAny-[A-Za-z0-9_-]+\.js',idx).group(0)
OLDRD=re.search(r'RideDetail-[A-Za-z0-9_-]+\.js',idx).group(0)
# ---- PlacesAny
pa=rd(OLDPA)
SP=r'''
/* combined3c: Google has no space tolerance, so a single typed word is also searched as its likely spaced forms (best split first) */
function owSp(q){const s=String(q||"").trim();if(!/^\p{L}{8,30}$/u.test(s))return[];const n=s.length,V=/[aeiouáéíóúü]/i,out=[];for(let i=3;i<=n-3;i++){const L=s.slice(0,i),R2=s.slice(i);if(!V.test(L)||!V.test(R2))continue;out.push({t:L+" "+R2,sc:Math.min(i,n-i)+(V.test(L[i-1])&&!V.test(R2[0])?4:0)})}return out.sort((a,b)=>b.sc-a.sc).slice(0,3).map(x=>x.t)}
'''
pa=once(pa,'const owQC=new Map;','const owQC=new Map;'+SP)
# relevance: typed text and name compared with spaces removed on both sides
pa=once(pa,'if(hit(mt))return 3;if(hit(tt))return 2;const qj=qt.join("");','if(hit(mt))return 3;const qj=qt.join(""),an=mn.replace(/ /g,"");if(qj.length>=6&&an.length>=6&&(an.includes(qj)||qj.includes(an)))return 3;if(hit(tt))return 2;')
pa=once(pa,'owLoc=(owB&&owB.reg)||"",','owLoc=(owB&&owB.reg)||"",owSpV=owSp(e),')
pa=once(pa,'const owA=await Promise.all(owQ0.map(','const owA=await Promise.all([...owQ0,...owSpV.slice(0,1)].map(')
pa=once(pa,'await owTierRun(1,[owQs[0],...owC?[owQs[0]+" "+owC]:[],...owQs.slice(1,2)],plan.prim,5e4)','await owTierRun(1,[owQs[0],...owC?[owQs[0]+" "+owC]:[],...owQs.slice(1,2),...owSpV.slice(0,2)],plan.prim,5e4)')
pa=once(pa,'await owTierRun(2,[owQs[0]+" "+owLoc,...owQs.slice(1,2).map(x=>x+" "+owLoc)],plan.prim,0)','await owTierRun(2,[owQs[0]+" "+owLoc,...owQs.slice(1,2).map(x=>x+" "+owLoc),...owSpV.slice(0,2).map(x=>x+" "+owLoc)],plan.prim,0)')
pa=once(pa,'await owTierRun(3,[owQs[0],...owQs.slice(1,2)],plan.prim,0);','await owTierRun(3,[owQs[0],...owQs.slice(1,2),...owSpV.slice(0,2),...(owSpV[0]||"").split(" ").filter(x=>x.length>=4)],plan.prim,0);')
pa=once(pa,'await owTierRun(4,[owQs[0],...owQs.slice(1,2)],bt,0)','await owTierRun(4,[owQs[0],...owQs.slice(1,2),...owSpV.slice(0,1)],bt,0)')
pan='PlacesAny-'+h8(pa)+'.js'
# ---- RideDetail: no client-side counter range at all
rdx=rd(OLDRD)
rdx=once(rdx,'const C=w?re(w.km,w.minutes,e.currency):null,B=e.price_mode==="offer"&&e.offer_amount>0?e.offer_amount:null,LO=B!=null?Number((B*.7).toFixed(2)):null,HI=B!=null?Number((B*1.3).toFixed(2)):null,[P,T]=m.useState("");m.useEffect(()=>{const q=B!=null?null:C;q!=null&&!P&&T(String(q))},[C,B]);const p=Number(P),OUT=B!=null&&p>0&&(p<LO-.001||p>HI+.001),',
 'const C=w?re(w.km,w.minutes,e.currency):null,B=e.price_mode==="offer"&&e.offer_amount>0?e.offer_amount:null,[P,T]=m.useState("");m.useEffect(()=>{const q=B!=null?null:C;q!=null&&!P&&T(String(q))},[C,B]);const p=Number(P),')
rdx=once(rdx,'OUT&&a.jsx("p",{role:"alert",className:"mt-1 text-center text-[12.5px] font-semibold text-rose-600 dark:text-rose-300",children:t(r,"That price is outside the allowed range.","Ese precio está fuera del rango permitido.")}),','')
rdx=once(rdx,'disabled:s||!(p>0)||OUT,onClick:()=>v(p)','disabled:s||!(p>0),onClick:()=>v(p)')
assert 'OUT' not in rdx.split('function lt(')[1].split('function ut(')[0] and '.7).toFixed' not in rdx and '1.3).toFixed' not in rdx
rdn='RideDetail-'+h8(rdx)+'.js'

# ---- SavedPlaces: a consent reset (granted -> prompt) or denial while a held position / reverse lookup is pending discards it; the fill also carries the exact coordinate
OLDSP=re.search(r'SavedPlaces-[A-Za-z0-9_-]+\.js',rd(OLDREQ)).group(0)
sp=rd(OLDSP)
sp=once(sp,'const deny=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state==="denied"}}catch{}return!1};',
 'const deny=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state==="denied"}}catch{}return!1},gone=async()=>{try{if(navigator.permissions&&navigator.permissions.query){const p=await navigator.permissions.query({name:"geolocation"});return p.state!=="granted"}}catch{}return!1};')
sp=once(sp,'const c=pos.p.coords,g=await OWMP();\nif(await deny()){setS(stale()?"idle":"denied");return}\n','const c=pos.p.coords,g=await OWMP();\nif(await gone()){setS("idle");return}\n')
sp=once(sp,'if(await deny()){setS(stale()?"idle":"denied");return}\nif(stale()){setS("idle");return}\nconst pk=','if(await gone()){setS("idle");return}\nif(stale()){setS("idle");return}\nconst pk=')
sp=once(sp,'if(!fl.current(pk.label,pk.c)){setS("away");return}','if(!fl.current(pk.label,pk.c,{lat:c.latitude,lng:c.longitude})){setS("away");return}')
spn='SavedPlaces-'+h8(sp)+'.js'
rq=rd(OLDREQ).replace(OLDPA,pan).replace(OLDSP,spn)
# ---- Request: remembered pickup keeps its VERIFIED guard; without a recoverable guard it is not restored (a verified pick is required)
rq=once(rq,'const OWPKp=r.useRef(""),OWPKs=r.useRef(null),OWPKr=()=>{try{','const OWPKp=r.useRef(""),OWPKs=r.useRef(null),OWPKr=()=>{try{')
rq=once(rq,'if(!v||typeof v.l!=="string"||!v.l.trim()||!(Date.now()-v.t<27e5))return;OWT.current++;U(v.l);v.c&&/^[A-Z]{2}$/.test(v.c)&&setPV({c:v.c,l:v.l.trim(),s:v.s==="place"?"place":"geocode"})}catch{}};',
 'const g=v&&v.g;if(!v||typeof v.l!=="string"||!v.l.trim()||!(Date.now()-v.t<27e5)||!g||typeof g.id!=="string"||!g.id||!Number.isFinite(g.lat)||!Number.isFinite(g.lng)||!/^[A-Z]{2}$/.test(g.country||"")||g.scope!==P||v.c!==g.country)return;OWT.current++;OWDG.current.pu={...g,_l:v.l.trim()};U(v.l);setPV({c:g.country,l:v.l.trim(),s:v.s==="place"?"place":"geocode"});setOWGT(x=>x+1)}catch{}};')
rq=once(rq,'OWPKs.current={l:lb,c:PV&&PV.l===lb?PV.c:null,s:PV&&PV.l===lb?PV.s:null,t:Date.now()};','{const gg=OWGL(lb,"pu");OWPKs.current={l:lb,c:gg?gg.country:null,s:PV&&PV.l===lb?PV.s:null,g:gg?{id:gg.id,scope:gg.scope,country:gg.country,lat:gg.lat,lng:gg.lng,cont:gg.cont||null}:null,t:Date.now()}};')
rq=once(rq,'OWPKp.current=lb},[i,PV]);','OWPKp.current=lb},[i,PV,OWGT]);')
# GPS fill carries the exact coordinate as the pickup guard
rq=once(rq,'const OWSPfill=(l,c)=>{if(!OWSPOK(c,Ne()))return!1;OWT.current++,U(l),setPV({c:String(c).toUpperCase(),l:l.trim(),s:"geocode"});return!0}',
 'const OWSPfill=(l,c,ll)=>{if(!OWSPOK(c,Ne()))return!1;OWT.current++,U(l),setPV({c:String(c).toUpperCase(),l:l.trim(),s:"geocode"});if(ll&&Number.isFinite(ll.lat)&&Number.isFinite(ll.lng)&&typeof P==="string"&&P){OWDG.current.pu={id:"gps",scope:P,country:String(c).toUpperCase(),lat:ll.lat,lng:ll.lng,cont:null,_l:l.trim()};setOWGT(x=>x+1)}return!0}')

rqn='Request-Rc'+h8(rq)+'.js'
idx=idx.replace(OLDREQ,rqn).replace(OLDPA,pan).replace(OLDRD,rdn).replace(OLDSP,spn); assert idx.count(rqn)==2 and idx.count(pan)==2
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1; idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
w(pan,pa); w(spn,sp); w(rdn,rdx); w(rqn,rq); w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T01:30:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'places':pan,'sp':spn,'rd':rdn}))
