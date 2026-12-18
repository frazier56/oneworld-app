# COMBO2 (Max follow-up cases 14/18): Admin acknowledgement gate for an already-decided or lost-ack review, real PG16 + real edge bundle + shipped chunks.
import json,time,urllib.request,sys,os
from playwright.sync_api import sync_playwright
PAX="3c1b834c-a63d-4841-81e6-4d93562f5770";ADM="0c1b834c-a63d-4841-81e6-4d93562f576e"
OUT=os.path.dirname(os.path.abspath(__file__))+"/shots/"
def ctl(**k):
    r=urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:55490/ctl",json.dumps(k).encode()));return json.loads(r.read())
def sql(q): return ctl(sql=q)["rows"]
R=[]
def chk(n,ok,info=""):
    R.append((n,bool(ok),info));print(("PASS " if ok else "FAIL ")+n+(" :: "+str(info) if (not ok and info) else ""),flush=True)
def url(lang="en",mode="light"): return f"file:///tmp/cb2e/page.html?view=admin&lang={lang}&uid={ADM}&mode={mode}"
def until(f,t=12,step=.25):
    e=time.time()+t
    while time.time()<e:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(step)
    return False
def seed(key="key-ack-0001"):
    sql(f"insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,submission_key,status,rating,trips) values ('{PAX}','uber','{PAX}/uber/{key}-a.jpg','{PAX}/uber/{key}-r.jpg','{key}','pending_review',4.8,321)")
def reviews(): return ctl()["ctl"]["calls"].count("rpc:ride_platform_proof_review")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    ctx=b.new_context(viewport={'width':390,'height':900})
    def appr(pg): return pg.locator('[data-ow="admin-proof-approve"]')
    def rej(pg): return pg.locator('[data-ow="admin-proof-reject"]')
    def unres(pg): return pg.locator('[data-ow="admin-proof-unresolved"]')
    def retry(pg): return pg.locator('[data-ow="admin-proof-retry"]')
    def start(lang="en",mode="light"):
        ctl(reset=True);ctl(set={"failRpc":0,"dropReview":None});seed();pg=ctx.new_page();pg.goto(url(lang,mode));pg.wait_for_selector('[data-ow="admin-driving-proofs"]',timeout=8000);until(lambda:appr(pg).is_enabled())
        pg.fill('[data-ow="admin-proof-rating"]','4.4');pg.fill('[data-ow="admin-proof-trips"]','77');return pg
    def off(pg): return unres(pg).count()==1 and not appr(pg).is_enabled() and not rej(pg).is_enabled()
    def force_both(pg): pg.evaluate("()=>{for(const s of ['admin-proof-approve','admin-proof-reject']){const x=document.querySelector('[data-ow=\"'+s+'\"]');x&&x.click()}}")
    def gated_after_failed_reads(pg,tag,n0):
        global base
        # the reload right after the failed/decided call fails (failRpc), then Retry fails too: gate must hold through both, forced clicks reach nothing
        chk(f"{tag}: gate on, both buttons off at once",until(lambda:off(pg),8));ctl(set={"dropReview":None});time.sleep(.6);base=reviews()
        if retry(pg).count() and retry(pg).is_enabled(): retry(pg).click()
        time.sleep(1.5);chk(f"{tag}: a second FAILED read keeps it gated",off(pg))
        force_both(pg);time.sleep(.5);chk(f"{tag}: forced clicks reach no review call",reviews()==base,(reviews(),base))
        ctl(set={"failRpc":0})
        if retry(pg).count() and retry(pg).is_enabled(): retry(pg).click()
    # A1 (case 14) already decided elsewhere: acknowledgement gate stays through failed reads; the decided card leaves on the first successful read
    for act in("approve","reject"):
        pg=start()
        if act=="reject": pg.select_option('[data-ow="admin-proof-reason"]','not_platform')
        sql("update public.ride_platform_proofs set status='verified', reviewed_at=now() where true");n0=reviews();ctl(set={"failRpc":2})
        pg.click(f'[data-ow="admin-proof-{act}"]')
        gated_after_failed_reads(pg,f"A1 {act} already decided",n0)
        chk(f"A1 {act} first successful read: decided card leaves, nothing to act on",until(lambda:pg.locator('[data-ow="admin-proof-approve"]').count()==0 and unres(pg).count()==0,12))
        pg.close()
    # A2 (case 18) response lost AFTER the decision applied
    pg=start();ctl(set={"dropReview":{"apply":True,"left":3},"failRpc":2});n0=reviews();pg.click('[data-ow="admin-proof-approve"]')
    gated_after_failed_reads(pg,"A2 lost ack (applied)",n0)
    chk("A2 successful read: card gone (it was decided), decided exactly once",until(lambda:pg.locator('[data-ow="admin-proof-approve"]').count()==0,12) and sql("select count(*)::int c from public.ride_platform_proofs where status='verified'")[0]["c"]==1)
    pg.close()
    # A3 (case 18) response lost BEFORE it applied: gate holds, then a later successful read releases it with the draft kept; decision then lands once
    pg=start();ctl(set={"dropReview":{"apply":False,"left":3},"failRpc":2});n0=reviews();pg.click('[data-ow="admin-proof-approve"]')
    gated_after_failed_reads(pg,"A3 lost ack (not applied)",n0)
    chk("A3 successful read releases the gate (still pending, both pictures decoded)",until(lambda:unres(pg).count()==0 and appr(pg).is_enabled() and rej(pg).is_enabled(),12))
    chk("A3 typed rating and trips kept",pg.input_value('[data-ow="admin-proof-rating"]')=="4.4" and pg.input_value('[data-ow="admin-proof-trips"]')=="77")
    chk("A3 nothing was decided by the lost call",sql("select status from public.ride_platform_proofs")[0]["status"]=="pending_review")
    pg.click('[data-ow="admin-proof-approve"]');chk("A3 approve after release lands once",until(lambda:sql("select status from public.ride_platform_proofs")[0]["status"]=="verified") and reviews()==base+1,(reviews(),base))
    pg.close()
    # A4 language + theme + width: ack copy localized, no overflow, screenshots
    for lang in("en","es"):
        for mode in("light","dark"):
            for w in(390,320):
                c2=b.new_context(viewport={'width':w,'height':900});ctl(reset=True);ctl(set={"failRpc":0,"dropReview":None});seed();pg=c2.new_page();pg.goto(url(lang,mode));pg.wait_for_selector('[data-ow="admin-driving-proofs"]',timeout=8000);until(lambda:appr(pg).is_enabled())
                sql("update public.ride_platform_proofs set status='verified' where true");ctl(set={"failRpc":3});pg.click('[data-ow="admin-proof-approve"]');until(lambda:unres(pg).count()==1,6)
                t=pg.locator('[data-ow="admin-proof-unresolved"]').inner_text();m=pg.locator('body').inner_text();ov=pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth')
                pg.screenshot(path=OUT+f"adminack_{lang}_{mode}_{w}.png",full_page=True)
                good=("No pudimos confirmar" in t and "Alguien ya decidió" in m) if lang=="es" else ("We could not confirm" in t and "Someone already decided" in m)
                chk(f"A4 {lang} {mode} {w}: ack copy localized, no overflow",good and not ov,(t[:80],ov));c2.close()
    b.close()
bad=[r for r in R if not r[1]];print(f"\n{len(R)-len(bad)}/{len(R)} passed");open(os.path.dirname(os.path.abspath(__file__))+"/e2e_ack_result.txt","w").write("\n".join(("PASS " if o else "FAIL ")+n for n,o,_ in R)+f"\n{len(R)-len(bad)}/{len(R)} passed\n")
sys.exit(1 if bad else 0)
