#!/usr/bin/env python3
"""Builds Request-Pricing4.js and SavedPlaces-Loc4.js from the PRICING3 chunks, and stamps host + manifest from main.
Run from repo root on a checkout where main's index-WguBc3sX.js / app-version.json are untouched (git show ec7d44ec:...)."""
import subprocess,sys,json
def rep(s,a,b,n=1):
    c=s.count(a)
    if c!=n: sys.exit("anchor count %d != %d: %s"%(c,n,a[:90]))
    return s.replace(a,b)
BUILD="20261218600000-pricing4"
# ---------- SavedPlaces-Loc4 ----------
sp=open('SavedPlaces-Loc3.js',encoding='utf8').read()
# block 3: a deliberate tap on a denied location must show the denied message; ownership is checked first, the denied
# state is no longer folded into ok() (which made the run end quietly as idle before the message line was reached).
sp=rep(sp,'ok=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0&&(!pm||pm.state!=="denied")&&(man||lr.current==="")};',
 'own=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0&&(man||lr.current==="")},ok=()=>own()&&(!pm||pm.state!=="denied");')
sp=rep(sp,'if(!ok()){bail();return}\nif(pm&&pm.state==="denied"){setS("denied");return}',
 'if(!own()){bail();return}\nif(pm&&pm.state==="denied"){if(man)setS("denied");else bail();return}')
# block 1: standalone pickup marker (no Directions, no quote, no reverse lookup)
sp=rep(sp,'export{OWSPPL,OWSPLC,OWSPNote,OWSPList,OWSPREV,',
 '''function OWSPPIN(o){const{e,lat,lng}=o,ref=R.useRef(null),[bad,setBad]=R.useState(!1);
R.useEffect(()=>{let on=!0;setBad(!1);OWMP().then(g=>{if(!on||!ref.current||!g||!g.maps)return;const c={lat,lng},m=new g.maps.Map(ref.current,{center:c,zoom:17,disableDefaultUI:!0,gestureHandling:"cooperative",clickableIcons:!1});new g.maps.Marker({position:c,map:m,clickable:!1})}).catch(()=>{on&&setBad(!0)});return()=>{on=!1}},[lat,lng]);
return X.jsxs("div",{"data-ow":"ride-pin-map-wrap",style:{marginTop:8},children:[X.jsx("div",{ref:ref,role:"img","data-ow":"ride-pin-map","data-lat":lat.toFixed(5),"data-lng":lng.toFixed(5),"aria-label":T(e,"Map showing your pickup pin","Mapa con tu pin de recogida"),style:{height:212,borderRadius:16,overflow:"hidden",background:"rgba(128,128,128,.14)"}}),bad?X.jsx("p",{role:"status",className:"text-[12.5px] opacity-70",style:{margin:"6px 0 0"},children:T(e,"The map could not load. Check the pin position here: "+lat.toFixed(5)+", "+lng.toFixed(5),"No se pudo cargar el mapa. Revisa la posición del pin aquí: "+lat.toFixed(5)+", "+lng.toFixed(5))}):null]})}
export{OWSPPIN,OWSPPL,OWSPLC,OWSPNote,OWSPList,OWSPREV,''')
open('SavedPlaces-Loc4.js','w',encoding='utf8').write(sp)
# ---------- Request-Pricing4 ----------
r=open('Request-Pricing3.js',encoding='utf8').read()
r=rep(r,'from"./SavedPlaces-Loc3.js"','from"./SavedPlaces-Loc4.js"')
r=rep(r,'import{OWSPPL,OWSPLC,','import{OWSPPIN,OWSPPL,OWSPLC,')
# block 2a: a carried stale object that is invalid is not a terminal result; only the current attempt's own result may be terminal
r=rep(r,'const owSane=x=>x&&typeof x==="object"&&!(Number.isFinite(x.km)&&x.km>0&&x.km<2e3&&Number.isFinite(x.minutes)&&x.minutes>0&&x.minutes<3e3)?null:x;',
 'const owSane=x=>x&&typeof x==="object"&&!(Number.isFinite(x.km)&&x.km>0&&x.km<2e3&&Number.isFinite(x.minutes)&&x.minutes>0&&x.minutes<3e3)?(x.owStale?void 0:null):x;')
# block 2b: claim the attempt before advancing the counter (one Directions request per deliberate retry)
r=rep(r,'OWQ1r=r.useRef("idle"),','OWQ1r=r.useRef("idle"),OWRCn=r.useRef(0),OWRCr=r.useRef(0),')
r=rep(r,'onClick:()=>owSRn(n=>n+1),className:"btn-secondary"','onClick:()=>{const nx=owRn+1;if(OWRCn.current>=nx||!owQb(OWQ1))return;OWRCn.current=nx;owSRn(nx)},className:"btn-secondary"')
r=rep(r,'onClick:()=>{owQb(OWQo)&&owSRn(n=>n+1);owQb(OWQr)&&owSRr(n=>n+1)}',
 'onClick:()=>{if(owQb(OWQo)){const nx=owRn+1;if(OWRCn.current<nx){OWRCn.current=nx;owSRn(nx)}}if(owQb(OWQr)){const nx=owRr+1;if(OWRCr.current<nx){OWRCr.current=nx;owSRr(nx)}}}')
# block 1a: confirm only the exact displayed point
r=rep(r,'function OWPINcf(){const g=OWDG.current.pu;if(!g||!g.pin||g._l!==i.trim()||g.scope!==P)return;',
 'function OWPINcf(la,ln){const g=OWDG.current.pu;if(!g||!g.pin||g._l!==i.trim()||g.scope!==P||!Number.isFinite(g.lat)||!Number.isFinite(g.lng)||g.lat!==la||g.lng!==ln){setOWGT(x=>x+1);return}')
r=rep(r,'onClick:OWPINcf,className:"btn-secondary"','onClick:()=>OWPINcf(g.lat,g.lng),className:"btn-secondary"')
r=rep(r,'function OWPINunpin(){','function OWPINmk(){const g=OWDG.current.pu;return OWPINL()&&g&&g.pin&&!g.ok&&g._l===i.trim()&&g.scope===P&&Number.isFinite(g.lat)&&Number.isFinite(g.lng)?g:null}function OWPINunpin(){')
# block 1b: marker instead of the route preview while the pin is unconfirmed (route links would carry the neutral label)
r=rep(r,'!OWG&&i&&u&&t.jsx(ye,{','!OWG&&OWPINU()&&(()=>{const g=OWPINmk();return g?t.jsx(OWSPPIN,{e:e,lat:g.lat,lng:g.lng}):null})(),!OWG&&i&&u&&!OWPINU()&&t.jsx(ye,{')
# block 1c: prompt in the visible Suggested-price paragraph
r=rep(r,'"data-empty":x>0||i.trim()&&u.trim()?void 0:"1"','"data-empty":x>0||!OWPINU()&&i.trim()&&u.trim()?void 0:"1"')
r=rep(r,'children:x>0?W(x,l,!0):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…")',
 'children:x>0?W(x,l,!0):OWPINU()?a(e,"Confirm the pin to see the price","Confirma el pin para ver el precio"):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…")')
# block 4: required input is part of the new-request Send predicate (revoked permission clears the pickup)
r=rep(r,'disabled:OWSPg.held||!UN&&OWPINU()||','disabled:OWSPg.held||!UN&&(OWPINU()||i.trim().length<3||u.trim().length<3)||')
open('Request-Pricing4.js','w',encoding='utf8').write(r)
# ---------- host + manifest from main ----------
h=subprocess.check_output(['git','show','ec7d44ec:index-WguBc3sX.js']).decode('utf8')
h=rep(h,'Request-pxkA_5r0.js','Request-Pricing4.js',2)
h=rep(h,'20261218570000-mycarpick6',BUILD,h.count('20261218570000-mycarpick6'))
open('index-WguBc3sX.js','w',encoding='utf8').write(h)
a=json.loads(subprocess.check_output(['git','show','ec7d44ec:app-version.json']))
a['buildId']=BUILD; a['builtAt']="2026-12-19T11:00:00.000Z"
open('app-version.json','w').write(json.dumps(a,separators=(',',':'))+"\n")
print("ok")
