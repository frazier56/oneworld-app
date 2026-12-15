import sys,json,time
sys.path.insert(0,'/tmp/v11w')
from t_v11 import *
import t_v11
# ---------- 1) welcome composition: browser never claims; the server handler is the single owner
def W1_welcome(lang,path,handler):
    tag='W1 welcome-%s-%s-handler:%s'%(lang,path,handler)
    def f(ctx,st,errs):
        routes8(ctx,st); comp_recorder(ctx,st); prof_route11(ctx,st)
        m={'claimed':False,'browser_claims':0,'handler_calls':0,'provider':0}
        st['m']=m
        def claim(route):
            if route.request.method=='OPTIONS': return route.fallback()
            m['browser_claims']+=1
            first=not m['claimed']; m['claimed']=True
            route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps(first))
        def wel(route):
            if route.request.method=='OPTIONS': return route.fallback()
            m['handler_calls']+=1
            if handler=='missing': return route.fulfill(status=404,content_type='application/json',headers=CORS,body='{"message":"function not found"}')
            # the real handler claims server-side, then calls the provider only when the claim was won
            first=not m['claimed']; m['claimed']=True
            if first: m['provider']+=1
            route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'sent':first}))
        ctx.route('**/rpc/claim_welcome_email**',claim); ctx.route('**/functions/v1/welcome-email**',wel)
        p=ctx.new_page(); p.set_default_timeout(8000); p.goto(BASE+'/join'); p.wait_for_timeout(5500)
        p.locator('input:not([type=checkbox])').first.fill('Bogotá'); p.locator('input[type=checkbox]').first.check()
        p.evaluate(JC); p.wait_for_timeout(5000)
        chk(tag+' browser never calls claim_welcome_email (%d)'%m['browser_claims'],m['browser_claims']==0)
        chk(tag+' handler invoked exactly once (%d)'%m['handler_calls'],m['handler_calls']==1)
        if handler=='ok': chk(tag+' provider called exactly once (%d)'%m['provider'],m['provider']==1)
        else: chk(tag+' handler not deployed: no crash, onboarding advances',p.locator('[data-ow="intent-cat-rides"]').count()==1)
        chk(tag+' advances',p.locator('[data-ow="intent-cat-rides"]').count()==1)
    run_ctx(f,lang=lang,status=dict(NOTDONE),pre_js=lockjs(path))
# ---------- 2) Advertise: ANY explicit edit counts, even to the same value as the stale tab draft
def A2_same_value(lang,seq):
    tag='A2 same-value-%s-%s'%(lang,seq)
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'hold'); p2.wait_for_timeout(1500)
        inp=p2.locator('[data-ow="setup-ad-location"]')
        chk(tag+' reached Advertise',inp.count()==1)
        for v in (['Bogotá'] if seq=='same' else ['Envigado','Bogotá']): inp.fill(v)
        p2.locator('[data-ow="setup-ad-true"]').check(); p2.wait_for_timeout(300)
        chk(tag+' read still pending, handoff enabled by the explicit entry',not p2.locator('[data-ow="setup-ad-post"]').is_disabled() and len(st.get('held_prof',[]))>=1)
        p2.locator('[data-ow="setup-ad-post"]').click(); p2.wait_for_timeout(3500)
        w=st.get('profwrite',[])
        chk(tag+' exactly one location write, Bogotá (%s)'%w,len(w)==1 and 'Bogot' in w[0] and 'Envigado' not in w[0])
        chk(tag+' composer opens',  '/feed/post' in p2.url)
    run_ctx(f,lang=lang,status=dict(NOTDONE))
def A2_no_edit_still_blocked(lang):
    tag='A2 no-edit-%s'%lang
    def f(ctx,st,errs):
        p2=to_advertise(ctx,st,'hold'); p2.wait_for_timeout(1500)
        p2.locator('[data-ow="setup-ad-true"]').check(); p2.wait_for_timeout(300)
        chk(tag+' no entry and no read: handoff still disabled',p2.locator('[data-ow="setup-ad-post"]').is_disabled())
        chk(tag+' no write',len(st.get('profwrite',[]))==0)
    run_ctx(f,lang=lang,status=dict(NOTDONE))
def two_ctx12(lang,mig):
    tag='T2b v12-two-contexts-%s-%s'%(lang,'migration' if mig else 'no-migration')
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
                    srv.setdefault('invoked',[]).append(who)
                    if not mig: return route.fulfill(status=500,content_type='application/json',headers=CORS,body='{"error":"claim failed"}')
                    first=not srv['claimed']; srv['claimed']=True
                    if first: srv['welcome'].append(who)
                    route.fulfill(status=200,content_type='application/json',headers=CORS,body=json.dumps({'sent':first}))
                return stat,comp,claim,wel
            stat,comp,claim,wel=mk(who)
            def bclaim(route):
                if route.request.method=='OPTIONS': return route.fallback()
                srv["browser_claims"]+=1
                route.fulfill(status=200,content_type='application/json',headers=CORS,body='true')
            ctx.route('**/rpc/my_onboarding_status**',stat); ctx.route('**/rpc/complete_my_onboarding**',comp)
            srv.setdefault('browser_claims',0); ctx.route('**/rpc/claim_welcome_email**',bclaim); ctx.route('**/functions/v1/welcome-email**',wel)
            pg=ctx.new_page(); pg.set_default_timeout(8000); pg.goto(BASE+'/join'); pg.wait_for_timeout(5500); pages.append(pg); sts.append(st)
        for pg,city in zip(pages,('Medellín','Bogotá')):
            pg.locator('input:not([type=checkbox])').first.fill(city); pg.locator('input[type=checkbox]').first.check()
        pages[0].evaluate(JC); pages[0].wait_for_timeout(4000)
        pages[1].evaluate(JC); pages[1].wait_for_timeout(4500)
        for pg,who in zip(pages,'AB'): chk(tag+' %s advances'%who,pg.locator('[data-ow="intent-cat-rides"]').count()==1)
        if mig:
            chk(tag+' city kept from the first commit (%s) comp=%s'%(srv['location'],srv['comp']),srv['location']=='Medellín')
            chk(tag+' provider reached exactly once across both browsers (%s, invoked %s)'%(srv['welcome'],srv.get('invoked')),len(srv['welcome'])==1)
            chk(tag+' browsers never claimed (%d)'%srv['browser_claims'],srv['browser_claims']==0)
        else:
            chk(tag+' no migration: handler cannot claim, nothing is sent twice, each browser invokes at most once (%s)'%srv.get('invoked'),len(srv['welcome'])==0 and sorted(srv.get('invoked',[])) in(['A'],['B'],['A','B']))
        b.close()

if __name__=='__main__':
    only=sys.argv[1] if len(sys.argv)>1 else ''
    for lang in ('en','es'):
        if not only or 'W1' in only:
            for path in ('wl','fb'):
                for h in ('ok','missing'): S(W1_welcome,lang,path,h)
        if not only or 'A2' in only:
            S(A2_same_value,lang,'same'); S(A2_same_value,lang,'seq'); S(A2_no_edit_still_blocked,lang)
        if not only or 'T2b' in only:
            S(two_ctx12,lang,True); S(two_ctx12,lang,False)
        if not only or 'REG' in only:
            S(A_pending,lang); S(A_nullloc,lang); S(A_reenter_during_read,lang)
            for path in ('wl','fb'): S(F1_explicit_city,lang,path,'Medellín')
    print('SUMMARY pass=%d fail=%d'%(sum(res),len(res)-sum(res)))
