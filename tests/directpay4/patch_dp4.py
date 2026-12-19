#!/usr/bin/env python3
"""DIRECTPAY4 re-appliable patch. Usage: patch_dp4.py <repo-dir> [build-id]
Derives -dp4 chunks from whatever RideDetail/PayoutScreen alias the host index currently points at (any base alias ending -pcN / -dpN), all other aliases untouched.
ONE build id is generated here, written to BOTH the host updater constant (const u2="...") and app-version.json, then re-read and asserted equal."""
import re,sys,os,json,datetime,shutil
root=sys.argv[1]; here=os.path.dirname(os.path.abspath(__file__))
build=sys.argv[2] if len(sys.argv)>2 else datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M%S')+'-directpay4'
rd=lambda f:open(os.path.join(root,f),encoding='utf-8').read()
def wr(f,s): open(os.path.join(root,f),'w',encoding='utf-8').write(s)
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:70],s.count(a)); return s.replace(a,b)
host=rd('index-WguBc3sX.js')
rdn=re.search(r'RideDetail-[A-Za-z0-9]+-(?:pc\d+|dp\d+)\.js',host).group(0)
psn=re.search(r'PayoutScreen-5PidfUfQ-(?:pc\d+|dp\d+)\.js',host).group(0)
print('base RideDetail',rdn,'PayoutScreen',psn,'build',build)
newrd=rdn.rsplit('-',1)[0]+'-dp4.js'; newps='PayoutScreen-5PidfUfQ-dp4.js'
# RideDetail
r=rd(rdn); assert r.count('function pt(')==1 and r.count('export{')==1
# DIRECTPAY4 receipt: a driver paid directly sees the amount received, read from the canonical paid_amount; driver_amount / payout fields stay untouched (NULL)
r=rep(r,'...!o&&b&&!OWu&&e.driver_amount!=null?[[t(d,"You receive","Usted recibe"),s(e.driver_amount)]]:[],',
        '...!o&&b&&!OWu&&e.driver_amount!=null?[[t(d,"You receive","Usted recibe"),s(e.driver_amount)]]:[],...!o&&b&&!OWu&&e.payment_rail==="direct"&&e.driver_amount==null&&(e.paid_amount??OWpa.n)!=null?[[t(d,"You received","Usted recibió"),s(e.paid_amount??OWpa.n)]]:[],...!o&&b&&!OWu&&e.payment_rail==="direct"&&e.driver_amount==null&&e.paid_amount==null&&OWpa.failed?[[t(d,"You received","Usted recibió"),a.jsx("button",{type:"button","data-ow":"direct-amt-retry",onClick:OWpa.retry,className:"ow-tap font-bold underline",children:t(d,"Could not load. Retry","No se pudo cargar. Reintentar")})]]:[],')
r=rep(r,'function mt({ride:e,isRider:o,riderName:i,driverName:r,money:s,lang:d}){const b=','function mt({ride:e,isRider:o,riderName:i,driverName:r,money:s,lang:d}){const OWpa=OWdpPaidAmt(e),b=')
r=r.replace('function pt(','function OWpt0(',1)
r=r.replace('export{',open(os.path.join(here,'dp4_ride.js'),encoding='utf-8').read()+'\nexport{',1)
wr(newrd,r)
shutil.copyfile(os.path.join(here,'DirectHandles-dp4.js'),os.path.join(root,'DirectHandles-dp4.js'))
ps=rd(psn)
ps=rep(ps,'e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s}),','e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s}),t==="oneride"&&e.jsx(OWDH,{userId:r}),')
ps='import OWDH from"./DirectHandles-dp4.js";'+ps
wr(newps,ps)
host=host.replace(rdn,newrd).replace(psn,newps)
host=rep(host,re.search(r'const u2="[^"]*"',host).group(0),'const u2="%s"'%build)
wr('index-WguBc3sX.js',host)
wr('app-version.json',json.dumps({"buildId":build,"builtAt":datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')},separators=(',',':')))
h=re.search(r'const u2="([^"]*)"',rd('index-WguBc3sX.js')).group(1); mf=json.loads(rd('app-version.json'))['buildId']
assert h==mf==build,(h,mf,build); print('BUILD-ID EQUAL host==manifest==',build)
