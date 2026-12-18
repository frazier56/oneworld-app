import sys,os,json,re,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('ROOT','/tmp/mp_pick')
import base
from base import run,HOOK,CORS,go
CAT={"Lexus":["CT","ES","GX","IS","LC","LS","LX","NX","RC","RX","RZ","TX","TX 350","UX"],"Alfa Romeo":["Giulia","Stelvio","Tonale"],"Aston Martin":["DB11","DBX","Vantage"],"Audi":["A3","A4","Q5"],
 "BMW":["330i","330e","330d","330ci","M2","M3","M5","M6","M7","M8","X5"],"Toyota":["Corolla","Camry","Hilux"]}
def norm(s): return re.sub(r'[^a-z0-9]+',' ',s.lower()).strip()
STATE={"delay":{},"fail":None,"missing":False,"calls":[],"saves":[]}
def hook(route,req,log):
    url=req.url
    if "/rpc/ride_car_make_search" in url or "/rpc/ride_car_model_search" in url:
        body=json.loads(req.post_data or "{}"); STATE["calls"].append((url.split('/rpc/')[1],body))
        q=norm(body.get("p_q","")); 
        if STATE["missing"]:
            route.fulfill(status=404,headers=CORS,body=json.dumps({"code":"PGRST202","message":"Could not find the function public.ride_car_make_search"})); return True
        if STATE["fail"]:
            route.fulfill(status=503,headers=CORS,body=json.dumps({"message":"upstream"})); return True
        if "make" in url:
            rows=[{"make":k,"make_norm":norm(k),"models":len(v)} for k,v in CAT.items() if not q or norm(k).startswith(q) or any(w.startswith(q) for w in norm(k).split())]
        else:
            mk=[k for k in CAT if norm(k)==norm(body.get("p_make",""))]
            rows=[{"model":m,"model_norm":norm(m)} for m in (CAT[mk[0]] if mk else []) if not q or norm(m).replace(' ','').startswith(q.replace(' ',''))]
        d=STATE["delay"].get(q,0)
        if d: time.sleep(d)
        route.fulfill(status=200,headers=CORS,body=json.dumps(rows)); return True
    if req.method in("POST","PATCH","PUT") and ("ride_vehicles" in url or "ride_driver_extras_save" in url or "ride_vehicle_checks" in url):
        STATE["saves"].append((url.split('/v1/')[1][:40],req.post_data)); 
    return False
HOOK[0]=hook
R=[]
def ok(n,c,x=""): R.append((n,bool(c),x)); print(("PASS " if c else "FAIL ")+n,x)
NL=re.compile("Not listed|No aparece")
def opts(pg): return [o.inner_text().split("\n")[0] for o in pg.locator("[role=option]").all()]
def scen(pg,base_,errs,log,lang):
    go(pg,base_,"/rides/vehicle",3500)
    mk=pg.locator("#ride-make"); md=pg.locator("#ride-model")
    ok("renders combobox",mk.count()==1 and mk.get_attribute("role")=="combobox", pg.url)
    if mk.count()!=1: pg.screenshot(path="/tmp/mp_work/tests/fail_render.png"); return
    ok("model disabled before make",md.is_disabled())
    mk.click(); mk.fill(""); mk.type("LEX",delay=40); pg.wait_for_timeout(700)
    ok("LEX -> Lexus",opts(pg)[:1]==["Lexus"],str(opts(pg)))
    ok("aria-expanded true",mk.get_attribute("aria-expanded")=="true")
    mk.fill(""); mk.type("A",delay=40); pg.wait_for_timeout(700)
    ok("A -> Alfa/Aston/Audi",set(opts(pg)[:3])=={"Alfa Romeo","Aston Martin","Audi"},str(opts(pg)))
    ok("Not listed offered",any(NL.search(o) for o in opts(pg)))
    mk.fill(""); mk.type("lex",delay=30); pg.wait_for_timeout(600)
    mk.press("ArrowDown"); pg.wait_for_timeout(100)
    ad=mk.get_attribute("aria-activedescendant"); ok("activedescendant set",bool(ad),str(ad))
    mk.press("Enter"); pg.wait_for_timeout(500)
    ok("Enter picks Lexus",mk.input_value()=="Lexus",mk.input_value())
    ok("list closed",pg.locator("[role=listbox]").count()==0)
    ok("model enabled after make",not md.is_disabled())
    md.click(); md.type("t",delay=30); pg.wait_for_timeout(700)
    ok("model limited to Lexus",all(o in CAT["Lexus"] or NL.search(o) for o in opts(pg)) and "TX" in opts(pg),str(opts(pg)))
    pg.locator("[role=option]",has_text="TX").first.click(); pg.wait_for_timeout(300)
    ok("model TX set",md.input_value()=="TX",md.input_value())
    # switch make -> BMW clears incompatible model
    mk.click(); mk.fill(""); mk.type("bm",delay=30); pg.wait_for_timeout(600); pg.locator("[role=option]",has_text="BMW").first.click(); pg.wait_for_timeout(1200)
    ok("BMW clears TX",md.input_value()=="",md.input_value())
    md.click(); md.fill(""); md.type("330",delay=30); pg.wait_for_timeout(700)
    ok("330 -> BMW 330 variants",set(opts(pg)[:4])=={"330i","330e","330d","330ci"},str(opts(pg)))
    md.fill(""); md.type("m",delay=30); pg.wait_for_timeout(700)
    ok("M -> M2..M8",{"M2","M3","M5","M6","M7","M8"}<=set(opts(pg)),str(opts(pg)))
    md.press("Escape"); pg.wait_for_timeout(200); ok("Escape closes",pg.locator("[role=listbox]").count()==0)
    # double tap
    md.click(); md.fill(""); md.type("m",delay=30); pg.wait_for_timeout(700)
    o=pg.locator("[role=option]",has_text="M5").first; o.dblclick(); pg.wait_for_timeout(400)
    ok("double tap picks once",md.input_value()=="M5",md.input_value())
    # stale response: slow 'l', fast 'lex'
    STATE["delay"]={"l":1.5}; mk.click(); mk.fill(""); mk.type("l",delay=10); pg.wait_for_timeout(250); mk.type("ex",delay=10); pg.wait_for_timeout(2600)
    ok("stale response ignored",opts(pg)[:1]==["Lexus"] and "Land" not in " ".join(opts(pg)),str(opts(pg)))
    STATE["delay"]={}
    # failed list keeps typed value
    STATE["fail"]=True; mk.fill(""); mk.type("toy",delay=20); pg.wait_for_timeout(900)
    ok("failed list keeps text",mk.input_value()=="toy")
    ok("error + retry shown",pg.get_by_text(re.compile("Could not load the list|No se pudo cargar")).count()>0)
    ok("Not listed still offered on failure",any(NL.search(o) for o in opts(pg)))
    STATE["fail"]=False; pg.get_by_role("button",name=re.compile("Try again|Reintentar")).click(); pg.wait_for_timeout(800)
    ok("retry recovers",opts(pg)[:1]==["Toyota"],str(opts(pg)))
    mk.press("Escape")
    # unknown make not accepted; Save blocked
    mk.fill("Zzcar"); mk.press("Tab"); pg.wait_for_timeout(500)
    ok("unknown make shows need message",pg.locator("#ride-make-msg").inner_text().startswith(("Pick from the list","Elija de la lista")),pg.locator("#ride-make-msg").inner_text())
    ok("model disabled again",md.is_disabled())
    pg.fill("#ride-year","2025"); pg.fill("#ride-colour","Gray"); pg.fill("#ride-plate","DEMO01")
    # model for unlisted path
    STATE["saves"].clear()
    pg.get_by_role("button",name=re.compile("Save car|Guardar")).click(); pg.wait_for_timeout(1200)
    ok("save blocked on unknown make",pg.get_by_text(re.compile("Pick the make from the list|Elija la marca")).count()>0 or pg.get_by_text(re.compile("Fill in every field|Complete todos")).count()>0)
    ok("nothing saved while blocked",not STATE["saves"],str(STATE["saves"]))
    # Not listed path
    mk.click(); mk.fill("Zzcar"); pg.wait_for_timeout(500); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(400)
    ok("Not listed accepted w/ label",pg.locator("#ride-make-msg").inner_text().startswith(("Not listed","No aparece")),pg.locator("#ride-make-msg").inner_text())
    ok("model enabled for unlisted make",not md.is_disabled())
    md.click(); md.fill("Foo"); pg.wait_for_timeout(500); ok("model offers Not listed only",all(NL.search(o) for o in opts(pg)) and len(opts(pg))==1,str(opts(pg)))
    pg.locator("[role=option]").first.click(); pg.wait_for_timeout(300)
    # overflow checks
    sw=pg.evaluate("document.documentElement.scrollWidth"); iw=pg.evaluate("window.innerWidth"); ok("no horizontal overflow",sw<=iw,"%s/%s"%(sw,iw))
    pg.screenshot(path="/tmp/mp_work/tests/s_%s_%d.png"%(lang,iw))
    ok("no page errors",not errs,str(errs[:2]))
def degrade(pg,base_,errs,log,lang):
    STATE["missing"]=True; go(pg,base_,"/rides/vehicle",3500)
    mk=pg.locator("#ride-make"); mk.click(); mk.type("Lexus",delay=20); pg.wait_for_timeout(900)
    ok("missing RPC: clear message",pg.get_by_text(re.compile("list is not available right now|lista no está disponible")).count()>0)
    ok("missing RPC: text kept",mk.input_value()=="Lexus")
    pg.fill("#ride-year","2025"); pg.fill("#ride-colour","Gray"); pg.fill("#ride-plate","DEMO01")
    mk.click(); pg.wait_for_timeout(500); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(300)
    md=pg.locator("#ride-model"); md.click(); md.type("TX",delay=20); pg.wait_for_timeout(600); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(300)
    STATE["saves"].clear(); pg.get_by_role("button",name=re.compile("Save car|Guardar")).click(); pg.wait_for_timeout(1500)
    ok("degraded save attempted (no block)",len(STATE["saves"])>0 or pg.get_by_text("Pick the").count()==0,str(len(STATE["saves"])))
    STATE["missing"]=False
if __name__=="__main__":
    which=sys.argv[1] if len(sys.argv)>1 else "main"
    lang=sys.argv[2] if len(sys.argv)>2 else "en"; dark=len(sys.argv)>3 and sys.argv[3]=="dark"; w=int(sys.argv[4]) if len(sys.argv)>4 else 390
    fn=scen if which=="main" else degrade
    res,errs=run(fn,lang=lang,dark=dark,w=w)
    bad=[r for r in R if not r[1]]
    print("TOTAL",len(R),"FAILED",len(bad)); sys.exit(1 if bad else 0)
