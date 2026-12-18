import re,os
A='/home/claude/pc3/app/'
import glob
files=sorted(os.path.basename(x) for x in glob.glob(A+'*-pc2.js') if 'LocalPayout' not in x)
# 1. wallet: drop duplicate PayPal/Wise management block
w=open(A+'Wallet-G5E1eQwF-pc2.js').read()
st=w.index('g.some(t=>t.method_type==="paypal"||t.method_type==="wise")&&e.jsx("div",{className:"card mt-3 divide-y')
en=w.index('e.jsx(ee,{children:s(a,"Pay with","Pagar con")})')
assert st<en and en-st<1500
w=w[:st]+w[en:]
open('/tmp/wallet_pc3_pre.js','w').write(w)
names={}
for f in files:
    base=re.sub(r'-pc2\.js$','',f); names[f]=base+'-pc3.js'
out={}
for f in files:
    t=open(A+(f if f!='Wallet-G5E1eQwF-pc2.js' else f)).read() if f!='Wallet-G5E1eQwF-pc2.js' else w
    t=t.replace('LocalPayout-j9q8ZuPF-pc2','LocalPayout-j9q8ZuPF-pl4')
    for o,nw in names.items():
        t=t.replace(o,nw)
    out[names[f]]=t
for k,v in out.items(): open(A+k,'w').write(v)
h=open(A+'index-WguBc3sX.js').read()
c=0
for o,nw in names.items():
    c+=h.count(o); h=h.replace(o,nw)
open(A+'index-WguBc3sX.js','w').write(h)
print('host refs replaced',c, len(names))
import subprocess,json
bid='20261218998000-payoutclean3'
open(A+'app-version.json','w').write(json.dumps({"buildId":bid,"builtAt":"2026-12-19T00:10:00.000Z"}))
print(open(A+'app-version.json').read())
