import sys,json,re,time
sys.path.insert(0,'.')
import t8
from t8 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d,flush=True)
RID="55555555-5555-4555-8555-555555555555"; RIDER="66666666-6666-4666-8666-666666666666"
fut=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime(time.time()+86400*2))
def row(mode="offer",rider=RIDER):
    return dict(id=RID,rider_id=rider,status="open",price_mode=mode,offer_amount=None,agreed_amount=None,currency="COP",
     pickup={"label":"El Poblado","lat":6.2,"lng":-75.57},dropoff={"label":"Aeropuerto JMC","lat":6.17,"lng":-75.42},stops=[],pickup_at=fut,
     created_at=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),note="",booked_driver_id=None,driver_amount=None,payment_status=None,payment_rail=None)
S=dict(band=[50000,150000],bmode="ok",mode="offer",rider=RIDER,drv=True,state="sent")
EV=[]   # band rpc calls: [mode]
held=[]; RESP=[]; BANDREQ=[]
def jerr(route,status,code,msg): route.fulfill(status=status,headers=CORS,body=json.dumps({"code":code,"details":None,"hint":None,"message":msg}))
def hook(route,req,log):
    u=req.url
    if "/rpc/ride_counter_band" in u:
        BANDREQ.append(S["bmode"])
        md=S["bmode"]
        if md=="hold":
            held.append(route); S["bmode"]="ok"; return True
        if md=="fail": jerr(route,500,"XX000","boom"); return True
        if md=="missing": jerr(route,404,"PGRST202","Could not find the function public.ride_counter_band(p_request) in the schema cache"); return True
        if md=="null": route.fulfill(status=200,headers=CORS,body="null"); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps({"lo":S["band"][0],"hi":S["band"][1]})); return True
    if "/rpc/ride_driver_respond" in u:
        b=json.loads(req.post_data or "{}"); a=b.get("p_amount"); RESP.append((b.get("p_action"),a))
        if b.get("p_action")=="quote" and S["mode"]=="offer" and not (S["band"][0]<=float(a)<=S["band"][1]):
            jerr(route,400,"22023","price must be within 50 percent of the suggested price"); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps("quoted")); return True
    if "/rpc/ride_money_for_me" in u:
        route.fulfill(status=200,headers=CORS,body=json.dumps([{"id":RID,"offer_amount":None,"agreed_amount":None,"paid_amount":None,"driver_amount":None,"payout_status":None,"payout_failure_message":None,"platform_fee":None,"fee_rate":None}])); return True
    mm=re.search(r"/rest/v1/([a-z_]+)",u)
    if mm and mm.group(1)=="ride_requests":
        r=row(S["mode"],S["rider"]); route.fulfill(status=200,headers=CORS,body=json.dumps(r if "pgrst.object" in req.headers.get("accept","") else [r])); return True
    if mm and mm.group(1)=="ride_request_drivers":
        rows=[{"driver_id":UID,"state":S["state"],"quote_amount":None,"responded_at":None,"request_id":RID}] if S["drv"] else []
        route.fulfill(status=200,headers=CORS,body=json.dumps(rows)); return True
    return False
t8.HOOK[0]=hook
def reset(**k):
    S.update(band=[50000,150000],bmode="ok",mode="offer",rider=RIDER,drv=True,state="sent"); S.update(k)
    del held[:];del RESP[:];del BANDREQ[:]
def inp(pg): return pg.locator("input[aria-label='Your price'],input[aria-label='Su precio']").first
def btn(pg): return pg.locator("button.btn-primary",has_text=re.compile("Counter|Contraofertar|Send|Enviar")).first
def setv(pg,v): inp(pg).fill(str(v)); pg.wait_for_timeout(250)
def dis(pg): return btn(pg).is_disabled()
def band(pg):
    l=pg.locator("[data-ow=ride-band]"); return re.sub(r"\s+"," ",l.first.inner_text()) if l.count() else ""
def nums(t): return [int(x.replace(",","").replace(".","")) for x in re.findall(r"\d[\d.,]*\d|\d",t)]
def openp(pg,base,wait=2500):
    pg.goto(base+"/rides/r/"+RID,wait_until="domcontentloaded"); pg.wait_for_timeout(wait)
def tick(pg): pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(900)
def case(pg,base,errs,log,lang):
    en=lang=='en'
    pg.evaluate("window.__marker=1") if False else None
    # S1 initial band, inclusive bounds
    reset(); openp(pg,base)
    pg.evaluate("window.__m=7")
    b=band(pg); ck("S1 band line shows 50,000 and 150,000",50000 in nums(b) and 150000 in nums(b),b)
    for v,ex in ((49999,True),(50000,False),(100000,False),(150000,False),(150001,True),(49000,True),(151000,True)):
        setv(pg,v); ck("S1 %d %s"%(v,"blocked" if ex else "enabled"),dis(pg)==ex)
    # S2 band moves up: stale 50-150, driver attempts 50000 -> 22023 -> same-screen refresh, draft intact, exact new bounds, 200000 enabled
    reset(); openp(pg,base)
    pg.evaluate("window.__m=7"); ck("S2 start band",50000 in nums(band(pg)))
    S["band"]=[75000,225000]; setv(pg,50000); ck("S2 50000 enabled by stale band",not dis(pg))
    btn(pg).tap(); pg.wait_for_timeout(1800)
    b=band(pg); ck("S2 band refreshed in place to 75,000-225,000",75000 in nums(b) and 225000 in nums(b),b)
    ck("S2 changed-copy shown",re.search(r"changed|cambió",b) is not None,b)
    ck("S2 same page (no reload)",pg.evaluate("window.__m")==7)
    ck("S2 input preserved (50,000)",50000 in nums(inp(pg).input_value()),inp(pg).input_value())
    ck("S2 50000 now blocked",dis(pg))
    setv(pg,200000); ck("S2 200000 now enabled",not dis(pg))
    n0=len(RESP); btn(pg).tap(); pg.wait_for_timeout(1500)
    ck("S2 exactly one deliberate retry (2 quote calls total)",len(RESP)==2 and RESP[-1]==("quote",200000),str(RESP))
    # S3 band moves down
    reset(); openp(pg,base)
    S["band"]=[25000,75000]; setv(pg,140000); ck("S3 140000 enabled by stale band",not dis(pg))
    btn(pg).tap(); pg.wait_for_timeout(1800)
    b=band(pg); ck("S3 band refreshed to 25,000-75,000",25000 in nums(b) and 75000 in nums(b),b)
    ck("S3 input preserved",140000 in nums(inp(pg).input_value()))
    ck("S3 140000 blocked",dis(pg))
    setv(pg,60000); ck("S3 60000 enabled",not dis(pg))
    btn(pg).tap(); pg.wait_for_timeout(1500)
    ck("S3 one retry succeeded",len(RESP)==2 and RESP[-1]==("quote",60000),str(RESP))
    # S3b: no automatic quote write after refresh
    ck("S3b write count is user driven only (2 for 2 taps)",len(RESP)==2)
    # S4 delayed older response must not overwrite newer
    reset(); S["bmode"]="hold"; openp(pg,base,1500)
    ck("S4 unresolved while first read pending",pg.locator("[data-ow=ride-band-unresolved]").count()==1 and dis(pg))
    S["band"]=[75000,225000]; S["bmode"]="ok"; tick(pg)   # newer read returns 75-225
    pg.wait_for_timeout(600)
    b=band(pg); ck("S4 newer band shown",75000 in nums(b),b)
    # release the older held response (old band 50-150)
    for r in held: r.fulfill(status=200,headers=CORS,body=json.dumps({"lo":50000,"hi":150000}))
    pg.wait_for_timeout(900)
    b=band(pg); ck("S4 older late response ignored",75000 in nums(b) and 225000 in nums(b) and 50000 not in nums(b),b)
    # S5 failed read then Retry
    reset(bmode="fail"); openp(pg,base)
    ck("S5 unresolved + Retry visible",pg.locator("[data-ow=ride-band-retry]").count()==1 and band(pg)=="")
    ck("S5 counter blocked while unresolved",dis(pg)) if inp(pg).count() else None
    setv(pg,100000); ck("S5 blocked even with a price typed",dis(pg))
    S["bmode"]="ok"; pg.locator("[data-ow=ride-band-retry]").first.tap(); pg.wait_for_timeout(1200)
    ck("S5 Retry resolves, no quote written",50000 in nums(band(pg)) and len(RESP)==0,str(RESP))
    ck("S5 typed price preserved and enabled",not dis(pg) and 100000 in nums(inp(pg).input_value()))
    # S5b failed refresh after a band rejection, then Retry
    reset(); openp(pg,base)
    S["band"]=[75000,225000]; setv(pg,50000); S["bmode"]="fail"
    btn(pg).tap(); pg.wait_for_timeout(1800)
    ck("S5b after rejection + failed refresh: unresolved + Retry, old range not claimed",pg.locator("[data-ow=ride-band-retry]").count()==1 and band(pg)=="" and dis(pg))
    ck("S5b input preserved",50000 in nums(inp(pg).input_value()))
    S["bmode"]="ok"; pg.locator("[data-ow=ride-band-retry]").first.tap(); pg.wait_for_timeout(1200)
    b=band(pg); ck("S5b Retry shows new range",75000 in nums(b) and 225000 in nums(b),b)
    setv(pg,200000); btn(pg).tap(); pg.wait_for_timeout(1400)
    ck("S5b then one deliberate send",RESP[-1]==("quote",200000) and len(RESP)==2,str(RESP))
    # S6 initial no-RPC: legacy behaviour (no band, no retry, enabled)
    reset(bmode="missing"); openp(pg,base)
    ck("S6 no band line, no retry, no unresolved",band(pg)=="" and pg.locator("[data-ow=ride-band-retry]").count()==0 and pg.locator("[data-ow=ride-band-unresolved]").count()==0)
    setv(pg,123456); ck("S6 counter enabled (server decides)",not dis(pg))
    # S6b rpc returns null
    reset(bmode="null"); openp(pg,base)
    ck("S6b null band: no band, enabled",band(pg)=="" and not dis(pg) if (setv(pg,123456) or True) else 0)
    # S7 legacy Ask ride: no band RPC at all
    reset(mode="quotes"); openp(pg,base)
    ck("S7 legacy Ask: no ride_counter_band request",len(BANDREQ)==0,str(BANDREQ))
    setv(pg,88000); ck("S7 legacy Ask: send enabled",not dis(pg))
    # S8 rider view: no band, no counter, no rpc
    reset(rider=UID,drv=False); openp(pg,base)
    ck("S8 rider: no band line, no counter field, no rpc",band(pg)=="" and inp(pg).count()==0 and len(BANDREQ)==0,str(BANDREQ))
    # S9 band changes via ride reload tick (no rejection): refresh silently
    reset(); openp(pg,base)
    S["band"]=[60000,180000]; tick(pg); pg.wait_for_timeout(500)
    b=band(pg); ck("S9 routine ride reload refreshes band (no changed-copy)",60000 in nums(b) and not re.search(r"changed|cambió",b),b)
    ck("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    for lang,dark,w in [("en",False,390),("es",True,360),("es",False,320)]:
        print("=====",lang,dark,w,flush=True); run(case,lang,dark,w)
    bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
    json.dump(R,open('/tmp/rf8/drv8.json','w'))
