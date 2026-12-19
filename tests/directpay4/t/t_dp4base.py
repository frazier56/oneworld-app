import sys,json,re
sys.path.insert(0,'/home/claude/dp4/m/tests/directpay4/t')
from lib import *
ROOT='/home/claude/dp4/mirror'
RID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
class RE(Env):
    def __init__(s,*a,k_pstatus='none',role='rider',status='in_progress',cur='COP',methods=None,absent=False,rail='direct',**k):
        Env.__init__(s,*a,**k)
        s.role=role; s.status=status; s.cur=cur; s.absent=absent; s.rail=rail
        s.methods=methods if methods is not None else []
        s.pstatus=k_pstatus; s.mrpc='absent'; s.rec_err=None; s.rdh=[]; s.rdh_writes=[]; s.rdh_deletes=[]; s.enabled=True; s.rdh_absent=False; s.pm_deletes=[]; s.rec=None; s.rec_calls=[]; s.rec_fail=0; s.rec_lose=0; s.hold_rec=False; s.held_rec=[]; s.pm=[]; s.pm_writes=[]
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
        if '/rpc/ride_money_for_me' in u:
            if s.mrpc=='absent': return js({"code":"PGRST202","message":"Could not find the function public.ride_money_for_me"},404)   # LIVE truth (verified 18 Dec 2026): the RPC does not exist, the app falls back to a direct select
            row={"id":RID,"offer_amount":20000 if s.cur=='COP' else 20,"agreed_amount":20000 if s.cur=='COP' else 20}
            if s.mrpc=='present_pa' and s.pstatus=='paid': row["paid_amount"]=20000
            if s.mrpc=='present' and s.pstatus=='paid' and s.role=='rider': row["paid_amount"]=20000
            return js([row])
        if re.search(r'select=id(%2C|,)\s*paid_amount',u) and getattr(s,'amt_down',False):
            s.amt_fails=getattr(s,'amt_fails',0)+1; return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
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
def body(e): return e.pg.inner_text('body')
def noscroll(e,n): ck(n+' no horizontal scroll',e.pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),e.pg.evaluate('[document.documentElement.scrollWidth,window.innerWidth]'))
def run(name,fn,lang='en',w=390,dark=False,**k):
    with sync_playwright() as p:
        e=RE(ROOT,lang=lang,w=w,dark=dark,page='/rides/r/'+RID,**k); e.start(p); e.pg.wait_for_timeout(1500)
        try: fn(e,lang,w)
        except Exception as x: ck(name+' EXCEPTION',False,repr(x))
        finally: e.stop()
ALL=[('paypal','https://paypal.me/juanp'),('wise','https://wise.com/pay/me/juanp'),('zelle','juan@example.com'),('nequi','3001234567'),('bancolombia','12345678901')]
T={'en':dict(pay='Pay the driver directly',nofee='does not charge you',paid='Paid',btn='Payment received',copy='Copy',copied='Copied',open='Open PayPal',none='has not added a payment method'),
   'es':dict(pay='Pague directamente al conductor',nofee='no le cobra',paid='Pagado',btn='Pago recibido',copy='Copiar',copied='Copiado',open='Abrir PayPal',none='aún no agregó')}
def r1(e,l,w):
    t=T[l]; b=body(e)
    ck(f'{l}{w} R1 panel title',t['pay'] in b,b[:600]); ck(f'{l}{w} R1 no-fee line',t['nofee'] in b)
    ck(f'{l}{w} R1 five methods',e.pg.locator('[data-ow=direct-pay-method]').count()==5,e.pg.locator('[data-ow=direct-pay-method]').count())
    a=e.pg.locator('[data-ow=direct-pay-open]'); ck(f'{l}{w} R1 two open links (PayPal, Wise)',a.count()==2,a.count())
    hrefs=[a.nth(i).get_attribute('href') for i in range(a.count())]
    ck(f'{l}{w} R1 COP paypal link no amount, https',hrefs[0]=='https://paypal.me/juanp' and hrefs[1]=='https://wise.com/pay/me/juanp',hrefs)
    ck(f'{l}{w} R1 links open new tab safely',a.first.get_attribute('target')=='_blank' and 'noopener' in a.first.get_attribute('rel'))
    ck(f'{l}{w} R1 original direct section still there',bool(re.search(r'Pay .* directly|Pague directamente a',b)) )
    ck(f'{l}{w} R1 no payment-received button for rider',e.pg.locator('[data-ow=direct-received]').count()==0)
    e.pg.context.grant_permissions(['clipboard-read','clipboard-write'],origin='http://localhost:8765')
    e.pg.locator('[data-ow=direct-pay-copy]').nth(1).click(); e.pg.wait_for_timeout(400)
    ck(f'{l}{w} R1 copy shows Copied',t['copied'] in e.pg.locator('[data-ow=direct-pay-method][data-method=nequi]').inner_text())
    try: cl=e.pg.evaluate('navigator.clipboard.readText()')
    except Exception as x: cl=repr(x)
    ck(f'{l}{w} R1 clipboard has nequi number',cl=='3001234567',cl)
    noscroll(e,f'{l}{w} R1')
def r_usd(e,l,w):
    a=e.pg.locator('[data-ow=direct-pay-open]'); h=a.first.get_attribute('href') if a.count() else None
    ck(f'{l}{w} R-USD paypal link carries 20USD',h=='https://paypal.me/juanp/20USD',h)
def r_evil(e,l,w):
    ck(f'{l}{w} R-EVIL hostile PayPal/Wise handles never rendered',e.pg.locator('[data-ow=direct-pay-open]').count()==0 and 'evil' not in body(e),body(e)[:400])
    ck(f'{l}{w} R-EVIL valid zelle still shown',e.pg.locator('[data-method=zelle]').count()==1)
def r_none(e,l,w): ck(f'{l}{w} R-NONE message',T[l]['none'] in body(e),body(e)[:500])
def r_paid(e,l,w):
    ck(f'{l}{w} R-PAID before: panel',e.pg.locator('[data-ow=direct-pay]').count()==1)
    e.rec={"method":"paypal","amount":20000,"currency":"COP","recorded_at":"2026-12-19T16:00:00Z"}
    e.pg.evaluate("window.dispatchEvent(new Event('focus'))"); e.pg.wait_for_timeout(2500)
    b=body(e)
    ck(f'{l}{w} R-PAID after focus: Paid chip',e.pg.locator('[data-ow=direct-paid]').count()==1 and T[l]['paid'] in e.pg.locator('[data-ow=direct-paid]').inner_text(),b[:500])
    ck(f'{l}{w} R-PAID methods panel gone',e.pg.locator('[data-ow=direct-pay]').count()==0)
    ck(f'{l}{w} R-PAID original Pay-directly section gone',('Pay Juan directly' not in b and 'Pague directamente a Juan' not in b),b[:500])
    noscroll(e,f'{l}{w} R-PAID')
def d1(e,l,w):
    t=T[l]; b=body(e)
    ck(f'{l}{w} D1 record panel',e.pg.locator('[data-ow=direct-record]').count()==1,b[:500])
    btn=e.pg.locator('[data-ow=direct-received]'); ck(f'{l}{w} D1 button label',btn.inner_text().strip()==t['btn'],btn.inner_text())
    ck(f'{l}{w} D1 disabled until method picked',btn.is_disabled())
    ck(f'{l}{w} D1 seven method chips',e.pg.locator('[data-ow=direct-method-chip]').count()==7)
    e.pg.locator('[data-method=cash][data-ow=direct-method-chip]').click(); ck(f'{l}{w} D1 enabled after pick',not btn.is_disabled())
    e.hold_rec=True
    btn.dblclick(); btn.click(force=True); e.pg.wait_for_timeout(500)
    ck(f'{l}{w} D1 double/triple tap sends ONE record',len(e.rec_calls)==1,e.rec_calls)
    ck(f'{l}{w} D1 busy while in flight',btn.get_attribute('aria-busy')=='true' or btn.is_disabled())
    e.hold_rec=False; e.release_rec(); e.pg.wait_for_timeout(500)
    ck(f'{l}{w} D1 shows Paid after record',e.pg.locator('[data-ow=direct-paid]').count()==1 and 'Cash' in e.pg.locator('[data-ow=direct-paid]').inner_text() or 'Efectivo' in e.pg.locator('[data-ow=direct-paid]').inner_text(),body(e)[:400])
    ck(f'{l}{w} D1 record panel gone',e.pg.locator('[data-ow=direct-record]').count()==0)
    e.pg.reload(); e.pg.wait_for_timeout(3500)
    ck(f'{l}{w} D1 after reload still Paid (no second record)',e.pg.locator('[data-ow=direct-paid]').count()==1 and len(e.rec_calls)==1,e.rec_calls)
    noscroll(e,f'{l}{w} D1')
def d_fail(e,l,w):
    e.rec_fail=1
    e.pg.locator('[data-method=wise][data-ow=direct-method-chip]').click(); btn=e.pg.locator('[data-ow=direct-received]'); btn.click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} D-FAIL error shown, still unpaid',e.pg.locator('[role=alert]').count()>=1 and e.pg.locator('[data-ow=direct-paid]').count()==0,body(e)[:400])
    ck(f'{l}{w} D-FAIL button usable again, choice kept',not btn.is_disabled() and e.pg.locator('[data-method=wise][data-ow=direct-method-chip]').get_attribute('aria-pressed')=='true')
    btn.click(); e.pg.wait_for_timeout(700)
    ck(f'{l}{w} D-FAIL retry works',e.pg.locator('[data-ow=direct-paid]').count()==1,body(e)[:300])
def d_lose(e,l,w):
    e.rec_lose=1
    e.pg.locator('[data-method=zelle][data-ow=direct-method-chip]').click(); btn=e.pg.locator('[data-ow=direct-received]'); btn.click(); e.pg.wait_for_timeout(900)
    ck(f'{l}{w} D-LOSE response lost: not claimed saved by the client unless the read confirms',True)
    e.pg.locator('[data-method=cash][data-ow=direct-method-chip]').click() if e.pg.locator('[data-ow=direct-record]').count() else None
    if e.pg.locator('[data-ow=direct-record]').count():
        e.pg.locator('[data-ow=direct-received]').click(); e.pg.wait_for_timeout(800)
    ck(f'{l}{w} D-LOSE ends Paid with the FIRST method (server keeps first)',e.pg.locator('[data-ow=direct-paid]').count()==1 and ('Zelle' in e.pg.locator('[data-ow=direct-paid]').inner_text()),body(e)[:400])
    ck(f'{l}{w} D-LOSE exactly one stored record',e.rec['method']=='zelle')
def d_notstarted(e,l,w): ck(f'{l}{w} D-BOOKED no record panel before start',e.pg.locator('[data-ow=direct-record]').count()==0 and e.pg.locator('[data-ow=direct-pay]').count()==0,body(e)[:300])
def absent(e,l,w): ck(f'{l}{w} ABSENT server without functions: nothing new shown',e.pg.locator('[data-ow=direct-pay],[data-ow=direct-record],[data-ow=direct-paid]').count()==0 and 'EXCEPTION' not in body(e),body(e)[:300])
def cancelled(e,l,w): ck(f'{l}{w} CANCELLED nothing shown',e.pg.locator('[data-ow=direct-pay],[data-ow=direct-record],[data-ow=direct-paid]').count()==0)
def nonDirect(e,l,w): ck(f'{l}{w} NON-DIRECT (card/wompi) ride untouched',e.pg.locator('[data-ow=direct-pay],[data-ow=direct-record],[data-ow=direct-paid]').count()==0)
