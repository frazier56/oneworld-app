# COMBO block c: stale_request gating on OwProofs.act(); reviewer image gating against the shipped chunks + real PG16 + real edge bundle. Run after e2e_server.mjs + e2e_page.mjs.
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
    def adm(lang="en",mode="light",w=390):
        ctx.pages and None
        pg=ctx.new_page();pg.set_viewport_size({'width':w,'height':900});pg.goto(url(lang=lang,mode=mode));pg.wait_for_selector('[data-ow="admin-driving-proofs"]',timeout=8000);return pg
    def rev(pg): return pg.locator('[data-ow="admin-proof-reject"]')
    def retry(pg): return pg.locator('[data-ow="admin-proof-retry"]')
    def unres(pg): return pg.locator('[data-ow="admin-proof-unresolved"]')
    def reviews(): return ctl()["ctl"]["calls"].count("rpc:ride_platform_proof_review")
    def stale_setup(key,hold=None,lang="en",mode="light",w=390):
        reset();seed(key);pg=adm(lang,mode,w);until(lambda:appr(pg).is_enabled())
        pg.fill('[data-ow="admin-proof-rating"]','4.4');pg.fill('[data-ow="admin-proof-trips"]','77')
        sql("update public.ride_platform_proofs set version=version+1")      # someone/something moved the proof under the admin
        if hold: ctl(set={"imgRules":hold})
        return pg
    # C1 stale -> both buttons off IMMEDIATELY, unresolved panel, drafts kept, only ONE review call
    pg=stale_setup("key-st01-0001",{"key-st01-0001-r.jpg":{"hold":3500,"once":True}});n0=reviews()
    pg.click('[data-ow="admin-proof-approve"]')
    chk("C1 stale_request: unresolved panel + both buttons off at once",until(lambda:unres(pg).count()==1,4) and not appr(pg).is_enabled() and not rev(pg).is_enabled())
    chk("C1 exactly one review call was made",reviews()==n0+1,(reviews(),n0))
    chk("C1 typed rating and trips kept",pg.input_value('[data-ow="admin-proof-rating"]')=="4.4" and pg.input_value('[data-ow="admin-proof-trips"]')=="77")
    # new version read succeeded but its 2nd picture is held: still unresolved until BOTH decode
    time.sleep(1.2)
    chk("C1 newest version read but picture still loading: still unresolved, buttons off",unres(pg).count()==1 and not appr(pg).is_enabled() and not rev(pg).is_enabled())
    # forced handler entry (clicks through disabled via dispatch of the React handler by removing disabled)
    pg.evaluate("()=>{for(const k of ['approve','reject']){const el=document.querySelector('[data-ow=\"admin-proof-'+k+'\"]');el.removeAttribute('disabled');el.click()}}");time.sleep(.5)
    chk("C1 forced click on both buttons reaches no review call (handler entry gated)",reviews()==n0+1,reviews())
    chk("C1 restores only after both current pictures decode",until(lambda:unres(pg).count()==0 and appr(pg).is_enabled() and rev(pg).is_enabled(),9))
    chk("C1 draft kept after restore",pg.input_value('[data-ow="admin-proof-rating"]')=="4.4" and pg.input_value('[data-ow="admin-proof-trips"]')=="77")
    chk("C1 nothing was decided",sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review")
    pg.click('[data-ow="admin-proof-approve"]');chk("C1 approve after restore uses the NEW version and lands",until(lambda:sql("select status, rating from public.ride_platform_proofs")[0]["status"]=="verified"));pg.close()
    # C2 reject path hits the same gate
    reset();seed("key-st02-0002");pg=adm();until(lambda:appr(pg).is_enabled());sql("update public.ride_platform_proofs set version=version+1");ctl(set={"imgRules":{"key-st02-0002-r.jpg":{"hold":3000,"once":True}}});n0=reviews()
    pg.click('[data-ow="admin-proof-reject"]')
    chk("C2 stale on REJECT also gates both buttons",until(lambda:unres(pg).count()==1,4) and not appr(pg).is_enabled() and not rev(pg).is_enabled());chk("C2 restores after reload + decode",until(lambda:unres(pg).count()==0 and rev(pg).is_enabled(),9));pg.close()
    # C3 read failure after stale: stays unresolved, Retry in place is read-only, then succeeds
    pg=stale_setup("key-st03-0003");ctl(set={"failRpc":2});n0=reviews()
    pg.click('[data-ow="admin-proof-approve"]');time.sleep(1.5)
    chk("C3 reload failed: still unresolved, buttons off, failure line shown",unres(pg).count()==1 and not appr(pg).is_enabled() and not rev(pg).is_enabled() and 'could not reload' in pg.locator('[data-ow="admin-proof-unresolved"]').inner_text())
    chk("C3 Retry is in place and read-only (no review call)",retry(pg).count()==1)
    retry(pg).click();time.sleep(1.2)
    chk("C3 second failed read still unresolved",unres(pg).count()==1 and not appr(pg).is_enabled())
    retry(pg).click()
    chk("C3 Retry succeeds -> restored on the newest version",until(lambda:unres(pg).count()==0 and appr(pg).is_enabled(),9))
    chk("C3 no extra review calls from Retry",reviews()==n0+1,(reviews(),n0));chk("C3 draft kept",pg.input_value('[data-ow="admin-proof-rating"]')=="4.4");pg.close()
    # C4 proof decided elsewhere meanwhile: row disappears, no ghost state
    pg=stale_setup("key-st04-0004");sql("update public.ride_platform_proofs set status='rejected', reason_code='x', reviewed_by='0c1b834c-a63d-4841-81e6-4d93562f576e', reviewed_at=now()")
    pg.click('[data-ow="admin-proof-approve"]');chk("C4 decided elsewhere: card leaves the queue, nothing unresolved left",until(lambda:pg.locator('article[data-ow^="admin-proof-"]').count()==0,8) and unres(pg).count()==0);pg.close()
    # C5 es-CO text + dark 320/390 screenshots of the unresolved state
    os.makedirs("shots",exist_ok=True)
    for lang,mode,w in(("es","light",390),("en","dark",320),("es","dark",390),("en","light",320)):
        pg=stale_setup(f"key-st05-{lang}{mode[0]}{w}",{f"key-st05-{lang}{mode[0]}{w}-r.jpg":{"hold":6000,"once":True}},lang,mode,w)
        pg.click('[data-ow="admin-proof-approve"]');until(lambda:unres(pg).count()==1,4)
        t=pg.locator('[data-ow="admin-proof-unresolved"]').inner_text()
        chk(f"C5 {lang} {mode} {w}: unresolved text in the right language, no overflow",(("cambió" in t and ("Reintentar" in t or "Revisando" in t)) if lang=="es" else ("changed" in t and ("Retry" in t or "Checking" in t))) and pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth+1"),t[:60])
        pg.screenshot(path=f"shots/combo_stale_{lang}_{mode}_{w}.png");pg.close()
    b.close()
bad=[r for r in R if not r[1]];print(f"\n{len(R)-len(bad)}/{len(R)} passed");open(os.path.dirname(os.path.abspath(__file__))+"/e2e_stale_result.txt","w").write("\n".join(("PASS " if o else "FAIL ")+n for n,o,_ in R)+f"\n{len(R)-len(bad)}/{len(R)} passed\n")
sys.exit(1 if bad else 0)
