import re,json
e=open('/tmp/p11/w12/entry_v12.js').read();snip=open('/tmp/p11/w12/client_snippet.js').read()
i=e.index('obzAbout=async()=>');j=e.index(',$e=async()=>{if(!Re.trim())',i);code=e[i+len('obzAbout='):j]
a=e.index('owPCPre(w.id,n');ks=e.rindex('k=async()=>{',0,a);ke=e.index('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);kcode=e[ks+2:ke+1]
tpl=open('/tmp/p11/h12/harness12.tpl.jsx').read()
open('/tmp/p11/h12/harness.jsx','w').write(tpl.replace('/*SNIP*/',snip).replace('/*OBZ*/',json.dumps(code)).replace('/*KSTD*/',json.dumps(kcode)))
