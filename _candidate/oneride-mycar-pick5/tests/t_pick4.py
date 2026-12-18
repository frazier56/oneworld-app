import sys,os,json,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base,t_pick2,t_pick3
from t_pick2 import *
from t_pick3 import draft
from base import CORS
H={"on":False}; HELD=[]
_orig=t_pick2.hook
def hook4(route,req,log):
    if H["on"] and "/rpc/ride_car_model_search" in req.url:
        b=json.loads(req.post_data or "{}")
        if norm(b.get("p_make",""))=="lexus" and norm(b.get("p_q","")).replace(' ','')=="corolla":
            HELD.append(route); return True
    return _orig(route,req,log)
base.HOOK[0]=hook4
def release(code=200):
    while HELD:
        r=HELD.pop(0)
        if code==200: r.fulfill(status=200,headers=CORS,body="[]")
        else: r.fulfill(status=code,headers=CORS,body=json.dumps({"message":"upstream"}))
def setup(pg,base_):
    reset(); SAVED[0]=None; H["on"]=False; HELD.clear()
    draft(pg,base_,{"year":"2020","make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01"}); pg.wait_for_timeout(1200)
    ok("restored Toyota/Corolla visible",pg.locator("#ride-make").input_value()=="Toyota" and pg.locator("#ride-model").input_value()=="Corolla")
    H["on"]=True
def pend(pg):
    pickmake(pg,"lex","Lexus"); pg.wait_for_timeout(900)
    ok("Lexus/Corolla lookup is held",len(HELD)>=1,str(len(HELD)))
    ok("Corolla still shown while pending",pg.locator("#ride-model").input_value()=="Corolla")
def c1(pg,base_,errs,log,lang):
    setup(pg,base_); pend(pg); release(); pg.wait_for_timeout(900)
    ok("pending-clear: Corolla cleared",pg.locator("#ride-model").input_value()=="",pg.locator("#ride-model").input_value())
    ok("Make Lexus kept",pg.locator("#ride-make").input_value()=="Lexus")
    H["on"]=False; STATE["saves"].clear(); save(pg); ok("pending-clear: zero writes",not STATE["saves"],str(last()))
    pickmodel(pg,"tx","TX"); save(pg); ok("valid replacement saves once Lexus/TX/2020",len(STATE["saves"])==1 and last()==("Lexus","TX",2020),str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def c2(pg,base_,errs,log,lang):
    setup(pg,base_); pend(pg); pg.fill("#ride-colour","Blue"); pg.wait_for_timeout(300); release(); pg.wait_for_timeout(900)
    ok("pending-edit-colour: Corolla cleared",pg.locator("#ride-model").input_value()=="",pg.locator("#ride-model").input_value())
    ok("colour edit kept",pg.locator("#ride-colour").input_value()=="Blue")
    H["on"]=False; STATE["saves"].clear(); save(pg); ok("zero writes",not STATE["saves"],str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def c3(pg,base_,errs,log,lang):
    setup(pg,base_); pend(pg)
    mk=pg.locator("#ride-make"); mk.click(); pg.wait_for_timeout(700); pg.locator("[role=option]",has_text="Lexus").first.click(); pg.wait_for_timeout(500)
    release(); pg.wait_for_timeout(900)
    ok("pending-reselect: Corolla cleared",pg.locator("#ride-model").input_value()=="",pg.locator("#ride-model").input_value())
    H["on"]=False; STATE["saves"].clear(); save(pg); ok("zero writes",not STATE["saves"],str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def c4(pg,base_,errs,log,lang):
    setup(pg,base_); pend(pg); release(503); pg.wait_for_timeout(900)
    ok("503: Corolla draft preserved",pg.locator("#ride-model").input_value()=="Corolla")
    STATE["fail"]=503; H["on"]=False; STATE["saves"].clear(); save(pg)
    ok("503 save: zero writes",not STATE["saves"],str(last()))
    rt=pg.locator("[data-ow=ride-pick-retry]"); ok("retry button shown",rt.count()==1,str(rt.count()))
    STATE["fail"]=None; rt.click(); pg.wait_for_timeout(1500)
    ok("pending-retry-503: recovered 200-empty clears Corolla",pg.locator("#ride-model").input_value()=="",pg.locator("#ride-model").input_value())
    ok("zero writes after retry",not STATE["saves"],str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def c5(pg,base_,errs,log,lang):
    # control: same-make reconfirm keeps listed Corolla; late reply for an OLDER make must not touch newer BMW/330e
    setup(pg,base_); H["on"]=False
    pickmake(pg,"toy","Toyota"); pg.wait_for_timeout(1000)
    ok("same Make reconfirm keeps Corolla",pg.locator("#ride-model").input_value()=="Corolla")
    H["on"]=True; pickmake(pg,"lex","Lexus"); pg.wait_for_timeout(700)
    H["on"]=False; pickmake(pg,"bm","BMW"); pickmodel(pg,"330e","330e"); release(); pg.wait_for_timeout(900)
    ok("late Lexus reply leaves BMW/330e",pg.locator("#ride-make").input_value()=="BMW" and pg.locator("#ride-model").input_value()=="330e",pg.locator("#ride-model").input_value())
    STATE["saves"].clear(); save(pg); ok("BMW/330e saves once",len(STATE["saves"])==1 and last()==("BMW","330e",2020),str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def c6(pg,base_,errs,log,lang):
    # Lee 2:23am polish
    go(pg,base_,"/rides/vehicle",3500)
    ok("no 'Colour' anywhere on page","Colour" not in pg.inner_text("body"))
    howto=pg.locator("[data-ow=ride-car-howto]"); ok("instructions paragraph present",howto.count()==1)
    ys=pg.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect().top;return[q('[data-ow=ride-car-howto]'),q('#ride-year'),q('#ride-make'),q('#ride-model'),q('#ride-colour')]}")
    ok("order: instructions, year, make, model, colour",ys==sorted(ys) and len(set(ys))==5,str(ys))
    ok("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    which=sys.argv[1]; lang=sys.argv[2] if len(sys.argv)>2 else "en"; dark=len(sys.argv)>3 and sys.argv[3]=="dark"; w=int(sys.argv[4]) if len(sys.argv)>4 else 390
    res,errs=run({"c1":c1,"c2":c2,"c3":c3,"c4":c4,"c5":c5,"c6":c6}[which],lang=lang,dark=dark,w=w)
    bad=[r for r in R if not r[1]]; print("TOTAL",len(R),"FAILED",len(bad)); [print(r) for r in bad]; sys.exit(1 if bad else 0)
