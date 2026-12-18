from common import *
with sync_playwright() as p:
    # ---- Block 1: held draft read after reload; car-only confirmed empty
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be)
    ctx.add_init_script(HOLD); ctx.add_init_script("window.__hold = sessionStorage.getItem('cf_hold')==='1'")
    load(pg); add_app(pg,'uber'); add_car(pg)
    ok('B1 send enabled once staged', pg.locator('[data-ow=ride-apply-send]').is_enabled())
    pg.evaluate("sessionStorage.setItem('cf_hold','1')")
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(2500)
    if pg.locator('[data-ow=ride-apply-send]').count():
        ok('B1 held read: send disabled', pg.locator('[data-ow=ride-apply-send]').is_disabled())
        ok('B1 held read: says checking', 'Checking your saved screenshots' in pg.inner_text('[data-ow=ride-apply]'), pg.inner_text('[data-ow=ride-apply]')[:150].replace('\n','|'))
        pg.evaluate("()=>document.querySelector('[data-ow=ride-apply-send]').click()"); pg.wait_for_timeout(500)
    else: print('no apply card while held (car done?)')
    ok('B1 held read: nothing submitted', be.count('fn:ride-vehicle-check')==0 or getattr(be,'submits',0)==0)
    pg.wait_for_timeout(8500)
    t=pg.inner_text('[data-ow=ride-apply]') if pg.locator('[data-ow=ride-apply]').count() else ''
    ok('B1 timeout: unavailable message+retry', 'could not read' in t and pg.locator('[data-ow=ride-apply-retry-read]').count()==1, t[:200].replace('\n','|'))
    ok('B1 timeout: still disabled', pg.locator('[data-ow=ride-apply-send]').is_disabled())
    pg.evaluate("window.__release()"); pg.wait_for_timeout(2500)
    t=pg.inner_text('[data-ow=ride-apply]')
    ok('B1 release: apps back (1 of 4) and enabled', '1 of 4 added' in t and pg.locator('[data-ow=ride-apply-send]').is_enabled(), t[:200].replace('\n','|'))
    pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(4000)
    ok('B1 send includes app and car', be.count('fn:ride-platform-verify')==1 and getattr(be,'submits',0)==1, (be.count('fn:ride-platform-verify'),getattr(be,'submits',0)))
    br.close()
    # failed read -> car-only explicit
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be)
    ctx.add_init_script("indexedDB.open=function(){throw new Error('blocked')}")
    load(pg); add_car(pg)
    t=pg.inner_text('[data-ow=ride-apply]')
    ok('B1 unavailable storage: send disabled, explains', pg.locator('[data-ow=ride-apply-send]').is_disabled() and 'could not read' in t, t[:160].replace('\n','|'))
    pg.click('[data-ow=ride-apply-car-only]'); pg.wait_for_timeout(300)
    ok('B1 explicit car-only enables send', pg.locator('[data-ow=ride-apply-send]').is_enabled())
    pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(3500)
    ok('B1 car-only sent, no apps', getattr(be,'submits',0)==1 and be.count('fn:ride-platform-verify')==0, status(pg))
    br.close()
    # confirmed empty set: car-only ok
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be); load(pg); add_car(pg)
    ok('B1 confirmed empty app set: send enabled (car only)', pg.locator('[data-ow=ride-apply-send]').is_enabled())
    pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(3000)
    ok('B1 confirmed empty: car sent', getattr(be,'submits',0)==1, status(pg)); br.close()
    # ---- Block 2: outcomes
    def scen(name,vmode=None,vstatus=None,apps=('uber',),exp=None,not_exp=None,failafter=None,draftkept=None,expcalls=None):
        be=Backend(); be.vehicle=mk_vehicle(); be.vmode=vmode or {}; be.vstatus=vstatus or {}
        br,ctx,pg=new_page(p,be); load(pg)
        for i,k in enumerate(apps): add_app(pg,k,i)
        add_car(pg)
        pg.click('[data-ow=ride-apply-send]'); waitst(pg)
        st=status(pg)
        ok('B2 '+name+' text', all(x in st for x in (exp or [])) and not any(x in st for x in (not_exp or [])), repr(st[:230]))
        return be,br,ctx,pg
    be,br,ctx,pg=scen('rejected',vstatus={'uber':'rejected'},exp=['Not approved: Uber'],not_exp=['Uber) are being reviewed','Nothing was sent']); br.close()
    be,br,ctx,pg=scen('unsupported',vstatus={'uber':'unsupported'},exp=['Not approved: Uber'],not_exp=['Uber) are being reviewed']); br.close()
    be,br,ctx,pg=scen('accepted pending',exp=['Sent.','being reviewed']); br.close()
    be,br,ctx,pg=scen('verified',vstatus={'uber':'verified'},exp=['verified']); br.close()
    be,br,ctx,pg=scen('partial two-app',vstatus={'uber':'pending_review','didi':'rejected'},apps=('uber','didi'),exp=['Not approved: DiDi','Uber'],not_exp=['Nothing was sent']); br.close()
    be,br,ctx,pg=scen('lost reply healthy readback',vmode={'uber':'lost'},exp=['Sent.','being reviewed'],not_exp=['Nothing was sent','could not confirm']); br.close()
    be,br,ctx,pg=scen('lost reply failed readback',vmode={'uber':'lost_readfail'},exp=['could not confirm','Uber','may have'],not_exp=['Nothing was sent. Not']);
    ok('B2 uncertain: draft kept and car not sent', 'Added' in pg.inner_text('[data-ow=platform-uber]') and getattr(be,'submits',0)==0, pg.inner_text('[data-ow=platform-uber]')[:60])
    k1=be.keys[0]; be.fail.pop('GET:ride_platform_proofs',None)
    pg.click('[data-ow=ride-apply-send]'); waitst(pg)
    ok('B2 same-key retry', be.keys and all(k==k1 for k in be.keys), be.keys)
    ok('B2 retry converges (sent, car sent)', 'Sent' in status(pg) and getattr(be,'submits',0)==1, status(pg)[:150]); br.close()
    be,br,ctx,pg=scen('lost reply no commit',vmode={'uber':'lost_nocommit'},exp=['Nothing was sent','Uber']); br.close()
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); be.fail['fn:ride-platform-verify']=403
    load(pg); add_app(pg,'uber'); add_car(pg); pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(4000)
    ok('B2 403 not finished, draft kept', 'Not finished' in status(pg) and 'Added' in pg.inner_text('[data-ow=platform-uber]'), status(pg)[:120]); br.close()
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); be.fail['fn:ride-platform-verify']=503
    load(pg); add_app(pg,'uber'); add_car(pg); pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(4500)
    ok('B2 503 handled (nothing sent claim ok because readback healthy)', 'Uber' in status(pg), status(pg)[:140]); br.close()
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
    pg.evaluate("()=>{const b=document.querySelector('[data-ow=ride-apply-send]'); b.click(); b.click(); b.click();}"); pg.wait_for_timeout(4500)
    ok('B2 double tap once', getattr(be,'submits',0)==1 and be.count('fn:ride-platform-verify')==1, (getattr(be,'submits',0),be.count('fn:ride-platform-verify'))); 
    pg.reload(); pg.wait_for_timeout(3000)
    ok('B2 reload after send: no stale draft resurrected', 'Added' not in pg.inner_text('[data-ow=platform-uber]')); br.close()
print(sum(R),'/',len(R))
