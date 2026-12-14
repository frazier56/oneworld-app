from h import *
import json,time
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step,sel=None):
    return "localStorage.setItem('ow-setup:%s',%s);"%(UID,json.dumps(json.dumps({'step':step,'sel':sel or ['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def about(lang,dark):
    def f(pg,st,errs):
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        w=pg.locator('[data-ow="setup-bio-wrap"]')
        chk(f'{lang}{dark} about uses shared field',w.count()==1)
        txt=w.inner_text()
        chk(f'{lang}{dark} Speak/Type chooser',('Speak it' in txt and 'Type it' in txt) if lang=='en' else ('Hablarlo' in txt and 'Escribirlo' in txt))
        pg.screenshot(path=f'/tmp/onbwork/a1_{lang}_{"d" if dark else "l"}.png')
        w.locator('button').nth(1).click(); pg.wait_for_timeout(300)
        ta=w.locator('textarea'); chk(f'{lang}{dark} textarea after Type it',ta.count()>=1)
        ta.first.fill('I run a small barbershop in Laureles for regulars.'); pg.wait_for_timeout(200)
        cont=pg.locator('button:has-text("%s")'%('Continue' if lang=='en' else 'Continuar')).first
        chk(f'{lang}{dark} continue enabled at 20+ chars',not cont.is_disabled())
        pg.reload(); pg.wait_for_timeout(4500)
        ta=pg.locator('[data-ow="setup-bio-wrap"] textarea')
        chk(f'{lang}{dark} reload keeps draft',ta.count()>=1 and 'barbershop' in ta.first.input_value())
        pg.screenshot(path=f'/tmp/onbwork/a2_{lang}_{"d" if dark else "l"}.png')
    return f
for lang,dark in (('en',False),('es',True)):
    st,e=run(about(lang,dark),lang=lang,dark=dark,status=DONE,pre=pre('setupAbout')); chk(f'{lang}{dark} no page errors',not e)

# step 7 + finish unchanged
def loc(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    t=pg.inner_text('body')
    chk('step7 no "What brings you here"','What brings you here' not in t)
    chk('step7 keeps City/Terms/Finish/Back','City' in t and 'Terms' in t and 'Finish' in t and 'Back' in t)
    chk('step7 Finish disabled until city+terms',pg.locator('button:has-text("Finish")').first.is_disabled())
    pg.screenshot(path='/tmp/onbwork/l7.png')
st,e=run(loc); chk('step7 no page errors',not e)

# pinch via CDP touch
def pinch(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    pg.set_input_files('[data-ow="setup-photo-input"]','/tmp/onbwork/big.jpg'); pg.wait_for_selector('[data-ow="photo-crop-img"]')
    v=pg.locator('[data-ow="photo-crop-view"]').bounding_box(); cx=v['x']+v['width']/2; cy=v['y']+v['height']/2
    b0=pg.locator('[data-ow="photo-crop-img"]').bounding_box()
    cdp=pg.context.new_cdp_session(pg)
    def tp(kind,pts): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    tp('touchStart',[(cx-20,cy),(cx+20,cy)])
    for d in range(20,90,10): tp('touchMove',[(cx-d,cy),(cx+d,cy)])
    tp('touchEnd',[]); pg.wait_for_timeout(200)
    b1=pg.locator('[data-ow="photo-crop-img"]').bounding_box()
    chk('pinch zooms in (touch)',b1['width']>b0['width']*1.5)
    # touch drag
    tp('touchStart',[(cx,cy)]); 
    for d in range(0,50,10): tp('touchMove',[(cx+d,cy+d)])
    tp('touchEnd',[]); pg.wait_for_timeout(200)
    b2=pg.locator('[data-ow="photo-crop-img"]').bounding_box()
    chk('touch drag moves',abs(b2['x']-b1['x'])>15 or abs(b2['y']-b1['y'])>15)
    # cancel keeps existing photo and no upload
    pg.locator('[data-ow="photo-crop-cancel"]').click(); pg.wait_for_timeout(200)
    chk('cancel: no upload, no profile write',len(st.get('uploads',[]))==0 and not any(r[0]=='PATCH' and 'photo_url' in r[2] for r in st['reqs']))
    chk('cancel: editor closed',pg.locator('[data-ow="photo-crop"]').count()==0)
st,e=run(pinch,status=DONE,pre=pre('setupPhoto')); chk('pinch no page errors',not e)

# non-image + corrupt file
def bad(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    open('/tmp/onbwork/x.jpg','wb').write(b'not an image at all')
    pg.set_input_files('[data-ow="setup-photo-input"]','/tmp/onbwork/x.jpg'); pg.wait_for_timeout(2000)
    chk('corrupt file: friendly error, no upload',pg.locator('[data-ow="photo-crop-bad"]').count()==1 and len(st.get('uploads',[]))==0)
    pg.locator('[data-ow="photo-crop-cancel"]').click()
st,e=run(bad,status=DONE,pre=pre('setupPhoto')); chk('bad no page errors',not e)

def dbl(pg,st,errs):
    pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
    pg.set_input_files('[data-ow="setup-photo-input"]','/tmp/onbwork/big.jpg'); pg.wait_for_selector('[data-ow="photo-crop-img"]')
    pg.locator('[data-ow="photo-crop-save"]').dblclick(); pg.wait_for_timeout(2000)
    chk('double tap Save: exactly one upload',len(st.get('uploads',[]))==1)
st,e=run(dbl,status=DONE,pre=pre('setupPhoto')); chk('dbl no page errors',not e)
print(sum(1 for r in res if r[1]),'of',len(res))
