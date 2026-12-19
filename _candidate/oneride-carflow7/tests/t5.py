from common import *
be=Backend(); be.vehicle=mk_vehicle(); be.checks=[{'id':'c','status':'needs_review','reason':None,'created_at':'2026-12-18T16:05:00Z'}]
with sync_playwright() as p:
    br,ctx,pg=new_page(p,be)
    ctx.add_init_script("try{localStorage.setItem('oneride-mode-chosen:%s','driver')}catch(e){}"%UID)
    ctx.add_init_script("(()=>{const f=window.fetch; window.fetch=async function(u,...r){ const url=String(u&&u.url||u); if(/rest\\/v1\\/ride_vehicle_checks/.test(url)) await new Promise(x=>setTimeout(x,5000)); return f.call(this,u,...r)}})()")
    pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=presence-away]',timeout=20000); pg.wait_for_timeout(1500)
    ok('held check read: no status node, no false text', pg.locator('[data-ow=ride-car-status]').count()==0 and 'Add your car' not in pg.inner_text('body'))
    pg.wait_for_timeout(6000)
    ok('after read: Pending review', 'Pending review' in pg.inner_text('[data-ow=ride-car-status]'))
    br.close()
print(sum(R),'/',len(R))
