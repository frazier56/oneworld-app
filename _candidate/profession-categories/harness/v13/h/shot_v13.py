from playwright.sync_api import sync_playwright
import sys,json,urllib.request,os
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []),flush=True)
def post(p,o=None):
    r=urllib.request.Request("http://127.0.0.1:56124"+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
H="file:///dev/shm/w13/h/index.html";OUT=os.environ.get("OUT","/dev/shm/w13/shots");os.makedirs(OUT,exist_ok=True)
RETRY={"en":"could not save the category","co":"no pudimos guardar la categoría"}
RESET={"readErr":None,"bCommit":None,"lateDelay":0,"denyReadCat":False,"denyWriteCat":False,"clsFail":False,"readDelay":0,"holdRB":False,"holdInit":False,"wrote":False,"held":False,"cls":{"category":"wellness","confidence":0.9}}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    def page(lang,dark,errs,mode="std"):
        ctx=b.new_context(viewport={"width":390,"height":640});pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" and "favicon" not in m.text else None)
        pg.goto(f"{H}?lang={lang}&mode={mode}"+("&dark=1" if dark else ""));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(300);return ctx,pg
    sel=lambda pg:pg.eval_on_selector("select","e=>e.value")
    fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
    for lang,title,slug in (("en","Photographer","photo"),("co","Odontólogo","dental")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}";errs=[]
        # ---- Max hold (standalone): A held in category read-back; Music picked; B (forced) rejected; A released
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdRB":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500)
        chk(pg.is_disabled("#save") and pg.inner_text("#busy")=="1",f"C1a {tag} Save is disabled/pending while the category confirmation is held",pg.inner_text("#busy"))
        pg.select_option("select","music");post("/ctl",{"denyWriteCat":True});pg.evaluate("()=>{window.__save()}");pg.wait_for_timeout(500)
        post("/release");pg.wait_for_timeout(900);row=post("/row")
        chk(pg.inner_text("#saved")=="" and sel(pg)=="music",f"C1b {tag} no Saved tick beside Music",pg.inner_text("#saved"),sel(pg))
        chk(RETRY[lang] in pg.inner_text("#msg") and fits(pg),f"C1c {tag} localized category error shown, fits 390px",pg.inner_text("#msg"))
        chk(row["cat"]==slug and pg.inner_text("#busy")=="" and not pg.is_disabled("#save"),f"C1d {tag} DB keeps A's {slug}; Save released",row,pg.inner_text("#busy"))
        pg.screenshot(path=f"{OUT}/c1_{tag}.png");ctx.close()
        # ---- ordinary save: pending then Saved, screen == committed
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdRB":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(400);pend=pg.inner_text("#saved")==""and pg.inner_text("#busy")=="1"
        post("/release");pg.wait_for_timeout(700);row=post("/row")
        chk(pend and pg.inner_text("#saved")=="1" and sel(pg)==slug and row["cat"]==slug and pg.inner_text("#busy")=="",f"C2 {tag} ordinary save: pending, then Saved with committed {slug}",pend,row,sel(pg));pg.screenshot(path=f"{OUT}/c2_{tag}.png");ctx.close()
        # ---- B succeeds while A held: only B ticks; A's release changes nothing
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdRB":True})
        ctx,pg=page(lang,dark,errs);pg.fill("#ow-prof",title);pg.click("#save");pg.wait_for_timeout(500);pg.select_option("select","music");pg.evaluate("()=>{window.__save()}");pg.wait_for_timeout(700)
        s1=(pg.inner_text("#saved"),sel(pg));post("/release");pg.wait_for_timeout(800);row=post("/row")
        chk(row["cat"]=="music" and sel(pg)=="music" and pg.inner_text("#saved")=="1" and pg.inner_text("#msg")=="" and pg.inner_text("#busy")=="",f"C3 {tag} B succeeded; A released later: Music shown, Saved, no message",row,s1,sel(pg),pg.inner_text("#msg"));ctx.close()
        # ---- guided (Max evidence 2): Continue A held; Music; Continue B rejected (category PATCH fails); release A
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdRB":True})
        ctx,pg=page(lang,dark,errs,"guided");pg.fill("#ow-prof","Chef" if lang=="en" else "Cocinero");pg.click("#cont");pg.wait_for_timeout(500);pg.select_option("select","music");post("/ctl",{"denyWriteCat":True});pg.evaluate("()=>{window.__tap()}");pg.wait_for_timeout(500)
        post("/release");pg.wait_for_timeout(900);row=post("/row")
        chk(pg.inner_text("#adv")=="0" and RETRY[lang] in pg.inner_text("#msg") and row["cat"]=="food" and fits(pg),f"C4 {tag} guided: superseded Continue does not advance; B's failure shown; Food stored",pg.inner_text("#adv"),pg.inner_text("#msg"),row)
        pg.screenshot(path=f"{OUT}/c4_{tag}.png");ctx.close()
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdRB":True})
        ctx,pg=page(lang,dark,errs,"guided");pg.fill("#ow-prof","Chef" if lang=="en" else "Cocinero");pg.click("#cont");pg.wait_for_timeout(500);pg.select_option("select","music");pg.evaluate("()=>{window.__tap()}");pg.wait_for_timeout(700);a1=pg.inner_text("#adv")
        post("/release");pg.wait_for_timeout(800);row=post("/row")
        chk(a1=="0" and pg.inner_text("#adv")=="1" and row["cat"]=="music",f"C5 {tag} guided: B waits for A to settle (queued), then advances exactly once",a1,pg.inner_text("#adv"),row);ctx.close()
        # ---- v13: Max's v12 hold. A's initial title/profile PATCH is received by the server and held; Done; re-open in the same tab; save B + Music; A completes late
        tA,tB=(("Photographer","Wedding DJ") if lang=="en" else ("Fotógrafo","DJ de bodas"))
        for mode in ("forced","wait"):
            post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdInit":True})
            ctx,pg=page(lang,dark,errs);pg.evaluate("()=>{window.__cfg.wq=%d}"%(500 if mode=="forced" else 6000))
            pg.fill("#ow-prof",tA);pg.click("#save");pg.wait_for_timeout(600)
            chk(pg.is_disabled("#save") and pg.inner_text("#busy")=="1",f"C6a {tag} {mode}: A's initial PATCH held, Save pending")
            pg.click("#done");pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(300)
            pg.fill("#ow-prof",tB);pg.select_option("select","music");pg.click("#save")
            if mode=="forced":
                pg.wait_for_function("document.querySelector('#saved').innerText==='1'",timeout=5000);post("/releaseInit");pg.wait_for_timeout(1800)
            else:
                pg.wait_for_timeout(1200);r0=post("/row");chk(r0["title"]=="Electrician",f"C6b {tag}: B is not sent while A's write is unsettled",r0)
                post("/releaseInit");pg.wait_for_function("document.querySelector('#saved').innerText==='1'",timeout=8000);pg.wait_for_timeout(600)
            row=post("/row")
            chk(row["title"]==tB and row["cat"]=="music" and pg.input_value("#ow-prof")==tB and sel(pg)=="music" and pg.inner_text("#saved")=="1" and pg.inner_text("#msg")=="" and pg.inner_text("#busy")=="" and fits(pg),f"C6c {tag} {mode}: after A completes late the DB and the screen keep B + Music, Saved",row,pg.input_value("#ow-prof"),sel(pg),pg.inner_text("#msg"))
            pg.screenshot(path=f"{OUT}/c6_{mode}_{tag}.png")
            pg.click("#done");pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(900)
            chk(pg.input_value("#ow-prof")==tB and sel(pg)=="music",f"C6d {tag} {mode}: re-opening shows B + Music",pg.input_value("#ow-prof"),sel(pg));ctx.close()
        # guided About: the same race
        for mode in ("forced","wait"):
            post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",RESET);post("/ctl",{"holdInit":True})
            ctx,pg=page(lang,dark,errs,"guided");pg.evaluate("()=>{window.__cfg.wq=%d}"%(500 if mode=="forced" else 6000))
            pg.fill("#ow-prof",tA);pg.click("#cont");pg.wait_for_timeout(600);pg.click("#done");pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(300)
            pg.fill("#ow-prof",tB);pg.select_option("select","music");pg.click("#cont")
            if mode=="forced":
                pg.wait_for_function("document.querySelector('#adv').innerText==='1'",timeout=5000);post("/releaseInit");pg.wait_for_timeout(1800)
            else:
                pg.wait_for_timeout(1200);chk(pg.inner_text("#adv")=="0" and post("/row")["title"]=="Electrician",f"C7a {tag}: guided B is not sent/advanced while A's write is unsettled")
                post("/releaseInit");pg.wait_for_function("document.querySelector('#adv').innerText==='1'",timeout=8000);pg.wait_for_timeout(600)
            row=post("/row")
            chk(row["title"]==tB and row["cat"]=="music" and pg.inner_text("#adv")=="1" and pg.inner_text("#msg")=="",f"C7b {tag} {mode}: guided: after A completes late B's title + Music stand, advanced once",row,pg.inner_text("#adv"),pg.inner_text("#msg"))
            pg.screenshot(path=f"{OUT}/c7_{mode}_{tag}.png");ctx.close()
        chk(not errs,f"no page errors {tag}",errs)
    b.close()
print(f"UI RESULT {n-bad}/{n} pass, {bad} fail");sys.exit(1 if bad else 0)
