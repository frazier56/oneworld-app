from t_v3 import *
import t_v3
def stray(pg): return pg.evaluate("[...document.querySelectorAll('span,div,p')].filter(e=>/^(verified|verificado|unverified|sin verificar)$/i.test((e.textContent||'').trim())&&!e.closest('[data-ow=ver-badge]')&&!e.querySelector('[data-ow=ver-badge]')).length")
with sync_playwright() as p:
    for lang,dark,w in [('en',False,390),('es',True,320)]:
        L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
        br,pg,errs,calls=dirpage(p,'/rides/request?to=d-ver,d-unv,d-unk',lang,dark,w,v3=[row('d-ver',True),row('d-unv',False)],wait=7000)
        b=badges(pg); chk(f'request {lang} badges',b==[L[0],L[1]],b); chk('request no stray legacy',stray(pg)==0,stray(pg)); chk('request no hscroll',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); chk('request no pageerror',not errs,errs)
        pg.screenshot(path=f'/tmp/v3/shots/request_{lang}_{int(dark)}_{w}.png',full_page=True)
        # open the request screen's own passport
        pg.get_by_text('Vera Alpha').first.click(); pg.wait_for_timeout(2500)
        dlg=pg.locator('[data-ow=driver-passport]'); chk('request passport opens',dlg.count()==1)
        pb=[x.inner_text().strip() for x in dlg.locator('[data-ow=ver-badge]').all()]; chk(f'request passport badge {lang}',pb==[L[0]],pb)
        btn=dlg.locator('[data-ow=driver-passport-footer] button').first.inner_text().strip() if dlg.locator('[data-ow=driver-passport-footer] button').count() else ''
        chk('request passport keeps Chosen/Choose chooser',btn in ('Chosen ✓','Elegido ✓','Choose','Elegir'),btn)
        pg.screenshot(path=f'/tmp/v3/shots/request_passport_{lang}_{int(dark)}_{w}.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(600); chk('request passport closes',pg.locator('[data-ow=driver-passport]').count()==0); br.close()
    # request: v3 failing -> screen works, no badges
    for name,v3 in [('500',500),('empty',[])]:
        br,pg,errs,calls=dirpage(p,'/rides/request?to=d-ver,d-unv',"en",False,390,v3=v3,wait=6500); chk(f'request v3 {name}: no badge',badges(pg)==[] and stray(pg)==0,(badges(pg),stray(pg))); chk('request v3 fail page ok','Vera Alpha' in pg.inner_text('body'),pg.inner_text('body')[:100]); chk('no pageerror',not errs,errs); br.close()
    # Passport Car check uses the VEHICLE flag (verified), independent of composite
    br,pg,errs,calls=dirpage(p,'/rides/drivers','en',False,390,v3=[row('d-ver',False)],wait=5000)
    pg.get_by_text('Vera Alpha').first.click(); pg.wait_for_timeout(2000); dlg=pg.locator('[data-ow=driver-passport]')
    txt=dlg.inner_text(); chk('passport shows Unverified composite while vehicle flag true',[x.inner_text().strip() for x in dlg.locator('[data-ow=ver-badge]').all()]==['Unverified'])
    chk('Car check tile still present',('CAR CHECK' in txt.upper()),txt[:300]); br.close()
print('request ok',t_v3.ok,'bad',t_v3.bad)
