# builds veh2_mod.mjs (the My car component 'ee' + pending-record helpers) from the SHIPPED Vehicle chunk named in argv[1]
import sys
v=open(sys.argv[1]).read()
i=v.index('function owRdT(');j=v.index('const C={year:"');k=v.index('const M=3,Z=8;')
endm='Son privadas y solo se usan para aprobar su carro.")})]})]})}'
e=v.index(endm,k)+len(endm)
body=v[i:j]+v[k:e]+"\n"
head="import {l,a,t,CL,CN,CI,CG,OWSB} from './harness.mjs';\nconst W=(p)=>globalThis.__W(p);const J=()=>Promise.resolve(!0);\n"
open('veh2_mod.mjs','w').write(head+body+"export {ee,owPendGet,owPendSet};\n");print(len(body))
