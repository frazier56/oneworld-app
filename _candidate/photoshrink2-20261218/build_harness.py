import sys
idx=sys.argv[1]; out=sys.argv[2]
here=__file__.rsplit('/',1)[0] if '/' in __file__ else '.'
s=open(idx).read()
i=s.index('const owPsDecode='); j=s.index('const uW={show_score')
k=s.index('const HE=["image/png"'); l=s.index('function zU(e,t)')
code=s[i:j]+"\n"+s[k:l]+"\n"
# make dW/qU visible to page scripts (function declarations and consts in a classic script are global)
h=open(here+'/harness.html').read().replace('<script id=code></script>','<script>'+code+'</script>')
open(out,'w').write(h)
print(len(code))
