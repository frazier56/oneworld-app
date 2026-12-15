import sys,json,time; sys.path.insert(0,'/home/claude/e2e')
import harness as H
from playwright.sync_api import sync_playwright
BASE=sys.argv[1]
uid=H.uid; drv="dddddddd-2222-3333-4444-555555555555"
def ride(country,label="Somewhere",status="in_progress"):
    return {"id":"r1","rider_id":uid,"booked_driver_id":drv,"pickup":{"label":label,"country":country,"cs":"place"},"stops":[],"dropoff":{"label":"Bancolombia ATMs, Medellín"},
 "pickup_at":"2026-12-15T15:00:00Z","note":None,"price_mode":"offer","offer_amount":18000,"currency":"COP","status":status,"agreed_amount":18000,"booked_at":"2026-12-15T14:00:00Z","created_at":"2026-12-15T13:00:00Z","updated_at":"2026-12-15T14:00:00Z",
 "payment_rail":"wompi","payment_status":"paid","paid_amount":18000,"driver_arrived_at":"2026-12-15T14:50:00Z","driver_started_at":None,"rider_started_at":"2026-12-15T15:00:00Z","started_at":"2026-12-15T15:00:00Z","completion_due_at":None,"completion_held_at":None,"driver_on_way_at":"2026-12-15T14:40:00Z"}
car={"id":"c1","owner_id":uid,"year":2019,"make":"Mazda","model":"3","colour":"Red","plate":"ABC123","verified_at":None,"service_type":"private","operation_card":None}
res={}
def mk(p,rd=None,want_prompt=False,geo_delay=False,catalog_mode="ok",snooze_503=False,checks_delay=0):
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844},geolocation={"latitude":6.2,"longitude":-75.57},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token', %s)" % json.dumps(json.dumps(H.sess)))
    if geo_delay:
        ctx.add_init_script("window.__geo=0;const g=navigator.geolocation;navigator.geolocation.getCurrentPosition=function(ok,er){window.__geo++;setTimeout(()=>ok({coords:{latitude:1.3,longitude:103.8}}),1500)};")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:100]))
    st={"posted":[],"checks_posts":0}
    def h(route):
        r=route.request; u=r.url; acc=r.headers.get("accept","")
        def ok(body,s=200): route.fulfill(status=s,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(body))
        if r.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
        if "/auth/v1/user" in u: return ok(H.user)
        if "rpc/my_onboarding_status" in u: return ok([{"is_required":False,"is_complete":True,"full_name":"T R","location":"Medellin"}])
        if "rpc/my_review_prompts" in u: return ok(H.prompt if want_prompt else [])
        if "rpc/submit_member_review" in u: st["posted"].append(r.post_data); return ok("rev1")
        if "rpc/snooze_review_prompt" in u: return ok({"message":"x"},503) if snooze_503 else ok(None)
        if "review_tag_catalog" in u:
            if catalog_mode=="slow": st["held"]=(route,ok); return
            return ok(H.catalog)
        if "select=dropoff" in u.replace("%2C",",").replace("%20"," "): return ok({"dropoff":{"label":"Bancolombia ATMs, Medellín"},"pickup_at":"2026-12-15T15:00:00Z"})
        if "functions/v1/ride-vehicle-check" in u:
            if r.post_data and "photos" in r.post_data: st["checks_posts"]+=1; return ok({"status":"needs_review"})
            return ok({"ready":True})
        if "/rest/v1/ride_vehicle_checks" in u:
            time.sleep(checks_delay); return ok({"status":"rejected","reason":"edited","created_at":"2026-12-15"} if checks_delay else None) if "pgrst.object" in acc else ok([])
        if "/rest/v1/ride_vehicles" in u: return ok(car if "pgrst.object" in acc else [car])
        if "/rest/v1/ride_requests" in u and rd: return ok([rd])
        if "/rest/v1/ride_request_drivers" in u: return ok([{"driver_id":drv,"state":"won","quote_amount":18000,"responded_at":None}])
        if "/rest/v1/profiles" in u: return ok([{"id":uid,"full_name":"T R","photo_url":None},{"id":drv,"full_name":"Rodrigo De Jesus","photo_url":None}])
        if "/storage/v1/" in u: return ok({"Key":"x","path":"x"})
        if "/rest/v1/" in u: return ok([])
        return ok({})
    ctx.route("**/auth.oneworldlabs.ai/**",h)
    return b,pg,errs,st
def emerg(p,country,label):
    b,pg,errs,st=mk(p,ride(country,label))
    pg.goto(BASE+"/rides/r/r1"); pg.wait_for_timeout(3500)
    # dismiss nothing; open panel
    pg.get_by_role("button",name="Emergency").click(); pg.wait_for_timeout(500)
    unk=pg.locator('[data-ow=ride-emergency-unknown]').count(); nums=[a.get_attribute("href") for a in pg.locator('[data-ow=ride-sos] a').all()]
    foc=pg.evaluate("document.activeElement&&document.activeElement.getAttribute('aria-label')")
    b.close(); return unk,nums,foc
with sync_playwright() as p:
    print("SG unknown-text,nums,focus:",emerg(p,"SG","Marina Bay, Singapore"))
    print("BR unknown-text,nums,focus:",emerg(p,"BR","Copacabana, Rio"))
    print("CO unknown-text,nums:",emerg(p,"CO","Parque Lleras, Medellín")[:2])
    b,pg,errs,st=mk(p,ride("CO","Parque Lleras, Medellín"),geo_delay=True)
    pg.goto(BASE+"/rides/r/r1"); pg.wait_for_timeout(3500)
    pg.get_by_role("button",name="Emergency").click(); pg.wait_for_timeout(300)
    btn=pg.get_by_role("button",name="Send my location"); btn.click(); btn.click(force=True); pg.wait_for_timeout(2500)
    print("geo calls after 2 taps (want 1):",pg.evaluate("window.__geo"),errs[:1]); b.close()
    # review: pending catalog, 2 stars quickly
    b,pg,errs,st=mk(p,None,want_prompt=True,catalog_mode="slow")
    pg.goto(BASE+"/rides"); pg.wait_for_timeout(1500)
    if pg.locator('[role=dialog]').count():
        focus=pg.evaluate("(()=>{const d=document.querySelector('[role=dialog]>div');return document.activeElement===d})()")
        pg.get_by_role("radio").nth(1).click(); pg.wait_for_timeout(150)
        sub=pg.get_by_role("button",name="Submit"); dis=sub.is_disabled()
        if not dis: sub.click(force=True,timeout=1000)
        pg.wait_for_timeout(400)
        print("review dialog focus inside:",focus,"| 2-star submit disabled while catalog pending (want True):",dis,"| posted tags while pending (want none):",st["posted"])
        if st.get("held"): rt,okf=st["held"]; rt.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(H.catalog)); pg.wait_for_timeout(500); print("after catalog resolves submit disabled (reason needed):",sub.is_disabled())
    else: print("no review dialog",errs[:2])
    b.close()
    # snooze 503
    b,pg,errs,st=mk(p,None,want_prompt=True,snooze_503=True)
    pg.goto(BASE+"/rides"); pg.wait_for_timeout(2500)
    if pg.locator('[role=dialog]').count():
        pg.get_by_role("button",name="Not now").click(); pg.wait_for_timeout(800)
        print("snooze 503: dialog still open (want 1):",pg.locator('[role=dialog]').count(),"| error shown:",pg.get_by_text("That didn't go through").count())
    b.close()
