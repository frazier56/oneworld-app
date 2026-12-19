# WEB7: cold load of /rides/drivers (the WEB6 blocker), map icon opens the map, and the stale-open-request recovery link.
import sys,os,time
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','pickdriver2'))
from pdlib import *
REV=sys.argv[1]
ROW={"ref":"11111111-aaaa-4aaa-8aaa-111111111111","cell_lat":LAT+.002,"cell_lng":LNG+.001,"vehicle_class":"regular"}
CARD={"full_name":"Maria Lopez","photo_url":None,"onescore":71,"rating_avg":4.8,"rating_count":12,"on_app_years":1,"on_app_months":2,"year":2020,"make":"Kia","model":"Rio","colour":"White","shows_until":None}
def run(pw,lang,dark,w,flag):
    e=P(REV,lang,dark,w,flag=flag); e.card=lambda b:CARD; e.nearby=lambda b:[ROW]
    e.start(pw,'/rides/drivers',clock=False); e.pg.wait_for_timeout(2500)
    stale=e.pg.get_by_text('newer version').count()+e.pg.get_by_text('versión más reciente').count()
    icon=e.pg.locator('[data-ow=drivers-map-open]').count(); opened=0; car=0
    if flag and icon:
        e.pg.locator('[data-ow=drivers-map-open]').first.click(); e.pg.wait_for_timeout(2500)
        car=e.pg.locator('[data-ow=pdm-car]').count(); opened=1
    ov=e.pg.evaluate("document.documentElement.scrollWidth-window.innerWidth")
    errs=list(e.errs); e.stop()
    return stale,icon,opened,car,ov,errs
res=[]
with sync_playwright() as pw:
    for flag in (False,True):
        for lang in ('en','es'):
            for dark in (False,True):
                for w in (320,390):
                    try: stale,icon,opened,car,ov,errs=run(pw,lang,dark,w,flag)
                    except Exception as ex: res.append((False,f'EXC {ex}')); print('FAIL',flag,lang,dark,w,ex); continue
                    good=stale==0 and ov<=0 and not errs and ((icon==0) if not flag else (icon==1 and car>=1))
                    res.append((good,'')); print(('PASS' if good else 'FAIL'),f'flag={flag} {lang} dark={dark} w={w} stale={stale} icon={icon} cars={car} overflow={ov} errs={errs[:1]}',flush=True)
p=sum(1 for r in res if r[0]); print(f'SUMMARY rev={REV} pass={p} fail={len(res)-p} total={len(res)}')
