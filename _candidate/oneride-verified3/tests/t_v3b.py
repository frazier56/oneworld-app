from t_v3 import *
import t_v3
def stray(pg): return pg.evaluate("[...document.querySelectorAll('span,div,p')].filter(e=>/^(verified|verificado|unverified|sin verificar)$/i.test((e.textContent||'').trim())&&!e.closest('[data-ow=ver-badge]')&&!e.querySelector('[data-ow=ver-badge]')).length")
with sync_playwright() as p:
    # late completion after active timeout is ignored (flight 1 held; expires at 12s; poll at 16s starts flight 2 -> Verified)
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:'hold' if n==1 else [row('d-ver',True)],wait=13000); pg=o['pg']
    chk('expiry: no badge after timeout',badges(pg)==[],badges(pg))
    for r,b in list(o['cfg'].held):
        try: r.fulfill(status=200,headers=HDR,body=json.dumps([row('d-ver',False)]))
        except Exception: pass
    pg.wait_for_timeout(900); chk('expiry: late completion (Unverified) ignored',badges(pg)==[],badges(pg))
    pg.wait_for_timeout(5500); chk('expiry: next flight shows Verified',badges(pg)==['Verified'],(badges(pg),o['cfg'].calls)); fin(o)
    # ---- Drivers directory (Select, v3 composite on cards, no legacy pill)
    for lang,dark,w in [('en',False,390),('es',True,320),('en',True,390),('es',False,390)]:
        L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
        br,pg,errs,calls=dirpage(p,'/rides/drivers',lang,dark,w,v3=[row('d-ver',True),row('d-unv',False)])
        b=badges(pg); body=pg.inner_text('body')
        chk(f'dir {lang}{int(dark)}{w} badges',b==[L[0],L[1]],(b,body[:200]))
        chk('dir legacy pill gone',stray(pg)==0,stray(pg))
        chk('dir calls v3 once with ids',len(calls)==1 and set(calls[0].get('p_ids',[]))=={'d-ver','d-unv','d-unk'},calls)
        chk('dir select labels', ('Select' if lang=='en' else 'Elegir') in body,body[:300]); chk('dir no hscroll',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); chk('dir no pageerror',not errs,errs)
        pg.screenshot(path=f'/tmp/v3/shots/dir_{lang}_{int(dark)}_{w}.png',full_page=True); br.close()
    # v3 failures: list still renders, no badge, no legacy pill
    for name,v3 in [('500',500),('empty',[]),('old rows',[{'driver_id':'d-ver','verified_v3':True},{'driver_id':'d-ver','verified':True,'v':3}]),('malformed',[{'driver_id':'d-ver','verified_v3':'yes','v':3},None])]:
        br,pg,errs,calls=dirpage(p,'/rides/drivers','en',False,390,v3=v3,wait=5000); b=badges(pg); body=pg.inner_text('body')
        chk(f'dir v3 {name}: no badge, list renders',b==[] and 'Vera Alpha' in body,(b,body[:100])); chk(f'dir v3 {name}: no legacy pill',stray(pg)==0,stray(pg)); chk('no pageerror',not errs,errs); br.close()
    br,pg,errs,calls=dirpage(p,'/rides/drivers','en',False,390,hang=True,wait=3800); body=pg.inner_text('body')
    chk('dir v3 hang: list renders after v3 deadline',('Vera Alpha' in body),body[:120]); chk('dir v3 hang: no badge',badges(pg)==[]); br.close()
    # passport on the Drivers screen: composite badge + Car check from vehicle flag + Select
    for lang,dark,w in [('en',False,390),('es',True,320)]:
        L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
        for who,want in [('Vera Alpha',L[0]),('Nader Beta',L[1]),('Uma Gamma',None)]:
            br,pg,errs,calls=dirpage(p,'/rides/drivers',lang,dark,w,v3=[row('d-ver',True),row('d-unv',False)],wait=5000)
            pg.get_by_text(who,exact=False).first.click(); pg.wait_for_timeout(1500)
            dlg=pg.locator('[data-ow=driver-passport]'); chk(f'passport opens {who}',dlg.count()==1)
            pb=[b.inner_text().strip() for b in dlg.locator('[data-ow=ver-badge]').all()]
            chk(f'passport badge {who} {lang}',pb==([want] if want else []),pb)
            btn=dlg.locator('[data-ow=driver-passport-footer] button').first.inner_text() if dlg.locator('[data-ow=driver-passport-footer] button').count() else ''
            chk('passport select button label',(btn.strip() in ('Select driver','Elegir conductor')),btn)
            if who=='Vera Alpha':
                pg.screenshot(path=f'/tmp/v3/shots/passport_{lang}_{int(dark)}_{w}.png')
                dlg.locator('[data-ow=driver-passport-footer] button').first.click(); pg.wait_for_timeout(1500)
                chk('passport Select navigates to request with the driver','/request' in pg.url and 'to=d-ver' in pg.url,pg.url)
            chk('no pageerror',not errs,errs); br.close()
    # card Select button goes to request
    br,pg,errs,calls=dirpage(p,'/rides/drivers','en',False,390,v3=[row('d-ver',True)],wait=5000)
    pg.get_by_role('button',name=re.compile(r'^Select')).first.click(); pg.wait_for_timeout(1500); chk('card Select -> request',('/request' in pg.url and 'to=' in pg.url),pg.url); br.close()
print('dir ok',t_v3.ok,'bad',t_v3.bad)
