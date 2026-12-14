from playwright.sync_api import sync_playwright
import json,urllib.request,os,time
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []),flush=True)
B="http://127.0.0.1:56226"
def post(p,o=None):
    r=urllib.request.Request(B+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
OUT=os.environ.get("OUT","/tmp/v17w/res/shots");os.makedirs(OUT,exist_ok=True)
NEWER={"en":"newer save","co":"guardado más reciente"};RETRY={"en":"could not save the category","co":"no pudimos guardar la categoría"}
def wait_held(pg,ms=4000):
    t=time.time()
    while time.time()-t<ms/1000:
        if post("/state")["held"]:return True
        pg.wait_for_timeout(50)
    return False
SKEW=lambda ms:"(()=>{const o=Date.now.bind(Date);Date.now=()=>o()+(%d)})()"%ms
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    def newctx(dark,skew=0):
        c=b.new_context(viewport={"width":390,"height":640},color_scheme="dark" if dark else "light")
        if skew:c.add_init_script(SKEW(skew))
        return c
    def url(lang,dark,mode="std"): return f"{B}/index.html?lang={lang}&mode={mode}"+("&dark=1" if dark else "")
    def open_(pg,lang,dark,mode="std"):
        pg.goto(url(lang,dark,mode));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(350)
    fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
    for lang,t1,t2 in (("en","Photographer","Accountant"),("co","Odontólogo","Contador")):
      for dark in (0,1):
        tag=f"{lang}_{'dark' if dark else 'light'}"
        for mode,sel,ok_sel in (("std","#save","#saved"),("guided","#cont","#adv")):
            fin=lambda pg:pg.wait_for_function("document.querySelector('%s').innerText==='1'"%ok_sel,timeout=8000)
            # C1: saved on a normal-clock device, reopened on a device whose clock is two minutes BEHIND
            post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":False})
            ca=newctx(dark,0);A=ca.new_page();open_(A,lang,dark,mode);A.fill("#ow-prof",t1);A.click(sel);fin(A)
            cb=newctx(dark,-120000);B2=cb.new_page();open_(B2,lang,dark,mode);B2.fill("#ow-prof",t2);B2.select_option("select","music");B2.click(sel)
            try:fin(B2);ok=True
            except Exception:ok=False
            row=post("/row");chk(ok and row["title"]==t2 and row["cat"]=="music",f"C1 {mode} {tag}: device with a clock two minutes behind saves title and Music",row,B2.inner_text("#msg"))
            chk(NEWER[lang] not in B2.inner_text("#msg") and fits(B2),f"C1 {mode} {tag}: no false newer-save warning, fits 390px",B2.inner_text("#msg"))
            if mode=="std":B2.screenshot(path=f"{OUT}/c1_{tag}.png")
            ca.close();cb.close()
            # C2: older request HELD on a device whose clock is two minutes AHEAD; other device saves newer title + Music; release
            post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
            ca=newctx(dark,120000);A=ca.new_page();open_(A,lang,dark,mode);A.fill("#ow-prof",t1);A.click(sel);chk(wait_held(A),f"C2 {mode} {tag}: faster-clock device's older first PATCH held at the server")
            cb=newctx(dark,0);B2=cb.new_page();open_(B2,lang,dark,mode);B2.fill("#ow-prof",t2);B2.select_option("select","music");B2.click(sel);fin(B2)
            post("/release");A.wait_for_timeout(1000);row=post("/row")
            chk(row["title"]==t2 and row["cat"]=="music" and row["man"],f"C2 {mode} {tag}: released older request did not overwrite title or category",row)
            chk(A.inner_text(ok_sel)!="1" and NEWER[lang] in A.inner_text("#msg") and fits(A),f"C2 {mode} {tag}: older device says a newer save exists, no Saved, fits 390px",A.inner_text("#msg"))
            if mode=="std":A.screenshot(path=f"{OUT}/c2_{tag}.png")
            ca.close();cb.close()
    b.close()
print(f"RESULT {n-bad}/{n} passed");raise SystemExit(1 if bad else 0)
