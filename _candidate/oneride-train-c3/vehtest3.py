# usage: vehtest3.py <base> <locale> <scheme light|dark> <width 390|320>
import sys,json,os; sys.path.insert(0,'/tmp')
BASE=sys.argv[1]; LOC=sys.argv[2]; SCHEME=sys.argv[3]; W=int(sys.argv[4]); H_=844 if W==390 else 568
sys.argv=[sys.argv[0],BASE]
src=open('/tmp/harness3.py').read().split("with sync_playwright() as p:")[0].replace('b.new_context(viewport=','b.new_context(locale=LOC,viewport=')
exec(src)
import base64
open('/tmp/p.png','wb').write(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="))
ES=LOC.startswith('es')
T={'pending':'Sus fotos están con soporte' if ES else 'Your photos are with OneRide support','send':'Enviar para aprobación' if ES else 'Send for approval','busy':'Revisando fotos' if ES else 'Checking photos','rej':'parecen editadas' if ES else 'look edited','unk':'No pudimos confirmar' if ES else "We couldn't confirm",'chk':'Revisar de nuevo' if ES else 'Check again'}
CORS={"access-control-allow-origin":"*"}
def ful(r,status,body): r.fulfill(status=status,content_type="application/json",headers=CORS,body=json.dumps(body))
PEND={"status":"needs_review","reason":None,"created_at":"2026-12-15"}
REJ={"status":"rejected","reason":"edited","created_at":"2026-12-14"}
TAG="["+LOC+" "+SCHEME+" "+str(W)+"] "
res=[]
def rec(n,ok,i=""): res.append(bool(ok)); print(("PASS " if ok else "FAIL ")+TAG+n+" "+str(i),flush=True)
def stage(pg,st=None):
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        inp=pg.locator(sel+' input[type=file]').first
        for i in range(3): inp.set_input_files('/tmp/p.png'); pg.wait_for_timeout(700)
    if st is not None: st['sbase']=st['storage']
def sendbtn(pg): return pg.locator('[data-ow=ride-car-photos] button.btn-primary').first
def state(pg):
    b=sendbtn(pg)
    return dict(pend=pg.get_by_text(T['pending']).count(),decks=pg.locator('[data-ow=ride-car-outside]').count()+pg.locator('[data-ow=ride-car-inside]').count(),send=pg.get_by_role("button",name=T['send']).count(),rej=pg.get_by_text(T['rej']).count(),unk=pg.get_by_text(T['unk']).count(),btn_dis=(b.is_disabled() if b.count() else None),btn_txt=((b.inner_text() or '')[:20] if b.count() else None))
def vehicle_session(p,get_handler,post_status=None):
    b,pg,errs,st=mk(p,None,checks_delay=0)
    pg.set_viewport_size({"width":W,"height":H_}); pg.emulate_media(color_scheme=SCHEME)
    st["storage"]=0
    pg.on("request",lambda r: st.__setitem__("storage",st["storage"]+1) if ("/storage/v1/" in r.url and r.method!="GET") else None)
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
def tap(pg):
    try: sendbtn(pg).click(timeout=1500,force=True)
    except Exception: pass
    pg.wait_for_timeout(600)
def wire(st): return (st['checks_posts'],st['storage']-st.get('sbase',0))
def theme_ok(pg):
    dark=pg.evaluate("document.documentElement.classList.contains('dark')||matchMedia('(prefers-color-scheme: dark)').matches")
    return dark==(SCHEME=='dark')
def overflow(pg): return pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
with sync_playwright() as p:
    for name,body in (("empty",None),("pending",PEND),("rejected",REJ)):
        b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:h.append(r))
        stage(pg,st); a=state(pg); tap(pg); tap(pg); pg.wait_for_timeout(1500); mid=state(pg); w0=wire(st)
        rec("A-"+name+" first read held: Send disabled with Checking label, taps put nothing on the wire",a['btn_dis'] is True and T['busy'] in (a['btn_txt'] or '') and mid['btn_dis'] is True and w0==(0,0),(a,w0,len(held)))
        ful(held[0],200,body); pg.wait_for_timeout(1200); c=state(pg)
        if name=="empty":
            en=sendbtn(pg).is_enabled(); sendbtn(pg).click(); pg.wait_for_timeout(1500)
            rec("A-empty answer eligible: Send enabled, one tap = one POST",en and c['send']==1 and st['checks_posts']==1,(c,wire(st)))
        elif name=="pending":
            rec("A-pending answer: pending shown, decks closed, no Send, still zero wire",c['pend']==1 and c['decks']==0 and c['send']==0 and wire(st)==(0,0),(c,wire(st)))
        else:
            rec("A-rejected answer: reason shown, Send enabled (eligible to resend)",c['rej']==1 and c['btn_dis'] is False and wire(st)==(0,0),(c,wire(st)))
        rec("A-"+name+" theme applied, no horizontal overflow, no page errors",theme_ok(pg) and overflow(pg) and not errs,(theme_ok(pg),overflow(pg),errs[:1]))
        b.close()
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
        b,pg,errs,st,held=vehicle_session(p,hh); stage(pg,st)
        early=state(pg); tap(pg)
        if kind=="hang": rec("B-hang early (before the 12s timeout): Send disabled, zero wire",early['btn_dis'] is True and wire(st)==(0,0),(early,wire(st)))
        pg.wait_for_timeout(14500 if kind=="hang" else 1500)
        a=state(pg); tap(pg)
        rec("B-"+kind+" after failure/timeout: unknown notice + Check again, Send disabled, zero wire",a['unk']==1 and a['btn_dis'] is True and wire(st)==(0,0) and pg.get_by_role("button",name=T['chk']).count()==1,(a,wire(st)))
        mode["ok"]=True; mode["body"]=PEND
        try: pg.get_by_role("button",name=T['chk']).click(timeout=4000); pg.wait_for_timeout(1200)
        except Exception: pass
        c=state(pg)
        rec("B-"+kind+" Check again recovers to pending: notice gone, decks closed, no Send",c['unk']==0 and c['pend']==1 and c['decks']==0 and c['send']==0,c)
        b.close()
    for body,name in ((None,"empty"),(REJ,"rejected")):
        mode,hh=initial_fail("500")
        b,pg,errs,st,held=vehicle_session(p,hh); stage(pg,st); pg.wait_for_timeout(1200)
        mode["ok"]=True; mode["body"]=body
        try: pg.get_by_role("button",name=T['chk']).click(timeout=4000); pg.wait_for_timeout(1200)
        except Exception: pass
        c=state(pg)
        okk=(c['unk']==0 and c['btn_dis'] is False) if name=="empty" else (c['unk']==0 and c['rej']==1)
        rec("B-recover-"+name+" Check again recovers to "+name,okk,c)
        b.close()
    def hh2(r,h,n):
        if n==1: return ful(r,500,{"message":"boom"})
        h.append(r)
    b,pg,errs,st,held=vehicle_session(p,hh2); stage(pg,st); pg.wait_for_timeout(800)
    try: pg.get_by_role("button",name=T['chk']).click(timeout=4000)
    except Exception: pass
    pg.wait_for_timeout(800); tap(pg); a=state(pg)
    rec("C retry read held in flight: Send disabled, zero wire",a['btn_dis'] is True and wire(st)==(0,0) and len(held)==1,(a,wire(st),len(held)))
    ful(held[0],200,None); pg.wait_for_timeout(1200)
    en=sendbtn(pg).is_enabled(); sendbtn(pg).click(); pg.wait_for_timeout(1500)
    rec("C retry answered empty: Send enabled, one POST",en and st['checks_posts']==1,wire(st)); b.close()
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:ful(r,200,None)); stage(pg,st)
    en=sendbtn(pg).is_enabled(); sendbtn(pg).click(); pg.wait_for_timeout(1500)
    rec("D ordinary submit: enabled, one POST",en and st['checks_posts']==1,(wire(st),errs[:1])); b.close()
    def he(r,h,n): ful(r,200,None) if n==1 else ful(r,500,{"message":"boom"})
    b,pg,errs,st,held=vehicle_session(p,he); stage(pg,st); sendbtn(pg).click(); pg.wait_for_timeout(2000); c=state(pg)
    rec("E accepted write then revalidation 500 keeps pending, no Send, one POST",c['pend']==1 and c['decks']==0 and c['send']==0 and st['checks_posts']==1,(c,wire(st))); b.close()
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:ful(r,200,None),post_status=503); stage(pg,st); sendbtn(pg).click(); pg.wait_for_timeout(2000); c=state(pg)
    rec("F write 503 never shows pending/sent",c['pend']==0 and st['checks_posts']==1,(c,wire(st))); b.close()
    b,pg,errs,st,held=vehicle_session(p,lambda r,h,n:h.append(r)); stage(pg,st); a=state(pg); tap(pg)
    rec("G fresh load, first read held: Send disabled, zero wire",a['btn_dis'] is True and wire(st)==(0,0),(a,wire(st))); b.close()
print("TOTAL",sum(res),"/",len(res))
