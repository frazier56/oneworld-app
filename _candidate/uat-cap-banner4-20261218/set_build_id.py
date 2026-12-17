#!/usr/bin/env python3
"""Second release after another candidate touched index: set the updater constant u2 AND app-version.json to ONE new id. Usage: set_build_id.py <new id> [repo_dir]"""
import re,json,sys,os
bid=sys.argv[1];root=sys.argv[2] if len(sys.argv)>2 else '.'
p=os.path.join(root,'index-WguBc3sX.js');s=open(p,encoding='utf-8').read()
assert len(re.findall(r'const u2="[^"]*"',s))==1
open(p,'w',encoding='utf-8').write(re.sub(r'const u2="[^"]*"','const u2="'+bid+'"',s))
open(os.path.join(root,'app-version.json'),'w').write(json.dumps({"buildId":bid,"builtAt":"2026-12-18T00:00:00.000Z"}))
print('set',bid)
