import sys,json,re
sys.path.insert(0,'/home/claude/e2e'); sys.path.insert(0,'/tmp')
import harness as H
from playwright.sync_api import sync_playwright
BASE="http://127.0.0.1:8861"; uid=H.uid; drv="dddddddd-2222-3333-4444-555555555555"
TOK="a"*64
def ride(status="in_progress"):
    return {"id":"r1","rider_id":uid,"booked_driver_id":drv,"pickup":{"label":"Parque Lleras, Medellín","country":"CO","cs":"place","lat":6.209,"lng":-75.567},"stops":[],"dropoff":{"label":"Bancolombia ATMs, Medellín","lat":6.25,"lng":-75.57},
 "pickup_at":"2026-12-15T15:00:00Z","note":None,"price_mode":"offer","offer_amount":18000,"currency":"COP","status":status,"agreed_amount":18000,"booked_at":"2026-12-15T14:00:00Z","created_at":"2026-12-15T13:00:00Z","updated_at":"2026-12-15T15:00:00Z",
 "payment_rail":"wompi","payment_status":"paid","paid_amount":18000,"driver_arrived_at":"2026-12-15T14:50:00Z","driver_started_at":None,"rider_started_at":None,"started_at":None}
car={"id":"c1","owner_id":drv,"year":2019,"make":"Mazda","model":"3","colour":"Red","plate":"ABC123","verified_at":None,"service_type":"private"}
trip={"ended":False,"status":"in_progress","driver_first":"Rodrigo","car_colour":"Red","car_make":"Mazda","car_model":"3","car_plate":"ABC123","drop_label":"Bancolombia ATMs, Medellín","located_at":"2026-12-16T23:00:00Z","lat":6.21,"lng":-75.57,"drop_lat":6.25,"drop_lng":-75.57,"progress_pct":40,"eta_min":9}
log=[]
W=390
def run(p,who,lang,theme,path,name,uid_as):
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":W,"height":844},locale=("es-CO" if lang=="es" else "en-US"),geolocation={"latitude":6.2,"longitude":-75.57},permissions=[],color_scheme=theme)
    sess=dict(H.sess); 
    if uid_as!=uid:
        sess=json.loads(json.dumps(H.sess)); sess["user"]["id"]=uid_as
    ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token', %s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('oneworld-theme-chosen','1');window.__geo=0;const g=navigator.geolocation;if(g){const a=g.getCurrentPosition.bind(g),w=g.watchPosition.bind(g);g.getCurrentPosition=function(){window.__geo++;return a.apply(g,arguments)};g.watchPosition=function(){window.__geo++;return w.apply(g,arguments)}}" % (json.dumps(json.dumps(sess)),json.dumps(lang),json.dumps(theme)))
    pg=ctx.new_page(); errs=[]; calls=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:120]))
    def h(route):
        r=route.request;u=r.url;acc=r.headers.get("accept","")
        def ok(body,s=200): route.fulfill(status=s,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(body))
        if r.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
        m=re.search(r'rpc/([a-z_]+)',u)
        if m: calls.append(m.group(1))
        if "/auth/v1/user" in u: return ok(dict(H.user,id=uid_as))
        if "rpc/my_onboarding_status" in u: return ok([{"is_required":False,"is_complete":True,"full_name":"T R","location":"Medellin"}])
        if "rpc/my_review_prompts" in u: return ok([])
        if "rpc/ride_trip_public" in u: return ok([trip])
        if "rpc/ride_trip_share_info" in u: return ok([{"token":TOK,"active":True}])
        if "rpc/ride_trip_share_create" in u: return ok(TOK)
        if "rpc/ride_share_state" in u: return ok([])
        if "functions/v1/" in u: calls.append("fn:"+u.split("functions/v1/")[1][:30]); return ok({})
        if "/rest/v1/ride_requests" in u: return ok([ride()] if "pgrst.object" not in acc else ride())
        if "/rest/v1/ride_request_drivers" in u: return ok([{"driver_id":drv,"state":"won","quote_amount":18000,"responded_at":None}])
        if "/rest/v1/ride_vehicles" in u: return ok(car if "pgrst.object" in acc else [car])
        if "/rest/v1/profiles" in u: return ok([{"id":uid,"full_name":"T R","photo_url":None},{"id":drv,"full_name":"Rodrigo De Jesus","photo_url":None}])
        if "/rest/v1/" in u: return ok([] if "pgrst.object" not in acc else None)
        return ok({})
    ctx.route("**/auth.oneworldlabs.ai/**",h)
    other=[]
    pg.on("request",lambda r: other.append(r.url.split("?")[0][:90]) if not any(x in r.url for x in ("127.0.0.1","auth.oneworldlabs.ai","data:")) else None)
    pg.goto(BASE+path); pg.wait_for_timeout(3500)
    f=f"shots/{name}_{lang}_{theme}_{W}.png"; pg.screenshot(path=f,full_page=True)
    ov=pg.evaluate("document.documentElement.scrollWidth>innerWidth+1")
    marker=pg.locator("[data-ow-live-map],[data-ow=live-map],.leaflet-marker-icon,[data-ow=ride-live-dot]").count()
    geo=pg.evaluate("window.__geo")
    bad=[c for c in calls if c in("ride_share_location","ride_share_start","ride_share_state","ride_share_stop","ride_driver_location_get")]
    log.append((name,lang,theme,"hscroll" if ov else "ok","geo",geo,"locrpc",bad,"marker",marker,"err",errs[:1],"ext",sorted(set(other))[:3]))
    b.close()
import os
W=int(os.environ.get("W","390"));LANGS=os.environ.get("L","en,es").split(",");THEMES=os.environ.get("T","light,dark").split(",")
with sync_playwright() as p:
    for lang in LANGS:
        for theme in THEMES:
            run(p,0,lang,theme,"/rides/request","request",uid)
            run(p,0,lang,theme,"/rides/r/r1","detail_rider",uid)
            run(p,0,lang,theme,"/rides/r/r1","detail_driver",drv)
            run(p,0,lang,theme,"/trip/"+TOK,"trip",uid)
for l in log: print(l)
