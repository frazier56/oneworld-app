#!/usr/bin/env python3
# DRVHIST2 apply script. Run in the repo root of candidate/oneride-mycar2-20261218 (88704e74, build 20261218310000-mycar2),
# which holds Vehicle-Yxqi3gSn.js / AdminScreen-Ow5OBtXj.js. Repairs MAX-20261217-DRVHIST-B15AE542-HOLD on top of MYCAR2.
import hashlib,base64,os,json
BUILD="20261218320000-drvhist2"
D="_candidate/oneride-drvhist2-20261218/parts/"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
V0="Vehicle-Yxqi3gSn.js";A0="AdminScreen-Ow5OBtXj.js";IDX="index-WguBc3sX.js"
v=rd(V0);ad=rd(A0);ix=rd(IDX)
# ---- Driver: replace OWE..OWX2 (everything between 'const OWE=m=>' and 'const M=3,Z=8;')
a=v.index('const OWE=m=>');b=v.index('const M=3,Z=8;')
assert v.count('const OWE=m=>')==1 and v.count('const M=3,Z=8;')==1 and a<b and v[a:b].count('function OWX2(')==1
for nm in ['owDhHash','owDhFs','owDhOpen','owDhImg','OWDH_WHY']: assert nm not in v,nm
v=v[:a]+rd(D+'owx2.js').rstrip('\n')+v[b:]
# ---- Admin: OwPhotos gets bucket + labels, OneRide cars tab gets the proof queue
for nm in ['OwProofs','OWPR_WHY','OWPR_REJ']: assert nm not in ad,nm
ad=one(ad,'function OwPhotos({paths,outside,onState,T}){','function OwPhotos({paths,outside,onState,T,bucket,lab}){')
ad=one(ad,'M.storage.from("ride-vehicle-photos").createSignedUrls(paths,3600)','M.storage.from(bucket||"ride-vehicle-photos").createSignedUrls(paths,3600)')
ad=one(ad,'grid(u.slice(0,o),T("Outside","Exterior"),0),grid(u.slice(o),T("Inside","Interior"),o)','grid(u.slice(0,o),lab?lab[0]:T("Outside","Exterior"),0),grid(u.slice(o),lab?lab[1]:T("Inside","Interior"),o)')
ad=one(ad,'e.jsx(OwReqs,{isAdmin:t,nonce:s}),e.jsx(OwCarList,{isAdmin:t,nonce:s})','e.jsx(OwReqs,{isAdmin:t,nonce:s}),e.jsx(OwProofs,{isAdmin:t,nonce:s}),e.jsx(OwCarList,{isAdmin:t,nonce:s})')
i=ad.index('function OwCars(');ad=ad[:i]+rd(D+'adm_proofs.js').rstrip('\n')+'\n'+ad[i:]
VN="Vehicle-"+h8(v)+".js";AN="AdminScreen-"+h8(ad)+".js"
wr(VN,v);wr(AN,ad)
os.remove(V0);os.remove(A0)
ix=one(ix,V0,VN,2);ix=one(ix,A0,AN,1)
ix=one(ix,'20261218310000-mycar2',BUILD)
wr(IDX,ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T02:30:00.000Z"},separators=(',',':')))
print(VN,AN)
