import json, base64, time, re, threading
from playwright.sync_api import sync_playwright
REF='wseblryyqxawvbjmylbo'; import os
BASE='http://127.0.0.1:'+os.environ.get('OWPORT','8743')
UID='11111111-2222-3333-4444-555555555555'
def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
def jwt(): return b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':UID,'role':'authenticated','aud':'authenticated','exp':int(time.time())+86400*30,'email':'t@example.com'})+'.sig'
USER={'id':UID,'aud':'authenticated','role':'authenticated','email':'t@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
def session():
    return {'access_token':jwt(),'refresh_token':'r','expires_at':int(time.time())+86400*30,'expires_in':86400*30,'token_type':'bearer','user':USER}
class Backend:
    def __init__(s):
        s.vehicle=None; s.checks=[]; s.proofs=[]; s.platforms=[]; s.since=None
        s.presence={'city':'Bogotá','online':True,'away_until':None}
        s.calls=[]; s.fail={}   # fail: name -> status code or 'hang:ms'
        s.delay={}              # name -> seconds
        s.verify_status='checking'
    def log(s,x): s.calls.append(x)
    def count(s,pat): return sum(1 for c in s.calls if re.search(pat,c))
def mk_vehicle(**k):
    v={'id':'veh-1','year':2021,'make':'Toyota','model':'4Runner','colour':'Tan','plate':'ABC123','verified_at':None,'service_type':'private','operation_card':'','vehicle_class':'large_suv','suggested_class':None,'is_luxury':False,'owner_id':UID,'driving_since':None}
    v.update(k); return v
def install(ctx,be):
    def handle(route,req):
        url=req.url; m=req.method; path='/'+url.split('//',1)[1].split('/',1)[1]; p=path.split('?')[0]
        hdr={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        if m=='OPTIONS': return route.fulfill(status=204,headers=hdr)
        def J(d,st=200): return route.fulfill(status=st,headers=hdr,body=json.dumps(d))
        name=None
        mm=re.match(r'/rest/v1/rpc/(\w+)',p)
        if mm: name='rpc:'+mm.group(1)
        mm=re.match(r'/functions/v1/([\w-]+)',p)
        if mm: name='fn:'+mm.group(1)
        mm=re.match(r'/rest/v1/(\w+)',p)
        if mm and not name: name=m+':'+mm.group(1)
        if p.startswith('/storage/'): name='storage:'+m
        if name: be.log(name)
        if name in getattr(be,'holdset',()):
            be.held=getattr(be,'held',[]); be.held.append((route,req)); return
        if name in be.delay: time.sleep(be.delay[name])
        f=be.fail.get(name)
        if f:
            if isinstance(f,int): return J({'error':'injected','message':'injected'},f)
        if p.startswith('/auth/v1/user'): return J(USER)
        if p.startswith('/auth/v1/token'): return J(session())
        if p.startswith('/auth/v1'): return J({})
        if name=='GET:ride_vehicles':
            sel=re.search(r'select=([^&]*)',path); sel=sel.group(1) if sel else ''
            if be.vehicle is None: return J([])
            v=dict(be.vehicle)
            if sel and 'driving_since' in sel and 'make' not in sel: v={'driving_since':be.since}
            return J([v])
        if name in ('POST:ride_vehicles','PATCH:ride_vehicles'):
            body=json.loads(req.post_data or '{}'); b=body[0] if isinstance(body,list) else body
            be.writes=getattr(be,'writes',[]); be.writes.append((m,path,b))
            wm=getattr(be,'wmode','ok')
            if getattr(be,'receipt',None) is not None: return J([be.receipt])
            if m=='POST' and be.vehicle is not None:   # insert-only: the owner already has a row
                return J({'code':'23505','message':'duplicate key value violates unique constraint "ride_vehicles_owner_id_key"'},409)
            if m=='PATCH':
                mid=re.search(r'[?&]id=eq\.([^&]+)',path); mo=re.search(r'owner_id=eq\.([^&]+)',path)
                match=be.vehicle is not None and mo is not None and mo.group(1)==UID and (mid is None or mid.group(1)==be.vehicle['id'])
                if not match: return J([])
            v=dict(be.vehicle) if (m=='PATCH' and be.vehicle) else mk_vehicle(id=getattr(be,'newid','veh-1'))
            for k_,t in [('year','year'),('make','make'),('model','model'),('colour','colour'),('plate','plate')]:
                if k_ in b: v[k_]=b[k_]
            v['vehicle_class']=None
            if wm!='nocommit': be.vehicle=v
            if wm in ('lost','nocommit'): return route.fulfill(status=503,headers=hdr,body='{"error":"x"}')
            return J([v])
        if name=='DELETE:ride_vehicles':
            dm=getattr(be,'delmode','ok'); be.delq=getattr(be,'delq',[]); be.delq.append(path)
            mid=re.search(r'[?&]id=eq\.([^&]+)',path); mo=re.search(r'owner_id=eq\.([^&]+)',path)
            vid0=be.vehicle['id'] if be.vehicle else None
            match=be.vehicle is not None and mo is not None and mo.group(1)==UID and (mid is None or mid.group(1)==be.vehicle['id'])
            if dm in ('ok','lost') and match:
                be.vehicle=None
                if getattr(be,'replace_after',None): be.vehicle=dict(be.replace_after)
            if dm in ('lost','nocommit'): return route.fulfill(status=503,headers=hdr,body='{"error":"x"}')
            return J([{'id':vid0}] if (dm=='ok' and match) else [])
        if name=='GET:ride_vehicle_checks': return J(be.checks[:1])
        if name=='GET:ride_driver_platforms': return J(be.platforms)
        if name=='GET:ride_platform_proofs': return J(be.proofs)
        if name=='GET:ride_driver_presence': return J([be.presence])
        if name=='rpc:ride_classify_car': return J([{'cls':'large_suv','lux_eligible':False,'listed':True,'seats':7}])
        if name=='rpc:ride_car_make_search': return J([{'make':'Toyota','make_norm':'toyota'}])
        if name=='rpc:ride_car_model_search': return J([{'model':'4Runner','model_norm':'4runner'}])
        if name=='rpc:ride_driver_extras_save':
            body=json.loads(req.post_data or '{}'); be.since=body.get('p_since'); return J(None if False else {})
        if name=='rpc:ride_presence_set': return J({})
        if name=='fn:ride-platform-verify':
            body=json.loads(req.post_data or '{}')
            be.keys=getattr(be,'keys',[]); be.keys.append(body['submission_key'])
            mode=getattr(be,'vmode',{}).get(body['platform'],'ok')
            st=getattr(be,'vstatus',{}).get(body['platform'],'checking')
            exist=[x for x in be.proofs if x['submission_key']==body['submission_key']]
            if exist and mode!='lost_nocommit': return J({'status':exist[0]['status']})
            if mode=='lost_nocommit': return route.fulfill(status=503,headers=hdr,body='{"error":"x"}')
            be.proofs.insert(0,{'platform':body['platform'],'status':st,'reason_code':None,'created_at':'2026-12-18T16:00:00Z','updated_at':'2026-12-18T16:00:00Z','submission_key':body['submission_key']})
            if mode in ('lost','lost_readfail'):
                if mode=='lost_readfail': be.fail['GET:ride_platform_proofs']=503
                return route.fulfill(status=503,headers=hdr,body='{"error":"x"}')
            return J({'status':st})
        if name=='fn:ride-vehicle-check':
            bd=json.loads(req.post_data or '{}')
            if bd.get('action')=='config': return J({'ready':True})
            be.submits=getattr(be,'submits',0)+1
            be.checks.insert(0,{'id':'chk-1','status':'needs_review','reason':None,'created_at':'2026-12-18T16:05:00Z'})
            return J({'status':'needs_review','reason':None})
        if name=='storage:POST':
            be.sn=getattr(be,'sn',0)+1; return J({'Key':'ride-vehicle-photos/car/u%d.jpg'%be.sn,'Id':'id%d'%be.sn,'path':'car/u%d.jpg'%be.sn,'fullPath':'ride-vehicle-photos/car/u%d.jpg'%be.sn,'signedURL':'/object/sign/ride-vehicle-photos/car/u%d.jpg?token=t'%be.sn,'signedUrl':'/object/sign/ride-vehicle-photos/car/u%d.jpg?token=t'%be.sn})
        if m=='GET': return J([])
        return J({})
    be.handle=handle
    ctx.route(re.compile(r'https?://(?!127\.0\.0\.1).*'),lambda r,q: r.abort())
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),handle)
def new_page(p,be,lang='en',dark=False,w=390,h=844):
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=br.new_context(viewport={'width':w,'height':h},locale='es-CO' if lang=='es' else 'en-US',color_scheme='dark' if dark else 'light',timezone_id='America/Bogota')
    ctx.add_init_script("for (const k of ['sb-%s-auth-token','sb-auth-auth-token']) localStorage.setItem(k, %s); try{localStorage.setItem('ow-lang','%s')}catch(e){}"%(REF,json.dumps(json.dumps(session())),lang))
    install(ctx,be)
    pg=ctx.new_page(); pg.on('pageerror',lambda e: print('PAGEERROR',str(e)[:200]))
    return br,ctx,pg

def release(be):
    hs=getattr(be,'held',[]); be.held=[]; be.holdset=set()
    for r,q in hs: be.handle(r,q)
