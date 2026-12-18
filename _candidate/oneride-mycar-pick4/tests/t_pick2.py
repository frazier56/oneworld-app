import sys,os,json,re,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('ROOT','/tmp/mp_pick')
import base,t_pick
from base import run,HOOK,CORS,go
from t_pick import STATE,norm,NL,opts,ok,R
CAT={"Lexus":[("TX",1980),("RX",1980)],"BMW":[("330i",1980),("330e",2012),("M3",1980)],"Toyota":[("Corolla",1980),("Camry",1980)]}
DEL={}; SAVED=[None]; LOG=[]
def hook(route,req,log):
    url=req.url
    if "/rpc/ride_car_make_search" in url or "/rpc/ride_car_model_search" in url:
        b=json.loads(req.post_data or "{}"); q=norm(b.get("p_q","")).replace(' ','')
        if STATE["missing"]: route.fulfill(status=404,headers=CORS,body=json.dumps({"code":"PGRST202","message":"Could not find the function"})); return True
        if STATE["fail"]: route.fulfill(status=503,headers=CORS,body=json.dumps({"message":"upstream"})); return True
        if "make" in url:
            key="make:"+q; rows=[{"make":k,"make_norm":norm(k)} for k in CAT if not q or norm(k).replace(' ','').startswith(q)]
        else:
            mk=[k for k in CAT if norm(k)==norm(b.get("p_make",""))]; y=b.get("p_year") or 0
            key="model:"+(mk[0] if mk else "")+":"+q
            rows=[{"model":m,"model_norm":norm(m)} for m,yf in (CAT[mk[0]] if mk else []) if (not q or norm(m).replace(' ','').startswith(q)) and (not y or y>=yf)]
        d=DEL.get(key,0)
        if d: time.sleep(d)
        route.fulfill(status=200,headers=CORS,body=json.dumps(rows)); return True
    if "/rpc/ride_classify_car" in url:
        b=json.loads(req.post_data or "{}"); lst=any(norm(b.get("p_make",""))==norm(k) and any(norm(b.get("p_model",""))==norm(m) for m,_ in v) for k,v in CAT.items())
        route.fulfill(status=200,headers=CORS,body=json.dumps([{"cls":"regular","lux_eligible":False,"listed":lst,"seats":5}])); return True
    if "/rest/v1/ride_vehicles" in url:
        if req.method=="GET" and "driving_since" not in url:
            if SAVED[0]:
                route.fulfill(status=200,headers=CORS,body=json.dumps(SAVED[0] if "pgrst.object" in req.headers.get("accept","") else [SAVED[0]])); return True
            route.fulfill(status=200,headers=CORS,body="null" if "pgrst.object" in req.headers.get("accept","") else "[]"); return True
        if req.method in("POST","PATCH","PUT"):
            t_pick.STATE["saves"].append((url.split('/v1/')[1][:40],req.post_data)); body=json.loads(req.post_data or "{}"); body=body[0] if isinstance(body,list) else body
            row={"id":"v1","verified_at":None,"service_type":"private","operation_card":"","vehicle_class":"regular","is_luxury":False,**{k:body.get(k) for k in("year","make","model","colour","plate")}}
            route.fulfill(status=200,headers=CORS,body=json.dumps(row)); return True
    return False
HOOK[0]=hook
def saves(): return [json.loads(p) for _,p in STATE["saves"]]
def last(): 
    s=saves(); x=s[-1] if s else None; x=x[0] if isinstance(x,list) else x; return (x.get("make"),x.get("model"),x.get("year")) if x else None
def fillrest(pg,yr="2020"):
    pg.fill("#ride-year",yr); pg.fill("#ride-colour","Gray"); pg.fill("#ride-plate","DEMO01")
def pickmake(pg,txt,name):
    mk=pg.locator("#ride-make"); mk.click(); mk.fill(""); mk.type(txt,delay=25); pg.wait_for_timeout(700); pg.locator("[role=option]",has_text=name).first.click(); pg.wait_for_timeout(500)
def pickmodel(pg,txt,name):
    md=pg.locator("#ride-model"); md.click(); md.fill(""); md.type(txt,delay=25); pg.wait_for_timeout(700); pg.locator("[role=option]",has_text=re.compile("^"+name+"$")).first.click(); pg.wait_for_timeout(500)
def save(pg,w=1500): pg.get_by_role("button",name=re.compile("Save car|Guardar carro")).dispatch_event("click"); pg.wait_for_timeout(w)
def reset(): STATE.update({"delay":{},"fail":None,"missing":False,"calls":[],"saves":[]}); DEL.clear()
def b1(pg,base_,errs,log,lang):
    go(pg,base_,"/rides/vehicle",3500); reset(); SAVED[0]=None
    # A: year excludes stored model -> Save must not write
    fillrest(pg,"2020"); pickmake(pg,"bmw","BMW"); pickmodel(pg,"330e","330e")
    pg.fill("#ride-year","2010"); pg.wait_for_timeout(900); STATE["saves"].clear(); save(pg)
    ok("A year excludes 330e: zero writes",not STATE["saves"],str(last()))
    pg.fill("#ride-year","2020"); pg.wait_for_timeout(900); save(pg)
    ok("A year back: 330e saves once, BMW/330e/2020",len(STATE["saves"])==1 and last()==("BMW","330e",2020),str(last()))
    # B: BMW/Corolla
    go(pg,base_,"/rides/vehicle",3000); reset(); fillrest(pg,"2020"); pickmake(pg,"toy","Toyota"); pickmodel(pg,"coro","Corolla")
    pickmake(pg,"bm","BMW"); save(pg)
    ok("B BMW/Corolla zero writes",not STATE["saves"],str(last()))
    ok("B model not Corolla",pg.locator("#ride-model").input_value()!="Corolla",pg.locator("#ride-model").input_value())
    # same make retains model
    pickmake(pg,"toy","Toyota"); pickmodel(pg,"coro","Corolla"); pickmake(pg,"toy","Toyota"); pg.wait_for_timeout(900)
    ok("B same make retains Corolla",pg.locator("#ride-model").input_value()=="Corolla")
    STATE["saves"].clear(); save(pg); ok("B same make saves Toyota/Corolla",last()==("Toyota","Corolla",2020),str(last()))
    # C: stale Lexus model reply must not disturb newer BMW/330e
    go(pg,base_,"/rides/vehicle",3000); reset(); fillrest(pg,"2020"); DEL["model:Lexus:t"]=2.0
    pickmake(pg,"lex","Lexus"); md=pg.locator("#ride-model"); md.click(); md.type("t",delay=20); pg.wait_for_timeout(400)
    pickmake(pg,"bm","BMW"); pickmodel(pg,"330e","330e"); pg.wait_for_timeout(2600); save(pg)
    ok("C late Lexus reply: BMW/330e saved",last()==("BMW","330e",2020),str(last()))
    # D: old Lexus option not tappable while BMW query held
    go(pg,base_,"/rides/vehicle",3000); reset(); DEL["make:b"]=2.0
    mk=pg.locator("#ride-make"); mk.click(); mk.type("lex",delay=20); pg.wait_for_timeout(700)
    ok("D Lexus listed first",any("Lexus"==o for o in opts(pg)),str(opts(pg)))
    mk.fill(""); mk.type("b",delay=20); pg.wait_for_timeout(500)
    ok("D no stale Lexus option while loading",not any("Lexus"==o for o in opts(pg)),str(opts(pg)))
    mk.press("ArrowDown"); mk.press("Enter"); pg.wait_for_timeout(300); ok("D keyboard cannot pick stale",mk.input_value()!="Lexus",mk.input_value())
    ok("no page errors",not errs,str(errs[:2]))
def b2(pg,base_,errs,log,lang):
    go(pg,base_,"/rides/vehicle",3500); reset(); SAVED[0]=None
    fillrest(pg); pickmake(pg,"toy","Toyota"); md=pg.locator("#ride-model"); md.click(); md.fill("Synthetic Unlisted Runner"); pg.wait_for_timeout(500); md.press("Escape"); md.press("Tab")
    STATE["fail"]=True; STATE["saves"].clear(); save(pg)
    ok("503: zero writes",not STATE["saves"],str(last()))
    ok("503: typed draft kept",md.input_value()=="Synthetic Unlisted Runner")
    ok("503: Retry exposed",pg.locator("[data-ow=ride-pick-retry]").count()==1)
    STATE["fail"]=False; pg.locator("[data-ow=ride-pick-retry]").dispatch_event("click"); pg.wait_for_timeout(1200)
    ok("retry after recovery: still zero writes (no match, not chosen)",not STATE["saves"],str(last()))
    ok("retry: asks to pick/Not listed",pg.get_by_text(re.compile("Pick the model from the list|Elija el modelo")).count()>0)
    md.click(); pg.wait_for_timeout(600); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(400); save(pg)
    ok("explicit Not listed saves once",len(STATE["saves"])==1 and last()==("Toyota","Synthetic Unlisted Runner",2020),str(last()))
    # missing RPC without explicit choice
    go(pg,base_,"/rides/vehicle",3000); reset(); STATE["missing"]=True; fillrest(pg); mk=pg.locator("#ride-make"); mk.click(); mk.type("Toyota",delay=15); pg.wait_for_timeout(700); mk.press("Escape"); mk.press("Tab")
    save(pg); ok("missing RPC implicit: zero writes",not STATE["saves"],str(last()))
    ok("missing RPC implicit: Not listed guidance",pg.get_by_text(NL).count()>0)
    mk.click(); pg.wait_for_timeout(500); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(300)
    md=pg.locator("#ride-model"); md.click(); md.type("Foo",delay=15); pg.wait_for_timeout(600); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(300); save(pg)
    ok("missing RPC explicit Not listed saves",len(STATE["saves"])==1 and last()==("Toyota","Foo",2020),str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def b3(pg,base_,errs,log,lang):
    reset(); SAVED[0]={"id":"v1","year":2020,"make":"Toyota","model":"Synthetic Unlisted Runner","colour":"Gray","plate":"DEMO01","verified_at":None,"service_type":"private","operation_card":"","vehicle_class":"regular","suggested_class":"regular","is_luxury":False}
    go(pg,base_,"/rides/vehicle",4500)
    ok("saved Make shown",pg.locator("#ride-make").input_value()=="Toyota")
    ok("saved model shown",pg.locator("#ride-model").input_value()=="Synthetic Unlisted Runner")
    ok("unlisted guidance note",pg.get_by_text(re.compile("We do not have this model yet|Aún no tenemos este modelo")).count()>0)
    ok("model acknowledgement",pg.locator("#ride-model-msg").inner_text().startswith(("Not listed","No aparece")),pg.locator("#ride-model-msg").inner_text())
    ok("class Regular shown",pg.locator("[data-ow=ride-car-class-auto]").inner_text().strip().lower() in("regular","estándar","estandar","regular 5 seats","estándar 5 asientos") or "egular" in pg.locator("[data-ow=ride-car-class-auto]").inner_text() or "ándar" in pg.locator("[data-ow=ride-car-class-auto]").inner_text(),pg.locator("[data-ow=ride-car-class-auto]").inner_text())
    STATE["saves"].clear(); save(pg); ok("saved tuple re-saves unchanged",len(STATE["saves"])==1 and last()==("Toyota","Synthetic Unlisted Runner",2020),str(last()))
    SAVED[0]=None
    ok("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    which=sys.argv[1]; lang=sys.argv[2] if len(sys.argv)>2 else "en"; dark=len(sys.argv)>3 and sys.argv[3]=="dark"; w=int(sys.argv[4]) if len(sys.argv)>4 else 390
    fn={"b1":b1,"b2":b2,"b3":b3}[which]
    res,errs=run(fn,lang=lang,dark=dark,w=w)
    bad=[r for r in R if not r[1]]; print("TOTAL",len(R),"FAILED",len(bad)); sys.exit(1 if bad else 0)
