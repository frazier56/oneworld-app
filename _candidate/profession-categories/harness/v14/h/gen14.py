import json,sys
ENT,SNIP,TPL,OUT=sys.argv[1:5]
e=open(ENT).read();snip=open(SNIP).read()
i=e.index('obzAbout=async()=>');j=e.index(',$e=async()=>{if(!Re.trim())',i);code=e[i+len('obzAbout='):j]
a=e.index('owPCPre(w.id,n');ks=e.rindex('k=async()=>{',0,a);ke=e.index('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);kcode=e[ks+2:ke+1]
assert 'owPCWait().then(()=>window.location.replace(e))' in e
tpl=open(TPL).read()
open(OUT,'w').write(tpl.replace('/*SNIP*/',snip).replace('/*OBZ*/',json.dumps(code)).replace('/*KSTD*/',json.dumps(kcode)))
