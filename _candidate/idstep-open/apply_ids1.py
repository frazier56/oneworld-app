#!/usr/bin/env python3
# DRIVERID4 apply script (supersedes DRIVERID3 a975442f). Re-applies the Driver ID card onto the NEWEST main (MYCAR3 "Get approved" slot).
# usage: apply_id4.py <repo_dir> <vehicle_chunk_currently_referenced_by_host> [build_id]
# SAFE ORDER: (1) read inputs, (2) build every output IN MEMORY, (3) validate the complete staged set (anchors exactly once,
# exactly one combined Send, host refs, node --check on every staged JS), (4) only then write. Any failure exits non-zero
# and writes NOTHING (no orphan files).
import sys,re,os,json,subprocess,tempfile,shutil
if len(sys.argv)<3: sys.exit("usage: apply_id4.py <repo_dir> <vehicle_chunk> [build_id]")
d,veh=sys.argv[1],sys.argv[2]; bid=sys.argv[3] if len(sys.argv)>3 else "20261219114000-driverid4"
here=os.path.dirname(os.path.abspath(__file__))
def die(m): sys.exit("APPLY_ID4 REFUSED (nothing written): "+m)
def rd(p):
    try: return open(p,encoding="utf8").read()
    except OSError as x: die("cannot read %s: %s"%(p,x))
def once(s,a,label):
    n=s.count(a)
    if n!=1: die("anchor %s found %d times (need exactly 1)"%(label,n))
if not re.fullmatch(r"[0-9]{8,14}-[a-z0-9]+",bid): die("bad build id")
# ---- inputs
card=rd(os.environ.get("OW_CARD_SRC") or os.path.join(here,"OwDriverId-Ids1.src.js"))  # OW_CARD_SRC: tests only (builds the "old card" control)
s=rd(os.path.join(d,veh)); h=rd(os.path.join(d,"index-WguBc3sX.js")); jv=rd(os.path.join(d,"app-version.json"))
# ---- guards on the input (the combined Vehicle artifact and the active host must match THIS input)
if veh=="Vehicle-Ids1.js" or "OwDriverId-Ids1" in s or "OwDriverId-Ids1" in h: die("already applied")
if h.count(veh)!=2: die("host references %s %d times (need exactly 2): host does not point at this Vehicle chunk"%(veh,h.count(veh)))
if "Vehicle-Ids" in h.replace(veh,""): die("host already points at another Vehicle-Id chunk")
once(s,'"data-ow": "ride-apply-send"',"combined Send (must be exactly one in the input Vehicle chunk)")
once(s,"function OwApply(","OwApply definition")
if not re.search(r'const\s*\{\s*userId:\s*o\s*\}\s*=\s*q\(\)',s): die("userId binding missing")
if len(re.findall(r'const\s*\{\s*userId:\s*o\s*\}\s*=\s*q\(\)',s))!=1: die("userId binding not unique")
# ---- Vehicle: MYCAR3 keeps the page-owned Step 1 heading + the 'not open yet' placeholder (hidden by CSS while the slot is non-empty).
# DRIVERID4 only puts the card INSIDE the existing slot. The card draws NO heading of its own (no Step prop), so there is never a duplicate Step 1.
a_slot='''              /* DRIVER-ID-SLOT: the Driver ID card (Vehicle-Id1 / OwDriverId-Id1) inserts its one node here. Hidden while gate oneride_receive is OFF. */
              a.jsx("div", { "data-ow": "ride-driver-id-slot", className: "empty:hidden" }),
'''
once(s,a_slot,"slot")
once(s,'a.jsx(OwStep, { e: e, n: 1, en: "Verify your identity", es: "Verifique su identidad" })',"page-owned step-1 heading")
once(s,'"data-ow": "ride-driver-id-preview"',"MYCAR3 placeholder")
once(s,'[data-ow="ride-driver-id-slot"]:not(:empty)~[data-ow="ride-driver-id-preview"]{display:none}',"placeholder-hide css")
s2=s.replace(a_slot,'              a.jsx("div", { "data-ow": "ride-driver-id-slot", className: "empty:hidden", children: a.jsx(OWDID, { lang: e, uid: o }) }),\n')
ST_OLD='a.jsx(OwStep, { e: e, n: 1, en: "Verify your identity", es: "Verifique su identidad" })'
ST_NEW='a.jsx(OwStep, { e: e, n: 1, en: "ID verification", es: "Verificación de ID" })'
if s2.count(ST_OLD)!=1: die("step label anchor")
s2=s2.replace(ST_OLD,ST_NEW)
P1='t(e, "ID photo and selfie", "Foto de su ID y selfie"),'
if s2.count(P1)!=1: die("placeholder title anchor")
s2=s2.replace(P1,'t(e, "ID verification", "Verificación de ID"),')
i1=s2.index('t(e, "ID verification", "Verificación de ID"),'); i2=s2.index('a.jsx("span", {',i1); i3=s2.index('}),',s2.index('Muy pronto',i2))+3
s2=s2[:i2]+s2[i3:]
B1='"You will scan your ID and take a selfie, then come straight back here. This step is not open yet, so there is nothing to do now. You can still send the steps below.",'
B2='"Escaneará su ID y se tomará una selfie, y volverá aquí de inmediato. Este paso aún no está abierto, así que por ahora no hay nada que hacer. Igual puede enviar los pasos de abajo.",'
if s2.count(B1)!=1 or s2.count(B2)!=1: die("placeholder body anchor")
s2=s2.replace(B1,'"You will scan your ID and take a selfie, then come straight back here.",').replace(B2,'"Escaneará su ID y se tomará una selfie, y volverá aquí de inmediato.",')
if "Coming soon" in s2[s2.index("ride-driver-id-preview"):s2.index("ride-driver-id-preview")+1200]: die("coming soon still in placeholder")
s2='import{OwDriverIdStep as OWDID}from"./OwDriverId-Ids1.js";\n'+s2
# ---- host
h2=h.replace(veh,"Vehicle-Ids1.js")
q_a='const{data:o,error:i,loading:l,retry:c}=td(),{data:d}=J0(),'
q_b='m.useEffect(()=>(hk(1),()=>hk(-1)),[]);async function N(){'
n_start='async function N(){var E,P,T;if(!(x.current||!v)){'
n_end='}}}if(l)return null;'
once(h2,q_a,"q0-hooks"); once(h2,q_b,"q0-effect"); once(h2,n_start,"q0-N-start"); once(h2,n_end,"q0-N-end")
i=h2.index(n_start); j=h2.index(n_end,i)
old_N=h2[i:j+3]
if not old_N.endswith('finally{x.current=!1,g(!1)}}}'): die("old N tail")
NOT_CFG='b(M==="not_configured"?u(t,"Identity checks are not switched on yet.","La verificación de identidad aún no está activada."):u(t,"The identity check could not be opened. Try again.","No se pudo abrir la verificación. Inténtelo de nuevo."))'
if NOT_CFG not in old_N: die("old N error branch")
new_N=('async function N(){var E,P,T;if(!(x.current||!v)){x.current=!0,g(!0),b(null);'
 'const OWt=++OWgen.current,OWu=OWuid,OWr=OWrt(),OWok=()=>OWmt.current&&OWgen.current===OWt&&OWuidR.current===OWu&&OWrt()===OWr;'
 'try{const L=n??(typeof window<"u"?window.location.pathname+window.location.search:"/");'
 'let I,A;try{({data:I,error:A}=await C.functions.invoke("identity-start",{body:{purpose:e,returnPath:L,lang:t}}))}catch{A=new Error("identity-start unreachable")}'
 'if(!OWok())return;'
 'if(A||!I){let M="";try{M=((T=await((P=(E=A==null?void 0:A.context)==null?void 0:E.json)==null?void 0:P.call(E)))==null?void 0:T.code)??""}catch{}if(!OWok())return;'+NOT_CFG+';return}'
 'if(I.verified===!0){c();return}'
 'let OWm=null;try{const OWs=typeof I.url=="string"?I.url.trim():"";if(OWs){const OWp=new URL(OWs);if(OWp.protocol==="https:"||OWp.protocol==="http:"&&/^(localhost|127\\.0\\.0\\.1|\\[::1\\])$/.test(OWp.hostname))OWm=OWp}}catch{OWm=null}'
 'if(!OWm){b(u(t,"The identity check could not be opened. Try again.","No se pudo abrir la verificación. Inténtelo de nuevo."));return}'
 '/veriff\\./.test(OWm.hostname)&&OWm.searchParams.set("lang",UV[t]??"en");'
 'if(!OWok())return;'
 'HV()?y(OWm.toString()):window.location.assign(OWm.toString())'
 '}catch{OWok()&&b(u(t,"The identity check could not be opened. Try again.","No se pudo abrir la verificación. Inténtelo de nuevo."))}'
 'finally{x.current=!1;OWmt.current&&g(!1)}}}')
h2=h2[:i]+new_N+h2[i+len(old_N):]
h2=h2.replace(q_a,'const{userId:OWuid}=Ae(),OWgen=m.useRef(0),OWmt=m.useRef(!0),OWuidR=m.useRef(OWuid),'+q_a[len('const'):],1)
eff=('OWuidR.current=OWuid;const OWrt=()=>typeof window<"u"?window.location.pathname+window.location.search:"";'
 'm.useEffect(()=>{OWmt.current=!0;const f=()=>{OWgen.current++};window.addEventListener("popstate",f);return()=>{OWmt.current=!1;OWgen.current++;window.removeEventListener("popstate",f)}},[]);'
 'm.useEffect(()=>{OWgen.current++;b(null);y(null)},[OWuid]);')
h2=h2.replace(q_b,'m.useEffect(()=>(hk(1),()=>hk(-1)),[]);'+eff+'async function N(){',1)
m=re.search(r'const u2="([^"]+)"',h2)
if not m or h2.count('const u2="')!=1: die("host build constant")
h2=h2.replace('const u2="%s"'%m.group(1),'const u2="%s"'%bid,1)
jv2=json.dumps({"buildId":bid,"builtAt":"2026-12-19T11:40:00.000Z"},separators=(",",":"))
# ---- validate the COMPLETE staged set before any write
if s2.count('"data-ow": "ride-apply-send"')!=1: die("staged Vehicle: combined Send count != 1")
if s2.count("ride-driver-id-preview")!=s.count("ride-driver-id-preview") or s2.count("OwStep, { e: e, n: 1")!=1: die("staged Vehicle: step-1 heading/placeholder changed")
if s2.count("OWDID, {")!=1: die("staged Vehicle: card call count")
if h2.count("Vehicle-Ids1.js")!=2 or veh in h2: die("staged host: Vehicle refs")
if h2.count("OWgen=m.useRef(0)")!=1: die("staged host: Q0")
if h2.count(bid)!=1: die("staged host: build id count")
if json.loads(jv2)["buildId"]!=bid: die("staged version file")
tmp=tempfile.mkdtemp(prefix="id4chk_")
try:
    for name,txt in (("a.mjs",card),("b.mjs",s2),("c.mjs",h2)):
        p=os.path.join(tmp,name); open(p,"w",encoding="utf8").write(txt)
        r=subprocess.run(["node","--check",p],capture_output=True,text=True)
        if r.returncode!=0: die("node --check failed on staged %s: %s"%(name,r.stderr[:300]))
finally: shutil.rmtree(tmp,ignore_errors=True)
# ---- write (all validated)
for name,txt in (("OwDriverId-Ids1.js",card),("Vehicle-Ids1.js",s2),("index-WguBc3sX.js",h2),("app-version.json",jv2)):
    t=os.path.join(d,name+".id4tmp"); open(t,"w",encoding="utf8").write(txt); os.replace(t,os.path.join(d,name))
print("ok",bid)
