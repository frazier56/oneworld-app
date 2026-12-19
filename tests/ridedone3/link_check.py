import re,os,sys
root=sys.argv[1]; bad=[]; n=0
for f in sys.argv[2:]:
    s=open(os.path.join(root,f)).read()
    refs=set(re.findall(r'(?:from|import\()\s*"\./([^"]+)"',s))
    m=re.search(r'm\.f\|\|\(m\.f=\[(.*?)\]\)',s)
    if m: refs|=set(re.findall(r'"([^"]+\.(?:js|css))"',m.group(1)))
    for r in refs:
        n+=1
        if not os.path.isfile(os.path.join(root,r)): bad.append((f,r))
print('checked',n,'refs; missing',len(bad)); [print('MISSING',b) for b in bad]
sys.exit(1 if bad else 0)
