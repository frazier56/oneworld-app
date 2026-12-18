import sys,os,json,base64,threading,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base,t_pick2
from t_pick2 import *
from base import run,go,CORS
# state: held/lost date ack, proof counts
ST={"hold":False,"mode":"ok","since":None,"extras":0,"up":0,"proof":0,"rel":threading.Event(),"inv":0}
HELD=[]
def release():
    ST["hold"]=False
    while HELD:
        r,d=HELD.pop(0); ST["since"]=d["p_since"]; r.fulfill(status=200,headers=CORS,body="null")
_o=t_pick2.hook
def hk(route,req,log):
    u=req.url
    if "/rest/v1/ride_vehicles" in u and "driving_since" in u:
        o={"driving_since":ST["since"]}; route.fulfill(status=200,headers=CORS,body=json.dumps(o if "pgrst.object" in req.headers.get("accept","") else [o])); return True
    if "/rpc/ride_driver_extras_save" in u:
        ST["extras"]+=1; d=json.loads(req.post_data)
        if ST["hold"]: HELD.append((route,d)); return True
        m=ST["mode"]
        if m=="ok": ST["since"]=d["p_since"]; route.fulfill(status=200,headers=CORS,body="null")
        elif m=="fail": route.fulfill(status=500,headers=CORS,body=json.dumps({"message":"boom"}))
        elif m=="lost": ST["since"]=d["p_since"]; route.abort()
        elif m=="lostnone": route.abort()
        return True
    if "/storage/v1/" in u: ST["up"]+=1; route.fulfill(status=200,headers=CORS,body=json.dumps({"Key":"x"})); return True
    if "ride-platform-verify" in u: ST["proof"]+=1; route.fulfill(status=200,headers=CORS,body=json.dumps({"status":"checking"})); return True
    return _o(route,req,log)
base.HOOK[0]=hk
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
def setup(pg,b,hold=False,mode="ok",since=None,date="2019-05-01"):
    HELD.clear(); ST.update(hold=hold,mode=mode,since=since,extras=0,up=0,proof=0); ST["rel"].clear()
    SAVED[0]={"id":"v1","verified_at":"2026-12-01T00:00:00Z","service_type":"private","operation_card":"","vehicle_class":"regular","is_luxury":False,"year":2020,"make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01","owner_id":"u"}
    go(pg,b,"/rides/vehicle",3500); open("/tmp/p5.png","wb").write(PNG)
    pg.locator("[data-ow=proof-open-uber]").first.click(); pg.wait_for_timeout(300)
    for w in("a","r"): pg.locator("[data-ow^=proof-file-%s-uber]"%w).first.set_input_files("/tmp/p5.png")
    pg.fill("[data-ow=driving-since]",date); pg.wait_for_timeout(200)
def send(pg): pg.locator("[data-ow=proof-send-uber]").first.dispatch_event("click")
def dis(pg,sel): 
    l=pg.locator(sel); return l.count()>0 and all(l.nth(i).is_disabled() for i in range(l.count()))
def held(pg,b,errs,log,lang):
    setup(pg,b,hold=True); send(pg); pg.wait_for_timeout(500)
    ok("Cancel disabled while date ack held",dis(pg,"[data-ow=proof-form-uber] button:not([data-ow])"))
    ok("Send disabled while held",dis(pg,"[data-ow=proof-send-uber]"))
    ok("file inputs disabled while held",dis(pg,"[data-ow^=proof-file-]"))
    ok("date input disabled while held",dis(pg,"[data-ow=driving-since]"))
    ok("Save date button disabled while held",dis(pg,"[data-ow=driver-extras-save]") or pg.locator("[data-ow=driver-extras-save]").count()==0)
    send(pg); pg.locator("[data-ow=proof-send-uber]").first.dispatch_event("click"); pg.wait_for_timeout(300)
    ok("duplicate Send: one date save",ST["extras"]==1,str(ST["extras"]))
    pg.locator("[data-ow=proof-form-uber] button:not([data-ow])").first.dispatch_event("click"); pg.wait_for_timeout(300)
    ok("forced Cancel click ignored: form still open",pg.locator("[data-ow=proof-form-uber]").count()==1)
    release(); pg.wait_for_timeout(2500)
    ok("after release: exactly one package (2 uploads, 1 proof)",ST["up"]==2 and ST["proof"]==1,str((ST["up"],ST["proof"])))
    ok("no page errors",not errs,str(errs[:2]))
def lostack(pg,b,errs,log,lang):
    setup(pg,b,mode="lost"); send(pg); pg.wait_for_timeout(2500)
    ok("lost ack, date committed: read back, one proof",ST["proof"]==1 and ST["up"]==2,str((ST["up"],ST["proof"])))
    setup(pg,b,mode="lostnone"); send(pg); pg.wait_for_timeout(2500)
    ok("lost ack, date NOT committed: nothing uploaded",ST["up"]==0 and ST["proof"]==0,str((ST["up"],ST["proof"])))
    ok("form stays open with message",pg.locator("[data-ow=proof-form-uber]").count()==1)
    setup(pg,b,mode="fail"); send(pg); pg.wait_for_timeout(2000)
    ok("definitive failure: nothing uploaded",ST["up"]==0 and ST["proof"]==0,str((ST["up"],ST["proof"])))
    ok("no page errors",not errs,str(errs[:2]))
def unchanged(pg,b,errs,log,lang):
    setup(pg,b,since="2019-05-01"); send(pg); pg.wait_for_timeout(2500)
    ok("unchanged date: no date save, one package",ST["extras"]==0 and ST["up"]==2 and ST["proof"]==1,str((ST["extras"],ST["up"],ST["proof"])))
    setup(pg,b); send(pg); pg.wait_for_timeout(2500)
    ok("changed date: one save then one package",ST["extras"]==1 and ST["up"]==2 and ST["proof"]==1,str((ST["extras"],ST["up"],ST["proof"])))
    ok("no page errors",not errs,str(errs[:2]))
def routeexit(pg,b,errs,log,lang):
    setup(pg,b,hold=True); send(pg); pg.wait_for_timeout(400)
    pg.goto(b+"/rides"); pg.wait_for_timeout(1200); release(); pg.wait_for_timeout(2500)
    ok("route exit while held: no late upload/proof",ST["up"]==0 and ST["proof"]==0,str((ST["up"],ST["proof"])))
    ok("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    which=sys.argv[1]; lang=sys.argv[2] if len(sys.argv)>2 else "en"; dark=len(sys.argv)>3 and sys.argv[3]=="dark"; w=int(sys.argv[4]) if len(sys.argv)>4 else 390
    res,errs=run({"held":held,"lost":lostack,"unch":unchanged,"exit":routeexit}[which],lang=lang,dark=dark,w=w)
    bad=[r for r in R if not r[1]]; print("TOTAL",len(R),"FAILED",len(bad)); [print(r) for r in bad]; sys.exit(1 if bad else 0)
