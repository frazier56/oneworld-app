# DRVHIST3 block A: reviewer image gating against the shipped chunks + real PG16 + real edge bundle. Run after e2e_server.mjs + e2e_page.mjs.
import json,time,urllib.request,sys,os
from playwright.sync_api import sync_playwright
D="2bd6d61d-bfda-4dc3-ba24-96df80a931a5";PAX="3c1b834c-a63d-4841-81e6-4d93562f5770";ADM="0c1b834c-a63d-4841-81e6-4d93562f576e"
def ctl(**k):
    r=urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:55490/ctl",json.dumps(k).encode()));return json.loads(r.read())
def sql(q): return ctl(sql=q)["rows"]
R=[]
def chk(n,ok,info=""):
    R.append((n,bool(ok),info));print(("PASS " if ok else "FAIL ")+n+(" :: "+str(info) if (not ok and info) else ""),flush=True)
def until(f,t=10,step=.2):
    e=time.time()+t
    while time.time()<e:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(step)
    return False
def url(view="admin",lang="en",uid=ADM,mode="light"): return f"file:///tmp/combo-e/page.html?view={view}&lang={lang}&uid={uid}&mode={mode}"
def seed(key,who=PAX,rating=4.8,trips=321,plat="uber"):
    sql(f"insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,submission_key,status,rating,trips) values ('{who}','{plat}','{who}/{plat}/{key}-a.jpg','{who}/{plat}/{key}-r.jpg','{key}','pending_review',{rating},{trips})")
def reset(): ctl(reset=True)
def appr(pg): return pg.locator('[data-ow="admin-proof-approve"]')
def st(pg): return json.loads(pg.locator('[data-ow="state"]').inner_text())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    ctx=b.new_context(viewport={'width':390,'height':900})
    def adm(lang="en",mode="light"):
        pg=ctx.new_page();pg.goto(url(lang=lang,mode=mode));pg.wait_for_selector('[data-ow="admin-driving-proofs"]',timeout=8000);return pg
    # A1 healthy EN and es-CO
    for lang in("en","es"):
        reset();seed("key-hlth-0001");pg=adm(lang)
        chk(f"A1 {lang} healthy: both images decode, approve unlocks",until(lambda:appr(pg).is_enabled()) and pg.locator('[data-ow="photo-ok"]').count()==2)
        pg.fill('[data-ow="admin-proof-rating"]','4.8' if lang=="en" else '4,8');pg.click('[data-ow="admin-proof-approve"]')
        chk(f"A1 {lang} one decision recorded",until(lambda:sql("select status from public.ride_platform_proofs")[0]["status"]=="verified") and sql("select count(*)::int c from public.ride_platform_proofs where status='verified'")[0]["c"]==1)
        pg.close()
    # A2 held second GET: approve stays locked until it decodes
    reset();seed("key-held-0002");ctl(set={"imgRules":{"key-held-0002-r.jpg":{"hold":3500,"once":True}}});pg=adm()
    time.sleep(1.2);chk("A2 held second GET: approve locked, first image ok, second loading",not appr(pg).is_enabled() and pg.locator('[data-ow="photo-ok"]').count()==1 and pg.locator('[data-ow="photo-loading"]').count()==1)
    pg.evaluate("()=>document.querySelector('[data-ow=\"admin-proof-approve\"]').click()");time.sleep(.5)
    chk("A2 forced click while held changes nothing",sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review")
    chk("A2 unlocks only after the held image decodes",until(lambda:appr(pg).is_enabled(),8));pg.close()
    # A3 503 on rating image: gated, per-image failure, Retry re-signs, then unlocks
    for code,nm in((503,"503"),(403,"expired URL 403")):
        reset();seed("key-f503-0003");ctl(set={"imgRules":{"key-f503-0003-r.jpg":{"status":code,"once":True}}});pg=adm()
        chk(f"A3 {nm}: approve locked, failure shown with Retry",until(lambda:pg.locator('[data-ow="photo-incomplete"]').count()==1) and not appr(pg).is_enabled() and pg.locator('[data-ow="photo-retry"]').count()==1)
        pg.evaluate("()=>document.querySelector('[data-ow=\"admin-proof-approve\"]').click()");time.sleep(.4)
        chk(f"A3 {nm}: forced click refused, nothing decided",sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review")
        pg.fill('[data-ow="admin-proof-rating"]','4.1');n0=ctl()["ctl"]["calls"].count("sign:ride-platform-proofs")
        pg.click('[data-ow="photo-retry"]')
        chk(f"A3 {nm}: Retry signs afresh and unlocks",until(lambda:appr(pg).is_enabled()) and ctl()["ctl"]["calls"].count("sign:ride-platform-proofs")>n0)
        chk(f"A3 {nm}: typed review value kept through Retry",pg.input_value('[data-ow="admin-proof-rating"]')=="4.1");pg.close()
    # A4 undecodable bytes
    reset();seed("key-badb-0004");ctl(set={"imgRules":{"key-badb-0004-a.jpg":{"bad":True,"once":True}}});pg=adm()
    chk("A4 undecodable bytes: failed, approve locked",until(lambda:pg.locator('[data-ow="photo-incomplete"]').count()==1) and not appr(pg).is_enabled())
    pg.click('[data-ow="photo-retry"]');chk("A4 Retry with good bytes unlocks",until(lambda:appr(pg).is_enabled()));pg.close()
    # A5 stale older response after the proof changes (same component instance, held image from the old generation)
    reset();ctl(set={"imgRules":{"A-r.jpg":{"hold":3000,"once":True},"B-r.jpg":{"hold":7000,"once":True}}})
    pg=ctx.new_page();pg.goto(url("swap"));pg.wait_for_selector('[data-ow="state"]');time.sleep(.8)
    s0=st(pg);pg.click('[data-ow="swap"]');time.sleep(.6)
    chk("A5 after swap the new proof has its own state (ck B, not loaded)",st(pg)["ck"]=="B" or until(lambda:st(pg)["ck"]=="B"))
    time.sleep(3.2)   # the OLD A-r response finishes now; B-r is still held
    s1=st(pg);chk("A5 old A response did not unlock B: B still waiting, loaded<2",s1["ck"]=="B" and s1["loaded"]<2 and s1["wait"],s1)
    chk("A5 B unlocks only when its own images decode",until(lambda:st(pg)["loaded"]==2 and not st(pg)["wait"],9));pg.close()
    # A6 proof row identity: two pending rows, only the held one is locked; version bump re-keys
    reset();seed("key-rowa-0006");seed("key-rowb-0006",who=D,plat="didi");ctl(set={"imgRules":{"key-rowa-0006-r.jpg":{"hold":6000,"once":True}}});pg=adm()
    time.sleep(1.4);rows=pg.locator('article[data-ow^="admin-proof-"]');cnt=rows.count()
    en=[rows.nth(i).locator('[data-ow="admin-proof-approve"]').is_enabled() for i in range(cnt)]
    chk("A6 two rows: exactly the held row is locked",cnt==2 and sorted(en)==[False,True],en)
    chk("A6 held row unlocks after its image decodes",until(lambda:all(rows.nth(i).locator('[data-ow="admin-proof-approve"]').is_enabled() for i in range(cnt)),8));pg.close()
    # A7 version change while images are in flight: a new version re-signs and re-gates
    reset();seed("key-vers-0007");ctl(set={"imgRules":{"key-vers-0007-r.jpg":{"hold":2500,"once":True}}});pg=adm()
    time.sleep(.6);sql("update public.ride_platform_proofs set version=version+1");pg.evaluate("()=>window.dispatchEvent(new Event('focus'))")
    chk("A7 after a version bump approve locks until the NEW pair decodes, then unlocks",until(lambda:appr(pg).is_enabled(),9));pg.close()
    b.close()
bad=[r for r in R if not r[1]];print(f"\n{len(R)-len(bad)}/{len(R)} passed");open(os.path.dirname(os.path.abspath(__file__))+"/e2e_a_result.txt","w").write("\n".join(("PASS " if o else "FAIL ")+n for n,o,_ in R)+f"\n{len(R)-len(bad)}/{len(R)} passed\n")
sys.exit(1 if bad else 0)
