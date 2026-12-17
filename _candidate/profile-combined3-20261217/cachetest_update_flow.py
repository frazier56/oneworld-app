import sys,urllib.request;sys.path.insert(0,'/tmp')
from a2lib import *
U='http://127.0.0.1:8881'
get=lambda p:urllib.request.urlopen(U+p).read().decode()
OLDN=['ConnectScreen-ObzC1.js','Feed-ieUNh-M6.js','Home-Ebo3_eiO.js','PublicSocialFeed-CdQ1z_kQ.js','WorldFeed-g8Kg0VyB.js']
NEWN=['ConnectScreen-fuMxBsYo.js','Feed-ieUNh-gV0jvXqq.js','Home-6KR1Bef8.js','PublicSocialFeed-QA29L5Xh.js','WorldFeed-PUDt8xLx.js']
get('/__phase/1'); get('/__log')
with sync_playwright() as p:
    b,pg,errs=mk(p,'web','en','light',extra_routes=ex_factory())
    seen=[]
    for route in ['/feed','/profile','/']:
        pg.goto(U+route,wait_until='networkidle'); pg.wait_for_timeout(2500)
        names=pg.evaluate("performance.getEntriesByType('resource').map(r=>r.name.split('/').pop())")
        hit=[n for n in OLDN if n in names]; print('phase1',route,'old chunks executed:',hit); seen+=hit
    print('build before update:',pg.evaluate("window.__owBuild||''"), get('/app-version.json'))
    get('/__phase/2'); print('phase2 app-version:',get('/app-version.json'))
    # wait for the in-app update check to fire and reload
    nav=[];pg.on('framenavigated',lambda f:nav.append(f.url) if f==pg.main_frame else None)
    pg.wait_for_timeout(45000); pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(3000)
    print('navigations after update:',nav[-3:])
    names=pg.evaluate("performance.getEntriesByType('resource').map(r=>r.name.split('/').pop())")
    print('post-update url:',pg.url)
    print('post-update OLD chunk entries:',[n for n in OLDN if n in names])
    print('post-update NEW chunk entries:',[n for n in NEWN if n in names])
    print('page errors:',errs[:3])
    b.close()
print(get('/__log')[-1500:])
