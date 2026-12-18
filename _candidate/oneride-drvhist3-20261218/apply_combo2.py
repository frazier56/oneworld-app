#!/usr/bin/env python3
# COMBO2: patches the COMBO (b4cc1a11) chunks. Run from the repo root of a clone that has commit b4cc1a117:
#   python3 _candidate/oneride-drvhist3-20261218/apply_combo2.py
# Inputs: the three COMBO client files from git (b4cc1a117), the OLD and NEW client parts (parts/owx2.js, parts/adm_proofs.js; old ones from git).
# Output: new content-hashed Vehicle-*.js and AdminScreen-*.js, index with the new names/build id, app-version.json. The two COMBO chunks are removed.
import hashlib,base64,os,json,re,subprocess
BUILD="20261218360000-oneridecombo2"; BASE="b4cc1a117"
D=os.path.dirname(os.path.abspath(__file__)); PD=D+"/parts/"; REL=os.path.relpath(D,os.getcwd())
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8',newline='').write(s)
def gs(f): return subprocess.check_output(['git','show',BASE+':'+f]).decode('utf-8')
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
OLDV,OLDA="Vehicle-4tns_Q5k.js","AdminScreen-4Ux5YOgZ.js"
v=gs(OLDV); ad=gs(OLDA); ix=gs("index-WguBc3sX.js")
old_x=gs(REL+"/parts/owx2.js").rstrip('\n'); old_a=gs(REL+"/parts/adm_proofs.js").rstrip('\n')
v=one(v,old_x,rd(PD+'owx2.js').rstrip('\n'))
ad=one(ad,old_a,rd(PD+'adm_proofs.js').rstrip('\n'))
# (b) MAX COMBO follow-up: after a canonical My car rejection (read or submit answer) the staged group is cleared before a new submission can be enabled
v=one(v,'j&&j.status==="needs_review"&&(p([]),owSetIn([]))','j&&(j.status==="needs_review"||j.status==="rejected")&&(p([]),owSetIn([]))')
v=one(v,'owSetCf(!0);v(u);u.status==="approved"?g():u.status==="error"&&h(MS)}','owSetCf(!0);v(u);(u.status==="needs_review"||u.status==="rejected"&&u.reason!=="too_many_attempts")&&(p([]),owSetIn([]));u.status==="approved"?g():u.status==="error"&&h(MS)}')
VN="Vehicle-"+h8(v)+".js";AN="AdminScreen-"+h8(ad)+".js"
ix=one(ix,OLDV,VN,2);ix=one(ix,OLDA,AN,1);ix=one(ix,'20261218350000-oneridecombo',BUILD,1)
assert ix.count('path:"/oneride/vehicle"')==1,'old My car URL redirect missing or duplicated'  # MAX COMBO2-INT BLOCK
wr(VN,v);wr(AN,ad);wr("index-WguBc3sX.js",ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T04:00:00.000Z"},separators=(',',':')))
for o in (OLDV,OLDA): os.remove(o)
print(VN,AN)
