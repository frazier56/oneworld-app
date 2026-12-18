import sys,os,json,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import t_pick2
from t_pick2 import *
def draft(pg,base_,o):
    go(pg,base_,"/rides/vehicle",1500); pg.evaluate("d=>sessionStorage.setItem('ow-ride-car-draft',JSON.stringify(d))",o); go(pg,base_,"/rides/vehicle",3500)
def e1(pg,base_,errs,log,lang):
    go(pg,base_,"/rides/vehicle",3500); reset(); SAVED[0]=None
    fillrest(pg,"2020"); pickmake(pg,"bmw","BMW")
    md=pg.locator("#ride-model"); md.click(); md.fill(""); md.type("330e",delay=25); pg.wait_for_timeout(1500)
    ok("exact typed 330e, popup open",pg.locator("[role=listbox]").count()>0)
    md.press("Enter"); pg.wait_for_timeout(1200)
    ok("Enter in open popup over accepted exact: zero writes",not STATE["saves"],str(last()))
    ok("popup closed after picker action",pg.locator("[role=listbox]").count()==0)
    md.press("Enter"); pg.wait_for_timeout(1500)
    ok("Enter with popup closed submits once with validated tuple",len(STATE["saves"])==1 and last()==("BMW","330e",2020),str(last()))
    # active option + Enter
    reset(); go(pg,base_,"/rides/vehicle",3000); fillrest(pg,"2020"); pickmake(pg,"bmw","BMW")
    md=pg.locator("#ride-model"); md.click(); md.fill(""); md.type("330",delay=25); pg.wait_for_timeout(900); md.press("ArrowDown"); md.press("ArrowDown"); md.press("Enter"); pg.wait_for_timeout(1000)
    ok("Enter on active option: zero writes",not STATE["saves"],str(last()))
    ok("active option applied to model field",md.input_value() in("330i","330e","330d","330ci"),md.input_value())
    # no eligible option
    reset(); md.click(); md.fill(""); md.type("zzzq",delay=25); pg.wait_for_timeout(900); md.press("Enter"); pg.wait_for_timeout(900)
    ok("Enter with no eligible option: zero writes",not STATE["saves"],str(last()))
    ok("popup stays open with no eligible option",pg.locator("[role=listbox]").count()>0)
    # make field too
    reset(); mk=pg.locator("#ride-make"); mk.click(); mk.fill(""); mk.type("toyota",delay=25); pg.wait_for_timeout(1200); mk.press("Enter"); pg.wait_for_timeout(900)
    ok("Enter in open Make popup over exact Toyota: zero writes",not STATE["saves"],str(last()))
    ok("no page errors",not errs,str(errs[:2]))
def e2(pg,base_,errs,log,lang):
    reset(); SAVED[0]=None
    draft(pg,base_,{"year":"2020","make":"Zzz Make","model":"Zzz Model","colour":"Gray","plate":"DEMO01"})
    mk=pg.locator("#ride-make"); md=pg.locator("#ride-model")
    ok("restored raw Make and Model visible",mk.input_value()=="Zzz Make" and md.input_value()=="Zzz Model",mk.input_value()+"|"+md.input_value())
    mk.click(); pg.wait_for_timeout(800); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(700)
    ok("same Make confirmed: raw Model kept",md.input_value()=="Zzz Model",md.input_value())
    ok("Make marked Not listed",pg.locator("#ride-make-msg").inner_text().startswith(("Not listed","No aparece")),pg.locator("#ride-make-msg").inner_text())
    ok("Model NOT implicitly accepted",not pg.locator("#ride-model-msg").inner_text().startswith(("Not listed","No aparece")),pg.locator("#ride-model-msg").inner_text())
    STATE["saves"].clear(); save(pg); ok("Save blocked before model choice: zero writes",not STATE["saves"],str(last()))
    md.click(); pg.wait_for_timeout(600); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(400); save(pg)
    ok("explicit Not listed model then Save: one write",len(STATE["saves"])==1 and last()==("Zzz Make","Zzz Model",2020),str(last()))
    # true make change among unlisted
    reset(); draft(pg,base_,{"year":"2020","make":"Zzz Make","model":"Zzz Model","colour":"Gray","plate":"DEMO01"})
    mk=pg.locator("#ride-make"); md=pg.locator("#ride-model"); mk.click(); mk.fill(""); mk.type("Qqq Make",delay=20); pg.wait_for_timeout(800); pg.locator("[role=option]",has_text=NL).first.click(); pg.wait_for_timeout(600)
    ok("true unlisted Make change clears stale Model, nothing accepted",md.input_value()=="" ,md.input_value())
    ok("no page errors",not errs,str(errs[:2]))
def e3(pg,base_,errs,log,lang):
    reset(); SAVED[0]=None
    draft(pg,base_,{"year":"2020","make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01"})
    mk=pg.locator("#ride-make"); md=pg.locator("#ride-model"); pg.wait_for_timeout(1200)
    ok("restored Toyota/Corolla visible",mk.input_value()=="Toyota" and md.input_value()=="Corolla")
    pickmake(pg,"lex","Lexus"); pg.wait_for_timeout(1500)
    ok("restored incompatible Corolla cleared once Lexus/Corolla lookup confirms no match",md.input_value()=="",md.input_value())
    STATE["saves"].clear(); save(pg); ok("no write while model empty",not STATE["saves"],str(last()))
    # compatible keeps
    reset(); draft(pg,base_,{"year":"2020","make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01"}); pg.wait_for_timeout(1200)
    pickmake(pg,"toy","Toyota"); pg.wait_for_timeout(1200)
    ok("same listed Make re-picked keeps Corolla",pg.locator("#ride-model").input_value()=="Corolla")
    # lookups failing: raw typed make change holds the model
    reset(); draft(pg,base_,{"year":"2020","make":"Toyota","model":"Corolla","colour":"Gray","plate":"DEMO01"}); pg.wait_for_timeout(1200)
    STATE["fail"]=503; mk=pg.locator("#ride-make"); mk.click(); mk.fill(""); mk.type("Lexus",delay=20); pg.wait_for_timeout(1200); mk.press("Escape")
    ok("transport failure holds the model draft",pg.locator("#ride-model").input_value()=="Corolla",pg.locator("#ride-model").input_value())
    ok("no page errors",not errs,str(errs[:2]))
def e4(pg,base_,errs,log,lang):
    t_pick2.CAT["Lexus"]=[("TX",1980)]+[("Z%02d"%i,1980) for i in range(20)]
    reset(); SAVED[0]=None; go(pg,base_,"/rides/vehicle",3500); fillrest(pg,"2020"); pickmake(pg,"lex","Lexus")
    md=pg.locator("#ride-model"); md.click(); md.fill(""); pg.wait_for_timeout(900); md.press("End"); pg.wait_for_timeout(500)
    r=pg.evaluate("()=>{const L=document.querySelector('[role=listbox]'),a=L&&L.querySelector('[aria-selected=true]');if(!L||!a)return null;const lr=L.getBoundingClientRect(),ar=a.getBoundingClientRect();return{top:ar.top-lr.top,bot:lr.bottom-ar.bottom,st:L.scrollTop,txt:a.innerText}}")
    ok("End scrolls active last row into view",r and r["top"]>=-1 and r["bot"]>=-1 and r["st"]>0 and r["txt"]=="Z19",str(r))
    md.press("Home"); pg.wait_for_timeout(300)
    r=pg.evaluate("()=>{const L=document.querySelector('[role=listbox]');return L.scrollTop}")
    ok("Home scrolls back to top",r==0,str(r))
    # same option double tap collapses, no write, no errors
    pickmodel(pg,"tx","TX"); ok("TX picked",md.input_value()=="TX")
    ok("no writes during picker use",not STATE["saves"])
    ok("no page errors",not errs,str(errs[:2]))
if __name__=="__main__":
    which=sys.argv[1]; lang=sys.argv[2] if len(sys.argv)>2 else "en"; dark=len(sys.argv)>3 and sys.argv[3]=="dark"; w=int(sys.argv[4]) if len(sys.argv)>4 else 390
    res,errs=run({"e1":e1,"e2":e2,"e3":e3,"e4":e4}[which],lang=lang,dark=dark,w=w)
    bad=[r for r in R if not r[1]]; print("TOTAL",len(R),"FAILED",len(bad)); sys.exit(1 if bad else 0)
