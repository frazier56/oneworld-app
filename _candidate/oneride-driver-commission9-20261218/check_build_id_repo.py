#!/usr/bin/env python3
"""Fails unless index u2 == app-version.json buildId and the Request chunk referenced by index exists. Usage: check_build_id.py <repo-root>"""
import sys,re,json,os
os.chdir(sys.argv[1] if len(sys.argv)>1 else '.')
i=open('index-WguBc3sX.js',encoding='utf-8').read(); u=re.findall(r'u2="(\d{14}-[a-z0-9]+)"',i); m=json.load(open('app-version.json'))['buildId']
r=re.findall(r'Request-Rc[A-Za-z0-9_-]+\.js',i)
assert len(u)==1 and u[0]==m,('u2 != manifest',u,m); assert r and os.path.exists(r[0]),('missing chunk',r)
print('OK',m,r[0])
