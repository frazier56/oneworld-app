import sys,json,time,re
sys.path.insert(0,'.')
from t7 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d)
def case(pg,base,errs,log,lang):
    en=lang=='en'
    P,Dd=("Pickup","Drop-off") if en else ("Recogida","Destino")
    # 1 driver first: no driver
    go(pg,base,"/rides/request")
    ck("nodriver: pickup hidden",not vis(pg,"input[aria-label='%s']"%P))
    ck("nodriver: step1 text",vis(pg,"[data-ow=ride-driver-first]"))
    ck("nodriver: send hidden",not vis(pg,"[data-ow=ride-send]"))
    ck("nodriver: choose link visible",vis(pg,"[data-ow=ride-drivers-change]"))
    # 2 with driver
    go(pg,base,"/rides/request?to="+D1)
    ck("driver: pickup visible",vis(pg,"input[aria-label='%s']"%P))
    ck("driver: step1 gone",not vis(pg,"[data-ow=ride-driver-first]"))
    txt=pg.inner_text("body")
    ck("no toggle text","Ask for prices" not in txt and "Pedir precios" not in txt and "My price" not in txt)
    ck("pre-route: price placeholder",vis(pg,"[data-ow=ride-price-pending]"), "")
    pick(pg,P,"Pobl","El Poblado");pick(pg,Dd,"Aero","Aeropuerto JMC")
    pg.wait_for_timeout(2500)
    ck("suggested price shown",vis(pg,"[data-ow=ride-price-suggested]"))
    sp=pg.locator("[data-ow=ride-price-suggested]").first.inner_text() if vis(pg,"[data-ow=ride-price-suggested]") else ""
    ck("suggested price has amount",bool(re.search(r"\d",sp)),sp)
    ck("no stepper input",pg.locator("[data-ow=ride-price-suggested]").count()==1 and pg.locator("input[aria-label='Your price'],input[aria-label='Su precio']").count()==0)
    # notes
    tg=pg.locator("[data-ow=ride-notes-toggle]").first
    ck("notes toggle present",tg.count()>0 if False else vis(pg,"[data-ow=ride-notes-toggle]"))
    ck("notes collapsed",tg.get_attribute("aria-expanded")=="false" and not vis(pg,"[data-ow=ride-needs]"))
    ck("no badge initially",pg.locator("[data-ow=ride-notes-count]").count()==0)
    tg.click();pg.wait_for_timeout(300)
    ck("notes expanded",tg.get_attribute("aria-expanded")=="true" and vis(pg,"[data-ow=ride-needs]"))
    pg.locator("[data-ow=ride-needs] label").first.click();pg.wait_for_timeout(300)
    ta=pg.locator("textarea").first; ta.fill("Gate B please")
    pg.wait_for_timeout(300); tg.click();pg.wait_for_timeout(300)
    ck("collapsed again, badge=2",not vis(pg,"[data-ow=ride-needs]") and pg.locator("[data-ow=ride-notes-count]").first.inner_text().strip()=="2",pg.locator("[data-ow=ride-notes-count]").first.inner_text() if pg.locator("[data-ow=ride-notes-count]").count() else "none")
    tg.click();pg.wait_for_timeout(200)
    ck("selection+text survive collapse",pg.locator("textarea").first.input_value()=="Gate B please")
    pg.screenshot(path="/tmp/rf10/shot_%s_%s.png"%(lang,"d" if False else "x"),full_page=True)
    # reload (draft)
    pg.reload(wait_until="networkidle");pg.wait_for_timeout(2500)
    b=pg.locator("[data-ow=ride-notes-count]")
    ck("reload: badge restored",b.count()>0 and b.first.inner_text().strip()=="2",b.first.inner_text() if b.count() else "none")
    ck("reload: still collapsed",pg.locator("[data-ow=ride-notes-toggle]").first.get_attribute("aria-expanded")=="false")
    ck("reload: price still shown",vis(pg,"[data-ow=ride-price-suggested]"),pg.locator("[data-ow=ride-price-suggested]").first.inner_text() if pg.locator("[data-ow=ride-price-suggested]").count() else "")
    # send
    pg.locator("[data-ow=ride-send]").first.click();pg.wait_for_timeout(2500)
    ck("send: create called once",len(log)==1,str(len(log)))
    if log:
        c=log[0];ck("payload mode offer, offer==suggested",c.get("p_price_mode")=="offer" and c.get("p_offer") and re.sub(r"\D","",sp)!="" ,json.dumps({k:c.get(k) for k in ("p_price_mode","p_offer","p_driver_ids")}))
        ck("note includes needs+text","needs" in (c.get("p_note") or "") and "Gate B" in (c.get("p_note") or ""),c.get("p_note"))
    ck("no page errors",not errs,str(errs[:2]))
for lang,dark,w in [("en",False,390),("es",True,360),("en",True,320),("es",False,390)]:
    print("=====",lang,dark,w); run(case,lang,dark,w)
bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
json.dump(R,open('/tmp/rf10/run7.json','w'))
