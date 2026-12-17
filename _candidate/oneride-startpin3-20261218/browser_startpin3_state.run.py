# STARTPIN3: the Start screen is ONE state machine. Every overlay reachable from Start (distance confirmation, PIN entry, wait text, Start button)
# is tested against every transition (lock, expiry, wrong PIN, PIN required, ride-state errors, network error, "Not yet", reload) on a virtual clock.
# Real Chromium, synthetic sessions. Usage: PORT=<p> python3 browser_startpin3_state.run.py <full production tree>   -> PASS/FAIL lines, exit 1 on any failure.
import sys,os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'harness_clock.py')).read())
MIN=60000
def snap(pg):
    return pg.evaluate("""()=>{const q=s=>document.querySelector(s),w=q('[data-ow=ride-start]'),y=q('[data-ow=ride-start-yes]'),n=q('[data-ow=ride-start-no]'),i=q('[data-ow=ride-start-pin-input]'),g=q('[data-ow=ride-start-pin-go]'),m=q('[data-ow=ride-start-msg]'),b=q('[data-ow=ride-start-btn]');
      return {phase:w?w.getAttribute('data-ow-phase'):null,wrap:!!w,far:!!q('[data-ow=ride-start-far]'),yes:y?!y.disabled:null,no:!!n,inp:i?i.disabled:null,go:g?g.disabled:null,msg:m?m.innerText:'',btn:b?b.disabled:null,body:document.body.innerText}}""")
def first_tap(pg,o):
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=1); pg.wait_for_timeout(1000)
def ff(pg,ms):
    pg.clock.fast_forward(ms); pg.wait_for_timeout(500)
def type_go(pg,o,pin,n):
    waitfor(pg,lambda:pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-pin-input]');return !!e&&!e.disabled})()"),4000)
    pg.fill('[data-ow="ride-start-pin-input"]',pin); pg.click('[data-ow="ride-start-pin-go"]')
    waitfor(pg,lambda:len(o['st']['start_calls'])>=n,6000); pg.wait_for_timeout(1500)
def tap_yes(pg,o,n):
    waitfor(pg,lambda:pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-yes]');return !!e&&!e.disabled})()"),4000)
    pg.click('[data-ow="ride-start-yes"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=n,6000); pg.wait_for_timeout(1500)
def to_far(pg,o,r,k='far'):    # tap Start -> "PIN required" -> type PIN -> "too far" -> the distance confirmation is open
    first_tap(pg,o); type_go(pg,o,'4821',2); r[k]=snap(pg)
def drive(script,fn,**kw):
    res={}
    def steps(pg,o):
        try: fn(pg,o,res)
        except Exception as ex: res['exc']=repr(ex)[:300]
        res['calls']=[dict(c) for c in o['st']['start_calls']]
    o=run('driver','ok','script',steps=steps,script=script,clock=True,**kw)
    res['errs']=o['errs']; res['overflow']=o['overflow']; return res
REQ=('err','start pin required'); FAR=('err','too far from pickup (850)')
def no_stale(s): return (not s['far']) and s['yes'] is None and not s['no']
CFG=[(l,w,d) for l in ('en-US','es-CO') for w in (320,360,390) for d in (False,)]+[('en-US',390,True),('es-CO',320,True)]

# ---- A: Max's exact case, as an exact state sequence, in every language / width (+ dark) ----
for loc,w,dark in CFG:
    for variant,lockstep in (('answer',('ok','pin_locked:1')),('error',('err','start pin locked for 1 minutes'))):
        tag=f'A[{variant}] {loc} {w}{" dark" if dark else ""}'
        def f(pg,o,r):
            to_far(pg,o,r)
            tap_yes(pg,o,3); r['locked']=snap(pg)
            ff(pg,30000); r['t30']=snap(pg)
            ff(pg,35000); r['t65']=snap(pg)
            type_go(pg,o,'4821',4); r['done']=snap(pg)
        r=drive([REQ,FAR,lockstep,('ok','in_progress')],f,w=w,loc=loc,dark=dark)
        ck(f'{tag}: distance confirmation was open with Start anyway enabled before the tap',r['far']['far'] and r['far']['yes'] is True and r['far']['phase']=='confirming-distance',(r.get('exc'),r['far']))
        ck(f'{tag}: the lock CLOSES the confirmation: no dialog, no Start anyway, phase=locked, PIN entry visible and disabled, wait text shown',no_stale(r['locked']) and r['locked']['phase']=='locked' and r['locked']['inp'] is True and r['locked']['go'] is True and r['locked']['msg']!='',(r.get('exc'),r['locked']))
        ck(f'{tag}: still locked at +30 s, no dialog came back',no_stale(r['t30']) and r['t30']['inp'] is True and r['t30']['phase']=='locked',r['t30'])
        ck(f'{tag}: at +65 s unlocked on the same screen: PIN entry enabled, NO stale confirmation, wait text gone, phase=pin-entry',no_stale(r['t65']) and r['t65']['inp'] is False and r['t65']['msg']=='' and r['t65']['phase']=='pin-entry',r['t65'])
        ck(f'{tag}: PIN sent after expiry (4 calls, last carries 4821, override not set) and no page errors',len(r['calls'])==4 and r['calls'][3].get('p_pin')=='4821' and not r['calls'][3].get('p_override') and not r['errs'],(r['calls'],r['errs']))
        ck(f'{tag}: no sideways overflow',not r['overflow'])

# ---- B: every state-changing answer that arrives from the distance confirmation CLOSES it ----
B=[('wrong PIN',('ok','pin_wrong:2'),'pin-entry',lambda s:('2 tries left' in s['msg'] or 'Quedan 2 intentos' in s['msg']) and s['inp'] is False),
   ('PIN required again',REQ,'pin-entry',lambda s:s['inp'] is False),
   ('locked 15 min (answer)',('ok','pin_locked:15'),'locked',lambda s:s['inp'] is True and s['msg']!=''),
   ('arrived first',('err','arrived first'),'pin-entry',lambda s:s['msg']!=''),
   ('not paid',('err','not paid'),'pin-entry',lambda s:s['msg']!=''),
   ('not booked',('err','not booked'),'pin-entry',lambda s:s['msg']!='')]
for loc in ('en-US','es-CO'):
    for w in (320,390):
        for name,step,phase,extra in B:
            tag=f'B[{name}] {loc} {w}'
            def f(pg,o,r):
                to_far(pg,o,r); tap_yes(pg,o,3); r['after']=snap(pg); ff(pg,16*MIN); r['later']=snap(pg)
            r=drive([REQ,FAR,step],f,w=w,loc=loc)
            ck(f'{tag}: dialog closed, no Start anyway left, phase={phase}',r['far']['far'] and no_stale(r['after']) and r['after']['phase']==phase and extra(r['after']),(r.get('exc'),r['after']))
            ck(f'{tag}: 16 minutes later the closed dialog has NOT come back and entry is usable',no_stale(r['later']) and r['later']['inp'] is False and r['later']['phase']=='pin-entry',r['later'])

# ---- C: things that must NOT close the confirmation ----
def f(pg,o,r):
    to_far(pg,o,r); ff(pg,30*MIN); r['aged']=snap(pg)
    tap_yes(pg,o,3); r['net']=snap(pg)
r=drive([REQ,FAR,('err','connection reset by peer')],f)
ck('C: 30 minutes passing with no lock leaves the confirmation open (Start anyway enabled)',r['aged']['far'] and r['aged']['yes'] is True,(r.get('exc'),r['aged']))
ck('C: a network error after Start anyway keeps the confirmation OPEN with Start anyway enabled again, error text shown (user can retry)',r['net']['far'] and r['net']['yes'] is True and r['net']['phase']=='confirming-distance',r['net'])
def f(pg,o,r):
    to_far(pg,o,r); pg.click('[data-ow="ride-start-no"]'); pg.wait_for_timeout(700); r['no']=snap(pg)
    pg.evaluate("()=>window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(500); r['focus']=snap(pg)
r=drive([REQ,FAR],f)
ck('C: "Not yet" returns to PIN entry (enabled), no dialog, no Start anyway',r['no']['phase']=='pin-entry' and no_stale(r['no']) and r['no']['inp'] is False,(r.get('exc'),r['no']))
ck('C: focus/online/visibility events do not resurrect the closed dialog',no_stale(r['focus']) and r['focus']['phase']=='pin-entry',r['focus'])
# Start anyway really sends the override with the PIN and starts the ride
def f(pg,o,r):
    to_far(pg,o,r); tap_yes(pg,o,3); r['done']=snap(pg)
r=drive([REQ,FAR,('ok','in_progress')],f)
ck('C: Start anyway sends override=true with the PIN, ride started, no stale overlay, no page errors',len(r['calls'])==3 and r['calls'][2].get('p_override') is True and r['calls'][2].get('p_pin')=='4821' and no_stale(r['done']) and not r['errs'],(r.get('exc'),r['calls'],r['errs']))

# ---- D: lock arrives while the confirmation is open WITHOUT the user tapping (second lock on top of lock; lock then far arrives late) ----
def f(pg,o,r):
    first_tap(pg,o); type_go(pg,o,'1111',2); r['locked']=snap(pg)        # answer: locked 1 minute
    ff(pg,70000); r['open']=snap(pg)
    type_go(pg,o,'4821',3); r['far']=snap(pg)                               # now too far -> confirmation
    tap_yes(pg,o,4); r['lock2']=snap(pg)                                    # Start anyway -> locked 1 minute again
    ff(pg,20000); r['t20']=snap(pg); ff(pg,45000); r['t65']=snap(pg)
r=drive([REQ,('ok','pin_locked:1'),FAR,('ok','pin_locked:1')],f)
ck('D: lock -> expiry -> far -> Start anyway -> lock again: dialog closes each time, never stale',r['far']['far'] and no_stale(r['lock2']) and r['lock2']['phase']=='locked' and no_stale(r['t20']) and r['t20']['inp'] is True and no_stale(r['t65']) and r['t65']['inp'] is False and r['t65']['phase']=='pin-entry',(r.get('exc'),r))

# ---- E: backgrounded across the whole lock, with the confirmation having been open before it ----
for ev in ('visibilitychange','focus','online','pageshow'):
    def f(pg,o,r,ev=ev):
        to_far(pg,o,r); tap_yes(pg,o,3); r['a']=snap(pg)
        pg.clock.fast_forward(20*MIN)
        pg.evaluate("(e)=>{if(e==='visibilitychange')document.dispatchEvent(new Event(e));else window.dispatchEvent(new Event(e))}",ev); pg.wait_for_timeout(700); r['b']=snap(pg)
    r=drive([REQ,FAR,('ok','pin_locked:15')],f)
    ck(f'E[{ev}]: locked, then after a 20-minute jump + {ev}: PIN entry enabled, no stale dialog, no Start anyway',r['a']['phase']=='locked' and no_stale(r['b']) and r['b']['inp'] is False and r['b']['phase']=='pin-entry',(r.get('exc'),r['a'],r['b']))

# ---- F: reload mid-lock: the server decides again; the dialog does not persist across a reload ----
def f(pg,o,r):
    to_far(pg,o,r); tap_yes(pg,o,3); r['a']=snap(pg)
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(2500); r['reload']=snap(pg)
r=drive([REQ,FAR,('ok','pin_locked:15')],f)
ck('F: after a reload the screen starts fresh at idle (Start button, no dialog, no wait text) and the first tap asks the server again',r['a']['phase']=='locked' and r['reload']['phase']=='idle' and no_stale(r['reload']) and r['reload']['btn'] is False,(r.get('exc'),r['reload']))

# ---- G: switching rides resets the machine (key by ride id): covered by the reducer test (reset) ----
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
