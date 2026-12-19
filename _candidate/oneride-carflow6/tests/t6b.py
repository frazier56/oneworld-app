from common import *
FAULT="""(()=>{const rp=IDBObjectStore.prototype.put, rd=IDBObjectStore.prototype.delete;
IDBObjectStore.prototype.put=function(...a){ if(window.__failput) throw new DOMException('quota','QuotaExceededError'); return rp.apply(this,a)};
IDBObjectStore.prototype.delete=function(...a){ if(window.__faildel) throw new DOMException('fail','UnknownError'); return rd.apply(this,a)}})()"""
def alertt(pg,sel): return pg.inner_text(sel) if pg.locator(sel).count() else ''
with sync_playwright() as p:
    # ===== Block 1: grouped outcomes
    try:
        def scen(name,lang='en',vmode=None,vstatus=None,apps=('uber',),carfail=False,exp=(),notexp=(),dark=False,w=390):
            be=Backend(); be.vehicle=mk_vehicle(); be.vmode=vmode or {}; be.vstatus=vstatus or {}
            br,ctx,pg=new_page(p,be,lang,dark,w); load(pg)
            for i,k in enumerate(apps): add_app(pg,k,i)
            add_car(pg)
            if carfail: be.fail['fn:ride-vehicle-check']=503
            pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
            st=status(pg)
            ok('B1 '+name+' '+lang, all(x in st for x in exp) and not any(x in st for x in notexp), repr(st[:300]))
            ovf=pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth+1")
            ok('B1 '+name+' '+lang+' no horizontal overflow', ovf)
            return be,br,ctx,pg
        be,br,ctx,pg=scen('verified+pending',vstatus={'uber':'verified','didi':'pending_review'},apps=('uber','didi'),exp=['Verified: Uber','In review: DiDi'],notexp=['Uber) are being reviewed','Uber, DiDi']); br.close()
        be,br,ctx,pg=scen('verified+pending',lang='es',vstatus={'uber':'verified','didi':'pending_review'},apps=('uber','didi'),exp=['Verificadas: Uber','En revisión: DiDi'],dark=True,w=320); br.close()
        be,br,ctx,pg=scen('rejected+car503',vstatus={'uber':'rejected'},carfail=True,exp=['Not approved: Uber','Car photos: did not go through'],notexp=['Nothing was sent']); br.close()
        be,br,ctx,pg=scen('rejected+car503',lang='es',vstatus={'uber':'rejected'},carfail=True,exp=['No aprobado: Uber','Fotos del carro: no se enviaron'],w=320); br.close()
        be,br,ctx,pg=scen('verified+car503',vstatus={'uber':'verified'},carfail=True,exp=['Verified: Uber','Car photos: did not go through'],notexp=['In review']); br.close()
        be,br,ctx,pg=scen('pending+rejected+verified',vstatus={'uber':'verified','didi':'pending_review','rappi':'rejected'},apps=('uber','didi','rappi'),exp=['Verified: Uber','In review: DiDi','Not approved: Rappi'],notexp=['Uber, DiDi']); br.close()
        be,br,ctx,pg=scen('unrecognized row after lost reply',vmode={'uber':'lost'},vstatus={'uber':'weird_state'},exp=['could not confirm Uber'],notexp=['Sent.']);
        ok('B1 unrecognized row keeps the draft', pg.locator('[data-ow=proof-added-uber]').count()==1, alertt(pg,'[data-ow=proof-err-uber]')[:80]); br.close()
        be,br,ctx,pg=scen('unrecognized row after lost reply',lang='es',vmode={'uber':'lost'},vstatus={'uber':'weird_state'},exp=['No pudimos confirmar que Uber'],notexp=['Enviado.']); br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 2: idempotency across reload / second tab
    try:
        be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost_readfail'}; be.vstatus={'uber':'rejected'}
        br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        ok('B2 first attempt unknown', 'could not confirm' in status(pg), status(pg)[:120])
        k1=be.keys[:]; del be.fail['GET:ride_platform_proofs']
        pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-apply]',timeout=20000); pg.wait_for_timeout(2500)
        ok('B2 draft survived reload', pg.locator('[data-ow=ride-apply-send]').is_enabled(), status(pg)[:80])
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        ok('B2 reload retry reused the exact key', len(be.keys)>=2 and be.keys[-1]==k1[0], (k1,be.keys))
        ok('B2 one record, not two', len([x for x in be.proofs if x['platform']=='uber'])==1, len(be.proofs))
        br.close()
        be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost_readfail'}; be.vstatus={'uber':'rejected'}
        br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000); k1=be.keys[:]; del be.fail['GET:ride_platform_proofs']
        pg2=ctx.new_page(); pg2.on('pageerror',lambda e: print('PAGEERROR2',str(e)[:160]))
        pg2.goto(BASE+'/rides/vehicle'); pg2.wait_for_selector('[data-ow=ride-apply]',timeout=20000); pg2.wait_for_timeout(2500)
        ok('B2 second tab sees the saved draft', pg2.locator('[data-ow=ride-apply-send]').count()==1)
        pg2.click('[data-ow=ride-apply-send]'); waitst(pg2,60000)
        ok('B2 second tab reused the exact key', len(be.keys)>=2 and be.keys[-1]==k1[0], (k1,be.keys))
        br.close()
        # deliberate replacement gets a new key
        be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost_readfail'}; be.vstatus={'uber':'rejected'}
        br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000); k1=be.keys[:]; del be.fail['GET:ride_platform_proofs']; be.vmode={}
        pg.click('[data-ow=proof-change-uber]'); pg.set_input_files('[data-ow=proof-file-a-uber]','/tmp/cf6/t/img2.jpg'); pg.set_input_files('[data-ow=proof-file-r-uber]','/tmp/cf6/t/img3.jpg'); pg.click('[data-ow=proof-add-uber]'); pg.wait_for_timeout(600)
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        ok('B2 replaced files get a different key', len(be.keys)>=2 and be.keys[-1]!=k1[0], (k1,be.keys))
        br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 3: persistence errors
    try:
        for lang in ('en','es'):
            be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,w=320 if lang=='es' else 390)
            ctx.add_init_script(FAULT); load(pg)
            pg.evaluate("window.__failput=true"); add_app(pg,'uber'); pg.wait_for_timeout(700)
            sel='[data-ow=proof-persist-err-uber]'
            ok('B3 '+lang+' put fault shows notice', pg.locator(sel).count()==1 and pg.locator('[data-ow=proof-persist-retry-uber]').count()==1, alertt(pg,sel)[:90])
            ok('B3 '+lang+' notice no overflow', pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth+1"))
            pg.reload(); pg.wait_for_selector('[data-ow=ride-driver-extras]',timeout=20000); pg.wait_for_timeout(1500)
            ok('B3 '+lang+' reload: nothing was durably saved', pg.locator('[data-ow=proof-added-uber]').count()==0)
            pg.evaluate("window.__failput=true"); add_app(pg,'uber'); pg.wait_for_timeout(600)
            pg.evaluate("window.__failput=false"); pg.click('[data-ow=proof-persist-retry-uber]'); pg.wait_for_timeout(900)
            ok('B3 '+lang+' retry clears notice', pg.locator(sel).count()==0)
            pg.reload(); pg.wait_for_selector('[data-ow=ride-driver-extras]',timeout=20000); pg.wait_for_timeout(1500)
            ok('B3 '+lang+' retry made it durable (reload keeps it)', pg.locator('[data-ow=proof-added-uber]').count()==1)
            pg.evaluate("window.__faildel=true"); pg.click('[data-ow=proof-remove-uber]'); pg.wait_for_timeout(900)
            ok('B3 '+lang+' delete fault shows notice', pg.locator(sel).count()==1, alertt(pg,sel)[:90])
            pg.reload(); pg.wait_for_selector('[data-ow=ride-driver-extras]',timeout=20000); pg.wait_for_timeout(1500)
            ok('B3 '+lang+' delete fault: saved copy remains after reload', pg.locator('[data-ow=proof-added-uber]').count()==1)
            pg.evaluate("window.__faildel=true"); pg.click('[data-ow=proof-remove-uber]'); pg.wait_for_timeout(700)
            pg.evaluate("window.__faildel=false"); pg.click('[data-ow=proof-persist-retry-uber]'); pg.wait_for_timeout(900)
            ok('B3 '+lang+' delete retry clears notice', pg.locator(sel).count()==0)
            pg.reload(); pg.wait_for_selector('[data-ow=ride-driver-extras]',timeout=20000); pg.wait_for_timeout(1500)
            ok('B3 '+lang+' delete retry durable', pg.locator('[data-ow=proof-added-uber]').count()==0)
            br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 4: changed review plan (replace a car photo at equal count while apps are held)
    try:
        be=Backend(); be.vehicle=mk_vehicle(); be.vstatus={'uber':'verified'}
        br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
        be.holdset={'fn:ride-platform-verify'}
        pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(2500)
        ok('B4 apps call is held', len(getattr(be,'held',[]))==1)
        before=pg.evaluate("()=>JSON.parse(Object.entries(localStorage).find(([k])=>k.startsWith('ow-ride-car-photos-v1'))[1]).o.join(',')")
        pg.click('[data-ow=ride-car-outside] [data-testid=photo-menu-1]'); pg.wait_for_timeout(200)
        pg.get_by_text('Delete',exact=True).first.click(); pg.wait_for_timeout(500)
        pg.set_input_files('[data-ow=ride-car-outside] input[type=file]','/tmp/cf6/t/img3.jpg'); pg.wait_for_timeout(1800)
        after=pg.evaluate("()=>JSON.parse(Object.entries(localStorage).find(([k])=>k.startsWith('ow-ride-car-photos-v1'))[1]).o.join(',')")
        ok('B4 replacement at equal count (different identity)', before!=after and before.count(',')==after.count(','), (before[-60:],after[-60:]))
        release(be); waitst(pg,60000); pg.wait_for_timeout(1500)
        st=status(pg)
        ok('B4 changed car set is not sent without a new Send', getattr(be,'submits',0)==0, (getattr(be,'submits',0),st[:200]))
        ok('B4 says photos changed and reports the handled app', 'car photos changed' in st and 'Verified: Uber' in st, st[:260])
        br.close()
        # unchanged control: same flow, nothing replaced -> sends
        be=Backend(); be.vehicle=mk_vehicle(); be.vstatus={'uber':'verified'}
        br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg)
        be.holdset={'fn:ride-platform-verify'}
        pg.click('[data-ow=ride-apply-send]'); pg.wait_for_timeout(2500); release(be); waitst(pg,60000); pg.wait_for_timeout(1500)
        ok('B4 control: untouched set still sends the car', getattr(be,'submits',0)==1, status(pg)[:160]); br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 5: Home authority
    try:
        be=Backend(); be.vehicle=mk_vehicle()
        br,ctx,pg=new_page(p,be); pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=ride-mode-switch]',timeout=20000); pg.wait_for_timeout(2500)
        ok('B5 with a car: driver mode + presence', pg.locator('[data-ow=driver-presence-card]').count()==1 and 'Switch to riding' in pg.inner_text('[data-ow=ride-mode-switch]'))
        be.vehicle=None
        pg.evaluate("()=>{window.dispatchEvent(new Event('focus'))}"); pg.wait_for_timeout(2500)
        ok('B5 trusted read settled empty: rider default, no driver presence', pg.locator('[data-ow=driver-presence-card]').count()==0 and 'Switch to driving' in pg.inner_text('[data-ow=ride-mode-switch]'), pg.inner_text('[data-ow=ride-mode-switch]'))
        be.vehicle=mk_vehicle(); pg.evaluate("()=>{window.dispatchEvent(new Event('focus'))}"); pg.wait_for_timeout(2500)
        ok('B5 car back: driver again', pg.locator('[data-ow=driver-presence-card]').count()==1)
        br.close()
        be=Backend(); be.vehicle=None
        br,ctx,pg=new_page(p,be); pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=ride-mode-switch]',timeout=20000); pg.wait_for_timeout(2500)
        ok('B5 no car: rider default, no presence', pg.locator('[data-ow=driver-presence-card]').count()==0)
        pg.click('[data-ow=ride-mode-switch]'); pg.wait_for_timeout(800)
        ok('B5 explicit driver choice on empty car: Add my car, no presence', 'Add my car' in pg.inner_text('body') and pg.locator('[data-ow=driver-presence-card]').count()==0)
        br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 6: removal uncertainty
    try:
        def rem(name,lang,delmode,getfail,exp,notexp,after=None):
            be=Backend(); be.vehicle=mk_vehicle(); be.delmode=delmode
            br,ctx,pg=new_page(p,be,lang); pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(1200)
            pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.wait_for_timeout(300)
            if getfail: be.fail['GET:ride_vehicles']=503
            pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000 if getfail else 2500)
            body=pg.inner_text('body')
            ok('B6 '+name+' '+lang, all(x in body for x in exp) and not any(x in body for x in notexp), body.replace('\n','|')[:0] or [x for x in exp if x not in body]+[x for x in notexp if x in body])
            return be,br,ctx,pg
        be,br,ctx,pg=rem('committed but reply lost, read ok','en','lost',False,['Add your car'] if False else [],['Your car is still saved','could not remove'])
        ok('B6 lost reply + confirmed gone: finished (summary gone)', pg.locator('[data-ow=ride-car-summary]').count()==0); br.close()
        be,br,ctx,pg=rem('not committed, read ok','en','nocommit',False,['Your car is still saved'],['could not confirm'])
        ok('B6 present: Try again offered', 'Try again' in pg.inner_text('[data-ow=ride-remove-go]')); br.close()
        be,br,ctx,pg=rem('committed, reply lost, read fails','en','lost',True,['could not confirm whether your car was removed'],['Your car is still saved'])
        ok('B6 unknown: Check again (read-only), no Remove', pg.locator('[data-ow=ride-remove-check]').count()==1 and pg.locator('[data-ow=ride-remove-go]').count()==0)
        n_del=be.count('DELETE:ride_vehicles'); pg.click('[data-ow=ride-remove-check]'); pg.wait_for_timeout(14000)
        ok('B6 unknown: Check again with read still failing says unknown, no new delete', be.count('DELETE:ride_vehicles')==n_del and pg.locator('[data-ow=ride-remove-check]').count()==1)
        del be.fail['GET:ride_vehicles']; pg.click('[data-ow=ride-remove-check]'); pg.wait_for_timeout(2000)
        ok('B6 unknown -> confirmed gone: finishes, still no extra delete', pg.locator('[data-ow=ride-car-summary]').count()==0 and be.count('DELETE:ride_vehicles')==n_del); br.close()
        be,br,ctx,pg=rem('unknown es','es','lost',True,['No pudimos confirmar si su carro se quitó','Revisar de nuevo'],['sigue guardado']); br.close()
        be,br,ctx,pg=rem('not committed read fails then present','en','nocommit',True,['could not confirm whether'],[])
        be.vehicle=mk_vehicle(); del be.fail['GET:ride_vehicles']; pg.click('[data-ow=ride-remove-check]'); pg.wait_for_timeout(3000)
        ok('B6 unknown -> present: says still saved + Try again', 'Your car is still saved' in pg.inner_text('body') and pg.locator('[data-ow=ride-remove-go]').count()==1); br.close()

    except Exception as ex: print("BLOCKERR",str(ex)[:140])
    # ===== Block 7: midnight focus
    try:
        def cal(lang,kind):
            be=Backend(); be.vehicle=mk_vehicle()
            br,ctx,pg=new_page(p,be,lang,w=320 if lang=='es' else 390)
            pg.clock.install(time='2026-12-19T04:59:50Z')
            pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=presence-away]',timeout=20000); pg.wait_for_timeout(1500)
            pg.click('[data-ow=presence-away]'); pg.wait_for_selector('[data-ow=glass-date]'); pg.wait_for_timeout(300)
            if kind=='other': pg.focus('[data-ow=glass-date-close]')
            a0=pg.evaluate("()=>document.activeElement.getAttribute('data-day')||document.activeElement.getAttribute('data-ow')")
            pg.clock.run_for(20000); pg.wait_for_timeout(600)
            a1=pg.evaluate("()=>{const e=document.activeElement; return {day:e.getAttribute('data-day'),ow:e.getAttribute('data-ow'),tag:e.tagName,dis:e.disabled}}")
            return a0,a1,pg,br
        for lang in ('en','es'):
            a0,a1,pg,br=cal(lang,'day')
            ok('B7 '+lang+' focused day was disabled at midnight; focus moves to the replacement day', a0=='2026-12-18' and a1['day']=='2026-12-19' and not a1['dis'], (a0,a1)); br.close()
            a0,a1,pg,br=cal(lang,'other')
            ok('B7 '+lang+' focused Close stays focused', a1['ow']=='glass-date-close', (a0,a1)); br.close()
    except Exception as ex: print("BLOCKERR",str(ex)[:140])
print(sum(R),'/',len(R))
