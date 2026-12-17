import json,re,sys
r=sys.argv[1] if len(sys.argv)>1 else '.'
v=json.load(open(r+'/app-version.json'))['buildId']
s=open(r+'/index-WguBc3sX.js').read()
m=re.findall(r'const u2="([^"]+)"',s)
ok=(m==[v])
print('manifest',v,'index u2',m,'OK' if ok else 'MISMATCH')
sys.exit(0 if ok else 1)
