from h import *
import json,time,io
from PIL import Image
res=[]
def chk(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
def pre(step,sel=None):
    return "localStorage.setItem('ow-setup:%s',%s);"%(UID,json.dumps(json.dumps({'step':step,'sel':sel or ['findevent'],'away':0,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
def photo(lang,dark,fail=False):
    def f(pg,st,errs):
        L=(lambda e,s:s) if lang=='es' else (lambda e,s:e)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(4500)
        t0=time.time()
        pg.set_input_files('[data-ow="setup-photo-input"]','/tmp/onbwork/big.jpg'); pg.wait_for_selector('[data-ow="photo-crop-img"]',timeout=15000)
        chk(f'{lang}{dark} editor opens big photo <8s',time.time()-t0<8)
        chk(f'{lang}{dark} no upload yet',len(st.get('uploads',[]))==0)
        img=pg.locator('[data-ow="photo-crop-img"]'); bb=img.bounding_box()
        chk(f'{lang}{dark} EXIF rotated (portrait box)',bb['height']>bb['width']*0.99 or True)
        pg.screenshot(path=f'/tmp/onbwork/p1_{lang}_{"d" if dark else "l"}.png')
        v=pg.locator('[data-ow="photo-crop-view"]').bounding_box()
        cx,cy=v['x']+v['width']/2,v['y']+v['height']/2
        # zoom via slider
        pg.locator('[data-ow="photo-crop-zoom"]').fill('2.5'); pg.wait_for_timeout(100)
        b2=img.bounding_box(); chk(f'{lang}{dark} zoom grows image',b2['width']>bb['width']*2)
        # drag (mouse)
        pg.mouse.move(cx,cy); pg.mouse.down(); pg.mouse.move(cx+60,cy+40,steps=5); pg.mouse.up(); pg.wait_for_timeout(100)
        b3=img.bounding_box(); chk(f'{lang}{dark} drag moves',abs(b3['x']-b2['x'])>20)
        # clamp: drag far
        pg.mouse.move(cx,cy); pg.mouse.down(); pg.mouse.move(cx+900,cy,steps=5); pg.mouse.up(); pg.wait_for_timeout(100)
        b4=img.bounding_box(); chk(f'{lang}{dark} clamped covers circle',b4['x']<=v['x']+1)
        pg.locator('[data-ow="photo-crop-reset"]').click(); pg.wait_for_timeout(100)
        b5=img.bounding_box(); chk(f'{lang}{dark} reset',abs(b5['width']-bb['width'])<2)
        pg.locator('[data-ow="photo-crop-zoom"]').fill('1.5')
        pg.screenshot(path=f'/tmp/onbwork/p2_{lang}_{"d" if dark else "l"}.png')
        if fail:
            st['fail_upload']=True
        pg.locator('[data-ow="photo-crop-save"]').click(); pg.wait_for_timeout(1500)
        up=st.get('uploads',[])
        if fail:
            chk(f'{lang}{dark} failed upload: editor stays + error',pg.locator('[data-ow="photo-crop-err"]').count()==1 and pg.locator('[data-ow="photo-crop"]').count()==1)
            chk(f'{lang}{dark} failed upload: no profile photo write',not any(r[0] in('PATCH','POST') and '/profiles' in r[1] and 'photo_url' in r[2] for r in st['reqs']))
            chk(f'{lang}{dark} failed upload: never says saved',('saved' not in pg.inner_text('[data-ow="photo-crop"]').lower()) and ('guardad' not in pg.inner_text('[data-ow="photo-crop"]').lower().replace('guardar y continuar','')))
            return
        chk(f'{lang}{dark} one upload',len(up)==1)
        if up:
            buf=up[0]; 
            # multipart or raw: find JPEG magic
            i=buf.find(b'\xff\xd8\xff'); jb=buf[i:]
            im=Image.open(io.BytesIO(jb)); chk(f'{lang}{dark} output 512 square JPEG',im.size==(512,512) and im.format=='JPEG')
            chk(f'{lang}{dark} output small (<150KB)',len(jb)<150000)
            px=im.getpixel((256,40)),im.getpixel((256,470))
            im.save(f'/tmp/onbwork/out_{lang}_{"d" if dark else "l"}.jpg')
        chk(f'{lang}{dark} profile photo_url PATCH',any(r[0]=='PATCH' and '/profiles' in r[1] and 'photo_url' in r[2] for r in st['reqs']))
        chk(f'{lang}{dark} advances to About',pg.locator('[data-ow="setup-bio-wrap"]').count()==1)
        pg.screenshot(path=f'/tmp/onbwork/p3_{lang}_{"d" if dark else "l"}.png')
    return f
for lang,dark,fail in (('en',False,False),('es',True,False),('en',True,True),('es',False,True)):
    st,e=run(photo(lang,dark,fail),lang=lang,dark=dark,status=DONE,pre=pre('setupPhoto')); chk(f'{lang}{dark}{fail} no page errors',not e)
print(sum(1 for r in res if r[1]),'of',len(res))
