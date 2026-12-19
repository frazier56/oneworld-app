# CARFLOW7 hostile: ambiguous Save + failed authority read -> read-only hold; photos gated during the hold. OWPORT picks the build.
from common import *
def vload(pg,sel='[data-ow=ride-car-summary]'):
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector(sel,timeout=20000); pg.wait_for_timeout(1500)
def fill_form(pg,year='2022',make='Toyota',model='4Runner',colour='Blanco',plate='XYZ987'):
    pg.fill('#ride-year',year); pg.fill('#ride-make',make); pg.wait_for_timeout(900)
    pg.locator('#ride-make-list [role=option]').first.click(); pg.wait_for_timeout(700)
    pg.fill('#ride-model',model); pg.wait_for_timeout(900)
    pg.locator('#ride-model-list [role=option]').first.click(); pg.wait_for_timeout(500)
    pg.fill('#ride-colour',colour); pg.fill('#ride-plate',plate); pg.wait_for_timeout(300)
REPL=mk_vehicle(id='veh-2',make='Kia',model='Sportage',plate='ZZZ999')
def st(pg):
    c=lambda s: pg.locator(s).count()
    return dict(summary=c('[data-ow=ride-car-summary]'),saved=c('[data-ow=ride-car-saved]'),add=c('#ride-make'),hold=c('[data-ow=ride-remove-unresolved]'),check=c('[data-ow=ride-remove-check-top]'),kia='Sportage' in pg.inner_text('body'),verde='Verde' in pg.inner_text('body'))
def press(pg,lang,wait=4500):
    pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(); pg.wait_for_timeout(wait)
def ls_keys(pg): return pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ow-ride-car-photos-v1:'))")
def edit_open(pg,colour='Negro'):
    pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour',colour)
def chk(pg):
    try: pg.click('[data-ow=ride-remove-check-top]',timeout=3000)
    except Exception: pass
def held(s): return s['hold']==1 and s['check']==1 and s['saved']==0
def ready(pg): pg.wait_for_function("()=>!document.querySelector('[data-ow=ride-car-checking]')",timeout=20000)
IM=[f'/tmp/cf7/t/img{i}.jpg' for i in range(3)]
with sync_playwright() as p:
    for lang,w,dark in (('en',390,False),('es',320,True)):
        T=f'C7 {lang} '
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); edit_open(pg); be.wmode='lost'; be.writes=[]; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); s=st(pg)
        ok(T+'edit commit+lost reply + owner GET 503: read-only hold, no Saved',held(s),s)
        be.vehicle['colour']='Verde'; del be.fail['GET:ride_vehicles']
        try: pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(timeout=1500)
        except Exception: pass
        pg.wait_for_timeout(800); ok(T+'stale retry while held: zero writes',len(be.writes)==1,len(be.writes))
        chk(pg); pg.wait_for_timeout(2500); s=st(pg)
        ok(T+'Check again: newer same-ID state shown, no Saved, hold cleared, no write',s['verde'] and s['saved']==0 and s['hold']==0 and len(be.writes)==1 and be.vehicle['colour']=='Verde',(s,len(be.writes))); br.close()
        be=Backend(); be.vehicle=None; br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg,'#ride-make'); fill_form(pg); be.wmode='lost'; be.writes=[]; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); s=st(pg); ok(T+'add lost reply + read 503: hold, no Saved',held(s),s)
        del be.fail['GET:ride_vehicles']; chk(pg); pg.wait_for_timeout(2500); s=st(pg)
        ok(T+'add recover, row holds exactly our fields: Saved once',s['summary']==1 and s['saved']==1 and s['hold']==0 and len(be.writes)==1,(s,len(be.writes))); br.close()
        be=Backend(); be.vehicle=None; br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg,'#ride-make'); fill_form(pg); be.wmode='nocommit'; be.writes=[]; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); s=st(pg); be.vehicle=dict(REPL); del be.fail['GET:ride_vehicles']
        chk(pg); pg.wait_for_timeout(2500); s2=st(pg)
        ok(T+'lost add without ID + arbitrary other row: not confirmed, shown as that car',held(s) and s2['kia'] and s2['saved']==0 and s2['hold']==0 and len(be.writes)==1 and be.vehicle['id']=='veh-2',(s,s2)); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); edit_open(pg); be.wmode='nocommit'; be.writes=[]; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); s=st(pg); ok(T+'unevaluated edit + read 503: hold',held(s),s)
        del be.fail['GET:ride_vehicles']; chk(pg); pg.wait_for_timeout(2500); s=st(pg)
        ok(T+'unevaluated recover: canonical shown, no Saved, no extra write',s['saved']==0 and s['hold']==0 and len(be.writes)==1 and be.vehicle['colour']=='Tan',(s,len(be.writes))); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); edit_open(pg); be.vehicle=dict(REPL); be.writes=[]; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); s=st(pg); ok(T+'zero-match edit + read 503: hold',held(s),s)
        del be.fail['GET:ride_vehicles']; chk(pg); pg.wait_for_timeout(2500); s=st(pg)
        ok(T+'zero-match recover other ID: that car, untouched',s['kia'] and s['saved']==0 and s['hold']==0 and be.vehicle['id']=='veh-2' and be.vehicle['make']=='Kia',s); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); edit_open(pg); be.wmode='lost'; be.fail['GET:ride_vehicles']=503
        press(pg,lang,9000); be.vehicle=None; del be.fail['GET:ride_vehicles']; chk(pg); pg.wait_for_timeout(2500); s=st(pg)
        ok(T+'recover absence: Add enabled',s['add']==1 and s['hold']==0 and s['summary']==0,s); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); edit_open(pg); ready(pg)
        with pg.expect_file_chooser() as fi: pg.locator('[data-ow=ride-car-outside] [data-ow=media-add]').click(force=True)
        fc=fi.value; be.wmode='lost'; be.fail['GET:ride_vehicles']=503; n0=be.count('storage:POST'); c0=be.count('fn:ride-vehicle-check')
        press(pg,lang,9000); s=st(pg); ok(T+'chooser open, then uncertainty: hold',held(s),s)
        fc.set_files(IM); pg.wait_for_timeout(3000)
        ok(T+'chooser returned during hold: zero upload/sign requests',be.count('storage:POST')==n0,be.count('storage:POST')-n0)
        ok(T+'chooser returned during hold: zero draft mutation',ls_keys(pg)==[] and '· 0' in pg.inner_text('[data-ow=ride-car-outside]'),(ls_keys(pg),pg.inner_text('[data-ow=ride-car-outside]')[:60]))
        ok(T+'hold: zero review submit',be.count('fn:ride-vehicle-check')==c0,be.count('fn:ride-vehicle-check')-c0)
        be.vehicle=dict(REPL); del be.fail['GET:ride_vehicles']; chk(pg); pg.wait_for_timeout(2500)
        try: fc.set_files(IM)
        except Exception: pass
        pg.wait_for_timeout(2500)
        ok(T+'after replacement ID: no upload, no draft on either ID',be.count('storage:POST')==n0 and ls_keys(pg)==[],(be.count('storage:POST')-n0,ls_keys(pg))); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); ready(pg); add_car(pg)
        ok(T+'normal photo path: uploads and draft',be.count('storage:POST')>=6 and len(ls_keys(pg))==1,(be.count('storage:POST'),ls_keys(pg))); br.close()
print(sum(R),'/',len(R))
