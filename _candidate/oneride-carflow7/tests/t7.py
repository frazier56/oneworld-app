from common import *
FAULT="""(()=>{const rp=IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put=function(...a){ if(window.__failput) throw new DOMException('quota','QuotaExceededError'); return rp.apply(this,a)}})()"""
def txt(pg,sel): return pg.inner_text(sel) if pg.locator(sel).count() else ''
def open_remove(pg,lang): pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.wait_for_timeout(300)
def keep(pg,lang): pg.get_by_text('Conservar' if lang=='es' else 'Keep',exact=True).click(); pg.wait_for_timeout(400)
def vload(pg,be):
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(1500)
with sync_playwright() as p:
    # ===== Block 1: the attempt must be durably stored before any remote action
    for lang,w in (('en',390),('es',320)):
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,w=w); ctx.add_init_script(FAULT); load(pg)
        add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(500)
        pg.evaluate("window.__failput=true"); n0=be.count('fn:ride-platform-verify'); s0=be.count('storage:POST')
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        err=txt(pg,'[data-ow=proof-err-uber]')
        ok('B1 '+lang+' write fault: nothing uploaded or submitted', be.count('fn:ride-platform-verify')==n0 and be.count('storage:POST')==s0 and getattr(be,'submits',0)==0, (be.count('fn:ride-platform-verify'),be.count('storage:POST'),getattr(be,'submits',0)))
        ok('B1 '+lang+' write fault: says so, nothing sent', ('safely' in err or 'de forma segura' in err) and ('Nothing was sent' in err or 'No se envió nada' in err), err[:160])
        ok('B1 '+lang+' write fault: draft kept, retry local', pg.locator('[data-ow=proof-added-uber]').count()==1)
        pg.evaluate("window.__failput=false")
        if pg.locator('[data-ow=ride-apply-send]').is_enabled(): pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        ok('B1 '+lang+' storage healthy again: sends, ONE key', len(set(be.keys))==1 and len([x for x in be.proofs if x['platform']=='uber'])==1, (be.keys,len(be.proofs)))
        br.close()
    # fault + uncertain completion + reload must not create a second review
    be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost_readfail'}; be.vstatus={'uber':'rejected'}
    br,ctx,pg=new_page(p,be); ctx.add_init_script(FAULT); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(500)
    pg.evaluate("window.__failput=true"); pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    pg.evaluate("window.__failput=false"); be.fail.pop('GET:ride_platform_proofs',None)
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-apply]',timeout=20000); pg.wait_for_timeout(2500)
    if pg.locator('[data-ow=ride-apply-send]').is_enabled(): pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    ok('B1 fault, then reload, then send: still exactly one record and one key', len([x for x in be.proofs if x['platform']=='uber'])==1 and len(set(be.keys))==1, (be.keys,len(be.proofs))); br.close()
    # draft record gone (another tab replaced it): stale, not sent
    for lang in ('en','es'):
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(500)
        pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('ow-ride-app-drafts',2); q.onsuccess=()=>{const d=q.result; const tx=d.transaction('p','readwrite'); tx.objectStore('p').clear(); tx.oncomplete=()=>{d.close();r()}}})""")
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        err=txt(pg,'[data-ow=proof-err-uber]')
        ok('B1 '+lang+' draft record gone: nothing sent, says pictures changed', be.count('fn:ride-platform-verify')==0 and ('pictures changed' in err or 'fotos guardadas cambiaron' in err), err[:140]); br.close()
    # ===== Block 2: a settled empty stays empty on a refresh failure
    for lang,dark,w in (('en',False,390),('es',True,320)):
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,dark,w); pg.goto(BASE+'/rides'); pg.wait_for_selector('[data-ow=ride-mode-switch]',timeout=20000); pg.wait_for_timeout(2500)
        ok('B2 '+lang+' with a car: driver presence', pg.locator('[data-ow=driver-presence-card]').count()==1)
        be.vehicle=None; pg.evaluate("()=>window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(2500)
        ok('B2 '+lang+' settled empty: no presence', pg.locator('[data-ow=driver-presence-card]').count()==0)
        m0=pg.inner_text('[data-ow=ride-mode-switch]')
        be.fail['GET:ride_vehicles']=503; pg.evaluate("()=>window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(2500)
        m1=pg.inner_text('[data-ow=ride-mode-switch]')
        ok('B2 '+lang+' empty then refresh 503: presence does NOT come back, mode unchanged', pg.locator('[data-ow=driver-presence-card]').count()==0 and m0==m1, (m0,m1))
        del be.fail['GET:ride_vehicles']; be.vehicle=mk_vehicle(); pg.evaluate("()=>window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(2500)
        ok('B2 '+lang+' later healthy found restores presence', pg.locator('[data-ow=driver-presence-card]').count()==1); br.close()
    # ===== Block 3: removal
    def mkb(lang,delmode,w=390,dark=False):
        be=Backend(); be.vehicle=mk_vehicle(); be.delmode=delmode; br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg,be); return be,br,ctx,pg
    # exact id + owner on one delete
    be,br,ctx,pg=mkb('en','ok'); open_remove(pg,'en'); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2000)
    q=(getattr(be,'delq',[]) or [''])[0]
    ok('B3 delete carries BOTH owner and exact vehicle id', 'owner_id=eq.'+UID in q and 'id=eq.veh-1' in q, q[:160]); ok('B3 car removed', be.vehicle is None and pg.locator('[data-ow=ride-car-summary]').count()==0); br.close()
    # in-flight row change: another session replaced the car before we pressed Remove
    for lang in ('en','es'):
        be,br,ctx,pg=mkb(lang,'ok'); open_remove(pg,lang); be.vehicle=mk_vehicle(id='veh-2',make='Kia',model='Sportage',plate='ZZZ999')
        pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        ok('B3 '+lang+' in-flight change: the replacement car was NOT deleted', be.vehicle is not None and be.vehicle['id']=='veh-2')
        ok('B3 '+lang+' in-flight change: page shows the new car, not "still saved"', 'Sportage' in pg.inner_text('body') and 'still saved' not in pg.inner_text('body') and 'sigue guardado' not in pg.inner_text('body'), pg.inner_text('body')[:0]); br.close()
    # unresolved removal: Keep keeps it, blocks writes
    for lang,w,dark in (('en',390,False),('es',320,True)):
        be,br,ctx,pg=mkb(lang,'lost',w,dark); add=None
        pg.wait_for_selector('[data-ow=ride-apply]',timeout=20000); add_app(pg,'uber'); add_car(pg)
        open_remove(pg,lang); be.fail['GET:ride_vehicles']=503; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000)
        ok('B3 '+lang+' unknown shown in dialog', pg.locator('[data-ow=ride-remove-check]').count()==1)
        keep(pg,lang)
        ok('B3 '+lang+' Keep: dialog closed, unresolved removal stays above', pg.locator('[data-ow=ride-remove-unresolved]').count()==1 and pg.locator('[data-ow=ride-remove-check]').count()==0, txt(pg,'[data-ow=ride-remove-unresolved]')[:100])
        ok('B3 '+lang+' Edit car is disabled', pg.locator('[data-ow=ride-car-edit]').is_disabled())
        ok('B3 '+lang+' Send is disabled and says why', pg.locator('[data-ow=ride-apply-send]').is_disabled() and pg.locator('[data-ow=ride-apply-rm-blocked]').count()==1)
        n0=be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check')
        try: pg.click('[data-ow=ride-apply-send]',timeout=1500,force=True)
        except Exception: pass
        pg.wait_for_timeout(800)
        ok('B3 '+lang+' forced Send does nothing remote', be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check')==n0)
        ok('B3 '+lang+' class request section locked', pg.locator('[data-ow=ride-req-locked]').count()==1)
        nd=be.count('DELETE:ride_vehicles'); pg.click('[data-ow=ride-remove-check-top]'); pg.wait_for_timeout(14000)
        ok('B3 '+lang+' Check again with read failing: still unresolved, no delete', pg.locator('[data-ow=ride-remove-unresolved]').count()==1 and be.count('DELETE:ride_vehicles')==nd)
        # read recovers: the car is gone (lost reply had committed)
        del be.fail['GET:ride_vehicles']; pg.click('[data-ow=ride-remove-check-top]'); pg.wait_for_timeout(2500)
        ok('B3 '+lang+' confirmed absent: finished, writes unblocked', pg.locator('[data-ow=ride-remove-unresolved]').count()==0 and pg.locator('[data-ow=ride-car-summary]').count()==0 and be.count('DELETE:ride_vehicles')==nd); br.close()
    # unresolved, then a different car now exists: a new identity, not "still saved"
    for lang in ('en','es'):
        be,br,ctx,pg=mkb(lang,'lost'); open_remove(pg,lang); be.fail['GET:ride_vehicles']=503; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000)
        be.vehicle=mk_vehicle(id='veh-2',make='Kia',model='Sportage',plate='ZZZ999'); del be.fail['GET:ride_vehicles']; nd=be.count('DELETE:ride_vehicles')
        pg.click('[data-ow=ride-remove-check]'); pg.wait_for_timeout(2500)
        body=pg.inner_text('body')
        ok('B3 '+lang+' replaced car: shown as a different car, not "still saved", not deleted', 'Sportage' in body and 'still saved' not in body and 'sigue guardado' not in body and be.vehicle is not None and be.count('DELETE:ride_vehicles')==nd and pg.locator('[data-ow=ride-remove-unresolved]').count()==0, body.replace('\n','|')[:0]); br.close()
    # same car, still saved: Try again deletes exactly it
    be,br,ctx,pg=mkb('en','nocommit'); open_remove(pg,'en'); be.fail['GET:ride_vehicles']=503; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000)
    be.delmode='ok'; del be.fail['GET:ride_vehicles']; pg.click('[data-ow=ride-remove-check]'); pg.wait_for_timeout(2500)
    ok('B3 same car still saved: says so, Try again offered', 'still saved' in pg.inner_text('body') and pg.locator('[data-ow=ride-remove-go]').count()==1)
    be.delq=[]; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
    ok('B3 same-car Retry deletes exactly that id and finishes', be.vehicle is None and 'id=eq.veh-1' in (be.delq or [''])[0] and pg.locator('[data-ow=ride-car-summary]').count()==0); br.close()
    for lang,w in (('en',320),('es',390)):
        be,br,ctx,pg=mkb(lang,'lost',w); open_remove(pg,lang); be.fail['GET:ride_vehicles']=503; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000); keep(pg,lang)
        ok('B3 '+lang+' banner no horizontal overflow at '+str(w), pg.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth+1")); br.close()
print(sum(R),'/',len(R))
