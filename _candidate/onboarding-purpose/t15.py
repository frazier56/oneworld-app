from h import *
import json,time,re,threading,sys
res=[]
def chk(n,c): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,flush=True)
def pre(step,sel=None,away=0):
    return "if(!localStorage.getItem('ow-setup:%s'))localStorage.setItem('ow-setup:%s',%s);"%(UID,UID,json.dumps(json.dumps({'step':step,'sel':sel or [],'away':away,'ts':int(time.time()*1000)})))
DONE={'is_required':True,'is_complete':True,'full_name':'Fraser Lee'}
FILES=['/tmp/onbwork/m0.jpg','/tmp/onbwork/m1.jpg','/tmp/onbwork/m2.jpg']
CORS={'access-control-allow-origin':'*','access-control-expose-headers':'*'}
def L(lang): return lambda en,es: en if lang=='en' else es


def extra(lang,mode):
    T=L(lang)
    def f(pg,st,errs):
        def comp(route):
            if route.request.method=='OPTIONS': return route.fallback()
            st.setdefault('comp',[]).append(route.request.post_data or '')
            try: b=json.loads(route.request.post_data or '{}')
            except Exception: b={}
            st['status'].update({'is_complete':True,'full_name':b.get('p_full_name') or '','location':b.get('p_location','')})
            route.fulfill(status=200,content_type='application/json',headers=CORS,body='null')
        pg.route('**/rpc/complete_my_onboarding**',comp)
        if mode=='fail':
            def prof(route):
                if route.request.method=='PATCH': return route.fulfill(status=503,content_type='application/json',headers=CORS,body=json.dumps({'message':'down'}))
                return route.fallback()
            pg.route('**/rest/v1/profiles**',prof)
        pg.goto(BASE+'/join'); pg.wait_for_timeout(5500)
        pg.locator('input:not([type=checkbox])').first.fill('Medellín')
        pg.locator('input[type=checkbox]').first.check()
        pg.locator('button.btn-primary').first.click(); pg.wait_for_timeout(2500)
        pg.locator('[data-ow="intent-cat-rides"]').click(); pg.wait_for_timeout(300)
        pg.locator('[data-ow="intent-drive"]').click(); pg.wait_for_timeout(400)
        if mode!='same':
            pg.reload(); pg.wait_for_timeout(5500)
        if mode=='same': pg.locator('[data-ow="intent-back"]').first.click(); pg.wait_for_timeout(600)
        pg.locator('[data-ow="intent-exit"]').first.click(); pg.wait_for_timeout(2000)
        if mode in('edit','fail'):
            pg.locator('input:not([type=checkbox])').first.fill('Bogotá')
        pg.locator('button.btn-primary').first.click(); pg.wait_for_timeout(2500)
        comps=st.get('comp',[])
        wel=[r for r in st['reqs'] if r[0]=='POST' and 'welcome-email' in r[1]]
        pat=[r for r in st['reqs'] if r[0]=='PATCH' and 'profiles' in r[1] and 'location' in r[2]]
        chk(f'{lang} {mode} D1 completion once ({len(comps)}), welcome once ({len(wel)})',len(comps)==1 and len(wel)==1)
        if mode=='same': chk(f'{lang} {mode} D2 no profile write when nothing changed ({len(pat)})',len(pat)==0)
        if mode=='edit':
            chk(f'{lang} {mode} D2 changed city saved once ({len(pat)})',len(pat)==1 and 'Bogot' in pat[0][2])
            chk(f'{lang} {mode} D3 moved on to Purpose',pg.locator('[data-ow="intent-cats"],[data-ow="intent-summary"],[data-ow="intent-sub"]').count()>=1)
        if mode=='fail':
            chk(f'{lang} {mode} D2 save failure shown, stays on Location',pg.locator('[role=alert]').count()>=1 and pg.locator('input[type=checkbox]').count()==1)
        sel=pg.evaluate("(()=>{try{return JSON.parse(localStorage.getItem('ow-setup:%s')).sel}catch(e){return null}})()"%UID)
        chk(f'{lang} {mode} D4 Purpose selection kept {sel}',sel==['drive'])
    return f
for lang in ('en','es'):
    for mode in ('same','edit','fail'):
        run(extra(lang,mode),lang=lang,dark=(lang=='es'),status={'is_required':True,'is_complete':False,'full_name':'Fraser Lee','phone':'+17705521868','location':''})
print('TOTAL',sum(res),'/',len(res))
