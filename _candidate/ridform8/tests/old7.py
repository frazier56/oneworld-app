import sys,re;sys.path.insert(0,'.')
from t7 import *
def case(pg,base,errs,log,lang):
    go(pg,base,"/rides/request?to="+D1)
    pick(pg,"Pickup","Pobl","El Poblado");pick(pg,"Drop-off","Aero","Aeropuerto JMC");pg.wait_for_timeout(2500)
    t=pg.inner_text("body");print("OLD suggested line:",re.findall(r"Suggested for this route[^\n]*",t),"| price-pending:",vis(pg,"[data-ow=ride-price-pending]"))
    return 0
run(case)
