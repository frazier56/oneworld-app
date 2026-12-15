import json,base64,time,sys
from playwright.sync_api import sync_playwright
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
UID='11111111-1111-4111-8111-111111111111'
now=int(time.time())
jwt=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':UID,'aud':'authenticated','role':'authenticated','email':'lee+1001@example.com','exp':now+86400*30,'iat':now})+'.sig'
user={'id':UID,'aud':'authenticated','role':'authenticated','email':'lee+1001@example.com','app_metadata':{'provider':'email'},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
sess={'access_token':jwt,'refresh_token':'r','expires_in':2592000,'expires_at':now+2592000,'token_type':'bearer','user':user}
BASE='http://127.0.0.1:8811'
def make(st):
    reqs=st['reqs']
    def h(route):
        r=route.request; url=r.url; path=url.split('//',1)[1].split('/',1)[1]
        
        try: body=r.post_data or ''
        except Exception: body='<binary>'
        if 'storage/v1/object' in path and r.method=='POST': st.setdefault('uploads',[]).append(r.post_data_buffer)
        reqs.append((r.method,path[:90],body[:2500]))
        single='vnd.pgrst.object' in (r.headers.get('accept') or '')
        H={'access-control-allow-origin':'*','access-control-expose-headers':'*'}
        def ok(v,code=200): route.fulfill(status=code,content_type='application/json',headers=H,body=json.dumps(v))
        if r.method=='OPTIONS': return route.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'})
        if 'rpc/my_onboarding_status' in path: return ok([st['status']])
        if 'auth/v1/user' in path: return ok(user)
        if 'rpc/claim_product' in path:
            st['claim']=st.get('claim',0)+1
            if st.get('fail_claim'): return ok({'message':'boom'},503)
            return ok(None)
        if 'rpc/set_primary_product' in path:
            return ok(None)
        if 'rpc/complete_my_onboarding' in path: return ok(None)
        if '/profiles' in path:
            if r.method=='GET': return ok({'identity_kinds':st.get('ik',{}),'id':UID} if single else [{'identity_kinds':st.get('ik',{}),'id':UID}])
            return ok([{'id':UID}])
        if 'storage/v1/object' in path and r.method=='POST' and st.get('fail_upload'): return ok({'message':'down'},503)
        if 'media_posts' in path and r.method in('POST','GET'): return ok({'id':'p1'} if single else [{'id':'p1'}])
        if 'rpc/' in path: return ok([])
        if r.method in('POST','PATCH'): return ok({})
        return ok(None if single else [])
    return h
def run(fn,lang='en',dark=False,status=None,pre='',vp=(390,844),touch=False):
    st={'reqs':[],'status':status or {'is_required':True,'is_complete':False,'full_name':'Fraser Lee','phone':'+17705521868','location':''}}
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--disable-dev-shm-usage","--disable-gpu","--no-zygote"])
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=1,has_touch=touch,is_mobile=touch,color_scheme='dark' if dark else 'light',locale='es-CO' if lang=='es' else 'en-US')
        th='dark' if dark else 'light'
        ctx.add_init_script("localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1');localStorage.setItem('ow-lang','%s');localStorage.setItem('sb-wseblryyqxawvbjmylbo-auth-token',%s);%s"%(th,lang,json.dumps(json.dumps(sess)),pre))
        h=make(st); ctx.route('**/*supabase.co/**',h); ctx.route('**/auth.oneworldlabs.ai/**',h)
        pg=ctx.new_page(); pg.set_default_timeout(120000); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        try: fn(pg,st,errs)
        finally: b.close()
    return st,errs
