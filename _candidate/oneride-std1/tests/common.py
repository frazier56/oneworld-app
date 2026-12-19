import os, sys; sys.path.insert(0,'/home/claude/std1/tests')
from h import *
from PIL import Image
for i,c in enumerate(['red','blue','green','yellow']): Image.new('RGB',(300,300),c).save(f'/home/claude/std1/tests/img{i}.jpg','JPEG')
R=[]
from playwright.sync_api import Page as _P
_oc=_P.click
def _click(self,selector,*a,**k):
    if os.environ.get('OWAUTO') and selector=='[data-ow=ride-apply-send]' and self.locator('[data-ow=ride-standards-yes]').count():
        if self.locator('[data-ow=ride-standards-yes][aria-pressed=false]').count(): self.locator('[data-ow=ride-standards-yes]').click()
        if not self.is_checked('[data-ow=ride-standards-accurate]'): self.check('[data-ow=ride-standards-accurate]')
        self.wait_for_timeout(150)
    return _oc(self,selector,*a,**k)
_P.click=_click
AUTO = "setInterval(()=>{try{const y=document.querySelector('[data-ow=ride-standards-yes]'),c=document.querySelector('[data-ow=ride-standards-accurate]'); if(y&&y.getAttribute('aria-pressed')==='false') y.click(); if(c&&!c.checked) c.click();}catch(e){}},120)"
from h import new_page as _np
def new_page(p,be,*a,**k):
    br,ctx,pg=_np(p,be,*a,**k)
    if os.environ.get('OWAUTO'): ctx.add_init_script(AUTO)
    return br,ctx,pg
def ok(n,c,x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ")+n,x,flush=True)
def load(pg,sel='[data-ow=ride-apply]'):
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_selector(sel,timeout=20000); pg.wait_for_timeout(1500)
def add_app(pg,k,i=0):
    pg.click(f'[data-ow=proof-open-{k}]')
    pg.set_input_files(f'[data-ow=proof-file-a-{k}]',f'/home/claude/std1/tests/img{i}.jpg')
    pg.set_input_files(f'[data-ow=proof-file-r-{k}]',f'/home/claude/std1/tests/img{i+1}.jpg')
    pg.click(f'[data-ow=proof-add-{k}]'); pg.wait_for_timeout(300)
def add_car(pg):
    for sec in ['ride-car-outside','ride-car-inside']:
        pg.set_input_files(f'[data-ow={sec}] input[type=file]',[f'/home/claude/std1/tests/img{i}.jpg' for i in range(3)])
    pg.wait_for_timeout(2500)
    if os.environ.get('OWAUTO') and pg.locator('[data-ow=ride-standards-yes]').count():
        pg.click('[data-ow=ride-standards-yes]')
        if not pg.is_checked('[data-ow=ride-standards-accurate]'): pg.check('[data-ow=ride-standards-accurate]')
        pg.wait_for_timeout(200)
def status(pg):
    return pg.inner_text('[data-ow=ride-apply-status]') if pg.locator('[data-ow=ride-apply-status]').count() else ''
HOLD="""(()=>{const real=IDBFactory.prototype.open; IDBFactory.prototype.open=function(...a){const r=real.apply(this,a); if(!window.__hold) return r; const f={onsuccess:null,onerror:null,onupgradeneeded:null,onblocked:null}; Object.defineProperty(f,'result',{get:()=>r.result}); Object.defineProperty(f,'error',{get:()=>r.error}); r.onupgradeneeded=(e)=>f.onupgradeneeded&&f.onupgradeneeded(e); r.onerror=(e)=>f.onerror&&f.onerror(e); r.onblocked=()=>{}; r.onsuccess=(e)=>{ const fire=()=>f.onsuccess&&f.onsuccess(e); if(window.__hold){(window.__q=window.__q||[]).push(fire)} else fire()}; return f}; window.__release=()=>{window.__hold=false; (window.__q||[]).splice(0).forEach(x=>x())}})()"""

def waitst(pg,t=45000):
    try: pg.wait_for_function("()=>{const b=document.querySelector('[data-ow=ride-apply-send]'); const s=document.querySelector('[data-ow=ride-apply-status]'); return b && b.getAttribute('aria-busy')!=='true' && s && s.innerText.length>0}",timeout=t)
    except Exception as e: print('waitst timeout')
    pg.wait_for_timeout(300)
