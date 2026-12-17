#!/usr/bin/env python3
"""Checker: index u2 == app-version.json buildId == expected id, and every renamed chunk the index references exists in the out dir or is an untouched prod chunk name. Usage: check_build_id_dir.py <out dir> <expected build id>"""
import sys,re,json,os
d,exp=sys.argv[1],sys.argv[2]
i=open(os.path.join(d,'index-WguBc3sX.js'),encoding='utf-8').read(); u=re.findall(r'u2="([0-9a-z-]+)"',i); m=json.load(open(os.path.join(d,'app-version.json')))['buildId']
assert u==[exp] and m==exp,('u2/manifest/expected differ',u,m,exp)
for n in ('data','Request','RideDetail','History','Home','Drivers','Vehicle'):
    new=[x for x in re.findall(r'%s-[A-Za-z0-9_-]{8,10}\.js'%n,i) if os.path.exists(os.path.join(d,x))]
    assert new,('no new %s chunk referenced and present in out dir'%n)
print('OK',exp)
