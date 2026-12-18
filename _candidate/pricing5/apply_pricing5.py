#!/usr/bin/env python3
# Builds Request-Pricing5.js, PriceStepper-Loc5.js, SavedPlaces-Loc5.js from the PRICING4 files and stamps host + manifest from main.
import subprocess,sys,re
def git(*a):return subprocess.run(['git',*a],capture_output=True,text=True,check=True).stdout
def rep(s,old,new,n=1):
    c=s.count(old)
    if c!=n:sys.exit(f'anchor count {c}!={n}: {old[:80]!r}')
    return s.replace(old,new)
MAIN='ec7d44ec046816bca5ec8eef48ce5da956b69f2f'
R=open('Request-Pricing4.js').read();P=open('PriceStepper-Loc1.js').read();S=open('SavedPlaces-Loc4.js').read()

# ---- Block 1: one authoritative message for the visible price paragraph and OWPRL
old_prl='[OWPINU()?a(e,"Confirm the pin to see the price","Confirma el pin para ver el precio"):OWQV8.price==="unavailable"||OWONE&&owQb(OWQ1)?a(e,"Price unavailable","Precio no disponible"):OWUPD()?a(e,"Updating…","Actualizando…"):a(e,"Calculating…","Calculando…")]'
R=rep(R,old_prl,'[OWPM()]')
fn=('function OWPSk(){if(OWPINU())return"pin";if(!(i.trim()&&u.trim()))return"add";const q=RT&&!LG?null:owQs(!0,S,owRn);if(OWQV8.price==="unavailable"||q&&owQb(q))return"bad";if(OWUPD()||q==="stale")return"upd";return"calc"}'
    'function OWPM(){const k=OWPSk();return k==="pin"?a(e,"Confirm the pin to see the price","Confirma el pin para ver el precio"):k==="add"?a(e,"Add pickup and drop-off to see the price","Agregue recogida y destino para ver el precio"):k==="bad"?a(e,"Price unavailable","Precio no disponible"):k==="upd"?a(e,"Updating…","Actualizando…"):a(e,"Calculating…","Calculando…")}')
R=rep(R,'function OWWAIT(){',fn+'function OWWAIT(){')
old_par='"data-empty":x>0||!OWPINU()&&i.trim()&&u.trim()?void 0:"1","aria-live":"polite",className:"text-center font-extrabold"+(x>0?" ow-pr-amt":""),children:x>0?W(x,l,!0):OWPINU()?a(e,"Confirm the pin to see the price","Confirma el pin para ver el precio"):i.trim()&&u.trim()?a(e,"Calculating…","Calculando…"):a(e,"Add pickup and drop-off to see the price","Agregue recogida y destino para ver el precio")}'
new_par='"data-empty":x>0||OWPSk()==="calc"||OWPSk()==="upd"?void 0:"1","aria-live":"polite",className:"text-center font-extrabold"+(x>0?" ow-pr-amt":""),children:x>0?W(x,l,!0):OWPM()}'
R=rep(R,old_par,new_par)
# neutral pin points only usable when confirmed (any role: pickup, stop, destination)
R=rep(R,'function OWLL(f,l){const g=OWGL(l,f);return g?{lat:g.lat,lng:g.lng}:null}','function OWLL(f,l){const g=OWGL(l,f);return g&&(!g.pin||g.ok)?{lat:g.lat,lng:g.lng}:null}')
R=rep(R,'"./PriceStepper-Loc1.js"','"./PriceStepper-Loc5.js"')
R=rep(R,'"./SavedPlaces-Loc4.js"','"./SavedPlaces-Loc5.js"')

# ---- Block 2: PriceStepper links
P=rep(P,'const O=(e,r,a)=>`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(e)}&destination=${encodeURIComponent(a)}`+(r.length?`&waypoints=${encodeURIComponent(r.join("|"))}`:"")',
 'const owNeu=x=>{const t=String(x||"").trim();return t==="Pin on the map"||t==="Pin en el mapa"},owOk=x=>!!(x&&x.ll&&Number.isFinite(x.ll.lat)&&Number.isFinite(x.ll.lng)&&Math.abs(x.ll.lat)<=90&&Math.abs(x.ll.lng)<=180),owPt=x=>owOk(x)?x.ll.lat.toFixed(6)+","+x.ll.lng.toFixed(6):!x||!String(x.label||"").trim()||owNeu(x.label)?null:String(x.label).trim(),O=(e,r,a)=>{const o=owPt(e),d=owPt(a),w=r.map(owPt);if(!o||!d||w.some(z=>!z))return null;return`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${encodeURIComponent(o)}&destination=${encodeURIComponent(d)}`+(w.length?`&waypoints=${encodeURIComponent(w.join("|"))}`:"")}')
P=rep(P,'[owW,owSW]=v.useState(null)','[owW,owSW]=v.useState(null)')
P=rep(P,'v.useEffect(()=>()=>{owOp.current++;owRel()},[]);v.useEffect(()=>{owSW(null);if(!a.label)return;let dd=!0;(a.ll&&Number.isFinite(a.ll.lat)?Promise.resolve(a.ll):owGeo(a.label,c)).then(z=>{dd&&z&&owSW(z)});return()=>{dd=!1}},[a.label,c]);',
 'const owK=a.label+"|"+c,owZ=owOk(a)?a.ll:owW&&owW.k===owK?owW.z:null,owWh=owZ?`https://waze.com/ul?ll=${owZ.lat.toFixed(6)},${owZ.lng.toFixed(6)}&navigate=yes`:!String(a.label||"").trim()||owNeu(a.label)?null:B(a.label),owG=O(e,r.filter(x=>x&&String(x.label||"").trim()),a);v.useEffect(()=>()=>{owOp.current++;owRel()},[]);v.useEffect(()=>{owSW(null);if(!a.label||owOk(a)||owNeu(a.label))return;let dd=!0;owGeo(a.label,c).then(z=>{dd&&z&&owSW({k:a.label+"|"+c,z})});return()=>{dd=!1}},[a.label,c]);')
P=rep(P,'n.jsxs("a",{href:O(e.label,o,a.label),','owG&&n.jsxs("a",{href:owG,')
P=rep(P,'n.jsxs("a",{href:owW?`https://waze.com/ul?ll=${owW.lat.toFixed(6)},${owW.lng.toFixed(6)}&navigate=yes`:B(a.label),','owWh&&n.jsxs("a",{href:owWh,')

# ---- Block 3: SavedPlaces startup one-shot
S=rep(S,'seq=R.useRef(0),gn=R.useRef(null),','seq=R.useRef(0),gn=R.useRef(null),tm=R.useRef(0),au=R.useRef(!1),ex=R.useRef(!1),mg=R.useRef(null),ti=R.useRef(null),pm0=R.useRef(""),')
S=rep(S,'const kill=R.useCallback(()=>{const g=gn.current;gn.current=null;g&&g.abort()},[]);','const kill=R.useCallback(()=>{const g=gn.current;gn.current=null;g&&g.abort()},[]),cl=()=>{if(tm.current){clearTimeout(tm.current);tm.current=0}};')
S=rep(S,'if(!man&&(!ao.current||lr.current!==""))return;\nkill();','if(!man){if(!ao.current||lr.current!==""||au.current||ex.current||tk.current!==ti.current||location.pathname!==pm0.current||mg.current&&!mg.current.dead||gn.current&&!gn.current.dead)return;au.current=!0}else{ex.current=!0;cl()}\nkill();')
S=rep(S,'const gen=GEN();gn.current=gen;const p0=location.pathname,off=arm(gen,p0);let pm=null;','const gen=GEN();gn.current=gen;if(man)mg.current=gen;const p0=location.pathname,off=arm(gen,p0);let pm=null;')
S=rep(S,'finally{try{pm&&(pm.onchange=null)}catch{}off();if(gn.current===gen&&id!==seq.current)gn.current=null}','finally{try{pm&&(pm.onchange=null)}catch{}off();if(mg.current===gen)mg.current=null;if(gn.current===gen&&id!==seq.current)gn.current=null}')
S=rep(S,'if(!ll||!Number.isFinite(ll.lat)||!Number.isFinite(ll.lng))return!1;kill();','if(!ll||!Number.isFinite(ll.lat)||!Number.isFinite(ll.lng))return!1;ex.current=!0;cl();kill();')
S=rep(S,'R.useEffect(()=>{const t=setTimeout(()=>run(!1),350);return()=>{clearTimeout(t);kill();seq.current++}},[]);','R.useEffect(()=>{ti.current=tk.current;pm0.current=location.pathname;tm.current=setTimeout(()=>{tm.current=0;run(!1)},350);return()=>{cl();kill();seq.current++}},[]);')

open('Request-Pricing5.js','w').write(R);open('PriceStepper-Loc5.js','w').write(P);open('SavedPlaces-Loc5.js','w').write(S)
h=git('show',MAIN+':index-WguBc3sX.js')
if h.count('Request-pxkA_5r0.js')!=2:sys.exit('host refs')
h=h.replace('Request-pxkA_5r0.js','Request-Pricing5.js')
if h.count('20261218570000-mycarpick6')!=1:sys.exit('host id')
h=h.replace('20261218570000-mycarpick6','20261218620000-pricing5')
open('index-WguBc3sX.js','w').write(h)
open('app-version.json','w').write('{"buildId":"20261218620000-pricing5","builtAt":"2026-12-19T12:30:00.000Z"}\n')
print('ok')
