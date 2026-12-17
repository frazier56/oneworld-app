#!/usr/bin/env python3
"""Fails (exit 1) unless the index updater constant u2 equals app-version.json buildId, and every ./chunk the index and the UAT chunks import exists. Run from the repo root."""
import re,json,os,sys,subprocess
root=sys.argv[1] if len(sys.argv)>1 else '.'
idx=open(os.path.join(root,'index-WguBc3sX.js'),encoding='utf-8').read()
m=re.findall(r'const u2="([^"]*)"',idx);man=json.load(open(os.path.join(root,'app-version.json')))['buildId']
bad=[]
# a chunk counts as present if it is on disk OR in the git HEAD tree (sparse working copies keep only the touched files)
def have(f):
    if os.path.isfile(os.path.join(root,f)): return True
    return subprocess.run(['git','-C',root,'cat-file','-e','HEAD:'+f],capture_output=True).returncode==0
if len(m)!=1 or m[0]!=man: bad.append('u2=%s manifest=%s'%(m,man))
for f in sorted(set(re.findall(r'["\'`]\./([A-Za-z0-9_.-]+\.js)["\'`]',idx))|set(re.findall(r'(?<![A-Za-z0-9-])(?:UatPortal|UatBar|clock)-[A-Za-z0-9_-]+\.js',idx))):
    if not have(f): bad.append('missing '+f)
for f in os.listdir(root):
    if re.match(r'(UatPortal|UatBar)-.*\.js$',f):
        t=open(os.path.join(root,f),encoding='utf-8').read()
        for d in re.findall(r'from"\./(clock-[A-Za-z0-9_-]+\.js)"',t):
            if not have(d): bad.append(f+' imports missing '+d)
print('BUILD ID CHECK',('FAIL '+'; '.join(bad)) if bad else 'OK u2==manifest==%s'%man)
sys.exit(1 if bad else 0)
