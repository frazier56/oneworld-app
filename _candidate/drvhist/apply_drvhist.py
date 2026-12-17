import sys,os,re,hashlib,base64,json
root=sys.argv[1]; new=open(sys.argv[2],encoding='utf-8').read().rstrip('\n')
OLD='Vehicle-My0dSBmq.js'; BID='20261218290000-drvhist'
p=os.path.join(root,OLD); s=open(p,encoding='utf-8').read()
a=s.index('const OWE=m=>'); b=s.index('const M=3,Z=8;')
assert s.count('const OWE=m=>')==1 and s.count('const M=3,Z=8;')==1 and a<b
assert s[a:b].count('function OWX2(')==1
c=s[:a]+new+s[b:]
h=base64.urlsafe_b64encode(hashlib.sha256(c.encode()).digest()).decode()[:8]
nn='Vehicle-%s.js'%h
open(os.path.join(root,nn),'w',encoding='utf-8').write(c)
ip=os.path.join(root,'index-WguBc3sX.js'); x=open(ip,encoding='utf-8').read()
assert x.count(OLD)==2; x=x.replace(OLD,nn)
old='const u2="20261218250000-ridform6"'; assert x.count(old)==1
x=x.replace(old,'const u2="%s"'%BID)
open(ip,'w',encoding='utf-8').write(x)
open(os.path.join(root,'app-version.json'),'w').write(json.dumps({"buildId":BID,"builtAt":"2026-12-19T00:30:00.000Z"},separators=(',',':')))
print(nn,len(c))
