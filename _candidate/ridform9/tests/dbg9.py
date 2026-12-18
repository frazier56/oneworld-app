import sys,re
sys.path.insert(0,'.')
import t8
from t8 import *
import run8 as R8
from run8 import hook,setup
t8.HOOK[0]=hook
def c(pg,base,errs,log,lang):
    setup(pg,base,True)
    print(re.sub(r"\s+"," ",pg.inner_text("body"))[:900])
    print("ids",pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id).join(',')"))
    print("data-ow",pg.evaluate("[...new Set([...document.querySelectorAll('[data-ow]')].map(e=>e.dataset.ow))].join(',')"))
run(c,"en",False,390)
