#!/usr/bin/env python3
"""Location3 patch set. usage: apply_loc3.py <src-dir-with-Loc1/Pricing2 files> <out-dir>
Builds SavedPlacesCore-Loc3.js, SavedPlaces-Loc3.js, Request-Loc3.js (from Request-Loc1.js) and
Request-Pricing3.js (from Request-Pricing2.js, Loc3 patches + one-way Send/Retry pricing fix)."""
import sys,os
src,out=sys.argv[1],sys.argv[2]
rd=lambda p:open(os.path.join(src,p),encoding='utf8').read()
def rep(s,old,new,tag,cnt=1):
    n=s.count(old)
    if n!=cnt: raise SystemExit(f"ANCHOR FAIL {tag}: found {n} expected {cnt}: {old[:80]}")
    return s.replace(old,new)
# ---------------- Core ----------------
c=rd('SavedPlacesCore-Loc1.js')
c=rep(c,'return{label:r.formatted_address.trim().slice(0,200),c,approx:!(w.b||w.s)||!near(w)||!(A<=75),d:w.d==null?null:Math.round(w.d)}}',
 'return{label:r.formatted_address.trim().slice(0,200),c,approx:!(w.b||w.s)||!near(w)||!(A<=75),d:w.d==null?null:Math.round(w.d),k:w.b||w.s?"addr":"route"}}','core.geo2')
i=c.index('/* Reverse geocode a point and pick its address')
j=c.index('/* One fix, tuned for accuracy')
newpick='''/* Country of ANY reverse result (used only to gate an unresolved pin). */
function owSpAnyCo(rs){for(const r of Array.isArray(rs)?rs:[]){const co=(r&&r.address_components||[]).find(x=>x&&Array.isArray(x.types)&&x.types.includes("country"));if(co&&typeof co.short_name==="string"&&/^[A-Za-z]{2}$/.test(co.short_name))return co.short_name.toUpperCase()}return null}
/* Label and point must agree. (1) ONE validated Nearby residence: its OWN name + address + country, never mixed with a reverse street. (2) else only a COMPLETE (building/street address, not a bare road), NEARBY (<=100 m), in-country reverse label. (3) else an unresolved pin: no street label, the caller shows an editable, neutral pin that must be confirmed. */
async function owSpPick(g,pt,acc,ok){if(ok&&!ok())return null;const rs=await new Promise(res=>{const tm=setTimeout(()=>res(null),7e3);try{new g.maps.Geocoder().geocode({location:pt},(r,t)=>{clearTimeout(tm);res(t==="OK"&&Array.isArray(r)?r:null)})}catch{clearTimeout(tm);res(null)}});if(ok&&!ok())return null;const pk=rs&&owSpPickGeo2(rs,acc,pt);if(ok&&!ok())return null;const nr=await owSpNear(g,pt,acc,ok);if(ok&&!ok())return null;const A=Number(acc);if(nr&&nr.addr&&nr.c)return{label:owSpNamed(nr.name,nr.addr),c:nr.c,approx:!(A<=75),d:nr.d,src:"near"};if(pk&&pk.k==="addr"&&pk.d!=null&&pk.d<=100)return{label:pk.label,c:pk.c,approx:!!pk.approx||!(A<=75),d:pk.d,src:"rev"};const co=(nr&&nr.c)||owSpAnyCo(rs);return co?{unresolved:!0,c:co,acc:Number.isFinite(A)?A:null,d:pk&&pk.d!=null?pk.d:null,src:"pin"}:null}
'''
c=c[:i]+newpick+c[j:]
c=rep(c,'if(here&&s==="moved")return','if(here&&s==="pin")return Number.isFinite(m)&&m>0?T("No street address found for this spot (device accuracy about "+m+" m). Confirm this pin, move it on the map, or type an address.","No encontramos una dirección para este punto (precisión del dispositivo: unos "+m+" m). Confirma este pin, muévelo en el mapa o escribe una dirección."):T("No street address found for this spot. Confirm this pin, move it on the map, or type an address.","No encontramos una dirección para este punto. Confirma este pin, muévelo en el mapa o escribe una dirección.");if(here&&s==="moved")return','core.msg')
c=rep(c,'export{owSpGen,','export{owSpAnyCo,owSpGen,','core.export')
open(os.path.join(out,'SavedPlacesCore-Loc3.js'),'w',encoding='utf8').write(c)
# ---------------- SavedPlaces ----------------
p=rd('SavedPlaces-Loc1.js')
p=rep(p,'"./SavedPlacesCore-Loc1.js"','"./SavedPlacesCore-Loc3.js"','sp.import')
p=rep(p,'function OWSPLC(tk,lr,fill,auto,lang){','''const PINL=l=>l==="es"||l==="co"?"Pin en el mapa":"Pin on the map";
/* Session latch: a run belongs to the route it started on. Navigation intent (link click, history, page hide) or a changed path retires it for good; re-entering the same route cannot revive it. */
function arm(gen,p0){const ck=()=>{if(location.pathname!==p0)gen.abort()},cl=ev=>{try{const a=ev.target&&ev.target.closest&&ev.target.closest("a[href]");if(a){const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!==p0)gen.abort()}}catch{}},ph=()=>gen.abort(),iv=setInterval(ck,150);window.addEventListener("popstate",ck);window.addEventListener("hashchange",ck);window.addEventListener("pagehide",ph);document.addEventListener("click",cl,!0);const off=()=>{clearInterval(iv);window.removeEventListener("popstate",ck);window.removeEventListener("hashchange",ck);window.removeEventListener("pagehide",ph);document.removeEventListener("click",cl,!0)};gen.subs.push(off);return off}
function OWSPLC(tk,lr,fill,auto,lang,unpin){''','sp.fn')
p=rep(p,'lg=R.useRef(lang);fl.current=fill;ao.current=auto;','lg=R.useRef(lang),up=R.useRef(unpin);fl.current=fill;ao.current=auto;lg.current=lang;up.current=unpin;','sp.refs')
p=rep(p,'kill();const gen=GEN();gn.current=gen;const id=++seq.current,t0=tk.current,ok=()=>!gen.dead&&id===seq.current&&tk.current===t0&&(man||lr.current==="");',
 'kill();const gen=GEN();gn.current=gen;const p0=location.pathname,off=arm(gen,p0);let pm=null;const id=++seq.current,t0=tk.current,ok=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0&&(!pm||pm.state!=="denied")&&(man||lr.current==="")};','sp.run.ok')
p=rep(p,'setS("find");\nlet pm=null;\ntry{','setS("find");\ntry{','sp.run.pm')
p=rep(p,'if(!fl.current(pk.label,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy})){setS("away");return}setAt(pk.label.trim());setAcc(c.accuracy);setS(pk.approx?"approx":"ok")',
 'if(pk.unresolved){const L=PINL(lg.current);if(!fl.current(L,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy,pin:!0})){setS("away");return}setAt(L);setAcc(c.accuracy);setS("pin");return}if(!fl.current(pk.label,pk.c,{lat:pt.lat,lng:pt.lng,acc:c.accuracy})){setS("away");return}setAt(pk.label.trim());setAcc(c.accuracy);setS(pk.approx?"approx":"ok")','sp.run.pin')
p=rep(p,'finally{try{pm&&(pm.onchange=null)}catch{}if(gn.current===gen&&id!==seq.current)gn.current=null}},[tk,lr,kill]);','finally{try{pm&&(pm.onchange=null)}catch{}off();if(gn.current===gen&&id!==seq.current)gn.current=null}},[tk,lr,kill]);','sp.run.fin')
p=rep(p,'const gen=GEN();gn.current=gen;const id=++seq.current,t0=tk.current,ok=()=>!gen.dead&&id===seq.current&&tk.current===t0;try{const g=await OWMP();if(!ok())return!1;const pk=await PICK2(g,ll,15,ok);if(!ok()||!pk)return!1;if(!fl.current(pk.label,pk.c,{lat:ll.lat,lng:ll.lng,acc:15}))return!1;setAt(pk.label.trim());setAcc(15);setS("moved");return!0}catch{return!1}},[tk,kill]);',
 'const gen=GEN();gn.current=gen;const p0=location.pathname,off=arm(gen,p0),id=++seq.current,t0=tk.current,ok=()=>{if(gen.dead)return!1;if(location.pathname!==p0){gen.abort();return!1}return id===seq.current&&tk.current===t0};try{const g=await OWMP();if(!ok())return!1;const pk=await PICK2(g,ll,15,ok);if(!ok()||!pk)return!1;if(pk.unresolved){const L=PINL(lg.current);if(!fl.current(L,pk.c,{lat:ll.lat,lng:ll.lng,acc:15,pin:!0}))return!1;setAt(L);setAcc(15);setS("pin");return!0}if(!fl.current(pk.label,pk.c,{lat:ll.lat,lng:ll.lng,acc:15}))return!1;setAt(pk.label.trim());setAcc(15);setS("moved");return!0}catch{return!1}finally{off()}},[tk,kill]);','sp.mv')
p=rep(p,'R.useEffect(()=>{const t=setTimeout(()=>run(!1),350);','''/* A pin shown without a street address is only valid while location permission stays granted. */
R.useEffect(()=>{if(s!=="pin")return;let pm=null,on=!0;(async()=>{try{if(navigator.permissions&&navigator.permissions.query){pm=await navigator.permissions.query({name:"geolocation"});if(!on){pm.onchange=null;return}pm.onchange=()=>{if(pm&&pm.state!=="granted"){setS("idle");setAt("");try{up.current&&up.current()}catch{}}}}}catch{}})();return()=>{on=!1;try{pm&&(pm.onchange=null)}catch{}}},[s]);
R.useEffect(()=>{const t=setTimeout(()=>run(!1),350);''','sp.perm')
p=rep(p,'here=(s==="ok"||s==="approx"||s==="moved")&&cur===g.at','here=(s==="ok"||s==="approx"||s==="moved"||s==="pin")&&cur===g.at','sp.note')
open(os.path.join(out,'SavedPlaces-Loc3.js'),'w',encoding='utf8').write(p)
# ---------------- Request ----------------
FN='''function OWPINL(){const t=i.trim();return t==="Pin on the map"||t==="Pin en el mapa"}function OWPINU(){if(!OWPINL())return!1;const g=OWDG.current.pu;return!(g&&g.pin&&g.ok&&g._l===i.trim()&&g.scope===P)}function OWPINcf(){const g=OWDG.current.pu;if(!g||!g.pin||g._l!==i.trim()||g.scope!==P)return;OWDG.current.pu={...g,ok:!0};setOWGT(x=>x+1)}function OWPINunpin(){const g=OWDG.current.pu;if(g&&g.pin){delete OWDG.current.pu;OWT.current++;U("");setPV(null);setOWGT(x=>x+1)}}'''
UI='''OWPINL()&&(()=>{const g=OWDG.current.pu,has=!!(g&&g.pin&&g._l===i.trim()&&g.scope===P);return has&&!g.ok?t.jsx("div",{"data-ow":"ride-pin-row",style:{marginTop:6},children:t.jsx("button",{type:"button","data-ow":"ride-pin-confirm",onClick:OWPINcf,className:"btn-secondary",style:{minHeight:44,padding:"0 16px",borderRadius:12,fontWeight:700},children:a(e,"Confirm this pin","Confirmar este pin")})}):has?t.jsx("p",{role:"status","data-ow":"ride-pin-confirmed",className:"text-[12.5px] opacity-70",style:{margin:"6px 0 0"},children:a(e,"Pin confirmed.","Pin confirmado.")}):t.jsx("p",{role:"status","data-ow":"ride-pin-lost",className:"text-[12.5px] opacity-70",style:{margin:"6px 0 0"},children:a(e,"Pin not confirmed. Use my location or type a pickup address.","Pin sin confirmar. Usa mi ubicación o escribe una dirección de recogida.")})})(),'''
def req(name,pricing):
    s=rd(name)
    s=rep(s,'from"./SavedPlaces-Loc1.js"','from"./SavedPlaces-Loc3.js"','rq.import')
    s=rep(s,'cont:null,_l:l.trim()};setOWGT','cont:null,_l:l.trim(),pin:!!ll.pin,ok:!1};setOWGT','rq.fill')
    s=rep(s,'OWSPLC(OWT,OWLR,OWSPfill,!UN&&!LG,e)','OWSPLC(OWT,OWLR,OWSPfill,!UN&&!LG,e,OWPINunpin)','rq.lc')
    s=rep(s,'function OWVD(){const bad=(en,es)=>a(e,en,es),pg=OWGL(i,"pu"),rel=',FN+'function OWVD(){const bad=(en,es)=>a(e,en,es),OWPB=OWPINU(),pg=OWGL(i,"pu"),rel=','rq.vd1')
    s=rep(s,'};for(let ix=0;ix<d.length;ix++){const g=OWGL(d[ix],"s"+ix);if(!g||!rel(g))','};if(OWPB)return bad("Confirm the pickup pin first, or type a pickup address.","Confirma primero el pin de recogida, o escribe una dirección de recogida.");for(let ix=0;ix<d.length;ix++){const g=OWGL(d[ix],"s"+ix);if(!g||!rel(g))','rq.vd2')
    if pricing: s=rep(s,'S=owSane(ge(i?{label:i,ll:OWLL("pu",i)}:null,','S=owSane(ge(i&&!OWPINU()?{label:i,ll:OWLL("pu",i)}:null,','rq.S')
    else: s=rep(s,'S=ge(i?{label:i,ll:OWLL("pu",i)}:null,','S=ge(i&&!OWPINU()?{label:i,ll:OWLL("pu",i)}:null,','rq.S')
    s=rep(s,'RT&&!LG&&i?{label:i,ll:OWLL("pu",i)}:null','RT&&!LG&&i&&!OWPINU()?{label:i,ll:OWLL("pu",i)}:null','rq.RS')
    s=rep(s,'onChange:s=>{U(s),OWT.current++,setPV(null)}','onChange:s=>{U(s),OWT.current++,setPV(null),OWDG.current.pu&&OWDG.current.pu.pin&&delete OWDG.current.pu}','rq.typing')
    s=rep(s,'OWGEO(i.trim(),OWRG)','(OWPINL()?Promise.resolve(null):OWGEO(i.trim(),OWRG))','rq.geo')
    s=rep(s,'const o=await De({pickup:','if(OWPINU()){OWW(a(e,"Confirm the pickup pin first.","Confirma primero el pin de recogida."));return}const o=await De({pickup:','rq.send')
    s=rep(s,'disabled:OWSPg.held||!UN&&OWACT&&(','disabled:OWSPg.held||!UN&&OWPINU()||!UN&&OWACT&&(','rq.dis')
    s=rep(s,'t.jsx(OWSPNote,{e:e,g:OWSPg,cur:i.trim()}),t.jsx(OWSPList','t.jsx(OWSPNote,{e:e,g:OWSPg,cur:i.trim()}),'+UI+'t.jsx(OWSPList','rq.ui')
    s=rep(s,'OWACT=!!(RT&&!LG&&i.trim().length>=3&&u.trim().length>=3)','OWACT=!!(RT&&!LG&&!OWPINU()&&i.trim().length>=3&&u.trim().length>=3)','rq.act')
    s=rep(s,'OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWQV8.price==="unavailable"?','OWPRL=OWQS.length?OWQS.map(z=>W(z,l,!0)):[OWPINU()?a(e,"Confirm the pin to see the price","Confirma el pin para ver el precio"):OWQV8.price==="unavailable"'+('||OWONE&&owQb(OWQ1)' if pricing else '')+'?','rq.prl')
    # draft: a pin never restores as confirmed
    s=rep(s,'pk=(x,f)=>{const g=OWGL(x,f);return g?{l:','pk=(x,f)=>{const g=OWGL(x,f);return g&&!g.pin?{l:','rq.gg')
    if pricing:
        s=rep(s,'OWQGr=r.useRef(!1),','OWQGr=r.useRef(!1),OWQ1r=r.useRef("idle"),','rq.p1')
        s=rep(s,'OWQo=owQs(OWACT,S,owRn),','OWONE=!RT&&!LG&&!OWPINU()&&i.trim().length>=3&&u.trim().length>=3,OWQ1=owQs(OWONE,S,owRn),OWQ1s=(OWQ1r.current=OWONE?OWQ1:"ready",0),OWQo=owQs(OWACT,S,owRn),','rq.p2')
        s=rep(s,'||!UN&&OWACT&&(','||!UN&&OWONE&&OWQ1!=="ready"||!UN&&OWACT&&(','rq.p3') if False else s
        s=rep(s,'disabled:OWSPg.held||!UN&&OWPINU()||!UN&&OWACT&&(','disabled:OWSPg.held||!UN&&OWPINU()||!UN&&OWONE&&OWQ1!=="ready"||!UN&&OWACT&&(','rq.p3')
        s=rep(s,'if(OWQGr.current){OWW(a(e,"The ride quote changed','if(OWQGr.current||OWQ1r.current!=="ready"){OWW(a(e,"The ride quote changed','rq.p4')
        s=rep(s,'Enviar solicitud")})]})]})}/*OWRT*/','Enviar solicitud")}),OWONE&&owQb(OWQ1)&&t.jsxs("div",{"data-ow":"ride-quote-retry-row",className:"mt-2",style:{display:"flex",flexDirection:"column",gap:8},children:[t.jsx("p",{role:"alert","data-ow":"ride-quote-error",style:{color:"#ef4444",fontSize:13,fontWeight:600,margin:0},children:a(e,"We could not price this ride. Try again, or change the addresses.","No pudimos calcular el precio del viaje. Intenta de nuevo, o cambia las direcciones.")}),t.jsx("button",{type:"button","data-ow":"ride-quote-retry",onClick:()=>owSRn(n=>n+1),className:"btn-secondary",style:{minHeight:44,padding:"0 16px",borderRadius:12,fontWeight:700},children:a(e,"Try again","Intentar de nuevo")})]})]})]})}/*OWRT*/','rq.p5')
    return s
open(os.path.join(out,'Request-Loc3.js'),'w',encoding='utf8').write(req('Request-Loc1.js',False))
open(os.path.join(out,'Request-Pricing3.js'),'w',encoding='utf8').write(req('Request-Pricing2.js',True))
print("ok")
