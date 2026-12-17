import sys,re,json,time;sys.path.insert(0,'.')
import t7
from t7 import *
RID="55555555-5555-4555-8555-555555555555"
fut=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime(time.time()+86400*2))
ROW=dict(id=RID,rider_id="66666666-6666-4666-8666-666666666666",status="open",price_mode="offer",offer_amount=100000,agreed_amount=None,currency="COP",
 pickup={"label":"El Poblado","lat":6.2,"lng":-75.57},dropoff={"label":"Aeropuerto JMC","lat":6.17,"lng":-75.42},stops=[],pickup_at=fut,created_at=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),
 note="",booked_driver_id=None,driver_amount=95000,payment_status=None,payment_rail=None)
orig=t7.run
def case(pg,base,errs,log,lang):
    calls=[]
    pg.on("request",lambda r:print("REQ",r.method,r.url.split("supabase.co")[-1][:90]) if ("ride" in r.url and "127.0.0.1" not in r.url) else None)
    pg.on("response",lambda r:print("RESP",r.status,r.url.split("/")[-1][:50]) if "chunk" in r.url or "RideDetail" in r.url else None)
    pg.on("request",lambda r:("ride_driver_respond" in r.url) and calls.append(r.post_data))
    go(pg,base,"/rides/r/"+RID,3500)
    t=pg.inner_text("body"); print("BODY:",t[:300].replace("\n"," | "))
    band=pg.locator("[data-ow=ride-band]")
    print("band count",band.count(), band.first.inner_text() if band.count() else "")
    inp=pg.locator("input").filter(has_not=pg.locator("[type=hidden]"))
    def tryp(v):
        f=pg.locator("input[aria-label='Your price'],input[aria-label='Su precio']").first
        f.fill(str(v));pg.wait_for_timeout(300)
        b=pg.locator("button.btn-primary",has_text=re.compile("Counter|Contraofertar")).first
        return b.is_disabled()
    for v in (49000,50000,100000,150000,151000):
        print("counter",v,"disabled" if tryp(v) else "enabled")
    return band.count()
# patch route handler: wrap run() via monkeypatching H for ride rows
import types
src=open('t7.py').read()
src=src.replace('if "ride_driver_classes" in url','if "ride_counter_band" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps({"lo":50000,"hi":150000}))\n            if "ride_driver_classes" in url',1)
src=src.replace('if "ride_driver_classes" in url','if "ride_money_for_me" in url: return route.fulfill(status=200,headers=CORS,body=json.dumps([{"id":RIDX,"offer_amount":100000,"agreed_amount":None,"paid_amount":None,"driver_amount":95000,"payout_status":None,"payout_failure_message":None,"platform_fee":None,"fee_rate":None}]))\n            if "ride_driver_classes" in url',1)
src=src.replace('mm=re.search(r"/rest/v1/([a-z_]+)",url)','''mm=re.search(r"/rest/v1/([a-z_]+)",url)
            if mm and mm.group(1)=="ride_requests": 
                rows=[ROWX]; return route.fulfill(status=200,headers=CORS,body=json.dumps(rows[0] if "pgrst.object" in req.headers.get("accept","") else rows))
            if mm and mm.group(1)=="ride_request_drivers": return route.fulfill(status=200,headers=CORS,body=json.dumps([{"driver_id":UID,"state":"sent","quote_amount":None,"responded_at":None,"request_id":RIDX}]))''')
ns={'__file__':os.path.abspath('t7.py'),'ROWX':ROW,'RIDX':RID,'__name__':'t7x'}
exec(compile(src,'t7x','exec'),ns)
print(ns['run'](case)[0])
