from pdlib import *
import sys,time,json
rev=sys.argv[1]
with sync_playwright() as pw:
    e=P(rev,lang='en')
    e.start(pw,'/rides',clock=False)
    e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(3000)
    seed_sel(e); e.pg.wait_for_timeout(800)
    fill(e)
    print(e.pg.inner_text('body')[150:900].replace('\n',' | '))
    btn=e.pg.get_by_text('Send request').last
    btn.evaluate('x=>x.click()'); e.pg.wait_for_timeout(2500)
    print(e.pg.inner_text('body')[150:1300].replace('\n',' | '))
    print([ (c[0],{k:v for k,v in c[1].items() if k in('p_ref','p_currency','p_class','p_dropoff','p_pickup','p_op','p_price_mode','p_offer')}) for c in e.calls if 'create' in c[0]])
    print(e.pg.url); print(e.errs)
    e.pg.screenshot(path='/tmp/req5.png',full_page=True)
    e.stop()
