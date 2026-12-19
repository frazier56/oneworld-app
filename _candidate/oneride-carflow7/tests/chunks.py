from common import *
bad=[];seen={}
with sync_playwright() as p:
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be)
    def on(r):
        u=r.url
        if u.startswith(BASE) and u.endswith('.js'): seen.setdefault(u.rsplit('/',1)[1],set()).add(r.status)
    pg.on('response',on)
    for phase in ('cold','cached'):
        for route in ('/rides','/rides/vehicle','/rides/payout','/payout','/rides/driver'):
            try: pg.goto(BASE+route); pg.wait_for_timeout(3000)
            except Exception as e: print('nav err',route,str(e)[:80])
        print(phase,'js responses',len(seen))
    br.close()
b={k:v for k,v in seen.items() if v!={200} and v!={304}}
print('non-200:',b)
for k in seen:
    if any(x in k for x in ('Payout','MyQr','Car6','Home-','Vehicle')): print(k,sorted(seen[k]))
