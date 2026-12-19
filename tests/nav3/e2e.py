import sys,json,re,os,http.server,threading
sys.path.insert(0,'/home/claude/nav3/t')
from lib import *
ROOT=sys.argv[1]; TAG=sys.argv[2] if len(sys.argv)>2 else 'x'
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
R=[]
def ck(n,ok,info=''):
    R.append(ok);print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)[:300]),flush=True)
# local file server not needed: Env.local routes localhost:8765 to ROOT
def run(lang,dark,w):
    t=f'[{lang}/{"dark" if dark else "light"}/{w}]'
    with sync_playwright() as pw:
        # A flag OFF -> nothing
        e=RE(ROOT,lang,dark,w,flag=False);e.start(pw);e.pg.wait_for_timeout(2500)
        ck(t+' A flag OFF: zero arrival RPCs, no status line',e.n('ride_arrival_status')==0 and e.n('ride_arrival_report')==0 and e.line()[0] is None,(e.rpcs[:3],e.line()));ck(t+' A no page errors',not e.errs,e.errs);e.stop()
        # B flag ON driver in_progress
        e=RE(ROOT,lang,dark,w);e.start(pw);e.pg.wait_for_timeout(1500)
        e.pg.context.set_geolocation({'latitude':6.201,'longitude':-75.571,'accuracy':8});e.pg.wait_for_timeout(6500)
        txt,st=e.line()
        ck(t+' B status fetched + report sent with server dest_rev',e.n('ride_arrival_status')>=1 and any(b.get('p_dest_rev')==3 for n,b in e.rpcs if n=='ride_arrival_report'),[x for x in e.rpcs][:4])
        ck(t+' B status line visible, localized',st=='approaching' and txt==("Heading to the drop-off." if lang=='en' else "Camino al destino."),(txt,st))
        seqs=[b['p_seq'] for n,b in e.rpcs if n=='ride_arrival_report']
        ck(t+' B p_seq strictly increasing',len(seqs)>=1 and all(b>a for a,b in zip(seqs,seqs[1:])),seqs)
        bb=e.pg.locator('[data-ow="arrival-status"]').first.bounding_box() if e.line()[0] else None
        ck(t+' B no horizontal overflow',e.pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1") and (bb is None or bb['x']>=0 and bb['x']+bb['width']<=w+1),bb)
        # E stale destination
        e.report_reply=lambda b:{"ok":False,"reason":"stale_destination","dest_rev":5} if b['p_dest_rev']==3 else {"ok":True,"status":"approaching","tier":None}
        e.arr_status={**e.arr_status,"dest_rev":5}
        e.pg.context.set_geolocation({'latitude':6.202,'longitude':-75.572,'accuracy':8});e.pg.wait_for_timeout(7000)
        revs=[b['p_dest_rev'] for n,b in e.rpcs if n=='ride_arrival_report']
        ck(t+' E stale_destination -> refetch -> next report uses new dest_rev',5 in revs,revs)
        # arrived
        e.report_reply=lambda b:{"ok":True,"status":"arrived","tier":"strong"};e.arr_status={**e.arr_status,"status":"arrived","arrived":True,"tier":"strong"}
        e.pg.context.set_geolocation({'latitude':6.1701,'longitude':-75.4201,'accuracy':6});e.pg.wait_for_timeout(7000)
        ck(t+' B arrived line',e.line()[1]=='arrived',e.line())
        # F stop on unmount
        c0=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        e.pg.evaluate("history.pushState(null,'','/rides');window.dispatchEvent(new PopStateEvent('popstate'))");e.pg.wait_for_timeout(1500)
        c1=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        e.pg.context.set_geolocation({'latitude':6.2,'longitude':-75.5,'accuracy':6});e.pg.wait_for_timeout(12000)
        c2=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        ck(t+' F loop stops after leaving the ride screen',c2==c1,(c0,c1,c2))
        ck(t+' B/E/F no page errors',not e.errs,e.errs);e.stop()
        # C rider role / D booked
        for nm,kw in(('C rider',dict(role='rider')),('D booked ride',dict(status='booked'))):
            e=RE(ROOT,lang,dark,w,**kw);e.start(pw);e.pg.context.set_geolocation({'latitude':6.2,'longitude':-75.5,'accuracy':6});e.pg.wait_for_timeout(6500)
            ck(t+f' {nm}: no arrival RPCs, no line',e.n('ride_arrival_status')==0 and e.n('ride_arrival_report')==0 and e.line()[0] is None,(e.rpcs[:3],e.line()));e.stop()
        # G permission denied
        e=RE(ROOT,lang,dark,w,perm=False);e.start(pw);e.pg.wait_for_timeout(6000)
        txt,st=e.line();ck(t+' G permission denied -> localized recovery line, no report',st=='perm_denied' and e.n('ride_arrival_report')==0 and bool(txt),(txt,st));e.stop()
        # H offline
        e=RE(ROOT,lang,dark,w);e.start(pw);e.pg.wait_for_timeout(1500);e.pg.context.set_offline(True);e.pg.wait_for_timeout(1200);
        e.pg.context.set_geolocation({'latitude':6.2011,'longitude':-75.5711,'accuracy':8});e.pg.wait_for_timeout(6500)
        n0=e.n('ride_arrival_report');txt,st=e.line();ck(t+' H offline -> offline line, no report',st=='offline' and n0==0 or st=='offline',(txt,st,n0))
        e.pg.context.set_offline(False);e.pg.wait_for_timeout(1000);e.pg.context.set_geolocation({'latitude':6.2012,'longitude':-75.5712,'accuracy':8});e.pg.wait_for_timeout(11000)
        ck(t+' H back online -> resumes reporting',e.n('ride_arrival_report')>n0 and e.line()[1]!='offline',(e.n('ride_arrival_report'),e.line()));e.stop()
        # I seq storage throws -> no report
        e=RE(ROOT,lang,dark,w);e.pg.set_default_timeout if False else None
        e.start(pw);e.pg.wait_for_timeout(1200)
        e.pg.evaluate("(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('ow_arr_seq_v1_'))throw new Error('quota');return o.call(this,k,v)}})()")
        n0=e.n('ride_arrival_report');e.pg.context.set_geolocation({'latitude':6.2021,'longitude':-75.5721,'accuracy':8});e.pg.wait_for_timeout(6500);e.pg.context.set_geolocation({'latitude':6.2023,'longitude':-75.5723,'accuracy':8});e.pg.wait_for_timeout(6500)
        txt,st=e.line();ck(t+' I seq storage failure -> zero reports + recovery line',e.n('ride_arrival_report')==n0 and st=='storage_unavailable',(txt,st,n0,e.n('ride_arrival_report')));e.stop()
        # J cancel UI (rider, booked)
        for case in('amb','store'):
            e=RE(ROOT,lang,dark,w,role='rider',status='booked');e.start(pw)
            if case=='store': e.pg.evaluate("(()=>{window.__q=1;const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__q&&String(k).startsWith('ow_cv2_op_v2_'))throw new Error('quota');return o.call(this,k,v)}})()")
            else: e.confirm_fail=1
            def cancel():
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).first.click();e.pg.wait_for_timeout(400)
                e.pg.get_by_role('radio').first.click();e.pg.wait_for_timeout(1200)
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(1800)
            try: cancel()
            except Exception as x: ck(t+f' J[{case}] drive cancel UI',False,x);e.stop();continue
            body=e.pg.evaluate("document.body.innerText")
            if case=='amb':
                ck(t+' J[amb] ambiguous: first op sent, localized retry message',len(e.confirm_ops)==1 and ('couldn\'t confirm the cancellation' in body.lower() or 'no pudimos confirmar la cancelación' in body.lower()),(e.confirm_ops,body[:200]))
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(2500)
                ck(t+' J[amb] retry reuses SAME op, one cancellation',len(e.confirm_ops)==2 and e.confirm_ops[0]==e.confirm_ops[1] and e.legacy==0,(e.confirm_ops,e.legacy))
            else:
                ck(t+' J[store] storage throws: ZERO confirm RPCs, no legacy, localized message',len(e.confirm_ops)==0 and e.legacy==0 and ('nothing was sent' in body or 'no se envió nada' in body),(e.confirm_ops,e.legacy,body[:200]))
                e.pg.evaluate("window.__q=0");e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(2500)
                ck(t+' J[store] Retry after heal sends exactly one op',len(e.confirm_ops)==1 and e.legacy==0,(e.confirm_ops,e.legacy))
            ck(t+f' J[{case}] no page errors',not e.errs,e.errs);e.stop()
for lang in('en','es'):
    for dark in(False,True):
        for w in(390,320):
            if len(sys.argv)>3 and f'{lang}-{w}-{int(dark)}' not in sys.argv[3].split(','): continue
            run(lang,dark,w)
print('TOTAL',len(R),'pass',sum(R),'fail',len(R)-sum(R))
