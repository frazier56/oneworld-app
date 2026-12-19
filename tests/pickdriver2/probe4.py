from pdlib import *
import sys,time,json
rev=sys.argv[1]
with sync_playwright() as pw:
    e=P(rev,lang='en')
    e.start(pw,'/rides',clock=False)
    uid=UA
    sel={"u":uid,"ref":"11111111-aaaa-4aaa-8aaa-111111111111","until":int(time.time()*1000)+80000,"name":"Maria","cls":"regular","lux":False}
    e.pg.evaluate("([k,v])=>sessionStorage.setItem(k,v)",["ow-pdm-sel:"+uid,json.dumps(sel)])
    e.pg.goto('http://localhost:8765/rides/request'); e.pg.wait_for_timeout(4000)
    print(e.pg.inner_text('body')[:2500]); e.pg.screenshot(path='/tmp/req2.png',full_page=True)
    print(e.errs)
    e.stop()
