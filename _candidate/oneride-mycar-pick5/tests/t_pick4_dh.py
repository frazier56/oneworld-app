import sys,os,json,base64
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base,t_pick2
from t_pick2 import *
from base import run,go,CORS
CALLS=[]
_o=t_pick2.hook
def hk(route,req,log):
    u=req.url
    if "/rest/v1/ride_vehicles" in u and "driving_since" in u:
        o={"driving_since":None}; route.fulfill(status=200,headers=CORS,body=json.dumps(o if "pgrst.object" in req.headers.get("accept","") else [o])); return True
    if "/rpc/ride_driver_extras_save" in u:
        CALLS.append(("extras",req.post_data)); route.fulfill(status=200,headers=CORS,body="null"); return True
    if "/rpc/ride_platform_proof" in u or "/storage/v1/" in u or "ride-platform-verify" in u:
        CALLS.append(("proof",u.split("/")[-1])); route.fulfill(status=200,headers=CORS,body="{}"); return True
    return _o(route,req,log)
base.HOOK[0]=hk
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
def fn(pg,b,errs,log,lang):
    SAVED[0]={"id":"v1","verified_at":"2026-12-01T00:00:00Z","service_type":"private","operation_card":"","vehicle_class":"regular","is_luxury":False,"year":2020,"make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01","owner_id":"u"}
    go(pg,b,"/rides/vehicle",3500)
    open("/tmp/p.png","wb").write(PNG)
    pg.locator("[data-ow=proof-open-uber]").first.click() if pg.locator("[data-ow=proof-open-uber]").count() else pg.locator("[data-ow^=proof-open-]").first.click()
    pg.wait_for_timeout(400)
    for w in("a","r"): pg.locator("[data-ow^=proof-file-%s-]"%w).first.set_input_files("/tmp/p.png")
    pg.wait_for_timeout(300)
    ok("filename shown + button says Change file",pg.get_by_text("Change file").count()==2 and pg.get_by_text("p.png").count()>=2)
    pg.fill("[data-ow=driving-since]","2019-05-01"); pg.wait_for_timeout(200)
    CALLS.clear(); pg.locator("[data-ow^=proof-send-]").first.dispatch_event("click"); pg.wait_for_timeout(2500)
    kinds=[c[0] for c in CALLS]; print(CALLS[:4])
    ok("Send saved the date first",kinds and kinds[0]=="extras" and '"p_since":"2019-05-01"' in CALLS[0][1],str(CALLS[:2]))
    ok("then sent the screenshots (one package)","proof" in kinds,str(kinds))
    ok("no page errors",not errs,str(errs[:2]))
def fn2(pg,b,errs,log,lang):
    SAVED[0]={"id":"v1","verified_at":"2026-12-01T00:00:00Z","service_type":"private","operation_card":"","vehicle_class":"regular","is_luxury":False,"year":2020,"make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01","owner_id":"u"}
    go(pg,b,"/rides/vehicle",3500); open("/tmp/p.png","wb").write(PNG)
    pg.locator("[data-ow^=proof-open-]").first.click(); pg.wait_for_timeout(400)
    for w in("a","r"): pg.locator("[data-ow^=proof-file-%s-]"%w).first.set_input_files("/tmp/p.png")
    pg.evaluate("()=>{const i=document.querySelector('[data-ow=driving-since]');i.removeAttribute('max')}")
    pg.fill("[data-ow=driving-since]","2099-01-01"); CALLS.clear(); pg.locator("[data-ow^=proof-send-]").first.dispatch_event("click"); pg.wait_for_timeout(1800)
    ok("bad date: nothing sent, nothing saved",not CALLS,str(CALLS))
    ok("bad date message shown",pg.get_by_text("Check the date").count()>=1 or pg.get_by_text("Revise la fecha").count()>=1)
    ok("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    lang=sys.argv[2] if len(sys.argv)>2 else "en"
    res,errs=run({"d1":fn,"d2":fn2}[sys.argv[1]],lang=lang)
    bad=[r for r in R if not r[1]]; print("TOTAL",len(R),"FAILED",len(bad)); [print(r) for r in bad]; sys.exit(1 if bad else 0)
