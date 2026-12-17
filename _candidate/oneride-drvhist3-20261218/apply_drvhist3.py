#!/usr/bin/env python3
# COMBO (DRVHIST3 + MYCAR3 holds fixed) apply script. Run from the repo root (a clone of oneworld-app at the payout3 main 52634786 plus git history for f02fc0e9 / 724844f6):
#   python3 _candidate/oneride-drvhist3-20261218/apply_drvhist3.py
# Inputs (all read from git, nothing else): MYCAR3 outputs (f02fc0e9) Vehicle-9P7OHafd.js + AdminScreen-SNg0JSfc.js; payout3 main (52634786) AdminScreen-TvO7fS3b.js,
# index; the shared base AdminScreen-D4qlBk86.js + index at 724844f6. Admin = token-level three-way merge (base D4qlBk86, ours MYCAR3, theirs payout3), then the
# DRVHIST3 patches. Vehicle = MYCAR3 with the driver "Driving history" section replaced. Writes new content-hashed chunks, index and app-version.json.
import hashlib,base64,os,json,re,subprocess,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import tokmerge as tm
BUILD="20261218350000-oneridecombo"
D=os.path.dirname(os.path.abspath(__file__))+"/parts/"
MY3="f02fc0e9";MAIN="52634786";BASE="724844f6"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8',newline='').write(s)
def gs(rev,f): return subprocess.check_output(['git','show',rev+':'+f]).decode('utf-8')
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
# ---- Vehicle: MYCAR3 + DRVHIST driver section
v=gs(MY3,"Vehicle-9P7OHafd.js")
a=v.index('const OWE=m=>');b=v.index('const M=3,Z=8;')
assert v.count('const OWE=m=>')==1 and v.count('const M=3,Z=8;')==1 and a<b and v[a:b].count('function OWX2(')==1
for nm in ['owDhHash','owDhFs','owDhOpen','owDhImg','OWDH_WHY']: assert nm not in v,nm
v=v[:a]+rd(D+'owx2.js').rstrip('\n')+'\n'+v[b:]
# ---- Admin: merge MYCAR3 with payout3, then DRVHIST3
rc,mg=tm.merge(gs(BASE,"AdminScreen-D4qlBk86.js"),gs(MY3,"AdminScreen-SNg0JSfc.js"),gs(MAIN,"AdminScreen-TvO7fS3b.js"))
assert rc==0,"merge conflicts: %d"%rc
ad=tm.untok(mg)
for k in ('OWPL','function OwPhotos(','const OWAC='): assert k in ad,k
assert 'OwProofs' not in ad and 'OWPR_WHY' not in ad
# OwPhotos: bucket + labels (proof images), generation guard on every image callback, decoded-size check, per-image timeout, generation kept across Retry
ad=one(ad,'function OwPhotos({paths,outside,ck,onState,T}){','function OwPhotos({paths,outside,ck,onState,T,bucket,lab}){')
ad=one(ad,'[v,setV]=g.useState(null),[bz,setBz]=g.useState(!1),sq=g.useRef(0);','[v,setV]=g.useState(null),[bz,setBz]=g.useState(!1),sq=g.useRef(0),tmr=g.useRef(null);')
ad=one(ad,'M.storage.from("ride-vehicle-photos").createSignedUrls(ps,3600)','M.storage.from(bucket||"ride-vehicle-photos").createSignedUrls(ps,3600)')
ad=one(ad,'g.useEffect(()=>{const my=++sq.current;setV(null);if(!tot)return;sign(paths).then(a=>{if(my===sq.current)setV({u:a,s:a.map(x=>x?"load":"fail"),t:a.map(()=>0)})},()=>{if(my===sq.current)setV({u:paths.map(()=>null),s:paths.map(()=>"fail"),t:paths.map(()=>0)})});return()=>{sq.current++}},[k]);',
 'const arm=my=>{clearTimeout(tmr.current);tmr.current=setTimeout(()=>{if(my===sq.current)setV(c=>c&&c.g===my?{...c,s:c.s.map(x=>x==="load"?"fail":x)}:c)},45000)};\n  g.useEffect(()=>{const my=++sq.current;setV(null);if(!tot)return;sign(paths).then(a=>{if(my===sq.current){setV({g:my,u:a,s:a.map(x=>x?"load":"fail"),t:a.map(()=>0)});arm(my)}},()=>{if(my===sq.current)setV({g:my,u:paths.map(()=>null),s:paths.map(()=>"fail"),t:paths.map(()=>0)})});return()=>{sq.current++;clearTimeout(tmr.current)}},[k,bucket]);')
ad=one(ad,'const mark=(i,tok,val)=>setV(c=>c&&c.t[i]===tok&&c.s[i]==="load"?','const mark=(i,tok,val,gn)=>setV(c=>c&&c.g===gn&&c.t[i]===tok&&c.s[i]==="load"?')
ad=one(ad,'setV(c=>c?{u:c.u.map((x,i)=>F.includes(i)?a[F.indexOf(i)]:x)','setV(c=>c&&c.g===my?{g:c.g,u:c.u.map((x,i)=>F.includes(i)?a[F.indexOf(i)]:x)')
ad=one(ad,'t:c.t.map((x,i)=>F.includes(i)?x+1:x)}:c)},()=>{})','t:c.t.map((x,i)=>F.includes(i)?x+1:x)}:c);arm(my)},()=>{})')
ad=one(ad,'onLoad:ev=>{const im=ev.currentTarget,tok=v.t[i];if(im&&typeof im.decode==="function")im.decode().then(()=>mark(i,tok,"ok"),()=>mark(i,tok,"fail"));else mark(i,tok,"ok")},onError:()=>mark(i,v.t[i],"fail")}',
 'onLoad:ev=>{const im=ev.currentTarget,tok=v.t[i],gn=v.g,good=()=>!!im&&(im.naturalWidth>0||typeof im.decode!=="function");if(im&&typeof im.decode==="function")im.decode().then(()=>mark(i,tok,good()?"ok":"fail",gn),()=>mark(i,tok,"fail",gn));else mark(i,tok,"ok",gn)},onError:()=>mark(i,v.t[i],"fail",v.g)}')
ad=one(ad,'grid(v.u.slice(0,o),T("Outside","Exterior"),0),grid(v.u.slice(o),T("Inside","Interior"),o)','grid(v.u.slice(0,o),lab?lab[0]:T("Outside","Exterior"),0),grid(v.u.slice(o),lab?lab[1]:T("Inside","Interior"),o)')
# the queue section
ad=one(ad,'e.jsx(OwReqs,{isAdmin:t,nonce:s}),e.jsx(OwCarList,{isAdmin:t,nonce:s})','e.jsx(OwReqs,{isAdmin:t,nonce:s}),e.jsx(OwProofs,{isAdmin:t,nonce:s}),e.jsx(OwCarList,{isAdmin:t,nonce:s})')
assert ad.count('function OwCars(')==1
i=ad.index('function OwCars(');ad=ad[:i]+rd(D+'adm_proofs.js').rstrip('\n')+'\n'+ad[i:]
VN="Vehicle-"+h8(v)+".js";AN="AdminScreen-"+h8(ad)+".js"
# ---- index: three-way merge (base 724844f6, ours MYCAR3, theirs payout3 main), names normalised so only real differences merge
def norm(s):
    s=re.sub(r'\d{14}-\w+','@@BUILD@@',s)
    for n in ('AdminScreen','Vehicle'): s=re.sub(n+r'-[\w-]{8}\.js','@@'+n+'@@',s)
    return s
rc,ix=tm.merge(norm(gs(BASE,"index-WguBc3sX.js")),norm(gs(MY3,"index-WguBc3sX.js")),norm(gs(MAIN,"index-WguBc3sX.js")))
assert rc==0,"index merge conflicts"
ix=tm.untok(ix)
ix=one(ix,'@@Vehicle@@',VN,2);ix=one(ix,'@@AdminScreen@@',AN,1);ix=one(ix,'@@BUILD@@',BUILD,1)
mi=gs(MAIN,"index-WguBc3sX.js");assert re.findall(r'LocalPayout-[\w-]{8}\.js',mi)==re.findall(r'LocalPayout-[\w-]{8}\.js',ix)
assert 'path:"/oneride/vehicle"' in ix
wr(VN,v);wr(AN,ad);wr("index-WguBc3sX.js",ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T03:00:00.000Z"},separators=(',',':')))
print(VN,AN)
