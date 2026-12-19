import sys,json,re
sys.path.insert(0,'/home/claude/cf10/repo/tests/ridedone4')
from lib import *
RID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
class RE(Env):
    def __init__(s,*a,k_pstatus='none',role='rider',status='in_progress',cur='COP',methods=None,absent=False,rail='direct',**k):
        Env.__init__(s,*a,**k)
        s.role=role; s.status=status; s.cur=cur; s.absent=absent; s.rail=rail
        s.methods=methods if methods is not None else []
        s.pstatus=k_pstatus; s.rec_err=None; s.rdh=[]; s.rdh_writes=[]; s.rdh_deletes=[]; s.enabled=True; s.rdh_absent=False; s.pm_deletes=[]; s.rec=None; s.rec_calls=[]; s.rec_fail=0; s.rec_lose=0; s.hold_rec=False; s.held_rec=[]; s.pm=[]; s.pm_writes=[]
    def ride(s):
        rid,did=(UA,UB) if s.role=='rider' else (UB,UA)
        return {"id":RID,"rider_id":rid,"pickup":{"label":"Parque Lleras","lat":6.2,"lng":-75.57},"stops":[],"dropoff":{"label":"Aeropuerto JMC","lat":6.17,"lng":-75.42},"pickup_at":"2026-12-19T15:00:00Z","note":None,"price_mode":"offer","offer_amount":20,"currency":s.cur,"status":s.status,"booked_driver_id":did,"booked_at":"2026-12-19T12:00:00Z","created_at":"2026-12-19T11:00:00Z","cancelled_by":None,"cancelled_at":None,"started_at":"2026-12-19T15:05:00Z" if s.status in('in_progress','completed') else None,"completed_at":"2026-12-19T15:40:00Z" if s.status=='completed' else None,"payment_rail":s.rail,"payment_status":s.pstatus,"paid_at":("2026-12-19T16:00:00Z" if s.pstatus=="paid" else None),"paid_amount":(20000 if s.pstatus=="paid" else None),"driver_on_way_at":"2026-12-19T14:50:00Z","driver_arrived_at":"2026-12-19T15:00:00Z","rider_started_at":None,"driver_started_at":None,"rider_ended_at":None,"driver_ended_at":None,"start_override":False,"start_distance_m":10}
    def sup(s,route):
        u=route.request.url; m=route.request.method; h=route.request.headers
        def js(o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
        if m=='OPTIONS': return route.fulfill(status=204,headers=H)
        if '/rpc/ride_direct_' in u:
            name=re.search(r'/rpc/(ride_direct_[a-z_]+)',u).group(1)
            if s.absent: return js({"code":"PGRST202","message":"Could not find the function public.%s"%name},404)
            body=json.loads(route.request.post_data or '{}')
            if name=='ride_direct_methods': return js([{"method_type":k,"handle":v} for k,v in s.methods])
            if name=='ride_direct_payment_get': return js(s.rec)
            if name=='ride_direct_payment_record':
                s.rec_calls.append(body.get('p_method'))
                if s.rec_err: return route.fulfill(status=400,content_type='application/json',headers=H,body=json.dumps({"code":"55000","message":s.rec_err}))
                def fin(r=route,body=body):
                    if s.rec_fail>0:
                        s.rec_fail-=1; return r.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
                    if s.rec is None: s.rec={"method":body['p_method'],"amount":20000,"currency":s.cur,"recorded_at":"2026-12-19T16:00:00Z"}
                    if s.rec_lose>0:
                        s.rec_lose-=1; return r.abort()
                    r.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps(s.rec))
                if s.hold_rec: s.held_rec.append(fin); return
                return fin()
        if '/rpc/ride_direct_enabled' in u: return js(s.enabled) if not s.rdh_absent else js({"code":"PGRST202","message":"Could not find the function"},404)
        if '/rest/v1/ride_direct_handles' in u:
            if s.rdh_absent: return js({"code":"PGRST205","message":"Could not find the table"},404)
            if m=='GET': return js([{"method_type":k,"handle":v} for k,v in s.rdh])
            if m in('POST','PATCH'):
                b=json.loads(route.request.post_data or '{}'); s.rdh_writes.append(b)
                s.rdh=[x for x in s.rdh if x[0]!=b['method_type']]+[(b['method_type'],b['handle'])]; return js([],201)
            if m=='DELETE':
                mt=re.search(r'method_type=eq\.([a-z]+)',u); s.rdh_deletes.append(mt.group(1) if mt else '?'); s.rdh=[x for x in s.rdh if not mt or x[0]!=mt.group(1)]; return js([],204)
        if '/rpc/ride_money_for_me' in u: return js([{"id":RID,"offer_amount":20000,"agreed_amount":20000}] if s.cur=='COP' else [{"id":RID,"offer_amount":20,"agreed_amount":20}])
        if '/rest/v1/ride_requests' in u:
            r=s.ride(); r['agreed_amount']=20000 if s.cur=='COP' else 20
            return js(r if 'pgrst.object' in h.get('accept','') else [r])
        if '/rest/v1/profiles' in u and 'id=eq' in u:
            who=re.search(r'id=eq\.([0-9a-f-]+)',u); 
            o={"id":who.group(1) if who else UB,"full_name":"Juan Pérez","photo_url":None,"job_title":None,"signup_app":"onesocial"}
            return js(o if 'pgrst.object' in h.get('accept','') else [o])
        if '/rest/v1/ride_request_drivers' in u:
            return js([{"driver_id":UA,"state":"won","quote_amount":20000,"responded_at":"2026-12-19T11:30:00Z"}] if s.role=='driver' else [])
        if '/rest/v1/payment_methods' in u:
            if m=='DELETE': s.pm_deletes.append(u); return js([],204)
            if m=='GET': return js(s.pm)
            if m in('POST','PATCH'):
                s.pm_writes.append(json.loads(route.request.post_data or '{}')); return js([],201)
        return Env.sup(s,route)
    def release_rec(s):
        while s.held_rec: s.held_rec.pop(0)()
        s.pg.wait_for_timeout(400)
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
