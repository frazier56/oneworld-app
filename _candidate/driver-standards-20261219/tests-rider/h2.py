import sys, os, json, re, time
sys.path.insert(0,'/home/claude/std1/tests')
os.environ.setdefault('OWPORT','8791')
from h import *
import h as _h
RID='aaaaaaaa-0000-0000-0000-000000000001'
DRV='bbbbbbbb-0000-0000-0000-000000000002'
RIDER_OTHER='cccccccc-0000-0000-0000-000000000003'
def ride(role='rider',status='booked',**k):
    r={'id':RID,'rider_id':UID if role=='rider' else RIDER_OTHER,'booked_driver_id':(DRV if role=='rider' else UID) if status!='open' else None,
       'status':status,'pickup':{'label':'Parque Lleras','lat':6.2,'lng':-75.57},'dropoff':{'label':'Aeropuerto JMC','lat':6.17,'lng':-75.42},'stops':[],
       'pickup_at':None,'payment_rail':'cash','offer_amount':30000,'agreed_amount':30000,'paid_amount':None,'payment_status':None,
       'created_at':'2026-12-19T15:00:00Z','updated_at':'2026-12-19T15:00:00Z','expires_at':'2026-12-20T15:00:00Z','vehicle_class':'standard','seats':1,'notes':None,
       'started_at':None,'completed_at':None,'cancelled_at':None}
    if status in('in_progress','completed'): r['started_at']='2026-12-19T15:10:00Z'
    if status=='completed': r['completed_at']='2026-12-19T15:40:00Z'
    r.update(k); return r
class B2(Backend):
    def __init__(s,role='rider',status='booked'):
        super().__init__(); s.role=role; s.status=status
        s.comfort={'comfort_temp':'any','comfort_music':'any','comfort_talk':'any'}; s.comfort_missing=False
        s.review=None; s.review_missing=False; s.rpc_mode={}   # name -> ok|503|late|lost|missing|early
        s.sets=[]; s.subs=[]; s.drow=True
    def ride(s): return ride(s.role,s.status)
def attach(ctx,be):
    HDR={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
    def h(route,req):
        url=req.url; m=req.method; path='/'+url.split('//',1)[1].split('/',1)[1]; p=path.split('?')[0]
        if m=='OPTIONS': return route.fallback()
        def J(d,st=200): return route.fulfill(status=st,headers=HDR,body=json.dumps(d))
        if p=='/rest/v1/ride_requests' and m=='GET':
            sel=re.search(r'select=([^&]*)',path); sel=sel.group(1) if sel else ''
            if 'comfort_' in sel:
                be.log('comfort_read')
                if be.comfort_missing: return J({'code':'42703','message':'column ride_requests.comfort_temp does not exist'},400)
                if be.comfort is None: return J([])
                return J([be.comfort])
            be.log('ride_read'); return J([be.ride()])
        if p=='/rest/v1/ride_request_drivers' and m=='GET':
            rows=[{'driver_id':DRV,'state':'won','quote_amount':30000,'responded_at':None}] if be.role=='rider' else [{'driver_id':UID,'state':'won','quote_amount':30000,'responded_at':None}]
            if be.status=='open': rows=[]
            return J(rows)
        if p=='/rest/v1/ride_trip_reviews' and m=='GET':
            be.log('review_read')
            if be.review_missing: return J({'code':'PGRST205','message':"Could not find the table 'public.ride_trip_reviews' in the schema cache"},404)
            return J([be.review] if be.review else [])
        if p=='/rest/v1/rpc/ride_request_set_comfort':
            b=json.loads(req.post_data or '{}'); be.sets.append(b); be.log('set_comfort'); md=be.rpc_mode.get('set','ok')
            if md=='hold': time.sleep(1.2); md='ok'
            if md in('503','lost'):
                if md=='lost': be.comfort={'comfort_temp':b['p_temp'],'comfort_music':b['p_music'],'comfort_talk':b['p_talk']}
                return J({'message':'x'},503)
            if md=='late': return J({'code':'55000','message':'too_late'},400)
            if md=='missing': return J({'code':'PGRST202','message':'Could not find the function public.ride_request_set_comfort'},404)
            be.comfort={'comfort_temp':b['p_temp'],'comfort_music':b['p_music'],'comfort_talk':b['p_talk']}; return J({'ok':True})
        if p=='/rest/v1/rpc/ride_trip_review_submit':
            b=json.loads(req.post_data or '{}'); be.subs.append(b); be.log('review_submit'); md=be.rpc_mode.get('sub','ok')
            if md=='hold': time.sleep(1.2); md='ok'
            def commit():
                if be.review is None: be.review={'clean':b['p_clean'],'temp_ok':b['p_temp'],'driving':b['p_driving'],'talk_ok':b['p_talk']}; return {'ok':True}
                return {'replay':True}
            if md=='503': return J({'message':'x'},503)
            if md=='lost': commit(); return J({'message':'x'},503)
            if md=='early': return J({'code':'55000','message':'not_completed'},400)
            if md=='missing': return J({'code':'PGRST202','message':'Could not find the function'},404)
            return J(commit())
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),h)
def page(p,be,lang='en',dark=False,w=390,flag=True):
    br,ctx,pg=new_page(p,be,lang,dark,w)
    attach(ctx,be)
    ctx.add_init_script("try{localStorage.setItem('ow:std','%s');localStorage.setItem('oneworld-lang','%s');%s}catch(e){}"%('1' if flag else '0','co' if lang=='es' else 'en',"localStorage.setItem('oneworld-theme','dark');localStorage.setItem('oneworld-theme-chosen','1')" if dark else "localStorage.setItem('oneworld-theme','light');localStorage.setItem('oneworld-theme-chosen','1')"))
    pg.on('console',lambda m: None)
    return br,ctx,pg
def go(pg): pg.goto(BASE+'/rides/r/'+RID)
R=[]
def ok(n,c,x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ")+n,x,flush=True)
def noovf(pg): return pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth+1")
def small(pg,sel='[data-ow^=std-]'):
    return pg.evaluate("""(sel)=>{const bad=[];document.querySelectorAll('[data-ow^=std-] button').forEach(b=>{const r=b.getBoundingClientRect();if(r.width&&(r.height<43.5||r.width<43.5))bad.push([b.getAttribute('data-ow'),r.width,r.height])});return bad}""",sel)
