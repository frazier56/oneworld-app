import sys, json; sys.path.insert(0,'/home/claude/e2e')
import harness as H
from playwright.sync_api import sync_playwright
uid=H.uid
car={"id":"c1","owner_id":uid,"year":2019,"make":"Mazda","model":"3","colour":"Red","plate":"ABC123","verified_at":None,"service_type":"private","operation_card":None}
ride={"id":"r1","rider_id":uid,"booked_driver_id":"dddddddd-2222-3333-4444-555555555555","pickup":{"label":"Parque Lleras, Medellín","country":"CO","cs":"place"},"stops":[],"dropoff":{"label":"Bancolombia ATMs, Medellín"},
 "pickup_at":"2026-12-15T15:00:00Z","note":None,"price_mode":"offer","offer_amount":18000,"currency":"COP","status":"in_progress","agreed_amount":18000,"booked_at":"2026-12-15T14:00:00Z","created_at":"2026-12-15T13:00:00Z","updated_at":"2026-12-15T14:00:00Z",
 "payment_rail":"wompi","payment_status":"paid","paid_amount":18000,"driver_arrived_at":"2026-12-15T14:50:00Z","driver_started_at":None,"rider_started_at":"2026-12-15T15:00:00Z","started_at":"2026-12-15T15:00:00Z","completion_due_at":None,"completion_held_at":None,"driver_on_way_at":"2026-12-15T14:40:00Z"}
def setup(pg_ctx_route):
    pass
p=sync_playwright().start(); b=p.chromium.launch()
ctx=b.new_context(viewport={"width":390,"height":844},geolocation={"latitude":6.2,"longitude":-75.57},permissions=["geolocation"])
ctx.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token', %s)" % json.dumps(json.dumps(H.sess)))
pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
def h(route):
    r=route.request; u=r.url; acc=r.headers.get("accept","")
    def ok(body,st=200): route.fulfill(status=st,content_type="application/json",headers={"access-control-allow-origin":"*"},body=json.dumps(body))
    if r.method=="OPTIONS": return route.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"})
    if "/auth/v1/user" in u: return ok(H.user)
    if "rpc/my_onboarding_status" in u: return ok([{"is_required":False,"is_complete":True,"full_name":"Test Rider","location":"Medellin"}])
    if "functions/v1/ride-vehicle-check" in u: return ok({"ready":True})
    if "/rest/v1/ride_vehicles" in u: return ok(car if "pgrst.object" in acc else [car])
    if "/rest/v1/ride_vehicle_checks" in u: return ok(None if "pgrst.object" in acc else [])
    if "ride" in u: print("REQ",r.method,u[-160:],acc[:60])
    if "/rest/v1/ride_requests" in u: return ok([ride])
    if "/rest/v1/ride_request_drivers" in u: return ok([{"driver_id":ride["booked_driver_id"],"state":"won","quote_amount":18000,"responded_at":None}])
    if "/rest/v1/profiles" in u: return ok([{"id":uid,"full_name":"Test Rider","photo_url":None},{"id":ride["booked_driver_id"],"full_name":"Rodrigo De Jesus","photo_url":None}])
    if "/rest/v1/" in u: return ok(None if "pgrst.object" in acc else [])
    return ok({})
ctx.route("**/auth.oneworldlabs.ai/**",h)
pg.goto("http://localhost:8791/rides/vehicle"); pg.wait_for_timeout(3500)
pg.screenshot(path="/home/claude/e2e/v1.png",full_page=True)
print("outside deck:",pg.locator('[data-ow=ride-car-outside]').count(),"inside deck:",pg.locator('[data-ow=ride-car-inside]').count(), "errs",errs[:2])
btn=pg.get_by_role("button",name="Send for approval"); print("send disabled:",btn.is_disabled() if btn.count() else "no button")
pg.evaluate("history.pushState({},'','/rides/r/r1');window.dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(3500)
pg.screenshot(path="/home/claude/e2e/v2.png",full_page=True)
print("sos block:",pg.locator('[data-ow=ride-sos]').count(),"errs",errs[:2])
if pg.locator('[data-ow=ride-sos]').count():
    pg.get_by_role("button",name="Emergency").click(); pg.wait_for_timeout(500)
    print(pg.locator('[data-ow=ride-sos]').inner_text())
    print("tel links:",[a.get_attribute("href") for a in pg.locator('[data-ow=ride-sos] a').all()])
    pg.screenshot(path="/home/claude/e2e/v3.png",full_page=True)
b.close()
