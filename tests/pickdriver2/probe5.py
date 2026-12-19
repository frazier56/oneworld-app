from pdlib import *
import sys,time,json
rev=sys.argv[1]
with sync_playwright() as pw:
    e=P(rev,lang='en')
    e.start(pw,'/rides',clock=False)
    sel={"u":UA,"ref":"11111111-aaaa-4aaa-8aaa-111111111111","until":int(time.time()*1000)+80000,"name":"Maria","cls":"regular","lux":False}
    e.pg.evaluate("([k,v])=>sessionStorage.setItem(k,v)",["ow-pdm-sel:"+UA,json.dumps(sel)])
    e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(3500)
    print(e.errs); print(e.pg.inner_text('body')[:400])
    ins=e.pg.locator('input:not([type=hidden])').all()
    print([(x.get_attribute('placeholder'),x.get_attribute('aria-label'),x.get_attribute('type')) for x in ins])
    pu=e.pg.locator('input[type=text],input:not([type])').first
    pu.click(); pu.fill('Carrera 43'); e.pg.wait_for_timeout(2500)
    print(e.pg.inner_text('body')[150:700].replace('\n',' | ')); print(e.pg.evaluate("window.__gm"))
    e.pg.screenshot(path='/tmp/req4.png')
    e.stop()
