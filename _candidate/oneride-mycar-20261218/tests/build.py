import re
v=open('/tmp/mycar/app/Vehicle-Bx9-7jZu.js').read()
a=open('/tmp/mycar/app/AdminScreen-DPEAnC_f.js').read()
vs=v[v.index('const OWCLS='):v.index('const C={year:""')]
as_=a[a.index('const OWAC='):a.index('function Zt(')]
open('veh_part.js','w').write(vs)
open('adm_part.js','w').write(as_)
print(len(vs),len(as_))
