import os,sys,json
sys.path.insert(0,'.')
os.environ['ROOT']='/tmp/rf8/main'
import t8
from t8 import *
OUT={}
def case(pg,base,errs,log,lang):
    go(pg,base,"/rides/request?to="+D1,1500)
    pg.evaluate("sessionStorage.clear()")
    go(pg,base,"/rides/request?to="+D1,1500)
    pick(pg,"Pickup","Pobl","El Poblado");pick(pg,"Drop-off","Aero","Aeropuerto JMC");pg.wait_for_timeout(2500)
    pg.locator("textarea").first.fill("Gate B please") if pg.locator("textarea").count() else None
    pg.wait_for_timeout(800)
    OUT.update(pg.evaluate("Object.fromEntries(Object.entries(sessionStorage))"))
    print(json.dumps(OUT)[:1500])
run(case,"en",False,390)
json.dump(OUT,open('/tmp/rf8/olddraft.json','w'))
