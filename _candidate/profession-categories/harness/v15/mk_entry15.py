# entry_v15 = entry_v14 with the v14 client snippet replaced by snip_v15 (exactly once). Usage: mk_entry15.py entry_v14.js snip_v14.js snip_v15.js out.js
import sys
e,a,b,o=sys.argv[1:5]
E=open(e).read();A=open(a).read();B=open(b).read()
assert E.count(A)==1
open(o,'w').write(E.replace(A,B))
