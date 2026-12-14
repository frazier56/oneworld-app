import re,json
e=open('/tmp/p10/w/entry_v10.js').read();snip=open('/tmp/p10/w/client_snippet.js').read()
i=e.index('obzAbout=async()=>');j=e.index(',$e=async()=>{if(!Re.trim())',i);code=e[i+len('obzAbout='):j]
tpl=open('/tmp/p10/h/harness.tpl.jsx').read()
open('/tmp/p10/h/harness.jsx','w').write(tpl.replace('/*SNIP*/',snip).replace('/*OBZ*/',json.dumps(code)))
