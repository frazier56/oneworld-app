import sys; sys.path.insert(0,'/tmp/v2')
from h import *
import itertools
OFFERS=['d-ver','d-unv','d-unk']
def ride(rid,status,booked,rider=UID):
    return {'id':rid,'rider_id':rider,'pickup':{'label':'A','lat':6.2,'lng':-75.5},'stops':[],'dropoff':{'label':'B','lat':6.25,'lng':-75.57},'pickup_at':'2027-01-01T15:00:00Z','note':None,'price_mode':'agreed','currency':'COP','status':status,'booked_driver_id':booked,'booked_at':'2026-12-18T16:00:00Z','created_at':'2026-12-18T15:00:00Z','cancelled_by':None,'cancelled_at':None,'rider_started_at':None,'driver_started_at':None,'rider_ended_at':None,'driver_ended_at':None,'started_at':None,'completed_at':None,'payment_rail':'cash','payment_status':'none','paid_at':None,'driver_on_way_at':None,'driver_arrived_at':None,'completion_due_at':None,'completion_held_at':None}
HDR={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
class Cfg:  # behaviour of the participant rpc per call
    def __init__(s,fn): s.fn=fn; s.calls=[]; s.dir_calls=0; s.held=[]
def run(p,lang,dark,w,status,booked,rpcfn,wait=6500,ride_id='ride-1',after=None,offers=OFFERS):
    be=Backend(); br,ctx,pg=new_page(p,be,lang=lang,dark=dark,w=w); cfg=Cfg(rpcfn)
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
    def wrap(route,req):
        u=req.url
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=HDR)
        if 'rpc/ride_public_drivers' in u: cfg.dir_calls+=1; return route.fulfill(status=200,headers=HDR,body='[]')
        if 'rpc/ride_participant_verified' in u:
            body=json.loads(req.post_data or '{}'); cfg.calls.append(body.get('p_request_id'))
            r=cfg.fn(len(cfg.calls),body.get('p_request_id'))
            if r=='hold' or isinstance(r,tuple): cfg.held.append((route,r[1] if isinstance(r,tuple) else None)); return
            if isinstance(r,int): return route.fulfill(status=r,headers=HDR,body='{"message":"x"}')
            return route.fulfill(status=200,headers=HDR,body=json.dumps(r))
        m=re.search(r'/rest/v1/ride_requests.*id=eq\.([\w-]+)',u)
        if m and req.method=='GET': return route.fulfill(status=200,headers=HDR,body=json.dumps(ride(m.group(1),status,booked)))
        if '/rest/v1/ride_request_drivers' in u and req.method=='GET':
            return route.fulfill(status=200,headers=HDR,body=json.dumps([{'driver_id':d,'state':'quoted' if status=='open' else ('won' if d==booked else 'lost'),'quote_amount':20000,'responded_at':'2026-12-18T15:10:00Z'} for d in offers]))
        if '/rest/v1/profiles' in u and req.method=='GET': return route.fulfill(status=200,headers=HDR,body=json.dumps([{'id':d,'full_name':'Driver '+d,'photo_url':None} for d in offers+[UID]]))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),wrap)
    pg.goto(BASE+'/rides/r/'+ride_id); pg.wait_for_timeout(wait)
    out={'cfg':cfg,'pg':pg,'br':br,'errs':errs}
    if after: after(out)
    return out
def badges(pg): return [b.inner_text().strip() for b in pg.locator('[data-ow=ver-badge]').all()]
def fin(o): o['br'].close()
ok=0; bad=0
def chk(name,cond,info=''):
    global ok,bad
    if cond: ok+=1
    else: bad+=1; print('FAIL',name,info)
good=lambda n,r:[{'driver_id':'d-ver','verified':True},{'driver_id':'d-unv','verified':False}]

def release(cfg):
    for r,b in cfg.held: r.fulfill(status=200,headers=HDR,body=json.dumps(b if b is not None else []))
    cfg.held=[]
