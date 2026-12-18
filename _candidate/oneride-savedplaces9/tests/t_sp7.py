import os,sys,json,re,time
os.environ.setdefault('MAPSFILE','maps12.js')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base
from base import *
R_=[]
def ok(n,c,x=""):
    R_.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n+(" :: "+str(x) if (not c and x!="") else ""),flush=True)
def fresh(**k):
    d={"store":[],"get":"ok","post":"ok","del":"ok","gets":0,"posts":0,"dels":0,"urls":[]}; d.update(k); return d
ST=fresh()
def hook(route,req,log):
    u=req.url
    if "/rest/v1/ride_saved_places" in u:
        m=req.method; ST["urls"].append((m,u))
        if m=="GET":
            ST["gets"]+=1
            if ST["get"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            route.fulfill(status=200,headers=CORS,body=json.dumps(list(ST["store"]))); return True
        if m=="POST":
            ST["posts"]+=1
            if ST["post"]=="23505" and ST.get("c23505",0)==0:
                ST["c23505"]=1; route.fulfill(status=409,headers=CORS,body=json.dumps({"code":"23505","message":"duplicate key"})); return True
            if ST["post"]=="503": route.fulfill(status=503,headers=CORS,body="{}"); return True
            b=json.loads(req.post_data or "[]"); b=b if isinstance(b,list) else [b]
            for r in b: ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
            route.fulfill(status=201,headers=CORS,body="[]"); return True
        if m=="DELETE":
            ST["dels"]+=1
            if ST["del"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            mm=re.search(r"id=eq\.([0-9a-f-]+)",u)
            if mm: ST["store"]=[x for x in ST["store"] if x["id"]!=mm.group(1)]
            route.fulfill(status=204,headers=CORS,body=""); return True
        route.fulfill(status=200,headers=CORS,body="[]"); return True
    if "/rest/v1/ride_requests" in u and req.method=="GET":
        route.fulfill(status=200,headers=CORS,body="[]"); return True
    return False
base.HOOK[0]=hook
URL="/rides/request?to="+D1
def D(pg,n): return pg.locator("[data-ow=%s]"%n)
def L(lang): return dict(drop="Drop-off" if lang=="en" else "Destino",pick="Pickup" if lang=="en" else "Recogida")
def tag(lang,w,x=""): return "[%s/%d%s]"%(lang,w,x)
def dlg(pg): return pg.locator("[role=dialog]")
def dropval(pg,lang): return pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first.input_value()
def pickval(pg,lang): return pg.locator("input[aria-label='%s']"%L(lang)["pick"]).first.input_value()
def addvia(pg,btn,text):
    D(pg,btn).click(); pg.wait_for_timeout(700)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill(text); pg.wait_for_timeout(900)
def pickopt(pg,t): pg.locator("text=%s"%t).last.click(); pg.wait_for_timeout(900)
def sdev(pg): return pg.evaluate("""()=>{const o={};for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);if(/^ow_sp_(saved|del|sync|out)/.test(k))o[k]=1}return Object.keys(o)}""")
def kick(pg): pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
def ends(pg):
    dl=pg.evaluate("window.__dirLog||[]"); return [x for x in dl if isinstance(x.get("o"),list)]
def near(a,la,ln): return isinstance(a,list) and abs(a[0]-la)<1e-4 and abs(a[1]-ln)<1e-4
def title(pg,n): return D(pg,n).first.inner_text().replace("\n"," | ")

# 1 happy path + persistence + no device storage
def s1(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang); H="Casa" if lang=="es" else "Home"
    ST.update(fresh()); go(pg,b,URL,3000)
    ok("s1%s three chips present"%T,all(D(pg,x).count()==1 for x in("saved-home","saved-work","saved-open")),[D(pg,x).count() for x in("saved-home","saved-work","saved-open")])
    ok("s1%s third chip reads Save a place"%T,("Guardar un lugar" if lang=="es" else "Save a place") in title(pg,"saved-open"),title(pg,"saved-open"))
    ok("s1%s every chip >=44px high"%T,pg.evaluate("[...document.querySelectorAll('[data-ow=saved-row] button')].every(b=>b.getBoundingClientRect().height>=44)"))
    ok("s1%s GET filtered to the owner"%T,any("user_id=eq."+UID in u for m,u in ST["urls"] if m=="GET"),ST["urls"][:2])
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(800)
    ok("s1%s exactly one write, one home row"%T,ST["posts"]==1 and len(ST["store"])==1 and ST["store"][0]["kind"]=="home" and ST["store"][0]["user_id"]==UID,(ST["posts"],ST["store"]))
    ok("s1%s drop-off filled from Home"%T,dropval(pg,lang).startswith("Laureles"),dropval(pg,lang))
    ok("s1%s chip now shows Home + address"%T,H in title(pg,"saved-home") and "Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s1%s nothing stored on the device"%T,sdev(pg)==[],sdev(pg))
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("s1%s after reload Home comes from the server"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s1%s no page errors"%T,not errs,errs); return 1

# 2 load 503 (hostile) then recover
def s2(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang)
    ST.update(fresh(get="503")); go(pg,b,URL,3000)
    try: D(pg,"saved-row-retry").wait_for(timeout=15000)   # the client retries a 503 with backoff before it reports the error
    except Exception: pass
    ok("s2%s error row with Retry after failed read"%T,D(pg,"saved-row-error").count()==1 and D(pg,"saved-row-retry").count()==1)
    D(pg,"saved-home").click(); pg.wait_for_timeout(700)
    ok("s2%s tapping Home while unloaded opens no editor"%T,dlg(pg).count()==0,dlg(pg).count())
    D(pg,"saved-row-retry").click(); pg.wait_for_timeout(500)
    try: D(pg,"saved-row-retry").wait_for(timeout=15000)
    except Exception: pass
    ok("s2%s Retry on a failing server keeps the error"%T,D(pg,"saved-row-error").count()==1)
    ST["get"]="ok"; D(pg,"saved-row-retry").click(); pg.wait_for_timeout(1500)
    ok("s2%s Retry recovers, error gone"%T,D(pg,"saved-row-error").count()==0)
    D(pg,"saved-home").click(); pg.wait_for_timeout(800)
    ok("s2%s Home opens editor after recovery"%T,dlg(pg).count()==1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    ok("s2%s no page errors"%T,not errs,errs); return 1

# 3 failed read never wipes shown data
def s3(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    ST.update(fresh()); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(600)
    ST["get"]="503"; g0=ST["gets"]; kick(pg); pg.wait_for_timeout(1500)
    ok("s3%s a refresh really ran and failed"%T,ST["gets"]>g0,(g0,ST["gets"]))
    ok("s3%s Home still shown after failed refresh"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s3%s no error banner for a silent refresh failure"%T,D(pg,"saved-row-error").count()==0)
    D(pg,"saved-home").click(); pg.wait_for_timeout(700)
    ok("s3%s Home chip still usable (fills drop-off)"%T,dlg(pg).count()==0 and dropval(pg,lang).startswith("Laureles"),(dlg(pg).count(),dropval(pg,lang)))
    ok("s3%s no page errors"%T,not errs,errs); return 1

# 4 stale read arriving after a write
def s4(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    ST.update(fresh()); go(pg,b,URL,3000)
    pg.evaluate("window.__getDelay=2500"); kick(pg); pg.wait_for_timeout(300)   # read started with an EMPTY snapshot, response held
    g0=ST["gets"]
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(500)
    pg.evaluate("window.__getDelay=0")
    ok("s4%s write finished while the old read was in flight"%T,len(ST["store"])==1,ST["store"])
    pg.wait_for_timeout(3500)
    ok("s4%s stale empty snapshot did not erase Home"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s4%s a fresh read was issued instead"%T,ST["gets"]>g0,(g0,ST["gets"]))
    ok("s4%s no page errors"%T,not errs,errs); return 1

# 5 delayed first load
def s5(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    ST.update(fresh(store=[{"id":"55555555-5555-4555-8555-555555555555","user_id":UID,"kind":"home","label":"Laureles, Medellin, Colombia","lat":6.25,"lng":-75.59,"country":"CO","cs":"place","updated_at":"2026-12-18T10:00:00Z"}]))
    pg.goto(b+URL,wait_until="domcontentloaded"); pg.wait_for_timeout(100)
    pg.evaluate("window.__getDelay=3000"); pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
    if D(pg,"saved-home").count()==1:
        D(pg,"saved-home").click(); pg.wait_for_timeout(500)
        ok("s5%s tap during the first read opens no editor and writes nothing"%T,dlg(pg).count()==0 and ST["posts"]==0,(dlg(pg).count(),ST["posts"]))
    pg.evaluate("window.__getDelay=0"); pg.wait_for_timeout(4500)
    ok("s5%s Home appears after the read lands"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s5%s no page errors"%T,not errs,errs); return 1

# 6 failed write is never shown as saved; retry works
def s6(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); H="Casa" if lang=="es" else "Home"; AD="Agregar casa" if lang=="es" else "Add home"
    ST.update(fresh(post="503")); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1200)
    ok("s6%s editor stays open with an alert"%T,dlg(pg).count()==1 and pg.locator("[role=dialog] [role=alert]").count()==1,pg.locator("[role=dialog]").inner_text()[:200] if dlg(pg).count() else "closed")
    msg=pg.locator("[role=dialog] [role=alert]").inner_text() if pg.locator("[role=dialog] [role=alert]").count() else ""
    ok("s6%s message in the right language"%T,("No se pudo guardar" if lang=="es" else "Could not save") in msg,msg)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    ok("s6%s nothing saved, chip still says Add"%T,len(ST["store"])==0 and AD in title(pg,"saved-home"),(ST["store"],title(pg,"saved-home")))
    ST["post"]="ok"; addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(900)
    ok("s6%s retry succeeds"%T,len(ST["store"])==1 and H in title(pg,"saved-home"),(ST["store"],title(pg,"saved-home")))
    ok("s6%s no page errors"%T,not errs,errs); return 1

# 7 double taps
def s7(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    ST.update(fresh()); go(pg,b,URL,3000)
    D(pg,"saved-home").dblclick(); pg.wait_for_timeout(900)
    ok("s7%s double tap on the chip opens ONE editor"%T,dlg(pg).count()==1,dlg(pg).count())
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("lau"); pg.wait_for_timeout(900)
    pg.evaluate("window.__postDelay=1500")
    pg.locator("text=Laureles").last.dblclick(); pg.wait_for_timeout(3500)
    ok("s7%s double tap on the suggestion sends ONE write"%T,ST["posts"]==1 and len(ST["store"])==1,(ST["posts"],ST["store"]))
    ok("s7%s no page errors"%T,not errs,errs); return 1

# 8 conflict from another phone (unique home) is taken over, not failed
def s8(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    ST.update(fresh(post="23505")); go(pg,b,URL,3000)
    # the client loaded an EMPTY list; the server then gains a home row the client does not know (e.g. saved on another device)
    ST["store"]=[{"id":"66666666-6666-4666-8666-666666666666","user_id":UID,"kind":"home","label":"Old home, Medellin","lat":6.2,"lng":-75.5,"country":"CO","cs":"place","updated_at":"2026-12-17T10:00:00Z"}]
    ST["c23505"]=0
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1500)
    hm=[x for x in ST["store"] if x["kind"]=="home"]
    ok("s8%s conflict: exactly one home row, new address, server row id taken over"%T,len(hm)==1 and "Laureles" in hm[0]["label"] and hm[0]["id"]=="66666666-6666-4666-8666-666666666666",ST["store"])
    ok("s8%s chip shows the new Home after the conflict"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ok("s8%s no page errors"%T,not errs,errs); return 1

# 9 remove: failure keeps, success removes; saved place star
def s9(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); AD="Agregar casa" if lang=="es" else "Add home"
    ST.update(fresh()); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(700)
    D(pg,"saved-open").click(); pg.wait_for_timeout(900)
    D(pg,"saved-edit-home").click(); pg.wait_for_timeout(900)
    ST["del"]="503"; D(pg,"saved-remove").click(); pg.wait_for_timeout(1500)
    al=pg.locator("[role=dialog] [role=alert]")
    ok("s9%s failed remove shows an alert and keeps the row"%T,al.count()==1 and len(ST["store"])==1,(al.count(),len(ST["store"])))
    ST["del"]="ok"; D(pg,"saved-remove").click(); pg.wait_for_timeout(1500)
    ok("s9%s remove succeeds, editor closes"%T,len(ST["store"])==0 and pg.locator("#ride-saved-input").count()==0,(len(ST["store"]),pg.locator("#ride-saved-input").count()))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    ok("s9%s chip back to Add home"%T,AD in title(pg,"saved-home"),title(pg,"saved-home"))
    # place via Saved screen, unstar failing
    D(pg,"saved-open").click(); pg.wait_for_timeout(800); D(pg,"saved-row-add").click(); pg.wait_for_timeout(800)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900); pickopt(pg,"Envigado Centro"); pg.wait_for_timeout(1000)
    ok("s9%s place saved"%T,len([x for x in ST["store"] if x["kind"]=="place"])==1,ST["store"])
    if D(pg,"saved-place").count()==0: D(pg,"saved-open").click(); pg.wait_for_timeout(800)   # saving a place returns to the open list
    ok("s9%s the saved place is listed"%T,D(pg,"saved-place").count()==1,D(pg,"saved-place").count())
    ST["del"]="503"; D(pg,"saved-unstar").first.click(); pg.wait_for_timeout(1200)
    ok("s9%s failed unstar shows a note, keeps the place"%T,D(pg,"saved-note").count()==1 and D(pg,"saved-place").count()==1,(D(pg,"saved-note").count(),D(pg,"saved-place").count()))
    ST["del"]="ok"; D(pg,"saved-unstar").first.click(); pg.wait_for_timeout(1200)
    ok("s9%s unstar succeeds"%T,D(pg,"saved-place").count()==0 and len([x for x in ST["store"] if x["kind"]=="place"])==0)
    ok("s9%s no page errors"%T,not errs,errs); return 1

# 10 Home into Pickup uses stored point, stale-proof
def s10(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang)
    ST.update(fresh()); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(600)
    inpP=pg.locator("input[aria-label='%s']"%l["pick"]).first; inpD=pg.locator("input[aria-label='%s']"%l["drop"]).first
    inpD.fill(""); inpP.fill("")
    inpD.click(); inpD.fill("aer"); pg.wait_for_timeout(900); pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(900)
    pg.evaluate("window.__dirLog=[]")
    inpP.click(); pg.wait_for_timeout(300); D(pg,"saved-home").click(); pg.wait_for_timeout(2000)
    e=ends(pg)
    ok("s10%s Pickup filled from Home"%T,pickval(pg,lang).startswith("Laureles"),pickval(pg,lang))
    ok("s10%s route origin is the stored point"%T,bool(e) and near(e[-1]["o"],6.25,-75.59),e[-2:])
    ok("s10%s drop-off untouched"%T,dropval(pg,lang).startswith("Aeropuerto"),dropval(pg,lang))
    ok("s10%s no page errors"%T,not errs,errs); return 1

# 11 look: light/dark, 320 overflow, sheet contrast
def s11(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"],"/dark" if pg.evaluate("matchMedia('(prefers-color-scheme: dark)').matches") else "/light")
    ST.update(fresh()); go(pg,b,URL,3000)
    ok("s11%s no horizontal overflow with chips"%T,pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"),pg.evaluate("[document.documentElement.scrollWidth,document.documentElement.clientWidth]"))
    D(pg,"saved-open").click(); pg.wait_for_timeout(900)
    r=pg.evaluate("""()=>{const d=document.querySelector('[role=dialog]');if(!d)return null;const cs=getComputedStyle(d);const p=s=>s.match(/\\d+(\\.\\d+)?/g).slice(0,3).map(Number);const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const a=L(p(cs.backgroundColor)),b=L(p(cs.color));return{bg:cs.backgroundColor,fg:cs.color,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}}""")
    ok("s11%s Saved sheet contrast >=7"%T,r and r["ratio"]>=7,r)
    ok("s11%s rows >=44px"%T,pg.evaluate("[...document.querySelectorAll('[role=dialog] button')].every(b=>b.getBoundingClientRect().height>=44||b.getBoundingClientRect().width===0)"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    ok("s11%s no page errors"%T,not errs,errs); return 1

def run_all(tests,cfgs):
    for (lang,dark,w) in cfgs:
        for t in tests:
            try:
                res,errs=run(t,lang=lang,dark=dark,w=w)
            except Exception as ex:
                ok("%s%s CRASH"%(t.__name__,tag(lang,w)),False,repr(ex)[:300])
if __name__=="__main__":
    sel=sys.argv[1:] 
    allt=[s2,s3,s4,s5,s6,s7,s8,s9,s1,s10,s11]
    tests=[t for t in allt if not sel or t.__name__ in sel]
    cfgs=[("en",False,390),("es",False,390),("en",True,320)]
    run_all(tests,cfgs)
    f=[n for n,c in R_ if not c]
    print("\nTOTAL %d  PASS %d  FAIL %d"%(len(R_),len(R_)-len(f),len(f)))
    for n in f: print("  FAILED:",n)
    sys.exit(1 if f else 0)
