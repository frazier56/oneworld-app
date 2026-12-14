# Builds harness.jsx: the REAL pz (standalone editor), REAL uz/dz/Mq/Eb, REAL guided effect + REAL About block + REAL obzAbout, all sliced verbatim out of the entry.
import json,sys,re
ENT,SNIP,TPL,OUT=sys.argv[1:5]
e=open(ENT).read();snip=open(SNIP).read()
def cut(a,b,frm=0,incl_b=False):
    i=e.index(a,frm);j=e.index(b,i+len(a));return e[i:j+(len(b) if incl_b else 0)]
EB=re.search(r'Eb=(\["full_name"[^\]]*\])',e).group(1)
DZG2=cut('const dz=e=>[','const owPCNorm=')            # dz + g2
MQ=cut('function Mq(e){','cn({de:{"How do you want to write this?"')
UZ=cut('function uz({f:e,value:t,onChange:n,inputRef:r}){','function pz(')
PZ=cut('function pz({next:e="/yourworld"}){','let D3=0')
GEFF=cut('m.useEffect(()=>{if(!obzIs(o)||obzP.ok||!y.current)return;let ae=!0;return(async()=>{const{data:Oe,error:ze}=await owPCLoad','[o,obzP.ok,obzP.__lr])',incl_b=True)
ABLK=cut('o==="setupAbout"&&a.jsxs(a.Fragment,{children:[',',o==="setupLinks"&&')
i=e.index('obzAbout=async()=>');j=e.index(',$e=async()=>{if(obzDn)',i);OBZ=e[i+len('obzAbout='):j]
assert 'owPCLoad' in PZ and 'owPCLoad' in GEFF and 'obzP.__catR' in ABLK
tpl=open(TPL).read()
for k,v in (('/*SNIP*/',snip),('/*EB*/',EB),('/*DZG2*/',DZG2),('/*MQ*/',MQ),('/*UZ*/',UZ),('/*PZ*/',PZ),('/*GEFF*/',GEFF.rstrip(',')),('/*ABLK*/',ABLK),):
    assert k in tpl,k
    tpl=tpl.replace(k,v)
tpl=tpl.replace('/*OBZ*/',json.dumps(OBZ))
open(OUT,'w').write(tpl)
print("harness bytes",len(tpl))
