import os,sys,json,re
os.environ.setdefault('MAPSFILE','maps12.js'); os.environ.setdefault('ROOT','/tmp/sp6'); sys.path.insert(0,'/tmp/sp6t')
import base
from base import *
R_=[]
def ok(n,c,x=""):
    R_.append((n,bool(c))); print(("PASS " if c else "FAIL ")+n+(" :: "+str(x) if (not c and x!="") else ""),flush=True)
ST={"logout":0,"store":[],"post":"ok","absent":0,"del":"ok"}
I1="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; I2="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"; I3="cccccccc-cccc-4ccc-8ccc-cccccccccccc"
OTHER="99999999-9999-4999-8999-999999999999"
def hook(route,req,log):
    u=req.url
    if "/auth/v1/token" in u and ST.get("tok"):
        x=dict(SESSION); y=dict(USER); y["id"]=ST["tok"]; x["user"]=y; route.fulfill(status=200,headers=CORS,body=json.dumps(x)); return True
    if "/auth/v1/logout" in u:
        ST["logout"]+=1; route.fulfill(status=204,headers=CORS,body=""); return True
    if "/rest/v1/ride_saved_places" in u:
        m=req.method
        if ST.get("net")==0: route.abort("internetdisconnected"); return True
        if ST.get("absent"): route.fulfill(status=404,headers=CORS,body=json.dumps({"code":"PGRST205","message":"Could not find the table"})); return True
        if m=="GET": route.fulfill(status=200,headers=CORS,body=json.dumps(list(ST["store"]))); return True
        if m=="POST":
            if ST["post"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            b=json.loads(req.post_data or "[]"); b=b if isinstance(b,list) else [b]
            for r in b: ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
            route.fulfill(status=201,headers=CORS,body="[]"); return True
        if m=="DELETE": route.fulfill(status=204,headers=CORS,body=""); return True
        route.fulfill(status=200,headers=CORS,body="[]"); return True
    return False
base.HOOK[0]=hook
def reset(): ST.clear(); ST.update({"logout":0,"store":[],"post":"ok","absent":0,"del":"ok"})
def it(i,l="Parque Lleras, Medellín"): return {"id":i,"kind":"place","label":l,"c":"CO","cs":"place","lat":6.2,"lng":-75.56,"t":1}
def seed_js(uid=UID,items=(),out=None,dels=()):
    s="try{localStorage.setItem('ow.profile.nudge.v2.%s','1');localStorage.setItem('ow_sp_saved_v1_%s',%s);"%(UID,uid,json.dumps(json.dumps([it(i) for i in items])))
    if out is not None: s+="localStorage.setItem('ow_sp_saved_out_v1_%s',%s);"%(uid,json.dumps(json.dumps(list(out))))
    if dels: s+="localStorage.setItem('ow_sp_saved_del_v1_%s',%s);"%(uid,json.dumps(json.dumps(list(dels))))
    return s+"}catch(e){}"
def sp(pg): return pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ow_sp_'))")
def ad(pg): return pg.locator("[role=alertdialog]")
def so(pg,lang,settings=False):
    if settings: return pg.get_by_role("button",name="Sign out on all devices" if lang=="en" else "Cerrar sesión en todos los dispositivos",exact=True)
    return pg.get_by_role("button",name="Sign out" if lang=="en" else "Cerrar sesión",exact=True)
def anyway(pg,lang): return pg.get_by_role("button",name="Sign out anyway" if lang=="en" else "Cerrar sesión de todos modos")
def stay(pg,lang): return pg.get_by_role("button",name="Stay signed in" if lang=="en" else "Seguir con la sesión")
def go(pg,b,u,wait=2500):
    pg.goto(b+u,wait_until='domcontentloaded'); pg.wait_for_timeout(wait); I0[0]=pg.evaluate("document.querySelectorAll('body > [inert]').length")
def tag(lang,w): return "[%s/%d]"%(lang,w)
HOLD=[]
def hold_cleanup(pg,abort=False):
    HOLD.clear()
    pg.route(re.compile(r".*/SavedCleanup-Sph\d\.js.*"),(lambda r,q:r.abort()) if abort else (lambda r,q:HOLD.append(r)))
def rel(): 
    for r in HOLD:
        try: r.continue_()
        except Exception: pass
    HOLD.clear()
I0=[0]
def inert(pg): return pg.evaluate("document.querySelectorAll('body > [inert]').length")-I0[0]

def s_delayed(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[delayed cleanup]"; reset(); hold_cleanup(pg)
    go(pg,b,"/profile",2500)
    ok("p1%s cleanup module not loaded yet"%T,pg.evaluate("!window.__owSpClean"))
    so(pg,lang).click(); pg.wait_for_timeout(700)
    ok("p1%s sign-out asks first (no Auth call yet)"%T,ad(pg).count()==1 and ST["logout"]==0,(ad(pg).count(),ST["logout"]))
    ok("p1%s pending edit still on the phone"%T,len(sp(pg))>0,sp(pg))
    rel(); pg.wait_for_timeout(1200)
    ok("p1%s late cleanup load erases nothing while the dialog is open"%T,ad(pg).count()==1 and ST["logout"]==0 and len(sp(pg))>0,(ad(pg).count(),ST["logout"],sp(pg)))
    t=ad(pg).inner_text() if ad(pg).count() else ""
    ok("p1%s dialog language"%T,("Cerrar sesión" in t) if lang=="es" else ("Sign out" in t),t[:80])
    stay(pg,lang).tap() if ad(pg).count() else None; pg.wait_for_timeout(400)
    ok("p1%s Stay: session kept, data kept, focus back, UI live"%T,ad(pg).count()==0 and ST["logout"]==0 and len(sp(pg))>0 and inert(pg)==0 and pg.evaluate("(document.activeElement.textContent||'').trim().toLowerCase().startsWith(%s)"%("'sign out'" if lang=="en" else "'cerrar sesi'")),(ad(pg).count(),ST["logout"],inert(pg)))
    so(pg,lang).click(); pg.wait_for_timeout(400)
    g=anyway(pg,lang)
    if g.count(): g.dblclick()   # rapid double confirm
    pg.wait_for_timeout(2000)
    ok("p1%s confirm resumes the sign-out exactly once"%T,ST["logout"]==1,ST["logout"])
    ok("p1%s data wiped after consented sign-out"%T,len(sp(pg))==0,sp(pg))
    ok("p1%s no dialog / inert left"%T,ad(pg).count()==0 and inert(pg)==0)
    ok("p1%s no page errors"%T,not errs,errs)

def s_failed(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[cleanup import fails]"; reset(); hold_cleanup(pg,abort=True)
    go(pg,b,"/profile",2500)
    so(pg,lang).click(); pg.wait_for_timeout(700)
    ok("p2%s sign-out asks first although cleanup failed to load"%T,ad(pg).count()==1 and ST["logout"]==0,(ad(pg).count(),ST["logout"]))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ok("p2%s Escape = stay signed in, data kept"%T,ad(pg).count()==0 and ST["logout"]==0 and len(sp(pg))>0,(ST["logout"],sp(pg)))
    so(pg,lang).click(); pg.wait_for_timeout(400)
    if anyway(pg,lang).count(): anyway(pg,lang).tap()
    pg.wait_for_timeout(1800)
    ok("p2%s consented sign-out still runs once"%T,ST["logout"]==1,ST["logout"])
    ok("p2%s no page errors"%T,not errs,errs)

def s_settings(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[settings]"; reset(); hold_cleanup(pg,abort=True)
    go(pg,b,"/rides/settings",2500)
    so(pg,lang,True).click(); pg.wait_for_timeout(700)
    ok("p3%s Settings sign-out asks first"%T,ad(pg).count()==1 and ST["logout"]==0,(ad(pg).count(),ST["logout"]))
    pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.wait_for_timeout(100)
    foc=pg.evaluate("(document.activeElement.textContent||'')")
    ok("p3%s keyboard focus trapped in dialog"%T,bool(re.search(r"stay|sign out anyway|seguir|cerrar sesión de todos",foc,re.I)),foc)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ok("p3%s Escape keeps session, focus back on Settings button"%T,ad(pg).count()==0 and ST["logout"]==0 and pg.evaluate("document.activeElement.textContent").strip().startswith("Sign out" if lang=="en" else "Cerrar sesión"))
    so(pg,lang,True).focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
    ok("p3%s keyboard Enter opens dialog"%T,ad(pg).count()==1)
    anyway(pg,lang).focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(1800)
    ok("p3%s keyboard confirm resumes once"%T,ST["logout"]==1,ST["logout"])
    ok("p3%s no page errors"%T,not errs,errs)

def s_counts(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[counts]"; reset(); hold_cleanup(pg,abort=True)
    pg.add_init_script("try{localStorage.setItem('ow.profile.nudge.v2.%s','1')}catch(e){}"%UID); go(pg,b,"/profile",2500)
    def attempt(js,expect_dialog,n=None,name=""):
        pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ow_sp_')).forEach(k=>localStorage.removeItem(k));"+js)
        before=ST["logout"]; so(pg,lang).click(); pg.wait_for_timeout(500)
        has=ad(pg).count()==1
        if expect_dialog:
            txt=ad(pg).inner_text() if has else ""
            ok("p4%s %s dialog"%(T,name),has and (n is None or re.search(r"(^|\D)%d (saved-place change|cambio)"%n,txt)),(has,txt[:120]))
            if has: pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            ok("p4%s %s no Auth call on cancel"%(T,name),ST["logout"]==before)
        else:
            ok("p4%s %s no dialog, plain sign-out"%(T,name),not has and ST["logout"]==before+1,(has,ST["logout"]-before))
            pg.wait_for_timeout(500); go(pg,b,"/profile",2000)
    attempt(seed_js(items=[I1],out=[I1]),True,1,"one edit")
    attempt(seed_js(items=[I1,I2],out=[I1,I2]),True,2,"two edits")
    attempt(seed_js(items=[],dels=[I3]),True,1,"final DELETE (tombstone only)")
    attempt(seed_js(items=[I1],out=[]),False,None,"all uploaded (nothing pending)")
    attempt(seed_js(items=[],dels=[{"id":I3,"a":1}]),False,None,"acknowledged tombstone only")
    attempt(seed_js(uid=OTHER,items=[I1],out=[I1]),False,None,"another account's abandoned cache")
    ok("p4%s no page errors"%T,not errs,errs)

def s_xtab(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[two tabs]"; reset(); hold_cleanup(pg,abort=True)
    go(pg,b,"/profile",2500); so(pg,lang).click(); pg.wait_for_timeout(600)
    ok("p5%s tab A dialog open"%T,ad(pg).count()==1 and inert(pg)>0,(ad(pg).count(),inert(pg)))
    B=pg.context.new_page(); B.goto(b+"/profile",wait_until="domcontentloaded"); B.wait_for_timeout(2500)
    so(B,lang).click(); B.wait_for_timeout(500)
    if anyway(B,lang).count(): anyway(B,lang).click()
    B.wait_for_timeout(2500)
    ok("p5%s tab B confirmed once"%T,ST["logout"]==1,ST["logout"])
    ok("p5%s tab A: obsolete dialog dismissed"%T,ad(pg).count()==0,ad(pg).count())
    ok("p5%s tab A: inert + aria-hidden released, UI usable"%T,inert(pg)==0 and pg.evaluate("document.querySelectorAll('body > [aria-hidden=true]').length")==0,(inert(pg)))
    ok("p5%s tab A: no flag left, tab A made no sign-out call"%T,pg.evaluate("!window.__owSpDlg") and ST["logout"]==1,ST["logout"])
    pg.keyboard.press("Tab"); pg.wait_for_timeout(100)
    ok("p5%s tab A: keyboard no longer trapped"%T,pg.evaluate("!document.activeElement||!document.activeElement.closest('[data-ow-sp-dlg]')"))
    ok("p5%s no page errors"%T,not errs,errs); B.close()

def s_stale(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[stale route]"; reset(); hold_cleanup(pg,abort=True)
    go(pg,b,"/profile",2500); so(pg,lang).click(); pg.wait_for_timeout(500)
    pg.evaluate("history.pushState({}, '', '/rides/settings')"); pg.wait_for_timeout(800)
    ok("p6%s route change disposes the dialog"%T,ad(pg).count()==0 and inert(pg)==0 and ST["logout"]==0,(ad(pg).count(),inert(pg),ST["logout"]))
    pg.evaluate("history.pushState({}, '', '/profile')"); pg.wait_for_timeout(300)
    so(pg,lang).click(); pg.wait_for_timeout(500)
    ok("p6%s a later tap opens a fresh dialog (not wedged)"%T,ad(pg).count()==1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ok("p6%s no page errors"%T,not errs,errs)

def refresh(pg):
    pg.evaluate("""()=>{const k=Object.keys(localStorage).find(x=>/^sb-.*-auth-token$/.test(x));const s=JSON.parse(localStorage.getItem(k));s.expires_at=Math.floor(Date.now()/1000)+5;localStorage.setItem(k,JSON.stringify(s));Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}""")
    pg.wait_for_timeout(2000)
def s_owner(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])+"[owner change]"; reset(); hold_cleanup(pg,abort=True)
    go(pg,b,"/profile",2500); so(pg,lang).click(); pg.wait_for_timeout(500)
    ST["tok"]=UID; refresh(pg)
    ok("p7%s same owner token refresh keeps the dialog (no spurious cancel)"%T,ad(pg).count()==1 and ST["logout"]==0,(ad(pg).count(),ST["logout"]))
    anyway(pg,lang).click(); pg.wait_for_timeout(1800)
    ok("p7%s consent after a same-owner refresh still resumes once"%T,ST["logout"]==1,ST["logout"])
    reset(); go(pg,b,"/profile",2500); so(pg,lang).click(); pg.wait_for_timeout(500)
    ST["tok"]="22222222-2222-4222-8222-aaaaaaaaaaaa"; refresh(pg)
    ok("p7%s owner switched under the dialog: dialog gone, no sign-out, nothing erased"%T,ad(pg).count()==0 and ST["logout"]==0 and inert(pg)==0 and len(sp(pg))>0,(ad(pg).count(),ST["logout"],inert(pg),sp(pg)))
    ok("p7%s no page errors"%T,not errs,errs)

def s_real(pg,b,errs,log,lang,mode):
    T=tag(lang,pg.viewport_size["width"])+"[%s]"%mode; reset()
    if mode=="r503": ST["post"]="503"
    if mode=="404": ST["absent"]=1
    go(pg,b,"/rides/request?to="+D1,3000)
    if mode=="offline": ST["net"]=1; pg.context.set_offline(True); ST["net"]=0
    D=lambda n:pg.locator("[data-ow=%s]"%n)
    D("saved-home").click(); pg.wait_for_timeout(500)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("lau"); pg.wait_for_timeout(900)
    pg.locator("text=Laureles").last.click(); pg.wait_for_timeout(1500)
    k=sp(pg); ok("p8%s pending edit created on the phone"%T,any(x.startswith("ow_sp_saved_v1_") for x in k),k)
    pg.context.set_offline(False); ST["net"]=1
    if mode=="offline": ST["post"]="503"   # reconnected, server still failing: the offline edit stays pending
    pg.evaluate("localStorage.setItem('ow.profile.nudge.v2.%s','1')"%UID)
    pg.goto(b+"/profile",wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
    so(pg,lang).click(); pg.wait_for_timeout(600)
    ok("p8%s sign-out asks (edit not uploaded: %s)"%(T,mode),ad(pg).count()==1 and ST["logout"]==0,(ad(pg).count(),ST["logout"]))
    stay(pg,lang).click() if ad(pg).count() else None; pg.wait_for_timeout(300)
    ok("p8%s Stay keeps the edit"%T,len([x for x in sp(pg) if x.startswith("ow_sp_saved_v1_")])>0)
    ok("p8%s no page errors"%T,not errs,errs)

RUNS=[("en",390,False),("es",320,True),("en",320,True),("es",390,False)]
only=os.environ.get("ONLY"); seed=seed_js(items=[I1],out=[I1])
T_=[("delayed",s_delayed),("failed",s_failed),("settings",s_settings),("counts",s_counts),("xtab",s_xtab),("stale",s_stale),("owner",s_owner),
    ("r503",lambda *a:s_real(*a,"r503")),("n404",lambda *a:s_real(*a,"404")),("offline",lambda *a:s_real(*a,"offline"))]
REAL=("r503","n404","offline")
for name,fn in T_:
    if only and name not in only.split(","): continue
    runs=RUNS if not os.environ.get("QUICK") else RUNS[:2]
    for lang,w,dark in runs:
        print("== %s %s %d %s"%(name,lang,w,"dark" if dark else "light"),flush=True)
        try: base.run(fn,lang,dark,w,init=None if name in REAL or name=="counts" else seed)
        except Exception as e: ok("%s harness exception %s %d"%(name,lang,w),False,repr(e)[:400])
bad=[n for n,c in R_ if not c]; print("TOTAL",len(R_),"FAIL",len(bad)); print(bad)
