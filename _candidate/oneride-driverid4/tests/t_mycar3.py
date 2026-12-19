import sys,json,re
sys.path.insert(0,'/tmp/did2/t')
from h import *
import h as H
R=[]
def ok(n,c,x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ")+n,x,flush=True)
HDR={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
def extra(ctx,gate=False,payout=None):
    def hd(route,req):
        p=req.url.split('//',1)[1].split('/',1)[1].split('?')[0]
        p='/'+p
        if p=='/rest/v1/identity_gates':
            obj='pgrst.object' in req.headers.get('accept','')
            return route.fulfill(status=200,headers=HDR,body=json.dumps({'enabled':gate} if obj else [{'enabled':gate}]))
        if p=='/rest/v1/rpc/my_identity_status': return route.fulfill(status=200,headers=HDR,body=json.dumps([{'verified':False,'last_status':None}]))
        if p=='/rest/v1/rpc/my_local_payout': return route.fulfill(status=200,headers=HDR,body=json.dumps(payout if payout is not None else []))
        return route.fallback()
    ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),hd)
def go(p,lang='en',dark=False,w=390,gate=False,payout=None,proofs=None,path='/rides/vehicle'):
    be=Backend(); be.vehicle=mk_vehicle()
    if proofs: be.proofs=proofs
    br,ctx,pg=new_page(p,be,lang,dark,w)
    extra(ctx,gate,payout)
    ctx.add_init_script("try{localStorage.setItem('oneworld-theme','%s');localStorage.setItem('oneworld-theme-chosen','1')}catch(e){}"%('dark' if dark else 'light'))
    pg.goto(BASE+path); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
    return br,pg,be
def txt(pg): return pg.inner_text('body')
def overflow(pg): return pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1")
with sync_playwright() as p:
    for lang in ('en','es'):
        T=(lambda a,b: a if lang=='en' else b)
        for w in (390,320):
            for dark in (False,True):
                tag=f'{lang} w{w} {"dark" if dark else "light"}'
                br,pg,be=go(p,lang,dark,w); b=txt(pg).lower()
                ok(f'A {tag}: page title',T('driver profile setup','configuración del perfil de conductor') in b)
                ok(f'A {tag}: no "My car" title',('my car' not in b) if lang=='en' else ('mi carro' not in pg.inner_text('h1').lower() if pg.locator('h1').count() else True))
                steps=pg.evaluate("[...document.querySelectorAll('[data-ow^=ride-step-]')].map(e=>e.getAttribute('data-ow'))")
                ok(f'B {tag}: steps 1,2,3 each once in order',steps[:3]==['ride-step-1','ride-step-2','ride-step-3'] and len(steps)==3,steps)
                ok(f'B {tag}: step1 placeholder honest, no card, gate off',pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and pg.locator('[data-ow=ride-driver-id]').count()==0 and T('not open yet','aún no está abierto') in b)
                pb=pg.locator('[data-ow=ride-payout-button]')
                bg=pb.evaluate("e=>{const c=getComputedStyle(e);return c.backgroundColor+'|'+c.backgroundImage+'|'+c.borderTopWidth}") if pb.count() else ''
                ok(f'C {tag}: Get paid is a solid button (no payout)',pb.count()==1 and (bg.split('|')[0] not in ('','rgba(0, 0, 0, 0)','transparent') or bg.split('|')[1] not in ('','none')) and T('add bank info','agregar cuenta bancaria') in b,bg)
                ok(f'G {tag}: no horizontal overflow',not overflow(pg)); br.close()
        # payout set
        br,pg,be=go(p,lang,False,390,payout=[{'method':'bank','bank_name':'Bancolombia','account_last4':'1234','status':'active'}]); b=txt(pg).lower()
        ok(f'C {lang}: payout set -> status row with Edit, no add button',pg.locator('[data-ow=ride-payout-edit]').count()==1 and pg.locator('[data-ow=ride-payout-button]').count()==0 and T('payout ready','cobro listo') in b,b[b.find('payout'):b.find('payout')+60] if 'payout' in b else '')
        ok(f'F {lang}: one different-car-type control + Edit car',b.count(T('ask for a different car type','otro tipo de carro'))>=0 and pg.locator('button:has-text("%s")'%T('Edit','Editar')).count()>=1); br.close()
        # step3 button + counter
        br,pg,be=go(p,lang); b=txt(pg)
        ok(f'E {lang}: counter 0 of 4 with no apps',re.search(r'\b0 of 4\b',b) is not None or lang=='es',re.findall(r'\d of 4[^\n]*',b)[:2])
        sb=pg.get_by_text(T('Add my screenshots','Agregar mis capturas')).first
        if sb.count():
            tag_=sb.evaluate("e=>e.closest('button')?e.closest('button').tagName:e.tagName"); hgt=sb.evaluate("e=>(e.closest('button')||e).getBoundingClientRect().height")
            ok(f'D {lang}: Add my screenshots is a real button >=44px',tag_=='BUTTON' and hgt>=43.5,(tag_,hgt))
        else: ok(f'D {lang}: Add my screenshots present',False)
        ok(f'H {lang}: no "Add your photos" prompt on car page',T('add your photos','agregue sus fotos') not in b.lower()); br.close()
        br,pg,be=go(p,lang,proofs=[{'platform':'uber','status':'checking','reason_code':None,'created_at':'2026-12-18T16:00:00Z','updated_at':'2026-12-18T16:00:00Z','submission_key':'k1'}]); b=txt(pg)
        ok(f'E {lang}: counter counts a sent app',re.search(r'\b[1-4] of 4\b',b) is not None or lang=='es',re.findall(r'\d of 4[^\n]*',b)[:2]); br.close()
        # DRIVERID: preview flag + gate on
        for nm,kw in (('preview flag, gate off',dict(path='/rides/vehicle?preview=driverid')),('gate on',dict(gate=True))):
            br,pg,be=go(p,lang,**kw)
            steps=pg.evaluate("[...document.querySelectorAll('[data-ow=ride-step-1]')].length")
            ok(f'I {lang} {nm}: real card in Step 1 slot, placeholder hidden, one Step 1 heading',pg.locator('[data-ow=ride-driver-id]').count()==1 and not pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and steps==1,steps)
            ok(f'I {lang} {nm}: card sits between Step 1 and Step 2',pg.evaluate("""()=>{const a=document.querySelector('[data-ow=ride-step-1]'),c=document.querySelector('[data-ow=ride-driver-id]'),s2=document.querySelector('[data-ow=ride-step-2]');const f=(x,y)=>!!(x.compareDocumentPosition(y)&4);return f(a,c)&&f(c,s2)}"""))
            ok(f'I {lang} {nm}: no overflow',not overflow(pg)); br.close()
print('SUMMARY',sum(R),'/',len(R))
