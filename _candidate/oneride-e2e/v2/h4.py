import sys,json; sys.path.insert(0,'/tmp'); sys.argv=[sys.argv[0],sys.argv[1]]
import importlib.util
src=open('/tmp/harness3.py').read().split("with sync_playwright() as p:")[0]
exec(src)
import base64
png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
open('/tmp/p.png','wb').write(png)
with sync_playwright() as p:
    b,pg,errs,st=mk(p,None,checks_delay=0)
    # hold the checks GET
    ctxroutes=[]
    pg.route("**/rest/v1/ride_vehicle_checks*",lambda r: st.setdefault("held",[]).append(r) if r.request.method=="GET" else r.continue_())
    pg.goto(BASE+"/rides/vehicle"); pg.wait_for_timeout(3000)
    ins=pg.locator('[data-ow=ride-car-outside] input[type=file], [data-ow=ride-car-inside] input[type=file]')
    print("file inputs:",ins.count(), "decks:",pg.locator('[data-ow=ride-car-outside]').count(),pg.locator('[data-ow=ride-car-inside]').count())
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        inp=pg.locator(sel+' input[type=file]').first
        for i in range(3):
            inp.set_input_files('/tmp/p.png'); pg.wait_for_timeout(900)
    btn=pg.get_by_role("button",name="Send for approval")
    print("send enabled after 3+3:",btn.is_enabled() if btn.count() else "no btn")
    if btn.count() and btn.is_enabled():
        btn.click(); pg.wait_for_timeout(1200)
        print("posts:",st["checks_posts"],"decks after accepted:",pg.locator('[data-ow=ride-car-outside]').count())
        for r in st.get("held",[]): r.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps({"status":"rejected","reason":"edited","created_at":"2026-12-15"}))
        pg.wait_for_timeout(800)
        print("after late rejected read: decks shown (want 0):",pg.locator('[data-ow=ride-car-outside]').count(),"| send btn:",pg.get_by_role("button",name="Send for approval").count(),"| rejected alert:",pg.get_by_text("look edited").count())
    print(errs[:2])
