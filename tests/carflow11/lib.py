import json,base64,os,re,mimetypes,time
from playwright.sync_api import sync_playwright
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
UA='11111111-1111-4111-8111-111111111111'; UB='22222222-2222-4222-8222-222222222222'
def mk(uid,email):
    jwt=b64({"alg":"HS256","typ":"JWT"})+'.'+b64({"sub":uid,"role":"authenticated","exp":4102444800,"aud":"authenticated","email":email})+'.sig'
    user={"id":uid,"aud":"authenticated","role":"authenticated","email":email,"app_metadata":{},"user_metadata":{"full_name":"T "+email},"created_at":"2026-01-01T00:00:00Z"}
    return {"access_token":jwt,"refresh_token":"r"+uid[:2],"expires_at":4102444800,"expires_in":999999,"token_type":"bearer","user":user}
SA=mk(UA,'a@example.com'); SB=mk(UB,'b@example.com')
KEY='sb-wseblryyqxawvbjmylbo-auth-token'
def sub_of(auth):
    try:
        t=auth.split('Bearer ')[1].split('.')[1]; t+='='*(-len(t)%4)
        return json.loads(base64.urlsafe_b64decode(t))['sub']
    except Exception: return None
KEYA='sb-wseblryyqxawvbjmylbo-auth-token'
KEY=KEYA
CAR_A='aaaaaaaa-0000-4000-8000-00000000000a'; CAR_B='bbbbbbbb-0000-4000-8000-00000000000b'; CAR_U2='cccccccc-0000-4000-8000-00000000000c'
class Env:
    """Mock server for /rides/vehicle: ride_vehicles (one car per owner), ride_car_class_requests, create/cancel RPCs."""
    def __init__(s,root,lang='en',dark=False,w=390):
        s.root=root;s.lang=lang;s.dark=dark;s.w=w
        s.cars={UA:CAR_A,UB:CAR_U2}
        s.rows=[]            # request rows
        s.n=0
        s.rpc=[]             # (name,body,status)
        s.create_mode='ok'   # ok | lose_nocommit | lose_commit | pg
        s.cancel_mode='ok'
        s.read_fail=0; s.hold_reads=False; s.held=[]; s.errs=[]; s.reads=[]
        s.server='v2'        # v2 | legacy (server without the CarFlow11 migration)
        s.ops={}             # (owner,op) -> receipt
        s.after=None         # callable run right after a write commits (a later independent edit)
        s.race=None          # callable run inside a write, before it applies (another client wins the race)
        s.ops_fail=0         # 503s for the receipts table
        s.store_fail=False
    def row(s,uid,vid,to,reason,lux=False,status='pending'):
        s.n+=1
        r={"id":"req-%d"%s.n,"rev":1,"owner_id":uid,"vehicle_id":vid,"to_class":to,"to_luxury":lux,"status":status,"reason":reason,"decision_note":None,"created_at":"2026-12-19T0%d:00:00Z"%s.n,"decided_at":None}
        s.rows.append(r); return r
    def start(s,pw,acct=SA,page='/rides/vehicle'):
        s.b=pw.chromium.launch(); s.ctx=s.b.new_context(viewport={'width':s.w,'height':900}); s.pg=s.ctx.new_page()
        s.pg.on('pageerror',lambda e:s.errs.append(str(e)))
        s.pg.route(re.compile(r'https://(auth\.oneworldlabs\.ai|wseblryyqxawvbjmylbo\.supabase\.co)/.*'),s.sup)
        s.pg.route(re.compile(r'https://(?!localhost)(?!auth\.oneworldlabs)(?!wsebl).*'),lambda r:r.abort())
        s.pg.route('http://localhost:8765/**',s.local)
        s.pg.add_init_script("if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1');localStorage.setItem(%s,%s);localStorage.setItem('oneworld-lang',%s);localStorage.setItem('oneworld-theme',%s);localStorage.setItem('ow.lang',%s)}"%(json.dumps(KEY),json.dumps(json.dumps(acct)),json.dumps(s.lang),json.dumps('dark' if s.dark else 'light'),json.dumps(s.lang)))
        s.pg.add_init_script("(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__failPend&&String(k).indexOf('req-pend')>=0)throw new DOMException('quota','QuotaExceededError');return o.call(this,k,v)}})()")
        s.pg.goto('http://localhost:8765'+page); s.pg.wait_for_timeout(4500)
    def stop(s): s.b.close()
    def local(s,route):
        u=re.sub(r'^https?://[^/]+','',route.request.url).split('?')[0]
        if os.environ.get('QA_OLD') and u.endswith('Vehicle-Car11.js'): u=u.replace('Vehicle-Car11.js','Vehicle-Car10.js')
        f=os.path.join(s.root,u.lstrip('/')) if u!='/' else os.path.join(s.root,'index.html')
        if not os.path.isfile(f) or u.endswith('/'): f=os.path.join(s.root,'index.html')
        route.fulfill(status=200,body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/html')
    def sup(s,route):
        u=route.request.url;m=route.request.method;h=route.request.headers
        H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
        def js(o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
        if m=='OPTIONS': return route.fulfill(status=204,headers=H)
        sub=sub_of(h.get('authorization','')) or UA
        cur=SA if sub==UA else SB
        q=dict(re.findall(r'[?&]([a-z_]+)=([^&]*)',u))
        one='pgrst.object' in h.get('accept','')
        def ret(rows):
            if one: return js(rows[0]) if rows else route.fulfill(status=406,content_type='application/json',headers=H,body=json.dumps({"code":"PGRST116","message":"0 rows"}))
            return js(rows)
        if '/auth/v1/user' in u: return js(cur['user'])
        if '/auth/v1/token' in u: return js(cur)
        if '/rest/v1/ride_vehicles' in u and m=='GET':
            vid=s.cars.get(sub)
            return ret([{"id":vid,"year":2018,"make":"Kia","model":"Rio","colour":"White","plate":"ABC123","verified_at":"2026-01-01T00:00:00Z","service_type":"private","operation_card":None,"vehicle_class":"regular","suggested_class":"regular","is_luxury":False}] if vid else [])
        if '/rest/v1/ride_car_class_requests' in u and m=='GET':
            s.reads.append((sub,q.get('vehicle_id')))
            def fin(r=route):
                if s.read_fail>0:
                    s.read_fail-=1; return r.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
                rows=[x for x in s.rows if x['owner_id']==sub and (('vehicle_id' not in q) or x['vehicle_id']==q['vehicle_id'].replace('eq.',''))]
                rows=sorted(rows,key=lambda x:x['created_at'],reverse=True)[:1]
                if one: return js(rows[0]) if rows else r.fulfill(status=406,content_type='application/json',headers=H,body=json.dumps({"code":"PGRST116","message":"0 rows"}))
                return js(rows)
            if s.hold_reads: s.held.append(fin); return
            return fin()
        if '/rpc/ride_car_class_request_create_v2' in u or '/rpc/ride_car_class_request_cancel_v2' in u:
            if s.server=='legacy':
                s.rpc.append(('v2-missing',None,404)); return route.fulfill(status=404,content_type='application/json',headers=H,body=json.dumps({"code":"PGRST202","message":"Could not find the function public.ride_car_class_request_create_v2 in the schema cache"}))
            b=json.loads(route.request.post_data or '{}'); vid=s.cars.get(sub); kind='create' if 'create_v2' in u else 'cancel'
            mode=s.create_mode if kind=='create' else s.cancel_mode
            def cur_row():
                r=[x for x in s.rows if x['owner_id']==sub and x['vehicle_id']==vid and x['status']=='pending']; return r[0] if r else None
            def latest():
                r=sorted([x for x in s.rows if x['owner_id']==sub and x['vehicle_id']==vid],key=lambda x:x['created_at'],reverse=True); return dict(r[0]) if r else None
            def exec_():
                key=(sub,b['p_op'])
                if key in s.ops:
                    rc=s.ops[key]; return {"state":rc['state'],"replayed":True,"why":rc.get('why'),"request_id":rc.get('request_id'),"rev":rc.get('rev'),"current":latest()}
                if s.race: s.race(); s.race=None
                why=None; cur=cur_row()
                if vid!=b['p_vehicle']: why='vehicle_changed'
                elif b['p_expected_request'] is None:
                    if cur: why='request_appeared'
                elif (not cur) or cur['id']!=b['p_expected_request'] or cur['rev']!=b['p_expected_rev']: why='request_changed'
                if why:
                    s.ops[key]={'state':'conflict','why':why,'kind':kind}; return {"state":"conflict","replayed":False,"why":why,"current":latest()}
                if kind=='create':
                    rs=' '.join(b['p_reason'].split())
                    if cur: cur.update(to_class=b['p_to'],to_luxury=b['p_luxury'],reason=rs,rev=cur['rev']+1); rid=cur['id']; rv=cur['rev']
                    else: r=s.row(sub,vid,b['p_to'],rs,bool(b.get('p_luxury'))); rid=r['id']; rv=r['rev']
                else:
                    rid=cur['id'] if cur else None; rv=cur['rev'] if cur else None
                    if cur: cur['status']='cancelled'
                s.ops[key]={'state':'applied','request_id':rid,'rev':rv,'kind':kind}
                return {"state":"applied","replayed":False,"request_id":rid,"rev":rv,"current":latest()}
            if mode=='pg': s.rpc.append((kind+'-v2',b,400)); return route.fulfill(status=400,content_type='application/json',headers=H,body=json.dumps({"code":"P0001","message":"no"}))
            if mode=='lose_nocommit': s.rpc.append((kind+'-v2',b,503)); return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
            out=exec_(); s.rpc.append((kind+'-v2',b,200 if mode!='lose_commit' else 503))
            if s.after: s.after(); s.after=None
            if mode=='lose_commit': return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
            return js(out)
        if '/rest/v1/ride_car_class_request_ops' in u and m=='GET':
            if s.server=='legacy': return route.fulfill(status=404,content_type='application/json',headers=H,body=json.dumps({"code":"PGRST205","message":"Could not find the table 'public.ride_car_class_request_ops' in the schema cache"}))
            if s.ops_fail>0:
                s.ops_fail-=1; return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
            opid=q.get('op_id','').replace('eq.','')
            rc=s.ops.get((sub,opid)); s.reads.append((sub,'ops',opid))
            return ret([{"op_id":opid,"kind":rc.get('kind'),"state":rc['state'],"why":rc.get('why'),"request_id":rc.get('request_id'),"request_rev":rc.get('rev')}] if rc else [])
        if '/rpc/ride_car_class_request_create' in u:
            b=json.loads(route.request.post_data or '{}'); vid=s.cars.get(sub)
            mode=s.create_mode
            def commit():
                if s.race: s.race(); s.race=None
                cur=[x for x in s.rows if x['owner_id']==sub and x['vehicle_id']==vid and x['status']=='pending']
                rs=b['p_reason'].strip()
                if cur: cur[0].update(to_class=b['p_to'],to_luxury=b.get('p_luxury'),reason=rs,rev=cur[0]['rev']+1)
                else: s.row(sub,vid,b['p_to'],rs,bool(b.get('p_luxury')))
            if mode=='ok': commit(); s.rpc.append(('create',b,200)); return js(None)
            if mode=='pg': s.rpc.append(('create',b,400)); return route.fulfill(status=400,content_type='application/json',headers=H,body=json.dumps({"code":"P0001","message":"no"}))
            if mode=='lose_commit': commit()
            if mode=='lose_commit' and s.after: s.after(); s.after=None
            s.rpc.append(('create',b,503)); return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
        if '/rpc/ride_car_class_request_cancel' in u:
            vid=s.cars.get(sub)
            def cc():
                for x in s.rows:
                    if x['owner_id']==sub and x['vehicle_id']==vid and x['status']=='pending': x['status']='cancelled'
            if s.cancel_mode=='ok': cc(); s.rpc.append(('cancel',None,200)); return js(None)
            if s.cancel_mode=='lose_commit': cc()
            s.rpc.append(('cancel',None,503)); return route.fulfill(status=503,content_type='application/json',headers=H,body=json.dumps({"message":"down"}))
        if 'my_onboarding_status' in u: return js([{"is_required":False,"is_complete":True}])
        if '/rest/v1/rpc/' in u: return js(None)
        if '/rest/v1/profiles' in u:
            o={"id":sub,"full_name":"Driver","onboarding_complete":True,"onboarded":True,"signup_app":"onesocial"}
            return js(o if one else [o])
        if '/rest/v1/' in u: return ret([])
        return js({})
    def release(s):
        while s.held: s.held.pop(0)()
        s.pg.wait_for_timeout(500)
    def switch(s,S):
        s.pg.evaluate("([k,v,ev])=>{localStorage.setItem(k,v);const bc=new BroadcastChannel(k);bc.postMessage({event:ev,session:JSON.parse(v)});}",[KEY,json.dumps(S),'SIGNED_IN'])
        s.pg.wait_for_timeout(800)
    def other_edit(s,reason,uid=UA,vid=None):
        vid=vid or s.cars[uid]
        for x in s.rows:
            if x['owner_id']==uid and x['vehicle_id']==vid and x['status']=='pending': x.update(reason=reason,rev=x['rev']+1); return x
    def calls(s,sub='create'): return [r for r in s.rpc if r[0].startswith(sub)]
    def reload(s): s.pg.reload(); s.pg.wait_for_timeout(4500)
    def sec(s): return s.pg.locator('[data-ow="ride-car-class-request"]')
    def txt(s):
        l=s.sec(); return l.first.inner_text() if l.count() else ''
    def why(s): return s.pg.locator('#ride-req-why')
    def draft(s): return s.pg.evaluate("sessionStorage.getItem('ow-ride-car-req-draft')")
    def marker(s): return s.pg.evaluate("sessionStorage.getItem('ow-ride-car-req-pend')")
    def btn(s,name): return s.pg.locator('[data-ow="ride-car-class-request"] button',has_text=re.compile(name))
