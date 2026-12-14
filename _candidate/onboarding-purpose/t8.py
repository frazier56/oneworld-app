from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
FILES=['/tmp/onbwork/m0.jpg','/tmp/onbwork/m1.jpg','/tmp/onbwork/m2.jpg']
def go(lang,dark,fail):
    L=lambda en,es: en if lang=='en' else es
    def f(pg,st,errs):
        t=f'{lang}{"D" if dark else "L"}{"F" if fail else ""}'
        if fail: st['fail_upload']=True
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        body=pg.inner_text('body')
        chk(t+' title',L('Add photos to your profile','Agregue fotos a su perfil') in body)
        chk(t+' no old Post to the Feed button',pg.locator('button',has_text=__import__('re').compile(r'^\\s*(Post to the Feed|Publicar en el Feed)\\s*$')).count()==0)
        chk(t+' no save button before pick',pg.locator('[data-ow="setup-media-save"]').count()==0)
        pg.set_input_files('[data-ow="setup-media-input"]',FILES); pg.wait_for_timeout(600)
        chk(t+' 3 items listed',pg.locator('[data-ow="setup-media-item"]').count()==3)
        txt=pg.locator('[data-ow="setup-media-list"]').inner_text()
        chk(t+' says public Feed',L('Post to the public Feed','Publicar en el Feed público') in txt)
        chk(t+' none ticked by default',pg.locator('[data-ow="setup-media-post"]:checked').count()==0)
        pg.locator('[data-ow="setup-media-post"]').nth(1).check(); pg.wait_for_timeout(150)
        pg.screenshot(path=f'/tmp/onbwork/mu_{t}.png')
        pg.locator('[data-ow="setup-media-save"]').click(); pg.wait_for_timeout(3500)
        posts=[r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]]
        if not fail:
            chk(t+' three media_posts inserts',len(posts)==3)
            withid=[p for p in posts if '"identity":"professional"' in p[2] or '"identity": "professional"' in p[2]]
            chk(t+' only ticked one has identity',len(withid)==1)
            chk(t+' lands on completion card',pg.locator('[data-ow="setup-done"]').count()==1)
        else:
            chk(t+' no media_posts insert on failed upload',len(posts)==0)
            chk(t+' error shown',pg.locator('[data-ow="setup-media-error"]').count()==1)
            chk(t+' stays on step (no card)',pg.locator('[data-ow="setup-done"]').count()==0)
            b=pg.inner_text('body'); chk(t+' never says saved',not any(w in b for w in ('Saved','Guardado','Guardadas','Photos saved')))
            chk(t+' items kept for retry',pg.locator('[data-ow="setup-media-item"]').count()==3)
        b=pg.inner_text('body'); chk(t+' no Coming soon',not('oming soon' in b or 'Próximamente' in b))
    return f
for lang,dark,fail in (('en',False,False),('es',True,False),('en',True,True),('es',False,True)):
    st,e=run(go(lang,dark,fail),lang=lang,dark=dark,status=DONE,pre=pre('setupFeed')); chk(f'{lang}{dark}{fail} no page errors',not e)
# skip + back
def nav(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    pg.locator('[data-ow="setup-back"]').first.click(); pg.wait_for_timeout(600)
    chk('back from media step reaches Reviews',pg.locator('button:has-text("Link my accounts")').count()==1)
    pg.locator('[data-ow="setup-next"]').first.click(); pg.wait_for_timeout(600)
    chk('next returns to media step','Add photos to your profile' in pg.inner_text('body'))
    pg.locator('[data-ow="setup-next"]').first.click(); pg.wait_for_timeout(800)
    chk('skip goes to completion card',pg.locator('[data-ow="setup-done"]').count()==1)
    st2=[r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]]; chk('skip creates no posts',len(st2)==0)
st,e=run(nav,status=DONE,pre=pre('setupFeed')); chk('nav no page errors',not e)
print('TOTAL',sum(1 for r in res if r[1]),'/',len(res))
