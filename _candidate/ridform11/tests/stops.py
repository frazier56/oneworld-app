import sys,json,re
sys.path.insert(0,'/tmp/rf11/tests11')
import t11
from t11 import *
R=[]
def ck(n,ok,d=""): R.append((n,bool(ok),d)); print(("PASS " if ok else "FAIL ")+n,d)
def price(pg):
    l=pg.locator("[data-ow=ride-price-suggested]"); return l.first.inner_text().strip().replace("\n"," ") if l.count() else "<none>"
def vals(pg):
    out={}
    for k,lab in [("pu","Pickup"),("dr","Drop-off")]:
        out[k]=pg.locator("input[aria-label='%s']"%lab).first.input_value()
    out["st"]=[pg.locator("input[aria-label='Stop %d']"%i).first.input_value() for i in range(1,5) if pg.locator("input[aria-label='Stop %d']"%i).count()]
    return out
def reset(pg):
    pg.evaluate("sessionStorage.clear();Object.keys(localStorage).filter(k=>k.startsWith('ow_ride')).forEach(k=>localStorage.removeItem(k))")
def setup(pg,base):
    go(pg,base,"/rides/request?to="+D1,1500); reset(pg); go(pg,base,"/rides/request?to="+D1,1500)
def addstop(pg,n,text,sug):
    pg.get_by_text("Add a stop").first.click(); pg.wait_for_timeout(200)
    pick(pg,"Stop %d"%n,text,sug)
def rm(pg,i=0):
    pg.locator("button[aria-label='Remove stop']").nth(i).click(); pg.wait_for_timeout(1500)
def case(pg,base,errs,log,lang):
    setup(pg,base)
    pick(pg,"Pickup","Pobl","El Poblado"); pick(pg,"Drop-off","Aero","Aeropuerto JMC"); pg.wait_for_timeout(1500)
    p0=price(pg); ck("base price shown",re.search(r"\d",p0) is not None,p0)
    addstop(pg,1,"Lau","Laureles"); addstop(pg,2,"Env","Envigado Centro"); pg.wait_for_timeout(1500)
    p2=price(pg); ck("2 stops priced",re.search(r"\d",p2) is not None,p2); print(vals(pg))
    rm(pg,0); v=vals(pg); p1=price(pg)
    ck("remove stop1: remaining stop kept (Envigado), pickup/drop kept",v["st"]==["Envigado Centro, Envigado, Colombia"] and v["pu"] and v["dr"],str(v))
    ck("remove stop1: price returns",re.search(r"\d",p1) is not None,p1)
    rm(pg,0); v=vals(pg); pz=price(pg)
    ck("remove last stop: price back to base",pz==p0,pz+" vs "+p0+str(v))
    addstop(pg,1,"Lau","Laureles"); pg.wait_for_timeout(1500); ck("re-add stop prices",re.search(r"\d",price(pg)) is not None and price(pg)!=p0,price(pg))
    # clear then refill drop-off
    pg.locator("input[aria-label='Drop-off']").first.fill(""); pg.wait_for_timeout(500); pe=price(pg)
    pick(pg,"Drop-off","Aero","Aeropuerto JMC"); pg.wait_for_timeout(1500)
    ck("refill drop-off prices again",re.search(r"\d",price(pg)) is not None,price(pg)+" after empty:"+pe)
    # 3 stops remove the middle: stops shift guards
    addstop(pg,2,"Env","Envigado Centro"); addstop(pg,3,"Bel","Belen Rosales"); pg.wait_for_timeout(1500); pA=price(pg)
    rm(pg,1); v=vals(pg); pB=price(pg)
    ck("remove middle stop: Laureles+Belen kept",len(v["st"])==2 and v["st"][0].startswith("Laureles") and v["st"][1].startswith("Belen"),str(v))
    ck("remove middle: price numeric",re.search(r"\d",pB) is not None,pB)
    # late-selection race: slow geocode, select stop2 then remove stop1 before verify completes
    pg.evaluate("window.__geoDelay=1500")
    pg.get_by_text("Add a stop").first.click(); pg.wait_for_timeout(200)
    inp=pg.locator("input[aria-label='Stop 3']").first; inp.click(); inp.fill("Env"); pg.wait_for_timeout(900)
    pg.get_by_text("Envigado Centro").first.click(); pg.wait_for_timeout(100)
    rm_before=vals(pg); pg.locator("button[aria-label='Remove stop']").nth(0).click(); pg.wait_for_timeout(3500)
    pg.evaluate("window.__geoDelay=0"); v=vals(pg)
    ck("late selection lands on its own stop (Envigado kept, Belen kept)",v["st"]==["Belen Rosales, Medellin, Colombia","Envigado Centro, Envigado, Colombia"] and re.search(r"\d",price(pg)) is not None,str(rm_before)+" -> "+str(v))
    pg.screenshot(path="/tmp/rf11/shots/stops_%s.png"%OUT[0])
    return None
OUT=["x"]
if __name__=="__main__":
    import os; os.makedirs("/tmp/rf11/shots",exist_ok=True); OUT[0]=sys.argv[1] if len(sys.argv)>1 else "run"
    res,errs=t11.run(case,"en",False,390)
    print("pageerrors",errs); print("FAILS:",[n for n,o,d in R if not o])
