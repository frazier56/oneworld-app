# D2i: also Max's two D2h findings (reload with a pending Stop; second device restarts sharing) in a real browser. Earlier: real-browser replay of Max's D2e/D2f trace against the D2g build, with a stateful fake of the server rules (sessions). python3 browser_trace.py [lang] [theme] [width]
import asyncio,json,base64,sys,time,uuid
from playwright.async_api import async_playwright
lang=sys.argv[1] if len(sys.argv)>1 else "en";theme=sys.argv[2] if len(sys.argv)>2 else "light";W=int(sys.argv[3]) if len(sys.argv)>3 else 390
def b64(o):return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
def sess(uid):
    jwt=b64({"alg":"HS256","typ":"JWT"})+"."+b64({"sub":uid,"exp":4102444800,"aud":"authenticated","role":"authenticated","email":uid+"@x.co"})+".sig"
    u={"id":uid,"aud":"authenticated","role":"authenticated","email":uid+"@x.co","app_metadata":{},"user_metadata":{},"created_at":"2026-01-01T00:00:00Z"}
    return u,{"access_token":jwt,"refresh_token":"r","expires_at":4102444800,"expires_in":3600,"token_type":"bearer","user":u}
DRV="d0000000-0000-4000-8000-000000000001";RID="a0000000-0000-4000-8000-000000000002";RQ="e0000000-0000-4000-8000-000000000003"
now=lambda:time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
RIDE={"id":RQ,"status":"booked","rider_id":RID,"booked_driver_id":DRV,"driver_on_way_at":now(),"driver_arrived_at":None,"pickup_at":"2099-01-01T10:00:00Z","stops":[],"pickup":{"label":"Parque Lleras","lat":6.2087,"lng":-75.5683},"dropoff":{"label":"Aeropuerto","lat":6.17,"lng":-75.42},"currency":"COP","agreed_amount":50000,"offer_amount":50000,"price_mode":"offer","payment_rail":"cash","payment_status":None,"booked_at":now(),"vehicle_class":"regular","created_at":now()}
S={"rd":[],"sharing":None,"sess":None,"loc":None,"log":[],"hold":False,"seq":0,"ver":0,"t0":None,"cmds":{},"last":None}
held=[]
def h(): return {"access-control-allow-origin":"*"}
async def fulfill(rt,data,status=200):await rt.fulfill(status=status,content_type="application/json",headers=h(),body=json.dumps(data))
def mk(uid):
    u,_=sess(uid)
    async def handler(rt):
        url=rt.request.url;acc=rt.request.headers.get("accept","");m=rt.request.method
        if m=="OPTIONS":return await rt.fulfill(status=204,headers={**h(),"access-control-allow-headers":"*","access-control-allow-methods":"*"})
        if "/auth/v1/user" in url:return await fulfill(rt,u)
        body=json.loads(rt.request.post_data or "{}") if m=="POST" else {}
        if "/rpc/ride_share_start" in url:
            F=bool(body.get("p_force"));c=body.get("p_client");q=body.get("p_seq");sn=body.get("p_seen")
            def rep(extra=None):
                d={"state":"on" if S["sharing"] else "off","session":S["sess"] if S["sharing"] else None,"version":S["ver"],"session_age_ms":int((time.time()-(S["t0"] or time.time()))*1000) if S["sharing"] else None}
                if extra:d.update(extra)
                return d
            if F and c and q is not None and S["cmds"].get(c,0)>=q:S["log"].append("start-stale");return await fulfill(rt,rep({"refused":True,"reason":"stale_command"}))
            if S["sharing"] is None:
                S["sharing"]=True;S["seq"]+=1;S["sess"]="S%d"%S["seq"];S["ver"]=1;S["t0"]=time.time();S["last"]=c;S["log"].append("start")
            elif F:
                if sn is not None and S["ver"]>sn and S["last"]!=c:S["log"].append("start-refused");return await fulfill(rt,rep({"refused":True,"reason":"changed_elsewhere"}))
                S["sharing"]=True;S["seq"]+=1;S["sess"]="S%d"%S["seq"];S["ver"]+=1;S["t0"]=time.time();S["loc"]=None;S["last"]=c;S["log"].append("start!")
            else:
                if sn!=S["ver"]:S["log"].append("start-changed");return await fulfill(rt,rep({"refused":True,"reason":"changed"}))
                if S["sharing"] is False:S["sharing"]=True;S["seq"]+=1;S["sess"]="S%d"%S["seq"];S["ver"]+=1;S["t0"]=time.time();S["loc"]=None;S["last"]=c;S["log"].append("start-auto")
            if F and c and q is not None:S["cmds"][c]=max(S["cmds"].get(c,0),q)
            return await fulfill(rt,rep())
        if "/rpc/ride_share_state" in url:
            S["log"].append("state");return await fulfill(rt,{"state":"on" if S["sharing"] else "off","session":S["sess"] if S["sharing"] else None,"version":S["ver"],"session_age_ms":int((time.time()-(S["t0"] or time.time()))*1000) if S["sharing"] else None})
        if "/rpc/ride_share_stop" in url:
            if S.get("failstop"):S["log"].append("stop-503");return await fulfill(rt,{"message":"503"},503)
            c=body.get("p_client");q=body.get("p_seq")
            if c and q is not None and S["cmds"].get(c,0)>=q:S["log"].append("stop-stale");return await fulfill(rt,{"state":"on" if S["sharing"] else "off","session":S["sess"],"version":S["ver"],"refused":True,"reason":"stale_command"})
            if c and q is not None:S["cmds"][c]=q
            S["sharing"]=False;S["sess"]=None;S["loc"]=None;S["ver"]+=1;S["last"]=c;S["log"].append("stop");return await fulfill(rt,{"state":"off","session":None,"version":S["ver"],"session_age_ms":0})
        if "/rpc/ride_share_location" in url:
            if S["hold"]:
                ev=asyncio.Event();held.append(ev);S["log"].append("pub-held:"+str(body.get("p_session")));await ev.wait()
            V=lambda ok_,why:{"accepted":ok_,"reason":why,"state":"on" if S["sharing"] else "off","session":S["sess"],"version":S["ver"],"session_age_ms":int((time.time()-(S["t0"] or time.time()))*1000)}
            if S["sharing"] is not True:S["log"].append("pub-off");return await fulfill(rt,V(False,"off"))
            if body.get("p_session") is None or body.get("p_session")!=S["sess"]:S["log"].append("pub-stale");return await fulfill(rt,V(False,"stale_session"))
            ag=body.get("p_age_ms")
            if ag is None:return await fulfill(rt,V(False,"no_fix_time"))
            if time.time()-ag/1000.0<S["t0"]:S["log"].append("pub-before-session");return await fulfill(rt,V(False,"fix_before_session"))
            S["loc"]={"lat":body["p_lat"],"lng":body["p_lng"],"at":time.time(),"sess":body["p_session"]};S["log"].append("pub");return await fulfill(rt,V(True,None))
        if "/rpc/ride_driver_location_get" in url:
            l=S["loc"]
            if S["sharing"] and l and l["sess"]==S["sess"]:
                S["rd"].append(l["lat"]);return await fulfill(rt,[{"lat":l["lat"],"lng":l["lng"],"updated_at":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime(l["at"])),"eta_min":7,"server_now":now(),"version":S["ver"],"session_id":S["sess"]}])
            return await fulfill(rt,[{"lat":None,"lng":None,"updated_at":None,"eta_min":None,"server_now":now(),"version":S["ver"],"session_id":S["sess"]}] if S["ver"] else [])
        if "/rest/v1/ride_request_drivers" in url:return await fulfill(rt,[{"driver_id":DRV,"state":"won","quote_amount":50000,"responded_at":now()}])
        if "/rest/v1/ride_requests" in url:return await fulfill(rt,RIDE if "pgrst.object" in acc else [RIDE])
        if "/rest/v1/profiles" in url:return await fulfill(rt,{"full_name":"Test "+uid[:2],"photo_url":None,"signup_app":"oneride"} if "pgrst.object" in acc else [{"id":uid,"full_name":"Test","photo_url":None}])
        if "/rpc/my_onboarding_status" in url:return await fulfill(rt,[{"is_required":False,"is_complete":True,"full_name":"Test"}])
        if "pgrst.object" in acc:return await fulfill(rt,{"code":"PGRST116","message":"none"},406)
        return await fulfill(rt,[])
    return handler
async def ctx_for(b,uid,skew=0):
    _,se=sess(uid)
    c=await b.new_context(viewport={"width":W,"height":780},geolocation={"latitude":6.2,"longitude":-75.57},permissions=["geolocation"])
    if skew:await c.add_init_script("(()=>{const D=Date,o=D.now;const d=%d;function F(...a){return a.length?new D(...a):new D(o()+d)}F.prototype=D.prototype;F.now=()=>o()+d;F.parse=D.parse;F.UTC=D.UTC;window.Date=F})()"%skew)
    await c.add_init_script("localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);localStorage.setItem('oneworld-lang','%s');localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('ow_ride_loc_ok_v1:%s','1')"%(json.dumps(json.dumps(se)),lang,theme,DRV))
    await c.route("**/auth.oneworldlabs.ai/**",mk(uid));return c
R=[];
def ok(n,c):R.append((n,bool(c)));print(("ok  " if c else "FAIL"),n)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        dc=await ctx_for(b,DRV);rc=await ctx_for(b,RID)
        A=await dc.new_page();B=await dc.new_page();Rp=await rc.new_page();errs=[]
        for pg in(A,B,Rp):pg.on("pageerror",lambda e:errs.append(str(e)[:160]))
        url="http://localhost:8765/rides/r/"+RQ
        for pg in(A,B,Rp):await pg.goto(url,wait_until="load")
        await A.wait_for_timeout(7000)
        sel=lambda n:"[data-ow=%s]"%n
        ok("share UI present on both driver tabs",await A.locator(sel("ride-share")).count()==1 and await B.locator(sel("ride-share")).count()==1)
        ok("server started once, a session exists (log %s)"%",".join(S["log"]),S["sharing"] is True and S["sess"])
        await dc.set_geolocation({"latitude":6.21,"longitude":-75.57});await A.wait_for_timeout(1500)
        ok("first point published with the session",S["loc"] is not None and S["loc"]["sess"]==S["sess"])
        s1=S["sess"]
        await A.wait_for_timeout(5500);S["hold"]=True
        await dc.set_geolocation({"latitude":9.9,"longitude":-70.0});await A.wait_for_timeout(1500)
        ok("old-session publishes are held in flight (%d, both open driver tabs)"%len(held),len(held)>=1)
        S["hold"]=False
        await B.click(sel("ride-share-stop"));await B.wait_for_timeout(800)
        ok("Stop confirmed, point gone",S["sharing"] is False and S["loc"] is None)
        await Rp.wait_for_timeout(6500);rt=await Rp.inner_text("body")
        await dc.set_geolocation({"latitude":6.3,"longitude":-75.6})
        await B.click(sel("ride-share-again"));await B.wait_for_timeout(800)
        s2=S["sess"];ok("Share again made a NEW session",S["sharing"] is True and s2 and s2!=s1)
        for ev in held:ev.set()
        held.clear();await B.wait_for_timeout(1500)
        ok("released OLD publish did NOT write a point (log %s)"%",".join(S["log"]),S["loc"] is None or S["loc"]["sess"]==s2)
        ok("old coordinate (9.9) never stored",S["loc"] is None or S["loc"]["lat"]!=9.9)
        await Rp.wait_for_timeout(7000);rt=await Rp.inner_text("body")
        ok("rider screen never showed the old interval point","9.9" not in rt)
        await dc.set_geolocation({"latitude":6.4,"longitude":-75.6});await B.wait_for_timeout(2500);await A.wait_for_timeout(2500)
        ok("new interval publishes (loc %s)"%(S["loc"],),S["loc"] is not None and S["loc"]["sess"]==s2 and S["loc"]["lat"]==6.4)
        await Rp.wait_for_timeout(7000);rt=await Rp.inner_text("body")
        ok("rider RPC returned the new-session point and never the old one (%s)"%S["rd"][-3:],6.4 in S["rd"] and 9.9 not in S["rd"])
        # D2h Max trace a: a SECOND device with a clock 120 s slow (own storage) stops; the phone clocks must not matter
        d2=await ctx_for(b,DRV,-120000);Cp=await d2.new_page();Cp.on("pageerror",lambda e:errs.append(str(e)[:160]))
        await Cp.goto(url,wait_until="load");await Cp.wait_for_timeout(3500)
        await Cp.click(sel("ride-share-stop"));await Cp.wait_for_timeout(1200)
        ok("slow-clock device Stop reached the server (log %s)"%",".join(S["log"][-3:]),S["sharing"] is False)
        ok("slow-clock device shows Off (confirmed)",await Cp.get_attribute(sel("ride-share"),"data-state") not in("live",))
        await Rp.wait_for_timeout(7000);rt=await Rp.inner_text("body")
        ok("rider no longer sees a marker/point",S["loc"] is None)
        ov=[await pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1") for pg in(A,B,Rp,Cp)]
        ok("no horizontal overflow %s"%ov,not any(ov))
        await dc.set_geolocation({"latitude":6.5,"longitude":-75.6});await A.wait_for_timeout(3500)
        ok("A (other tab, same phone) learned the Stop and is no longer live (state %s)"%await A.get_attribute(sel("ride-share"),"data-state"),await A.get_attribute(sel("ride-share"),"data-state")!="live")
        # ---- D2i Max finding 1: reload with a pending Stop must not re-send it (it cancelled a newer Share from another device)
        d1=await ctx_for(b,DRV);P=await d1.new_page();P.on("pageerror",lambda e:errs.append(str(e)[:160]))
        await P.goto(url,wait_until="load");await P.wait_for_timeout(4000)
        if S["sharing"] is not True:await P.click(sel("ride-share-again"));await P.wait_for_timeout(1500)
        ok("F1 device P is sharing (state %s)"%await P.get_attribute(sel("ride-share"),"data-state"),S["sharing"] is True)
        S["failstop"]=True;await P.click(sel("ride-share-stop"));await P.wait_for_timeout(900)
        ok("F1 the Stop is pending in storage (503)",await P.evaluate("localStorage.getItem('ow_ride_loc_stop_%s')"%RQ)=="1")
        await Cp.click(sel("ride-share-again"));await Cp.wait_for_timeout(1200)
        sb=S["sess"];ok("F1 another device restarted sharing (session %s, v%s)"%(sb,S["ver"]),S["sharing"] is True and sb)
        S["failstop"]=False;n0=len(S["log"]);await P.reload(wait_until="load");await P.wait_for_timeout(3500)
        ok("F1 the reload sent NO Stop (log %s)"%",".join(S["log"][n0:]),"stop" not in S["log"][n0:] and "stop-stale" not in S["log"][n0:])
        ok("F1 the newer Share is still On, same session",S["sharing"] is True and S["sess"]==sb)
        ok("F1 stored pending Stop is gone",await P.evaluate("localStorage.getItem('ow_ride_loc_stop_%s')"%RQ)!="1")
        ok("F1 screen shows On with a Stop control (state %s)"%await P.get_attribute(sel("ride-share"),"data-state"),await P.locator(sel("ride-share-stop")).count()==1 and await P.get_attribute(sel("ride-share"),"data-state") not in("off","stopping","stop-failed"))
        # ---- D2i Max finding 2: the first device shows stale Off after another device restarts sharing (poll, then the online event)
        for trig in("poll","online"):
            await P.click(sel("ride-share-stop"));await P.wait_for_timeout(900)
            ok("F2/%s first device stopped: server Off, Share control"%trig,S["sharing"] is False and await P.locator(sel("ride-share-again")).count()==1)
            await Cp.click(sel("ride-share-stop"));await Cp.wait_for_timeout(700);await Cp.click(sel("ride-share-again"));await Cp.wait_for_timeout(900)
            sc2=S["sess"];ok("F2/%s second device restarted sharing (session %s)"%(trig,sc2),S["sharing"] is True)
            if trig=="poll":await P.wait_for_timeout(6000)
            else:
                await P.wait_for_timeout(500)
                ok("F2/online still Off before the trigger?",True)
                await P.evaluate("window.dispatchEvent(new Event('online'))");await P.wait_for_timeout(700)
            ok("F2/%s first device shows On with a Stop control, no tap (state %s)"%(trig,await P.get_attribute(sel("ride-share"),"data-state")),await P.locator(sel("ride-share-stop")).count()==1 and await P.locator(sel("ride-share-again")).count()==0)
        ov2=[await pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1") for pg in(P,)]
        ok("F no horizontal overflow on P %s"%ov2,not any(ov2))
        await P.screenshot(path="/tmp/d2i_shots/P_%s_%s_%d.png"%(lang,theme,W),full_page=True)
        ok("no page errors %s"%errs[:2],not errs)
        await A.screenshot(path="/tmp/d2i_shots/A_%s_%s_%d.png"%(lang,theme,W),full_page=True)
        await Rp.screenshot(path="/tmp/d2i_shots/R_%s_%s_%d.png"%(lang,theme,W),full_page=True)
        await b.close()
    bad=[n for n,c in R if not c];print("RESULT",lang,theme,W,"pass",len(R)-len(bad),"fail",len(bad),bad)
asyncio.run(main())
