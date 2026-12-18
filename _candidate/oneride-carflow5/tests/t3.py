from common import *
def home(p,be,lang='en',mode='driver',w=390):
    br,ctx,pg=new_page(p,be,lang=lang,w=w)
    ctx.add_init_script("try{localStorage.setItem('oneride-mode-chosen:%s','%s')}catch(e){}"%(UID,mode))
    return br,ctx,pg
def st(pg): 
    l=pg.locator('[data-ow=ride-car-status]'); return l.inner_text() if l.count() else ''
with sync_playwright() as p:
    # held read
    be=Backend(); be.vehicle=None
    br,ctx,pg=home(p,be); ctx.add_init_script("(()=>{const f=window.fetch; window.fetch=async function(u,...r){ const url=String(u&&u.url||u); if(/rest\\/v1\\/ride_vehicles/.test(url)) await new Promise(x=>setTimeout(x,6000)); return f.call(this,u,...r)}})()"); pg.goto(BASE+'/rides'); pg.wait_for_timeout(3000)
    ok('E held read: no false "Add your car"', 'Add your car' not in pg.inner_text('body'), repr(st(pg)))
    ok('E held read: button not claiming add', 'Add my car' not in pg.inner_text('body'))
    pg.wait_for_timeout(6000)
    ok('E empty success: Add your car shown', 'Add your car' in st(pg), repr(st(pg))); br.close()
    # 503
    be=Backend(); be.vehicle=mk_vehicle(); be.fail['GET:ride_vehicles']=503
    br,ctx,pg=home(p,be); pg.goto(BASE+'/rides'); pg.wait_for_timeout(9000)
    s=st(pg); ok('E 503: recoverable unavailable state, no false claim', 'Add your car' not in s and 'could not check' in s and pg.locator('[data-ow=ride-car-status-retry]').count()==1, repr(s))
    ok('E 503: label not Add my car', 'Add my car' not in pg.inner_text('body'))
    be.fail.pop('GET:ride_vehicles'); pg.click('[data-ow=ride-car-status-retry]'); pg.wait_for_timeout(2500)
    ok('E retry recovers to real status', 'Add your photos' in st(pg) or 'Pending' in st(pg), repr(st(pg))); br.close()
    # confirmed row preserved during failing refresh
    be=Backend(); be.vehicle=mk_vehicle(); be.checks=[{'id':'c','status':'needs_review','reason':None,'created_at':'2026-12-18T16:05:00Z'}]
    br,ctx,pg=home(p,be); pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=ride-car-status]',timeout=20000); pg.wait_for_timeout(1500)
    ok('E found: Pending review', 'Pending review' in st(pg), repr(st(pg)))
    be.fail['GET:ride_vehicles']=503; pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(9000)
    ok('E refresh failure keeps confirmed row', 'Pending review' in st(pg) and 'Add your car' not in st(pg), repr(st(pg))); br.close()
    # older owner response ignored: slow first read then quick second owner not simulable w/ one user; check refresh race order
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=home(p,be); pg.goto(BASE+'/rides'); pg.wait_for_timeout(2500)
    pg.evaluate("(()=>{const f=window.fetch; let n=0; window.fetch=async function(u,...r){ const url=String(u&&u.url||u); if(/rest\\/v1\\/ride_vehicles/.test(url) && n++===0) await new Promise(x=>setTimeout(x,3000)); return f.call(this,u,...r)}})()"); pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(300)
    be.vehicle=None; pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(6000)
    ok('E newer read wins over older response', 'Add your car' in st(pg), repr(st(pg))); br.close()
    # vehicle page 503
    be=Backend(); be.vehicle=mk_vehicle(); be.fail['GET:ride_vehicles']=503
    br,ctx,pg=new_page(p,be); pg.goto(BASE+'/rides/vehicle'); pg.wait_for_timeout(9000)
    ok('E vehicle page 503: error with retry, no blank add form', pg.locator('[data-ow=ride-car-load-err]').count()==1 and pg.locator('#ride-make').count()==0)
    be.fail.pop('GET:ride_vehicles'); pg.click('[data-ow=ride-car-load-err] button'); pg.wait_for_timeout(3000)
    ok('E vehicle page retry loads car', pg.locator('[data-ow=ride-car-summary]').count()==1); br.close()
print(sum(R),'/',len(R))
