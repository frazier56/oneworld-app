import re,json
e=open('/dev/shm/w13/w/entry_v13.js').read();snip=open('/dev/shm/w13/w/client_snippet.js').read()
i=e.index('obzAbout=async()=>');j=e.index(',$e=async()=>{if(!Re.trim())',i);code=e[i+len('obzAbout='):j]
a=e.index('owPCPre(w.id,n');ks=e.rindex('k=async()=>{',0,a);ke=e.index('};return a.jsxs("div",{className:"mx-auto w-full max-w-md space-y-4"',a);kcode=e[ks+2:ke+1]
tpl=open('/dev/shm/w13/app/_candidate/profession-categories/harness/v13/h/harness13.tpl.jsx').read()
open('/dev/shm/w13/h/harness.jsx','w').write(tpl.replace('/*SNIP*/',snip).replace('/*OBZ*/',json.dumps(code)).replace('/*KSTD*/',json.dumps(kcode)))
