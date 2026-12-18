import os,sys,json,re
os.environ.setdefault('MAPSFILE','maps12.js')
os.environ.setdefault('ROOT','/tmp/sp5'); sys.path.insert(0,'/tmp/sp5t')
import base
from base import *
R_=[]
def ok(n,c,x=""):
    R_.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n+(" :: "+str(x) if (not c and x!="") else ""),flush=True)
ST={"store":[],"log":[],"del":"ok","get":"ok","post":"ok","hold":None,"getn":0}
def hook(route,req,log):
    u=req.url
    if "/rest/v1/ride_saved_places" in u:
        m=req.method; ST["log"].append(m)
        if ST.get("absent"): route.fulfill(status=404,headers=CORS,body=json.dumps({"code":"PGRST205","message":"Could not find the table"})); return True
        if m=="GET":
            ST["getn"]+=1
            if ST["get"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            snap=list(ST["store"])
            if ST["hold"]=="get":
                # serve a stale snapshot: remember it, do not reflect later deletes
                if "stale" not in ST: ST["stale"]=snap
                route.fulfill(status=200,headers=CORS,body=json.dumps(ST["stale"])); return True
            route.fulfill(status=200,headers=CORS,body=json.dumps(snap)); return True
        if m=="POST":
            if ST["post"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            b=json.loads(req.post_data or "[]"); b=b if isinstance(b,list) else [b]
            for r in b: ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
            ST["posted"]=ST.get("posted",0)+len(b)
            route.fulfill(status=201,headers=CORS,body="[]"); return True
        if m=="DELETE":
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
def reset(**k):
    ST.clear(); ST.update({"store":[],"log":[],"del":"ok","get":"ok","post":"ok","hold":None,"getn":0}); ST.update(k)
def ls(pg): return pg.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('ow_sp_')).map(k=>[k,localStorage.getItem(k)]))")
def items(pg):
    d=ls(pg).get("ow_sp_saved_v1_"+UID); return json.loads(d) if d else []
def D(pg,n): return pg.locator("[data-ow=%s]"%n)
def L(lang): return dict(drop="Drop-off" if lang=="en" else "Destino",pick="Pickup" if lang=="en" else "Recogida")
def dropval(pg,lang="en"): return pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first.input_value()
def pickval(pg,lang="en"): return pg.locator("input[aria-label='%s']"%L(lang)["pick"]).first.input_value()
def dlg(pg): return pg.locator("[role=dialog]")
def addvia(pg,btn,text):
    D(pg,btn).click(); pg.wait_for_timeout(500)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill(text); pg.wait_for_timeout(900)
def pickopt(pg,t): pg.locator("text=%s"%t).last.click(); pg.wait_for_timeout(900)
def tag(lang,w): return "[%s/%d]"%(lang,w)


# ---------- SAVEDPLACES5 hostile tests
OLDLAT,OLDLNG=6.2111,-75.5777
def seed_old_home(pg):
    pg.evaluate("""()=>{const k='ow_sp_saved_v1_%s';const a=JSON.parse(localStorage.getItem(k));a[0].lat=%s;a[0].lng=%s;a[0].c=null;delete a[0].cs;localStorage.setItem(k,JSON.stringify(a))}"""%(UID,OLDLAT,OLDLNG))
    ST["store"]=[dict(x,lat=OLDLAT,lng=OLDLNG,country=None,c=None) for x in ST["store"]]
    print("  server row:",ST["store"],flush=True) if os.environ.get("DBG") else None
def ends(pg):
    dl=pg.evaluate("window.__dirLog||[]"); return [x for x in dl if isinstance(x.get("o"),list)]
def near(a,la,ln): return isinstance(a,list) and abs(a[0]-la)<1e-4 and abs(a[1]-ln)<1e-4
def s_p1(pg,b,errs,log,lang,role):
    T=tag(lang,pg.viewport_size["width"])+("[pick]" if role=="pick" else "[drop]"); l=L(lang)
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(500)
    seed_old_home(pg); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    inpP=pg.locator("input[aria-label='%s']"%l["pick"]).first; inpD=pg.locator("input[aria-label='%s']"%l["drop"]).first
    inpD.fill(""); inpP.fill("")
    other=inpD if role=="pick" else inpP; mine=inpP if role=="pick" else inpD
    other.click(); other.fill("aer"); pg.wait_for_timeout(900); pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(900)
    pg.evaluate("window.__geoHold=true;window.__dirLog=[]")
    mine.click(); pg.wait_for_timeout(300)
    D(pg,"saved-home").click(); pg.wait_for_timeout(900)           # Saved Home lookup (country unset) is now HELD
    ok("p1%s lookup actually held"%T,pg.evaluate("(window.__geoQ||[]).length")>=1,pg.evaluate("(window.__geoQ||[]).length"))
    mine.click(); mine.fill("lau"); pg.wait_for_timeout(900); pg.locator("text=Laureles").last.click(); pg.wait_for_timeout(1800)   # newer verified Places pick, same label, different point
    before=ends(pg)
    ok("p1%s newer selection quoted at the NEW point"%T,bool(before) and (near(before[-1]["o"],6.25,-75.59) if role=="pick" else near(before[-1]["d"],6.25,-75.59)),before[-2:])
    pg.evaluate("window.__geoRel()"); pg.wait_for_timeout(2500)
    after=ends(pg)
    key="o" if role=="pick" else "d"
    ok("p1%s stale Saved reply never moved the %s to the old point"%(T,key),not any(near(x[key],OLDLAT,OLDLNG) for x in after),after[-3:])
    ok("p1%s last Directions still the newer point"%T,bool(after) and near(after[-1][key],6.25,-75.59),after[-2:])
    ok("p1%s no page errors"%T,not errs,errs); return 1
def s_p1b(pg,b,errs,log,lang,role):
    # deliberate typing / sign-out fence invalidate a held lookup
    T=tag(lang,pg.viewport_size["width"])+("[pick]" if role=="pick" else "[drop]"); l=L(lang)
    for how in("type","signout"):
        reset(); go(pg,b,URL,3000)
        addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(500)
        seed_old_home(pg); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
        inpP=pg.locator("input[aria-label='%s']"%l["pick"]).first; inpD=pg.locator("input[aria-label='%s']"%l["drop"]).first
        inpD.fill(""); inpP.fill("")
        other=inpD if role=="pick" else inpP; mine=inpP if role=="pick" else inpD
        other.click(); other.fill("aer"); pg.wait_for_timeout(900); pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(900)
        pg.evaluate("window.__geoHold=true;window.__dirLog=[]")
        mine.click(); pg.wait_for_timeout(300); D(pg,"saved-home").click(); pg.wait_for_timeout(900)
        if how=="type": mine.fill("Zzz typed by hand"); pg.wait_for_timeout(500)
        else: pg.evaluate("window.dispatchEvent(new Event('ow-sp-signout'))"); pg.wait_for_timeout(300)
        pg.evaluate("window.__geoRel()"); pg.wait_for_timeout(2200)
        after=ends(pg); key="o" if role=="pick" else "d"
        ok("p1b%s[%s] released stale reply adds no old-point Directions"%(T,how),not any(near(x[key],OLDLAT,OLDLNG) for x in after),after[-3:])
        if how=="type": ok("p1b%s typed text kept"%T,mine.input_value().startswith("Zzz"),mine.input_value())
    ok("p1b%s no page errors"%T,not errs,errs); return 1

# Block 2
def so_btn(pg): pg.evaluate("""()=>{if(document.querySelector('#__so'))return;const b=document.createElement('button');b.id='__so';b.textContent='Sign out';b.style.cssText='position:fixed;left:8px;bottom:8px;z-index:50;min-height:44px';b.addEventListener('click',()=>{window.__so=(window.__so||0)+1});document.body.appendChild(b)}""")
def s_p2(pg,b,errs,log,lang,mode):
    T=tag(lang,pg.viewport_size["width"])+"[%s]"%mode
    reset(); go(pg,b,URL,3000)
    if mode=="absent": ST["absent"]=1
    if mode=="r503": ST["post"]="503"
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1500)
    D(pg,"saved-open").click(); pg.wait_for_timeout(900)
    u=pg.locator("[data-ow=saved-unsynced]")
    ok("p2%s pending notice shown in Saved"%T,u.count()==1,dlg(pg).inner_text()[:160])
    if u.count(): 
        kind=u.get_attribute("data-kind"); txt=u.inner_text()
        ok("p2%s copy kind %s"%(T,"local" if mode=="absent" else "pending"),kind==("local" if mode=="absent" else "pending"),(kind,txt))
        ok("p2%s copy states the consequence (lost/deleted)"%T,bool(re.search(r"lost|delete|perder|eliminar",txt,re.I)),txt)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    so_btn(pg); pg.evaluate("window.__so=0")
    pg.locator("#__so").click(); pg.wait_for_timeout(500)
    ad=pg.locator("[role=alertdialog]")
    ok("p2%s sign-out asks first (Saved closed)"%T,ad.count()==1 and pg.evaluate("window.__so")==0,(ad.count(),pg.evaluate("window.__so")))
    if ad.count():
        t=ad.inner_text(); ok("p2%s dialog language"%T,("Cerrar sesión" in t) if lang=="es" else ("Sign out" in t),t)
        ok("p2%s Cancel focused + buttons >=44px"%T,pg.evaluate("(()=>{const a=document.activeElement;return !!a&&a.closest('[role=alertdialog]')&&a.getBoundingClientRect().height>=44})()"))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        ok("p2%s Escape cancels: session + pending edit kept"%T,pg.locator("[role=alertdialog]").count()==0 and pg.evaluate("window.__so")==0 and len(items(pg))==1,(pg.evaluate("window.__so"),items(pg)))
        ok("p2%s focus back on sign-out button"%T,pg.evaluate("document.activeElement&&document.activeElement.id")=="__so")
        pg.locator("#__so").click(); pg.wait_for_timeout(400)
        pg.locator("[role=alertdialog] button").nth(1).click(); pg.wait_for_timeout(400)
        ok("p2%s confirm runs the existing sign-out once"%T,pg.evaluate("window.__so")==1 and pg.locator("[role=alertdialog]").count()==0,pg.evaluate("window.__so"))
    ok("p2%s no page errors"%T,not errs,errs); return 1
def s_p2b(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1500)   # synced, nothing pending
    so_btn(pg); pg.evaluate("window.__so=0"); pg.locator("#__so").click(); pg.wait_for_timeout(400)
    ok("p2b%s nothing pending -> no dialog, sign-out runs"%T,pg.locator("[role=alertdialog]").count()==0 and pg.evaluate("window.__so")==1,(pg.locator("[role=alertdialog]").count(),pg.evaluate("window.__so")))
    ok("p2b%s no page errors"%T,not errs,errs); return 1

# Block 3
def active(pg): return pg.evaluate("(()=>{const a=document.activeElement;return a?{ow:a.getAttribute('data-ow'),id:a.id,tag:a.tagName,inDlg:!!a.closest('[role=dialog]'),txt:(a.textContent||'').slice(0,20)}:null})()")
def s_p3(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang)
    reset(); go(pg,b,URL,3000)
    # direct Add Work opener -> Escape returns to the Work pill
    D(pg,"saved-work").click(); pg.wait_for_timeout(700)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    a=active(pg); ok("p3%s direct Add Work: Escape returns to Work pill"%T,a and a["ow"]=="saved-work",a)
    # nested Edit Home -> Escape returns inside Saved, to the Edit Home row (not Back)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(800)
    D(pg,"saved-open").click(); pg.wait_for_timeout(700)
    dlg(pg).locator("[data-ow=saved-edit-home]").click(); pg.wait_for_timeout(700)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    a=active(pg); ok("p3%s nested Edit Home Escape -> back to Edit Home control"%T,a and a["ow"]=="saved-edit-home" and a["inDlg"],a)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    a=active(pg); ok("p3%s outer Escape -> Saved pill/opener"%T,a and a["ow"] in("saved-open",) ,a)
    # selection returns to the intended field
    inpP=pg.locator("input[aria-label='%s']"%l["pick"]).first
    inpP.click(); pg.wait_for_timeout(300); D(pg,"saved-open").click(); pg.wait_for_timeout(700)
    dlg(pg).locator("[data-ow=saved-row-home]").click(); pg.wait_for_timeout(1200)
    a=active(pg); ok("p3%s picking a saved row returns focus to Pickup field"%T,a and a["id"]=="ride-pickup",a)
    ok("p3%s no page errors"%T,not errs,errs); return 1

RUNS=[("en",390,False),("es",320,True),("en",320,True),("es",390,False)]
only=os.environ.get("ONLY")
T_=[("p1pick",lambda *a:s_p1(*a,"pick")),("p1drop",lambda *a:s_p1(*a,"drop")),("p1bpick",lambda *a:s_p1b(*a,"pick")),("p1bdrop",lambda *a:s_p1b(*a,"drop")),
    ("p2absent",lambda *a:s_p2(*a,"absent")),("p2r503",lambda *a:s_p2(*a,"r503")),("p2b",s_p2b),("p3",s_p3)]
for name,fn in T_:
    if only and name not in only.split(","): continue
    for lang,w,dark in (RUNS if not os.environ.get("QUICK") else (RUNS[2:] if os.environ.get("ALT") else RUNS[:2])):
        print("== %s %s %d %s"%(name,lang,w,"dark" if dark else "light"),flush=True)
        try: base.run(fn,lang,dark,w)
        except Exception as e: ok("%s harness exception %s %d"%(name,lang,w),False,repr(e)[:400])
bad=[n for n,c in R_ if not c]; print("TOTAL",len(R_),"FAIL",len(bad)); print(bad)
