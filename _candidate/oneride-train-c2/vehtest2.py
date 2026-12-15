import sys,json,os; sys.path.insert(0,'/tmp'); 
BASE=sys.argv[1]; LOC=sys.argv[2] if len(sys.argv)>2 else 'en-US'
sys.argv=[sys.argv[0],BASE]
src=open('/tmp/harness3.py').read().split("with sync_playwright() as p:")[0].replace('b.new_context(viewport=','b.new_context(locale=LOC,viewport=')
exec(src)
import base64
open('/tmp/p.png','wb').write(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="))
ES=LOC.startswith('es')
T={'pending':'Sus fotos están con soporte' if ES else 'Your photos are with OneRide support','send':'Enviar para aprobación' if ES else 'Send for approval','rej':'parecen editadas' if ES else 'look edited','unk':'No pudimos confirmar' if ES else "We couldn't confirm",'chk':'Revisar de nuevo' if ES else 'Check again'}
CORS={"access-control-allow-origin":"*"}
def ful(r,status,body):
    r.fulfill(status=status,content_type="application/json",headers=CORS,body=json.dumps(body))
PEND={"status":"needs_review","reason":None,"created_at":"2026-12-15"}
REJ={"status":"rejected","reason":"edited","created_at":"2026-12-14"}
res=[]
def rec(n,ok,i=""): res.append(bool(ok)); print(("PASS " if ok else "FAIL ")+"["+LOC+"] "+n+" "+str(i),flush=True)
def stage(pg):
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        inp=pg.locator(sel+' input[type=file]').first
        for i in range(3): inp.set_input_files('/tmp/p.png'); pg.wait_for_timeout(700)
def state(pg):
    return dict(pend=pg.get_by_text(T['pending']).count(),decks=pg.locator('[data-ow=ride-car-outside]').count()+pg.locator('[data-ow=ride-car-inside]').count(),send=pg.get_by_role("button",name=T['send']).count(),rej=pg.get_by_text(T['rej']).count(),unk=pg.get_by_text(T['unk']).count())
def vehicle_session(p,get_handler,post_status=None):
    b,pg,errs,st=mk(p,None,checks_delay=0)
    held=[]; gets=[0]
    def hg(r):
        if r.request.method!="GET": return r.continue_()
        gets[0]+=1; get_handler(r,held,gets[0])
    pg.route("**/rest/v1/ride_vehicle_checks*",hg)
    if post_status:
        def hp(r):
            if r.request.method=="POST" and r.request.post_data and "photos" in r.request.post_data: st["checks_posts"]+=1; return ful(r,post_status,{"error":"down"})
            r.fallback()
        pg.route("**/functions/v1/ride-vehicle-check*",hp)
    pg.goto(BASE+"/rides/vehicle"); pg.wait_for_timeout(2500)
    return b,pg,errs,st,held
with sync_playwright() as p:
    # J0 core: accepted write, late older rejected read must not reopen
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:h.append(r))
    stage(pg); pg.get_by_role("button",name=T['send']).click(); pg.wait_for_timeout(1500)
    s1=state(pg)
    for r in list(held): ful(r,200,REJ)
    pg.wait_for_timeout(800); s2=state(pg)
    rec("J0 accepted write then late older rejected read keeps pending, decks closed",s1['pend']==1 and s2['pend']==1 and s2['decks']==0 and s2['send']==0 and s2['rej']==0,(s1,s2,st['checks_posts']))
    b.close()
    # J1 Max#1: write 503, initial 200 pending renders, follow-up revalidation 500 must keep pending
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:h.append(r),post_status=503)
    stage(pg); pg.get_by_role("button",name=T['send']).click(); pg.wait_for_timeout(1800)
    ful(held[0],200,PEND); pg.wait_for_timeout(700); a=state(pg)
    ful(held[1],500,{"message":"boom"}); pg.wait_for_timeout(900); c=state(pg)
    rec("J1 initial pending then follow-up 500 keeps pending, no decks, no Send",a['pend']==1 and c['pend']==1 and c['decks']==0 and c['send']==0,(len(held),a,c))
    b.close()
    # J2 Max#2: initial read held (older rejected), write 503, revalidation 200 pending, then older rejected released
    def h2(r,h,n):
        if n==1: h.append(r)
        else: ful(r,200,PEND)
    b,pg,errs,st,held=vehicle_session(p,h2,post_status=503)
    stage(pg); pg.get_by_role("button",name=T['send']).click(); pg.wait_for_timeout(1800); a=state(pg)
    ful(held[0],200,REJ); pg.wait_for_timeout(900); c=state(pg)
    rec("J2 older rejected read after newer pending never reopens decks or Send",a['pend']==1 and c['pend']==1 and c['decks']==0 and c['send']==0 and c['rej']==0,(len(held),a,c))
    b.close()
    # J3 never-confirmed status: reads 500, write 503, revalidation 500 -> Send blocked with Check again; then 200 null clears
    mode={"ok":False}
    def h3(r,h,n):
        ful(r,200,None) if mode["ok"] else ful(r,500,{"message":"boom"})
    b,pg,errs,st,held=vehicle_session(p,h3,post_status=503)
    stage(pg); btn=pg.get_by_role("button",name=T['send']); pg.wait_for_timeout(1800)
    try: btn.click(timeout=1500)
    except Exception: pass
    a=state(pg); dis=btn.count() and btn.is_disabled()
    mode["ok"]=True
    try: pg.get_by_role("button",name=T['chk']).click(timeout=4000); pg.wait_for_timeout(1200)
    except Exception: pass
    c=state(pg)
    rec("J3 unconfirmed status blocks repeat Send with Check again, clears after a successful read",a['unk']==1 and dis and c['unk']==0 and c['send']==1,(a,dis,c))
    b.close()
    # J4 ordinary: no history, 3+3 -> Send enabled, one POST, not blocked
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:ful(r,200,None))
    stage(pg); btn=pg.get_by_role("button",name=T['send']); en=btn.is_enabled(); btn.click(); pg.wait_for_timeout(1500)
    rec("J4 ordinary first submit still works, one POST",en and st['checks_posts']==1,(st['checks_posts'],errs[:1]))
    b.close()
    # ---- C2 initial-read gate (Max HOLD on bc47f608): first status read fails before any success
    def initial_fail(kind):
        mode={"ok":False,"body":None}
        def hh(r,h,n):
            if mode["ok"]: return ful(r,200,mode["body"])
            if kind=="500": return ful(r,500,{"message":"boom"})
            if kind=="abort": return r.abort()
            if kind=="hang": h.append(r); return
        return mode,hh
    for kind in ("500","abort","hang"):
        mode,hh=initial_fail(kind)
        b,pg,errs,st,held=vehicle_session(p,hh)
        stage(pg)
        wait=14500 if kind=="hang" else 1500
        pg.wait_for_timeout(wait)
        btn=pg.get_by_role("button",name=T['send']); a=state(pg)
        dis=btn.count()==1 and btn.is_disabled()
        # attempt a tap anyway: no POST must go out
        try: btn.click(timeout=1500,force=True)
        except Exception: pass
        pg.wait_for_timeout(600)
        rec("J5-"+kind+" initial read fails: unknown notice + Check again shown, Send disabled, no POST",a['unk']==1 and dis and st['checks_posts']==0 and pg.get_by_role("button",name=T['chk']).count()==1,(a,dis,st['checks_posts']))
        mode["ok"]=True; mode["body"]=PEND
        try: pg.get_by_role("button",name=T['chk']).click(timeout=4000); pg.wait_for_timeout(1200)
        except Exception: pass
        c=state(pg)
        rec("J6-"+kind+" Check again recovers to pending: notice gone, decks closed, no Send",c['unk']==0 and c['pend']==1 and c['decks']==0 and c['send']==0,c)
        b.close()
    # recovery to empty (no history) re-enables Send; recovery to rejected shows reason and decks
    for body,name in ((None,"empty"),(REJ,"rejected")):
        mode,hh=initial_fail("500")
        b,pg,errs,st,held=vehicle_session(p,hh)
        stage(pg); pg.wait_for_timeout(1200)
        mode["ok"]=True; mode["body"]=body
        try: pg.get_by_role("button",name=T['chk']).click(timeout=4000); pg.wait_for_timeout(1200)
        except Exception: pass
        c=state(pg); sb=pg.get_by_role("button",name=T['send'])
        okk=(c['unk']==0 and c['send']==1 and sb.is_enabled()) if name=="empty" else (c['unk']==0 and c['rej']==1)
        rec("J7-"+name+" Check again recovers to "+name,okk,c)
        b.close()
print("TOTAL",sum(res),"/",len(res))
