import sys,json,re,os,mimetypes
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
RID="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
RID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
class RE(Env):
    def __init__(s,*a,role='driver',status='in_progress',flag=True,perm=True,**k):
        Env.__init__(s,*a,page='/rides/r/'+RID,**k)
        s.role=role;s.status=status;s.flag=flag;s.perm=perm
        s.rpcs=[];s.rev=3;s.arr_status={"gated":True,"dest_rev":3,"status":"approaching","tier":None,"arrived":False,"completed":False}
        s.report_reply=None;s.confirm_fail=0;s.confirm_ops=[];s.legacy=0;s.cancelled=False
    def ride(s):
        rid,did=(UA,UB) if s.role=='rider' else (UB,UA)
        return {"id":RID,"rider_id":rid,"pickup":{"label":"Parque Lleras","lat":6.2,"lng":-75.57},"stops":[],"dropoff":{"label":"Aeropuerto JMC","lat":6.17,"lng":-75.42},"pickup_at":"2026-12-19T15:00:00Z","note":None,"price_mode":"offer","offer_amount":20,"currency":"COP","status":"cancelled" if s.cancelled else s.status,"booked_driver_id":did,"booked_at":"2026-12-19T12:00:00Z","created_at":"2026-12-19T11:00:00Z","cancelled_by":None,"cancelled_at":None,"started_at":"2026-12-19T15:05:00Z" if s.status in('in_progress','completed') else None,"completed_at":None,"payment_rail":"direct","payment_status":"none","paid_at":None,"paid_amount":None,"driver_on_way_at":"2026-12-19T14:50:00Z","driver_arrived_at":"2026-12-19T15:00:00Z","rider_started_at":None,"driver_started_at":None,"rider_ended_at":None,"driver_ended_at":None,"start_override":False,"start_distance_m":10}
    def start(s,pw):
        s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':800},geolocation={'latitude':6.2,'longitude':-75.57,'accuracy':8},permissions=['geolocation'] if s.perm else [])
        s.pg=s.ctx.new_page(); s.pg.on('pageerror',lambda e:s.errs.append(str(e)))
        s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
        s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl).*'),lambda r:r.abort())
        s.pg.route('http://localhost:8765/**',s.local)
        sess=SA
        s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s);%s}"%(json.dumps(KEY),json.dumps(json.dumps(SA)),json.dumps('en' if s.lang=='en' else 'es'),json.dumps('dark' if s.dark else 'light'),json.dumps('en' if s.lang=='en' else 'es'),"localStorage.setItem('ow_cancel_v2','1');" if s.flag else ""))
        s.pg.goto('http://localhost:8765'+s.page); s.pg.wait_for_timeout(4500)
    def sup(s,route):
        u=route.request.url;m=route.request.method;h=route.request.headers
        def js(o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
        if m=='OPTIONS': return route.fulfill(status=204,headers=H)
        mm=re.search(r'/rpc/(ride_arrival_status|ride_arrival_report|ride_cancel_preview_v2|ride_cancel_confirm_v2|ride_cancel_with_reason)',u)
        if mm:
            n=mm.group(1);body=json.loads(route.request.post_data or '{}');s.rpcs.append((n,body))
            if n=='ride_arrival_status': return js(s.arr_status)
            if n=='ride_arrival_report': return js(s.report_reply(body) if callable(s.report_reply) else {"ok":True,"status":"approaching","tier":None})
            if n=='ride_cancel_preview_v2': return js({"state":"ok","quote_ver":"q1","decimals":0,"fare_minor":20000,"fee_total_minor":0,"paid_minor":0,"refund_minor":0,"free":True})
            if n=='ride_cancel_confirm_v2':
                s.confirm_ops.append(body['p_op'])
                if s.confirm_fail>0: s.confirm_fail-=1;return route.abort()
                s.cancelled=True;return js({"state":"cancelled"})
            if n=='ride_cancel_with_reason': s.legacy+=1;return js(None,200)
        if '/rpc/ride_participant_ver' in u: return js(None)
        if '/rest/v1/ride_cancellations' in u: return js([{"ride_id":RID}] if s.cancelled else [])
        if '/rpc/ride_money_for_me' in u: return js([{"id":RID,"offer_amount":20000,"agreed_amount":20000}])
        if '/rest/v1/ride_requests' in u:
            r=s.ride();r['agreed_amount']=20000
            return js(r if 'pgrst.object' in h.get('accept','') else [r])
        if '/rest/v1/profiles' in u and 'id=eq' in u:
            who=re.search(r'id=eq\.([0-9a-f-]+)',u)
            o={"id":who.group(1) if who else UB,"full_name":"Juan Perez","photo_url":None,"job_title":None,"signup_app":"onesocial"}
            return js(o if 'pgrst.object' in h.get('accept','') else [o])
        if '/rest/v1/ride_request_drivers' in u: return js([{"driver_id":UA,"state":"won","quote_amount":20000,"responded_at":"2026-12-19T11:30:00Z"}])
        return Env.sup(s,route)
    def n(s,name): return sum(1 for x in s.rpcs if x[0]==name)
    def line(s):
        l=s.pg.locator('[data-ow="arrival-status"]');return (l.first.inner_text(),l.first.get_attribute('data-state')) if l.count() else (None,None)
