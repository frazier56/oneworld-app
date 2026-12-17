import re,sys
s=open('/tmp/ps1/repo/index-WguBc3sX.js').read()
# helper + photo upload fn
i=s.index('const owPsDecode=')
j=s.index('const uW={show_score')
photo=s[i:j]
k=s.index('const HE=["image/png"')
l=s.index('function zU(e,t)')
logo=s[k:l]
open('/tmp/ps1/work/extracted.js','w').write(photo+"\n"+logo+"\n")
print(len(photo),len(logo))
