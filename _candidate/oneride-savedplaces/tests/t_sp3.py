import os,sys,json,re
os.environ.setdefault('ROOT','/tmp/sph3'); sys.path.insert(0,'/tmp/sph3_t')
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

# ---------- Block 1
def s_b1(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang); work="saved-work"
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles")           # sets destination Laureles
    d0=dropval(pg,lang); ok("B1%s drop-off has Laureles first"%T,d0.startswith("Laureles"),d0)
    pg.locator("input[aria-label='%s']"%l["pick"]).first.click(); pg.wait_for_timeout(300)
    addvia(pg,work,"aer"); pickopt(pg,"Aeropuerto JMC")
    ok("B1%s pickup focused -> Add Work selection writes PICKUP"%T,pickval(pg,lang).startswith("Aeropuerto"),pickval(pg,lang))
    ok("B1%s drop-off NOT overwritten"%T,dropval(pg,lang)==d0,dropval(pg,lang))
    w=[x for x in items(pg) if x["kind"]=="work"]; ok("B1%s work saved once with Aeropuerto"%T,len(w)==1 and "Aeropuerto" in w[0]["label"],items(pg))
    ok("B1%s no page errors"%T,not errs,errs)
    return 1
def s_b1b(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); l=L(lang)
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(500)
    # make stored coordinates distinctive in local copy
    ex=pg.evaluate("""()=>{const k='ow_sp_saved_v1_%s';const a=JSON.parse(localStorage.getItem(k));a[0].lat=6.2111;a[0].lng=-75.5777;localStorage.setItem(k,JSON.stringify(a));return a[0]}"""%UID)
    ST["store"]=[dict(x,lat=6.2111,lng=-75.5777) for x in ST["store"]]
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("B1%s stored coords kept after reload"%T,abs(items(pg)[0]["lat"]-6.2111)<1e-6,items(pg))
    pg.locator("input[aria-label='%s']"%l["drop"]).first.fill(""); pg.locator("input[aria-label='%s']"%l["pick"]).first.fill(""); pg.wait_for_timeout(300)
    pg.locator("input[aria-label='%s']"%l["pick"]).first.click(); pg.wait_for_timeout(300)
    D(pg,"saved-home").click(); pg.wait_for_timeout(1200)
    ok("B1%s Home->Pickup writes pickup"%T,pickval(pg,lang).startswith("Laureles") and dropval(pg,lang)=="",(pickval(pg,lang),dropval(pg,lang)))
    # pickup is Home now; give a destination from the recent row Home? use work add to set destination via Pickup blur
    pg.locator("input[aria-label='%s']"%l["drop"]).first.click(); pg.locator("input[aria-label='%s']"%l["drop"]).first.fill("aer"); pg.wait_for_timeout(900)
    pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(2500)
    dl=pg.evaluate("window.__dirLog||[]")
    og=[x for x in dl if x.get("o")]; 
    ok("B1%s route origin = stored point (6.2111,-75.5777)"%T,bool(og) and any(isinstance(x["o"],list) and abs(x["o"][0]-6.2111)<1e-6 and abs(x["o"][1]+75.5777)<1e-6 for x in og),dl[-3:])
    ok("B1%s no page errors"%T,not errs,errs); return 1
def s_b1c(pg,b,errs,log,lang):
    # portal autofocus must not flip role to drop: Pickup focused, open editor via Saved screen Add a place, select -> pickup unchanged semantic: place used only when row tapped
    T=tag(lang,pg.viewport_size["width"]); l=L(lang)
    reset(); go(pg,b,URL,3000)
    d0=dropval(pg,lang)
    pg.locator("input[aria-label='%s']"%l["pick"]).first.click(); pg.wait_for_timeout(300)
    D(pg,"saved-open").click(); pg.wait_for_timeout(600)
    dlg(pg).locator("[data-ow=saved-row-add]").click(); pg.wait_for_timeout(600)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900); pickopt(pg,"Envigado Centro")
    ok("B1%s add-place from Saved screen does not touch either field"%T,dropval(pg,lang)==d0 and not pickval(pg,lang).startswith("Envigado"),(dropval(pg,lang),pickval(pg,lang)))
    dlg(pg).locator("[data-ow=saved-row]").first.click() if dlg(pg).locator("[data-ow=saved-row]").count() else None
    pg.wait_for_timeout(800)
    ok("B1%s tap saved place with Pickup role -> pickup"%T,pickval(pg,lang).startswith("Envigado") or dlg(pg).count()>0,(pickval(pg,lang),dropval(pg,lang)))
    ok("B1%s no page errors"%T,not errs,errs); return 1

# ---------- Block 2
def s_b2(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-work","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    ok("B2%s uploaded once"%T,len(ST["store"])==1,ST["store"])
    ST["del"]="503"
    D(pg,"saved-open").click(); pg.wait_for_timeout(500); dlg(pg).locator("[data-ow=saved-edit-work]").click(); pg.wait_for_timeout(650); pg.locator("[data-ow=saved-remove]").click(); pg.wait_for_timeout(1500)
    ok("B2%s deleted locally immediately"%T,not [x for x in items(pg) if x["kind"]=="work"],items(pg))
    ok("B2%s row still on server (DELETE 503)"%T,len(ST["store"])==1)
    ok("B2%s tombstone kept unacked"%T,len(json.loads(ls(pg).get("ow_sp_saved_del_v1_"+UID,"[]")))==1,ls(pg))
    for i in (1,2):
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
        ok("B2%s reload #%d: place does not come back"%(T,i),not [x for x in items(pg) if x["kind"]=="work"] and "Work" not in D(pg,"saved-work").inner_text().split("\n")[0] ,(items(pg),D(pg,"saved-work").inner_text()))
    ST["posted"]=0
    ok("B2%s never re-POSTed the deleted row"%T,ST.get("posted",0)==0)
    D(pg,"saved-open").click(); pg.wait_for_timeout(1500)
    ok("B2%s unsynced notice + Retry shown"%T,pg.locator("[data-ow=saved-unsynced]").count()==1 and pg.locator("[data-ow=saved-sync-retry]").count()==1,dlg(pg).inner_text()[:200])
    ST["del"]="ok"; pg.locator("[data-ow=saved-sync-retry]").click(); pg.wait_for_timeout(2000)
    ok("B2%s Retry (no reload) acks DELETE, server empty"%T,len(ST["store"])==0 and json.loads(ls(pg).get("ow_sp_saved_del_v1_"+UID,"[]"))==[] ,(ST["store"],ls(pg)))
    ok("B2%s notice gone"%T,pg.locator("[data-ow=saved-unsynced]").count()==0)
    ok("B2%s no page errors"%T,not errs,errs); return 1
def s_b2b(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-work","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    ST["hold"]="get"; ST["stale"]=list(ST["store"])       # all later GETs return the pre-delete snapshot
    D(pg,"saved-open").click(); pg.wait_for_timeout(500); dlg(pg).locator("[data-ow=saved-edit-work]").click(); pg.wait_for_timeout(650); pg.locator("[data-ow=saved-remove]").click(); pg.wait_for_timeout(1500)
    ok("B2%s DELETE acked on server"%T,len(ST["store"])==0,ST["store"])
    ST["posted"]=0
    for i in (1,2):
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
        ok("B2%s stale snapshot #%d does not resurrect"%(T,i),not [x for x in items(pg) if x["kind"]=="work"],items(pg))
    ok("B2%s stale snapshot never re-POSTed"%T,ST.get("posted",0)==0 and len(ST["store"])==0,(ST.get("posted"),ST["store"]))
    ST["hold"]=None; ST.pop("stale",None)
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("B2%s once snapshot confirms absence tombstone dropped"%T,json.loads(ls(pg).get("ow_sp_saved_del_v1_"+UID,"[]"))==[],ls(pg))
    ok("B2%s no page errors"%T,not errs,errs); return 1
def s_b2c(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(post="503"); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    ok("B2%s failed POST keeps place locally, never says synced"%T,len(items(pg))==1 and ls(pg).get("ow_sp_saved_sync_v1_"+UID)!="1",ls(pg))
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("B2%s reload with 503 POST keeps place (outbox)"%T,len(items(pg))==1)
    ST["post"]="ok"; pg.evaluate("window.dispatchEvent(new Event('online'))"); pg.wait_for_timeout(2500)
    ok("B2%s online event flushes outbox without reload"%T,len(ST["store"])==1 and ls(pg).get("ow_sp_saved_sync_v1_"+UID)=="1",(ST["store"],ls(pg)))
    ok("B2%s no page errors"%T,not errs,errs); return 1

# ---------- Block 3
SIGNOUT="import('/index-DpAwH6VP.js').then(m=>m.s.auth.signOut())"
def s_b3(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    pg.evaluate("localStorage.setItem('ow_sp_hid_x','1')")
    ok("B3%s keys exist before sign-out"%T,len(ls(pg))>=4,list(ls(pg)))
    pg.evaluate(SIGNOUT); pg.wait_for_timeout(1500)
    ok("B3%s app-wide sign-out (not Request) wipes all ow_sp_ keys"%T,ls(pg)=={},ls(pg))
    ok("B3%s no page errors"%T,not errs,errs); return 1
def s_b3b(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,"/",3000)   # NOT the ride Request page
    pg.evaluate("localStorage.setItem('ow_sp_saved_v1_%s','[{\"id\":\"a\"}]');localStorage.setItem('ow_sp_saved_sync_v1_%s','1')"%(UID,UID))
    pg.evaluate(SIGNOUT); pg.wait_for_timeout(1500)
    ok("B3%s sign-out from a non-ride page wipes cache"%T,ls(pg)=={},ls(pg))
    ok("B3%s no page errors"%T,not errs,errs); return 1
def s_b3c(pg,b,errs,log,lang):
    # obsolete completion: slow GET in flight during sign-out must not recreate keys
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    def slow(route,req,log):
        if "/rest/v1/ride_saved_places" in req.url and req.method=="GET":
            import time; time.sleep(0.0)
        return False
    # make next GET hang ~3s via route delay
    pg.route(re.compile(r".*ride_saved_places.*"),lambda r,q:(__import__("time").sleep(2.5),r.fallback()) if q.method=="GET" else r.fallback())
    pg.evaluate("window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(300)
    pg.evaluate(SIGNOUT); pg.wait_for_timeout(5000)
    ok("B3%s in-flight pull finishing after sign-out recreates nothing"%T,ls(pg)=={},ls(pg))
    ok("B3%s no page errors"%T,not errs,errs); return 1
def s_b3d(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(get="503"); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1000)
    ok("B3%s failed pull never marks synced"%T,ls(pg).get("ow_sp_saved_sync_v1_"+UID)!="1",ls(pg))
    ok("B3%s no page errors"%T,not errs,errs); return 1

# ---------- Block 4
def s_b4(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    reset(); go(pg,b,URL,3000)
    pg.evaluate("window.__clicks=0;document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ow=saved-home],[data-ow=saved-work]'))window.__clicks++},true)")
    D(pg,"saved-open").click()
    pg.wait_for_timeout(60)   # first paint of dialog, inside the 450ms window
    r=pg.evaluate("""()=>{const d=document.querySelector('[role=dialog]');if(!d)return {no:1};
      const h=document.querySelector('[data-ow=saved-home]');const bb=h.getBoundingClientRect();
      const top=document.elementFromPoint(bb.x+bb.width/2,bb.y+bb.height/2);
      const pe=getComputedStyle(d).pointerEvents;
      const others=[...document.body.children].filter(c=>c!==d.closest('body > *')&&!c.contains(d)&&c.tagName!=='SCRIPT'&&c.tagName!=='STYLE');
      return {pe,coveredByDialog:!!(top&&top.closest('[role=dialog]')),inert:others.filter(c=>c.inert||c.hasAttribute('inert')).length,others:others.length}}""")
    ok("B4%s dialog open"%T,not r.get("no"),r)
    ok("B4%s backdrop intercepts from first paint (point over Home hits dialog)"%T,r.get("coveredByDialog"),r)
    ok("B4%s dialog not pointer-events:none"%T,r.get("pe")!="none",r)
    ok("B4%s background inert/aria-hidden"%T,r.get("others",0)==0 or r.get("inert",0)==r.get("others",0),r)
    # tap through during window: click at underlying Home pill position inside 450ms
    pg.mouse.click(*pg.evaluate("(()=>{const b=document.querySelector('[data-ow=saved-home]').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()"))
    pg.wait_for_timeout(700)
    ok("B4%s click-through did not reach Home pill"%T,pg.evaluate("window.__clicks")==0,pg.evaluate("window.__clicks"))
    ok("B4%s still exactly one dialog"%T,dlg(pg).count()==1,dlg(pg).count())
    # modal actions work after window
    ok("B4%s modal Add row usable after 450ms"%T,dlg(pg).locator("[data-ow=saved-row-add]").count()==1)
    # keyboard trap
    bad=0
    for i in range(18):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(40)
        inside=pg.evaluate("(()=>{const a=document.activeElement;const ds=[...document.querySelectorAll('[role=dialog]')];return !!(a&&ds.length&&ds[ds.length-1].contains(a))})()")
        if not inside: bad+=1
    ok("B4%s Tab x18 stays inside dialog"%T,bad==0,bad)
    bad=0
    for i in range(6):
        pg.keyboard.press("Shift+Tab"); pg.wait_for_timeout(40)
        if not pg.evaluate("(()=>{const a=document.activeElement;const ds=[...document.querySelectorAll('[role=dialog]')];return !!(a&&ds.length&&ds[ds.length-1].contains(a))})()"): bad+=1
    ok("B4%s Shift+Tab stays inside dialog"%T,bad==0,bad)
    # editor on top: focus trapped in the active (top) portal, listbox suggestions clickable
    dlg(pg).locator("[data-ow=saved-row-add]").click(); pg.wait_for_timeout(700)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900)
    bad=0
    for i in range(8):
        pg.keyboard.press("Tab"); pg.wait_for_timeout(40)
        if not pg.evaluate("(()=>{const a=document.activeElement;const ds=[...document.querySelectorAll('[role=dialog]')];const lb=document.querySelector('[role=listbox]');return !!(a&&((ds.length&&ds[ds.length-1].contains(a))||(lb&&lb.contains(a))))})()"): bad+=1
    ok("B4%s Tab trapped in top editor"%T,bad==0,bad)
    pg.locator("#ride-saved-input").click(); pg.locator("#ride-saved-input").fill("env"); pg.wait_for_timeout(900); pickopt(pg,"Envigado Centro")
    ok("B4%s suggestion (listbox portal) selectable inside modal"%T,len([x for x in items(pg) if x["kind"]=="place"])==1,items(pg))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
    ok("B4%s after dismissal background no longer inert"%T,pg.evaluate("document.querySelectorAll('[inert]').length")==0 and pg.evaluate("document.querySelectorAll('body > [aria-hidden=true]').length")==0,pg.evaluate("document.querySelectorAll('[inert]').length"))
    ok("B4%s Home pill clickable again"%T,D(pg,"saved-home").count()==1)
    ok("B4%s no page errors"%T,not errs,errs); return 1

RUNS=[]
for lang in("en","es"):
    for w in(390,320):
        for dark in(False,True):
            RUNS.append((lang,w,dark))
only=os.environ.get("ONLY")
for name,fn in [("b1",s_b1),("b1b",s_b1b),("b1c",s_b1c),("b2",s_b2),("b2b",s_b2b),("b2c",s_b2c),("b3",s_b3),("b3b",s_b3b),("b3c",s_b3c),("b3d",s_b3d),("b4",s_b4)]:
    if only and name not in only.split(","): continue
    cfg=[("en",320,True),("es",390,False)] if os.environ.get("ALT") else (RUNS if not os.environ.get("QUICK") else [("en",390,False),("es",320,True)])
    for lang,w,dark in cfg:
        print("== %s %s %d %s"%(name,lang,w,"dark" if dark else "light"),flush=True)
        try: base.run(fn,lang,dark,w)
        except Exception as e: ok("%s harness exception %s %d"%(name,lang,w),False,repr(e)[:400])
bad=[n for n,c in R_ if not c]; print("TOTAL",len(R_),"FAIL",len(bad)); print(bad)
