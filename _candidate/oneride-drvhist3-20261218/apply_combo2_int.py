#!/usr/bin/env python3
# COMBO2 integration onto the CURRENT released main (replaces the ad-hoc 33876733 build). Run from the repo root of a clone of oneworld-app at the base main,
# with commit 4416c9a50 (COMBO2, Max PASS) fetched:   python3 _candidate/oneride-drvhist3-20261218/apply_combo2_int.py [BUILD_ID]
# Takes the two COMBO2 chunks (Vehicle, AdminScreen) byte for byte from 4416c9a50, points the main index at them, KEEPS the base main's Request chunk (RideForm10) and
# every other base chunk, restores the approved "/oneride/vehicle" -> "/rides/vehicle" replace redirect (MAX COMBO2-INT-33876733 BLOCK: old notification URLs),
# and writes one fresh build id into both the index and app-version.json. Every step asserts an exact count.
import hashlib,base64,os,json,re,subprocess,sys
BUILD=sys.argv[1] if len(sys.argv)>1 else "20261218420000-oneridecombo2int2"
C2="4416c9a509416ad6868da147db3cc38814567b8f"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8',newline='').write(s)
def gs(f): return subprocess.check_output(['git','show',C2+':'+f]).decode('utf-8')
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
ix=rd("index-WguBc3sX.js"); c2=gs("index-WguBc3sX.js")
# chunk names: base main -> COMBO2
def names(s,pre): return re.findall(pre+r'-[\w-]{8}\.js',s)
bv,bad=set(names(ix,'Vehicle')),set(names(ix,'AdminScreen')); cv,cad=set(names(c2,'Vehicle')),set(names(c2,'AdminScreen'))
assert len(bv)==1 and len(bad)==1 and len(cv)==1 and len(cad)==1,(bv,bad,cv,cad)
bv,bad,cv,cad=bv.pop(),bad.pop(),cv.pop(),cad.pop()
ix=one(ix,bv,cv,2); ix=one(ix,bad,cad,1)
# build id
ix=re.sub(r'(?<=const u2=")\d{14}-\w+(?=")',BUILD,ix); assert ix.count('const u2="'+BUILD+'"')==1
# the approved old-URL redirect, exactly one, right after the /drive redirect (same Navigate element expression)
drive='a.jsx(O,{path:"/drive",element:a.jsx(Qt,{to:"/rides/vehicle",replace:!0})}),'
old='a.jsx(O,{path:"/oneride/vehicle",element:a.jsx(Qt,{to:"/rides/vehicle",replace:!0})}),'
assert ix.count('path:"/oneride/vehicle"')==0 and gs("index-WguBc3sX.js").count(drive+old)==1
ix=one(ix,drive,drive+old,1)
assert ix.count('path:"/oneride/vehicle"')==1 and ix.count(old)==1
# the base main's Request (RideForm10) and every other name must be untouched
for n in re.findall(r'Request-[\w-]{8}\.js',ix): assert os.path.exists(n),n
# chunks from COMBO2 verbatim
for n in (cv,cad):
    b=subprocess.check_output(['git','show',C2+':'+n]); open(n,'wb').write(b)
wr("index-WguBc3sX.js",ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T06:00:00.000Z"},separators=(',',':')))
print(cv,cad,BUILD)
