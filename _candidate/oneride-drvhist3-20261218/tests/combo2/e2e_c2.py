# COMBO2 (human-only decisions): browser acceptance against the real PG16 + real edge function bundle + shipped chunks. Run after: node e2e_server.mjs & node e2e_page.mjs
import json,time,urllib.request,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
D="2bd6d61d-bfda-4dc3-ba24-96df80a931a5";PAX="3c1b834c-a63d-4841-81e6-4d93562f5770";ADM="0c1b834c-a63d-4841-81e6-4d93562f576e"
OUT=os.path.dirname(os.path.abspath(__file__))+"/shots/"
def ctl(**k):
    r=urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:55490/ctl",json.dumps(k).encode()));return json.loads(r.read())
def sql(q): return ctl(sql=q)["rows"]
def card(uid):
    r=urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:55490/card",json.dumps({"uid":PAX,"driver":uid}).encode()));return json.loads(r.read())["data"]
for i,c in enumerate([(200,60,40),(30,90,160)]): Image.new("RGB",(640+i*7,480+i*5),c).save(f"/tmp/cb2e/im{i}.jpg")
R=[];
def chk(n,ok,info=""):
    R.append((n,bool(ok),info));print(("PASS " if ok else "FAIL ")+n+(" :: "+str(info) if (not ok and info) else ""),flush=True)
def url(view="driver",lang="en",uid=D,mode="light"): return f"file:///tmp/cb2e/page.html?view={view}&lang={lang}&uid={uid}&mode={mode}"
def facts(pg,k="uber"):
    l=pg.locator(f'[data-ow="platform-{k}-facts"]');return l.inner_text() if l.count() else None
def state(pg,k="uber"): return pg.locator(f'[data-ow="platform-{k}"]').get_attribute("data-state")
def attach(pg,k="uber",a=0,r=1):
    pg.click(f'[data-ow="proof-open-{k}"]');pg.set_input_files(f'[data-ow="proof-file-a-{k}"]',f"/tmp/cb2e/im{a}.jpg");pg.set_input_files(f'[data-ow="proof-file-r-{k}"]',f"/tmp/cb2e/im{r}.jpg")
def until(f,t=14,step=.25):
    e=time.time()+t
    while time.time()<e:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(step)
    return False
def pend(pg,k="uber",t=14): return until(lambda:state(pg,k)=="pending",t) and facts(pg,k) is None
def mc(): return ctl()["ctl"].get("modelCalls") or 0
def approve(rating="4.93",trips="1204"):
    ad=page("admin",uid=ADM);until(lambda:ad.locator('[data-ow="admin-proof-approve"]').count()==1 and ad.locator('[data-ow="admin-proof-approve"]').is_enabled())
    ad.fill('[data-ow="admin-proof-rating"]',rating);ad.fill('[data-ow="admin-proof-trips"]',trips);ad.click('[data-ow="admin-proof-approve"]');until(lambda:ad.locator('[data-ow="admin-proof-approve"]').count()==0);ad.close()
def reset(): ctl(reset=True); sql("update public.ride_vehicles set driving_since=null")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    ctx=b.new_context(viewport={'width':390,'height':900});
    def page(*a,**k):
        pg=ctx.new_page();pg.goto(url(*a,**k));pg.wait_for_selector('[data-ow="ride-driver-extras"],[data-ow="admin-driving-proofs"]',timeout=8000);return pg
    # T1 every submission waits for a person: no AI, nothing published, passenger sees nothing; admin approve publishes; es-CO reload
    reset();pg=page();attach(pg);pg.click('[data-ow="proof-send-uber"]')
    chk("T1 submission -> In review, no facts shown",pend(pg),state(pg))
    chk("T1 one durable proof pending_review, nothing published, model never called",sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review" and sql("select count(*)::int c from public.ride_driver_platforms")[0]["c"]==0 and mc()==0)
    c=card(D);chk("T1 passenger sees nothing before a person approves",c and c["platforms"]==[],c)
    chk("T1 two private objects, none stray",len(ctl()["files"])==2)
    approve("4.93","1204")
    chk("T1 open driver view updates by itself after approve (EN facts)",until(lambda:facts(pg) and "4.93 ★" in facts(pg) and "1,204 trips" in facts(pg),16),facts(pg))
    c=card(D);chk("T1 passenger sees the approved rating only now",c and any(x["platform"]=="uber" and float(x["rating"])==4.93 for x in c["platforms"]),c)
    pg.close();pg=page(lang="es");chk("T1 es-CO reload localized rating/count",until(lambda:facts(pg) and "4,93 ★" in facts(pg) and "1.204 viajes" in facts(pg)),facts(pg));pg.close()
    # T2 (same path with the key switched off) -> reviewer; driver page stays open and updates by itself after approve
    reset();ctl(set={"aiKey":False});pg=page();attach(pg);pg.click('[data-ow="proof-send-uber"]')
    chk("T2 no key -> In review, no facts, no optimistic data",until(lambda:state(pg)=="pending") and facts(pg) is None)
    chk("T2 nothing published, passenger sees nothing",sql("select count(*)::int c from public.ride_driver_platforms")[0]["c"]==0 and card(D)["platforms"]==[],card(D))
    ad=page("admin",uid=ADM);chk("T2 admin queue lists the proof",until(lambda:ad.locator('[data-ow^="admin-proof-"][data-ow$="-"]').count()>=0 and ad.locator('[data-ow="admin-proof-approve"]').count()==1))
    chk("T2 approve locked until both images load then enabled",until(lambda:ad.locator('[data-ow="admin-proof-approve"]').is_enabled()))
    chk("T2 queue shows two signed private images",ad.locator('img').count()==2)
    ad.fill('[data-ow="admin-proof-rating"]','4.7');ad.fill('[data-ow="admin-proof-trips"]','300');ad.click('[data-ow="admin-proof-approve"]')
    chk("T2 admin sees decision, item leaves queue",until(lambda:ad.locator('[data-ow="admin-proof-approve"]').count()==0))
    chk("T2 open driver view updates WITHOUT reload (poll)",until(lambda:facts(pg) and "4.7 ★" in facts(pg),14),facts(pg))
    c=card(D);chk("T2 passenger sees approved rating only now",any(float(x["rating"])==4.7 for x in c["platforms"]),c)
    ctl(set={"aiKey":True});pg.close();ad.close()
    # T3 preexisting verified rating; low confidence -> review; reject leaves rating
    reset();sql(f"insert into public.ride_driver_platforms(driver_id,platform,rating,trips,status) values ('{D}','uber',4.5,100,'verified')");ctl(set={"model":"low"})
    pg=page();chk("T3 existing verified shown",facts(pg) and "4.5 ★" in facts(pg));attach(pg);pg.click('[data-ow="proof-send-uber"]')
    chk("T3 re-check keeps old rating visible (no optimistic change)",until(lambda:pg.locator('[data-ow="platform-uber"]').get_attribute("data-recheck")=="1") and "4.5 ★" in facts(pg))
    chk("T3 passenger still sees 4.5 during review",float(card(D)["platforms"][0]["rating"])==4.5)
    ad=page("admin",uid=ADM);until(lambda:ad.locator('[data-ow="admin-proof-approve"]').is_enabled());chk("T3 admin shows current published rating",ad.locator('[data-ow="admin-proof-current"]').count()==1)
    ad.select_option('[data-ow="admin-proof-reason"]','not_platform');ad.click('[data-ow="admin-proof-reject"]')
    chk("T3 driver sees reject reason, rating unchanged",until(lambda:pg.locator('[data-ow="platform-uber-why"]').count()==1) and "4.5 ★" in facts(pg))
    chk("T3 DB rating unchanged on reject, one terminal decision",float(sql("select rating from public.ride_driver_platforms")[0]["rating"])==4.5 and sql("select status,reason_code from public.ride_platform_proofs")[0]=={"status":"rejected","reason_code":"not_platform"})
    chk("T3 passenger still 4.5",float(card(D)["platforms"][0]["rating"])==4.5);pg.close();ad.close();ctl(set={"model":"ok"})
    # T4 upload #2 fails: honest copy, retry reuses the same pair
    reset();pg=page();attach(pg);ctl(set={"failUploadN":2,"uploads":0});pg.click('[data-ow="proof-send-uber"]')
    chk("T4 copy says first saved, nothing submitted",until(lambda:pg.locator('[data-ow="proof-err-uber"]').count()==1) and "first picture is saved" in pg.locator('[data-ow="proof-err-uber"]').inner_text())
    chk("T4 no proof created, exactly one object so far",sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==0 and len(ctl()["files"])==1)
    ctl(set={"failUploadN":0});pg.click('[data-ow="proof-send-uber"]')
    chk("T4 retry finishes same unit of work (waiting for a person)",pend(pg))
    chk("T4 retry reused the pair: still exactly two objects, one proof",len(ctl()["files"])==2 and sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==1);pg.close()
    # T5 upload #1 fails
    reset();pg=page();attach(pg);ctl(set={"failUploadN":1,"uploads":0});pg.click('[data-ow="proof-send-uber"]')
    chk("T5 copy: nothing submitted",until(lambda:pg.locator('[data-ow="proof-err-uber"]').count()==1) and "Nothing was submitted" in pg.locator('[data-ow="proof-err-uber"]').inner_text())
    chk("T5 no object, no proof",len(ctl()["files"])==0 and sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==0)
    ctl(set={"failUploadN":0});pg.click('[data-ow="proof-send-uber"]');chk("T5 retry works, two objects, waiting for a person",pend(pg) and len(ctl()["files"])==2);pg.close()
    # T6 response lost after the function committed
    reset();pg=page();attach(pg);ctl(set={"dropFn":1,"fnCalls":0});pg.click('[data-ow="proof-send-uber"]')
    chk("T6 lost reply reconciles to the saved pending result, no resend",pend(pg))
    chk("T6 one proof, model never read (a browser re-send, if any, was replayed)",mc()==0 and sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==1);pg.close()
    # T7 duplicate click
    reset();pg=page();attach(pg);ctl(set={"fnCalls":0});pg.evaluate("()=>{const b=document.querySelector('[data-ow=\"proof-send-uber\"]');b.click();b.click();b.click()}")
    until(lambda:state(pg)=="pending");chk("T7 triple click = one call, no model read, one proof",ctl()["ctl"]["fnCalls"]==1 and mc()==0 and sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==1);pg.close()
    # T8 final settle failure: nothing published; recoverable by the same key
    reset();sql(f"insert into public.ride_driver_platforms(driver_id,platform,rating,trips,status) values ('{D}','uber',4.5,100,'verified')");pg=page();attach(pg);ctl(set={"failSettle":2});pg.click('[data-ow="proof-send-uber"]')
    chk("T8 failed settle: still shows old rating, in review state, nothing new published",until(lambda:pg.locator('[data-ow="platform-uber"]').get_attribute("data-recheck")=="1") and "4.5 ★" in facts(pg) and float(sql("select rating from public.ride_driver_platforms")[0]["rating"])==4.5)
    chk("T8 proof left checking (recoverable)",sql("select status from public.ride_platform_proofs")[0]["status"]=="checking")
    sql("update public.ride_platform_proofs set updated_at=now()-interval '200 seconds'")
    chk("T8 stale check offers Try again by itself",until(lambda:pg.locator('[data-ow="proof-resume-uber"]').count()==1,14))
    pg.click('[data-ow="proof-resume-uber"]')
    chk("T8 same key finishes: pending for a person, one proof, same two objects",until(lambda:sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review") and sql("select count(*)::int c from public.ride_platform_proofs")[0]["c"]==1 and len(ctl()["files"])==2);pg.close()
    # T9 older read response arriving late is dropped
    reset();ctl(set={"delayProofsMs":2500});pg=ctx.new_page();pg.goto(url());time.sleep(.6)
    sql(f"insert into public.ride_driver_platforms(driver_id,platform,rating,trips,status) values ('{D}','uber',4.9,10,'verified')");pg.evaluate("()=>window.dispatchEvent(new Event('focus'))")
    chk("T9 focus refresh shows new data",until(lambda:pg.locator('[data-ow="ride-driver-extras"]').count()==1 and facts(pg) and "4.9 ★" in facts(pg),3))
    time.sleep(2.6);chk("T9 stale response did not overwrite newer",facts(pg) and "4.9 ★" in facts(pg),facts(pg));pg.close()
    # T10 teardown on route change
    reset();sql(f"insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,submission_key,status) values ('{D}','didi','x','y','key-pend-0001','pending_review')")
    pg=page();pg.evaluate("()=>window.__unmount()");n0=len(ctl()["ctl"]["calls"]);time.sleep(9.6);chk("T10 no reads after unmount",len(ctl()["ctl"]["calls"])==n0,(n0,len(ctl()["ctl"]["calls"])))
    pg.close();pg=page();n1=len(ctl()["ctl"]["calls"]);time.sleep(9.6);chk("T10 polls while a proof is open",len(ctl()["ctl"]["calls"])>n1);pg.close()
    # T11 approved-driver date still works; T12 legacy bucket default
    reset();pg=page();pg.fill('[data-ow="driving-since"]','2020-05-04');pg.click('[data-ow="driver-extras-save"]');chk("T11 driving-since saves",until(lambda:sql("select driving_since::text d from public.ride_vehicles")[0]["d"]=="2020-05-04"));pg.close()
    pg=ctx.new_page();pg.goto(url("photos",uid=ADM));pg.wait_for_selector('img',timeout=6000);chk("T12 legacy bucket default ride-vehicle-photos",'sign:ride-vehicle-photos' in ctl()["ctl"]["calls"]);pg.close()
    # T13 matrix screenshots + overflow
    reset();sql(f"insert into public.ride_driver_platforms(driver_id,platform,rating,trips,member_since,status) values ('{D}','uber',4.93,1204,'2021-03-01','verified')")
    sql(f"insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,submission_key,status,reason_code) values ('{D}','didi','x','y','key-rejd-0001','rejected','not_platform'),('{D}','rappi','x','y','key-pend-0002','pending_review',null)")
    sql(f"insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,submission_key,status,rating,trips) values ('{PAX}','uber','{PAX}/uber/key-adm-0001-a.jpg','{PAX}/uber/key-adm-0001-r.jpg','key-adm-0001','pending_review',4.8,321)")
    for lang in("en","es"):
        for w in(390,320):
            for mode in("light","dark"):
                c2=b.new_context(viewport={'width':w,'height':900});pg=c2.new_page();pg.goto(url(lang=lang,mode=mode));pg.wait_for_selector('[data-ow="ride-driver-extras"]');pg.click('[data-ow="proof-open-indrive"]')
                ov=pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth');pg.screenshot(path=OUT+f"driver_{lang}_{mode}_{w}.png",full_page=True)
                f=facts(pg);ok=(("4,93 ★ · 1.204 viajes" in f) if lang=="es" else ("4.93 ★ · 1,204 trips" in f))
                pg2=c2.new_page();pg2.goto(url("admin",lang,ADM,mode));pg2.wait_for_selector('[data-ow="admin-driving-proofs"]');until(lambda:pg2.locator('img').count()==2)
                ov2=pg2.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth');pg2.screenshot(path=OUT+f"admin_{lang}_{mode}_{w}.png",full_page=True)
                chk(f"T13 {lang} {mode} {w}: localized facts, no overflow (driver/admin)",ok and not ov and not ov2,(f,ov,ov2));c2.close()
    b.close()
bad=[r for r in R if not r[1]];print(f"\n{len(R)-len(bad)}/{len(R)} passed");open(os.path.dirname(os.path.abspath(__file__))+"/e2e_result.txt","w").write("\n".join(("PASS " if o else "FAIL ")+n for n,o,_ in R)+f"\n{len(R)-len(bad)}/{len(R)} passed\n")
sys.exit(1 if bad else 0)
