from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def go(lang,dark):
    L=lambda en,es: en if lang=='en' else es
    def f(pg,st,errs):
        t=f'{lang}{"D" if dark else "L"}'
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        with pg.expect_navigation(timeout=9000): pg.locator('button:has-text("%s")'%L('Link my accounts','Vincular mis cuentas')).first.click()
        pg.wait_for_timeout(5000)
        body=pg.inner_text('body'); print(pg.url, body[:160].replace(chr(10),' | '))
        chk(t+' heading Add your social media',L('Add your social media','Agregue sus redes sociales') in body)
        chk(t+' no "Add something we didn\'t find"',L("Add something we didn't find",'Agregar algo que no encontramos') not in body)
        chk(t+' Instagram visible without opening',pg.locator('text=Instagram').first.is_visible())
        chk(t+' licences still below','icence' in body or 'icencia' in body)
        chk(t+' Back button present',pg.locator('[data-ow="connect-back"]').count()==1)
        pg.screenshot(path=f'/tmp/onbwork/cn_{t}.png')
        pg.locator('[data-ow="connect-back"]').click(); pg.wait_for_timeout(4500)
        chk(t+' Back returns to onboarding '+pg.url,'/join' in pg.url)
        chk(t+' Back shows a step with Back (not white)',pg.locator('[data-ow="setup-back"]').count()>=1)
    return f
for lang,dark in (('en',False),('es',True)):
    st,e=run(go(lang,dark),lang=lang,dark=dark,status=DONE,pre=pre('setupReviews')); chk(f'{lang}{dark} no page errors',not e)
print('TOTAL',sum(1 for r in res if r[1]),'/',len(res))
