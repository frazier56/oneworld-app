import os,sys,json,re,time
os.environ.setdefault('MAPSFILE','maps12.js')
os.environ.setdefault('ROOT','/tmp/sp8/main')
os.environ.setdefault('CACHE','/tmp/sp8/cache')
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base
from base import *
import t_sp7 as T7
from t_sp7 import ok,D,L,tag,dlg,dropval,pickval,addvia,pickopt,title,kick,R_,URL
ST=T7.ST
HID="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; WID="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
HOME=dict(id=HID,user_id=UID,kind="home",label="Casa Laureles, Medellin, Colombia",lat=6.25,lng=-75.59,country="CO",cs="place",updated_at="2026-12-18T10:00:00Z")
WORK=dict(id=WID,user_id=UID,kind="work",label="Oficina El Poblado, Medellin, Colombia",lat=6.21,lng=-75.57,country="CO",cs="place",updated_at="2026-12-18T10:01:00Z")
def fresh(**k):
    d={"store":[],"get":"ok","post":"ok","del":"ok","gets":0,"posts":0,"dels":0,"urls":[],"getid":"ok","create":"ok","asked":"ok","askedrows":[],"postids":[]}; d.update(k); return d
def hook(route,req,log):
    u=req.url; m=req.method
    if "/rest/v1/ride_saved_places" in u:
        ST["urls"].append((m,u))
        if m=="GET":
            ST["gets"]+=1
            byid=re.search(r"[?&]id=eq\.([0-9a-f-]+)",u)
            if byid:
                if ST["getid"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
                rows=[x for x in ST["store"] if x["id"]==byid.group(1)]
                route.fulfill(status=200,headers=CORS,body=json.dumps(rows)); return True
            if ST["get"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            route.fulfill(status=200,headers=CORS,body=json.dumps(list(ST["store"]))); return True
        if m=="POST":
            ST["posts"]+=1
            b=json.loads(req.post_data or "[]"); b=b if isinstance(b,list) else [b]
            ST.setdefault("postids",[]).extend([r["id"] for r in b])
            if ST["post"]=="503": route.fulfill(status=503,headers=CORS,body="{}"); return True
            if ST["post"]=="23505" and ST.get("c23505",0)==0:
                ST["c23505"]=1; route.fulfill(status=409,headers=CORS,body=json.dumps({"code":"23505","message":"duplicate key"})); return True
            if ST["post"]=="lost" and ST.get("clost",0)==0:
                ST["clost"]=1
                for r in b: ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
                route.fulfill(status=503,headers=CORS,body="{}"); return True
            if ST["post"]=="lostbefore" and ST.get("clost",0)==0:
                ST["clost"]=1; route.fulfill(status=503,headers=CORS,body="{}"); return True
            for r in b: ST["store"]=[x for x in ST["store"] if x["id"]!=r["id"]]+[r]
            route.fulfill(status=201,headers=CORS,body="[]"); return True
        if m=="DELETE":
            ST["dels"]+=1
            if ST["del"]!="ok": route.fulfill(status=503,headers=CORS,body="{}"); return True
            mm=re.search(r"id=eq\.([0-9a-f-]+)",u)
            if mm: ST["store"]=[x for x in ST["store"] if x["id"]!=mm.group(1)]
            route.fulfill(status=204,headers=CORS,body=""); return True
        route.fulfill(status=200,headers=CORS,body="[]"); return True
    if "ride_request_create" in u:
        if ST["create"]=="abort":
            log.append(json.loads(req.post_data or "{}")); route.abort("failed"); return True
        return False
    if "/rest/v1/ride_requests" in u and m=="GET":
        if ST["asked"]=="503": route.fulfill(status=503,headers=CORS,body="{}"); return True
        route.fulfill(status=200,headers=CORS,body=json.dumps(ST["askedrows"])); return True
    return False
base.HOOK[0]=hook
T7.ST.update(fresh())
def newst(**k):
    ST.clear(); ST.update(fresh(**k))
def keys(pg): return pg.evaluate("""()=>{const o={};for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);if(/^ow_ride_/.test(k))o[k]=s.getItem(k)}return o}""")
def leaks(pg,words):
    k=keys(pg); return [kk for kk,v in k.items() if any(w in v for w in words)]
def pickfocus(pg,lang): pg.locator("input[aria-label='%s']"%L(lang)["pick"]).first.click(); pg.wait_for_timeout(250)
def dropfocus(pg,lang): pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first.click(); pg.wait_for_timeout(250)

# 12 field targeting: role changes only on real focus, consecutive chips stay in one role
def s12(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HOME,WORK]); go(pg,b,URL,3000)
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(900)
    ok("s12%s Pickup+Home -> Pickup holds Home"%T,pickval(pg,lang).startswith("Casa Laureles"),pickval(pg,lang))
    D(pg,"saved-work").click(); pg.wait_for_timeout(900)
    ok("s12%s then Work chip stays in Pickup"%T,pickval(pg,lang).startswith("Oficina"),pickval(pg,lang))
    ok("s12%s Drop-off untouched"%T,dropval(pg,lang)=="",dropval(pg,lang))
    dropfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(900)
    ok("s12%s focus Drop-off then Home -> Drop-off"%T,dropval(pg,lang).startswith("Casa Laureles"),dropval(pg,lang))
    D(pg,"saved-work").click(); pg.wait_for_timeout(900)
    ok("s12%s then Work stays in Drop-off, Pickup keeps Work"%T,dropval(pg,lang).startswith("Oficina") and pickval(pg,lang).startswith("Oficina"),(dropval(pg,lang),pickval(pg,lang)))
    # saved screen carries role
    pickfocus(pg,lang); D(pg,"saved-open").click(); pg.wait_for_timeout(900); D(pg,"saved-row-home").click(); pg.wait_for_timeout(1000)
    ok("s12%s Saved screen opened from Pickup fills Pickup"%T,pickval(pg,lang).startswith("Casa Laureles") and dropval(pg,lang).startswith("Oficina"),(pickval(pg,lang),dropval(pg,lang)))
    # default role without any focus is Drop-off
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    D(pg,"saved-home").click(); pg.wait_for_timeout(900)
    ok("s12%s default role is Drop-off"%T,dropval(pg,lang).startswith("Casa Laureles") and pickval(pg,lang)=="",(pickval(pg,lang),dropval(pg,lang)))
    ok("s12%s no page errors"%T,not errs,errs); return 1

# 13 online-only: saved addresses never reach device storage
def s13(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HOME,WORK]); go(pg,b,URL,3000)
    # released manual path still stores what the rider typed
    pick(pg,L(lang)["pick"],"env","Envigado Centro"); pg.wait_for_timeout(1500)
    ok("s13%s manual pickup is still remembered (released behaviour)"%T,"ow_ride_lastpu_"+UID in keys(pg) or any(k.startswith("ow_ride_lastpu_") for k in keys(pg)),list(keys(pg)))
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1200)
    dropfocus(pg,lang); D(pg,"saved-work").click(); pg.wait_for_timeout(1200)
    pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(400)
    pg.evaluate("Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1500)
    W=["Casa Laureles","Oficina El Poblado","6.25","-75.59","6.21","-75.57"]
    ok("s13%s no saved label or coordinate in any ride_ key"%T,leaks(pg,W)==[],(leaks(pg,W),list(keys(pg))))
    ok("s13%s old manual pickup no longer restored over Home"%T,not any(k.startswith("ow_ride_lastpu_") for k in keys(pg)),list(keys(pg)))
    ok("s13%s still no ow_sp keys"%T,pg.evaluate("Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(k=>/^ow_sp_/.test(k))")==[])
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    ok("s13%s reload does not bring saved addresses back from the device"%T,pickval(pg,lang)=="" and dropval(pg,lang)=="",(pickval(pg,lang),dropval(pg,lang)))
    ok("s13%s no page errors"%T,not errs,errs); return 1

def fill_send(pg,lang):
    # pickup from Home chip, drop-off by search, then Send
    pickfocus(pg,lang); D(pg,"saved-home").click(); pg.wait_for_timeout(1300)
    inpD=pg.locator("input[aria-label='%s']"%L(lang)["drop"]).first
    inpD.click(); inpD.fill("aer"); pg.wait_for_timeout(900); pg.locator("text=Aeropuerto JMC").last.click(); pg.wait_for_timeout(2500)

# 14 pending submission: saved pickup is never written, attempt still reconciled
def s14(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HOME,WORK],create="abort",asked="503"); go(pg,b,URL,3000)
    fill_send(pg,lang)
    snd=D(pg,"ride-send")
    ok("s14%s Send present"%T,snd.count()==1,snd.count())
    if snd.count()==1:
        try: snd.click(); pg.wait_for_timeout(300)
        except Exception as ex: ok("s14%s send click"%T,False,repr(ex)[:120])
        # confirm sheet?
        for sel in ("ride-confirm-send","ride-confirm"):
            if D(pg,sel).count(): D(pg,sel).first.click(); break
        pg.wait_for_timeout(3000)
    k=keys(pg); pend=[v for kk,v in k.items() if kk.startswith("ow_ride_pending_")]
    ok("s14%s an unconfirmed attempt was recorded"%T,len(pend)==1,(list(k),len(log)))
    if pend:
        rec=json.loads(pend[0])
        ok("s14%s record has no saved address, label opaque, attempt hash present"%T,"Casa Laureles" not in pend[0] and "6.25" not in pend[0] and rec.get("label")!="Casa Laureles, Medellin, Colombia" and re.fullmatch(r"[0-9a-f]{64}|f[0-9a-f]+",rec.get("lh","")),pend[0][:300])
        ok("s14%s record keeps the manual drop-off (released behaviour)"%T,"Aeropuerto" in pend[0],pend[0][:300])
        # the server DID create it: UCk finds it through the opaque hash
        ST["asked"]="ok"; ST["askedrows"]=[{"id":"44444444-4444-4444-8444-444444444444","pickup":{"label":HOME["label"]},"created_at":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime(time.time()+5)),"offer_amount":10000,"rider_id":UID}]
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
        if D(pg,"ride-send").count(): D(pg,"ride-send").click(); pg.wait_for_timeout(3500)
        ok("s14%s reconcile matched the saved pickup without its label on the device (went to the ride)"%T,"/r/44444444" in pg.url,pg.url)
    ok("s14%s no page errors"%T,not errs,errs); return 1

# 15 add idempotency
def s15(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    # (a) reply lost AFTER the row was written, read-back succeeds
    newst(post="lost"); go(pg,b,URL,3000)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1800)
    ok("s15a%s one row, editor closed as saved"%T,len(ST["store"])==1 and pg.locator("#ride-saved-input").count()==0,(len(ST["store"]),pg.locator("#ride-saved-input").count()))
    ok("s15a%s chip shows Home"%T,"Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    # (b) reply lost BEFORE the write; read-back says absent: not saved, Retry visible, same id
    newst(post="lostbefore"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    addvia(pg,"saved-home","lau"); pickopt(pg,"Laureles"); pg.wait_for_timeout(1800)
    ok("s15b%s nothing stored, editor open with alert and Retry"%T,len(ST["store"])==0 and dlg(pg).count()==1 and D(pg,"saved-save-retry").count()==1,(len(ST["store"]),dlg(pg).count(),D(pg,"saved-save-retry").count()))
    D(pg,"saved-save-retry").click(); pg.wait_for_timeout(1800)
    ok("s15b%s Retry saves once, same id both times"%T,len(ST["store"])==1 and len(set(ST["postids"]))==1,(ST["postids"],len(ST["store"])))
    # (c) write lost AND read-back fails: unknown, Retry never duplicates
    newst(post="lost",getid="503"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(2500)
    D(pg,"saved-open").click(); pg.wait_for_timeout(800); D(pg,"saved-row-add").click(); pg.wait_for_timeout(800)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900); pickopt(pg,"Envigado Centro")
    try: D(pg,"saved-save-retry").wait_for(timeout=25000)
    except Exception: pass
    ok("s15c%s unknown outcome keeps the editor with Retry"%T,D(pg,"saved-save-retry").count()==1,(dlg(pg).count(),D(pg,"saved-save-retry").count()))
    ST["getid"]="ok"; D(pg,"saved-save-retry").click(); pg.wait_for_timeout(2000)
    pl=[x for x in ST["store"] if x["kind"]=="place"]
    ok("s15c%s Retry after unknown: exactly one place row, one id"%T,len(pl)==1 and len(set(ST["postids"]))==1,(len(pl),ST["postids"]))
    # (d) same favorite added again after a lost reply (e.g. other tab): still one row
    first=pl[0]["id"] if pl else None
    if D(pg,"saved-place").count()==0 and D(pg,"saved-open").count(): D(pg,"saved-open").click(); pg.wait_for_timeout(800)
    D(pg,"saved-add-pill").click(); pg.wait_for_timeout(800)
    inp=pg.locator("#ride-saved-input"); inp.click(); inp.fill("env"); pg.wait_for_timeout(900); pickopt(pg,"Envigado Centro"); pg.wait_for_timeout(1800)
    pl=[x for x in ST["store"] if x["kind"]=="place"]
    ok("s15d%s adding the same address again never makes a second row"%T,len(pl)==1 and pl[0]["id"]==first,[x["id"] for x in pl])
    ok("s15%s no page errors"%T,not errs,errs); return 1

# 16 recovery feedback
def s16(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"])
    newst(store=[HOME]); go(pg,b,URL,3000)
    ok("s16%s loaded Home"%T,"Casa Laureles" in title(pg,"saved-home"),title(pg,"saved-home"))
    ST["get"]="503"; kick(pg); pg.wait_for_timeout(1500)
    try: D(pg,"saved-row-stale").wait_for(timeout=15000)
    except Exception: pass
    ok("s16%s refresh failure keeps Home and shows a stale notice with Retry"%T,"Casa Laureles" in title(pg,"saved-home") and D(pg,"saved-row-stale").count()==1 and D(pg,"saved-row-stale-retry").count()==1,(title(pg,"saved-home"),D(pg,"saved-row-stale").count()))
    D(pg,"saved-open").click(); pg.wait_for_timeout(900)
    ok("s16%s Saved screen shows the stale notice too and keeps the rows"%T,D(pg,"saved-stale").count()==1 and D(pg,"saved-row-home").count()==1,(D(pg,"saved-stale").count(),D(pg,"saved-row-home").count()))
    ST["get"]="ok"; D(pg,"saved-stale-retry").click(); pg.wait_for_timeout(1800)
    ok("s16%s Retry clears the notice"%T,D(pg,"saved-stale").count()==0,D(pg,"saved-stale").count())
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    ok("s16%s row notice gone as well"%T,D(pg,"saved-row-stale").count()==0)
    # failed first load still shows the original error row, not stale
    ok("s16%s no page errors"%T,not errs,errs); return 1

# 17 Pickup now/later switch from PICKUPNOW1 survives the merge
def s17(pg,b,errs,log,lang):
    T=tag(lang,pg.viewport_size["width"]); newst(store=[HOME,WORK]); go(pg,b,URL,3000)
    sw=D(pg,"ride-later-switch")
    ok("s17%s Now/Later switch present on the Pickup row"%T,sw.count()==1,sw.count())
    a0=sw.get_attribute("aria-checked"); sw.click(); pg.wait_for_timeout(500)
    ok("s17%s switch flips"%T,sw.get_attribute("aria-checked")!=a0,(a0,sw.get_attribute("aria-checked")))
    ok("s17%s chips still present"%T,all(D(pg,x).count()==1 for x in("saved-home","saved-work","saved-open")))
    ok("s17%s no page errors"%T,not errs,errs); return 1

if __name__=="__main__":
    sel=sys.argv[1:]
    allt=[T7.s1,T7.s2,T7.s3,T7.s4,T7.s5,T7.s6,T7.s7,T7.s8,T7.s9,T7.s10,T7.s11,s12,s13,s14,s15,s16,s17]
    tests=[t for t in allt if not sel or t.__name__ in sel]
    cfgs=[("en",False,390),("es",False,390),("en",True,320)]
    T7.run_all(tests,cfgs)
    f=[n for n,c in R_ if not c]
    print("\nTOTAL %d  PASS %d  FAIL %d"%(len(R_),len(R_)-len(f),len(f)))
    for n in f: print("  FAILED:",n)
    sys.exit(1 if f else 0)
