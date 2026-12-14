# entry_v16 = entry_v15 with snippet v15 replaced by snippet v16 (once) and the two owPCInit call sites passing the title the form loaded with.
# Usage: mk_entry16.py entry_v15.js snip_v15.js snip_v16.js out.js
import sys
e,a,b,o=sys.argv[1:5]
E=open(e).read();A=open(a).read();B=open(b).read()
assert E.count(A)==1
E=E.replace(A,B)
for x,y in (("owPCInit(y.id).then(({data:q,error:z})=>","owPCInit(y.id,0,_.__jt0).then(({data:q,error:z})=>"),("owPCInit(y.current,1).then(({data:qq,error:zz})=>","owPCInit(y.current,1,obzP.__jt0).then(({data:qq,error:zz})=>")):
    assert E.count(x)==1,x
    E=E.replace(x,y)
open(o,'w').write(E)
