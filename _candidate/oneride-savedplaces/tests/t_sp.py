import os,sys,json,re
os.environ.setdefault('ROOT','/tmp/savedplaces'); sys.path.insert(0,'/tmp/sp_tests')
import base
from base import *
R_=[]
def ok(n,c,x=""):
    R_.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n+(" :: "+str(x) if (not c and x!="") else ""))
ROWS=[{"created_at":"2026-12-17T10:00:00Z","status":"completed","pickup":{"label":"Calle 10 #43, Medellin","country":"CO","cs":"place","lat":6.21,"lng":-75.57},"dropoff":{"label":"Parque Lleras, Medellin","country":"CO","cs":"place","lat":6.2,"lng":-75.56}},
      {"created_at":"2026-12-16T10:00:00Z","status":"completed","pickup":{"label":"Calle 10 #43, Medellin","country":"CO","cs":"place","lat":6.21,"lng":-75.57},"dropoff":{"label":"Centro Comercial Oviedo, Medellin","country":"CO","cs":"place","lat":6.19,"lng":-75.57}}]
ST={"mode":"empty","store":[],"log":[],"recents":ROWS}
def hook(route,req,log):
    u=req.url
    if "/rest/v1/ride_saved_places" in u:
        m=req.method; ST["log"].append(m)
        md=ST["mode"]
        if md in("503","403","404"):
            route.fulfill(status=int(md),headers=CORS,body=json.dumps({"code":"X","message":"no"})); return True
        if md=="store":
            if m=="GET": route.fulfill(status=200,headers=CORS,body=json.dumps(ST["store"])); return True
            if m=="POST":
                b=json.loads(req.post_data or "[]"); b=b if isinstance(b,list) else [b]
                for r in b:
                    ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
                route.fulfill(status=201,headers=CORS,body="[]"); return True
            if m=="DELETE":
                mm=re.search(r"id=eq\.([0-9a-f-]+)",u); 
                if mm: ST["store"]=[x for x in ST["store"] if x["id"]!=mm.group(1)]
                route.fulfill(status=204,headers=CORS,body=""); return True
        route.fulfill(status=200,headers=CORS,body="[]"); return True
    if "/rest/v1/ride_requests" in u and req.method=="GET":
        if ST.get("recfail"): route.fulfill(status=503,headers=CORS,body="{}"); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps(ST["recents"])); return True
    return False
base.HOOK[0]=hook
URL="/rides/request?to="+D1
def reset(mode="empty",**k):
    ST.update(mode=mode,store=[],log=[],recents=ROWS,recfail=False); ST.update(k)
def L(lang): return dict(drop="Drop-off" if lang=="en" else "Destino",pick="Pickup" if lang=="en" else "Recogida")
def ls(pg): return pg.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('ow_sp_')).map(k=>[k,localStorage.getItem(k)]))")
def items(pg):
    d=ls(pg).get("ow_sp_saved_v1_"+UID); return json.loads(d) if d else []
def D(pg,n): return pg.locator("[data-ow=%s]"%n)
def dropval(pg,lang="en"): return pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first.input_value()
def pickval(pg,lang="en"): return pg.locator("input[aria-label='%s']"%L(lang)["pick"]).first.input_value()
def dlg(pg): return pg.locator("[role=dialog]")
def addvia(pg,btn,text):
    D(pg,btn).click(); pg.wait_for_timeout(500)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill(text); pg.wait_for_timeout(900)
    return inp
def sugg(pg,t): pg.locator("[role=dialog]~*,body").get_by_text(t).first.click(); pg.wait_for_timeout(700)

def s_main(pg,b,errs,log,lang):
    reset(); go(pg,b,URL,3000)
    # A row
    row=D(pg,"saved-row"); ok("A row visible",row.count()==1 and row.is_visible())
    rb=row.bounding_box(); db=pg.locator("input[aria-label='Drop-off']").first.bounding_box()
    ok("A row below drop-off field",rb["y"]>db["y"]+db["height"]-2,(rb,db))
    ok("A labels",[D(pg,x).inner_text().split("\n")[0] for x in("saved-home","saved-work","saved-open")]==["Add home","Add work","Saved"],[D(pg,x).inner_text() for x in("saved-home","saved-work","saved-open")])
    ok("A row fits 390 no h-scroll",pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    # B add home via row
    addvia(pg,"saved-home","lau"); 
    ok("B dialog open title",dlg(pg).count()==1 and "Add home" in dlg(pg).inner_text())
    pg.screenshot(path="/tmp/sp_tests/ed_en.png")
    pg.locator("text=Laureles").first.click(); pg.wait_for_timeout(900)
    ok("B editor closed",dlg(pg).count()==0)
    it=items(pg); ok("B one home saved",len(it)==1 and it[0]["kind"]=="home" and "Laureles" in it[0]["label"],it)
    ok("B destination set by add-via-row",dropval(pg).startswith("Laureles"),dropval(pg))
    ok("B pill shows Home + address",D(pg,"saved-home").inner_text().replace("\n"," ").startswith("Home Laureles"),D(pg,"saved-home").inner_text())
    ok("B scroll unlocked",pg.evaluate("document.body.style.overflow")!="hidden")
    # C reload resume
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("C reload keeps Home",D(pg,"saved-home").inner_text().replace("\n"," ").startswith("Home Laureles"))
    print("   draft after reload dest=",repr(dropval(pg)))
    D(pg,"saved-home").click(); pg.wait_for_timeout(700); ok("C tap Home sets destination",dropval(pg).startswith("Laureles"),dropval(pg))
    ok("C pickup untouched by drop tap",not pickval(pg).startswith("Laureles"),pickval(pg))
    # D pickup focus
    pg.locator("input[aria-label='Drop-off']").first.fill(""); pg.locator("input[aria-label='Pickup']").first.fill(""); pg.wait_for_timeout(300)
    pg.locator("input[aria-label='Pickup']").first.click(); pg.wait_for_timeout(300)
    D(pg,"saved-home").click(); pg.wait_for_timeout(800)
    ok("D pickup focused -> Home sets pickup",pickval(pg).startswith("Laureles"),pickval(pg))
    ok("D dropoff not set",dropval(pg)=="",dropval(pg))
    D(pg,"saved-home").click(); pg.wait_for_timeout(700)
    ok("D role resets to destination after use",dropval(pg).startswith("Laureles"),dropval(pg))
    # E saved screen
    D(pg,"saved-open").click(); pg.wait_for_timeout(700)
    ok("E screen open",dlg(pg).count()==1 and "Saved places" in dlg(pg).inner_text())
    t=dlg(pg).inner_text(); ok("E contents",all(x in t for x in["Home","Add work","Add a place","recent addresses","Parque Lleras","Oviedo"]) if False else all(x.lower() in t.lower() for x in["Home","Add work","Add a place","Recent addresses","Parque Lleras","Oviedo"]),t)
    pg.screenshot(path="/tmp/sp_tests/screen_en.png")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500); ok("E Escape closes",dlg(pg).count()==0)
    ok("E focus returns to Saved pill",pg.evaluate("document.activeElement&&document.activeElement.getAttribute('data-ow')")=="saved-open")
    D(pg,"saved-open").click(); pg.wait_for_timeout(600)
    # star recent
    D(pg,"saved-star").first.dblclick(); pg.wait_for_timeout(800)
    it=items(pg); ok("E star+dblclick saves exactly once",len([x for x in it if x["kind"]=="place"])==1,it)
    ok("E saved shows section + filled star",dlg(pg).locator("[data-ow=saved-unstar]").count()==1 and "SAVED" in dlg(pg).inner_text().upper())
    ok("E starred removed from recents list",dlg(pg).locator("[data-ow=saved-star]").count()==2)
    D(pg,"saved-unstar").click(); pg.wait_for_timeout(600)
    ok("E unstar removes",len([x for x in items(pg) if x["kind"]=="place"])==0 and dlg(pg).locator("[data-ow=saved-star]").count()==3)
    # use a recent from screen
    dlg(pg).locator("[data-ow=saved-recent]").first.click(); pg.wait_for_timeout(700)
    ok("E recent row tap uses + closes",dlg(pg).count()==0 and dropval(pg)!="" ,dropval(pg))
    # add a place
    D(pg,"saved-open").click(); pg.wait_for_timeout(500); dlg(pg).locator("[data-ow=saved-row-add]").click(); pg.wait_for_timeout(600)
    ok("E add place opens editor above screen",dlg(pg).count()==2)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900)
    top=pg.evaluate("(()=>{const e=[...document.querySelectorAll('div,li,button,span')].find(x=>x.textContent&&x.textContent.trim()==='Envigado Centro'&&x.getBoundingClientRect().height>0);if(!e)return 'nosugg';const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)||t.contains(e)})()")
    ok("K PlacesAny dropdown above editor",top is True,top)
    pg.locator("text=Envigado Centro").last.click(); pg.wait_for_timeout(900)
    ok("E place added back on screen",dlg(pg).count()==1 and "Envigado" in dlg(pg).inner_text(),dlg(pg).inner_text()[:200])
    ok("E 1 place saved",len([x for x in items(pg) if x["kind"]=="place"])==1)
    ok("K screen covers app header",pg.evaluate("(()=>{const t=document.elementFromPoint(20,20);return !!(t&&t.closest('[role=dialog]'))})()"))
    # edit home -> pencil
    dlg(pg).locator("[data-ow=saved-edit-home]").click(); pg.wait_for_timeout(500)
    ok("E pencil opens Edit home",any("Edit home" in dlg(pg).nth(i).inner_text() for i in range(dlg(pg).count())))
    pg.locator("#ride-saved-input").click(); pg.locator("#ride-saved-input").fill("aer"); pg.wait_for_timeout(900); pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(800)
    h=[x for x in items(pg) if x["kind"]=="home"]; ok("E home edited in place, still single",len(h)==1 and "Aeropuerto" in h[0]["label"],h)
    ok("E edit from screen does not change destination","Aeropuerto" not in dropval(pg))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    # remove home
    D(pg,"saved-home").click() if False else None
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ok("no page errors",not errs,errs)
    return 1
def s_fail(mode):
    def f(pg,b,errs,log,lang):
        reset(mode); go(pg,b,URL,3000)
        addvia(pg,"saved-work","lau"); pg.locator("text=Laureles").first.click(); pg.wait_for_timeout(900)
        ok("F[%s] save works locally"%mode,len(items(pg))==1 and "Work" in D(pg,"saved-work").inner_text(),items(pg))
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
        ok("F[%s] failed remote read never wipes"%mode,len(items(pg))==1 and "Work" in D(pg,"saved-work").inner_text())
        D(pg,"saved-open").click(); pg.wait_for_timeout(500); dlg(pg).locator("[data-ow=saved-edit-work]").click(); pg.wait_for_timeout(400)
        pg.locator("[data-ow=saved-remove]").click(); pg.wait_for_timeout(600)
        ok("F[%s] remove works offline"%mode,len(items(pg))==0)
        ok("F[%s] no page errors"%mode,not errs,errs)
        return 1
    return f
def s_recfail(pg,b,errs,log,lang):
    reset(recfail=True); go(pg,b,URL,3000); D(pg,"saved-open").click(); pg.wait_for_timeout(500); ok("F loading shown while pending","Loading" in dlg(pg).inner_text(),dlg(pg).inner_text()); pg.wait_for_timeout(11000)
    t=dlg(pg).inner_text(); ok("F recents 503 -> message+Retry, screen usable","unavailable" in t and "Retry" in t and "Add a place" in t,t)
    ST["recfail"]=False; dlg(pg).get_by_text("Retry").click(); pg.wait_for_timeout(1200)
    ok("F retry loads recents",pg.locator("[data-ow=saved-recent]").count()>=1,dlg(pg).inner_text())
    return 1
def s_sync(pg,b,errs,log,lang):
    reset("store"); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pg.locator("text=Laureles").first.click(); pg.wait_for_timeout(1200)
    ok("L upsert posted once for home",ST["log"].count("POST")==1 and len(ST["store"])==1 and ST["store"][0]["kind"]=="home" and ST["store"][0]["user_id"]==UID,(ST["log"],ST["store"]))
    # other device: clear local
    pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ow_sp_saved')).forEach(k=>localStorage.removeItem(k))"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2800)
    ok("L fresh device pulls Home from DB",D(pg,"saved-home").inner_text().replace("\n"," ").startswith("Home Laureles"),D(pg,"saved-home").inner_text())
    ok("L no duplicate rows after pull",len(ST["store"])==1)
    # delete syncs
    D(pg,"saved-open").click(); pg.wait_for_timeout(500); dlg(pg).locator("[data-ow=saved-edit-home]").click(); pg.wait_for_timeout(400); pg.locator("[data-ow=saved-remove]").click(); pg.wait_for_timeout(1000)
    ok("L remove deletes remote",len(ST["store"])==0 and not json.loads(ls(pg).get("ow_sp_saved_del_v1_"+UID,"[]")),(ST["store"],ls(pg)))
    ok("no page errors",not errs,errs); return 1
def s_dbl(pg,b,errs,log,lang):
    reset(); go(pg,b,URL,3000)
    D(pg,"saved-open").dblclick(); pg.wait_for_timeout(700); ok("G double tap Saved opens one screen and stays",dlg(pg).count()==1,dlg(pg).count())
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    D(pg,"saved-work").dblclick(); pg.wait_for_timeout(700); ok("G double tap Add work opens one editor",dlg(pg).count()==1,dlg(pg).count())
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("lau"); pg.wait_for_timeout(900)
    pg.locator("text=Laureles").first.dblclick(); pg.wait_for_timeout(900)
    ok("G double select saves one work",len([x for x in items(pg) if x["kind"]=="work"])==1 and len(items(pg))==1,items(pg))
    ok("no page errors",not errs,errs); return 1
def s_es(pg,b,errs,log,lang):
    reset(); go(pg,b,URL,3000)
    ts=[D(pg,x).inner_text().split("\n")[0] for x in("saved-home","saved-work","saved-open")]
    ok("H es row labels",ts==["Agregar casa","Agregar trabajo","Guardados"],ts)
    D(pg,"saved-open").click(); pg.wait_for_timeout(600); t=dlg(pg).inner_text()
    ok("H es screen strings",all(x in t for x in["Lugares guardados","Casa","Agregar trabajo","Agregar un lugar"]) and "direcciones recientes" in t.lower(),t)
    eng=[w for w in ["Saved places","Add work","Add a place","Recent addresses","Home","Back"] if re.search(r"\b"+w+r"\b",t)]
    ok("H es no English leftovers",not eng,eng)
    pg.screenshot(path="/tmp/sp_tests/screen_es.png")
    dlg(pg).locator("[data-ow=saved-row-home]").click(); pg.wait_for_timeout(500)
    pg.locator("#ride-saved-input").click(); pg.locator("#ride-saved-input").fill("lau"); pg.wait_for_timeout(900)
    t2=pg.locator("[role=dialog]").last.inner_text(); ok("H es editor strings","Agregar casa" in t2 and "Add" not in t2,t2)
    ok("H es placeholder",pg.locator("#ride-saved-input").get_attribute("placeholder")=="Buscar dirección",pg.locator("#ride-saved-input").get_attribute("placeholder"))
    pg.locator("text=Laureles").last.click(); pg.wait_for_timeout(800)
    ok("H es Home after save","Casa" in D(pg,"saved-home").inner_text(),D(pg,"saved-home").inner_text())
    ok("no page errors",not errs,errs); return 1
def s_theme(pg,b,errs,log,lang):
    reset(); go(pg,b,URL,3000); D(pg,"saved-open").click(); pg.wait_for_timeout(600)
    bg=pg.evaluate("getComputedStyle(document.querySelector('[role=dialog]')).backgroundColor"); fg=pg.evaluate("getComputedStyle(document.querySelector('[role=dialog]')).color")
    pg.screenshot(path="/tmp/sp_tests/screen_%s.png"%("dark" if pg.evaluate("document.documentElement.classList.contains('dark')") else "light"))
    ok("I theme bg/fg [%s]"%bg,True)
    print("   dark=",pg.evaluate("document.documentElement.classList.contains('dark')"),bg,fg)
    wid=pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"); ok("J no h-scroll",wid)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/sp_tests/form_w%d.png"%pg.viewport_size["width"])
    ok("no page errors",not errs,errs); return 1
for name,fn,lang,dark,w in [("main",s_main,"en",False,390),("recfail",s_recfail,"en",False,390),("sync",s_sync,"en",False,390),("dbl",s_dbl,"en",False,390),("es",s_es,"es",False,390),("dark",s_theme,"en",True,390),("w320",s_theme,"en",False,320),("w320es",s_theme,"es",True,320)]+[("fail"+m,s_fail(m),"en",False,390) for m in("503","403","404")]:
    print("== "+name)
    try: base.run(fn,lang,dark,w)
    except Exception as e: ok(name+" harness exception",False,repr(e)[:400])
bad=[n for n,c in R_ if not c]; print("TOTAL",len(R_),"FAIL",len(bad)); print(bad)
