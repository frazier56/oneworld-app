from t_v2 import *
import t_v2
with sync_playwright() as p:
    for lang,dark,w in [('en',False,390),('es',True,320),('en',True,320),('es',False,390)]:
        L={'en':('Verified','Unverified'),'es':('Verificado','Sin verificar')}[lang]
        # open list: verified, unverified, unknown(no badge); directory NOT consulted
        o=run(p,lang,dark,w,'open',None,good); b=badges(o['pg'])
        t_v2.chk(f'open {lang}{dark}{w}',b==[L[0],L[1]],b); t_v2.chk('dir not called',o['cfg'].dir_calls==0); t_v2.chk('rpc called with ride id',o['cfg'].calls[:1]==['ride-1'],o['cfg'].calls)
        t_v2.chk('no hscroll',o['pg'].evaluate("document.documentElement.scrollWidth<=innerWidth+1")); t_v2.chk('no pageerror',not o['errs'],o['errs'])
        o['pg'].screenshot(path=f'/tmp/v2/shots/open_{lang}_{int(dark)}_{w}.png',full_page=True); fin(o)
        # booked each value
        for bk,exp in [('d-ver',L[0]),('d-unv',L[1]),('d-unk',None)]:
            o=run(p,lang,dark,w,'booked',bk,good); b=badges(o['pg']); t_v2.chk(f'booked {bk} {lang}{w}',b==([exp] if exp else []),b)
            t_v2.chk('dir not called',o['cfg'].dir_calls==0)
            if bk=='d-ver': o['pg'].screenshot(path=f'/tmp/v2/shots/booked_{lang}_{int(dark)}_{w}.png',full_page=True)
            fin(o)
print('ok',t_v2.ok,'bad',t_v2.bad)
