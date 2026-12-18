from common import *
FAULT="""(()=>{const rp=IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put=function(...a){ if(window.__failput) throw new DOMException('quota','QuotaExceededError'); return rp.apply(this,a)}})()"""
def txt(pg,sel): return pg.inner_text(sel) if pg.locator(sel).count() else ''
def open_remove(pg,lang): pg.get_by_text('Quitar carro' if lang=='es' else 'Remove car',exact=True).click(); pg.wait_for_timeout(300)
def vload(pg):
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=20000); pg.wait_for_timeout(1500)
def idb_recs(pg):
    return pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('ow-ride-app-drafts',2); q.onsuccess=()=>{const d=q.result; const tx=d.transaction('p'); const os=tx.objectStore('p'); const ks=os.getAllKeys(); const vs=os.getAll(); tx.oncomplete=()=>{d.close(); r(ks.result.map((k,i)=>({k:k,rev:vs.result[i].rev||null,sg:vs.result[i].sg||null,att:vs.result[i].att||null})))}}})""")
def idb_edit(pg,rev,sg):
    pg.evaluate("""([rev,sg])=>new Promise(r=>{const q=indexedDB.open('ow-ride-app-drafts',2); q.onsuccess=()=>{const d=q.result; const tx=d.transaction('p','readwrite'); const os=tx.objectStore('p'); const rq=os.openCursor(); rq.onsuccess=()=>{const c=rq.result; if(c){const v=c.value; v.rev=rev; v.sg=sg; c.update(v); c.continue()}}; tx.oncomplete=()=>{d.close(); r()}}})""",[rev,sg])
def fill_form(pg,year='2022',make='Toyota',model='4Runner',colour='Blanco',plate='XYZ987'):
    pg.fill('#ride-year',year)
    pg.fill('#ride-make',make); pg.wait_for_timeout(900)
    pg.locator('#ride-make-list [role=option]').first.click(); pg.wait_for_timeout(700)
    pg.fill('#ride-model',model); pg.wait_for_timeout(900)
    pg.locator('#ride-model-list [role=option]').first.click(); pg.wait_for_timeout(500)
    pg.fill('#ride-colour',colour); pg.fill('#ride-plate',plate); pg.wait_for_timeout(300)
with sync_playwright() as p:
    # ============ Block 1: the reservation COMPARES the stored draft in the same transaction ============
    for lang,w in (('en',390),('es',320)):
        # old tab intent vs a newer revision (files changed elsewhere): stale, nothing sent, newer draft untouched
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be,lang,w=w); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(800)
        before=idb_recs(pg)
        idb_edit(pg,'newrev-9','NEWSIG#NEWSIG')
        n0=be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check')
        pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
        err=txt(pg,'[data-ow=proof-err-uber]'); rec=[r for r in idb_recs(pg) if 'uber' in str(r['k'])]
        ok('B1 '+lang+' old tab vs newer draft: nothing uploaded or submitted', be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check')==n0)
        ok('B1 '+lang+' old tab vs newer draft: says pictures changed', 'pictures changed' in err or 'fotos guardadas cambiaron' in err, err[:120])
        ok('B1 '+lang+' newer draft untouched: no attempt stored on it, revision and signature kept', rec and rec[0]['att'] is None and rec[0]['rev']=='newrev-9' and rec[0]['sg']=='NEWSIG#NEWSIG', rec)
        br.close()
    # same files, newer durable revision: the sender must not reserve on it either
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(800)
    sg0=[r for r in idb_recs(pg) if 'uber' in str(r['k'])][0]['sg']
    idb_edit(pg,'newrev-10',sg0)
    pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    rec=[r for r in idb_recs(pg) if 'uber' in str(r['k'])]
    ok('B1 same files, newer durable revision: not sent, nothing stored on it', be.count('fn:ride-platform-verify')==0 and rec[0]['att'] is None and rec[0]['rev']=='newrev-10', rec); br.close()
    # current retry: committed once, then an uncertain reply and a second Send reuse the SAME stored key
    be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost_readfail'}; be.vstatus={'uber':'rejected'}
    br,ctx,pg=new_page(p,be); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(800)
    pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000); be.fail.pop('GET:ride_platform_proofs',None)
    rec=[r for r in idb_recs(pg) if 'uber' in str(r['k'])]
    ok('B1 current send: committed against the matching draft, one attempt stored', rec and rec[0]['att'] and rec[0]['att']['key'], rec)
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-apply]',timeout=20000); pg.wait_for_timeout(2500)
    if pg.locator('[data-ow=ride-apply-send]').is_enabled(): pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    ok('B1 uncertain reply + reload + retry: one key, one record', len(set(be.keys))==1 and len([x for x in be.proofs if x['platform']=='uber'])==1, (be.keys,len(be.proofs))); br.close()
    # storage failure: nothing remote, retry local
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); ctx.add_init_script(FAULT); load(pg); add_app(pg,'uber'); add_car(pg); pg.wait_for_timeout(500)
    pg.evaluate("window.__failput=true"); n0=be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check'); pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    ok('B1 storage failure: nothing uploaded or submitted', be.count('fn:ride-platform-verify')+be.count('storage:POST')+be.count('fn:ride-vehicle-check')==n0); br.close()
    # ============ Block 2: removal always reconciles; Add is insert-only; Edit is by id ============
    REPL=mk_vehicle(id='veh-2',make='Kia',model='Sportage',plate='ZZZ999')
    def mkb(lang,delmode,w=390,dark=False):
        be=Backend(); be.vehicle=mk_vehicle(); be.delmode=delmode; br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); return be,br,ctx,pg
    for lang,w,dark in (('en',390,False),('es',320,True)):
        # lost reply (delete committed) and a replacement car is already there on readback
        be,br,ctx,pg=mkb(lang,'lost',w,dark); be.replace_after=REPL; open_remove(pg,lang); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(3000)
        body=pg.inner_text('body')
        ok('B2 '+lang+' lost reply + replacement: shows the replacement car, not Add', 'Sportage' in body and pg.locator('#ride-make').count()==0, body[:0])
        ok('B2 '+lang+' lost reply + replacement: says a different car is saved', pg.locator('[data-ow=ride-car-note]').count()==1)
        ok('B2 '+lang+' replacement untouched', be.vehicle and be.vehicle['id']=='veh-2' and be.vehicle['make']=='Kia'); br.close()
        # held 200 receipt delivered after a replacement appeared
        be=Backend(); be.vehicle=mk_vehicle(); be.delmode='ok'; be.replace_after=REPL; be.holdset={'DELETE:ride_vehicles'}
        br,ctx,pg=new_page(p,be,lang,dark,w); vload(pg); open_remove(pg,lang); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(1500)
        release(be); pg.wait_for_timeout(3000); body=pg.inner_text('body')
        ok('B2 '+lang+' held 200 then replacement: shows the replacement car, not Add', 'Sportage' in body and pg.locator('#ride-make').count()==0)
        ok('B2 '+lang+' held 200: replacement untouched', be.vehicle and be.vehicle['id']=='veh-2'); br.close()
        # plain removal with nothing there afterwards: only confirmed absence shows Add
        be,br,ctx,pg=mkb(lang,'ok',w,dark); open_remove(pg,lang); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        ok('B2 '+lang+' confirmed absence: Add form shown', be.vehicle is None and pg.locator('#ride-make').count()==1); br.close()
        # delete ok but the readback is unavailable: write lock, never Add
        be,br,ctx,pg=mkb(lang,'ok',w,dark); open_remove(pg,lang); be.fail['GET:ride_vehicles']=503; pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(16000)
        ok('B2 '+lang+' delete ok but readback down: unresolved lock, no Add form', pg.locator('#ride-make').count()==0 and (pg.locator('[data-ow=ride-remove-check]').count()+pg.locator('[data-ow=ride-remove-unresolved]').count())>=1); br.close()
    # zero-match (row replaced before the press): replacement shown, nothing deleted
    for lang in ('en','es'):
        be,br,ctx,pg=mkb(lang,'ok'); open_remove(pg,lang); be.vehicle=dict(REPL); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        ok('B2 '+lang+' zero-match: replacement shown and kept', 'Sportage' in pg.inner_text('body') and be.vehicle and be.vehicle['id']=='veh-2'); br.close()
    # genuine Add while a car appeared elsewhere: INSERT conflicts, the other row is shown and NOT overwritten
    for lang,w in (('en',390),('es',320)):
        be,br,ctx,pg=mkb(lang,'ok',w); open_remove(pg,lang); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500)
        pg.wait_for_selector('#ride-make',timeout=10000); fill_form(pg)
        be.vehicle=dict(REPL); be.writes=[]
        pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(); pg.wait_for_timeout(4000)
        ok('B2 '+lang+' Add vs concurrent replacement: replacement NOT overwritten', be.vehicle and be.vehicle['id']=='veh-2' and be.vehicle['make']=='Kia' and be.vehicle['plate']=='ZZZ999', be.vehicle)
        ok('B2 '+lang+' Add used INSERT only (no PATCH/upsert merge)', all(w_[0]=='POST' for w_ in be.writes) and len(be.writes)>=1, [(w_[0],w_[1][:60]) for w_ in be.writes])
        ok('B2 '+lang+' Add vs replacement: shows that car with a note', 'Sportage' in pg.inner_text('body') and pg.locator('[data-ow=ride-car-note]').count()==1); br.close()
    # genuine Add, nothing there: inserts and shows the new car
    be,br,ctx,pg=mkb('en','ok'); open_remove(pg,'en'); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500); pg.wait_for_selector('#ride-make',timeout=10000); fill_form(pg); be.writes=[]
    pg.get_by_role('button',name='Save car').click(); pg.wait_for_timeout(4000)
    ok('B2 genuine Add: inserted once and shown', be.vehicle and be.vehicle['plate']=='XYZ987' and len(be.writes)==1 and be.writes[0][0]=='POST' and pg.locator('[data-ow=ride-car-summary]').count()==1, [(w_[0]) for w_ in be.writes]); br.close()
    # Add where the insert committed but the reply was lost: readback holds what we added -> saved, no error
    be,br,ctx,pg=mkb('en','ok'); open_remove(pg,'en'); pg.click('[data-ow=ride-remove-go]'); pg.wait_for_timeout(2500); pg.wait_for_selector('#ride-make',timeout=10000); fill_form(pg); be.wmode='lost'; be.writes=[]
    pg.get_by_role('button',name='Save car').click(); pg.wait_for_timeout(4000)
    ok('B2 Add reply lost but committed: shown as saved, one write', be.vehicle and be.vehicle['plate']=='XYZ987' and len(be.writes)==1 and pg.locator('[data-ow=ride-car-summary]').count()==1, len(be.writes)); br.close()
    # ordinary confirmed edit: PATCH carries owner AND the explicit vehicle id
    for lang in ('en','es'):
        be,br,ctx,pg=mkb(lang,'ok'); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour','Negro'); be.writes=[]
        pg.get_by_role('button',name=('Guardar carro' if lang=='es' else 'Save car')).click(); pg.wait_for_timeout(4000)
        w0=be.writes[0] if be.writes else ('','',{})
        ok('B2 '+lang+' ordinary edit: PATCH with owner and exact id', len(be.writes)==1 and w0[0]=='PATCH' and 'owner_id=eq.'+UID in w0[1] and 'id=eq.veh-1' in w0[1], (w0[0],w0[1][:100]))
        ok('B2 '+lang+' ordinary edit: saved and shown', be.vehicle and be.vehicle['colour']=='Negro' and pg.locator('[data-ow=ride-car-summary]').count()==1); br.close()
    # edit while the car was replaced elsewhere: PATCH matches zero rows, the replacement is shown and untouched
    be,br,ctx,pg=mkb('en','ok'); pg.click('[data-ow=ride-car-edit]'); pg.wait_for_selector('#ride-colour',timeout=10000); pg.fill('#ride-colour','Negro'); be.vehicle=dict(REPL)
    pg.get_by_role('button',name='Save car').click(); pg.wait_for_timeout(4000)
    ok('B2 edit vs replaced car: replacement untouched and shown', be.vehicle['id']=='veh-2' and be.vehicle['colour']!='Negro' and 'Sportage' in pg.inner_text('body')); br.close()
print(sum(R),'/',len(R))
