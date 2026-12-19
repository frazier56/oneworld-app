from common import *
import shutil
for n in ['uA_a','uA_r','uB_a','uB_r','dB_a','dB_r','dC_a','dC_r']:
    shutil.copy('/tmp/cf6/t/img%d.jpg'%(len(n)%4),f'/tmp/cf6/t/{n}.jpg')
def stage(pg,k,fa,fr):
    pg.click(f'[data-ow=proof-open-{k}]')
    pg.set_input_files(f'[data-ow=proof-file-a-{k}]',f'/tmp/cf6/t/{fa}.jpg'); pg.set_input_files(f'[data-ow=proof-file-r-{k}]',f'/tmp/cf6/t/{fr}.jpg')
    pg.click(f'[data-ow=proof-add-{k}]'); pg.wait_for_timeout(500)
def rec(pg,k):
    return pg.evaluate("""async(k)=>{const db=await new Promise((res,rej)=>{const q=indexedDB.open('ow-ride-app-drafts',2);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});const ks=await new Promise(r=>{const q=db.transaction('p').objectStore('p').getAllKeys();q.onsuccess=()=>r(q.result)});const key=ks.find(x=>String(x).endsWith('|'+k)); if(!key){db.close();return null}const v=await new Promise(r=>{const q=db.transaction('p').objectStore('p').get(key);q.onsuccess=()=>r(q.result)});db.close();return {a:v.a&&v.a.name,r:v.r&&v.r.name,rev:v.rev}}""",k)
def added(pg,k): return 'Added' in pg.inner_text(f'[data-ow=platform-{k}]')
with sync_playwright() as p:
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pgA=new_page(p,be); load(pgA)
    pgB=ctx.new_page(); load(pgB)
    stage(pgA,'uber','uA_a','uA_r'); stage(pgB,'didi','dB_a','dB_r'); pgA.wait_for_timeout(1200); pgB.wait_for_timeout(1200)
    ok('D1 B sees A uber live (cross-tab publish)', added(pgB,'uber'))
    ok('D1 A sees B didi live', added(pgA,'didi'))
    pgA.reload(); pgB.reload(); pgA.wait_for_timeout(2500); pgB.wait_for_timeout(2500)
    ok('D1 reload A keeps both', added(pgA,'uber') and added(pgA,'didi'))
    ok('D1 reload B keeps both', added(pgB,'uber') and added(pgB,'didi'))
    # same-platform version change
    pgA.click('[data-ow=proof-change-uber]'); pgA.set_input_files('[data-ow=proof-file-a-uber]','/tmp/cf6/t/uB_a.jpg'); pgA.set_input_files('[data-ow=proof-file-r-uber]','/tmp/cf6/t/uB_r.jpg'); pgA.click('[data-ow=proof-add-uber]'); pgA.wait_for_timeout(1200)
    r=rec(pgA,'uber'); ok('D3 same-platform change stored', r and r['a']=='uB_a.jpg', r)
    pgB.wait_for_timeout(500); pgB.reload(); pgB.wait_for_timeout(2500); ok('D3 B after reload still both', added(pgB,'uber') and added(pgB,'didi'))
    br.close()
    # D2 stale tab does not resurrect removal
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pgA=new_page(p,be); load(pgA); stage(pgA,'uber','uA_a','uA_r'); stage(pgA,'didi','dB_a','dB_r'); pgA.wait_for_timeout(800)
    pgB=ctx.new_page(); pgB.add_init_script("window.BroadcastChannel=undefined; window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)")
    load(pgB); ok('D2 stale tab loaded both', added(pgB,'uber') and added(pgB,'didi'))
    pgA.click('[data-ow=proof-remove-uber]'); pgA.wait_for_timeout(1000)
    ok('D2 A removed uber', not added(pgA,'uber') and rec(pgA,'uber') is None)
    pgB.click('[data-ow=proof-change-didi]'); pgB.set_input_files('[data-ow=proof-file-a-didi]','/tmp/cf6/t/dC_a.jpg'); pgB.set_input_files('[data-ow=proof-file-r-didi]','/tmp/cf6/t/dC_r.jpg'); pgB.click('[data-ow=proof-add-didi]'); pgB.wait_for_timeout(1200)
    pgA.reload(); pgA.wait_for_timeout(2500)
    ok('D2 stale-tab change did not resurrect uber', not added(pgA,'uber') and added(pgA,'didi') and rec(pgA,'didi')['a']=='dC_a.jpg', (added(pgA,'uber'),rec(pgA,'didi')))
    br.close()
    # D4 in-flight acknowledgement
    be=Backend(); be.vehicle=mk_vehicle(); be.delay['fn:ride-platform-verify']=3
    br,ctx,pgA=new_page(p,be); load(pgA); stage(pgA,'uber','uA_a','uA_r'); add_car(pgA)
    pgB=ctx.new_page(); load(pgB)
    pgA.click('[data-ow=ride-apply-send]'); pgA.wait_for_timeout(800)
    pgB.click('[data-ow=proof-change-uber]'); pgB.set_input_files('[data-ow=proof-file-a-uber]','/tmp/cf6/t/uB_a.jpg'); pgB.set_input_files('[data-ow=proof-file-r-uber]','/tmp/cf6/t/uB_r.jpg'); pgB.click('[data-ow=proof-add-uber]')
    waitst(pgA,30000); pgA.wait_for_timeout(1500)
    r=rec(pgA,'uber'); ok('D4 newer draft survives older submission ack', r is not None and r['a']=='uB_a.jpg', r)
    br.close()
    # D5 legacy migration
    be=Backend(); be.vehicle=mk_vehicle()
    br,ctx,pg=new_page(p,be); pg.goto(BASE+'/rides/vehicle'); pg.wait_for_timeout(1500)
    pg.evaluate("""async(uid)=>{await new Promise(r=>{const q=indexedDB.deleteDatabase('ow-ride-app-drafts');q.onsuccess=q.onerror=q.onblocked=()=>r()});const db=await new Promise((res,rej)=>{const q=indexedDB.open('ow-ride-app-drafts',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});const f=(n)=>({blob:new Blob([new Uint8Array([255,216,255,217])],{type:'image/jpeg'}),name:n,type:'image/jpeg',lastModified:1});await new Promise(r=>{const tx=db.transaction('d','readwrite');tx.objectStore('d').put({uber:{a:f('leg_a.jpg'),r:f('leg_r.jpg')}},uid);tx.oncomplete=r});db.close()}""",UID)
    pg.goto(BASE+'/rides/vehicle'); pg.wait_for_selector('[data-ow=ride-apply]',timeout=20000); pg.wait_for_timeout(2500)
    r=rec(pg,'uber')
    ok('D5 legacy snapshot migrated to per-platform record, shown', added(pg,'uber') and r and r['a']=='leg_a.jpg', r)
    left=pg.evaluate("""async()=>{const db=await new Promise(res=>{const q=indexedDB.open('ow-ride-app-drafts',2);q.onsuccess=()=>res(q.result)});const n=await new Promise(r=>{const q=db.transaction('d').objectStore('d').count();q.onsuccess=()=>r(q.result)});db.close();return n}""")
    ok('D5 legacy owner record retired only after migration', left==0, left)
    br.close()
    # D6 owner switch: drafts keyed to uid
    # (single test user; verify keys carry uid)
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); load(pg); stage(pg,'uber','uA_a','uA_r')
    keys=pg.evaluate("""async()=>{const db=await new Promise(res=>{const q=indexedDB.open('ow-ride-app-drafts',2);q.onsuccess=()=>res(q.result)});const k=await new Promise(r=>{const q=db.transaction('p').objectStore('p').getAllKeys();q.onsuccess=()=>r(q.result)});db.close();return k}""")
    ok('D6 records keyed owner|platform', keys==[UID+'|uber'], keys); br.close()
    # ---- Block 4: removal
    for lang in ['en','es']:
        be=Backend(); be.vehicle=mk_vehicle(); be.fail['DELETE:ride_vehicles']=503; be.delay['DELETE:ride_vehicles']=0.8
        br,ctx,pg=new_page(p,be,lang=lang); load(pg,'[data-ow=ride-car-summary]')
        rm='text=Remove car' if lang=='en' else 'text=Quitar carro'
        pg.click(rm); pg.wait_for_timeout(200)
        pg.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(Remove|Quitar)$/.test(x.innerText.trim())); b.click(); b.click(); b.click();}"); pg.wait_for_timeout(2500)
        err=pg.locator('[data-ow=ride-remove-err]')
        ok(f'R {lang} failure shown in the confirm box',err.count()==1 and err.is_visible(), err.inner_text() if err.count() else '')
        ok(f'R {lang} saved car preserved', pg.locator('[data-ow=ride-car-summary]').count()==1)
        ok(f'R {lang} one DELETE for triple tap', be.count('DELETE:ride_vehicles')==1, be.count('DELETE:ride_vehicles'))
        ok(f'R {lang} explicit Retry label', pg.locator('text=Try again' if lang=='en' else 'text=Intentar de nuevo').count()>=1)
        pg.click('text=Keep' if lang=='en' else 'text=Conservar'); pg.wait_for_timeout(200)
        pg.click(rm); pg.wait_for_timeout(200)
        ok(f'R {lang} Keep clears error / reopen clean', pg.locator('[data-ow=ride-remove-err]').count()==0)
        pg.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(Remove|Quitar)$/.test(x.innerText.trim())); b.click()}"); pg.wait_for_timeout(2500)
        be.fail.pop('DELETE:ride_vehicles'); 
        pg.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(Try again|Intentar de nuevo)$/.test(x.innerText.trim())); b.click()}"); pg.wait_for_timeout(2500)
        ok(f'R {lang} retry succeeds, car removed', be.vehicle is None and pg.locator('[data-ow=ride-car-summary]').count()==0 and pg.locator('#ride-make').count()==1)
        pg.screenshot(path=f'/tmp/cf6/t/R_{lang}.png'); br.close()
print(sum(R),'/',len(R))
