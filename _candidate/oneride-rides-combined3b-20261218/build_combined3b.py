#!/usr/bin/env python3
"""combined3b: combined3 (a92e0f07) rebased onto production f9ad9338 (passport pop-up) + driver counter + pickup keep.
Run on a tree = main f9ad9338 with combined3's files checked out over it. Never deletes any chunk (old names stay for open clients).
Usage: python3 build_combined3b.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0)
OLDRD='RideDetail-9FPGAc6K.js'; assert OLDRD in idx
OLDDR='Drivers-h6iRycSE.js'; NEWDR='Drivers-DXRMdcAD.js'; assert os.path.exists(NEWDR)
# ---- RideDetail: driver counter never starts from the rider amount; Accept waits for the server driver amount
rdx=rd(OLDRD)
rdx=once(rdx,'m.useEffect(()=>{const q=B??C;q!=null&&!P&&T(String(q))},[C,B]);','m.useEffect(()=>{const q=B!=null?null:C;q!=null&&!P&&T(String(q))},[C,B]);')
rdx=once(rdx,'a.jsx("button",{type:"button",disabled:s,onClick:N,className:"btn-primary w-full disabled:opacity-50",children:t(r,"Accept","Aceptar")})]})',
 'a.jsx("button",{type:"button",disabled:s||e.driver_amount==null,onClick:N,className:"btn-primary w-full disabled:opacity-50",children:t(r,"Accept","Aceptar")}),a.jsx("p",{className:"mt-2 text-center text-[12.5px] opacity-70","data-ow":"driver-payout-note",children:e.driver_amount!=null?c(r,"You receive {0}","Usted recibe {0}",[i(e.driver_amount)]):t(r,"Your payout shows here once the price is confirmed.","Su pago aparece aquí cuando se confirme el precio.")})]})')
rdn='RideDetail-'+h8(rdx)+'.js'
# ---- Request: passport chunk name, pickup keep
rq=rd(OLDREQ); assert rq.count(OLDDR)==2; rq=rq.replace(OLDDR,NEWDR)
PK=r'''/*OWPK*/const OWPKp=r.useRef(""),OWPKs=r.useRef(null),OWPKr=()=>{try{if(OWLR.current.trim()||sessionStorage.getItem("ow_ride_pucleared_"+P)||localStorage.getItem("ow_ride_pending_"+P))return;const v=JSON.parse(localStorage.getItem("ow_ride_lastpu_"+P)||"null");if(!v||typeof v.l!=="string"||!v.l.trim()||!(Date.now()-v.t<27e5))return;OWT.current++;U(v.l);v.c&&/^[A-Z]{2}$/.test(v.c)&&setPV({c:v.c,l:v.l.trim(),s:v.s==="place"?"place":"geocode"})}catch{}};r.useEffect(()=>{const lb=i.trim();try{if(lb){OWPKs.current={l:lb,c:PV&&PV.l===lb?PV.c:null,s:PV&&PV.l===lb?PV.s:null,t:Date.now()};localStorage.setItem("ow_ride_lastpu_"+P,JSON.stringify(OWPKs.current));sessionStorage.removeItem("ow_ride_pucleared_"+P)}else if(OWPKp.current)sessionStorage.setItem("ow_ride_pucleared_"+P,"1")}catch{}OWPKp.current=lb},[i,PV]);r.useEffect(()=>{const t0=setTimeout(OWPKr,150),go=()=>{if(document.visibilityState==="hidden"){try{OWPKs.current&&OWLR.current.trim()&&(OWPKs.current.t=Date.now(),localStorage.setItem("ow_ride_lastpu_"+P,JSON.stringify(OWPKs.current)))}catch{}return}setTimeout(OWPKr,60)};document.addEventListener("visibilitychange",go);window.addEventListener("pageshow",go);window.addEventListener("focus",go);return()=>{clearTimeout(t0);document.removeEventListener("visibilitychange",go);window.removeEventListener("pageshow",go);window.removeEventListener("focus",go)}},[]);/*OWPKend*/
'''
rq=once(rq,'r.useEffect(()=>()=>{try{OWKEEP.current||sessionStorage.removeItem("ow_ride_draft_"+P)}catch{}},[]);',PK+'r.useEffect(()=>()=>{try{OWKEEP.current||sessionStorage.removeItem("ow_ride_draft_"+P)}catch{}},[]);')
rqn='Request-Rc'+h8(rq)+'.js'
# ---- index: same names, passport chunk, build id
assert idx.count(OLDDR)==2; idx=idx.replace(OLDDR,NEWDR)
idx=idx.replace(OLDREQ,rqn).replace(OLDRD,rdn); assert idx.count(rqn)==2 and idx.count(rdn)>=1
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1; idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
w(rdn,rdx); w(rqn,rq); w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T00:30:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'rd':rdn}))
