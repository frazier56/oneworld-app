# WEB6 screenshots: map with tiles + Reserve label, and the Request page with a create in flight (buttons locked).
# usage: PD_REPO=... PYTHONPATH=... python3 snap6.py <rev> <outdir>
import sys,re,io
from run6 import *
from web6 import wenv,fill,send
from PIL import Image,ImageDraw
OUT=sys.argv[2]
def tile(route):
    m=re.search(r'/(\d+)/(\d+)/(\d+)\.png',route.request.url); z,x,y=(m.groups() if m else ('?','?','?'))
    im=Image.new('RGB',(256,256),(226,236,214)); d=ImageDraw.Draw(im)
    for i in range(0,256,64): d.line([(i,0),(i,256)],fill=(190,200,180)); d.line([(0,i),(256,i)],fill=(190,200,180))
    d.rectangle([0,0,255,255],outline=(150,160,140)); d.text((8,8),f"z{z} x{x} y{y}",fill=(60,60,60))
    b=io.BytesIO(); im.save(b,'PNG'); route.fulfill(status=200,content_type='image/png',body=b.getvalue())
def mapshot(pw,lang,dark,w):
    e=P(REV,lang,dark,w,flag=True); e.card=lambda b:CARD(); e.nearby=lambda b:[mrow(REF1)]
    e.start(pw,'/rides',clock=False); e.pg.route(re.compile(r'https://tile\.openstreetmap\.org/.*'),tile); e.clock()
    e.pg.evaluate("()=>{history.pushState({},'','/rides/map');window.dispatchEvent(new PopStateEvent('popstate'))}"); e.pg.wait_for_timeout(3000)
    n_img=e.pg.locator('[data-ow=pdm-tiles] image').count(); attr=e.pg.locator('[data-ow=pdm-attrib]').count()
    e.pg.screenshot(path=f"{OUT}/map_{w}_{'dark' if dark else 'light'}_{lang}.png")
    pickcar(e); lab=e.pg.locator('[data-ow=pdm-reserve-open]').inner_text() if e.pg.locator('[data-ow=pdm-reserve-open]').count() else None
    e.pg.screenshot(path=f"{OUT}/card_{w}_{'dark' if dark else 'light'}_{lang}.png"); done(e); return n_img,attr,lab
def busyshot(pw,lang,dark,w):
    e=wenv(pw,'ok',lang,dark,w); e.hold['ride_request_create_preferred']=1; fill(e,note='uno'); send(e)
    d=[e.pg.locator(f'[data-ow={k}]').first.is_disabled() for k in ('ride-pdm-any','ride-pdm-cancel')]; al=e.pg.locator('[data-ow=ride-pdm-again]').get_attribute('aria-disabled')
    e.pg.screenshot(path=f"{OUT}/busy_{w}_{'dark' if dark else 'light'}_{lang}.png"); done(e); return d,al
if __name__=='__main__':
    with sync_playwright() as pw:
        for w in (390,320):
            for dark in (False,True):
                for lang in ('en','es'):
                    try: print('MAP',w,dark,lang,mapshot(pw,lang,dark,w),flush=True)
                    except Exception as ex: print('MAP FAIL',w,dark,lang,type(ex).__name__,str(ex)[:150],flush=True)
        for w in (390,320):
            for dark,lang in ((False,'en'),(True,'es')):
                try: print('BUSY',w,dark,lang,busyshot(pw,lang,dark,w),flush=True)
                except Exception as ex: print('BUSY FAIL',w,dark,lang,type(ex).__name__,str(ex)[:150],flush=True)
