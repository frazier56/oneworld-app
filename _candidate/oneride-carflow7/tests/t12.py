# summary card Save/Change/Cancel hygiene (Max live parity on CARSUMMARY1): saved ack + validation reset on Change AND Cancel, committed values restored, write counts.
from common import *
def vload(pg,sel='[data-ow=ride-car-summary]'):
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector(sel,timeout=20000); pg.wait_for_timeout(1500)
def c(pg,s): return pg.locator(s).count()
def press(pg,lang,w=3500): pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(); pg.wait_for_timeout(w)
def val(pg,s): return pg.input_value(s)
with sync_playwright() as p:
    for lang,w,dark in (('en',390,False),('es',320,True)):
        T=f'SUM {lang} '
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); be.writes=[]
        ok(T+'summary shown, no form',c(pg,'[data-ow=ride-car-summary]')==1 and c(pg,'#ride-colour')==0)
        pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=8000)
        ok(T+'Change: summary collapses to the form with committed values',c(pg,'[data-ow=ride-car-summary]')==0 and val(pg,'#ride-colour')=='Tan' and val(pg,'#ride-plate')=='ABC123')
        pg.fill('#ride-colour','Negro'); press(pg,lang)
        ok(T+'edit+save: one PATCH, summary back, Saved shown',len(be.writes)==1 and c(pg,'[data-ow=ride-car-summary]')==1 and c(pg,'[data-ow=ride-car-saved]')==1 and be.vehicle['colour']=='Negro',(len(be.writes),c(pg,'[data-ow=ride-car-saved]')))
        pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=8000)
        ok(T+'Save -> Change: no stale Saved, committed values',c(pg,'[data-ow=ride-car-saved]')==0 and val(pg,'#ride-colour')=='Negro')
        pg.fill('#ride-colour','Rojo'); pg.click('[data-ow=ride-car-edit-cancel]'); pg.wait_for_timeout(500)
        ok(T+'Cancel: back to summary, no write, no stale Saved',c(pg,'[data-ow=ride-car-summary]')==1 and len(be.writes)==1 and c(pg,'[data-ow=ride-car-saved]')==0)
        pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=8000)
        ok(T+'untouched Cancel -> Change: committed color restored, no Saved',val(pg,'#ride-colour')=='Negro' and c(pg,'[data-ow=ride-car-saved]')==0)
        pg.fill('#ride-colour',''); press(pg,lang,1200); err=c(pg,'[role=alert]')
        pg.click('[data-ow=ride-car-edit-cancel]'); pg.wait_for_timeout(400); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=8000)
        ok(T+'invalid color -> Cancel -> Change: no validation message, committed value, no write',err>=1 and c(pg,'[role=alert]')==0 and val(pg,'#ride-colour')=='Negro' and len(be.writes)==1,(err,c(pg,'[role=alert]'),len(be.writes)))
        pg.click('[data-ow=ride-car-edit-cancel]'); pg.wait_for_timeout(300)
        pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(1200)
        ok(T+'reload: summary of the saved car, no form, no Saved',c(pg,'[data-ow=ride-car-summary]')==1 and c(pg,'#ride-colour')==0 and c(pg,'[data-ow=ride-car-saved]')==0 and 'Negro' in pg.inner_text('body'))
        pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        ok(T+'Remove: one DELETE, Add form',be.vehicle is None and be.count('DELETE:ride_vehicles')==1 and c(pg,'#ride-make')==1,(be.count('DELETE:ride_vehicles')))
        br.close()
print(sum(R),'/',len(R))
