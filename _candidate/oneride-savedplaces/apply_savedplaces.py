#!/usr/bin/env python3
"""Apply the saved-places (Home/Work/Saved) candidate onto a built-output checkout.
usage: apply_savedplaces.py <repo> <SavedHome-*.js source file>
Re-runnable onto the newest main: finds the live Request chunk from the host, writes a
patched COPY under a new name, repoints the host, bumps app-version.json. Old chunks untouched."""
import sys,re,json,os,shutil
repo,src=sys.argv[1],sys.argv[2]
NEW_REQ="Request-Sph4.js"; HOME=os.path.basename(src); BUILD="20261218650000-savedplaces4"
pat=re.compile(r'import\("\./(Request-[A-Za-z0-9_-]+\.js)"\),__vite__mapDeps')
cand=[]
for f in os.listdir(repo):
    if f.startswith("index-") and f.endswith(".js"):
        m=pat.search(open(os.path.join(repo,f),errors="ignore").read())
        if m and os.path.exists(os.path.join(repo,"app-version.json")): cand.append((f,m.group(1)))
assert len(cand)>=1,cand
live=[c for c in cand if "Need a return trip" in open(os.path.join(repo,c[1]),errors="ignore").read() and "OWSPList" in open(os.path.join(repo,c[1]),errors="ignore").read() and "OWSHBlock" not in open(os.path.join(repo,c[1]),errors="ignore").read()]
assert len(live)==1,live
hostf=live[0][0]
h=open(os.path.join(repo,hostf)).read()
refs=set(re.findall(r'Request-[A-Za-z0-9_-]+\.js',h)); assert len(refs)==1,refs
cur=refs.pop(); assert h.count(cur)==2,h.count(cur)
r=open(os.path.join(repo,cur)).read()
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a); return s.replace(a,b)
r=sub(r,'const OWASn=','import{OWSHBlock}from"./%s";const OWASn='%HOME)
# ONE role-aware saved selection: drop-off keeps the verified OWSPpd path; pickup now also writes the verified stored point (guard) exactly, not only the label.
r=sub(r,'OWSPur=r.useRef(""),','OWSPur=r.useRef(""),OWSHfr=r.useRef("drop"),OWSHqk=r.useRef(0),OWSHpk=(rl,p)=>{OWSHfr.current="drop";if(rl!=="pick"){OWSPpd(p);return}const lb=String(p.label).trim(),q=++OWSHqk.current;OWSPpk(p);if(!(Number.isFinite(p.lat)&&Number.isFinite(p.lng)))return;const ap=(g,fresh)=>{if(q!==OWSHqk.current||(!fresh&&OWLR.current.trim()!==lb))return;if(g){OWT.current++;OWDG.current["pu"]={...g,_l:lb};setPV({c:g.country,l:lb,s:p.cs==="place"?"place":"geocode"});setOWGT(x=>x+1)}};p.c?ap(OWSPGD(p,p.c,P),!0):OWSPREV(p.lat,p.lng).then(c=>ap(OWSPGD(p,c,P),!1)).catch(()=>{})},')
# focus capture only counts for controls that are DOM children of the field (a portal editor bubbles through React but is not inside it)
r=sub(r,'onFocusCapture:()=>OWSPsfa(!0),','onFocusCapture:OWSHev=>{if(!OWSHev.currentTarget.contains(OWSHev.target))return;OWSPsfa(!0);OWSHfr.current="pick"},')
r=sub(r,'label:a(e,"Drop-off","Destino"),lang:e,children:t.jsxs("div",{children:[t.jsx(R,{','label:a(e,"Drop-off","Destino"),lang:e,children:t.jsxs("div",{onFocusCapture:OWSHev=>{OWSHev.target&&OWSHev.target.tagName==="INPUT"&&OWSHev.currentTarget.contains(OWSHev.target)&&(OWSHfr.current="drop")},children:[t.jsx(R,{')
r=sub(r,'}),t.jsx(OWSPList,{e:e,role:"drop",','}),t.jsx(OWSHBlock,{e:e,uid:P,scope:P,pl:OWSPp,roleRef:OWSHfr,onPick:OWSHpk,countries:Ne()==="CO"?["co"]:void 0,bias:Ne()==="CO"?"Medellín, Colombia":void 0}),t.jsx(OWSPList,{e:e,role:"drop",')
open(os.path.join(repo,NEW_REQ),"w").write(r)
if os.path.abspath(src)!=os.path.abspath(os.path.join(repo,HOME)): shutil.copy(src,os.path.join(repo,HOME))
h=h.replace(cur,NEW_REQ)
# app-wide sign-out owner: the host loads the cleanup chunk at boot (one dynamic import, idempotent)
CL='import("./SavedCleanup-Sph3.js").catch(()=>{});'
assert CL not in h
h=h.rstrip("\n")+"\n;"+CL+"\n"
ids=set(re.findall(r'\b2026\d{10}-[a-z0-9]+',h)); assert len(ids)<=1,ids
for i in ids: h=h.replace(i,BUILD)
open(os.path.join(repo,hostf),"w").write(h)
open(os.path.join(repo,"app-version.json"),"w").write(json.dumps({"buildId":BUILD,"builtAt":"2026-12-18T10:55:30.000Z"},separators=(",",":")))
print("ok",cur,"->",NEW_REQ,hostf)
