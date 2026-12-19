# Issue 1: Send uses the files/signature/revision captured with what is displayed. OWPORT picks the build.
from common import *
import shutil
for n in ['xA_a','xA_r','xB_a','xB_r']: shutil.copy('/tmp/cf6/t/img%d.jpg'%(len(n)%4),f'/tmp/cf6/t/{n}.jpg')
def stage(pg,k,fa,fr):
    pg.click(f'[data-ow=proof-open-{k}]')
    pg.set_input_files(f'[data-ow=proof-file-a-{k}]',f'/tmp/cf6/t/{fa}.jpg'); pg.set_input_files(f'[data-ow=proof-file-r-{k}]',f'/tmp/cf6/t/{fr}.jpg')
    pg.click(f'[data-ow=proof-add-{k}]'); pg.wait_for_timeout(800)
def change(pg,k,fa,fr):
    pg.click(f'[data-ow=proof-change-{k}]'); pg.set_input_files(f'[data-ow=proof-file-a-{k}]',f'/tmp/cf6/t/{fa}.jpg'); pg.set_input_files(f'[data-ow=proof-file-r-{k}]',f'/tmp/cf6/t/{fr}.jpg'); pg.click(f'[data-ow=proof-add-{k}]'); pg.wait_for_timeout(1200)
def txt(pg,sel): return pg.inner_text(sel) if pg.locator(sel).count() else ''
with sync_playwright() as p:
    for lang,w in (('en',390),('es',320)):
        # 1 live cross-tab: B changes, A pulls, A sends the NEW draft at once
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pgA=new_page(p,be,lang,w=w); load(pgA); stage(pgA,'uber','xA_a','xA_r'); add_car(pgA)
        pgB=ctx.new_page(); load(pgB); change(pgB,'uber','xB_a','xB_r'); pgA.wait_for_timeout(2500)
        n0=be.count('fn:ride-platform-verify'); pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000)
        err=txt(pgA,'[data-ow=proof-err-uber]')
        ok(f'S1 {lang} cross-tab newer draft: sends at once, no stale refusal',be.count('fn:ride-platform-verify')>n0 and 'changed' not in err and 'cambiaron' not in err,(be.count('fn:ride-platform-verify'),err[:100])); br.close()
        # 2 true stale: A cannot hear B; the stored draft is newer than what A shows
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pgA=new_page(p,be,lang,w=w); pgA.add_init_script("window.BroadcastChannel=undefined; window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)")
        load(pgA); stage(pgA,'uber','xA_a','xA_r'); add_car(pgA)
        pgB=ctx.new_page(); load(pgB); change(pgB,'uber','xB_a','xB_r'); pgA.wait_for_timeout(1000)
        n0=be.count('fn:ride-platform-verify'); pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000); err=txt(pgA,'[data-ow=proof-err-uber]')
        ok(f'S1 {lang} true stale: refused, nothing sent, says pictures changed',be.count('fn:ride-platform-verify')==n0 and ('pictures changed' in err or 'fotos guardadas cambiaron' in err),(be.count('fn:ride-platform-verify')-n0,err[:100]))
        # visible snapshot refreshed on stale, then retry sends the refreshed draft
        pgA.wait_for_timeout(1500); n1=be.count('fn:ride-platform-verify')
        pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000)
        ok(f'S1 {lang} after refresh the retry sends once',be.count('fn:ride-platform-verify')==n1+1 and len(set(be.keys))==1,(be.count('fn:ride-platform-verify')-n1,be.keys)); br.close()
        # 3 same files, newer revision elsewhere (re-saved identical files): refusal not required, but never two keys
        be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pgA=new_page(p,be,lang,w=w); load(pgA); stage(pgA,'uber','xA_a','xA_r'); add_car(pgA)
        pgB=ctx.new_page(); load(pgB); change(pgB,'uber','xA_a','xA_r'); pgA.wait_for_timeout(2500)
        pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000)
        ok(f'S1 {lang} same-file newer revision: one submission, one key',len(be.keys)>=1 and len(set(be.keys))==1 and len([x for x in be.proofs if x['platform']=='uber'])==1,(be.keys,len(be.proofs))); br.close()
        # 4 uncertain acknowledgement retains one key across retry after a cross-tab change
        be=Backend(); be.vehicle=mk_vehicle(); be.vmode={'uber':'lost'}; br,ctx,pgA=new_page(p,be,lang,w=w); load(pgA); stage(pgA,'uber','xA_a','xA_r'); add_car(pgA)
        pgB=ctx.new_page(); load(pgB); change(pgB,'uber','xB_a','xB_r'); pgA.wait_for_timeout(2500)
        pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000); be.vmode={}
        if pgA.locator('[data-ow=ride-apply-send]').is_enabled(): pgA.click('[data-ow=ride-apply-send]'); waitst(pgA,60000)
        ok(f'S1 {lang} lost reply then retry after cross-tab change: ONE key, one record',len(set(be.keys))==1 and len([x for x in be.proofs if x['platform']=='uber'])==1,(be.keys,len(be.proofs))); br.close()
    # 5 native IDB failure: nothing sent
    FAULT="""(()=>{const rp=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){ if(window.__failput) throw new DOMException('quota','QuotaExceededError'); return rp.apply(this,a)}})()"""
    be=Backend(); be.vehicle=mk_vehicle(); br,ctx,pg=new_page(p,be); ctx.add_init_script(FAULT); load(pg); stage(pg,'uber','xA_a','xA_r'); add_car(pg)
    pg.evaluate("window.__failput=true"); pg.click('[data-ow=ride-apply-send]'); waitst(pg,60000)
    ok('S1 IDB failure: nothing sent',be.count('fn:ride-platform-verify')==0 and getattr(be,'submits',0)==0); br.close()
print(sum(R),'/',len(R))
