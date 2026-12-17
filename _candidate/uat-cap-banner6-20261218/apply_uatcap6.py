#!/usr/bin/env python3
"""UAT cap v6 (uatcap6): replaces the UAT clock chunk with clock6_src.js on ANY current main that already carries the uatcap5 UAT chunks
(or any later UAT chunk set). Re-runnable on a moved main. Usage: apply_uatcap6.py [repo_dir] [build_id]
Reads the current names from the index: clock-*.js, UatPortal-*.js, UatBar-*.js; writes a new clock chunk (content-hashed name), re-points the
portal and bar imports, renames them (content-hashed), updates the index names and sets the updater constant u2 AND app-version.json to ONE build id.
Reads files from the working tree or, for a sparse copy, from the git HEAD tree."""
import hashlib, base64, json, re, os, sys, subprocess
HERE=os.path.dirname(os.path.abspath(__file__))
root=sys.argv[1] if len(sys.argv)>1 else '.'
BID=sys.argv[2] if len(sys.argv)>2 else '20261218140000-uatcap6'
os.chdir(root)
def h(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().replace('=','')[:8]
def R(p):
    if os.path.isfile(p): return open(p,encoding='utf-8').read()
    r=subprocess.run(['git','show','HEAD:'+p],capture_output=True)
    assert r.returncode==0,('missing',p); return r.stdout.decode('utf-8')
IDX='index-WguBc3sX.js'; idx=R(IDX)
def one(rx,s):
    m=set(re.findall(rx,s)); assert len(m)==1,(rx,m); return m.pop()
PRT=one(r'UatPortal-[A-Za-z0-9_-]+\.js',idx); BAR=one(r'UatBar-[A-Za-z0-9_-]+\.js',idx)
prt=R(PRT); bar=R(BAR)
CLK=one(r'from"\./(clock-[A-Za-z0-9_-]+\.js)"',prt); assert one(r'from"\./(clock-[A-Za-z0-9_-]+\.js)"',bar)==CLK
clk=open(os.path.join(HERE,'clock6_src.js'),encoding='utf-8').read()
clk=re.sub(r'/\*.*?\*/','',clk,flags=re.S)
clk='\n'.join(l.rstrip() for l in clk.split('\n') if l.strip())
newclk='clock-'+h(clk.encode())+'.js'
assert prt.count('./'+CLK)==1 and bar.count('./'+CLK)==1,(prt.count('./'+CLK),bar.count('./'+CLK))
prt=prt.replace('./'+CLK,'./'+newclk); bar=bar.replace('./'+CLK,'./'+newclk)
newprt='UatPortal-'+h(prt.encode())+'.js'; newbar='UatBar-'+h(bar.encode())+'.js'
n=idx.count(CLK)
assert n>=1
idx=idx.replace(CLK,newclk).replace(PRT,newprt).replace(BAR,newbar)
assert len(re.findall(r'const u2="[^"]*"',idx))==1
idx=re.sub(r'const u2="[^"]*"','const u2="'+BID+'"',idx)
for nme,c in((newclk,clk),(newprt,prt),(newbar,bar)): open(nme,'w',encoding='utf-8').write(c)
open(IDX,'w',encoding='utf-8').write(idx)
open('app-version.json','w').write(json.dumps({"buildId":BID,"builtAt":"2026-12-18T14:00:00.000Z"}))
print(newclk,newprt,newbar,BID)
