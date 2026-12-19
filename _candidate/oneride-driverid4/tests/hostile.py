# DRIVERID4 hostile tests (exec'd inside t_id3.py with playwright `p`). Written FIRST; they fail on the DRIVERID2 card, pass on DRIVERID3.
import subprocess,tempfile,shutil,os
def card_state(pg): return st(pg)
def usable_active(pg):
    return pg.evaluate("(()=>{const a=document.activeElement,c=document.querySelector('[data-ow=ride-driver-id]');return {tag:a&&a.tagName,inCard:!!(c&&a&&c.contains(a)),dis:!!(a&&(a.disabled||a.getAttribute('aria-disabled')==='true')),ow:a&&a.getAttribute&&a.getAttribute('data-ow')}})()")
def jfill(r,row): r.fulfill(status=200,headers={'access-control-allow-origin':'*','content-type':'application/json'},body=json.dumps(row))
# ---- B1 severe 3: held replies + 8s ticks must not keep the card busy forever; the press settles at ~12s into stale/Retry
for lang in ['en','es']:
    i=ID(); i.row=S('submitted')
    br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
    ok(f'B1a {lang} pending loaded',st(pg)=='pending')
    i.hold_stat=True; n0=i.n_stat
    pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(600)
    busy=pg.get_attribute('[data-ow=driver-id-refresh]','aria-disabled')
    ok(f'B1b {lang} press -> busy, one request',busy=='true' and i.n_stat==n0+1,(busy,i.n_stat-n0))
    pg.wait_for_timeout(14500)   # past the 12s own deadline, with an 8s tick inside the window
    stale=pg.locator('[data-ow=driver-id-stale]').count()==1
    b2=pg.get_attribute('[data-ow=driver-id-refresh]','aria-disabled')
    ok(f'B1c {lang} held beyond 12s with ticks: settles to stale notice, button released',stale and b2=='false' and st(pg)=='pending',(stale,b2,st(pg)))
    ok(f'B1d {lang} ticks did not stack requests (<=3 in window)',i.n_stat-n0<=3,i.n_stat-n0)
    n1=i.n_stat; pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
    ok(f'B1e {lang} real Enter past the deadline starts a new check',i.n_stat>n1,(n1,i.n_stat))
    # immediate 503 then recovery still work
    i.hold_stat=False; i.stat_fail=503; pg.wait_for_timeout(13000)
    for r,_ in list(i.held): 
        try: r.abort()
        except Exception: pass
    i.held=[]; i.stat_fail=503; pg.wait_for_timeout(300)
    pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1200)
    ok(f'B1f {lang} immediate 503: stale kept, released',pg.locator('[data-ow=driver-id-stale]').count()==1 and pg.get_attribute('[data-ow=driver-id-refresh]','aria-disabled')=='false')
    i.stat_fail=None; pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    ok(f'B1g {lang} later success clears notice',pg.locator('[data-ow=driver-id-stale]').count()==0 and st(pg)=='pending')
    br.close()
# late reply from a timed-out flight must not overwrite newer state
i=ID(); i.row=S('submitted')
br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
i.hold_stat=True; pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(13500)
late=list(i.held); i.held=[]; i.hold_stat=False; i.row=S('declined')
pg.focus('[data-ow=driver-id-refresh]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
ok('B1h newer reply -> declined',st(pg)=='declined',st(pg))
for r,_ in late: jfill(r,S('approved',True))
pg.wait_for_timeout(1200)
ok('B1i late reply of the timed-out flight never shows Verified or overwrites declined',st(pg)=='declined' and pg.locator('[data-ow=driver-id-verified]').count()==0,st(pg)); br.close()
# first read held: error at 12s, Enter works at once
i=ID(); i.row=S('approved',True); i.hold_stat=True
br,ctx,pg,be=go(p,i); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); pg.wait_for_timeout(13500)
n1=i.n_stat; ok('B1j first read held >12s: error, not Verified',st(pg)=='error' and pg.locator('[data-ow=driver-id-verified]').count()==0)
pg.focus('[data-ow=driver-id-retry]'); i.hold_stat=False; pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
ok('B1k Retry after the deadline recovers to verified',i.n_stat>n1 and st(pg)=='verified',(i.n_stat-n1,st(pg))); br.close()
# ---- B2 minor: focus after a successful stale Retry for Start / Declined / Incomplete never lands on BODY or a dead control
for lang in ['en','es']:
    for exp,row in [('start',[]),('declined',S('declined')),('incomplete',S('created')),('retry',S('expired'))]:
        i=ID(); i.row=row
        br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
        i.stat_fail=503; pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(1500)
        okb=pg.locator('[data-ow=driver-id-stale-retry]').count()==1
        pg.focus('[data-ow=driver-id-stale-retry]'); i.stat_fail=None; pg.keyboard.press('Enter'); pg.wait_for_timeout(1800)
        a=usable_active(pg)
        ok(f'B2 {lang} {exp}: stale Retry success -> focus in card on a usable control (not BODY, not disabled)',okb and a['inCard'] and a['tag']!='BODY' and not a['dis'] and pg.locator('[data-ow=driver-id-stale]').count()==0,a)
        br.close()
# ---- B3 preview + step-1 placement
def steps(pg): return pg.evaluate("[...document.querySelectorAll('[data-ow=ride-get-approved] [data-ow^=ride-step-], [data-ow=ride-step2-wrap] [data-ow^=ride-step-], [data-ow=ride-driver-id], [data-ow=ride-apply]')].map(e=>e.getAttribute('data-ow'))")
for lang in ['en','es']:
    i=ID(); i.gate=False
    br,ctx,pg,be=go(p,i,lang,path='/rides/vehicle?preview=driverid'); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
    sq=steps(pg); ok(f'B3a {lang} preview + gate OFF: real card shows under Step 1, before car photos',st(pg)=='start' and 'ride-step-1' in sq and sq.index('ride-step-1')<sq.index('ride-driver-id')<sq.index('ride-step-2'),sq)
    ok(f'B3b {lang} preview: no gate read, a "preview" note, consent + start present',i.n_gate==0 and pg.locator('[data-ow=driver-id-preview-note]').count()==1 and pg.locator('[data-ow=identity-start]').count()==1,(i.n_gate,))
    ok(f'B3c {lang} preview: MYCAR3 "not open yet" placeholder hidden, one Step 1 heading',not pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and pg.locator('[data-ow=ride-step-1]').count()==1)
    pg.check('[data-ow=identity-consent] input'); pg.click('[data-ow=identity-start]'); pg.wait_for_timeout(1500)
    ok(f'B3d {lang} preview: Start opens the provider link once (identity-start called once, vendor navigated)',i.n_start==1 and any('vendor.invalid' in u for u in pg.vend),(i.n_start,pg.vend)); br.close()
    i=ID(); i.gate=False
    br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-car-summary]',timeout=25000); pg.wait_for_timeout(2500)
    ok(f'B3e {lang} no flag + gate OFF: no ID card, nothing read, MYCAR3 placeholder shown once under one Step 1 heading',st(pg) is None and pg.locator('[data-ow=ride-step-1]').count()==1 and pg.locator('[data-ow=ride-driver-id-preview]').is_visible() and i.n_stat==0 and i.n_start==0); br.close()
    i=ID(); i.row=[]
    br,ctx,pg,be=go(p,i,lang); pg.wait_for_selector('[data-ow=ride-driver-id]',timeout=25000); wait_state(pg)
    sq=steps(pg); ok(f'B3f {lang} gate ON no flag: Step 1 is the ID card, then Step 2 car photos',sq.index('ride-step-1')<sq.index('ride-driver-id')<sq.index('ride-step-2') and pg.locator('[data-ow=driver-id-preview-note]').count()==0,sq); br.close()
# guest never sees the card even with the flag
i=ID(); br,ctx,pg,be=go(p,i,'en',guest=True,path='/rides/vehicle?preview=driverid'); pg.wait_for_timeout(4000)
ok('B3g guest + preview flag: no card, no status request',st(pg) is None and i.n_stat==0 and i.n_start==0); br.close()
# ---- B4 apply script: refuses bad inputs BEFORE any write; leaves nothing behind
ROOT=os.environ.get('OW_REPO','/home/claude/id4/live'); SC=os.path.join(ROOT,'_candidate/oneride-driverid4/patch/apply_id4.py')
def trial(name,mut,expect_fail=True,vehname='Vehicle-Car10.js'):
    tmp=tempfile.mkdtemp(prefix='id4t_')
    try:
        for f in ['index-WguBc3sX.js','app-version.json','Vehicle-Car10.js']: shutil.copy(os.path.join(ROOT,f),tmp)
        mut(tmp); before=sorted(os.listdir(tmp))
        r=subprocess.run(['python3',SC,tmp,vehname,'20261219114000-driverid4'],capture_output=True,text=True)
        after=sorted(os.listdir(tmp))
        good=(r.returncode!=0 and after==before and 'REFUSED' in (r.stderr+r.stdout)) if expect_fail else (r.returncode==0)
        ok(f'B4 apply script: {name}',good,(r.returncode,(r.stderr or r.stdout)[:120],set(after)-set(before)))
    finally: shutil.rmtree(tmp,ignore_errors=True)
def noop(t): pass
def drop_send(t):
    f=os.path.join(t,'Vehicle-Car10.js'); s=open(f).read().replace('"data-ow": "ride-apply-send"','"data-ow": "ride-apply-sendX"'); open(f,'w').write(s)
def dup_send(t):
    f=os.path.join(t,'Vehicle-Car10.js'); s=open(f).read(); open(f,'w').write(s+'\n// "data-ow": "ride-apply-send"\n')
def host_other(t):
    f=os.path.join(t,'index-WguBc3sX.js'); s=open(f).read().replace('Vehicle-Car10.js','Vehicle-Car9.js'); open(f,'w').write(s)
def host_one_ref(t):
    f=os.path.join(t,'index-WguBc3sX.js'); s=open(f).read().replace('Vehicle-Car10.js','Vehicle-CarX.js',1); open(f,'w').write(s)
def no_slot(t):
    f=os.path.join(t,'Vehicle-Car10.js'); s=open(f).read().replace('DRIVER-ID-SLOT','NO-SLOT'); open(f,'w').write(s)
def no_q0(t):
    f=os.path.join(t,'index-WguBc3sX.js'); s=open(f).read().replace('async function N(){var E,P,T;','async function N2(){var E,P,T;'); open(f,'w').write(s)
trial('good input applies',noop,False)
trial('combined Send missing -> refused, no files',drop_send)
trial('two combined Sends -> refused, no files',dup_send)
trial('host points at a different Vehicle chunk -> refused, no files',host_other)
trial('host references the chunk only once -> refused, no files',host_one_ref)
trial('slot anchor missing -> refused, no files',no_slot)
trial('shell Q0 anchor missing -> refused, no files',no_q0)
trial('absent input chunk name -> refused, no files',noop,True,'Vehicle-Nope.js')
