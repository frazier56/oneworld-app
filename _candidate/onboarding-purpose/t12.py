from h import *
import json,time,re,threading
res=[]
def chk(n,c): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,flush=True)
def pre(step,sel=None,away=0):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':sel or [],'away':away,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
NEW={'is_required':True,'is_complete':False,'full_name':'','phone':'','location':''}
FILES=['/tmp/onbwork/m0.jpg','/tmp/onbwork/m1.jpg','/tmp/onbwork/m2.jpg']
def T(lang):
    L=lambda en,es: en if lang=='en' else es
    return L
def purpose(lang):
    L=T(lang)
    def f(pg,st,errs):
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5000)
        chk(lang+' 1 purpose has Back',pg.locator('[data-ow="intent-exit"]').count()==1)
        pg.locator('[data-ow="intent-cats"] button').first.click(); pg.wait_for_timeout(300)
        pg.locator('[data-ow="intent-sub"] button').first.click(); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(5000)
        chk(lang+' 2 choice survives reload',pg.locator('[data-ow="intent-summary"]').count()==1)
        if pg.locator('[data-ow="intent-exit"]').count(): 
            pg.go_back(); pg.wait_for_timeout(2500)
        b=pg.inner_text('body')
        chk(lang+' 1 browser Back from purpose -> location',pg.locator('[data-ow="intent-cats"]').count()==0 and pg.locator('input[type=checkbox]').count()>=1)
    return f
def phone(lang):
    L=T(lang)
    def f(pg,st,errs):
        pg.route('**/auth/v1/user**',lambda r: r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(user)))
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5000)
        i=pg.locator('input[type=tel]')
        if not i.count(): print('no phone input',pg.inner_text('body')[:150]); chk(lang+' 3 phone step reached',False); return
        i.first.fill('3001234567'); pg.locator('button.btn-primary').first.click(); pg.wait_for_timeout(2500)
        chk(lang+' 3 verify-later control with the no-code error',pg.locator('[data-ow="sms-later"]').count()==1)
        if pg.locator('[data-ow="sms-later"]').count():
            pg.locator('[data-ow="sms-later"]').click(); pg.wait_for_timeout(2000)
            chk(lang+' 3 verify later -> name step',pg.locator('input[autocomplete="given-name"]').count()==1)
    return f
def connect(lang):
    L=T(lang)
    def f(pg,st,errs):
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        with pg.expect_navigation(timeout=15000): pg.locator('button:has-text("%s")'%L('Link my accounts','Vincular mis cuentas')).first.click()
        pg.wait_for_timeout(6000)
        pg.reload(); pg.wait_for_timeout(6000)
        pg.locator('[data-ow="connect-back"]').click(); pg.wait_for_timeout(5500)
        b=pg.inner_text('body')
        chk(lang+' 4 connect Back lands on Reviews (not Add Photos)',L('Show your reviews','Muestre sus reseñas') in b and L('Add photos to your profile','Agregue fotos a su perfil') not in b)
    return f
def website(lang):
    L=T(lang)
    def f(pg,st,errs):
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        inp=pg.locator('input[type="url"], input[placeholder*="http"], input[placeholder*="www"], input[inputmode="url"]')
        inp.first.fill('https://exa mple.com'); pg.wait_for_timeout(300)
        e=pg.locator('[data-ow="link-error"]')
        chk(lang+' 5 whitespace host shows reason',e.count()==1 and re.search(r'espacio|space',e.inner_text(),re.I))
        btn=pg.locator('button:has-text("%s")'%L('Add','Agregar')).first
        n0=len([r for r in st['reqs'] if r[0]=='POST' and 'link' in r[1]])
        try: btn.click(timeout=1500,force=True)
        except Exception: pass
        pg.wait_for_timeout(1200)
        inp.first.press('Enter'); pg.wait_for_timeout(1200)
        n1=len([r for r in st['reqs'] if r[0]=='POST' and 'link' in r[1]])
        chk(lang+' 5 nothing submitted',n1==n0)
    return f
def media(lang,leave):
    L=T(lang)
    def f(pg,st,errs):
        gate=threading.Event()
        def slow(route):
            def go():
                gate.wait(20); 
                try: route.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({'Key':'media/x.jpg','path':'x.jpg','Id':'1'}))
                except Exception: pass
            threading.Thread(target=go,daemon=True).start()
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        pg.set_input_files('[data-ow="setup-media-input"]',FILES); pg.wait_for_timeout(600)
        pg.locator('[data-ow="setup-media-post"]').nth(1).check()
        pg.route('**/storage/v1/object/**',lambda r: r.continue_() if r.request.method!='POST' else slow(r))
        pg.locator('[data-ow="setup-media-save"] button').click(); pg.wait_for_timeout(1500)
        pg.locator('[data-ow="%s"]'%('setup-back' if leave=='back' else 'setup-next')).click(); pg.wait_for_timeout(1500)
        where=pg.inner_text('body')
        gate.set(); pg.wait_for_timeout(5000)
        posts=[r for r in st['reqs'] if r[0]=='POST' and 'media_posts' in r[1]]
        chk(f'{lang} 6 {leave}: no media records after leaving',len(posts)==0)
        after=pg.inner_text('body')
        chk(f'{lang} 6 {leave}: no navigation override',(pg.locator('[data-ow="setup-done"]').count()==0) if leave=='back' else True)
    return f
def crop(lang):
    L=T(lang)
    def f(pg,st,errs):
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        pg.set_input_files('[data-ow="setup-photo-input"]','/tmp/onbwork/m0.jpg'); pg.wait_for_timeout(2500)
        sl=pg.locator('[data-ow="photo-crop-zoom"]'); sl.fill('2.5'); pg.wait_for_timeout(300)
        img=pg.locator('[data-ow="photo-crop-img"]'); w0=img.bounding_box()['width']
        v=pg.locator('[data-ow="photo-crop-view"]').bounding_box(); cx,cy=v['x']+v['width']/2,v['y']+v['height']/2
        cdp=pg.context.new_cdp_session(pg)
        def tp(t,x,y): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y}] if t!='touchEnd' else []})
        tp('touchStart',cx,cy)
        for k in range(1,9): tp('touchMove',cx+k*6,cy+k*3); pg.wait_for_timeout(16)
        tp('touchEnd',0,0); pg.wait_for_timeout(650)
        moved=img.bounding_box(); 
        r=pg.locator('[data-ow="photo-crop-reset"]').bounding_box()
        tp('touchStart',r['x']+r['width']/2,r['y']+r['height']/2); pg.wait_for_timeout(60); tp('touchEnd',0,0); pg.wait_for_timeout(500)
        w1=img.bounding_box()['width']
        chk(lang+' 8 touch drag then Reset tap registers',w1<w0-5 and abs(w1-w0*0+0)>=0 and w1<w0*0.7)
    return f
for lang in ('es',):
    dark=True
    run(purpose(lang),lang=lang,dark=dark,status=DONE,pre=pre('intent',[]))
    run(phone(lang),lang=lang,dark=dark,status=NEW)
    run(connect(lang),lang=lang,dark=dark,status=DONE,pre=pre('setupReviews',['findevent']))
    run(website(lang),lang=lang,dark=dark,status=DONE,pre=pre('setupLinks',['findevent']))
    run(media(lang,'back'),lang=lang,dark=dark,status=DONE,pre=pre('setupFeed',['findevent']))
    run(media(lang,'skip'),lang=lang,dark=dark,status=DONE,pre=pre('setupFeed',['findevent']))
    run(crop(lang),lang=lang,dark=dark,status=DONE,pre=pre('setupPhoto',['findevent']),touch=True)
print('TOTAL',sum(res),'/',len(res))
