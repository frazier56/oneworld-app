import sys,re,difflib
sys.path.insert(0,'/home/claude/cf12/app/tests/carflow11')
from lib import *
from playwright.sync_api import sync_playwright
def txt(root,lang,dark,w,pend):
    with sync_playwright() as pw:
        e=Env(root,lang,dark,w)
        if pend: e.row(UA,CAR_A,'comfort','old reason')
        e.start(pw); t=e.pg.evaluate("document.body.innerText"); e.stop(); return t
for cfg in [('en',False,390,False),('en',False,390,True),('en',True,320,False),('es',False,390,True)]:
    a=txt('/home/claude/cf12/main_root',*cfg); b=txt('/home/claude/cf12/app',*cfg)
    print(cfg,[l for l in difflib.unified_diff(a.split('\n'),b.split('\n'),lineterm='',n=0) if not l.startswith(('---','+++','@@'))])
