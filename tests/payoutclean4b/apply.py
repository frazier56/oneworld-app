import re,json,os,subprocess,sys
BID=sys.argv[1]; os.chdir(sys.argv[2])
h0=open('index-WguBc3sX.js').read()
refs=sorted(set(r for r in re.findall(r'[A-Za-z0-9_.-]+\.js',h0) if os.path.exists(r) and not r.startswith('LocalPayout')))
imp={}
for r in refs:
    if 'LocalPayout-j9q8ZuPF-pc2' in open(r).read():
        n=re.sub(r'-(pc2-ts1|pc2|cf1)\.js$','-pc4.js',r); n=n if n!=r else re.sub(r'\.js$','-pc4.js',r); imp[r]=n
assert len(imp)==14,imp
def conv(t):
    t=t.replace('LocalPayout-j9q8ZuPF-pc2','LocalPayout-j9q8ZuPF-pl5')
    for o,n in imp.items(): t=t.replace(o,n)
    return t
for o,n in imp.items():
    t=open(o).read()
    if o.startswith('Wallet'):
        st=t.index('g.some(t=>t.method_type==="paypal"||t.method_type==="wise")&&e.jsx("div",{className:"card mt-3 divide-y')
        en=t.index('e.jsx(ee,{children:s(a,"Pay with","Pagar con")})'); assert st<en and en-st<1500; t=t[:st]+t[en:]
    open(n,'w').write(conv(t))
h=conv(h0); old=re.findall(r'const u2="(\d{14}-[a-z0-9]+)"',h); assert len(old)==1
h=h.replace('const u2="'+old[0]+'"','const u2="'+BID+'"'); open('index-WguBc3sX.js','w').write(h)
open('app-version.json','w').write(json.dumps({"buildId":BID,"builtAt":"%s-%s-%sT%s:%s:00.000Z"%(BID[:4],BID[4:6],BID[6:8],BID[8:10],BID[10:12])}))
print(sorted(imp.values()))
