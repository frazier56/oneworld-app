import sys
src,out=sys.argv[1],sys.argv[2]
s=open('/tmp/mycar3t/veh2_mod.mjs').read();head=s.split('\n',2)[:2];body=s.split('\n',2)[2];tail=body[body.rindex('export {'):];body=body[:body.rindex('export {')]
endm=body.rstrip()[-80:]
v=open(src).read()
i=v.index('function owRdT(');j=v.index('const C={year:"');k=v.index('const M=3,Z=8;')
e=v.index(endm,k)+len(endm)
nb=v[i:j]+v[k:e]+"\n"
open(out,'w').write('\n'.join(head)+'\n'+nb+tail)
return_=nb==body
print('identical to mycar3 reference' if return_ else 'differs',len(nb),len(body))
