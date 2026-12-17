import re,sys
R='/tmp/mycar2/'
v=open(R+'Vehicle-Yxqi3gSn.js').read()
a=open(R+'AdminScreen-Ow5OBtXj.js').read()
vs=v[v.index('const OWCLS='):v.index('const C={year:""')]
as_=a[a.index('const OWAC='):a.index('function Zt(')]
open('veh_part.js','w').write(vs)
open('adm_part.js','w').write(as_)
open('veh_mod.mjs','w').write("import {l,a,t,CL,CN,CI,CG,OWSB} from './harness.mjs';\n"+vs+"\nexport {OwType,OwReq,owNrm,owCheck};\n")
open('adm_mod.mjs','w').write("import {g,e,M,Rt} from './harness.mjs';\n"+as_+"\nexport {OwCars,OwReqs,OwCarList,OwPhotos};\n")
print(len(vs),len(as_))
