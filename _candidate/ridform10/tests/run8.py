import sys,json,time,re
sys.path.insert(0,'.')
import t8
from t8 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d)
FAIL=[0]; CALLS=[]
def hook(route,req,log):
    u=req.url
    if "ride_request_create" in u and req.method=="POST":
        CALLS.append(json.loads(req.post_data or "{}"))
        if FAIL[0]>0:
            FAIL[0]-=1
            route.fulfill(status=400,headers=CORS,body=json.dumps({"code":"XX000","details":None,"hint":None,"message":"boom"})); return True
        log.append(CALLS[-1])
        route.fulfill(status=200,headers=CORS,body=json.dumps("44444444-4444-4444-8444-444444444444")); return True
    return False
t8.HOOK[0]=hook
def reset(pg):
    pg.evaluate("sessionStorage.clear();Object.keys(localStorage).filter(k=>k.startsWith('ow_ride')).forEach(k=>localStorage.removeItem(k))")
def setup(pg,base,en,to=D1):
    P,Dd=("Pickup","Drop-off") if en else ("Recogida","Destino")
    go(pg,base,"/rides/request?to="+to,1500); reset(pg); go(pg,base,"/rides/request?to="+to,1500)
    pick(pg,P,"Pobl","El Poblado");pick(pg,Dd,"Aero","Aeropuerto JMC");pg.wait_for_timeout(2500)
def tg(pg): return pg.locator("[data-ow=ride-notes-toggle]").first
def expd(pg): return tg(pg).get_attribute("aria-expanded")=="true"
def open_notes(pg):
    if not expd(pg): tg(pg).tap(); pg.wait_for_timeout(250)
def badge(pg):
    b=pg.locator("[data-ow=ride-notes-count]"); return b.first.inner_text().strip() if b.count() else ""
def send(pg): pg.locator("[data-ow=ride-send]").first.tap(); pg.wait_for_timeout(1800)
def errtxt(pg):
    t=pg.inner_text("body"); return ("That was not sent" in t) or ("No se envió" in t)
def case(pg,base,errs,log,lang):
    en=lang=='en'; L=lang+("" if True else "")
    # A: need + text, send fails: opens once, collapses on first tap, reopens, preserves badge/data, one deliberate retry succeeds
    del CALLS[:]; del log[:]; FAIL[0]=1
    setup(pg,base,en)
    open_notes(pg); pg.locator("[data-ow=ride-needs] label").first.tap(); pg.locator("textarea").first.fill("Gate B please"); pg.wait_for_timeout(200)
    tg(pg).tap(); pg.wait_for_timeout(250)
    ck("A: collapsed before send",not expd(pg) and badge(pg)=="2",badge(pg))
    send(pg)
    ck("A: first send failed (1 call, error shown)",len(CALLS)==1 and errtxt(pg),str(len(CALLS)))
    ck("A: Notes opened once by the failure",expd(pg) and vis(pg,"[data-ow=ride-needs]"))
    tg(pg).tap(); pg.wait_for_timeout(300)
    ck("A: first tap collapses (no override)",not expd(pg) and not vis(pg,"[data-ow=ride-needs]"))
    ck("A: badge preserved while collapsed",badge(pg)=="2",badge(pg))
    tg(pg).tap(); pg.wait_for_timeout(300)
    ck("A: tap reopens",expd(pg) and vis(pg,"[data-ow=ride-needs]"))
    ck("A: text preserved",pg.locator("textarea").first.input_value()=="Gate B please")
    ck("A: need preserved",pg.locator("[data-ow=ride-needs] input:checked, [data-ow=ride-needs] [aria-checked=true]").count()>=1 or badge(pg)=="2")
    send(pg)
    ck("A: deliberate retry sent exactly one more create",len(CALLS)==2 and len(log)==1,str(len(CALLS)))
    if log:
        n=(log[0].get("p_note") or "");ck("A: payload note has need+text","needs" in n and "Gate B" in n,n)
        ck("A: payload offer mode and price",log[0].get("p_price_mode")=="offer" and (log[0].get("p_offer") or 0)>0,json.dumps({k:log[0].get(k) for k in("p_price_mode","p_offer")}))
    # D: second distinct failed attempt reopens (user collapsed in between)
    del CALLS[:]; del log[:]; FAIL[0]=2
    setup(pg,base,en); open_notes(pg); pg.locator("[data-ow=ride-needs] label").first.tap(); tg(pg).tap(); pg.wait_for_timeout(250)
    send(pg); ck("D: failure 1 opens Notes",expd(pg))
    tg(pg).tap(); pg.wait_for_timeout(250); ck("D: user collapses",not expd(pg))
    send(pg); ck("D: failure 2 (distinct) opens Notes again once",len(CALLS)==2 and expd(pg),str(len(CALLS)))
    tg(pg).tap(); pg.wait_for_timeout(250); ck("D: first tap collapses again",not expd(pg))
    ck("D: badge 1 stays",badge(pg)=="1",badge(pg))
    # B: text only, no needs: failure leaves user's state
    del CALLS[:]; del log[:]; FAIL[0]=1
    setup(pg,base,en); open_notes(pg); pg.locator("textarea").first.fill("Only text"); tg(pg).tap(); pg.wait_for_timeout(250)
    send(pg); ck("B: text only failure: error shown, Notes stays collapsed",errtxt(pg) and not expd(pg) and badge(pg)=="1",badge(pg))
    tg(pg).tap(); pg.wait_for_timeout(250); ck("B: tap opens, text intact",expd(pg) and pg.locator("textarea").first.input_value()=="Only text")
    # C: no notes at all
    del CALLS[:]; del log[:]; FAIL[0]=1
    setup(pg,base,en); send(pg)
    ck("C: no notes failure: collapsed, no badge",errtxt(pg) and not expd(pg) and badge(pg)=="")
    tg(pg).tap(); pg.wait_for_timeout(250); ck("C: toggle works normally",expd(pg))
    ck("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    for lang,dark,w in [("en",False,390),("es",True,360),("es",False,320)]:
        print("=====",lang,dark,w); run(case,lang,dark,w)
    bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
    json.dump(R,open('/tmp/rf10/run8.json','w'))
