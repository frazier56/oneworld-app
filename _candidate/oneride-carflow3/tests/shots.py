from common import *
FAULT=open('t6.py').read().split('FAULT="""')[1].split('"""')[0]
with sync_playwright() as p:
    for lang,dark,w in (('en',False,390),('es',True,320)):
        be=Backend(); be.vehicle=mk_vehicle(); be.vstatus={'uber':'verified','didi':'pending_review','rappi':'rejected'}
        br,ctx,pg=new_page(p,be,lang,dark,w); load(pg)
        for i,k in enumerate(('uber','didi','rappi')): add_app(pg,k,i)
        add_car(pg); pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        pg.locator('[data-ow=ride-apply]').screenshot(path=f'../shots/groups_{lang}_{w}.png'); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); ctx.add_init_script(FAULT); load(pg)
        pg.evaluate("window.__failput=true"); add_app(pg,'uber'); pg.wait_for_timeout(800)
        pg.locator('[data-ow=platform-uber]').screenshot(path=f'../shots/persist_{lang}_{w}.png'); br.close()
        be=Backend(); be.vehicle=mk_vehicle(); be.delmode='lost'
        br,ctx,pg=new_page(p,be,lang,dark,w); pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(1200)
        pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.wait_for_timeout(300); be.fail['GET:ride_vehicles']=503
        pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000)
        pg.get_by_text('Ahora no' if lang=='es' else 'Not now').first.click() if pg.get_by_text('Ahora no' if lang=='es' else 'Not now').count() else None
        pg.locator('[data-ow=ride-remove-err]').locator('xpath=..').screenshot(path=f'../shots/remove_{lang}_{w}.png'); br.close()
