#!/usr/bin/env python3
# DRIVERID2 apply script. Stacks on CARFLOW3 (Vehicle-Car3.js + its host swaps).
# usage: apply_id2.py <repo_dir> <vehicle_chunk_currently_referenced_by_host> [build_id]
#   e.g. apply_id2.py /path/to/repo Vehicle-Car3.js
# Does: (1) writes OwDriverId-Id2.js from src/, (2) wraps the Vehicle chunk -> Vehicle-Id2.js (inserts the ID step card under "My car"),
#       (3) repoints the host's two Vehicle references, (4) patches the shell VerifyIdentity (Q0) for start recovery + owner/route fencing,
#       (5) stamps the build. Every anchor must match EXACTLY once or it stops.
import sys,re,os,json
d,veh=sys.argv[1],sys.argv[2]; bid=sys.argv[3] if len(sys.argv)>3 else "20261218900000-driverid2"
here=os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(p,encoding="utf8").read()
def wr(p,s): open(p,"w",encoding="utf8").write(s)
def once(s,a,label):
    assert s.count(a)==1,"anchor %s count %d"%(label,s.count(a)); return a
# (1) card
wr(os.path.join(d,"OwDriverId-Id2.js"),rd(os.path.join(here,"..","src","OwDriverId-Id2.js")))
# (2) Vehicle chunk
s=rd(os.path.join(d,veh))
# the chunk is pretty-printed (CarFlow3); also accept the minified form of earlier builds
a1='a.jsx(D, { children: t(e, "My car", "Mi carro") }),'
a2='a.jsx(D,{children:t(e,"My car","Mi carro")}),'
anchor=a1 if s.count(a1)==1 else a2
once(s,anchor,"my-car-heading")
# 'o' = resolved signed-in userId in ie() (const { userId: o } = q()); undefined/null while unresolved or signed out
assert re.search(r'const\s*\{\s*userId:\s*o\s*\}\s*=\s*q\(\)',s),"userId binding"
s2='import{OwDriverIdStep as OWDID}from"./OwDriverId-Id2.js";\n'+s.replace(anchor,anchor+'\na.jsx(OWDID,{lang:e,uid:o}),')
wr(os.path.join(d,"Vehicle-Id2.js"),s2)
# (3)+(4)+(5) host
hp=os.path.join(d,"index-WguBc3sX.js"); h=rd(hp)
assert h.count(veh)==2,"host vehicle refs %d"%h.count(veh)
h=h.replace(veh,"Vehicle-Id2.js")
# Q0 (shared shell VerifyIdentity)
q_a='const{data:o,error:i,loading:l,retry:c}=td(),{data:d}=J0(),'
q_b='m.useEffect(()=>(hk(1),()=>hk(-1)),[]);async function N(){'
n_start='async function N(){var E,P,T;if(!(x.current||!v)){'
n_end='}}}if(l)return null;'
once(h,q_a,"q0-hooks"); once(h,q_b,"q0-effect"); once(h,n_start,"q0-N-start")
i=h.index(n_start); j=h.index(n_end,i); assert h.count(n_end)==1,"q0-N-end count %d"%h.count(n_end)
old_N=h[i:j+3]   # up to and including the closing braces of N
assert old_N.endswith('finally{x.current=!1,g(!1)}}}'),"old N tail"
NOT_CFG='b(M==="not_configured"?u(t,"Identity checks are not switched on yet.","La verificación de identidad aún no está activada."):u(t,"The identity check could not be opened. Try again.","No se pudo abrir la verificación. Inténtelo de nuevo."))'
assert NOT_CFG in old_N,"old N error branch"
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
h=h[:i]+new_N+h[i+len(old_N):]
h=h.replace(q_a,'const{userId:OWuid}=Ae(),OWgen=m.useRef(0),OWmt=m.useRef(!0),OWuidR=m.useRef(OWuid),'+q_a[len('const'):],1)
eff=('OWuidR.current=OWuid;const OWrt=()=>typeof window<"u"?window.location.pathname+window.location.search:"";'
 'm.useEffect(()=>{OWmt.current=!0;const f=()=>{OWgen.current++};window.addEventListener("popstate",f);return()=>{OWmt.current=!1;OWgen.current++;window.removeEventListener("popstate",f)}},[]);'
 'm.useEffect(()=>{OWgen.current++;b(null);y(null)},[OWuid]);')
h=h.replace('m.useEffect(()=>(hk(1),()=>hk(-1)),[]);async function N(){','m.useEffect(()=>(hk(1),()=>hk(-1)),[]);'+eff+'async function N(){',1)
m=re.search(r'const u2="([^"]+)"',h); assert m
h=h.replace('const u2="%s"'%m.group(1),'const u2="%s"'%bid,1)
wr(hp,h)
open(os.path.join(d,"app-version.json"),"w").write(json.dumps({"buildId":bid,"builtAt":"2026-12-18T21:00:00.000Z"},separators=(",",":")))
print("ok",bid)
