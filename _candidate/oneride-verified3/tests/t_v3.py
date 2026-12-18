import sys; sys.path.insert(0,'/tmp/v3')
from h import *
HDR={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
OFFERS=['d-ver','d-unv','d-unk']
ok=0; bad=0; FAILS=[]
def chk(name,cond,info=''):
    global ok,bad
    if cond: ok+=1
    else: bad+=1; FAILS.append((name,info)); print('FAIL',name,info)
def ride(rid,status,booked,rider=UID):
    return {'id':rid,'rider_id':rider,'pickup':{'label':'A','lat':6.2,'lng':-75.5},'stops':[],'dropoff':{'label':'B','lat':6.25,'lng':-75.57},'pickup_at':'2027-01-01T15:00:00Z','note':None,'price_mode':'agreed','currency':'COP','status':status,'booked_driver_id':booked,'booked_at':'2026-12-18T15:00:00Z','created_at':'2026-12-18T14:00:00Z','cancelled_by':None,'cancelled_at':None,'offer_amount':20000,'agreed_amount':20000,'driver_amount':None}
def row(d,v): return {'driver_id':d,'verified_v3':v,'v':3}
class Cfg:
    def __init__(s,fn): s.fn=fn; s.calls=[]; s.held=[]
def badges(pg): return [b.inner_text().strip() for b in pg.locator('[data-ow=ver-badge]').all()]
def fin(o): o['br'].close()
def release(cfg):
    for r,b in cfg.held:
        try: r.fulfill(status=200,headers=HDR,body=json.dumps(b if b is not None else []))
        except Exception as e: pass
    cfg.held=[]
def run(p,lang,dark,w,status,booked,rpcfn,wait=6500,ride_id='ride-1',offers=OFFERS):
    be=Backend(); br,ctx,pg=new_page(p,be,lang=lang,dark=dark,w=w); cfg=Cfg(rpcfn)
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
    def wrap(route,req):
        u=req.url
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=HDR)
        if 'rpc/ride_public_drivers' in u: return route.fulfill(status=200,headers=HDR,body='[]')
        if 'rpc/ride_participant_verified_v3' in u:
            body=json.loads(req.post_data or '{}'); cfg.calls.append(body.get('p_request_id'))
            r=cfg.fn(len(cfg.calls),body.get('p_request_id'))
            if r=='hold' or isinstance(r,tuple): cfg.held.append((route,r[1] if isinstance(r,tuple) else None)); return
            if isinstance(r,int): return route.fulfill(status=r,headers=HDR,body='{"message":"x"}')
            return route.fulfill(status=200,headers=HDR,body=json.dumps(r))
        if 'rpc/ride_participant_verified' in u: cfg.calls.append('OLD'); return route.fulfill(status=404,headers=HDR,body='{}')
        m=re.search(r'/rest/v1/ride_requests.*id=eq\.([\w-]+)',u)
        if m and req.method=='GET': return route.fulfill(status=200,headers=HDR,body=json.dumps(ride(m.group(1),status,booked)))
        if '/rest/v1/ride_request_drivers' in u and req.method=='GET':
            return route.fulfill(status=200,headers=HDR,body=json.dumps([{'driver_id':d,'state':'quoted' if status=='open' else ('won' if d==booked else 'lost'),'quote_amount':20000,'responded_at':'2026-12-18T15:10:00Z'} for d in offers]))
        if '/rest/v1/profiles' in u and req.method=='GET': return route.fulfill(status=200,headers=HDR,body=json.dumps([{'id':d,'full_name':'Driver '+d,'photo_url':None} for d in offers+[UID]]))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),wrap)
    pg.goto(BASE+'/rides/r/'+ride_id); pg.wait_for_timeout(wait)
    return {'cfg':cfg,'pg':pg,'br':br,'errs':errs}
good=lambda n,r:[row('d-ver',True),row('d-unv',False)]

DR=[{'driver_id':'d-ver','verified':True,'full_name':'Vera Alpha','photo_url':None,'score':50,'year':2020,'make':'Kia','model':'Rio','colour':'Red','public_service':False,'ride_rating':None,'ride_reviews':0},
    {'driver_id':'d-unv','verified':True,'full_name':'Nader Beta','photo_url':None,'score':40,'year':2019,'make':'Mazda','model':'3','colour':'Blue','public_service':False,'ride_rating':None,'ride_reviews':0},
    {'driver_id':'d-unk','verified':True,'full_name':'Uma Gamma','photo_url':None,'score':30,'year':2018,'make':'Renault','model':'Logan','colour':'White','public_service':False,'ride_rating':None,'ride_reviews':0}]
def dirpage(p,path,lang='en',dark=False,w=390,v3=None,wait=6500,hang=False):
    be=Backend(); br,ctx,pg=new_page(p,be,lang=lang,dark=dark,w=w); errs=[]; calls=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
    held=[]
    def wrap(route,req):
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=HDR)
        u=req.url
        if 'rpc/ride_public_drivers' in u: return route.fulfill(status=200,headers=HDR,body=json.dumps(DR))
        if 'rpc/ride_driver_verified_v3' in u:
            calls.append(json.loads(req.post_data or '{}'))
            if hang: held.append(route); return
            if isinstance(v3,int): return route.fulfill(status=v3,headers=HDR,body='{"message":"x"}')
            return route.fulfill(status=200,headers=HDR,body=json.dumps(v3))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),wrap)
    pg.goto(BASE+path); pg.wait_for_timeout(wait)
    return br,pg,errs,calls
