#!/usr/bin/env python3
"""Apply OneRide saved places (recent + frequent + current-location pickup) onto a BUILT tree.
Usage: python3 apply_saved_places.py <built-root> [build-id]
Re-runnable onto any Request chunk that still has the anchors (production bd996bdc, polish6, search v4).
Fails loudly (no partial write) if an anchor is missing or not unique. Never touches other files."""
import sys,re,os,hashlib,base64,json
root=sys.argv[1]; bid=sys.argv[2] if len(sys.argv)>2 else "20261217190000-savedplaces1"
here=os.path.dirname(os.path.abspath(__file__))
rd=lambda p:open(os.path.join(root,p),encoding="utf-8").read()
def h8(s):
    d=hashlib.sha256(s.encode()).digest();return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(d).decode())[:8]
def once(s,a):
    assert s.count(a)==1,"anchor not unique/missing: "+a[:70]; return s
IDX="index-WguBc3sX.js"
idx=rd(IDX)
m=re.findall(r'Request-[A-Za-z0-9_-]+\.js',idx); names=sorted(set(m)); assert len(names)==1,names
old=names[0]; req=rd(old)
# ---- request patches (all computed before any write)
core=open(os.path.join(here,"src","core.js"),encoding="utf-8").read()
cn="SavedPlacesCore-"+h8(core)+".js"
sp=open(os.path.join(here,"src","SavedPlaces.tmpl.js"),encoding="utf-8").read().replace("__CORE__",cn)
sn="SavedPlaces-"+h8(sp)+".js"
imp='import"./MoneyHint-B3ORNHdt.js";'
req=once(req,imp).replace(imp,imp+'import{OWSPPL,OWSPLC,OWSPNote,OWSPList}from"./'+sn+'";')
hook=('const OWSPfill=(l,c)=>{OWT.current++,U(l),setPV(c?{c:c,l:l.trim(),s:"geocode"}:null)},OWSPp=OWSPPL(P),OWSPg=OWSPLC(OWT,OWLR,OWSPfill,!UN&&!LG,e),[OWSPfa,OWSPsfa]=r.useState(!1),'
      'OWSPpk=p=>{OWSPsfa(!1),OWT.current++,U(p.label),setPV(p.c?{c:p.c,l:p.label.trim(),s:p.cs||"geocode"}:null)},OWSPpd=p=>{z(p.label)};')
a='const OWK=h.map('; req=once(req,a).replace(a,hook+a)
PH='placeholder:a(e,"Search for an address","Buscar dirección")})'
def wrap(req,start,role,other,typed,show,pick,focus):
    s0=once(req,start); i=req.index(start)+len(start); j=req.index(PH,i)+len(PH); inner=req[i:j]
    new=('t.jsxs("div",{'+focus+'children:['+inner+',t.jsx(OWSPNote,{e:e,g:OWSPg,cur:i.trim()}),'
         if role=="pick" else 't.jsxs("div",{children:['+inner+',')
    if role=="pick": new+='t.jsx(OWSPList,{e:e,role:"pick",other:u.trim(),typed:i,pl:OWSPp,show:OWSPfa,onPick:OWSPpk})]})'
    else: new+='t.jsx(OWSPList,{e:e,role:"drop",other:i.trim(),typed:u,pl:OWSPp,show:!0,onPick:OWSPpd})]})'
    return req[:i]+new+req[j:]
req=wrap(req,'t.jsx(f,{label:a(e,"Pickup","Recogida"),lang:e,children:',"pick",0,0,0,0,'onFocusCapture:()=>OWSPsfa(!0),')
req=wrap(req,'t.jsx(f,{label:a(e,"Drop-off","Destino"),lang:e,children:',"drop",0,0,0,0,'')
rn="Request-OWsp"+h8(req)+".js"
# ---- index + manifest
ver=json.loads(rd("app-version.json")); oldid=ver["buildId"]
once(idx,'"'+oldid+'"'); assert idx.count(oldid)==1
nidx=idx.replace(oldid,bid)
assert nidx.count(old)>=2; nidx=nidx.replace(old,rn)
ver["buildId"]=bid
# ---- write
w=lambda p,s:open(os.path.join(root,p),"w",encoding="utf-8",newline="").write(s)
w(cn,core);w(sn,sp);w(rn,req);w(IDX,nidx)
raw=rd("app-version.json"); w("app-version.json",re.sub(re.escape(oldid),bid,raw))
print(json.dumps({"core":cn,"sp":sn,"request":rn,"old_request":old,"build_old":oldid,"build_new":bid}))
