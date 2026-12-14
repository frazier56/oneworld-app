from h import *
import json,time
res=[]
def chk(n,c): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n)
def pre(step):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def go(lang):
    L=lambda en,es: en if lang=='en' else es
    def f(pg,st,errs):
        ev=[]
        pg.on('request',lambda r: ev.append(r.post_data or '') if 'track-oneworld-event' in r.url and r.method=='POST' else None)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(7000)
        b=pg.inner_text('body'); chk(lang+' on photo step',L('Add your photo','Agregue su foto') in b)
        chk(lang+' unified counter 8 / 12',' 8 / 12' in b.replace('\n',' ') or '8 / 12' in b)
        chk(lang+' OneScore why line','OneScore' in b)
        chk(lang+' focus on heading',pg.evaluate("document.activeElement&&document.activeElement.tagName")=='H1')
        chk(lang+' progress valuetext',pg.locator('[role=progressbar][aria-valuetext]').count()>=1)
        chk(lang+' skip present',pg.locator('[data-ow=setup-skip]').count()==1)
        pg.locator('[data-ow=setup-skip]').click(); pg.wait_for_timeout(2500)
        chk(lang+' skip -> About with 9 / 12','9 / 12' in pg.inner_text('body'))
        pg.locator('[data-ow=setup-skip]').click(); pg.wait_for_timeout(2500)
        chk(lang+' skip -> Links 10 / 12','10 / 12' in pg.inner_text('body'))
        pg.locator('[data-ow=setup-back]').click(); pg.wait_for_timeout(2000)
        chk(lang+' back works','9 / 12' in pg.inner_text('body'))
        j=' '.join(ev)
        for n in ('onboarding_step_viewed','onboarding_skipped','onboarding_back'): chk(lang+' event '+n,n in j)
        chk(lang+' no personal data in events','frazier' not in j.lower() and '@' not in j)
        chk(lang+' no page errors',not errs)
    return f
for lang in ('en','es'): run(go(lang),lang=lang,dark=(lang=='es'),status=DONE,pre=pre('setupPhoto'))
print('TOTAL',sum(res),'/',len(res))
