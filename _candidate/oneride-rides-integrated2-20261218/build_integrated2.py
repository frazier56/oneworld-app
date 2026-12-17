#!/usr/bin/env python3
"""integrated2 = integrated1 (af20d1db) + Max item 2: while the return (or outbound) estimate is pending after a time/date change the round-trip total is WITHHELD as 'Updating the return price...' (same two-line layout, invisible amount line keeps height). Route-keep (no screen jump) preserved: the hook still returns the stale estimate for layout, but marks it owStale. Never deletes a chunk. Usage: python3 build_integrated2.py <repo-root> BUILD_ID"""
import sys,os,re,hashlib,base64,json
root,BID=sys.argv[1:3]; os.chdir(root)
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b):
    assert s.count(a)==1,'anchor not unique/missing (%d): %s'%(s.count(a),a[:90]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
w=lambda p,s:open(p,'w',encoding='utf-8',newline='').write(s)
idx=rd('index-WguBc3sX.js')
OLDREQ=re.search(r'Request-Rc[A-Za-z0-9_-]+\.js',idx).group(0); OLDPS=re.search(r'PriceStepper-[A-Za-z0-9_-]+\.js',idx).group(0); OLDRD=re.search(r'RideDetail-[A-Za-z0-9_-]+\.js',idx).group(0)
# PriceStepper: stale estimates are marked (same layout-keeping behaviour, one cached wrapper per estimate so identity is stable)
ps=rd(OLDPS)
ps=once(ps,'function q(e,r,a,t,region){','const OWSW=new WeakMap,OWSTL=v0=>v0&&typeof v0==="object"?(OWSW.get(v0)||(OWSW.set(v0,{...v0,owStale:!0}),OWSW.get(v0))):v0;function q(e,r,a,t,region){')
ps=once(ps,'(d.b===G(c,i,s)?d.v:void 0):null}','(d.b===G(c,i,s)?OWSTL(d.v):void 0):null}')
ps=once(ps,'l0(z=>({k:o,v:z.b===G(c,i,s)?z.v:void 0,b:G(c,i,s)}))','l0(z=>({k:o,v:z.b===G(c,i,s)?z.v:void 0,b:G(c,i,s),owS:z.b===G(c,i,s)}))')
ps=once(ps,'return pend?void 0:d.k===o?d.v:','return pend?void 0:d.k===o?(d.owS?OWSTL(d.v):d.v):')
psn='PriceStepper-'+h8(ps)+'.js'
rdt=rd(OLDRD).replace(OLDPS,psn); assert psn in rdt; rdn='RideDetail-'+h8(rdt)+'.js'
rq=rd(OLDREQ).replace(OLDPS,psn)
# totals are withheld while either leg is stale
rq=once(rq,'OWOP2=RT&&!LG&&OWRS&&VI?','OWOP2=RT&&!LG&&OWRS&&!OWRS.owStale&&VI?')
rq=once(rq,'function OWTOTf(){return RT&&!LG?owRTtotal(x,OWp2):null}','function OWUPD(){return!!(RT&&!LG&&((S&&S.owStale)||(OWRS&&OWRS.owStale)))}function OWWAIT(){return OWUPD()?["Updating the return price…","Actualizando el precio del regreso…"]:["Calculating the return price…","Calculando el precio del regreso…"]}function OWTOTf(){return RT&&!LG&&!(S&&S.owStale)?owRTtotal(x,OWp2):null}')
rq=once(rq,'if(!(RT&&!LG))return q.p;','if(!(RT&&!LG))return q.p;if(S&&S.owStale)return null;')
rq=once(rq,'children:a(e,"Calculating the return…","Calculando el regreso…")','children:OWUPD()?a(e,"Updating…","Actualizando…"):a(e,"Calculating the return…","Calculando el regreso…")')
old='x>0&&RT&&!LG&&OWTOTf()==null&&t.jsx("p",{"data-ow":"ride-rt-total-wait",className:"text-center text-[12.5px] opacity-65",children:a(e,"Calculating the return price…","Calculando el precio del regreso…")}),'
new='x>0&&RT&&!LG&&OWTOTf()==null&&t.jsxs("div",{"data-ow":"ride-rt-total-wait","aria-live":"polite","aria-busy":"true",className:"text-center",children:[t.jsx("p",{className:"text-[13px] font-semibold opacity-65",children:a(e,OWWAIT()[0],OWWAIT()[1])}),t.jsx("div",{"aria-hidden":"true",className:"invisible",children:t.jsx(Se,{amount:x,currency:l,className:"text-center"})})]}),'
rq=once(rq,old,new)
rq=once(rq,'a(e,"Calculating the return price…","Calculando el precio del regreso…")):v(','a(e,OWWAIT()[0],OWWAIT()[1])):v(')
rqn='Request-Rc'+h8(rq)+'.js'
idx=idx.replace(OLDREQ,rqn).replace(OLDPS,psn).replace(OLDRD,rdn)
mm=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(mm)==1; idx=idx.replace('u2="'+mm[0]+'"','u2="'+BID+'"')
for n,t in((psn,ps),(rdn,rdt),(rqn,rq),('index-WguBc3sX.js',idx)): w(n,t)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-18T06:45:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rqn,'pricestepper':psn,'ridedetail':rdn}))
