from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step): return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def f(lang,dark):
    def g(pg,st,errs):
        t=lang+str(dark)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        inp=pg.locator('input[type="url"], input[placeholder*="http"], input[placeholder*="www"], input[inputmode="url"]')
        print(t,'inputs',inp.count(), pg.inner_text('body')[:200].replace('\n',' | '))
        if inp.count():
            inp.first.fill('notaurl'); pg.wait_for_timeout(300)
            e=pg.locator('[data-ow="link-error"]'); chk(t+' invalid url red message',e.count()==1 and ('Cannot add website: URL is invalid' in e.inner_text() or 'la URL no es válida' in e.inner_text()))
            pg.screenshot(path=f'/tmp/onbwork/l_{t}.png')
            inp.first.fill('https://example.com'); pg.wait_for_timeout(300)
            chk(t+' valid clears message',pg.locator('[data-ow="link-error"]').count()==0)
    return g
for lang,dark in (('en',False),('es',True)):
    st,e=run(f(lang,dark),lang=lang,dark=dark,status=DONE,pre=pre('setupLinks')); chk(lang+' no page errors',not e)
