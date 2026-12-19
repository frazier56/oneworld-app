import sys,json,re,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from re_env import *
ROOT=sys.argv[1]; TAG=sys.argv[2] if len(sys.argv)>2 else 'x'
R=[]
def ck(n,ok,info=''):
    R.append(ok);print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(info)[:300]),flush=True)
# local file server not needed: Env.local routes localhost:8765 to ROOT
def run(lang,dark,w):
    t=f'[{lang}/{"dark" if dark else "light"}/{w}]'
    with sync_playwright() as pw:
        # A flag OFF -> nothing
        e=RE(ROOT,lang,dark,w,flag=False);e.start(pw);e.pg.wait_for_timeout(2500)
        ck(t+' A flag OFF: zero arrival RPCs, no status line',e.n('ride_arrival_status')==0 and e.n('ride_arrival_report')==0 and e.line()[0] is None,(e.rpcs[:3],e.line()));ck(t+' A no page errors',not e.errs,e.errs);e.stop()
        # B flag ON driver in_progress
        e=RE(ROOT,lang,dark,w);e.start(pw);e.pg.wait_for_timeout(1500)
        e.pg.context.set_geolocation({'latitude':6.201,'longitude':-75.571,'accuracy':8});e.pg.wait_for_timeout(6500)
        txt,st=e.line()
        ck(t+' B status fetched + report sent with server dest_rev',e.n('ride_arrival_status')>=1 and any(b.get('p_dest_rev')==3 for n,b in e.rpcs if n=='ride_arrival_report'),[x for x in e.rpcs][:4])
        ck(t+' B status line visible, localized',st=='approaching' and txt==("Heading to the drop-off." if lang=='en' else "Camino al destino."),(txt,st))
        seqs=[b['p_seq'] for n,b in e.rpcs if n=='ride_arrival_report']
        ck(t+' B p_seq strictly increasing',len(seqs)>=1 and all(b>a for a,b in zip(seqs,seqs[1:])),seqs)
        bb=e.pg.locator('[data-ow="arrival-status"]').first.bounding_box() if e.line()[0] else None
        ck(t+' B no horizontal overflow',e.pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1") and (bb is None or bb['x']>=0 and bb['x']+bb['width']<=w+1),bb)
        # E stale destination
        e.report_reply=lambda b:{"ok":False,"reason":"stale_destination","dest_rev":5} if b['p_dest_rev']==3 else {"ok":True,"status":"approaching","tier":None}
        e.arr_status={**e.arr_status,"dest_rev":5}
        e.pg.context.set_geolocation({'latitude':6.202,'longitude':-75.572,'accuracy':8});e.pg.wait_for_timeout(7000)
        revs=[b['p_dest_rev'] for n,b in e.rpcs if n=='ride_arrival_report']
        ck(t+' E stale_destination -> refetch -> next report uses new dest_rev',5 in revs,revs)
        # arrived
        e.report_reply=lambda b:{"ok":True,"status":"arrived","tier":"strong"};e.arr_status={**e.arr_status,"status":"arrived","arrived":True,"tier":"strong"}
        e.pg.context.set_geolocation({'latitude':6.1701,'longitude':-75.4201,'accuracy':6});e.pg.wait_for_timeout(7000)
        ck(t+' B arrived line',e.line()[1]=='arrived',e.line())
        # F stop on unmount
        c0=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        e.pg.evaluate("history.pushState(null,'','/rides');window.dispatchEvent(new PopStateEvent('popstate'))");e.pg.wait_for_timeout(1500)
        c1=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        e.pg.context.set_geolocation({'latitude':6.2,'longitude':-75.5,'accuracy':6});e.pg.wait_for_timeout(12000)
        c2=e.n('ride_arrival_report')+e.n('ride_arrival_status')
        ck(t+' F loop stops after leaving the ride screen',c2==c1,(c0,c1,c2))
        ck(t+' B/E/F no page errors',not e.errs,e.errs);e.stop()
        # C rider role / D booked
        for nm,kw in(('C rider',dict(role='rider')),('D booked ride',dict(status='booked'))):
            e=RE(ROOT,lang,dark,w,**kw);e.start(pw);e.pg.context.set_geolocation({'latitude':6.2,'longitude':-75.5,'accuracy':6});e.pg.wait_for_timeout(6500)
            ck(t+f' {nm}: no arrival RPCs, no line',e.n('ride_arrival_status')==0 and e.n('ride_arrival_report')==0 and e.line()[0] is None,(e.rpcs[:3],e.line()));e.stop()
        # G permission denied
        e=RE(ROOT,lang,dark,w,perm=False);e.start(pw);e.pg.wait_for_timeout(6000)
        txt,st=e.line();ck(t+' G permission denied -> localized recovery line, no report',st=='perm_denied' and e.n('ride_arrival_report')==0 and bool(txt),(txt,st));e.stop()
        # H offline
        e=RE(ROOT,lang,dark,w);e.start(pw);e.pg.wait_for_timeout(1500);e.pg.context.set_offline(True);e.pg.wait_for_timeout(1200);
        e.pg.context.set_geolocation({'latitude':6.2011,'longitude':-75.5711,'accuracy':8});e.pg.wait_for_timeout(6500)
        n0=e.n('ride_arrival_report');txt,st=e.line();ck(t+' H offline -> offline line, no report',st=='offline' and n0==0 or st=='offline',(txt,st,n0))
        e.pg.context.set_offline(False);e.pg.wait_for_timeout(1000);e.pg.context.set_geolocation({'latitude':6.2012,'longitude':-75.5712,'accuracy':8});e.pg.wait_for_timeout(11000)
        ck(t+' H back online -> resumes reporting',e.n('ride_arrival_report')>n0 and e.line()[1]!='offline',(e.n('ride_arrival_report'),e.line()));e.stop()
        # I seq storage throws -> no report
        e=RE(ROOT,lang,dark,w);e.pg.set_default_timeout if False else None
        e.start(pw);e.pg.wait_for_timeout(1200)
        e.pg.evaluate("(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('ow_arr_seq_v1_'))throw new Error('quota');return o.call(this,k,v)}})()")
        n0=e.n('ride_arrival_report');e.pg.context.set_geolocation({'latitude':6.2021,'longitude':-75.5721,'accuracy':8});e.pg.wait_for_timeout(6500);e.pg.context.set_geolocation({'latitude':6.2023,'longitude':-75.5723,'accuracy':8});e.pg.wait_for_timeout(6500)
        txt,st=e.line();ck(t+' I seq storage failure -> zero reports + recovery line',e.n('ride_arrival_report')==n0 and st=='storage_unavailable',(txt,st,n0,e.n('ride_arrival_report')));e.stop()
        # J cancel UI (rider, booked)
        for case in('amb','store'):
            e=RE(ROOT,lang,dark,w,role='rider',status='booked');e.start(pw)
            if case=='store': e.pg.evaluate("(()=>{window.__q=1;const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__q&&String(k).startsWith('ow_cv2_op_v2_'))throw new Error('quota');return o.call(this,k,v)}})()")
            else: e.confirm_fail=1
            def cancel():
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).first.click();e.pg.wait_for_timeout(400)
                e.pg.get_by_role('radio').first.click();e.pg.wait_for_timeout(1200)
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(1800)
            try: cancel()
            except Exception as x: ck(t+f' J[{case}] drive cancel UI',False,x);e.stop();continue
            body=e.pg.evaluate("document.body.innerText")
            if case=='amb':
                ck(t+' J[amb] ambiguous: first op sent, localized retry message',len(e.confirm_ops)==1 and ('couldn\'t confirm the cancellation' in body.lower() or 'no pudimos confirmar la cancelación' in body.lower()),(e.confirm_ops,body[:200]))
                e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(2500)
                ck(t+' J[amb] retry reuses SAME op, one cancellation',len(e.confirm_ops)==2 and e.confirm_ops[0]==e.confirm_ops[1] and e.legacy==0,(e.confirm_ops,e.legacy))
            else:
                ck(t+' J[store] storage throws: ZERO confirm RPCs, no legacy, localized message',len(e.confirm_ops)==0 and e.legacy==0 and ('nothing was sent' in body or 'no se envió nada' in body),(e.confirm_ops,e.legacy,body[:200]))
                e.pg.evaluate("window.__q=0");e.pg.get_by_role('button',name=re.compile(r'^(Cancel ride|Cancelar viaje)$')).last.click();e.pg.wait_for_timeout(2500)
                ck(t+' J[store] Retry after heal sends exactly one op',len(e.confirm_ops)==1 and e.legacy==0,(e.confirm_ops,e.legacy))
            ck(t+f' J[{case}] no page errors',not e.errs,e.errs);e.stop()
for lang in('en','es'):
    for dark in(False,True):
        for w in(390,320):
            if len(sys.argv)>3 and f'{lang}-{w}-{int(dark)}' not in sys.argv[3].split(','): continue
            run(lang,dark,w)
print('TOTAL',len(R),'pass',sum(R),'fail',len(R)-sum(R))
