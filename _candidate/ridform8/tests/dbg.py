import sys,json,time
sys.path.insert(0,'.')
exec(open('run8b.py').read().split("for lang,dark,w in")[0])
def case(pg,base,errs,log,lang):
    go(pg,base,"/rides/request?to="+D1,2500)
    print("SS:",pg.evaluate("Object.keys(sessionStorage)"))
    print(pg.inner_text("body")[:600])
    print(pg.evaluate("[location.href, new Date().toISOString()]"))
run(case,"en",False,390,initfor(variant()))
