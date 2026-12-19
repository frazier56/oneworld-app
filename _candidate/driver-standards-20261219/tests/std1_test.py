import os
os.environ['OWPORT']='8752'
from common import *
S='[data-ow=ride-standards]'
def stage(pg):
    load(pg); add_app(pg,'uber'); add_car(pg)
def sendable(pg): return pg.locator('[data-ow=ride-apply-send]').is_enabled()
with sync_playwright() as p:
  for lang in ('en','es'):
    for dark in (False,True):
      for w in (390,320):
        tag=f'{lang}/{"dark" if dark else "light"}/{w}'
        be=Backend(); be.vehicle=mk_vehicle()
        br,ctx,pg=new_page(p,be,lang=lang,dark=dark,w=w)
        if dark: ctx.add_init_script("localStorage.setItem('oneworld-theme','dark')")
        ctx.add_init_script("localStorage.setItem('ow:std','1')"); stage(pg)
        isd=pg.evaluate("()=>document.documentElement.classList.contains('dark')"); ok(tag+' theme applied',isd==dark,isd)
        txt=pg.inner_text(S)
        want=('Driver standards','Do you meet these standards?','10 years') if lang=='en' else ('Estándares del conductor','¿Cumple estos estándares?','10 años')
        ok(tag+' standards shown',all(x in txt for x in want),txt[:60].replace('\n','|'))
        ok(tag+' 7 items',pg.locator('[data-ow=ride-standards-list] li').count()==7)
        ok(tag+' send disabled before confirm',not sendable(pg))
        pg.click('[data-ow=ride-standards-yes]'); pg.wait_for_timeout(150)
        ok(tag+' yes alone not enough',not sendable(pg))
        pg.check('[data-ow=ride-standards-accurate]'); pg.wait_for_timeout(150)
        ok(tag+' yes+checkbox enables send',sendable(pg))
        pg.click('[data-ow=ride-standards-no]'); pg.wait_for_timeout(150)
        ok(tag+' No disables + note',(not sendable(pg)) and pg.locator('[data-ow=ride-standards-no-note]').count()==1)
        pg.click('[data-ow=ride-standards-yes]'); pg.uncheck('[data-ow=ride-standards-accurate]'); pg.wait_for_timeout(150)
        ok(tag+' unchecking disables',not sendable(pg))
        # geometry: no horizontal overflow, 44px targets
        ov=pg.evaluate("()=>document.documentElement.scrollWidth>window.innerWidth+1")
        ok(tag+' no horizontal overflow',not ov)
        hs=pg.evaluate("()=>[...document.querySelectorAll('[data-ow=ride-standards-yes],[data-ow=ride-standards-no],[data-ow=ride-standards-accurate]')].map(e=>{const r=(e.closest('label')||e).getBoundingClientRect();return Math.round(r.height)})")
        ok(tag+' targets >=44',all(h>=44 for h in hs),hs)
        # contrast sanity: text colour vs card background not identical
        cl=pg.evaluate("()=>{const e=document.querySelector('[data-ow=ride-standards-list] li');const c=getComputedStyle(e).color;const b=getComputedStyle(document.body).backgroundColor;return [c,b]}")
        ok(tag+' text differs from bg',cl[0]!=cl[1],cl)
        def lum(c):
            import re;v=[int(x) for x in re.findall(r'\d+',c)[:3]];return sum(v)/3
        ok(tag+' contrast text/bg >=100 apart',abs(lum(cl[0])-lum(cl[1]))>=100,cl)
        pg.click('[data-ow=ride-standards-yes]'); pg.check('[data-ow=ride-standards-accurate]'); pg.wait_for_timeout(200)
        if w==390 and lang=='en' and not dark: pg.locator('[data-ow=ride-apply]').screenshot(path='/home/claude/std1/tests/std_en_light_390.png')
        if w==320 and lang=='es' and dark: pg.locator('[data-ow=ride-apply]').screenshot(path='/home/claude/std1/tests/std_es_dark_320.png')
        br.close()
  # behaviour: full send works after confirm; nothing sent without; run guard
  be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); ctx.add_init_script("localStorage.setItem('ow:std','1')"); stage(pg)
  pg.evaluate("()=>document.querySelector('[data-ow=ride-apply-send]').click()"); pg.wait_for_timeout(800)
  ok('forced click while unconfirmed sends nothing',getattr(be,'submits',0)==0 and be.count('fn:ride-platform-verify')==0)
  pg.click('[data-ow=ride-standards-yes]'); pg.check('[data-ow=ride-standards-accurate]')
  pg.click('[data-ow=ride-apply-send]'); waitst(pg)
  ok('confirmed send goes through',getattr(be,'submits',0)==1 and be.count('fn:ride-platform-verify')==1,status(pg)[:80])
  br.close()
  # keyboard: space toggles checkbox, Tab order reaches it
  be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); ctx.add_init_script("localStorage.setItem('ow:std','1')"); stage(pg)
  pg.focus('[data-ow=ride-standards-accurate]'); pg.keyboard.press('Space'); pg.wait_for_timeout(100)
  ok('keyboard checkbox',pg.is_checked('[data-ow=ride-standards-accurate]'))
  br.close()
  # flag OFF (default): no standards block, send not gated by it
  be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
  ok('flag OFF: no standards block',pg.locator('[data-ow=ride-standards]').count()==0)
  ok('flag OFF: send enabled without standards',sendable(pg))
  br.close()
print(sum(R),'/',len(R))
