from playwright.sync_api import sync_playwright
import json,urllib.request,os,time
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []),flush=True)
B="http://127.0.0.1:56225"
def post(p,o=None):
    r=urllib.request.Request(B+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
OUT=os.environ.get("OUT","/tmp/v15w/res/shots");os.makedirs(OUT,exist_ok=True)
NEWER={"en":"newer save","co":"guardado más reciente"};RETRY={"en":"could not save the category","co":"no pudimos guardar la categoría"}
def wait_held(pg,ms=4000):
    t=time.time()
    while time.time()-t<ms/1000:
        if post("/state")["held"]:return True
        pg.wait_for_timeout(50)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    def newctx(dark): return b.new_context(viewport={"width":390,"height":640},color_scheme="dark" if dark else "light")
    def url(lang,dark,mode="std"): return f"{B}/index.html?lang={lang}&mode={mode}"+("&dark=1" if dark else "")
    def open_(pg,lang,dark,mode="std",errs=None):
        pg.goto(url(lang,dark,mode));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(350)
    fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
    for lang,t1,t2 in (("en","Photographer","Accountant"),("co","Odontólogo","Contador")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}";errs=[]
        for rel in (1.65,6.19):
            # ---- Max repro, standalone, REAL navigation: Done -> /yourworld -> reopen (new page load)
            post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
            ctx=newctx(dark);pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
            open_(pg,lang,dark);pg.fill("#ow-prof",t1);pg.click("#save");chk(wait_held(pg),f"S1 {tag} {rel}s first title PATCH held at the server")
            pg.evaluate("window.__cfg.wd=600");pg.click("#done");pg.wait_for_url("**/yourworld.html",timeout=5000)
            chk("yourworld" in pg.url,f"S1 {tag} {rel}s Done left the editor (new document /yourworld)")
            pg.goto(url(lang,dark));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(350)
            pg.fill("#ow-prof",t2);pg.select_option("select","music");t0=time.time();pg.click("#save");pg.wait_for_function("document.querySelector('#saved').innerText==='1'",timeout=8000)
            row=post("/row");chk(row["title"]==t2 and row["cat"]=="music","S1 %s %ss second save committed title and Music"%(tag,rel),row)
            time.sleep(max(0,rel-(time.time()-t0)));post("/release");pg.wait_for_timeout(900);row=post("/row")
            chk(row["title"]==t2 and row["cat"]=="music" and row["man"],f"S1 {tag} {rel}s late old PATCH did not overwrite the title; Music kept",row)
            chk(pg.inner_text("#saved")=="1" and pg.inner_text("#busy")=="",f"S1 {tag} {rel}s newer page still shows Saved and is idle")
            if rel==6.19:pg.screenshot(path=f"{OUT}/s1_{tag}.png")
            ctx.close()
        # ---- guided About: ordinary reload while the first write is held
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
        ctx=newctx(dark);pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)));open_(pg,lang,dark,"guided");pg.fill("#ow-prof",t1);pg.click("#cont");chk(wait_held(pg),f"G1 {tag} guided first PATCH held")
        pg.reload();pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(350);pg.fill("#ow-prof",t2);pg.select_option("select","music");pg.click("#cont");pg.wait_for_function("document.querySelector('#adv').innerText==='1'",timeout=8000)
        time.sleep(1.65);post("/release");pg.wait_for_timeout(900);row=post("/row")
        chk(row["title"]==t2 and row["cat"]=="music","G1 %s guided reload: old title did not overwrite, category kept"%tag,row);ctx.close()
        # ---- failed (503) corrective write: no Saved, message, no success
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"failCat":True})
        ctx=newctx(dark);pg=ctx.new_page();open_(pg,lang,dark);pg.fill("#ow-prof",t2);pg.select_option("select","music");pg.click("#save");pg.wait_for_timeout(1200)
        chk(pg.inner_text("#saved")=="" and RETRY[lang] in pg.inner_text("#msg") and pg.inner_text("#busy")=="" and fits(pg),f"F1 {tag} 503 on category write: no Saved, localized error, idle, fits 390px",pg.inner_text("#msg"))
        pg.screenshot(path=f"{OUT}/f1_{tag}.png");ctx.close();post("/ctl",{"failCat":False})
        # ---- Done while Saving waits for the save to settle, then leaves
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
        ctx=newctx(dark);pg=ctx.new_page();open_(pg,lang,dark);pg.fill("#ow-prof",t1);pg.click("#save");wait_held(pg);pg.click("#done");pg.wait_for_timeout(1200)
        chk("index.html" in pg.url,f"D1 {tag} Done waits while the save is unsettled");post("/release");pg.wait_for_url("**/yourworld.html",timeout=6000)
        chk("yourworld" in pg.url,f"D1 {tag} Done leaves once the save settled");ctx.close()
        # ---- two tabs: older save held in tab A, newer saved in tab B; A shows 'newer save' message, no Saved
        post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
        ctx=newctx(dark);A=ctx.new_page();open_(A,lang,dark);A.fill("#ow-prof",t1);A.click("#save");wait_held(A)
        Bp=ctx.new_page();open_(Bp,lang,dark);Bp.fill("#ow-prof",t2);Bp.select_option("select","music");Bp.click("#save");Bp.wait_for_function("document.querySelector('#saved').innerText==='1'",timeout=8000)
        post("/release");A.wait_for_timeout(900);row=post("/row")
        chk(A.inner_text("#saved")=="" and NEWER[lang] in A.inner_text("#msg") and A.inner_text("#busy")=="" and fits(A),f"T1 {tag} older tab: newer-save message, no Saved, idle, fits 390px",A.inner_text("#msg"))
        chk(row["title"]==t2 and row["cat"]=="music",f"T1 {tag} newer tab's title and Music kept",row);A.screenshot(path=f"{OUT}/t1_{tag}.png");ctx.close()
        chk(not errs,f"E {tag} no page errors",errs[:2])
    b.close()
print(f"RESULT {n-bad}/{n} passed");raise SystemExit(1 if bad else 0)
