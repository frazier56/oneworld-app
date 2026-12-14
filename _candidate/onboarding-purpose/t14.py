from h import *
import json,time,re,threading,sys
res=[]
def chk(n,c): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,flush=True)
def pre(step,sel=None,away=0):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':sel or [],'away':away,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
FILES=['/tmp/onbwork/m0.jpg','/tmp/onbwork/m1.jpg','/tmp/onbwork/m2.jpg']
CORS={'access-control-allow-origin':'*','access-control-expose-headers':'*'}
def L(lang): return lambda en,es: en if lang=='en' else es

def loc(lang,via):
    T=L(lang)
    def f(pg,st,errs):
        def comp(route):
            if route.request.method=='OPTIONS': return route.fallback()
            st.setdefault('comp',[]).append(route.request.post_data or '')
            try: b=json.loads(route.request.post_data or '{}')
            except Exception: b={}
            st['status'].update({'is_complete':True,'full_name':b.get('p_full_name') or st['status'].get('full_name',''),'location':b.get('p_location','')})
            route.fulfill(status=200,content_type='application/json',headers=CORS,body='null')
        pg.route('**/rpc/complete_my_onboarding**',comp)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5500)
        pg.locator('input:not([type=checkbox])').first.fill('Medellín')
        pg.locator('input[type=checkbox]').first.check()
        pg.locator('button.btn-primary').first.click(); pg.wait_for_timeout(2500)
        chk(f'{lang} {via} A0 first completion once',len(st.get('comp',[]))==1)
        pg.locator('[data-ow="intent-cat-rides"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-ow="intent-drive"]').click(); pg.wait_for_timeout(400)
        pg.reload(); pg.wait_for_timeout(5500)
        if via=='button': pg.locator('[data-ow="intent-exit"]').first.click()
        else: pg.go_back()
        pg.wait_for_timeout(2500)
        cb=pg.locator('input[type=checkbox]')
        chk(f'{lang} {via} A1 location step shown',cb.count()==1)
        v=pg.locator('input:not([type=checkbox])').first.input_value() if pg.locator('input:not([type=checkbox])').count() else ''
        chk(f'{lang} {via} A2 stored city shown ({v!r})',v.strip()!='')
        chk(f'{lang} {via} A3 terms shown as agreed',cb.count()==1 and cb.first.is_checked())
        btn=pg.locator('button.btn-primary').first
        chk(f'{lang} {via} A4 Finish enabled',btn.count()==1 and btn.is_enabled())
        if btn.count() and btn.is_enabled(): btn.click(); pg.wait_for_timeout(2500)
        comps=st.get('comp',[])
        chk(f'{lang} {via} A5 completion called once total ({len(comps)})',len(comps)==1)
        chk(f'{lang} {via} A6 never an empty p_full_name',all(json.loads(c or "{}").get("p_full_name","x").strip() for c in comps))
        wel=[r for r in st['reqs'] if r[0]=='POST' and 'welcome-email' in r[1]]
        chk(f'{lang} {via} A7 one welcome email ({len(wel)})',len(wel)==1)
        sel=pg.evaluate("(()=>{try{return JSON.parse(localStorage.getItem('ow-setup:%s')).sel}catch(e){return null}})()"%UID)
        chk(f'{lang} {via} A8 Purpose selection kept {sel}',sel==['drive'])
        chk(f'{lang} {via} A9 back on Purpose',pg.locator('[data-ow="intent-summary"],[data-ow="intent-cats"],[data-ow="intent-sub"]').count()>=1)
    return f

def media(lang):
    T=L(lang)
    def f(pg,st,errs):
        gate=threading.Event(); held={'n':0}
        def storage(route):
            r=route.request
            if r.method!='POST': return route.fallback()
            committed=any(q[0]=='POST' and 'media_posts' in q[1] for q in st['reqs'])
            if committed and held['n']==0:
                held['n']=1
                def go():
                    gate.wait(25)
                    try: route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'Key':'media/x.jpg','path':'x.jpg','Id':'1'}))
                    except Exception: pass
                threading.Thread(target=go,daemon=True).start(); return
            return route.fallback()
        pg.route('**/storage/v1/object/**',storage)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5500)
        pg.set_input_files('[data-ow="setup-media-input"]',FILES); pg.wait_for_timeout(700)
        pg.locator('[data-ow="setup-media-post"]').nth(0).check()
        pg.locator('[data-ow="setup-media-save"] button').click(); pg.wait_for_timeout(3000)
        chk(f'{lang} B0 item one committed, item two held',held['n']==1 and len([r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]])==1)
        pg.locator('[data-ow="setup-back"]').click(); pg.wait_for_timeout(1200)
        pg.locator('[data-ow="setup-next"]').click(); pg.wait_for_timeout(1200)
        gate.set(); pg.wait_for_timeout(2500)
        n=pg.locator('[data-ow="setup-media-save"] button')
        chk(f'{lang} B1 queue still offers a save',n.count()==1)
        if n.count(): n.click(); pg.wait_for_timeout(5000)
        posts=[r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]]
        items=[r for r in st['reqs'] if r[0]=='POST' and 'media_post_items' in r[1]]
        chk(f'{lang} B2 three images -> exactly three media records ({len(posts)})',len(posts)==3)
        chk(f'{lang} B3 one item row per record at most ({len(items)})',len(items)<=3)
        chk(f'{lang} B4 each image uploaded once ({len(st.get("uploads",[]))})',len(st.get('uploads',[]))==3)
    return f

def media_nocommit(lang):
    T=L(lang)
    def f(pg,st,errs):
        gate=threading.Event(); held={'n':0}
        def storage(route):
            if route.request.method!='POST': return route.fallback()
            if held['n']==0:
                held['n']=1
                def go():
                    gate.wait(25)
                    try: route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'Key':'media/x.jpg','path':'x.jpg','Id':'1'}))
                    except Exception: pass
                threading.Thread(target=go,daemon=True).start(); return
            return route.fallback()
        pg.route('**/storage/v1/object/**',storage)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5500)
        pg.set_input_files('[data-ow="setup-media-input"]',FILES); pg.wait_for_timeout(700)
        pg.locator('[data-ow="setup-media-save"] button').click(); pg.wait_for_timeout(1500)
        pg.locator('[data-ow="setup-back"]').click(); pg.wait_for_timeout(1200)
        pg.locator('[data-ow="setup-next"]').click(); pg.wait_for_timeout(1200)
        gate.set(); pg.wait_for_timeout(2500)
        pg.locator('[data-ow="setup-media-save"] button').click(); pg.wait_for_timeout(5000)
        posts=[r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]]
        chk(f'{lang} C1 before-first-commit cancel then resume: each image once ({len(posts)})',len(posts)==3)
    return f

which=sys.argv[1:] or ['loc','media','nocommit']
for lang in ('en','es'):
    dark=(lang=='es')
    if 'loc' in which:
        for via in ('button','browser'):
            run(loc(lang,via),lang=lang,dark=dark,status={'is_required':True,'is_complete':False,'full_name':'Fraser Lee','phone':'+17705521868','location':''})
    if 'media' in which: run(media(lang),lang=lang,dark=dark,status=DONE,pre=pre('setupFeed',['findevent']))
    if 'nocommit' in which: run(media_nocommit(lang),lang=lang,dark=dark,status=DONE,pre=pre('setupFeed',['findevent']))
print('TOTAL',sum(res),'/',len(res))
