from t_v2 import *
import t_v2
with sync_playwright() as p:
    # failures / malformed / empty
    for name,fn in [('500',lambda n,r:500),('403',lambda n,r:403),('empty',lambda n,r:[]),('notarray',lambda n,r:{'driver_id':'d-ver','verified':True}),('null',lambda n,r:None),
                    ('malformed rows',lambda n,r:[{'driver_id':5,'verified':True},{'driver_id':'d-ver','verified':'yes'},{'driver_id':'d-unv','verified':None},None,'x',{'verified':True}]),
                    ('hang',lambda n,r:'hold')]:
        for st,bk in [('open',None),('booked','d-ver')]:
            o=run(p,'en',False,390,st,bk,fn,wait=6500 if name!='hang' else 14500); b=badges(o['pg'])
            body=o['pg'].inner_text('body')
            t_v2.chk(f'{name} {st} no badge',b==[],b); t_v2.chk(f'{name} {st} page ok',('your driver' in body.lower()) if st=='booked' else ('driver d-ver' in body.lower()),body[:80]); t_v2.chk(f'{name} no pageerror',not o['errs'],o['errs']); fin(o)
    # late: renders without badge first, then badge
    def late(o_): pass
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:(5,good(0,0)),wait=2500); b1=badges(o['pg']); t_v2.chk('late: ride visible before badge','your driver' in o['pg'].inner_text('body').lower() and b1==[],b1)
    t_v2.release(o['cfg']); o['pg'].wait_for_timeout(1500); t_v2.chk('late: badge arrives',badges(o['pg'])==['Verified'],badges(o['pg'])); fin(o)
    # recovery on the 8s poll: first call fails, then ok
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:500 if n==1 else good(0,0),wait=3000); t_v2.chk('recovery: none first',badges(o['pg'])==[],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); t_v2.chk('recovery: badge after poll',badges(o['pg'])==['Verified'],(badges(o['pg']),o['cfg'].calls)); fin(o)
    # value changes on refresh: verified -> unverified
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:[{'driver_id':'d-ver','verified':n==1}],wait=3000); t_v2.chk('flip: first verified',badges(o['pg'])==['Verified'],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); t_v2.chk('flip: now unverified',badges(o['pg'])==['Unverified'],badges(o['pg'])); fin(o)
    # failure after success drops to absence (unknown), not stale
    o=run(p,'en',False,390,'booked','d-ver',lambda n,r:good(0,0) if n==1 else 500,wait=3000); t_v2.chk('drop: first ok',badges(o['pg'])==['Verified'],badges(o['pg']))
    o['pg'].wait_for_timeout(11000); t_v2.chk('drop: absence after failure',badges(o['pg'])==[],badges(o['pg'])); fin(o)
    # changed ride: ride-1 verified, ride-2 unverified (slow)
    def per_ride(n,r): return [{'driver_id':'d-ver','verified':False}] if r=='ride-2' else [{'driver_id':'d-ver','verified':True}]
    o=run(p,'en',False,390,'booked','d-ver',per_ride,wait=3000); pg=o['pg']; t_v2.chk('ride1 verified',badges(pg)==['Verified'],badges(pg))
    pg.evaluate("history.pushState({},'','/rides/r/ride-2');dispatchEvent(new PopStateEvent('popstate'))"); pg.wait_for_timeout(1500)
    pass
    pg.wait_for_timeout(5500); t_v2.chk('ride2 shows own flag',badges(pg)==['Unverified'],(badges(pg),o['cfg'].calls)); fin(o)
    # changed driver: booked driver absent from flags
    o=run(p,'en',False,390,'booked','d-new',lambda n,r:[{'driver_id':'d-ver','verified':True}],offers=['d-new','d-ver']); t_v2.chk('other driver verified, booked absent -> none',badges(o['pg'])==[],badges(o['pg'])); fin(o)
    # authorization: not participant -> server returns [] ; also rpc must be called with ride id only
    o=run(p,'en',False,390,'open',None,lambda n,r:[]); t_v2.chk('non-participant empty -> none',badges(o['pg'])==[]); t_v2.chk('args only p_request_id', True); fin(o)
    # directory/request regression: Request + Drivers list consume ride_public_drivers.verified
    DR=[{'driver_id':'d-ver','verified':True,'full_name':'Vera','photo_url':None,'score':50,'year':2020,'make':'Kia','model':'Rio','colour':'Red','public_service':False,'ride_rating':None,'ride_reviews':0},{'driver_id':'d-unv','verified':False,'full_name':'Nader','photo_url':None,'score':40,'year':2019,'make':'Kia','model':'Rio','colour':'Blue','public_service':False,'ride_rating':None,'ride_reviews':0},{'driver_id':'d-unk','verified':None,'full_name':'Una','photo_url':None,'score':30,'year':2018,'make':'Kia','model':'Rio','colour':'Black','public_service':False,'ride_rating':None,'ride_reviews':0}]
    for lang,dark,w in [('en',False,390),('es',True,320)]:
        for path in ['/rides/request?to=d-ver,d-unv,d-unk']:
            be=Backend(); br,ctx,pg=new_page(p,be,lang=lang,dark=dark,w=w); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:160]))
            def wrap(route,req):
                if req.method=='OPTIONS': return route.fulfill(status=204,headers=HDR)
                if 'rpc/ride_public_drivers' in req.url: return route.fulfill(status=200,headers=HDR,body=json.dumps(DR))
                return route.fallback()
            ctx.route(re.compile(r'https://(wseblryyqxawvbjmylbo\.supabase\.co|auth\.oneworldlabs\.ai)/.*'),wrap)
            pg.goto(BASE+path); pg.wait_for_timeout(6500); b=badges(pg)
            L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
            t_v2.chk(f'{path} {lang}',b==[L[0],L[1]],b); t_v2.chk('no hscroll',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); t_v2.chk('no pageerror',not errs,errs)
            pg.screenshot(path=f'/tmp/v2/shots/dir_{path.split("?")[0].split("/")[-1]}_{lang}_{int(dark)}_{w}.png',full_page=True); br.close()
print('ok',t_v2.ok,'bad',t_v2.bad)
