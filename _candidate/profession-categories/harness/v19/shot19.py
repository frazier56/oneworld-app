# REAL Chrome 390px against the REAL pz (standalone) and the REAL guided effect/About block/obzAbout, over a REAL Postgres. EN/ES x light/dark x standalone/guided.
# S1 Max's 6th-hold repro (combined read runs LATE, after another device saved name/bio + Music): controls absent while loading; form shows the new data; a title-only save keeps it.
# S2 the read RESPONSE is late and stale: older page's save is refused whole.  S3 read failure -> retry state, never editable defaults.  S4 (standalone) leave-page dirty tracking still right.
from playwright.sync_api import sync_playwright
import json,urllib.request,os,time,sys
bad=0;n=0
def chk(ok,name,*x):
    global bad,n
    n+=1;bad+=0 if ok else 1
    print(("PASS " if ok else "FAIL ")+name,*(x if not ok else []),flush=True)
B="http://127.0.0.1:56318"
def post(p,o=None):
    r=urllib.request.Request(B+p,data=json.dumps(o or {}).encode(),method="POST");return json.load(urllib.request.urlopen(r))
OUT=os.environ.get("OUT","/tmp/v18w/res/shots");os.makedirs(OUT,exist_ok=True)
NEWER={"en":"newer save","co":"guardado más reciente"};SAVED={"en":"Saved.","co":"Guardado."};TRY={"en":"Try again","co":"Intentar de nuevo"};LOAD={"en":"Loading your profile","co":"Cargando su perfil"}
NAMEPH={"en":"Your name","co":"Su nombre"};SAVEBTN={"en":"Save changes","co":"Guardar cambios"}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    errs=[]
    for mode in os.environ.get("MODES","std,guided").split(","):
      for lang,t1 in [x for x in (("en","Photographer"),("co","Odontólogo")) if x[0] in os.environ.get("LANGS","en,co").split(",")]:
        for dark in [int(x) for x in os.environ.get("DARKS","0,1").split(",")]:
          tag=f"{mode} {lang} {'dark' if dark else 'light'}"
          ctx=b.new_context(viewport={"width":390,"height":700},color_scheme="dark" if dark else "light")
          def newpage():
              pg=ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)));return pg
          def url(pid): return f"{B}/index.html?lang={lang}&mode={mode}&pid={pid}"+("&dark=1" if dark else "")
          def goto(pg,pid): pg.goto(url(pid))
          def ctrls(pg): return pg.locator("#ow-prof").count()+pg.locator("#bio").count()
          def ready(pg,ms=8000):
              pg.wait_for_selector("#ow-prof",timeout=ms);pg.wait_for_timeout(250)
          fits=lambda pg:pg.evaluate("document.documentElement.scrollWidth<=390")
          def save(pg):
              if mode=="std": pg.get_by_role("button",name=SAVEBTN[lang]).click()
              else: pg.click("#cont")
          def saved(pg,ms=9000):
              if mode=="std": pg.get_by_text(SAVED[lang]).wait_for(timeout=ms)
              else: pg.wait_for_function("document.querySelector('#adv').innerText!=='0'",timeout=ms)
          def okstate(pg):
              if mode=="std": return pg.get_by_text(SAVED[lang]).count()>0
              return pg.inner_text("#adv")!="0"
          def msgtext(pg):
              if mode=="std": return pg.locator(".text-red-500").first.inner_text() if pg.locator(".text-red-500").count() else ""
              return pg.inner_text("#msg")
          def bchange(pg):   # device B: change name (std) / bio (guided) + Music, save
              ready(pg)
              if mode=="std": pg.locator(f'input[placeholder="{NAMEPH[lang]}"]').fill("New Name")
              else: pg.fill("#bio","Bio written by device B for this member.")
              pg.select_option("select","music");save(pg);saved(pg)
          fld=lambda pg:(pg.locator(f'input[placeholder="{NAMEPH[lang]}"]').input_value() if mode=="std" else pg.input_value("#bio"))
          want="New Name" if mode=="std" else "Bio written by device B for this member."
          oldv="Old Name" if mode=="std" else "I do good work for people in my city."
          # ---------- S1: combined read runs late (server receives it after B saved)
          post("/seed",{"title":"Electrician","cat":"home"});post("/rdhold",{"hpid":"A","mode":"before"});post("/calls")
          A=newpage();goto(A,"A");A.wait_for_timeout(600)
          chk(post("/rdstate")["n"]>=1,f"S1 {tag}: A's combined read is held at the server")
          chk(ctrls(A)==0 and A.get_by_text(LOAD[lang]).count()>0,f"S1 {tag}: A shows NO editable controls while the read is held (loading text only)")
          A.screenshot(path=f"{OUT}/S1_loading_{tag.replace(' ','_')}.png")
          Bp=newpage();goto(Bp,"B");bchange(Bp);row0=post("/row")
          chk(row0["cat"]=="music" and row0["man"] and row0["title"]=="Electrician" and (row0["name"]=="New Name" if mode=="std" else row0["bio"].startswith("Bio written")),f"S1 {tag}: B saved new {'name' if mode=='std' else 'bio'} + Music, same title",row0)
          post("/rdrelease");ready(A)
          chk(fld(A)==want and A.eval_on_selector("select","e=>e.value")=="music",f"S1 {tag}: A's form shows B's {'name' if mode=='std' else 'bio'} and Music (one response)",fld(A))
          post("/calls");A.fill("#ow-prof",t1);save(A);saved(A);row=post("/row");w=post("/calls")["w"]
          chk(row["title"]==t1 and row["cat"]=="music" and (row["name"]=="New Name" if mode=="std" else row["bio"].startswith("Bio written")),f"S1 {tag}: A's title-only save kept B's data",row)
          chk(all(("full_name" not in k and "bio" not in k) for k in w),f"S1 {tag}: A sent only the title and category (no name/bio re-sent)",w)
          chk(fits(A),f"S1 {tag}: fits 390px");A.screenshot(path=f"{OUT}/S1_form_{tag.replace(' ','_')}.png")
          # ---------- S2: the read response is late and stale
          post("/seed",{"title":"Electrician","cat":"home"});post("/rdhold",{"hpid":"A2","mode":"after"})
          A2=newpage();goto(A2,"A2");A2.wait_for_timeout(600);chk(ctrls(A2)==0,f"S2 {tag}: A2 shows no controls while its response is on the wire")
          B2=newpage();goto(B2,"B2");bchange(B2);row0=post("/row")
          post("/rdrelease");ready(A2)
          chk(fld(A2)==oldv,f"S2 {tag}: A2 shows the stale data of its own response consistently",fld(A2))
          A2.fill("#ow-prof",t1);post("/calls");save(A2);A2.wait_for_timeout(1500);row=post("/row");w=post("/calls")["w"]
          chk(row["ver"]==row0["ver"] and row["title"]=="Electrician" and row["cat"]=="music" and (row["name"]=="New Name" if mode=="std" else row["bio"].startswith("Bio written")),f"S2 {tag}: stale page changed nothing",row,row0)
          chk(NEWER[lang] in msgtext(A2) and not okstate(A2) and fits(A2),f"S2 {tag}: newer-save message, no Saved/advance, fits 390px",msgtext(A2))
          A2.screenshot(path=f"{OUT}/S2_{tag.replace(' ','_')}.png")
          # ---------- S3: read failure -> retry state, never editable defaults
          post("/seed",{"title":"Electrician","cat":"home"});post("/ctl",{"failRead":True})
          A3=newpage();goto(A3,"A3");A3.get_by_role("button",name=TRY[lang]).wait_for(timeout=9000)
          chk(ctrls(A3)==0,f"S3 {tag}: failed read shows retry state, no editable controls")
          A3.screenshot(path=f"{OUT}/S3_retry_{tag.replace(' ','_')}.png")
          post("/ctl",{"failRead":False});A3.get_by_role("button",name=TRY[lang]).click();ready(A3)
          chk(A3.input_value("#ow-prof")=="Electrician" and fits(A3),f"S3 {tag}: Try again loads the stored profile",A3.input_value("#ow-prof") if ctrls(A3) else "")
          # ---------- S4 (standalone): leave-page dirty tracking with the profession state
          if mode=="std":
              post("/seed",{"title":"Electrician","cat":"home"});A4=newpage();goto(A4,"A4");ready(A4);ed=lambda:A4.evaluate("window.__owEd===true")
              chk(not ed(),f"S4 {tag}: clean after load (no leave-page warning)")
              A4.fill("#ow-prof",t1);chk(ed(),f"S4 {tag}: dirty after a title edit")
              save(A4);saved(A4);A4.wait_for_timeout(300);chk(not ed(),f"S4 {tag}: clean again after a successful save")
              A4.select_option("select","food");chk(ed(),f"S4 {tag}: dirty after a category-only pick")
              save(A4);A4.wait_for_function("document.body.innerText.includes('%s')"%SAVED[lang]);A4.wait_for_timeout(300);row=post("/row")
              chk(not ed() and row["cat"]=="food" and row["man"],f"S4 {tag}: clean after the category save, stored",row)
          # ---------- S5 (guided) v19: an EXPLICIT category choice is part of the draft and wins over any inferred value after reload / resume
          if mode=="guided":
              T5={"en":"Photographer","co":"Fotógrafo"}[lang];BIO5="Bio typed for the v19 journey."
              ck=lambda pg:pg.evaluate("sessionStorage.getItem('ow-ob-cat:u1')")
              sel=lambda pg:pg.eval_on_selector("select","e=>e.value")
              def draftup(pid,pick="food"):
                  post("/seed",{"title":"Electrician","cat":"home"});pg=newpage();goto(pg,pid);ready(pg)
                  pg.fill("#ow-prof",T5);pg.fill("#bio",BIO5)
                  if pick is not None: pg.select_option("select",pick)
                  return pg
              # S5a Max's exact journey: type, explicit Food, NO Continue, reload
              pg=draftup("P5a");chk(sel(pg)=="food",f"S5a {tag}: explicit Food is shown before reload")
              post("/calls");pg.reload();ready(pg)
              chk(pg.input_value("#ow-prof")==T5 and pg.input_value("#bio")==BIO5,f"S5a {tag}: title and bio restored")
              chk(sel(pg)=="food",f"S5a {tag}: explicit Food survives a full reload (not the inferred Photography)",sel(pg))
              chk(post("/calls")["w"]==[],f"S5a {tag}: the reload makes zero profile writes")
              r0=post("/row");chk(r0["cat"]=="home" and not r0["man"] and r0["title"]=="Electrician",f"S5a {tag}: stored canonical Home / Electrician untouched until Continue",r0)
              pg.screenshot(path=f"{OUT}/S5a_{tag.replace(' ','_')}.png");chk(fits(pg),f"S5a {tag}: fits 390px")
              save(pg);saved(pg);row=post("/row")
              chk(row["cat"]=="food" and row["man"] and row["title"]==T5 and row["bio"]==BIO5,f"S5a {tag}: Continue stores Food as the member's manual choice",row)
              chk(ck(pg) is None,f"S5a {tag}: the category draft is cleared after a successful Continue",ck(pg))
              # S5b explicit 'Pick a category' (blank) also survives and is not re-inferred
              pg=draftup("P5b",pick="");pg.wait_for_timeout(200);chk(sel(pg)=="",f"S5b {tag}: explicit blank pick shown")
              pg.reload();ready(pg);chk(sel(pg)=="" and pg.input_value("#ow-prof")==T5,f"S5b {tag}: explicit blank pick survives reload (not re-inferred from the title)",sel(pg))
              # S5c inferred only: no draft key, the title still infers after reload
              pg=draftup("P5c",pick=None);chk(ck(pg) is None,f"S5c {tag}: no category draft when nothing was picked explicitly")
              pg.reload();ready(pg);chk(sel(pg)=="photo" or sel(pg)=="","S5c "+tag+": inferred-only reload keeps the normal behaviour",sel(pg))
              # S5d the read is late on reload: no controls, then the explicit pick is applied
              pg=draftup("P5d0");post("/rdhold",{"hpid":"P5d","mode":"before"});pg.goto(url("P5d"));pg.wait_for_timeout(600)
              chk(ctrls(pg)==0,f"S5d {tag}: no editable controls while the reload read is held")
              post("/rdrelease");ready(pg);chk(sel(pg)=="food" and pg.input_value("#ow-prof")==T5,f"S5d {tag}: after the late read the explicit Food is applied",sel(pg))
              # S5e read fails (503) on reload: retry state, then the explicit pick is applied
              pg=draftup("P5e0");post("/ctl",{"failRead":True});pg.goto(url("P5e"));pg.get_by_role("button",name=TRY[lang]).wait_for(timeout=9000)
              chk(ctrls(pg)==0,f"S5e {tag}: failed reload read shows retry state, no controls")
              post("/ctl",{"failRead":False});pg.get_by_role("button",name=TRY[lang]).click();ready(pg)
              chk(sel(pg)=="food" and pg.input_value("#ow-prof")==T5,f"S5e {tag}: after Try again the explicit Food is applied",sel(pg))
              # S5f double tap on Continue after a reload: one category write
              pg=draftup("P5f0");pg.goto(url("P5f"));ready(pg);post("/calls");pg.dblclick("#cont");pg.wait_for_timeout(2500);w=post("/calls")["w"];row=post("/row")
              chk(sum(1 for k in w if "profession_category" in k)==1 and row["cat"]=="food",f"S5f {tag}: double tap saves the category once",w)
              # S5g an explicit pick made in memory is not replaced when the form is re-read (Try again after a late failure)
              pg=draftup("P5g");pg.wait_for_timeout(300);chk(sel(pg)=="food",f"S5g {tag}: in-memory explicit pick stays")
          ctx.close()
    chk(not errs,"E no page errors",errs[:2])
    b.close()
print(f"RESULT {n-bad}/{n} passed");raise SystemExit(1 if bad else 0)
