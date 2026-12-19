#!/usr/bin/env python3
"""TOGGLE5 browser proof (system Chrome, mocked Supabase). usage: wallet_browser.py <app-root> <label> [--full]"""
import sys, json, re, threading, http.server, socketserver, os, functools, time
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(sys.argv[1]); LABEL=sys.argv[2]; FULL='--full' in sys.argv
UID='11111111-1111-4111-8111-111111111111'; T=int(time.time())+3600
def b64(o): import base64; return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
TOKEN=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':UID,'exp':T,'role':'authenticated'})+'.fixture'
USER={'id':UID,'email':'wallet-owner@example.invalid','role':'authenticated','aud':'authenticated','app_metadata':{'provider':'email'},'user_metadata':{'full_name':'Synthetic Wallet Owner'},'created_at':'2026-03-01T00:00:00Z'}
SESSION={'user':USER,'access_token':TOKEN,'refresh_token':'fixture','expires_at':T,'expires_in':3600,'token_type':'bearer'}
MEMBER={'id':UID,'user_id':UID,'full_name':'Synthetic Wallet Owner','onboarding_complete':True,'signup_app':'oneride'}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        p=s.path.split('?')[0]
        if p!='/' and not os.path.exists(os.path.join(ROOT,p.lstrip('/'))): s.path='/index.html'
        return super().do_GET()
class S(socketserver.ThreadingTCPServer): allow_reuse_address=True; daemon_threads=True
srv=S(('127.0.0.1',0),H); PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
ORIGIN=f'http://127.0.0.1:{PORT}'
res=[]
def ck(v,name,ok,d=''):
    res.append(bool(ok)); print(('PASS ' if ok else 'FAIL ')+f'[{v}] '+name+(f'  -- {d}' if (d!='' and not ok) else ''),flush=True)
def run(pw,spec,variant):
    lang,width,theme=spec; en=lang=='en'; v=f'{lang}-{width}-{theme}-{variant}'
    M=lambda i,b,l4,p,s=False:{'id':i,'user_id':UID,'method_type':'card','provider':'stripe','brand':b,'last4':l4,'is_primary':p,'is_secondary':s,'created_at':USER['created_at']}
    PRI='22222222-2222-4222-8222-222222222222'; ALT='33333333-3333-4333-8333-333333333333'; EXTRA='44444444-4444-4444-8444-444444444444'
    methods=[M(PRI,'Visa','4242',True),M(ALT,'Visa','5656',False)]
    if variant in('conflict',): methods.append(M(EXTRA,'Mastercard','8181',False,True))
    st={'rev':10,'ops':{},'writes':[],'fail_full':False,'busy':0,'snap':0,'applied':0,'lost':0}
    if variant=='busy': st['busy']=2
    if variant in('ack-lost','reload-503','same-sheet-503'): st['lost']=1
    def roles(): return {'revision':st['rev'],'primary':next((m['id'] for m in methods if m['is_primary']),None),'secondary':next((m['id'] for m in methods if m['is_secondary']),None)}
    def apply(mid,role,on):
        t=next(m for m in methods if m['id']==mid)
        if role=='primary':
            for m in methods: m['is_primary']=m is t
            t['is_secondary']=False
        elif on:
            for m in methods: m['is_secondary']=m is t
        else: t['is_secondary']=False
        st['rev']+=1
    ctx=pw['b'].new_context(locale='en-US' if en else 'es-CO',color_scheme=theme,viewport={'width':width,'height':680 if width==320 else 820},has_touch=True,is_mobile=True,service_workers='block')
    ctx.route_web_socket('**/*',lambda ws: ws.close())
    ctx.add_init_script(script="""(a)=>{}""") if False else None
    init="""(()=>{const a=%s; if(location.origin!==a.origin)return;
      const kv={'sb-wseblryyqxawvbjmylbo-auth-token':JSON.stringify(a.session),'oneworld-lang':a.lang,'oneworld-theme':a.theme,'oneworld-theme-chosen':'1','ow.opener.v52.seen':'1',['ow.setup.'+a.uid]:'1','ow.notif-nudge.last':String(Date.now())};
      if(!sessionStorage.getItem('__qa_seeded')){for(const [k,x] of Object.entries(kv))localStorage.setItem(k,x);sessionStorage.setItem('__qa_seeded','1')}
      sessionStorage.setItem('ow.guest-nudge.closed','1');
      if(a.variant==='storage-denied'){const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,x){if(k==='ow_wr_intent:'+a.uid)throw new DOMException('quota','QuotaExceededError');return o.call(this,k,x)}}
    })()"""%json.dumps({'origin':ORIGIN,'session':SESSION,'lang':lang,'theme':theme,'uid':UID,'variant':variant})
    ctx.add_init_script(init)
    def handler(route):
        req=route.request; from urllib.parse import urlparse,parse_qs
        u=urlparse(req.url); ep=u.path; verb=req.method
        if f'{u.scheme}://{u.netloc}'==ORIGIN and verb in('GET','HEAD'): return route.continue_()
        if not re.match(r'^(auth\.oneworldlabs\.ai|[a-z0-9]+\.supabase\.co)$',u.hostname or ''): return route.abort('blockedbyclient')
        h={'access-control-allow-origin':ORIGIN,'access-control-allow-methods':'GET,POST,HEAD,PATCH,OPTIONS,DELETE','access-control-allow-headers':req.headers.get('access-control-request-headers','*'),'content-range':'0-0/*'}
        if verb=='OPTIONS': return route.fulfill(status=204,headers=h)
        js=lambda val,status=200: route.fulfill(status=status,headers=h,content_type='application/json',body=json.dumps(val))
        q={k:v[0] for k,v in parse_qs(u.query).items()}
        if ep=='/auth/v1/user': return js(USER)
        if ep=='/auth/v1/token': return js(SESSION)
        if ep.endswith('/rpc/wallet_role_snapshot'):
            st['snap']+=1
            if variant=='snapshot-fail' and st['snap']==1: return js({'message':'down'},503)
            return js(roles())
        if ep.endswith('/rpc/wallet_role_op_status'): 
            b=json.loads(req.post_data or '{}'); return js(st['ops'].get(b.get('p_op')))
        if ep.endswith('/rpc/wallet_set_method_role'):
            b=json.loads(req.post_data or '{}'); first=len(st['writes'])==0; st['writes'].append(b)
            if variant=='reject' and first: return js({'code':'22023','message':'rejected'},400)
            if st['busy']>0: st['busy']-=1; return js({'op':b['p_op'],'status':'busy',**roles()})
            if b['p_op'] in st['ops']: return js({**st['ops'][b['p_op']],'replayed':True})
            if variant=='conflict' and first: apply(EXTRA,'secondary',False)
            exp=b.get('p_expected')
            stale=b['p_expected_rev']!=st['rev'] or (exp is not None and (exp.get('primary')!=roles()['primary'] or exp.get('secondary')!=roles()['secondary']))
            if stale: out={'op':b['p_op'],'status':'conflict',**roles()}
            else: apply(b['p_method'],b['p_role'],b['p_on']); st['applied']+=1; out={'op':b['p_op'],'status':'applied',**roles()}
            st['ops'][b['p_op']]=out
            if st['lost']>0:
                st['lost']-=1
                if variant in('reload-503','same-sheet-503'): st['fail_full']=True
                return route.abort('failed')
            return js(out)
        if ep.endswith('/rest/v1/payment_methods'):
            if verb=='GET':
                narrow=q.get('select')=='id,is_primary,is_secondary'
                if not narrow and st['fail_full']: return js({'message':'down'},503)
                return js(methods)
            return route.abort('blockedbyclient')
        if ep.endswith('/functions/v1/stripe-connect-status'): return js({'has_account':False})
        if ep.endswith('/rpc/my_onboarding_status'): return js({'is_complete':True,'is_required':False})
        if re.search(r'/rpc/(get_my_account_settings|my_private_profile)$',ep): return js(MEMBER)
        if re.search(r'/rest/v1/(profiles|public_profiles|one_world_profiles)$',ep): return js(MEMBER if 'vnd.pgrst.object' in req.headers.get('accept','') else [MEMBER])
        if re.search(r'/rpc/(my_|is_|can_|has_)',ep): return js(False if re.search(r'/rpc/(is_|can_|has_)',ep) else [])
        if ep.startswith('/rest/v1/') and verb in('GET','HEAD'): return js([])
        return route.abort('blockedbyclient')
    ctx.route('**/*',handler)
    page=ctx.new_page(); errs=[]; page.on('pageerror',lambda e: errs.append(str(e)))
    sec='Secondary method' if en else 'Método secundario'; prim='Primary method' if en else 'Método principal'
    def ctl(title): return page.locator('.glass-modal .card:visible:has(> button)').filter(has=page.get_by_text(title,exact=True)).first.locator(':scope > button')
    def marker(): return page.evaluate("u=>{const r=localStorage.getItem('ow_wr_intent:'+u);return r?JSON.parse(r):null}",UID)
    retry=page.locator('[data-ow=wallet-retry-verify]'); alert=page.locator('[data-ow=wallet-write-error]')
    def open_alt():
        page.goto(ORIGIN+'/vault',wait_until='domcontentloaded'); page.get_by_role('button',name=re.compile('Visa.*5656')).first.wait_for(state='visible',timeout=9000)
        page.get_by_role('button',name=re.compile('Visa.*5656')).first.tap(); ctl(sec).wait_for(state='visible',timeout=8000)
    try:
        open_alt(); sw=ctl(sec)
        if variant=='normal':
            sw.tap(); page.wait_for_timeout(900)
            w=st['writes']
            ck(v,'one authenticated RPC with expected rev, selected set, uuid op',len(w)==1 and w[0]['p_expected_rev']==10 and w[0].get('p_expected')=={'primary':PRI,'secondary':None} and re.match(r'^[0-9a-f-]{36}$',w[0]['p_op']),w)
            ck(v,'switch on, server applied once, marker cleared',ctl(sec).get_attribute('aria-checked')=='true' and st['applied']==1 and marker() is None)
        elif variant=='double-tap':
            sw.evaluate('el=>{el.click();el.click()}'); page.wait_for_timeout(900); ck(v,'double activation sends exactly one RPC',len(st['writes'])==1,len(st['writes']))
        elif variant=='storage-denied':
            sw.tap(); page.wait_for_timeout(900)
            ck(v,'storage denied: ZERO wallet_set_method_role requests',len(st['writes'])==0,st['writes'])
            ck(v,'storage denied: no server mutation, no marker, switch still off',st['applied']==0 and marker() is None and ctl(sec).get_attribute('aria-checked')=='false')
            txt=alert.inner_text() if alert.count() else ''
            ck(v,'localized recovery message shown',bool(re.search(r"couldn't save that on this device|No pudimos guardarlo en este dispositivo",txt)) and (('device' in txt) if en else ('dispositivo' in txt)),txt)
            ck(v,'recovery control (Retry verification) reachable in sheet',retry.count()>0 and retry.first.is_visible())
        elif variant=='reject':
            sw.tap(); page.wait_for_timeout(900); txt=alert.inner_text() if alert.count() else ''
            ck(v,'rejection message, switch unchanged, no marker',bool(re.search(r"couldn't save|No pudimos guardarlo",txt)) and marker() is None and ctl(sec).get_attribute('aria-checked')=='false',txt)
        elif variant=='conflict':
            sw.tap(); page.wait_for_timeout(900); txt=alert.inner_text() if alert.count() else ''
            ck(v,'conflict message, canonical state kept, no marker',bool(re.search(r'changed|cambiaron',txt)) and marker() is None and not any(m['is_secondary'] for m in methods) and st['applied']==0,txt)
        elif variant=='busy':
            sw.tap(); page.wait_for_timeout(1500)
            ck(v,'busy x2 retried with the same op, applied once',len(st['writes'])==3 and len({w['p_op'] for w in st['writes']})==1 and st['applied']==1 and marker() is None,[w['p_op'][:4] for w in st['writes']])
        elif variant=='snapshot-fail':
            sw.tap(); page.wait_for_timeout(900)
            ck(v,'snapshot 503: zero write, no marker, retry reachable',len(st['writes'])==0 and marker() is None and (retry.count()>0),len(st['writes']))
        elif variant=='primary':
            page.get_by_text(prim,exact=True).first.wait_for(); ctl(prim).tap(); page.wait_for_timeout(900)
            ck(v,'primary promotion: one RPC role=primary, applied',len(st['writes'])==1 and st['writes'][0]['p_role']=='primary' and st['applied']==1,st['writes'])
        elif variant in('ack-lost','reload-503','same-sheet-503'):
            sw.tap(); page.wait_for_timeout(1200)
            op=st['writes'][0]['p_op'] if st['writes'] else None; mk=marker()
            ck(v,'lost ACK: durable marker with same op id kept, server committed once',bool(mk) and mk['op']==op and st['applied']==1,mk)
            if variant in('ack-lost','reload-503'):
                page.reload(wait_until='domcontentloaded')
                bn=page.locator('[data-ow=wallet-verify-banner]'); bn.wait_for(state='visible',timeout=8000)
                ck(v,'after reload pending banner + reachable Retry, marker op unchanged',marker() is not None and marker()['op']==op and page.locator('[data-ow=wallet-verify-banner] [data-ow=wallet-retry-verify]').count()==1)
            else:
                ck(v,'same sheet: Retry reachable while full read 503',retry.count()>0 and retry.first.is_visible())
            btn=page.locator('[data-ow=wallet-verify-banner] [data-ow=wallet-retry-verify]') if variant!='same-sheet-503' else retry
            for _ in range(16):
                btn.first.evaluate('el=>el.click()'); page.wait_for_timeout(900)
                if len(st['writes'])>=2: break
            page.wait_for_timeout(600)
            ck(v,'Retry replays the ORIGINAL op id only (no second ID), applied once total',st['applied']==1 and len(st['writes'])>=2 and all(w['p_op']==op for w in st['writes']),([w['p_op'][:4] for w in st['writes']],st['applied']))
            ck(v,'marker cleared once the replay confirms (list read still 503 does not re-dispatch)',marker() is None and len(st['writes'])==2,(marker(),len(st['writes'])))
    except Exception as e:
        ck(v,'harness completed without exception',False,repr(e)[:300])
    ck(v,'no page errors',not errs,errs[:2])
    ctx.close()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pw={'b':b}
    core=['normal','storage-denied','ack-lost','reject','conflict']
    more=['busy','snapshot-fail','primary','reload-503','same-sheet-503','double-tap']
    if os.environ.get('VARIANTS'): sel=os.environ['VARIANTS'].split(','); core=[x for x in core if x in sel]; more=[x for x in more if x in sel]
    specs=[(l,w,t) for w in(320,390) for l in('en','co') for t in('light','dark')] if FULL else [(l,390,'light') for l in('en','co')]
    for sp in specs:
        for var in core: run(pw,sp,var)
    for l in('en','co'):
        for var in more: run(pw,(l,390,'light'),var)
    b.close()
print(f'== {LABEL}: {sum(res)} passed, {len(res)-sum(res)} failed of {len(res)}')
sys.exit(len(res)-sum(res))
