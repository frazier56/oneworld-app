# Virtual-clock run of the start-PIN v2 client (lock/wait states derived from absolute deadlines + a ticking clock). Real Chromium, synthetic sessions.
# Usage: PORT=<p> python3 browser_startpin2_clock.run.py <full production tree>   -> PASS/FAIL lines, exit 1 on any failure.
import sys,os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'harness_clock.py')).read())
MIN=60000
def st_of(pg):
    return pg.evaluate("""()=>{const i=document.querySelector('[data-ow=ride-start-pin-input]'),g=document.querySelector('[data-ow=ride-start-pin-go]'),m=document.querySelector('[data-ow=ride-start-msg]'),b=document.querySelector('[data-ow=ride-start-btn]');
      return {inp:i?i.disabled:null,go:g?g.disabled:null,msg:m?m.innerText:'',btn:b?b.disabled:null,body:document.body.innerText}}""")
def first_tap(pg,o):
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=1); pg.wait_for_timeout(700)
def ff(pg,ms):
    pg.clock.fast_forward(ms); pg.wait_for_timeout(500)
def type_go(pg,o,pin='1111',n=None):
    waitfor(pg,lambda:pg.evaluate("(()=>{const e=document.querySelector('[data-ow=ride-start-pin-input]');return !!e&&!e.disabled})()"),4000)
    pg.fill('[data-ow="ride-start-pin-input"]',pin)
    pg.click('[data-ow="ride-start-pin-go"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=(n or len(o['st']['start_calls'])+1),6000); pg.wait_for_timeout(1200)
def drive(script,fn,**kw):
    res={}
    def steps(pg,o):
        try: fn(pg,o,res)
        except Exception as ex: res['exc']=repr(ex)[:300]
        res['calls']=[dict(c) for c in o['st']['start_calls']]
    o=run('driver','ok','script',steps=steps,script=script,clock=True,**kw)
    res['errs']=o['errs']; res['overflow']=o['overflow']; return res

# ---- T1: Max's exact case: a one-minute lock must recover on the SAME open screen (65 virtual seconds later) ----
for loc in ('en-US','es-CO'):
    for w in (320,390):
        tag=f'T1 {loc} {w}'
        def f(pg,o,r):
            first_tap(pg,o); r['a']=st_of(pg)
            ff(pg,30000); r['b']=st_of(pg)
            ff(pg,35000); r['c']=st_of(pg)
            type_go(pg,o,'4821',n=2); r['d']=st_of(pg)
        r=drive([('err','start pin locked for 1 minutes'),('ok','in_progress')],f,w=w,loc=loc)
        ck(f'{tag}: locked on the first answer (input and Start disabled, wait text shown)',r['a']['inp'] is True and r['a']['go'] is True and ('Try again in' in r['a']['msg'] or 'Intente de nuevo en' in r['a']['msg']),(r.get('exc'),r['a']))
        ck(f'{tag}: still locked at +30 s',r['b']['inp'] is True,r['b'])
        ck(f'{tag}: unlocked at +65 s on the same screen, wait text gone',r['c']['inp'] is False and r['c']['msg']=='' ,r['c'])
        ck(f'{tag}: next Start attempt IS sent to the server with the PIN (2 calls total), server answered, ride started',len(r['calls'])==2 and r['calls'][1].get('p_pin')=='4821' and not r['errs'],(r['calls'],r['errs']))
        ck(f'{tag}: no sideways overflow while locked',not r['overflow'])

# ---- T2: every transition: locked(15) -> countdown -> expired -> wrong -> locked again (extended) -> expired -> right ----
def f(pg,o,r):
    first_tap(pg,o)                                   # call1: pin required
    type_go(pg,o,'1111',n=2); r['locked1']=st_of(pg) # call2: pin_locked:15
    ff(pg,2*MIN); r['t2']=st_of(pg)                   # +2 min
    ff(pg,12*MIN+30000); r['t14_5']=st_of(pg)         # +14.5 min: still locked
    ff(pg,31000); r['t15_1']=st_of(pg)                # +15 min 1 s: unlocked
    type_go(pg,o,'2222',n=3); r['wrong']=st_of(pg)    # call3: pin_wrong:2 (lock cleared, message from this answer)
    type_go(pg,o,'3333',n=4); r['locked2']=st_of(pg)  # call4: pin_locked:15 again
    ff(pg,14*MIN+50000); r['t2_14_8']=st_of(pg)       # still locked (extended)
    ff(pg,12000); r['t2_15']=st_of(pg)
    type_go(pg,o,'4821',n=5); r['done']=st_of(pg)     # call5: in_progress
r=drive([('err','start pin required'),('ok','pin_locked:15'),('ok','pin_wrong:2'),('ok','pin_locked:15'),('ok','in_progress')],f)
ck('T2: lock from pin_locked:15 shows 15 minutes, input and Start disabled',r['locked1']['inp'] is True and '15 minutes' in r['locked1']['msg'],(r.get('exc'),r['locked1']))
ck('T2: countdown follows the clock (+2 min => 13 minutes)','13 minutes' in r['t2']['msg'],r['t2'])
ck('T2: at +14.5 min still locked and says less than a minute',r['t14_5']['inp'] is True and 'less than a minute' in r['t14_5']['msg'],r['t14_5'])
ck('T2: at +15 min 1 s unlocked, entry enabled, wait text gone',r['t15_1']['inp'] is False and r['t15_1']['msg']=='',r['t15_1'])
ck('T2: then a wrong PIN shows tries left (lock cleared by the new answer)','2 tries left' in r['wrong']['msg'] and r['wrong']['inp'] is False,r['wrong'])
ck('T2: a further wrong PIN that the server answers with pin_locked:15 EXTENDS the lock (disabled again, 15 minutes)',r['locked2']['inp'] is True and '15 minutes' in r['locked2']['msg'],r['locked2'])
ck('T2: extended lock still holds at +14 min 50 s, opens after +15 min',r['t2_14_8']['inp'] is True and r['t2_15']['inp'] is False,(r['t2_14_8'],r['t2_15']))
ck('T2: right PIN after the last unlock is sent and accepted (5 calls, last carries 4821, no page errors)',len(r['calls'])==5 and r['calls'][-1].get('p_pin')=='4821' and not r['errs'],(r['calls'],r['errs']))

# ---- T3: tab backgrounded across the whole wait (one big jump) + the return events ----
for ev in ('visibilitychange','focus','online','pageshow'):
    def f(pg,o,r,ev=ev):
        first_tap(pg,o); r['a']=st_of(pg)
        pg.evaluate("()=>{window.__ow_hidden=!0}")
        pg.clock.fast_forward(20*MIN)                  # one jump of 20 minutes (the timers fire once)
        pg.evaluate("(e)=>{if(e==='visibilitychange')document.dispatchEvent(new Event(e));else window.dispatchEvent(new Event(e))}",ev); pg.wait_for_timeout(600); r['b']=st_of(pg)
    r=drive([('err','start pin locked for 14 minutes')],f)
    ck(f'T3 [{ev}]: locked at first, unlocked after a 20-minute jump and the {ev} event',r['a']['inp'] is True and r['b']['inp'] is False and r['b']['msg']=='',(r.get('exc'),r['a'],r['b']))

# ---- T4: reload mid-lock: the SERVER decides again (13 minutes left) ----
def f(pg,o,r):
    first_tap(pg,o); r['a']=st_of(pg)
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(2500)
    pg.click('[data-ow="ride-start-btn"]'); waitfor(pg,lambda:len(o['st']['start_calls'])>=2); pg.wait_for_timeout(800); r['b']=st_of(pg)
r=drive([('err','start pin locked for 14 minutes'),('err','start pin locked for 13 minutes')],f)
ck('T4: after a reload the first tap goes to the server again and shows the server\'s 13 minutes',r['a']['inp'] is True and r['b']['inp'] is True and '13 minutes' in r['b']['msg'],(r.get('exc'),r['b']))

# ---- T5: clock skew: device clock jumps forward / backward; server stays authoritative ----
def f(pg,o,r):
    first_tap(pg,o)
    pg.clock.set_system_time(__import__('datetime').datetime.now()+__import__('datetime').timedelta(minutes=30)); pg.wait_for_timeout(1500); r['fwd']=st_of(pg)
    type_go(pg,o,'1111',n=2); r['again']=st_of(pg)     # server says: still locked 3 minutes
    pg.clock.set_system_time(__import__('datetime').datetime.now()-__import__('datetime').timedelta(hours=3)); pg.wait_for_timeout(1500); r['back']=st_of(pg)
    ff(pg,3*MIN+5000); r['expired']=st_of(pg)
r=drive([('err','start pin locked for 14 minutes'),('err','start pin locked for 3 minutes')],f)
ck('T5: device clock moved +30 min: unlocks early, never stuck',r['fwd']['inp'] is False,(r.get('exc'),r['fwd']))
ck('T5: server authoritative: the attempt is sent, server still locked => lock returns with the server\'s 3 minutes',r['again']['inp'] is True and '3 minutes' in r['again']['msg'] or 'less than a minute' in r['again']['msg'],r['again'])
ck('T5: device clock moved back 3 h: the countdown still ends on the monotonic clock (unlocks after +3 min 5 s)',r['expired']['inp'] is False,(r['back'],r['expired']))

# ---- T6: other wait states do not wedge the screen ----
def f(pg,o,r):
    first_tap(pg,o); type_go(pg,o,'1111',n=2); r['w']=st_of(pg)
    ff(pg,20*MIN); r['x']=st_of(pg)
r=drive([('err','start pin required'),('ok','pin_wrong:3')],f)
ck('T6: "N tries left" is shown after a wrong PIN and never disables the box, even after time passes','3 tries left' in r['w']['msg'] and r['w']['inp'] is False and r['x']['inp'] is False,(r.get('exc'),r['w'],r['x']))

# ---- T7: RIDER PIN card: refreshed when the screen comes back; a failed refresh never hides a good PIN; a failed first read recovers by itself ----
def rider(pscript,fn):
    res={}
    def steps(pg,o):
        try: fn(pg,o,res)
        except Exception as ex: res['exc']=repr(ex)[:300]
        res['n']=o['st']['pin_calls']
    o=run('rider','script','old',steps=steps,pscript=pscript,clock=True); res['errs']=o['errs']; return res
def body(pg): return pg.inner_text('body')
def f(pg,o,r):
    r['a']=body(pg); pg.evaluate("()=>window.dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1200); r['b']=body(pg)
r=rider(['fail','ok'],f)
ck('T7: failed first read shows PIN unavailable, then the online event repairs it with no tap','PIN unavailable' in r['a'] and '4821' in r['b'] and 'PIN unavailable' not in r['b'],(r.get('exc'),r['a'][-120:],r['b'][-120:]))
def f(pg,o,r):
    r['a']=body(pg); pg.evaluate("()=>window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(1200); r['b']=body(pg)
r=rider(['ok','fail'],f)
ck('T7: a failed quiet refresh keeps the good PIN on screen (never empty, never wrong)','4821' in r['a'] and '4821' in r['b'] and 'PIN unavailable' not in r['b'],(r.get('exc'),r['b'][-150:]))
def f(pg,o,r):
    r['a']=body(pg); pg.evaluate("()=>document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1200); r['b']=body(pg)
r=rider(['ok','none'],f)
ck('T7: when the service later says no PIN (ride moved on) the card disappears','4821' in r['a'] and '4821' not in r['b'] and 'Your start PIN' not in r['b'],(r.get('exc'),r['b'][-150:]))
print(f'{ok} pass {bad} fail'); sys.exit(1 if bad else 0)
