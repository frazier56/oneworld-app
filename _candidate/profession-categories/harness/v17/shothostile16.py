# Real Chrome 390px, 3 separate hostile cases x EN/ES x standalone/guided x light/dark:
#  I = the page's initial version read is delayed (held at the server) while a newer save lands from another tab
#  T = the title PATCH of the older save is delayed;  C = the category PATCH of the older save is delayed
from playwright.sync_api import sync_playwright
import json,urllib.request,os,time,sys
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []),flush=True)
B="http://127.0.0.1:56226"
def post(p,o=None):
    r=urllib.request.Request(B+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
OUT=os.environ.get("OUT","/tmp/v17w/res/shots_h");os.makedirs(OUT,exist_ok=True)
NEWER={"en":"newer save","co":"guardado más reciente"}
def wait_held(pg,ms=4000):
    t=time.time()
    while time.time()-t<ms/1000:
        if post("/state")["held"]:return True
        pg.wait_for_timeout(50)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    errs=[]
    for mode in ("std","guided"):
      sv="#save" if mode=="std" else "#cont"; ok="#saved" if mode=="std" else "#adv"; okv=(lambda pg:pg.inner_text(ok)=="1") if mode=="std" else (lambda pg:pg.inner_text(ok)!="0")
      def wait_ok(pg):
          pg.wait_for_function("(()=>{const e=document.querySelector('%s');return e&&e.innerText!=='' && e.innerText!=='0'})()"%ok,timeout=9000)
      def okstate(pg): return pg.inner_text(ok) not in ("","0")
      for lang,t1,t2 in (("en","Photographer","Accountant"),("co","Odontólogo","Contador")):
        for dark in (0,1):
          tag=f"{mode} {lang} {'dark' if dark else 'light'}"
          def url(pid): return f"{B}/index.html?lang={lang}&mode={mode}&pid={pid}"+("&dark=1" if dark else "")
          def open_(pg,pid):
              pg.goto(url(pid));pg.wait_for_selector("#ow-prof");pg.wait_for_timeout(350)
          ctx=b.new_context(viewport={"width":390,"height":640},color_scheme="dark" if dark else "light")
          def newpage():
              pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)));return pg
          fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390 && document.querySelector('#msg').getBoundingClientRect().right<=390")
          # ---- I: initial version read delayed
          post("/seed",{"title":"Electrician","cat":"home"});post("/rdhold",{"pid":"A"})
          A=newpage();open_(A,"A");A.fill("#ow-prof",t1);A.click(sv);A.wait_for_timeout(500)
          chk(post("/rdstate")["n"]>=1,f"I {tag} the older page's version read is held at the server")
          Bp=newpage();open_(Bp,"B");Bp.fill("#ow-prof",t2);Bp.select_option("select","music");Bp.click(sv);wait_ok(Bp)
          row0=post("/row");chk(row0["title"]==t2 and row0["cat"]=="music","I %s newer tab saved title and Music"%tag,row0)
          post("/rdrelease");A.wait_for_timeout(1500);row=post("/row")
          chk(row["title"]==t2 and row["cat"]=="music" and row["man"] and row["ver"]==row0["ver"],f"I {tag} older page did NOT overwrite title/category, version unchanged",row,row0)
          chk(not okstate(A) and NEWER[lang] in A.inner_text("#msg") and A.inner_text("#busy" if mode=="std" else "#msg")!=None and fits(A),f"I {tag} older page: newer-save message, no Saved/advance, fits 390px",A.inner_text("#msg"))
          A.screenshot(path=f"{OUT}/I_{tag.replace(' ','_')}.png")
          # ---- K: category-only newer save (B keeps the original title), A edited title+Food while its version read is held
          post("/seed",{"title":"Electrician","cat":"home"});post("/rdhold",{"pid":"A4"})
          A4=newpage();open_(A4,"A4");A4.fill("#ow-prof",t1);A4.select_option("select","food");A4.click(sv);A4.wait_for_timeout(500)
          chk(post("/rdstate")["n"]>=1,f"K {tag} the older page's version read is held at the server")
          B4=newpage();open_(B4,"B4");B4.select_option("select","music");B4.click(sv);wait_ok(B4)
          row0=post("/row");chk(row0["title"]=="Electrician" and row0["cat"]=="music","K %s newer tab saved Music only, title unchanged"%tag,row0)
          post("/rdrelease");A4.wait_for_timeout(1800);row=post("/row")
          chk(row["title"]=="Electrician" and row["cat"]=="music" and row["ver"]==row0["ver"],f"K {tag} older page did NOT overwrite title/category, version unchanged",row,row0)
          chk(not okstate(A4) and NEWER[lang] in A4.inner_text("#msg") and fits(A4),f"K {tag} older page: newer-save message, no Saved/advance, fits 390px",A4.inner_text("#msg"))
          A4.screenshot(path=f"{OUT}/K_{tag.replace(' ','_')}.png")
          # ---- T: title PATCH of the older save delayed
          post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"hold":True})
          A2=newpage();open_(A2,"A2");A2.fill("#ow-prof",t1);A2.click(sv);chk(wait_held(A2),f"T {tag} older title PATCH held at the server")
          B2=newpage();open_(B2,"B2");B2.fill("#ow-prof",t2);B2.select_option("select","music");B2.click(sv);wait_ok(B2)
          post("/release");A2.wait_for_timeout(1200);row=post("/row")
          chk(row["title"]==t2 and row["cat"]=="music" and row["man"],f"T {tag} late older title PATCH did NOT overwrite",row)
          chk(not okstate(A2) and NEWER[lang] in A2.inner_text("#msg") and fits(A2),f"T {tag} older page: newer-save message, no Saved/advance, fits 390px",A2.inner_text("#msg"))
          # ---- C: category PATCH of the older save delayed
          post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"holdCat":True})
          A3=newpage();open_(A3,"A3");A3.fill("#ow-prof",t1);A3.select_option("select","dental");A3.click(sv);chk(wait_held(A3),f"C {tag} older category PATCH held at the server")
          B3=newpage();open_(B3,"B3");B3.fill("#ow-prof",t2);B3.select_option("select","music");B3.click(sv);wait_ok(B3)
          post("/release");A3.wait_for_timeout(1200);row=post("/row")
          chk(row["title"]==t2 and row["cat"]=="music" and row["man"],f"C {tag} late older category PATCH did NOT overwrite",row)
          chk(not okstate(A3) and NEWER[lang] in A3.inner_text("#msg") and fits(A3),f"C {tag} older page: newer-save message, no Saved/advance, fits 390px",A3.inner_text("#msg"))
          ctx.close()
    chk(not errs,"E no page errors",errs[:2])
    b.close()
print(f"RESULT {n-bad}/{n} passed");raise SystemExit(1 if bad else 0)
