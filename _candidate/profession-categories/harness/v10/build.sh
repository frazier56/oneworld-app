#!/bin/bash
cd /tmp/p10/w && python3 mk_snip.py >/dev/null && python3 - <<'PY'
e=open('/tmp/p10/entry_v9.js').read();o=open('/tmp/p10/client_snippet.js').read();n=open('/tmp/p10/w/client_snippet.js').read()
assert e.count(o)==1
e=e.replace(o,n)
a='(obzC,obzM)=>obzSP(tt=>({...tt,__cat:obzC,__catM:!!obzC&&!!obzM,__catR:!0,__catT:!1,__catU:!1}))'
b='(obzC,obzM)=>r(h=>({...h,__cat:obzC,__catM:!!obzC&&!!obzM,__catR:!0,__catT:!1,__catU:!1}))'
assert e.count(a)==1 and e.count(b)==1
e=e.replace(a,'obzPt=>obzSP(tt=>({...tt,...obzPt}))').replace(b,'obzPt=>r(h=>({...h,...obzPt}))')
g1='if(obzQ.__catT||obzQ.__catX){const obzK=await owPCSave(y.current,{job_title:obzP.job,__cat:obzQ.__cat,__catU:obzQ.__catU,__catM:obzQ.__catM,__catS:obzQ.__catS,__catX:obzQ.__catX,__catT:!!obzQ.__catT,__jt0:obzQ.__jt0}'
g2='if(obzQ.__catT||obzQ.__catX||obzQ.__catV){const obzK=await owPCSave(y.current,{job_title:obzP.job,__cat:obzQ.__cat,__catU:obzQ.__catU,__catM:obzQ.__catM,__catS:obzQ.__catS,__catX:obzQ.__catX,__catT:!!obzQ.__catT,__catV:!!obzQ.__catV,__jt0:obzQ.__jt0}'
assert e.count(g1)==1
e=e.replace(g1,g2)
open('/tmp/p10/w/entry_v10.js','w').write(e)
PY
node --check /tmp/p10/w/entry_v10.js && echo built
