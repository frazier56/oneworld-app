import sys
sys.path.insert(0,'/home/claude/pc3/t')
from lib import *
ROOT='/home/claude/pc3/app'; BASE='/home/claude/pc3/base_over'
which=sys.argv[1]; over=None if which=='new' else BASE
R=[]
def ck(n,ok,info=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)),flush=True)
PP={"id":"pp1","provider":"paypal","method_type":"paypal","handle":"https://paypal.me/johana","alias":None,"is_primary":False,"is_secondary":False,"created_at":"2026-01-01T00:00:00Z","user_id":UA}
WI={"id":"wi1","provider":"wise","method_type":"wise","handle":"https://wise.com/pay/me/johana","alias":None,"is_primary":False,"is_secondary":False,"created_at":"2026-01-02T00:00:00Z","user_id":UA}
ZE={"id":"ze1","provider":"zelle","method_type":"zelle","handle":"johana@email.com","alias":None,"is_primary":False,"is_secondary":False,"created_at":"2026-01-03T00:00:00Z","user_id":UA}
CA={"id":"ca1","provider":"stripe","method_type":"card","handle":None,"alias":"Visa","brand":"visa","last4":"4242","token":"pm_x","is_primary":True,"is_secondary":False,"created_at":"2026-01-04T00:00:00Z","user_id":UA}
combos={'none':[],'paypal':[PP],'wise':[WI],'both':[PP,WI],'all':[PP,WI,ZE,CA]}
class E2(Env):
    rows=[]
    def sup(s,route):
        u=route.request.url
        if '/rest/v1/payment_methods' in u and route.request.method=='GET':
            H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
            return route.fulfill(status=200,content_type='application/json',headers=H,body=json.dumps(s.rows))
        return Env.sup(s,route)
for combo,rows in combos.items():
  for lang in ['en','es']:
    for w in [320,390]:
      with sync_playwright() as p:
        e=E2(ROOT,lang=lang,w=w,page='/vault',over=over); e.rows=rows; e.start(p)
        try:
            txt=e.pg.inner_text('body')
            legacy=[r for r in rows if r['method_type'] in('paypal','wise')]
            lab='Saved payout link' if lang=='en' else 'Enlace de pago guardado'
            nm=f'{combo} {lang} {w}'
            ck(nm+' one static row per legacy handle',txt.count(lab)==len(legacy),(txt.count(lab),len(legacy)))
            for r in legacy: ck(nm+' handle shown once '+r['id'],txt.count(r['handle'])==1,txt.count(r['handle']))
            # no interactive element naming PayPal/Wise
            bad=e.pg.evaluate("""()=>[...document.querySelectorAll('button,a,[role=button]')].filter(b=>/paypal|wise/i.test(b.innerText||'')&&!/Saved payout link|Enlace de pago/i.test(b.innerText||'')).map(b=>b.innerText.slice(0,40))""")
            ck(nm+' zero PayPal/Wise management buttons',not bad,bad)
            chev=e.pg.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>(b.innerText||'').includes('›')&&/paypal|wise|🅿|🌍/i.test(b.innerText||'')).length")
            ck(nm+' no chevron legacy rows',chev==0,chev)
            for r in legacy:
                el=e.pg.get_by_text(r['handle'],exact=True)
                if el.count():
                    el.first.click(force=True); e.pg.wait_for_timeout(400)
                    dlg=e.pg.evaluate("()=>/Rename|Make primary|Set as primary|Renombrar|Hacer principal|Alias|🗑/.test(document.body.innerText)||!!document.querySelector('button.border-red-400\\\\/40')")
                    ck(nm+' tapping handle opens no manager '+r['id'],not dlg,dlg)
            if combo=='all':
                ck(nm+' Zelle Remove still available','Remove' in txt or 'Quitar' in txt)
                ck(nm+' card still listed','Visa' in txt,txt[:0])
            sw=e.pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth+1')
            ck(nm+' no sideways scroll',not sw)
            ck(nm+' no page errors',not e.errs,e.errs[:2])
            if lang=='en': e.pg.screenshot(path=f'/tmp/pc3_vault_{which}_{combo}_{w}.png')
        finally: e.stop()
print('TOTAL',len(R),'PASS',sum(R))
