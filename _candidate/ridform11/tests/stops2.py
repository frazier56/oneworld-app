import sys,re
sys.path.insert(0,'/tmp/rf11/tests11')
import t11,stops
from stops import *
def resolve(pg,idx):
    pg.evaluate("(i)=>{const p=window.__pend[i];p.res({routes:[{legs:p.legs}]})}",idx)
def case2(pg,base,errs,log,lang):
    setup(pg,base)
    pick(pg,"Pickup","Pobl","El Poblado"); pick(pg,"Drop-off","Aero","Aeropuerto JMC"); pg.wait_for_timeout(1500)
    p0=price(pg)
    # --- stale late response
    pg.evaluate("window.__dirMode='manual';window.__pend=[]")
    addstop(pg,1,"Lau","Laureles"); addstop(pg,2,"Env","Envigado Centro"); pg.wait_for_timeout(800)
    n_a=pg.evaluate("window.__pend.length"); wps=pg.evaluate("window.__pend.map(p=>p.wp)")
    ck("hold: requests pending",n_a>=1,str(wps))
    iA=len(wps)-1  # latest request = 2 stops
    rm(pg,0); pg.wait_for_timeout(500)
    wps2=pg.evaluate("window.__pend.map(p=>p.wp)"); iB=len(wps2)-1
    ck("remove stop issues a new request for 1 stop",wps2[iB]==1,str(wps2))
    resolve(pg,iB); pg.wait_for_timeout(800); pB=price(pg)
    # now late response for old 2-stop list
    for i in range(len(wps2)-1): resolve(pg,i)
    pg.wait_for_timeout(1000); pAfter=price(pg)
    ck("late old response does not overwrite newer price",pAfter==pB and re.search(r"\d",pB) is not None,pB+" -> "+pAfter)
    v=vals(pg); ck("locations intact after late response",v["st"]==["Envigado Centro, Envigado, Colombia"] and v["pu"] and v["dr"],str(v))
    # --- failed route call never wipes entered locations
    pg.evaluate("window.__dirMode='fail';window.__pend=[]")
    addstop(pg,2,"Bel","Belen Rosales"); pg.wait_for_timeout(2500)
    v=vals(pg); ck("failed route: all locations kept",len(v["st"])==2 and v["pu"] and v["dr"],str(v)+" price="+price(pg))
    pg.evaluate("window.__dirMode='ok'")
    rm(pg,0); pg.wait_for_timeout(2500); ck("after failure, remove then recompute",re.search(r"\d",price(pg)) is not None,price(pg)+str(vals(pg)))
    # --- rapid edits: add/remove quickly
    for _ in range(3):
        pg.get_by_text("Add a stop").first.click(); pg.wait_for_timeout(50)
        pg.locator("button[aria-label='Remove stop']").last.click(); pg.wait_for_timeout(50)
    pg.wait_for_timeout(2000); v=vals(pg); ck("rapid add/remove: filled stop kept",v["st"]==["Belen Rosales, Medellin, Colombia"],str(v)+price(pg))
    # remove the only stop leaves price == base
    rm(pg,0); ck("back to base price",price(pg)==p0,price(pg)+" vs "+p0)
    pg.screenshot(path="/tmp/rf11/shots/stops2_%s.png"%OUT[0])
if __name__=="__main__":
    import os; stops.OUT[0]=sys.argv[1]; os.makedirs("/tmp/rf11/shots",exist_ok=True)
    res,errs=t11.run(case2,"en",False,390)
    print("pageerrors",errs); print("FAILS:",[n for n,o,d in stops.R if not o])
