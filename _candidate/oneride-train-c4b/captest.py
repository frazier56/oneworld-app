# usage: vehtest4.py <base> <locale> <scheme light|dark> <width 390|320>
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
def stage_z(pg):
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        inp=pg.locator(sel+' input[type=file]').first
        for i in range(3):
            try: inp.set_input_files('/tmp/p.png',timeout=1500)
            except Exception: pass
            pg.wait_for_timeout(500)
def guard(pg):
    return pg.evaluate("""()=>{const s=document.querySelector('[data-ow=ride-car-photos]');if(!s)return null;const f=[...s.querySelectorAll('[data-ow-guard]')];const i=[...s.querySelectorAll('input[type=file]')];return {fs:f.length,closed:f.filter(x=>x.getAttribute('data-ow-guard')==='closed').length,fsDis:f.filter(x=>x.disabled).length,inert:f.filter(x=>x.hasAttribute('inert')).length,inDis:i.filter(x=>x.disabled).length,inAria:i.filter(x=>x.getAttribute('aria-disabled')==='true').length,inputs:i.length,checking:!!s.querySelector('[data-ow=ride-car-checking]')}}""")
def synth(pg):
    pg.evaluate("""()=>{for(const sel of ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']){const el=document.querySelector(sel);if(!el)continue;const dt=new DataTransfer();dt.items.add(new File([new Uint8Array([1,2,3])],'a.jpg',{type:'image/jpeg'}));for(const t of ['drop','paste']){const ev=new Event(t,{bubbles:true,cancelable:true});ev.dataTransfer=dt;ev.clipboardData=dt;el.dispatchEvent(ev)}const inp=el.querySelector('input[type=file]');if(inp){try{inp.files=dt.files}catch(e){}inp.dispatchEvent(new Event('change',{bubbles:true}));inp.dispatchEvent(new Event('input',{bubbles:true}))}}}""")
    pg.wait_for_timeout(600)
def gz(pg):
    g=guard(pg); return g if g else dict(fs=0,closed=0,fsDis=0,inert=0,inDis=0,inAria=0,inputs=0,checking=False)

def fill_cap(pg):
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        inp=pg.locator(sel+' input[type=file]').first
        for i in range(8):
            if inp.is_disabled(): break
            try: inp.set_input_files('/tmp/pi%d.png'%(i+(4 if 'inside' in sel else 0)),timeout=1500)
            except Exception: break
            pg.wait_for_timeout(500)
def capstate(pg):
    return pg.evaluate("""()=>[...document.querySelectorAll('[data-ow=ride-car-photos] input[type=file]')].map(i=>({dis:i.disabled,g:i.getAttribute('data-ow-g'),ar:i.getAttribute('aria-disabled'),inFull:!!i.closest('[data-ow=ride-car-outside],[data-ow=ride-car-inside]')}))""")
def choosers(pg):
    n=0
    for sel in ['[data-ow=ride-car-outside]','[data-ow=ride-car-inside]']:
        lab=pg.locator(sel+' label[data-ow=media-add]').first
        try:
            with pg.expect_file_chooser(timeout=1200): lab.click(force=True)
            n+=1
        except Exception: pass
    return n
with sync_playwright() as p:
    def hh(r,h,n):
        if n==1: return ful(r,200,REJ)
        if n==2: return ful(r,500,{"message":"boom"})
        return ful(r,200,REJ)
    b,pg,errs,st,held=vehicle_session(p,hh,post_status=503)
    uc=[0]
    def up(r):
        if r.request.method=='GET': return r.fallback()
        uc[0]+=1; r.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'Key':'u%d'%uc[0],'path':'u%d'%uc[0]}))
    pg.route('**/storage/v1/**',up)
    fill_cap(pg); full=capstate(pg); print('thumbs at fill',pg.evaluate("document.querySelector('[data-ow=ride-car-outside]').innerText.split(String.fromCharCode(10)).slice(0,1).join()"),pg.evaluate("document.querySelector('[data-ow=ride-car-outside]').innerText.slice(0,300)")); st['sbase']=st['storage']
    sendbtn(pg).click(); pg.wait_for_timeout(2500)
    mid=capstate(pg)
    try: pg.get_by_role("button",name=T['chk']).click(timeout=4000)
    except Exception: pass
    pg.wait_for_timeout(2000)
    aft=capstate(pg); ch=choosers(pg); w0=(st['storage']-st['sbase'])
    rec("K1 cap reopen: both pickers still disabled at cap after gate reopens, zero choosers, zero uploads",all(x['dis'] for x in aft) and len(aft)==2 and ch==0 and w0==0,(full,mid,aft,ch,w0))
    g=gz(pg); rec("K1 gate open (fieldset enabled, not inert)",g['fs']==2 and g['closed']==0,g)
    # remove one photo from first deck, picker re-enables, re-add works, disables again at cap
    try:
        pg.locator('[data-ow=ride-car-outside] [data-testid=photo-menu-0]').first.click(timeout=3000); pg.wait_for_timeout(500)
        print('menu',pg.locator('[role=menu] [role=menuitem]').all_inner_texts()); pg.locator('[role=menu] [role=menuitem]').last.click(timeout=3000); pg.wait_for_timeout(800)
    except Exception as e: print('remove-step',e)
    pg.wait_for_timeout(600)
    a2=capstate(pg); cnt=lambda: pg.evaluate("document.querySelector('[data-ow=ride-car-outside]').innerText.split(String.fromCharCode(10)).slice(0,1).join()"); print('thumbs after remove',cnt())
    rec("K2 remove: that deck picker enabled (React-controlled), other deck still disabled",a2[0]['dis'] is False and a2[1]['dis'] is True,a2)
    fill_cap(pg); pg.wait_for_timeout(800); a3=capstate(pg)
    rec("K3 re-add to cap works and both pickers disable again at cap",a3[0]['dis'] is True and a3[1]['dis'] is True,a3)
    rec("K4 no page errors",not errs,errs[:1]); b.close()
    # same but gate reopens via a different path: eligible-empty answer after retry
    def h3(r,h,n): return ful(r,200,REJ) if n==1 else ful(r,500,{"message":"x"}) if n==2 else ful(r,200,REJ)
    b,pg,errs,st,held=vehicle_session(p,h3,post_status=503); fill_cap(pg)
    pg.evaluate("window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1500)
    aft=capstate(pg)
    rec("K5 focus/visibility revalidation keeps full decks disabled",all(x['dis'] for x in aft),aft); b.close()
print("TOTAL",sum(res),"/",len(res))
