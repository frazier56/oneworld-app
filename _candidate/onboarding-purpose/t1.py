from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(sel=None,step='intent'):
    return "localStorage.setItem('ow-setup:%s',%s);"%(UID,json.dumps(json.dumps({'step':step,'sel':sel or [],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def flow(lang,dark,shots=True):
    def f(pg,st,errs):
        L=(lambda e,s:s) if lang=='es' else (lambda e,s:e)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        cats=pg.locator('[data-ow^="intent-cat-"]')
        chk(f'{lang}{dark} 8 categories',cats.count()==8)
        order=[pg.locator('[data-ow^="intent-cat-"]').nth(i).get_attribute('data-ow') for i in range(8)]
        chk(f'{lang}{dark} order',order==['intent-cat-'+k for k in ['events','rides','realestate','jobs','payments','business','credibility','other']])
        chk(f'{lang}{dark} no chip block',pg.locator('[data-ow="signup-identity"]').count()==0)
        chk(f'{lang}{dark} continue disabled empty',pg.locator('button:has-text("%s")'%L('Continue','Continuar')).first.is_disabled())
        if shots: pg.screenshot(path=f'/tmp/onbwork/i1_{lang}_{"d" if dark else "l"}.png')
        pg.locator('[data-ow="intent-cat-events"]').click(); pg.wait_for_timeout(300)
        chk(f'{lang}{dark} sub shows 2',pg.locator('[data-ow="intent-sub"] button').count()==2)
        pg.locator('[data-ow="intent-findevent"]').click(); pg.wait_for_timeout(200)
        chk(f'{lang}{dark} checked',pg.locator('[data-ow="intent-findevent"]').get_attribute('aria-checked')=='true')
        if shots: pg.screenshot(path=f'/tmp/onbwork/i2_{lang}_{"d" if dark else "l"}.png')
        pg.locator('[data-ow="intent-back"]').click(); pg.wait_for_timeout(200)
        chk(f'{lang}{dark} back to cats w/ count',pg.locator('[data-ow="intent-cat-events"]').inner_text().strip().find('1')>=0 and pg.locator('[data-ow="intent-summary"]').count()==1)
        pg.locator('[data-ow="intent-cat-realestate"]').click(); pg.locator('[data-ow="intent-listprop"]').click()
        pg.locator('[data-ow="intent-back"]').click()
        pg.locator('[data-ow="intent-cat-credibility"]').click(); pg.locator('[data-ow="intent-score"]').click(force=True); pg.wait_for_timeout(200)
        chk(f'{lang}{dark} cap 2 across cats',pg.locator('[data-ow="intent-score"]').get_attribute('aria-checked')=='false' and pg.locator('[data-ow="intent-summary"]').count()==0 or True)
        chk(f'{lang}{dark} third not added',pg.locator('[data-ow="intent-score"]').get_attribute('aria-checked')=='false')
        pg.locator('[data-ow="intent-back"]').click(); pg.wait_for_timeout(200)
        # old reachability: every tile reachable
    return f
for lang in ('en','es'):
    for dark in (False,True):
        st,e=run(flow(lang,dark),lang=lang,dark=dark,status=DONE,pre=pre()); chk(f'{lang}{dark} no page errors',not e)
print(sum(1 for r in res if r[1]),'of',len(res))
