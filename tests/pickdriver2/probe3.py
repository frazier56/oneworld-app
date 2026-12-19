from pdlib import *
import sys
with sync_playwright() as pw:
    e=P(sys.argv[1],lang=sys.argv[2] if len(sys.argv)>2 else 'en'); 
    reqs=[]
    e.start(pw,'/rides/request',clock=False)
    e.pg.on('request',lambda r:reqs.append(r.url[:140]) if 'localhost' not in r.url else None)
    e.pg.on('requestfailed',lambda r:reqs.append('FAILED '+r.url[:140]))
    print([ (i.get_attribute('data-ow'),i.get_attribute('placeholder'),i.get_attribute('id')) for i in e.pg.locator('input,textarea').all()])
    ins=e.pg.locator('input').all()
    e.pg.wait_for_timeout(500)
    e.pg.screenshot(path='/tmp/req.png',full_page=True)
    print(e.pg.inner_text('body')[:1500])
    print(reqs[-10:])
    e.stop()
