#!/usr/bin/env python3
# usage: apply_id1.py <repo_dir> <current_vehicle_chunk> [build_id]
# Re-applies DRIVERID1 onto newest main: wraps the current Vehicle chunk, repoints host, stamps build.
import sys,re,shutil,os,json
d,veh=sys.argv[1],sys.argv[2]; bid=sys.argv[3] if len(sys.argv)>3 else "20261218810000-driverid1"
host=os.path.join(d,"index-WguBc3sX.js"); src=os.path.join(d,veh)
s=open(src,encoding="utf8").read()
anchor='a.jsx(D,{children:t(e,"My car","Mi carro")}),'
assert s.count(anchor)==1,"anchor count %d"%s.count(anchor)
n='import{OwDriverIdStep as OWDID}from"./OwDriverId-Id1.js";'+s.replace(anchor,anchor+'a.jsx(OWDID,{lang:e}),')
open(os.path.join(d,"Vehicle-Id1.js"),"w",encoding="utf8").write(n)
h=open(host,encoding="utf8").read()
assert h.count(veh)==2,"host refs %d"%h.count(veh)
h=h.replace(veh,"Vehicle-Id1.js")
m=re.search(r'const u2="([^"]+)"',h); assert m
h=h.replace('const u2="%s"'%m.group(1),'const u2="%s"'%bid)
open(host,"w",encoding="utf8").write(h)
av=os.path.join(d,"app-version.json")
open(av,"w").write(json.dumps({"buildId":bid,"builtAt":"2026-12-18T"+"19:00:00.000Z"},separators=(",",":")))
print("ok",bid)
