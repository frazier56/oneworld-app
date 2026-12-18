import sys,json,time,re
sys.path.insert(0,'.')
import t8
from t8 import *
import run8 as R8
from run8 import hook,setup,send,CALLS,reset
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d,flush=True)
VER={"b":None}
def hook2(route,req,log):
    if "app-version.json" in req.url and VER["b"]:
        route.fulfill(status=200,headers=CORS,body=json.dumps({"buildId":VER["b"],"builtAt":"2026-12-19T02:00:00.000Z"})); return True
    return hook(route,req,log)
t8.HOOK[0]=hook2
def case_return(pg,base,errs,log,lang):
    en=lang=='en'; del CALLS[:]; del log[:]; R8.FAIL[0]=0
    setup(pg,base,en)
    # distinct return day
    rt=pg.locator("[data-ow=ride-return-toggle]"); ck("return toggle visible",rt.count()==1)
    rt.first.tap(); pg.wait_for_timeout(900)
    sm=pg.locator("[data-ow=ride-sameday-toggle]"); ck("same-day toggle visible",sm.count()==1)
    sm.first.tap(); pg.wait_for_timeout(900)
    ck("distinct day: return date + time fields visible",pg.locator("[data-ow=ride-return-fields]").count()==1)
    t=pg.inner_text("[data-ow=ride-return-fields]"); ck("distinct day: return date label present",re.search("Return pickup date|Fecha de recogida del regreso",t) is not None,t[:120])
    print(re.sub(r"\s+"," ",pg.inner_text("[data-ow=ride-return-fields]"))[:300])
    # driver-class picker round trip (after the return-day check)
    # driver-class picker round trip: change class, come back, route and notes kept
    tgl=pg.locator("[data-ow=ride-notes-toggle]").first
    if tgl.get_attribute("aria-expanded")!="true": tgl.tap(); pg.wait_for_timeout(250)
    pg.locator("textarea").first.fill("Round trip note"); tgl.tap(); pg.wait_for_timeout(250)
    ch=pg.locator("[data-ow=ride-drivers-change]"); ck("picker: change link present",ch.count()==1)
    ch.first.tap(); pg.wait_for_timeout(1500)
    ck("picker: left the form to the picker",pg.locator("[data-ow=ride-send]").count()==0,pg.url)
    pg.go_back(); pg.wait_for_timeout(2500); print("after back url",pg.url,"| inputs:",pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.value).filter(Boolean).join(' | ')"))
    d=pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.value).join(' | ')")+" "+pg.inner_text("body")
    ck("picker: back on the form with route kept",re.search("Poblado",d) is not None and re.search("Aeropuerto",d) is not None,d[:200])
    tgl=pg.locator("[data-ow=ride-notes-toggle]").first
    if tgl.count() and tgl.get_attribute("aria-expanded")!="true": tgl.tap(); pg.wait_for_timeout(250)
    ck("picker: note kept",pg.locator("textarea").count()>0 and pg.locator("textarea").first.input_value()=="Round trip note",pg.locator("textarea").first.input_value() if pg.locator("textarea").count() else "none")
    ck("no page errors",not errs,str(errs[:2]))
def case_feed(pg,base,errs,log,lang):
    # warm: same build -> refocus does nothing; cold: newer build -> refocus offers/auto-applies the update; no page errors either way
    VER["b"]="20261218400000-ridform10"
    pg.route("**/app-version.json*",lambda r,q:r.fulfill(status=200,headers=CORS,body=json.dumps({"buildId":VER["b"],"builtAt":"2026-12-19T02:00:00.000Z"})))
    go(pg,base,"/rides",2500); pg.evaluate("window.__w=1")
    for _ in range(2): pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1200)
    ck("warm refocus (same build): same page instance, no reload",pg.evaluate("window.__w")==1)
    ck("warm refocus: no update banner",re.search(r"new version is available|nueva versión",pg.inner_text("body"),re.I) is None)
    VER["b"]="20261218999999-newer"
    pg.evaluate("window.__w=2")
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(6000)
    try: w=pg.evaluate("window.__w")
    except Exception: w=None
    bt=pg.inner_text("body")
    ck("cold refocus (newer build): app reacts (reloaded or shows the update banner)",w!=2 or re.search(r"new version is available|nueva versión",bt,re.I) is not None,"w=%s banner=%s"%(w,re.search(r"new version is available|nueva versión",bt,re.I) is not None))
    ck("feed renders",len(pg.inner_text("body").strip())>20)
    ck("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    for lang,dark,w in [("en",False,390),("es",True,360)]:
        print("=====",lang,dark,w,flush=True)
        run(case_return,lang,dark,w); run(case_feed,lang,dark,w)
    bad=[r for r in R if not r[1]];print("TOTAL",len(R),"FAIL",len(bad))
