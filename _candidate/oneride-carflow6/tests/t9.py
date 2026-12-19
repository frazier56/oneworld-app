# Issue 2: the save receipt is kept apart from the canonical owner read. OWPORT picks the build (8743 Car6, 8744 Car5).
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
    return dict(summary=c('[data-ow=ride-car-summary]'),saved=c('[data-ow=ride-car-saved]'),add=c('#ride-make'),hold=c('[data-ow=ride-remove-unresolved]'),note=c('[data-ow=ride-car-note]'),kia='Sportage' in pg.inner_text('body'),check=c('[data-ow=ride-remove-check-top]'))
def press(pg,lang): pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(); pg.wait_for_timeout(4500)
with sync_playwright() as p:
    for lang,w,dark in (('en',390,False),('es',320,True)):
        for mode in ('edit','add'):
            def mk(vehicle_before,receipt_id):
                be=Backend(); be.vehicle=mk_vehicle() if mode=='edit' else None
                br,ctx,pg=new_page(p,be,lang,dark,w)
                if mode=='edit':
                    vload(pg); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour','Negro')
                else:
                    vload(pg,'#ride-make'); fill_form(pg)
                be.receipt=mk_vehicle(id=receipt_id,colour='Negro' if mode=='edit' else 'Blanco',plate='XYZ987' if mode=='add' else 'ABC123')
                return be,br,pg
            rid='veh-1' if mode=='edit' else 'veh-9'
            tag=f'S2 {lang} {mode} '
            # same id: Saved
            be,br,pg=mk(None,rid); be.vehicle=mk_vehicle(id=rid,colour='Negro'); press(pg,lang); s=st(pg)
            ok(tag+'receipt + same id read: Saved shown',s['summary']==1 and s['saved']==1 and s['hold']==0 and s['add']==0,s); br.close()
            # different row
            be,br,pg=mk(None,rid); be.vehicle=dict(REPL); press(pg,lang); s=st(pg)
            ok(tag+'receipt + other row: latest car, no Saved state, a note',s['kia'] and s['saved']==0 and s['add']==0 and s['note']==1,s); br.close()
            # empty
            be,br,pg=mk(None,rid); be.vehicle=None; press(pg,lang); s=st(pg)
            ok(tag+'receipt + confirmed absence: Add enabled, no car, no Saved',s['add']==1 and s['summary']==0 and s['saved']==0,s); br.close()
            # failed read
            be,br,pg=mk(None,rid); be.vehicle=mk_vehicle(id=rid); be.fail['GET:ride_vehicles']=503; press(pg,lang); pg.wait_for_timeout(9000); s=st(pg); n0=len(getattr(be,'writes',[]))
            ok(tag+'receipt + failed read: held read-only Check again, no Saved, form inert',s['saved']==0 and s['hold']==1 and s['check']==1 and (s['add']==0 or pg.locator('#ride-make').is_disabled()),s)
            # writes held: pressing save does nothing
            try: pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(timeout=2000)
            except Exception: pass
            pg.wait_for_timeout(800)
            ok(tag+'held: no further writes',len(getattr(be,'writes',[]))==n0, len(getattr(be,'writes',[])))
            # recovery to each state
            del be.fail['GET:ride_vehicles']; pg.click('[data-ow=ride-remove-check-top]'); pg.wait_for_timeout(2500); s=st(pg)
            ok(tag+'recover same id: Saved, hold cleared',s['hold']==0 and s['summary']==1 and s['saved']==1,s)
            br.close()
            be,br,pg=mk(None,rid); be.vehicle=mk_vehicle(id=rid); be.fail['GET:ride_vehicles']=503; press(pg,lang); pg.wait_for_timeout(9000)
            del be.fail['GET:ride_vehicles']; be.vehicle=dict(REPL); pg.click('[data-ow=ride-remove-check-top]'); pg.wait_for_timeout(2500); s=st(pg)
            ok(tag+'recover other row: that car, no Saved, hold cleared',s['kia'] and s['hold']==0 and s['saved']==0 and s['add']==0,s); br.close()
            be,br,pg=mk(None,rid); be.vehicle=mk_vehicle(id=rid); be.fail['GET:ride_vehicles']=503; press(pg,lang); pg.wait_for_timeout(9000)
            del be.fail['GET:ride_vehicles']; be.vehicle=None; pg.click('[data-ow=ride-remove-check-top]'); pg.wait_for_timeout(2500); s=st(pg)
            ok(tag+'recover absence: Add enabled',s['add']==1 and s['hold']==0 and s['summary']==0,s); br.close()
            # reload while held: hold survives? (still unresolved if the read is down)
            be,br,pg=mk(None,rid); be.vehicle=mk_vehicle(id=rid); be.fail['GET:ride_vehicles']=503; press(pg,lang); pg.wait_for_timeout(9000)
            del be.fail['GET:ride_vehicles']; pg.goto(BASE+'/rides/vehicle'); pg.wait_for_timeout(3500); s=st(pg)
            ok(tag+'reload after held, read healthy: shows the real car, no stuck hold',s['hold']==0 and (s['summary']==1 or s['add']==1),s); br.close()
    # lost receipt (reply lost, row has what we wrote) -> saved, once; conflict (23505) on Add -> other car shown
    for lang in ('en','es'):
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang); vload(pg); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour','Negro'); be.wmode='lost'; be.writes=[]
        press(pg,lang); s=st(pg)
        ok(f'S2 {lang} edit lost reply, row holds our write: saved once',len(be.writes)==1 and s['summary']==1 and s['hold']==0 and be.vehicle['colour']=='Negro',(s,len(be.writes))); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang); vload(pg); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour','Negro'); be.vehicle=dict(REPL); be.writes=[]
        press(pg,lang); s=st(pg)
        ok(f'S2 {lang} edit zero-match: replacement shown, untouched',s['kia'] and be.vehicle['id']=='veh-2' and s['saved']==0 and s['add']==0,s); br.close()
        be=Backend(); be.vehicle=None; br,ctx,pg=new_page(p,be,lang); vload(pg,'#ride-make'); fill_form(pg); be.vehicle=dict(REPL); be.writes=[]
        press(pg,lang); s=st(pg)
        ok(f'S2 {lang} add conflict: other car shown, not overwritten',s['kia'] and be.vehicle['id']=='veh-2' and be.vehicle['make']=='Kia' and s['saved']==0,s); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang); vload(pg)
        pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        ok(f'S2 {lang} removal then absence: Add form',be.vehicle is None and pg.locator('#ride-make').count()==1); br.close()
print(sum(R),'/',len(R))
