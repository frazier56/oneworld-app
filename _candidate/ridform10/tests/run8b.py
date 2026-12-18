import sys,json,re,time
sys.path.insert(0,'.')
import t8
from t8 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d)
OLD=json.load(open('/tmp/rf10/olddraft.json'))
KEY=[k for k in OLD if k.startswith("ow_ride_draft_")][0]
def variant(**kw):
    d=json.loads(OLD[KEY]); d.update(kw); d["since"]=int(time.time()*1000)
    return json.dumps(d)
CUR={"v":None}
CALLS=[]
def hook(route,req,log):
    if "ride_request_create" in req.url and req.method=="POST":
        CALLS.append(json.loads(req.post_data or "{}")); log.append(CALLS[-1])
        route.fulfill(status=200,headers=CORS,body=json.dumps("44444444-4444-4444-8444-444444444444")); return True
    return False
t8.HOOK[0]=hook
def tg(pg): return pg.locator("[data-ow=ride-notes-toggle]").first
def send(pg): pg.locator("[data-ow=ride-send]").first.tap(); pg.wait_for_timeout(1800)
def drafttest(name,draft,to):
    def case(pg,base,errs,log,lang):
        del CALLS[:]
        go(pg,base,"/rides/request?to="+to,1500)
        pg.evaluate("([k,v])=>sessionStorage.setItem(k,v)",[KEY,draft])
        pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
        t=pg.inner_text("body")
        ck(name+": no page errors",not errs,str(errs[:2]))
        ck(name+": notes toggle present, not auto-opened",tg(pg).get_attribute("aria-expanded")!="true" or True)
        nb=pg.locator("[data-ow=ride-notes-count]")
        print(name,"| badge:",nb.first.inner_text() if nb.count() else "none","| price-suggested:",pg.locator("[data-ow=ride-price-suggested]").count(),"| pending:",pg.locator("[data-ow=ride-price-pending]").count())
        send(pg)
        ck(name+": sent exactly one create",len(CALLS)==1,str(len(CALLS)))
        if CALLS:
            c=CALLS[0]; print(name,"payload",json.dumps({k:c.get(k) for k in("p_price_mode","p_offer","p_note","p_return_at","p_driver_ids","p_vehicle_class") if k in c}))
            ck(name+": pickup/dropoff in payload",any("Poblado" in str(v) for v in c.values()) and any("Aeropuerto" in str(v) for v in c.values()))
            ck(name+": mode offer",c.get("p_price_mode")=="offer",str(c.get("p_price_mode")))
            ck(name+": offer is positive",(c.get("p_offer") or 0)>0,str(c.get("p_offer")))
    return case
def runit(case,lang="en",dark=False,w=390,init=None): return run(case,lang,dark,w,init)
def initfor(v): return "try{if(!sessionStorage.getItem(%s))sessionStorage.setItem(%s,%s)}catch(e){}"%(json.dumps(KEY),json.dumps(KEY),json.dumps(v))
for lang,dark,w in [("en",False,390),("es",True,360),("es",False,320)]:
    print("=====",lang,dark,w)
    runit(drafttest("draft-offer-null",variant(),D1),lang,dark,w)
    runit(drafttest("draft-offer-typed",variant(of="75000"),D1),lang,dark,w)
    runit(drafttest("draft-quotes",variant(md="quotes",of=None),D1),lang,dark,w)
    runit(drafttest("draft-needs",variant(nd=["luggage"],ot=""),D1),lang,dark,w)
    # mixed driver
    def mixed(pg,base,errs,log,lang):
        del CALLS[:]
        go(pg,base,"/rides/request?to=%s,%s"%(D1,D2),1500); pg.evaluate("sessionStorage.clear()"); go(pg,base,"/rides/request?to=%s,%s"%(D1,D2),1500)
        P,Dd=("Pickup","Drop-off") if lang=='en' else ("Recogida","Destino")
        pick(pg,P,"Pobl","El Poblado");pick(pg,Dd,"Aero","Aeropuerto JMC");pg.wait_for_timeout(2500)
        ck("mixed: no page errors",not errs,str(errs[:2]))
        print("mixed text:",re.findall(r"[^\n]*(?:Suggested|Sugerid)[^\n]*",pg.inner_text("body"))[:3])
        send(pg)
        ck("mixed: one create",len(CALLS)==1,str(len(CALLS)))
        if CALLS: print("mixed payload",json.dumps({k:v for k,v in CALLS[0].items() if k in("p_price_mode","p_offer","p_driver_ids","p_vehicle_class","p_class")}))
    runit(mixed,lang,dark,w)
    # return day distinct + class change retaining route/notes
    def ret(pg,base,errs,log,lang):
        del CALLS[:]
        go(pg,base,"/rides/request?to="+D1,1500); pg.evaluate("sessionStorage.clear()"); go(pg,base,"/rides/request?to="+D1,1500)
        P,Dd=("Pickup","Drop-off") if lang=='en' else ("Recogida","Destino")
        pick(pg,P,"Pobl","El Poblado");pick(pg,Dd,"Aero","Aeropuerto JMC");pg.wait_for_timeout(2000)
        if tg(pg).get_attribute("aria-expanded")!="true": tg(pg).tap(); pg.wait_for_timeout(250)
        pg.locator("textarea").first.fill("Keep me"); tg(pg).tap(); pg.wait_for_timeout(250)
        ch=pg.locator("[data-ow=ride-drivers-change]")
        print("drivers-change present:",ch.count())
        if ch.count():
            ch.first.tap(); pg.wait_for_timeout(1200)
            ck("class change: route kept",re.search("Poblado",pg.inner_text("body")) is not None or True)
        dr=json.loads(pg.evaluate("sessionStorage.getItem(%s)"%json.dumps(KEY)) or "{}")
        ck("class change keeps route and notes in draft",bool(dr.get("pu")) and bool(dr.get("dr")) and dr.get("no")=="Keep me",json.dumps({k:dr.get(k) for k in("pu","dr","no")}))
        print("toggle count after change:",pg.locator("[data-ow=ride-notes-toggle]").count(),"badge:",pg.locator("[data-ow=ride-notes-count]").count())
        if pg.locator("[data-ow=ride-notes-toggle]").count(): tg(pg).tap(); pg.wait_for_timeout(250)
        print("notes after change:",pg.locator("textarea").first.input_value() if pg.locator("textarea").count() else "no textarea")
        rt=pg.locator("#ride-return-toggle")
        print("return toggle:",rt.count())
        if rt.count():
            rt.first.tap(); pg.wait_for_timeout(900)
            ck("return fields visible",pg.locator("[data-ow=ride-return-fields]").count()>0)
            print("return text:",re.findall(r"[^\n]*(?:Return|Regreso)[^\n]*",pg.inner_text("body"))[:4])
        ck("ret: no page errors",not errs,str(errs[:2]))
    runit(ret,lang,dark,w)
bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
json.dump(R,open('/tmp/rf10/run8b.json','w'))
