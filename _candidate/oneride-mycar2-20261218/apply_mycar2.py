#!/usr/bin/env python3
# MYCAR2 apply script. Run in repo root of oneworld-app main (724844f6, build 20261218260000-profilesplit) with the MYCAR1
# chunks Vehicle-Bx9-7jZu.js / AdminScreen-DPEAnC_f.js present. Repairs per MAX-20261217-MYCAR-6D9D8142-HOLD.
import hashlib,base64,os,json
BUILD="20261218310000-mycar2"
D="_candidate/oneride-mycar2-20261218/parts/"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
V0="Vehicle-Bx9-7jZu.js";A0="AdminScreen-DPEAnC_f.js";VI="Vehicle-My0dSBmq.js";AI="AdminScreen-D4qlBk86.js";IDX="index-WguBc3sX.js"
v=rd(V0);ad=rd(A0);ix=rd(IDX)
# ---- Vehicle: classifier + request card + durable photo grouping
i=v.index('function OwType');j=v.index('function owDraftGet');v=v[:i]+rd(D+'veh_type.js').rstrip('\n')+'\n'+v[j:]
i=v.index('function OwReq');j=v.index('const C={year:');v=v[:i]+rd(D+'veh_req.js').rstrip('\n')+'\n'+v[j:]
v=one(v,'OWSB.rpc("ride_car_photo_split_set",{p_outside:r.length}).then(()=>{},()=>{});const u=await Q(r.concat(owIn));','const u=await owCheck(r.concat(owIn),r.length);')
assert 'ride_car_photo_split_set' not in v
# ---- Admin
i=ad.index('const OWAC=');j=ad.index('function Zt(');ad=ad[:i]+rd(D+'adm.js').rstrip('\n')+'\n'+ad[j:]
VN="Vehicle-"+h8(v)+".js";AN="AdminScreen-"+h8(ad)+".js"
wr(VN,v);wr(AN,ad)
# ---- index: chunk refs, redirect, build id
ix=one(ix,VI,VN,2);ix=one(ix,AI,AN,1)
ix=one(ix,'a.jsx(O,{path:"/drive",element:a.jsx(Qt,{to:"/rides/vehicle",replace:!0})})','a.jsx(O,{path:"/drive",element:a.jsx(Qt,{to:"/rides/vehicle",replace:!0})}),a.jsx(O,{path:"/oneride/vehicle",element:a.jsx(Qt,{to:"/rides/vehicle",replace:!0})})')
ix=one(ix,'20261218260000-profilesplit',BUILD)
wr(IDX,ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T01:30:00.000Z"},separators=(',',':')))
print(VN,AN)
