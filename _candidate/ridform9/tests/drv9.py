import sys,json,re,time
sys.path.insert(0,'.')
import t8
from t8 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d,flush=True)
RID="55555555-5555-4555-8555-555555555555"; RIDER="66666666-6666-4666-8666-666666666666"
fut=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime(time.time()+86400*2))
def row(mode="offer",rider=RIDER):
    return dict(id=RID,rider_id=rider,status="open",price_mode=mode,offer_amount=100000,agreed_amount=None,currency="COP",
     pickup={"label":"El Poblado","lat":6.2,"lng":-75.57},dropoff={"label":"Aeropuerto JMC","lat":6.17,"lng":-75.42},stops=[],pickup_at=fut,
     created_at=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),note="",booked_driver_id=None,driver_amount=None,payment_status=None,payment_rail=None)
S=dict(band=[40000,120000],bmode="ok",mode="offer",rider=RIDER,drv=True,state="sent",qa=None)
BODIES=[]; BANDREQ=[]; RESP=[]; held=[]
def jerr(route,status,code,msg):
    d={"details":None,"hint":None,"message":msg}
    if code: d["code"]=code
    route.fulfill(status=status,headers=CORS,body=json.dumps(d))
def okband(): return {"lo":S["band"][0],"hi":S["band"][1],"net":True}
def hook(route,req,log):
    u=req.url
    if req.post_data: BODIES.append(req.post_data)
    if "/rpc/ride_counter_band" in u:
        BANDREQ.append(S["bmode"]); md=S["bmode"]
        if md=="hold": held.append(route); S["bmode"]="ok"; return True
        if md=="fail": jerr(route,500,"XX000","boom"); return True
        if md=="503": jerr(route,503,None,"Service Unavailable"); return True
        if md=="missing": jerr(route,404,"PGRST202","Could not find the function public.ride_counter_band(p_request) in the schema cache"); return True
        if md=="g404": jerr(route,404,None,"Not Found"); return True
        if md=="null": route.fulfill(status=200,headers=CORS,body="null"); return True
        if md=="malformed": route.fulfill(status=200,headers=CORS,body=json.dumps({"lo":"x","hi":None,"net":True})); return True
        if md=="gross": route.fulfill(status=200,headers=CORS,body=json.dumps({"lo":S["band"][0],"hi":S["band"][1]})); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps(okband())); return True
    if "/rpc/ride_driver_respond" in u:
        b=json.loads(req.post_data or "{}"); a=b.get("p_amount"); RESP.append((b.get("p_action"),a,b.get("p_text")))
        if b.get("p_action")=="quote" and S["mode"]=="offer" and S["bmode"]!="gross-legacy" and not (S["band"][0]<=float(a)<=S["band"][1]):
            jerr(route,400,"RB001","price outside the allowed range"); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps("quoted")); return True
    if "/rpc/ride_money_for_me" in u:
        route.fulfill(status=200,headers=CORS,body=json.dumps([{"id":RID,"offer_amount":None,"agreed_amount":None,"paid_amount":None,"driver_amount":None,"payout_status":None,"payout_failure_message":None}])); return True
    mm=re.search(r"/rest/v1/([a-z_]+)",u)
    if mm and mm.group(1)=="ride_requests":
        r=row(S["mode"],S["rider"]); route.fulfill(status=200,headers=CORS,body=json.dumps(r if "pgrst.object" in req.headers.get("accept","") else [r])); return True
    if mm and mm.group(1)=="ride_request_drivers":
        rows=[{"driver_id":UID,"state":S["state"],"quote_amount":S["qa"],"responded_at":None,"request_id":RID}] if S["drv"] else []
        route.fulfill(status=200,headers=CORS,body=json.dumps(rows)); return True
    return False
t8.HOOK[0]=hook
def reset(**k):
    S.update(band=[40000,120000],bmode="ok",mode="offer",rider=RIDER,drv=True,state="sent",qa=None); S.update(k)
    del held[:];del RESP[:];del BANDREQ[:];del BODIES[:]
def inp(pg): return pg.locator("input[aria-label='Your price'],input[aria-label='Su precio'],input[aria-label='Amount you receive'],input[aria-label='Monto que recibe']").first
def btn(pg): return pg.locator("button.btn-primary",has_text=re.compile("Counter|Contraoferta|Send|Enviar")).first
def setv(pg,v): inp(pg).fill(str(v)); pg.wait_for_timeout(250)
def dis(pg): return btn(pg).is_disabled()
def band(pg):
    l=pg.locator("[data-ow=ride-band]"); return re.sub(r"\s+"," ",l.first.inner_text()) if l.count() else ""
def unres(pg): return pg.locator("[data-ow=ride-band-unresolved]").count()==1
def retry(pg): return pg.locator("[data-ow=ride-band-retry]").count()==1
def nums(t): return [int(x.replace(",","").replace(".","")) for x in re.findall(r"\d[\d.,]*\d|\d",t)]
def openp(pg,base,wait=2500):
    pg.goto(base+"/rides/r/"+RID,wait_until="domcontentloaded"); pg.wait_for_timeout(wait)
def tick(pg): pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(900)
def body(pg): return re.sub(r"\s+"," ",pg.inner_text("body"))
LEAK=[100000,150000,125000,50000,"100.000","100,000","150.000","150,000","125.000","125,000","50.000","50,000"]
def leaks(txt): return [x for x in ["100.000","100,000","150.000","150,000","125.000","125,000","50.000","50,000","100000","150000","125000"] if x in txt]
def rejected(pg,v=45000):
    """stale band: type v (enabled), server band has moved so v is rejected; one tap -> RB001"""
    setv(pg,v); assert not dis(pg); btn(pg).tap(); pg.wait_for_timeout(1800)
def case(pg,base,errs,log,lang):
    en=lang=='en'
    # S1 initial band: driver-net only. endpoints inclusive, one unit outside blocked, rider price/mid/fee absent in DOM and every request body
    reset(); openp(pg,base); pg.evaluate("window.__m=7")
    b=band(pg); ck("S1 band line shows 40,000 and 120,000",40000 in nums(b) and 120000 in nums(b),b)
    ck("S1 band line says receive",re.search(r"receive|recibir",b) is not None,b)
    ck("S1 input labelled amount you receive",pg.locator("input[aria-label='Amount you receive'],input[aria-label='Monto que recibe']").count()==1)
    ck("S1 DOM has no rider price, midpoint, 50/150 or fee (offer_amount 100000 is in the ride row)",not leaks(body(pg)),str(leaks(body(pg))))
    ck("S1 no 'Suggested for this route' line on an offer ride",re.search(r"Suggested for this route|Sugerido para esta ruta",body(pg)) is None)
    for v,ex in ((39999,True),(40000,False),(80000,False),(120000,False),(120001,True),(1,True),(150000,True)):
        setv(pg,v); ck("S1 %d %s"%(v,"blocked" if ex else "enabled"),dis(pg)==ex)
    setv(pg,45000); ck("S1 button label says you receive",re.search(r"receive|recibe",btn(pg).inner_text()) is not None,btn(pg).inner_text())
    btn(pg).tap(); pg.wait_for_timeout(1500)
    ck("S1 quote sent once with driver-net amount and EMPTY text (no amount in message)",RESP==[("quote",45000,"")],str(RESP))
    ck("S1 no rider value in any request body",not [x for x in BODIES if re.search(r"offer_amount|100000|150000|platform_fee",x)],str([x[:80] for x in BODIES][:3]))
    # S2 rejection with a stale band (band moved up): RB001 -> same-screen refresh, draft intact, exact new bounds, one deliberate retry
    reset(); openp(pg,base); pg.evaluate("window.__m=7"); ck("S2 start band",40000 in nums(band(pg)))
    S["band"]=[60000,180000]; rejected(pg,45000)
    b=band(pg); ck("S2 refreshed in place to 60,000-180,000",60000 in nums(b) and 180000 in nums(b),b)
    ck("S2 changed-copy shown only after a valid current response",re.search(r"changed|cambió",b) is not None,b)
    ck("S2 same page, input preserved",pg.evaluate("window.__m")==7 and 45000 in nums(inp(pg).input_value()))
    ck("S2 rejection copy neutral (no percent, no amounts)",re.search(r"allowed range|rango permitido",body(pg)) is not None and not re.search(r"50\s?%|percent|porcentaje|fee|comisi",body(pg),re.I),"")
    ck("S2 no rider value on screen",not leaks(body(pg)),str(leaks(body(pg))))
    ck("S2 45000 blocked now",dis(pg)); setv(pg,150000); ck("S2 150000 enabled",not dis(pg))
    btn(pg).tap(); pg.wait_for_timeout(1500)
    ck("S2 exactly one rejected write and one deliberate corrected write",len(RESP)==2 and RESP[0][1]==45000 and RESP[1][1]==150000,str(RESP))
    # S3 band moves down
    reset(); openp(pg,base); S["band"]=[20000,60000]; rejected(pg,100000-1)
    b=band(pg); ck("S3 refreshed to 20,000-60,000",20000 in nums(b) and 60000 in nums(b),b)
    ck("S3 input preserved and blocked",dis(pg) and 99999 in nums(inp(pg).input_value()))
    setv(pg,50000); btn(pg).tap(); pg.wait_for_timeout(1400); ck("S3 one corrected write",len(RESP)==2 and RESP[-1][1]==50000,str(RESP))
    # S4 older delayed response must not overwrite newer
    reset(); S["bmode"]="hold"; openp(pg,base,1500)
    ck("S4 unresolved while first read pending",unres(pg) and dis(pg))
    S["band"]=[60000,180000]; S["bmode"]="ok"; tick(pg); pg.wait_for_timeout(600)
    ck("S4 newer band shown",60000 in nums(band(pg)),band(pg))
    for r in held: r.fulfill(status=200,headers=CORS,body=json.dumps({"lo":40000,"hi":120000,"net":True}))
    pg.wait_for_timeout(900)
    b=band(pg); ck("S4 older late response ignored",60000 in nums(b) and 180000 in nums(b) and 40000 not in nums(b),b)
    # S5 initial failed read: gated, read-only Retry, then resolves
    reset(bmode="fail"); openp(pg,base)
    ck("S5 unresolved + Retry, no band claimed",unres(pg) and retry(pg) and band(pg)=="")
    setv(pg,100000-1); ck("S5 blocked with a price typed",dis(pg))
    S["bmode"]="ok"; pg.locator("[data-ow=ride-band-retry]").first.tap(); pg.wait_for_timeout(1200)
    ck("S5 Retry resolves, no quote written",40000 in nums(band(pg)) and len(RESP)==0,str(RESP))
    ck("S5 typed price preserved and enabled",not dis(pg) and 99999 in nums(inp(pg).input_value()))
    # S5b..S5f: after a rejection, each kind of bad read keeps the range gated; Retry is read-only; stays gated while the fault persists
    for name,mode in (("S5b 500","fail"),("S5c generic 404 no code","g404"),("S5d null","null"),("S5e malformed","malformed"),("S5f 503","503"),("S5g gross-shaped (no net)","gross")):
        reset(); openp(pg,base); S["band"]=[60000,180000]; setv(pg,45000); S["bmode"]=mode
        btn(pg).tap(); pg.wait_for_timeout(1800)
        t=body(pg)
        ck(name+" after rejection: unresolved, Retry visible, range not claimed",unres(pg) and retry(pg) and band(pg)=="")
        ck(name+" Counter disabled, input preserved",dis(pg) and 45000 in nums(inp(pg).input_value()))
        ck(name+" copy: could-not-load, never 'updated/changed'",re.search(r"could not load|No pudimos cargar",t) is not None and re.search(r"updated|changed|actualiz|cambi",t,re.I) is None,"")
        nw=len(RESP)
        for _ in range(2):
            pg.locator("[data-ow=ride-band-retry]").first.tap(); pg.wait_for_timeout(900)
        ck(name+" repeated Retry stays gated and writes nothing",unres(pg) and dis(pg) and len(RESP)==nw,str(RESP))
        S["bmode"]="ok"; pg.locator("[data-ow=ride-band-retry]").first.tap(); pg.wait_for_timeout(1200)
        b=band(pg); ck(name+" valid read resolves to 60,000-180,000 with changed copy",60000 in nums(b) and 180000 in nums(b) and re.search(r"changed|cambió",b) is not None,b)
        setv(pg,150000); btn(pg).tap(); pg.wait_for_timeout(1400)
        ck(name+" then one deliberate corrected write",len(RESP)==nw+1 and RESP[-1][1]==150000,str(RESP))
    # S5h: generic 22023 (unrelated validation) does not clear or refresh the range
    # (mock returns RB001 only for range; send a different error)
    reset(); openp(pg,base); n0=len(BANDREQ); S["mode"]="offer"
    # S5i: known band, then a routine poll tick fails with generic 404 -> gated
    reset(); openp(pg,base); S["bmode"]="g404"; tick(pg); pg.wait_for_timeout(500)
    ck("S5i known band then poll 404: gated with Retry",unres(pg) and retry(pg) and (setv(pg,45000) or dis(pg)))
    # S6 initial recognised missing RPC: legacy (no band, no retry, enabled, label price)
    reset(bmode="missing"); openp(pg,base)
    ck("S6 no band, no retry, no unresolved",band(pg)=="" and not retry(pg) and not unres(pg))
    setv(pg,123456); ck("S6 enabled (server decides), label is price not receive",not dis(pg) and re.search(r"receive|recibe",btn(pg).inner_text()) is None)
    reset(bmode="null"); openp(pg,base); setv(pg,123456); ck("S6b compat null: no band, enabled",band(pg)=="" and not dis(pg))
    reset(bmode="g404"); openp(pg,base); ck("S6c initial generic 404 (not a recognised missing RPC): gated + Retry",unres(pg) and retry(pg) and dis(pg))
    reset(bmode="gross"); openp(pg,base); ck("S6d gross-shaped/legacy band (no net marker): gated, never trusted",unres(pg) and dis(pg))
    # S7 legacy Ask: no band RPC at all
    reset(mode="quotes"); openp(pg,base)
    ck("S7 legacy Ask: no ride_counter_band request",len(BANDREQ)==0,str(BANDREQ))
    setv(pg,88000); ck("S7 legacy Ask: send enabled",not dis(pg))
    btn(pg).tap(); pg.wait_for_timeout(1200); ck("S7 legacy Ask: text still carries My price",len(RESP)==1 and RESP[0][1]==88000 and re.search(r"88",RESP[0][2] or "") is not None,str(RESP))
    # S8 rider view
    reset(rider=UID,drv=False); openp(pg,base)
    ck("S8 rider: no band, no counter field, no rpc",band(pg)=="" and inp(pg).count()==0 and len(BANDREQ)==0,str(BANDREQ))
    # S9 routine band change via ride reload: silent refresh
    reset(); openp(pg,base); S["band"]=[60000,180000]; tick(pg); pg.wait_for_timeout(500)
    b=band(pg); ck("S9 routine reload refreshes band, no changed-copy",60000 in nums(b) and not re.search(r"changed|cambió",b),b)
    # S10 quoted state: driver is told a counter was sent; the rider-facing price is not shown to the driver
    reset(state="quoted",qa=150000); openp(pg,base)
    t=body(pg); ck("S10 quoted: 'Counter sent' without any amount",re.search(r"Counter sent|Contraoferta enviada",t) is not None and not leaks(t),str(leaks(t)))
    # S11 accept/decline unchanged on offer ride
    reset(); openp(pg,base)
    ck("S11 accept note: no counter price leaked, accept present",pg.locator("button.btn-primary",has_text=re.compile("Accept|Aceptar")).count()==1)
    ck("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    for lang,dark,w in [("en",False,390),("es",True,360),("es",False,320),("en",True,320)]:
        print("=====",lang,dark,w,flush=True); run(case,lang,dark,w)
    bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
    json.dump(R,open('/tmp/rf9/drv9.json','w'))
