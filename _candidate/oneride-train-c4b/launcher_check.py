# usage: launcher_check.py <base>   nine tiles, Escape, focus return, over {native,web} x {en,es} x {light,dark}
import sys; sys.path.insert(0,'/tmp')
from r3lib import *
BASE=sys.argv[1]; res=[]
with sync_playwright() as p:
  for mode in ['native','web']:
    for lang in ['en','es']:
      for scheme in ['light','dark']:
        b,pg,errs=mk(p,mode,lang,scheme)
        pg.goto(BASE+'/feed',wait_until='load'); pg.wait_for_timeout(3500)
        sk=pg.locator('[data-ow=intro] button:has-text("Skip"), [data-ow=intro] button:has-text("Omitir"), [data-ow=intro] button:has-text("Saltar")')
        if sk.count(): sk.first.click(); pg.wait_for_timeout(1200)
        btn=pg.locator('button[aria-haspopup=dialog]'); n=btn.count(); opened=False; idx=-1
        for i in range(n-1,-1,-1):
            btn.nth(i).evaluate('e=>e.focus()'); btn.nth(i).evaluate('e=>e.click()'); pg.wait_for_timeout(900)
            if pg.locator('[role=dialog][aria-label*="want to start"], [role=dialog][aria-label*="quiere empezar"]').count(): opened=True; idx=i; break
            pg.keyboard.press('Escape')
        dlg=pg.locator('[role=dialog][aria-label*="want to start"], [role=dialog][aria-label*="quiere empezar"]')
        tiles=dlg.locator('a, button[data-coming-soon], [data-coming-soon]').count() if opened else 0
        infocus=pg.evaluate("()=>{const d=document.querySelector('[role=dialog][aria-label*=\"want to start\"],[role=dialog][aria-label*=\"quiere empezar\"]');return !!d&&d.contains(document.activeElement)}") if opened else False
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
        closed=dlg.count()==0
        back=pg.evaluate("(i)=>document.activeElement===document.querySelectorAll('button[aria-haspopup=dialog]')[i]",idx) if opened else False
        ok=opened and tiles==9 and infocus and closed and back and not errs
        res.append((mode,lang,scheme,'opened',opened,'tiles',tiles,'focusIn',infocus,'escClosed',closed,'focusBack',back,'errs',len(errs),'PASS' if ok else 'FAIL')); b.close()
for r in res: print(r)
print('fail',sum(1 for r in res if r[-1]=='FAIL'),'of',len(res))
