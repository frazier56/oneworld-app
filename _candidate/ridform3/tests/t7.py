import sys;sys.path.insert(0,'/tmp/rf3h')
from h import *
with sync_playwright() as p:
    w=World();b,ctx=mk(p,'en',False);wire(ctx,w)
    pg,errs=open_req(ctx)
    pg.locator("[data-ow=ride-return-toggle] button").click();pg.wait_for_timeout(300)
    pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(1500)
    print('created',len(w.created));print(pg.locator("ul[role=alert]").all_inner_texts())
    if w.created: print(json.dumps(w.created[0][1])[:600])
    t=pg.inner_text('body');print('leg2 fields', 'Date' in t and 'Time' in t, 'Return trip pickup time' in t)
    pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(1500)
    print('created',len(w.created), w.created[1][1]['p_pickup_at'] if len(w.created)>1 else None, pg.url[-40:])
    b.close()
