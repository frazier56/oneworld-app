#!/usr/bin/env python3
"""combined2: patch the combined candidate (6eff72f3) in place. Fails loudly on any anchor miss.
Usage: python3 build_combined2.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json,glob
root,BID=sys.argv[1:3]
os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
here=os.path.dirname(os.path.abspath(__file__))
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
OLDPS='PriceStepper-3i8ksXpa.js'; OLDRD='RideDetail-gl60ayuv.js'
OLDCORE=[f for f in glob.glob('SavedPlacesCore-*.js')][0]; OLDSP=[f for f in glob.glob('SavedPlaces-*.js')][0]
# ---------------- PriceStepper: route preview + price use the SAME verified coordinates as submit
ps=rd(OLDPS)
ps=once(ps,'function owEst(c,s,i,region){return Promise.all([c,...i,s].map(x=>owGeo(x,region)))',
 'function owEst(c,s,i,region){return Promise.all([c,...i,s].map(x=>x&&typeof x==="object"?Promise.resolve(x):owGeo(x,region)))')
a=ps.index('function q(e,r,a,t,region){'); endm='return d.k===o?d.v:o?f.has(o)?f.get(o):void 0:null}'; b=ps.index(endm,a)+len(endm)
newq=('function q(e,r,a,t,region){const pl=p=>((p&&p.label)||"").trim(),ll=p=>p&&p.ll&&Number.isFinite(p.ll.lat)&&Number.isFinite(p.ll.lng)?{lat:p.ll.lat,lng:p.ll.lng}:null,'
 'c=pl(e),s=pl(a),sl=r.filter(p=>pl(p)),i=sl.map(pl),'
 '/* Max hold search5: the drop-off and every stop must be the verified place the submit path uses; until then no route and no price (pend). */'
 'pend=!!(c&&s)&&(!ll(a)||sl.some(p=>!ll(p))),tk=p=>{const x=ll(p);return pl(p)+(x?"@"+x.lat.toFixed(5)+","+x.lng.toFixed(5):"")},'
 'm=Math.max(Date.now()+6e4,t?new Date(t).getTime():0),o=c&&s&&!pend?`${[e,...sl,a].map(tk).join(" → ")}@${Math.round(m/9e5)}`:"",[d,l0]=v.useState(()=>({k:o,v:o?f.get(o):null})),l=x=>l0({k:o,v:x});\n'
 'v.useEffect(()=>{if(!o){l(null);return}if(f.has(o)){l(f.get(o));return}let live=!0,done=!1;l(void 0);\n'
 '/* Pickup uses its verified place when it has one, else the same geocode the submit path uses (OWGEO with the country), else the label. */'
 'const ptsP=(ll(e)?Promise.resolve(ll(e)):owGeo(c,region)).then(x=>x||c),mid=sl.map(ll),end=ll(a);'
 'const slow=setTimeout(()=>{if(done)return;ptsP.then(P0=>owEst(P0,end,mid,region).then(x=>{if(live&&!done)l(x&&{...x,pts:[P0,...mid,end]})}))},8e3);\n'
 'ptsP.then(P0=>{const pts=[P0,...mid,end];return D().then(u=>new u.maps.DirectionsService().route({origin:pts[0],destination:pts[pts.length-1],travelMode:u.maps.TravelMode.DRIVING,waypoints:pts.slice(1,-1).map(g=>({location:g,stopover:!0})),drivingOptions:{departureTime:new Date(m),trafficModel:"bestguess"}})).then(res=>{done=!0;clearTimeout(slow);const N0=owLegs(res),N=N0&&{...N0,pts};f.set(o,N);if(live)l(N)}).catch(x=>{done=!0;clearTimeout(slow);\n'
 'const code=String(x&&(x.code||x.status)||"")+" "+String(x&&x.message||"");\n'
 'if(/ZERO_RESULTS|NOT_FOUND/.test(code)){f.set(o,null);if(live)l(null);return}\n'
 'owEst(pts[0],end,mid,region).then(z=>{const N=z&&{...z,pts};if(live)l(N)})})});\n'
 'return()=>{live=!1;clearTimeout(slow)}},[o]);\n'
 'return pend?void 0:d.k===o?d.v:o?f.has(o)?f.get(o):void 0:null}')
ps=ps[:a]+newq+ps[b:]
# map draws exactly the points the price used
ps=once(ps,'new l.maps.DirectionsService().route({origin:e.label,destination:a.label,travelMode:l.maps.TravelMode.DRIVING,waypoints:o.map(p=>({location:p,stopover:!0})),',
 'new l.maps.DirectionsService().route({origin:t.pts?t.pts[0]:e.label,destination:t.pts?t.pts[t.pts.length-1]:a.label,travelMode:l.maps.TravelMode.DRIVING,waypoints:(t.pts?t.pts.slice(1,-1):o).map(p=>({location:p,stopover:!0})),')
ps=once(ps,'owGeo(a.label,c).then(z=>{dd&&z&&owSW(z)})','(a.ll&&Number.isFinite(a.ll.lat)?Promise.resolve(a.ll):owGeo(a.label,c)).then(z=>{dd&&z&&owSW(z)})')
psn='PriceStepper-'+h8(ps)+'.js'
# ---------------- Request: per-field verified-place state (field -> {..guard,_l:label}), same coordinates to preview and submit
rq=rd(OLDREQ)
rq=once(rq,'function OWGL(l){const k=String(l||"").trim(),g=k&&OWDG.current[k];return g&&g.id&&',
 'function OWLL(f,l){const g=OWGL(l,f);return g?{lat:g.lat,lng:g.lng}:null}function OWGL(l,f){const k=String(l||"").trim(),g=k&&f&&OWDG.current[f];return g&&g._l===k&&g.id&&')
rq=once(rq,'o.pu=pk(i);o.st=d.map(pk);o.dr=pk(u);return o}','o.pu=pk(i,"pu");o.st=d.map((x,ix)=>pk(x,"s"+ix));o.dr=pk(u,"dr");return o}')
rq=once(rq,'pk=x=>{const g=OWGL(x);','pk=(x,f)=>{const g=OWGL(x,f);')
rq=once(rq,'put=(x,cur)=>{if(ok(x)&&typeof cur==="string"&&x.l===cur.trim()){OWDG.current[x.l]=x.g;return!0}return!1}','put=(x,cur,f)=>{if(ok(x)&&typeof cur==="string"&&x.l===cur.trim()){OWDG.current[f]={...x.g,_l:x.l};return!0}return!1}')
rq=once(rq,'if(put(g.pu,R0.pu))setPV','if(put(g.pu,R0.pu,"pu"))setPV')
rq=once(rq,'forEach((x,ix)=>{put(x,st[ix])});put(g.dr,R0.dr)}','forEach((x,ix)=>{put(x,st[ix],"s"+ix)});put(g.dr,R0.dr,"dr")}')
rq=once(rq,'pg=OWGL(i),rel=','pg=OWGL(i,"pu"),rel=')
rq=once(rq,'for(const n of d){const g=OWGL(n);if(!g||!rel(g))return bad("Pick each stop from the list.","Elija cada parada de la lista.")}const g=OWGL(u);',
 'for(let ix=0;ix<d.length;ix++){const g=OWGL(d[ix],"s"+ix);if(!g||!rel(g))return bad("Pick each stop from the list.","Elija cada parada de la lista.")}const g=OWGL(u,"dr");')
rq=once(rq,'OWGD=x=>{const g=OWDG.current[String(x).trim()];return g&&Number.isFinite(g.lat)','OWGD=(x,f)=>{const g=OWDG.current[f];return g&&g._l===String(x).trim()&&Number.isFinite(g.lat)')
rq=once(rq,'...(OWGD(i)||OWGP[0]||{})','...(OWGD(i,"pu")||OWGP[0]||{})')
rq=once(rq,'stops:d.map((n,ix)=>({label:n.trim(),...(OWGD(n)||{})}))','stops:d.map((n,ix)=>({label:n.trim(),...(OWGD(n,"s"+ix)||{})}))')
rq=once(rq,'dropoff:{label:u.trim(),...(OWGD(u)||{})}','dropoff:{label:u.trim(),...(OWGD(u,"dr")||{})}')
rq=once(rq,'if(g){OWDG.current[lb]=g;setOWGT(x=>x+1)}','if(g){OWDG.current["dr"]={...g,_l:lb};setOWGT(x=>x+1)}')
rq=once(rq,'s.guard&&(OWDG.current[fl]=s.guard,setOWGT(x=>x+1));const tk=','s.guard&&(OWDG.current["pu"]={...s.guard,_l:fl},setOWGT(x=>x+1));const tk=')
rq=once(rq,'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current[fl]=s.guard,setOWGT(x=>x+1))},id:`ride-stop-${o}`',
 'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current["s"+o]={...s.guard,_l:fl},setOWGT(x=>x+1))},id:`ride-stop-${o}`')
rq=once(rq,'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current[fl]=s.guard,setOWGT(x=>x+1))},id:"ride-dropoff"',
 'onSelectParts:s=>{const fl=s&&typeof s.full=="string"?s.full.trim():"";s&&s.guard&&s.placeId&&fl&&(OWDG.current["dr"]={...s.guard,_l:fl},setOWGT(x=>x+1))},id:"ride-dropoff"')
rq=once(rq,'OWSPdn===u.trim()&&!OWGL(u)?','OWSPdn===u.trim()&&!OWGL(u,"dr")?')
# stop removed: guards of later stops move up with their text
rq=once(rq,'onClick:()=>N(n=>n.filter((y,g)=>g!==o))','onClick:()=>{for(let k=o;k<d.length;k++){const nx=OWDG.current["s"+(k+1)];nx?OWDG.current["s"+k]=nx:delete OWDG.current["s"+k]}N(n=>n.filter((y,g)=>g!==o))}')
# return trip: guards travel with their labels
rq=once(rq,'const fi=i,fu=u,fd=d;setLG(o)','const fi=i,fu=u,fd=d;{const G0=OWDG.current,pu0=G0.pu,dr0=G0.dr,sts=fd.map((_,ix)=>G0["s"+ix]);OWDG.current={};dr0&&(OWDG.current.pu=dr0);pu0&&(OWDG.current.dr=pu0);sts.reverse().forEach((g,ix)=>{g&&(OWDG.current["s"+ix]=g)})}setLG(o)')
# preview + price hook receive the verified coordinates
rq=once(rq,'S=ge(i?{label:i}:null,d.filter(s=>s.trim()).map(s=>({label:s})),u?{label:u}:null,',
 'S=ge(i?{label:i,ll:OWLL("pu",i)}:null,d.map((s,ix)=>({s,ix})).filter(x=>x.s.trim()).map(x=>({label:x.s,ll:OWLL("s"+x.ix,x.s)})),u?{label:u,ll:OWLL("dr",u)}:null,')
rq=once(rq,'t.jsx(ye,{pickup:{label:i},stops:d.filter(s=>s.trim()).map(s=>({label:s})),dropoff:{label:u},',
 't.jsx(ye,{pickup:{label:i,ll:OWLL("pu",i)},stops:d.map((s,ix)=>({s,ix})).filter(x=>x.s.trim()).map(x=>({label:x.s,ll:OWLL("s"+x.ix,x.s)})),dropoff:{label:u,ll:OWLL("dr",u)},')
assert 'OWDG.current[fl]' not in rq and 'OWDG.current[lb]' not in rq and 'OWDG.current[x.l]' not in rq and 'OWDG.current[k]' not in rq
# ---------------- SavedPlaces core: Unicode letters and numbers survive (Cyrillic, Han, accents)
core=rd(OLDCORE); srccore=rd(os.path.join(here,'..','oneride-rides-combined-20261217','src','core.js'))
nm='.toLowerCase().replace(/[^a-z0-9]+/g," ")'; nu='.toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu," ")'
core=once(core,nm,nu); srccore=once(srccore,nm,nu)
open(os.path.join(here,'src_core2.js'),'w',encoding='utf-8').write(srccore)
corn='SavedPlacesCore-'+h8(core)+'.js'
sp=rd(OLDSP).replace(OLDCORE,corn); assert sp.count(corn)>=1
spn='SavedPlaces-'+h8(sp)+'.js'
# ---------------- RideDetail: a driver never sees the passenger price, a fee, a percent or client-side math
rd_=rd(OLDRD)
rd_=once(rd_,'n.agreed_amount!=null?c(o,"Agreed price: {0}","Precio acordado: {0}",[A(n.agreed_amount)]):n.price_mode==="offer"?c(o,"Rider\'s price: {0}","Precio del pasajero: {0}",[A(n.offer_amount)]):t(o,"Asking for prices","Pidiendo precios")',
 'g?(n.agreed_amount!=null?c(o,"Agreed price: {0}","Precio acordado: {0}",[A(n.agreed_amount)]):n.price_mode==="offer"?c(o,"Rider\'s price: {0}","Precio del pasajero: {0}",[A(n.offer_amount)]):t(o,"Asking for prices","Pidiendo precios")):n.driver_amount!=null?c(o,"You receive {0}","Usted recibe {0}",[A(n.driver_amount)]):n.agreed_amount!=null?t(o,"Price agreed","Precio acordado"):n.price_mode==="offer"?t(o,"The rider set a price","El pasajero fijó un precio"):t(o,"Asking for prices","Pidiendo precios")')
rd_=once(rd_,'c(r,"Accept {0}","Aceptar {0}",[i(e.offer_amount)])}),a.jsx("p",{className:"mt-1.5 text-center text-[12.5px] opacity-70",children:c(r,"You receive {0}","Usted recibe {0}",[i(Number((e.offer_amount*.8).toFixed(2)))])})]})',
 't(r,"Accept","Aceptar")})]})')
rd_=once(rd_,'B!=null&&a.jsx("p",{className:"mt-2 text-center text-[12.5px] opacity-65",children:c(r,"Counter range: {0} to {1}","Rango: {0} a {1}",[i(LO),i(HI)])}),','')
rd_=once(rd_,'p>0&&a.jsx("p",{className:"mt-1 text-center text-[12.5px] font-semibold opacity-80",children:c(r,"You receive {0}","Usted recibe {0}",[i(Number((p*.8).toFixed(2)))])}),','')
rd_=once(rd_,'t(r,"Stay within 30 percent of the price.","Manténgase dentro del 30 % del precio.")','t(r,"That price is outside the allowed range.","Ese precio está fuera del rango permitido.")')
rd_=once(rd_,'c(o,"Accepted at {0}","Aceptado por {0}",[A(n.offer_amount)])','t(o,"Accepted","Aceptado")')
rd_=once(rd_,'Paid in the app, OneRide keeps 20 percent and sends you the rest.','Paid in the app, OneRide sends you your share.')
rd_=once(rd_,'Si paga en la app, OneRide se queda con el 20 por ciento y le envía el resto.','Si paga en la app, OneRide le envía su parte.')
rd_=once(rd_,'Paid in the app, OneRide keeps 20 percent.','Paid in the app, OneRide pays you your share.')
rd_=once(rd_,'Si paga en la app, OneRide se queda con el 20 por ciento.','Si paga en la app, OneRide le paga su parte.')
rd_=once(rd_,'[t(d,"Fare","Tarifa"),s(h)],...!o&&N!=null?[[t(d,"OneRide fee (20 percent)","Tarifa de OneRide (20 por ciento)"),s(N)],[t(d,"Your share","Su parte"),s(e.driver_amount)]]:[],',
 '...(o||!b?[[t(d,"Fare","Tarifa"),s(h)]]:[]),...!o&&b&&e.driver_amount!=null?[[t(d,"You receive","Usted recibe"),s(e.driver_amount)]]:[],')
rd_=once(rd_,'if(e.payment_status==="refunded")R=c(s,"Refunded: {0}.","Reembolsado: {0}.",[x(e.paid_amount)]);else{','if(e.payment_status==="refunded")R=o?c(s,"Refunded: {0}.","Reembolsado: {0}.",[x(e.paid_amount)]):t(s,"Refunded to the rider.","Reembolsado al pasajero.");else{')
for bad in ['*.8','20 percent','Fare/OneRide','Your share','30 percent']:
    assert bad not in rd_,'driver leak string still present: '+bad
rdn='RideDetail-'+h8(rd_)+'.js'
# ---------------- rename + reference rewrite
req_new=rq.replace(OLDPS,psn).replace(OLDSP,spn); rd_new=rd_.replace(OLDPS,psn)
rn='Request-Rc'+h8(req_new)+'.js'
idx=idx.replace(OLDREQ,rn).replace(OLDRD,rdn)
assert idx.count(rn)==2 and idx.count(rdn)>=1
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1; idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
for old in [OLDREQ,OLDCORE,OLDSP]: os.remove(old)
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
w(psn,ps);w(rn,req_new);w(corn,core);w(spn,sp);w(rdn,rd_new);w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-17T23:55:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rn,'ps':psn,'sp':spn,'core':corn,'rd':rdn}))
