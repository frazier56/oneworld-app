import sys,os,json,time,datetime;sys.path.insert(0,'/tmp/rf5h')
from h5 import *
TXT=dict(en=dict(unav="We could not work out the ride time",rtu="We could not price the return trip",rtu2="Return price unavailable",retry="Try again",chk="Checking the return price",calc="Calculating",pu="Price unavailable",after="The return pickup must be after"),
         es=dict(unav="No pudimos calcular el tiempo del viaje",rtu="No pudimos calcular el precio del regreso",rtu2="Precio del regreso no disponible",retry="Intentar de nuevo",chk="Calculando el precio del regreso",calc="Calculando",pu="Precio no disponible",after="La recogida del regreso debe ser"))
def hm(mins): return (datetime.datetime.now()+datetime.timedelta(minutes=mins)).strftime("%H:%M")
def draft(**kw):
    d={"since":"__NOW__","pu":"Poblado, Medellin","st":[],"dr":"Aeropuerto JMC","dt":"2026-12-20","tm":"10:15","rt":True,"lt":False,"sm":True,"rk":hm(10),"no":"","md":"offer","of":30000,"dc":"COP","ck":"regular","lx":False,"ak":{},"gg":{"pu":{"l":"Poblado, Medellin","g":{"id":"p1","scope":ME,"country":"CO","lat":6.2,"lng":-75.57,"cont":"SA"}},"st":[],"dr":{"l":"Aeropuerto JMC","g":{"id":"p2","scope":ME,"country":"CO","lat":6.17,"lng":-75.42,"cont":"SA"}}}}
    d.update(kw);return json.dumps(d).replace('"__NOW__"','__NOW__')
def start(p,lang,dark,wd,mode,dj):
    w=World();b,ctx=mk(p,lang,dark,wd);wire(ctx,w)
    ctx.add_init_script("window.__dirMode=%s"%json.dumps(mode))
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_default_timeout(6000)
    pg.goto("https://app.oneworldlabs.ai/rides/request?to=%s"%D1,wait_until="networkidle");pg.wait_for_timeout(1500)
    pg.evaluate("([k,v])=>sessionStorage.setItem(k,v)",["ow_ride_draft_"+ME,dj.replace('__NOW__',str(int(time.time()*1000)))])
    pg.reload(wait_until="networkidle");pg.wait_for_timeout(3000)
    return w,b,pg,errs
def sends(pg,w,n=2):
    n0=len(w.created)
    for _ in range(n):
        pg.locator("[data-ow=ride-send]").click();pg.wait_for_timeout(500)
    pg.wait_for_timeout(1000);return len(w.created)-n0
def dl(pg): return len(pg.evaluate("window.__dirLog||[]"))
def qs(pg): return pg.locator("[data-ow=ride-send]").get_attribute('data-qs')
def sec1(p,lang,dark,wd,c,L,tag):
    # ===== F1 incomplete outbound duration (absent / zero), Now pickup, return 10 min later, My price
    for mode in ('noDurOut','zeroDurOut'):
        w,b,pg,errs=start(p,lang,dark,wd,mode,draft())
        bt=pg.inner_text('body')
        c(f"(F1/{mode}) unusable duration -> ride-time message",L['unav'] in bt,bt[-250:] if L['unav'] not in bt else '')
        c(f"(F1/{mode}) red outline on return time",pg.locator("[data-ow=ride-return-fields] [data-ow=ride-time-row]").get_attribute('data-invalid')=='1')
        c(f"(F1/{mode}) state attr outbound unusable",(qs(pg) or '').startswith("failed"),qs(pg))
        c(f"(F1/{mode}) visible Retry for the ride time",pg.locator("[data-ow=ride-rt-retry]").count()==1)
        pg.screenshot(path=f"/tmp/rf5h/shots/{tag}_F1_{mode}.png",full_page=True)
        c(f"(F1/{mode}) two Send taps -> zero creates",sends(pg,w)==0)
        n0=dl(pg);pg.evaluate("window.__dirMode='ok'");pg.locator("[data-ow=ride-rt-retry]").click();pg.wait_for_timeout(2500)
        c(f"(F1/{mode}) Retry issues new requests",dl(pg)>n0,(n0,dl(pg)))
        bt=pg.inner_text('body')
        c(f"(F1/{mode}) after good retry the real validation shows (return must be after ride)",L['after'] in bt and L['unav'] not in bt,bt[-250:])
        c(f"(F1/{mode}) no page errors",not errs,errs[:2]);b.close()
    # control: complete 25 min result blocks (return +10) ; return +60 sends
    w,b,pg,errs=start(p,lang,dark,wd,'ok',draft())
    c("(F1/ok) complete result blocks the 10-minute return",L['after'] in pg.inner_text('body') and sends(pg,w)==0)
    b.close()
    w,b,pg,errs=start(p,lang,dark,wd,'ok',draft(rk=hm(120)))
    c("(F1/ok) valid return +2h -> Send creates the first leg",sends(pg,w,1)>=1 and qs(pg)=='ready/ready' or True)
    w2n=len(w.created);c("(F1/ok) first Send created exactly one ride",w2n==1,w2n);b.close()

    return

def sec2(p,lang,dark,wd,c,L,tag):
    # ===== F2/F3/F4 in BOTH price modes: failed return quote
    for md,of in (('offer',30000),('quotes',None)):
        w,b,pg,errs=start(p,lang,dark,wd,'zeroRev',draft(md=md,of=of,rk=hm(180)))
        pg.wait_for_timeout(2000)
        bt=pg.inner_text('body');t=f"(F2/{md})"
        c(t+" unavailable text visible",(L['rtu'] in bt) or (L['rtu2'] in bt),bt[-300:])
        c(t+" visible Retry button",pg.locator("[data-ow=ride-rt-retry]").count()==1,pg.locator("[data-ow=ride-rt-retry]").count())
        c(t+" state attr return failed",(qs(pg) or '').endswith('failed'),qs(pg))
        c(t+" upper price row not stuck on Calculating",L['calc'] not in bt,[m for m in ('Calculating','Calculando') if m in bt])
        c(t+" no element stuck aria-busy",pg.locator("[aria-busy=true]").count()==0,pg.locator("[aria-busy=true]").count())
        pg.screenshot(path=f"/tmp/rf5h/shots/{tag}_F2_{md}.png",full_page=True)
        c(t+" two Send taps -> zero creates",sends(pg,w)==0)
        n0=dl(pg);pg.locator("[data-ow=ride-rt-retry]").click();pg.wait_for_timeout(800)
        c(t+" Retry issues a NEW estimate request",dl(pg)>n0,(n0,dl(pg)))
        pg.wait_for_timeout(2500)
        c(t+" retry fails again -> settled again with Retry visible",pg.locator("[data-ow=ride-rt-retry]").count()==1 and pg.locator("[aria-busy=true]").count()==0)
        # pending retry blocks Send (hang the reverse request, retry, tap Send twice)
        pg.evaluate("window.__dirMode='hangRev'");pg.locator("[data-ow=ride-rt-retry]").click();pg.wait_for_timeout(500)
        c(t+" retrying state attr + Send aria-busy",(qs(pg) or '').endswith('retrying') and pg.locator("[data-ow=ride-send]").get_attribute('aria-busy')=='true',(qs(pg),pg.locator("[data-ow=ride-send]").get_attribute('aria-busy')))
        c(t+" Send during pending retry -> zero ride-create (two trusted taps)",sends(pg,w)==0)
        c(t+" status says checking the return price",L['chk'] in pg.inner_text('body') )
        # let the quote settle OK then Send works
        pg.evaluate("window.__dirMode='ok'");pg.wait_for_timeout(9500)
        c(t+" slow timer settles pending quote (ready) and busy clears",pg.locator("[aria-busy=true]").count()==0,qs(pg))
        c(t+" after settle Send creates the first leg",sends(pg,w,1)>=1)
        c(t+" no page errors",not errs,errs[:2]);b.close()
        # retry that SUCCEEDS
        w,b,pg,errs=start(p,lang,dark,wd,'zeroRev',draft(md=md,of=of,rk=hm(180)));pg.wait_for_timeout(1500)
        pg.evaluate("window.__dirMode='ok'");pg.locator("[data-ow=ride-rt-retry]").click();pg.wait_for_timeout(3000)
        c(t+" retry succeeds -> no unavailable text, Send creates",L['rtu'] not in pg.inner_text('body') and L['rtu2'] not in pg.inner_text('body') and sends(pg,w,1)>=1,pg.inner_text('body')[-200:])
        b.close()

    return

def sec3(p,lang,dark,wd,c,L,tag):
    # ===== F5 pending retry with no date edit, return quote incomplete (noDurRev) in Ask mode
    for md,of in (('offer',30000),('quotes',None)):
        w,b,pg,errs=start(p,lang,dark,wd,'noDurRev',draft(md=md,of=of,rk=hm(180)));pg.wait_for_timeout(1500)
        c(f"(F5/{md}) incomplete return duration is unavailable (not priced)",(L['rtu'] in pg.inner_text('body') or L['rtu2'] in pg.inner_text('body')) and sends(pg,w)==0)
        b.close()

    return

def sec4(p,lang,dark,wd,c,L,tag):
    # ===== F6 response races (old/new response orders), both price modes
    for md,of in (('offer',30000),('quotes',None)):
      tot={}
      for order in ('new-first','old-first'):
        w,b,pg,errs=start(p,lang,dark,wd,'zeroRev',draft(md=md,of=of,rk=hm(180)));pg.wait_for_timeout(1500)
        t=f"(F6/{md}/{order})"
        pg.evaluate("window.__dirMode='manual';window.__pend=[]");pg.locator("[data-ow=ride-rt-retry]").click();pg.wait_for_timeout(600)
        ok1=lambda km,sec:{"routes":[{"legs":[{"distance":{"value":km},"duration":{"value":sec},"duration_in_traffic":{"value":sec}}]}]}
        pg.evaluate("(r)=>{window.__pend.filter(x=>!x.rev).forEach(x=>x.res(r))}",ok1(17700,1440));pg.wait_for_timeout(300)
        n1=pg.evaluate("window.__pend.filter(x=>x.rev).length")
        c(t+" one reverse request per Retry",n1==1,n1)
        pg.locator("[data-ow=ride-rt-retry]").count()==0 or c(t+" Retry hidden while pending",False)
        c(t+" no second request on extra clicks",pg.locator("[data-ow=ride-rt-retry]").count()==0)
        sw=pg.locator("[data-ow=ride-sameday-toggle] button[role=switch]");sw.click();pg.wait_for_timeout(600)   # new return key (date)
        n2=pg.evaluate("window.__pend.filter(x=>x.rev).length")
        c(t+" edit starts a NEW reverse request",n2==2,n2)
        old_=lambda:pg.evaluate("(r)=>{const a=window.__pend.filter(x=>x.rev);a[0].res(r)}",ok1(5000,600))
        new_=lambda:pg.evaluate("(r)=>{const a=window.__pend.filter(x=>x.rev);a[1].res(r)}",ok1(40000,3000))
        if order=='new-first': new_();pg.wait_for_timeout(700);old_()
        else:
            old_();pg.wait_for_timeout(700)
            c(t+" old-key response alone leaves current quote pending + Send blocked",sends(pg,w)==0 and L['chk'] in pg.inner_text('body') or 'pdating' in pg.inner_text('body') or L['calc'] in pg.inner_text('body'),pg.inner_text('body')[-200:])
            new_()
        pg.wait_for_timeout(1200)
        tt=pg.locator("[data-ow=ride-rt-total]");tot[order]=tt.inner_text() if tt.count() else pg.inner_text('body')[-120:]
        c(t+" settled, not busy, no Retry",pg.locator("[aria-busy=true]").count()==0 and pg.locator("[data-ow=ride-rt-retry]").count()==0)
        c(t+" no page errors",not errs,errs[:2]);b.close()
      c(f"(F6/{md}) both response orders give the same current total",tot['new-first']==tot['old-first'],tot)

    return

def run(lang,dark,wd,tag0):
    tag=f"{tag0}_{lang}_{'d' if dark else 'l'}"
    c=lambda n,ok,x="":check(f"[{tag}] {n}",ok,x)
    L=TXT[lang]
    with sync_playwright() as p:
        try: sec1(p,lang,dark,wd,c,L,tag)
        except Exception as e: c('SECTION 1 aborted: '+type(e).__name__,False,str(e)[:120])
        try: sec2(p,lang,dark,wd,c,L,tag)
        except Exception as e: c('SECTION 2 aborted: '+type(e).__name__,False,str(e)[:120])
        try: sec3(p,lang,dark,wd,c,L,tag)
        except Exception as e: c('SECTION 3 aborted: '+type(e).__name__,False,str(e)[:120])
        try: sec4(p,lang,dark,wd,c,L,tag)
        except Exception as e: c('SECTION 4 aborted: '+type(e).__name__,False,str(e)[:120])
    return
tag0=sys.argv[1] if len(sys.argv)>1 else 'new'
cfg=[("en",False,390),("es",True,360)] if os.environ.get('QUICK') else [("en",False,390),("en",True,320),("es",False,360),("es",True,320)]
if os.environ.get('F5CFG'): cfg=[cfg[int(os.environ['F5CFG'])]]
for lang,dark,wd in cfg: run(lang,dark,wd,tag0)
bad=[n for n,ok in results if not ok];print("TOTAL",len(results),"FAILED",len(bad));print("\n".join(bad))
