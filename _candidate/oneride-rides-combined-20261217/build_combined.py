#!/usr/bin/env python3
"""Assemble the combined ride candidate onto a checkout of production main.
Inputs (git refs fetched): polish6, search5, saved-places. Token-level 3-way merge of the Request chunk, then the
combined edits (saved drop-off verified guard, pickup eligibility, sign-out clear). Fails loudly on any anchor miss.
Usage: python3 build_combined.py <repo-root> <polish6-ref> <search5-ref> <saved-ref> <merged-request-file> BUILD_ID"""
import sys,os,re,hashlib,base64,subprocess,json
root,P6,S5,SPR,MREQ,BID=sys.argv[1:7]
here=os.path.dirname(os.path.abspath(__file__))
def git(*a): return subprocess.run(['git','-C',root,*a],capture_output=True,check=True).stdout
def show(ref,path): return git('show',f'{ref}:{path}').decode('utf-8')
def h8(s): return re.sub(r'[^A-Za-z0-9]','',base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())[:8]
def once(s,a,b=None):
    assert s.count(a)==1,'anchor not unique/missing: '+a[:80]
    return s if b is None else s.replace(a,b)
req=open(MREQ,encoding='utf-8').read()
core=open(os.path.join(here,'src','core.js'),encoding='utf-8').read()
cn='SavedPlacesCore-'+h8(core)+'.js'
sp=open(os.path.join(here,'src','SavedPlaces.tmpl.js'),encoding='utf-8').read().replace('__CORE__',cn)
sn='SavedPlaces-'+h8(sp)+'.js'
OLDSP='SavedPlaces-U5lLwfwJ.js'
req=once(req,'OWSPList}from"./'+OLDSP+'"','OWSPList,OWSPREV,OWSPOK,OWSPGD}from"./'+sn+'"')
# pickup eligibility (same rule as the pickup search field: device country CO -> Colombia only)
req=once(req,'const OWSPfill=(l,c)=>{OWT.current++,U(l),setPV(c?{c:c,l:l.trim(),s:"geocode"}:null)}',
 'const OWSPfill=(l,c)=>{if(!OWSPOK(c,Ne()))return!1;OWT.current++,U(l),setPV({c:String(c).toUpperCase(),l:l.trim(),s:"geocode"});return!0}')
# saved drop-off carries a verified place (same shape as search v5 guard), country from the saved row or reverse geocode
req=once(req,'OWSPpd=p=>{z(p.label)};',
 'OWSPur=r.useRef(""),OWSPdq=r.useRef(0),[OWSPdn,OWSPsdn]=r.useState(""),'
 'OWSPpd=p=>{const lb=String(p.label).trim(),q=++OWSPdq.current;z(p.label);OWSPsdn("");'
 'if(!OWSPGD(p,"XX",P)&&(p.lat==null||p.lng==null)){OWSPsdn(lb);return}'
 '(p.c?Promise.resolve(p.c):OWSPREV(p.lat,p.lng)).then(c=>{if(q!==OWSPdq.current||OWSPur.current!==lb)return;const g=OWSPGD(p,c,P);if(g){OWDG.current[lb]=g;setOWGT(x=>x+1)}else OWSPsdn(lb)}).catch(()=>{q===OWSPdq.current&&OWSPsdn(lb)})};OWSPur.current=u.trim();')
# unverified note under drop-off
req=once(req,'onPick:OWSPpd})]})}),i&&u&&t.jsx(ye,',
 'onPick:OWSPpd}),OWSPdn&&OWSPdn===u.trim()&&!OWGL(u)?t.jsx("p",{role:"status",className:"text-[12.5px] opacity-70",style:{marginTop:6},children:a(e,"Choose this address from the search list to confirm it.","Elige esta dirección de la lista de búsqueda para confirmarla.")}):null]})}),i&&u&&t.jsx(ye,')
# a saved guard never satisfies a transcontinental pickup (continent unknown)
req=once(req,'if(pg&&pg.cont&&g.cont)return g.cont===pg.cont;','if(g.id==="saved"&&pg&&pg.cont)return!1;if(pg&&pg.cont&&g.cont)return g.cont===pg.cont;')
rn='Request-Rc'+h8(req)+'.js'
# ---- index: from polish6 index, swap request/places names, build id
idx=show(P6,'index-WguBc3sX.js')
oldreq='Request--VWOglSH.js'
assert idx.count(oldreq)==2
idx=idx.replace(oldreq,rn)
assert idx.count('PlacesAny-3IM7wcr3.js')==1 and idx.count('PlacesAny-OWloc1Ab.js')==1
idx=idx.replace('PlacesAny-3IM7wcr3.js','PlacesAny-V5_Qm7Rt2.js').replace('PlacesAny-OWloc1Ab.js','PlacesAny-V5_Qm7Rt2.js')
m=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',idx); assert len(m)==1,m
idx=idx.replace('u2="'+m[0]+'"','u2="'+BID+'"')
# ---- write: files from the three branches + new
w=lambda p,s:open(os.path.join(root,p),'w',encoding='utf-8',newline='').write(s)
def cp(ref,name): open(os.path.join(root,name),'wb').write(git('show',f'{ref}:{name}'))
for n in ['Drivers-h6iRycSE.js','MyEvents-wf6ayqMF.js','PriceStepper-3i8ksXpa.js','RideDetail-gl60ayuv.js','RideMoney-T1SQ7lda.js']: cp(P6,n)
cp(S5,'PlacesAny-V5_Qm7Rt2.js')
w(cn,core); w(sn,sp); w(rn,req); w('index-WguBc3sX.js',idx)
w('app-version.json',json.dumps({"buildId":BID,"builtAt":"2026-12-17T23:05:00.000Z"},separators=(',',':')))
print(json.dumps({'request':rn,'sp':sn,'core':cn}))
