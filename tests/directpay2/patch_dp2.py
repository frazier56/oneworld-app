#!/usr/bin/env python3
"""DIRECTPAY2 re-appliable patch. Usage: patch_dp2.py <repo-dir> [build-id]
Derives -dp2 chunks from whatever RideDetail/PayoutScreen the host index currently points at (all other aliases untouched).
ONE build id is generated here, written to BOTH the host updater constant (const u2="...") and app-version.json, then re-read and asserted equal."""
import re,sys,os,json,datetime,shutil
root=sys.argv[1]; here=os.path.dirname(os.path.abspath(__file__))
build=sys.argv[2] if len(sys.argv)>2 else datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')+'-directpay2'
rd=lambda f:open(os.path.join(root,f),encoding='utf-8').read()
def wr(f,s): open(os.path.join(root,f),'w',encoding='utf-8').write(s)
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:70],s.count(a)); return s.replace(a,b)
host=rd('index-WguBc3sX.js')
rdn=re.search(r'RideDetail-Ver3-(?:pc\d+|dp\d+)\.js',host).group(0)
psn=re.search(r'PayoutScreen-5PidfUfQ-(?:pc\d+|dp\d+)\.js',host).group(0)
print('base RideDetail',rdn,'PayoutScreen',psn,'build',build)
# RideDetail
r=rd(rdn); assert r.count('function pt(')==1 and r.count('export{')==1
r=r.replace('function pt(','function OWpt0(',1)
r=r.replace('export{',open(os.path.join(here,'dp2_ride.js'),encoding='utf-8').read()+'\nexport{',1)
wr('RideDetail-Ver3-dp2.js',r)
# Ride-only handle editor + PayoutScreen that renders it ONLY for /rides (other products render exactly as before)
shutil.copyfile(os.path.join(here,'DirectHandles-dp2.js'),os.path.join(root,'DirectHandles-dp2.js'))
ps=rd(psn)
ps=rep(ps,'e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s}),','e.jsx(l,{userId:r,productLabel:n,stripeReturnPath:s}),t==="oneride"&&e.jsx(OWDH,{userId:r}),')
ps='import OWDH from"./DirectHandles-dp2.js";'+ps
wr('PayoutScreen-5PidfUfQ-dp2.js',ps)
# host: swap the two aliases + ONE build id into the updater constant
host=host.replace(rdn,'RideDetail-Ver3-dp2.js').replace(psn,'PayoutScreen-5PidfUfQ-dp2.js')
host=rep(host,re.search(r'const u2="[^"]*"',host).group(0),'const u2="%s"'%build)
wr('index-WguBc3sX.js',host)
wr('app-version.json',json.dumps({"buildId":build,"builtAt":datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z')},separators=(',',':')))
# guard: both stamps must be the same single id
h=re.search(r'const u2="([^"]*)"',rd('index-WguBc3sX.js')).group(1); mf=json.loads(rd('app-version.json'))['buildId']
assert h==mf==build,(h,mf,build); print('BUILD-ID EQUAL host==manifest==',build)
