vp=open('veh_part.js').read();ap=open('adm_part.js').read()
open('veh_mod.mjs','w').write("import {l,a,t,CL,CN,CI,CG,OWSB} from './harness.mjs';\n"+vp+"\nexport {OwType,OwReq,owNrm};\n")
open('adm_mod.mjs','w').write("import {g,e,M} from './harness.mjs';\n"+ap+"\nexport {OwCars,OwReqs,OwCarList,OwPhotos};\n")
