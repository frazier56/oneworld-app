#!/usr/bin/env python3
"""SAVEDPLACES6: preflight moves into the explicit signOutEverywhere action (host); the lazily loaded click guard is removed.
usage: apply_sp6.py <repo>  (repo = checkout that already contains the SAVEDPLACES5 chunks + host). Every anchor must occur exactly once. Old chunks stay untouched."""
import sys,os
repo=sys.argv[1]; BUILD="20261218690000-savedplaces6"
here=os.path.dirname(os.path.abspath(__file__))
def rd(n): return open(os.path.join(repo,n),encoding="utf-8").read()
def wr(n,s): open(os.path.join(repo,n),"w",encoding="utf-8").write(s)
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:120]); return s.replace(a,b)
# cleanup: keep wipe / generation / SIGNED_OUT wipe / boot wipe; drop BYPASS/OPEN/askLeave/click listener/owSpPending
c=rd("SavedCleanup-Sph5.js")
i=c.index("/* Pending-loss guard (SAVEDPLACES5)"); j=c.index("export{owSpWipe,owSpGen,owSpPending};")
c=c[:i]+"/* SAVEDPLACES6: the pending-loss confirmation now lives in the host sign-out action (OWSPpre); this module only wipes. */\nexport{owSpWipe,owSpGen};\n"
wr("SavedCleanup-Sph6.js",c)
h=rd("SavedHome-Sph5.js"); h=sub(h,'from"./SavedCleanup-Sph5.js"','from"./SavedCleanup-Sph6.js"'); wr("SavedHome-Sph6.js",h)
r=rd("Request-Sph5.js"); r=sub(r,'from"./SavedHome-Sph5.js"','from"./SavedHome-Sph6.js"'); wr("Request-Sph6.js",r)
x=rd("index-WguBc3sX.js")
assert x.count("Request-Sph5.js")==2
x=x.replace("Request-Sph5.js","Request-Sph6.js")
x=sub(x,'import("./SavedCleanup-Sph5.js").catch(()=>{});','import("./SavedCleanup-Sph6.js").catch(()=>{});')
x=sub(x,'const u2="20261218670000-savedplaces5"','const u2="%s"'%BUILD)
x=sub(x,'const j=m.useCallback(async()=>{try{sessionStorage.removeItem("ow.evt.contact")}catch{}const T=++v.current;',
 'const j=m.useCallback(async()=>{const P=OWSPpre(()=>k.current,()=>v.current);if(P!==!0&&!await P)return!1;try{sessionStorage.removeItem("ow.evt.contact")}catch{}const T=++v.current;')
x=x.rstrip("\n")+"\n;"+open(os.path.join(here,"sp6_pre.js"),encoding="utf-8").read()
wr("index-WguBc3sX.js",x)
wr("app-version.json",'{"buildId":"%s","builtAt":"2026-12-18T12:30:00.000Z"}'%BUILD)
print("ok",BUILD)
