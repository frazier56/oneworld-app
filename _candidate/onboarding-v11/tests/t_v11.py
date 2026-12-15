import sys,json,time
sys.path.insert(0,'/tmp/v10w'); sys.path.insert(0,'/tmp/v9w'); sys.path.insert(0,'/tmp/v8w'); sys.path.insert(0,'/tmp/v7w'); sys.path.insert(0,'/tmp/v6w')
from t_v10 import *
import t_v10
from playwright.sync_api import sync_playwright
import h6
# ---------- 1) first Finish sends the city the member entered
def F1_explicit_city(lang,path,stored):
    tag='F1 explicit-city-%s-%s-stored:%s'%(lang,path,stored or 'blank')
    def f(ctx,st,errs):
        routes8(ctx,st); comp_recorder(ctx,st); prof_route11(ctx,st)
        p=ctx.new_page(); p.set_default_timeout(8000); p.goto(BASE+'/join'); p.wait_for_timeout(5500)
        p.locator('input:not([type=checkbox])').first.fill('Bogotá'); p.locator('input[type=checkbox]').first.check()
        p.evaluate(JC); p.wait_for_timeout(4500)
        chk(tag+' request carries the entered city (%s)'%st.get('comp_loc'),st.get('comp_loc')==['Bogotá'])
        chk(tag+' saved city is Bogotá (%s)'%st['status'].get('location'),st['status'].get('location')=='Bogotá')
        chk(tag+' advances to the next step',p.locator('[data-ow="intent-cat-rides"]').count()==1)
    run_ctx(f,lang=lang,status=dict(NOTDONE,location=stored),pre_js=lockjs(path))
# abandoned owner: A (other tab, same browser) died mid-completion with Medellín; B enters Bogotá and must send Bogotá
def F1c_abandoned_owner(lang):
    tag='F1c abandoned-owner-%s'%lang
    def f(ctx,st,errs):
        routes8(ctx,st); st['hold']=True; comp_recorder(ctx,st)
        p1=ctx.new_page(); p2=ctx.new_page()
        for p in (p1,p2): p.set_default_timeout(8000); p.goto(BASE+'/join'); p.wait_for_timeout(5500)
        p1.locator('input:not([type=checkbox])').first.fill('Medellín'); p1.locator('input[type=checkbox]').first.check()
        p2.locator('input:not([type=checkbox])').first.fill('Bogotá'); p2.locator('input[type=checkbox]').first.check()
        p1.evaluate(JC); p1.wait_for_timeout(1500)
        chk(tag+' first completion pending (Medellín)',count(st,'comp')==1 and st.get('held_loc')=='Medellín')
        p1.close()
        p2.evaluate(JC); p2.wait_for_timeout(34000)   # REAL time: lease expiry 15 s + 6 s extra silence
        chk(tag+' B sent a completion of its own (%s)'%st.get('comp_loc'),len(st.get('comp_loc',[]))>=2)
        chk(tag+' B sent Bogotá, never the dead tab\'s Medellín (%s)'%st.get('comp_loc'),st.get('comp_loc',[None,None])[-1]=='Bogotá')
    run_ctx(f,lang=lang,status=dict(NOTDONE),pre_js=NOLOCKS)
# ---------- 3) Advertise
def prof_route11(ctx,st):
    def prof(route):
        r=route.request
        if r.method=='GET' and 'select=location' in r.url:
            m=st.get('prof_mode','ok'); single='vnd.pgrst.object' in (r.headers.get('accept') or '')
            st.setdefault('proflocreads',[]).append(m)
            if m=='503': return route.fulfill(status=503,content_type='application/json',headers=CORS,body='{"message":"down"}')
            if m=='hold': st.setdefault('held_prof',[]).append(route); return
            loc=None if m=='nullloc' else st['status'].get('location','')
            d={'location':loc}
            return route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps(d if single else [d]))
        if r.method in('PATCH','POST') and 'profiles' in r.url: st.setdefault('profwrite',[]).append(r.post_data or '')
        route.fallback()
    ctx.route('**/rest/v1/profiles**',prof)
t_v10.prof_route=prof_route11
def A_pending(lang):
    tag='A pending-%s'%lang
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'hold'); p2.wait_for_timeout(2500)
        chk(tag+' reached Advertise',p2.locator('[data-ow="setup-ad-location"]').count()==1)
        v=p2.locator('[data-ow="setup-ad-location"]').input_value()
        chk(tag+' stale local city is NOT shown while the read is pending (%r)'%v,v=='')
        p2.locator('[data-ow="setup-ad-true"]').check()
        chk(tag+' handoff disabled while pending',p2.locator('[data-ow="setup-ad-post"]').is_disabled())
        for r in st.get('held_prof',[]): r.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'location':'Medellín'}))
        p2.wait_for_timeout(2000)
        v=p2.locator('[data-ow="setup-ad-location"]').input_value()
        chk(tag+' after the read the SERVER city shows (%r)'%v,v=='Medellín')
        chk(tag+' handoff enabled',not p2.locator('[data-ow="setup-ad-post"]').is_disabled())
    run_ctx(f,lang=lang,status=dict(NOTDONE))
def A_nullloc(lang):
    tag='A null-location-%s'%lang
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'nullloc'); p2.wait_for_timeout(2500)
        inp=p2.locator('[data-ow="setup-ad-location"]')
        chk(tag+' reached Advertise',inp.count()==1)
        chk(tag+' stale local city not shown when stored location is empty (%r)'%inp.input_value(),inp.input_value()=='')
        p2.locator('[data-ow="setup-ad-true"]').check(); p2.wait_for_timeout(300)
        chk(tag+' handoff blocked until a city is entered',p2.locator('[data-ow="setup-ad-post"]').is_disabled())
        chk(tag+' no write yet',len(st.get('profwrite',[]))==0)
        inp.fill('Bogotá'); p2.wait_for_timeout(300)
        chk(tag+' explicit entry enables handoff',not p2.locator('[data-ow="setup-ad-post"]').is_disabled())
        p2.locator('[data-ow="setup-ad-post"]').click(); p2.wait_for_timeout(3000)
        w=st.get('profwrite',[])
        chk(tag+' exactly one location write, Bogotá (%s)'%w,len(w)==1 and 'Bogot' in w[0])
        chk(tag+' composer opens',  '/feed/post' in p2.url)
    run_ctx(f,lang=lang,status=dict(NOTDONE))
def A_reenter_during_read(lang):
    tag='A re-enter-%s'%lang
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'hold'); p2.wait_for_timeout(1500)
        inp=p2.locator('[data-ow="setup-ad-location"]'); inp.fill('Bogotá')
        p2.locator('[data-ow="setup-ad-true"]').check()
        st['prof_mode']='ok'
        for r in st.get('held_prof',[]): r.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'location':'Medellín'}))
        p2.wait_for_timeout(2000)
        chk(tag+' the explicit Bogotá stays (%r)'%inp.input_value(),inp.input_value()=='Bogotá')
        p2.locator('[data-ow="setup-ad-post"]').click(); p2.wait_for_timeout(3000)
        w=st.get('profwrite',[])
        chk(tag+' exactly one location write, Bogotá, before the composer (%s)'%w,len(w)==1 and 'Bogot' in w[0] and '/feed/post' in p2.url)
    run_ctx(f,lang=lang,status=dict(NOTDONE))
# ---------- 2) two independent browser contexts against the migration semantics
def two_ctx(lang,mig):
    tag='T2 two-contexts-%s-%s'%(lang,'migration' if mig else 'no-migration')
    srv={'complete':False,'location':'','claimed':False,'comp':[],'welcome':[]}
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--disable-dev-shm-usage","--disable-gpu","--no-zygote"])
        pages=[]; sts=[]
        for who in ('A','B'):
            ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,locale='es-CO' if lang=='es' else 'en-US')
            ctx.add_init_script("localStorage.setItem('oneworld-theme','light');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('ow-lang','%s');localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);"%(lang,json.dumps(json.dumps(h6.sess))))
            st={'reqs':[],'status':dict(NOTDONE)}
            h=h6.make(st); ctx.route('**/*supabase.co/**',h); ctx.route('**/auth.oneworldlabs.ai/**',h)
            routes8(ctx,st)
            def mk(who):
                def stat(route):
                    if route.request.method=='OPTIONS': return route.fallback()
                    route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps([dict(NOTDONE)]))   # both read "incomplete" before either commits
                def comp(route):
                    if route.request.method=='OPTIONS': return route.fallback()
                    body=json.loads(route.request.post_data or '{}'); srv['comp'].append((who,body.get('p_location')))
                    if (not srv['complete']) or (not mig): srv['complete']=True; srv['location']=body.get('p_location')
                    route.fulfill(status=200,content_type='application/json',headers=CORS,body='null')
                def claim(route):
                    if route.request.method=='OPTIONS': return route.fallback()
                    if not mig: return route.fulfill(status=404,content_type='application/json',headers=CORS,body='{"message":"function not found"}')
                    first=not srv['claimed']; srv['claimed']=True
                    route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps(first))
                def wel(route):
                    if route.request.method=='OPTIONS': return route.fallback()
                    srv['welcome'].append(who); route.fulfill(status=200,content_type='application/json',headers=CORS,body='{}')
                return stat,comp,claim,wel
            stat,comp,claim,wel=mk(who)
            ctx.route('**/rpc/my_onboarding_status**',stat); ctx.route('**/rpc/complete_my_onboarding**',comp)
            ctx.route('**/rpc/claim_welcome_email**',claim); ctx.route('**/functions/v1/welcome-email**',wel)
            pg=ctx.new_page(); pg.set_default_timeout(8000); pg.goto(BASE+'/join'); pg.wait_for_timeout(5500); pages.append(pg); sts.append(st)
        for pg,city in zip(pages,('Medellín','Bogotá')):
            pg.locator('input:not([type=checkbox])').first.fill(city); pg.locator('input[type=checkbox]').first.check()
        pages[0].evaluate(JC); pages[0].wait_for_timeout(4000)
        pages[1].evaluate(JC); pages[1].wait_for_timeout(4500)
        for pg,who in zip(pages,'AB'): chk(tag+' %s advances'%who,pg.locator('[data-ow="intent-cat-rides"]').count()==1)
        if mig:
            chk(tag+' city kept from the first commit (%s) comp=%s'%(srv['location'],srv['comp']),srv['location']=='Medellín')
            chk(tag+' welcome invoked exactly once across both browsers (%s)'%srv['welcome'],len(srv['welcome'])==1)
        else:
            chk(tag+' no migration: each browser still sends at most one welcome, no crash (%s)'%srv['welcome'],sorted(srv['welcome'])in(['A'],['A','B']) )
        b.close()
if __name__=='__main__':
    only=sys.argv[1] if len(sys.argv)>1 else ''
    for lang in ('en','es'):
        if not only or 'F1_' in only:
            for path in ('wl','fb'):
                for stored in ('Medellín',''): S(F1_explicit_city,lang,path,stored)
        if not only or 'F1c' in only: S(F1c_abandoned_owner,lang)
        if not only or 'A_' in only:
            S(A_pending,lang); S(A_nullloc,lang); S(A_reenter_during_read,lang)
        if not only or 'T2' in only:
            S(two_ctx,lang,True); S(two_ctx,lang,False)
    print('SUMMARY pass=%d fail=%d'%(sum(res),len(res)-sum(res)))
