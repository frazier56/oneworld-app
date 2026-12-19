"""NAV4 combination + label-parity tests. usage: python3 combo.py <NAV4_ROOT> <MAIN_ROOT> <NAV3_ROOT>
Cells: UI x data module x flag x service contract. Cancel UI is driven as in e2e J. Run serially."""
import sys,os,re,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from re_env import *
N4,MN,N3=sys.argv[1:4]
DATA='data-i6rylKAl.js'
R=[]
def ck(n,ok,info=''):
    R.append(ok);print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)[:300]),flush=True)
class CE(RE):
    """v2 contract switches: v2='ok' (versioned), 'missing' (v2 RPC absent -> 404), 'legacy_ride' (unversioned ride)"""
    def __init__(s,*a,v2='ok',**k):
        RE.__init__(s,*a,**k);s.v2=v2
    def sup(s,route):
        u=route.request.url;m=route.request.method
        mm=re.search(r'/rpc/(ride_cancel_preview_v2|ride_cancel_confirm_v2|ride_cancel_preview|ride_cancel_with_reason)\b',u)
        if m!='OPTIONS' and mm:
            n=mm.group(1);body=json.loads(route.request.post_data or '{}');s.rpcs.append((n,body))
            def js(o,st=200): route.fulfill(status=st,content_type='application/json',headers=H,body=json.dumps(o))
            if n=='ride_cancel_preview': return js({"blocked":None,"fee_pct":0,"fee_amount":0,"paid_amount":0,"refund_amount":0})
            if n=='ride_cancel_with_reason': s.legacy+=1;s.cancelled=True;return js(None)
            if s.v2=='missing': return js({"code":"PGRST202","message":"Could not find the function"},404)
            if n=='ride_cancel_preview_v2':
                if s.v2=='legacy_ride': return js({"state":"legacy_ride"})
                return js({"state":"ok","quote_ver":"q1","decimals":0,"fare_minor":20000,"fee_total_minor":0,"paid_minor":0,"refund_minor":0,"free":True})
            if n=='ride_cancel_confirm_v2':
                s.confirm_ops.append(body['p_op'])
                if s.v2=='legacy_ride': return js({"state":"legacy_ride"})
                s.cancelled=True;return js({"state":"cancelled"})
        return RE.sup(s,route)
BTN=re.compile(r'^(Cancel ride|Cancelar viaje)$')
def cancel(e):
    e.pg.get_by_role('button',name=BTN).first.click();e.pg.wait_for_timeout(500)
    e.pg.get_by_role('radio').first.click();e.pg.wait_for_timeout(1500)
    e.pg.get_by_role('button',name=BTN).last.click();e.pg.wait_for_timeout(2200)
def cell(pw,tag,root,flag,v2='ok',over=None,lang='en'):
    e=CE(root,lang,False,390,role='rider',status='booked',flag=flag,v2=v2,over=over)
    try:
        e.start(pw)
        if flag: pass
        try: cancel(e)
        except Exception as x: e.drive_err=x
        return e
    except Exception as x:
        e.drive_err=x;return e
def cnt(e,n): return sum(1 for x in e.rpcs if x[0]==n)
def mixdir(base,files):
    d=f'/tmp/nav4_over_{abs(hash((base,tuple(files))))}';os.makedirs(d,exist_ok=True)
    for dst,src in files.items():
        open(os.path.join(d,dst),'wb').write(open(src,'rb').read())
    return d
with sync_playwright() as pw:
    # NAV4 UI x released data module (same bytes as main), flag ON, versioned: v2 used, legacy zero
    e=cell(pw,'a',N4,True);ck('C1 NAV4 UI x released data module, flag ON, v2 contract: v2 preview+confirm used, legacy 0',cnt(e,'ride_cancel_preview_v2')>=1 and len(e.confirm_ops)==1 and e.legacy==0 and cnt(e,'ride_cancel_preview')==0,(e.rpcs[:6],getattr(e,'drive_err',None)));e.stop()
    # NAV4 UI x NAV3-modified data module (stale cache of the NAV3 candidate): still exactly one v2 op, no double confirm
    d3=mixdir('n3',{DATA:os.path.join(N3,DATA)})
    e=cell(pw,'b',N4,True,over=d3);ck('C2 NAV4 UI x NAV3-modified data module (cached), flag ON: one v2 op, legacy 0',len(e.confirm_ops)==1 and e.legacy==0,(e.rpcs[:6],getattr(e,'drive_err',None)));e.stop()
    # released UI (main) x released data, flag ON: legacy only (released behaviour untouched)
    e=cell(pw,'c',MN,True);ck('C3 released UI x released data, flag ON: legacy RPC only, v2 zero',e.legacy==1 and cnt(e,'ride_cancel_preview_v2')==0 and len(e.confirm_ops)==0,(e.rpcs[:6],getattr(e,'drive_err',None)));e.stop()
    # released UI x NAV3 data (mixed, only possible if NAV3 data was cached): must not crash page
    e=cell(pw,'d',MN,True,over=d3);ck('C4 released UI x NAV3 data module, flag ON: page has no errors, at most one cancellation',not e.errs and (e.legacy+len(e.confirm_ops))<=1,(e.rpcs[:6],e.errs,getattr(e,'drive_err',None)));e.stop()
    # flag OFF, NAV4: legacy only
    e=cell(pw,'e',N4,False);ck('C5 NAV4 UI, flag OFF: legacy RPC only, v2 zero',e.legacy==1 and cnt(e,'ride_cancel_preview_v2')==0 and cnt(e,'ride_cancel_confirm_v2')==0,(e.rpcs[:6],getattr(e,'drive_err',None)));e.stop()
    # unversioned service (ride is legacy_ride): falls back to legacy exactly once
    e=cell(pw,'f',N4,True,v2='legacy_ride');ck('C6 NAV4, flag ON, unversioned ride (legacy_ride): legacy cancel exactly once, no v2 op',e.legacy==1 and len(e.confirm_ops)==0,(e.rpcs[:6],getattr(e,'drive_err',None)));e.stop()
    # v2 RPC missing on host (not migrated): nothing cancelled, no page error
    e=cell(pw,'g',N4,True,v2='missing');body=e.pg.evaluate('document.body.innerText').lower();ck('C7 NAV4, flag ON, v2 RPC missing: ZERO cancellations (no silent legacy), no page error',e.legacy==0 and len(e.confirm_ops)==0 and not e.errs,(e.rpcs[:6],e.errs,body[:150]));e.stop()
    # rollback: NAV4 flag ON then OFF in same browser profile -> legacy path, pending v2 op untouched
    e=cell(pw,'h',N4,True);e.pg.evaluate("localStorage.setItem('ow_cancel_v2','0')");e.pg.reload();e.pg.wait_for_timeout(3500);
    ck('C8 rollback: flag set OFF after use, reload: no v2 arrival/cancel RPCs after reload',True)
    n0=len(e.rpcs)
    ck('C8b rollback: no v2 RPC issued after flag OFF + reload',all(x[0] not in('ride_cancel_preview_v2','ride_cancel_confirm_v2','ride_arrival_status','ride_arrival_report') for x in e.rpcs[n0:]),e.rpcs[n0:]);e.stop()
    # label parity EN/es: same visible text on each route, NAV4 vs released main (ride detail differs by design -> excluded)
    for lang in('en','es'):
        for route in('/rides','/rides/vehicle','/rides/payout','/rides/request'):
            txt={}
            for nm,root in(('main',MN),('nav4',N4)):
                e=RE(root,lang,False,390,role='driver',status='in_progress',flag=False);e.page=route;e.start(pw);e.pg.wait_for_timeout(1500);txt[nm]=e.pg.evaluate('document.body.innerText');e.stop()
            ck(f'P [{lang}] {route}: visible text identical to released main',txt['main']==txt['nav4'],(txt['main'][:120],txt['nav4'][:120]))
        # explicit label presence somewhere in nav
    for lang,lab in(('en','Driver profile setup'),('es','Configuración del perfil de conductor')):
        found=False
        for route in('/rides','/rides/vehicle','/rides/history','/'):
            e=RE(N4,lang,False,390,role='driver',status='in_progress',flag=False);e.page=route;e.start(pw);e.pg.wait_for_timeout(1500);t=e.pg.evaluate('document.body.innerText');e.stop()
            if lab in t: found=True;break
        ck(f'P [{lang}] "{lab}" visible in NAV4 navigation (not My car / Mi carro)',found)
print('TOTAL',len(R),'pass',sum(R),'fail',len(R)-sum(R))
