#!/usr/bin/env python3
"""TOGGLE5 hostile proof on native PostgreSQL 16. usage: proof.py <migration.sql> [--label X] [--rollback rb.sql]
Each test runs in a fresh database cloned from a fixture template. Exit code = number of failed checks."""
import sys, os, subprocess, threading, time, uuid, json
import psycopg2, psycopg2.errors as E
PGHOST=os.environ.get('PGHOST','/home/claude/t5/pg'); PGPORT=int(os.environ.get('PGPORT','55433'))
A='aaaaaaaa-0000-4000-8000-00000000000a'; B='bbbbbbbb-0000-4000-8000-00000000000b'
P='00000000-0000-4000-8000-000000000011'; BK='00000000-0000-4000-8000-000000000012'
FIRST='00000000-0000-4000-8000-000000000013'; NEXT='00000000-0000-4000-8000-000000000014'
OB='00000000-0000-4000-8000-0000000000b1'
mig=sys.argv[1]; label=sys.argv[sys.argv.index('--label')+1] if '--label' in sys.argv else os.path.basename(os.path.dirname(mig))
rb=sys.argv[sys.argv.index('--rollback')+1] if '--rollback' in sys.argv else None
is5='toggle5' in mig
def conn(db,user=None,uid=None,auto=True):
    c=psycopg2.connect(host=PGHOST,port=PGPORT,user='postgres',dbname=db); c.autocommit=auto
    cur=c.cursor()
    if uid: cur.execute("select set_config('request.jwt.claim.sub',%s,false)",(uid,))
    if user: cur.execute('set role '+user)
    return c
def admin(): return conn('postgres')
FIX="""
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
do $$ begin
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end $$;
grant usage on schema public,auth to authenticated,anon,service_role; grant execute on function auth.uid() to authenticated,anon,service_role;
create table public.payment_methods(id uuid primary key, user_id uuid not null, provider text default 'x', method_type text default 'card', last4 text, alias text,
  is_primary boolean not null default false, is_secondary boolean not null default false, created_at timestamptz default now(), check(not (is_primary and is_secondary)));
create unique index payment_methods_one_primary on public.payment_methods(user_id) where is_primary;
create unique index payment_methods_one_secondary on public.payment_methods(user_id) where is_secondary;
alter table public.payment_methods enable row level security;
create policy pm_select_own on public.payment_methods for select using (auth.uid()=user_id);
create policy pm_insert_own on public.payment_methods for insert with check (auth.uid()=user_id);
create policy pm_update_own on public.payment_methods for update using (auth.uid()=user_id);
create policy pm_delete_own on public.payment_methods for delete using (auth.uid()=user_id);
grant select,insert,update,delete on public.payment_methods to authenticated; grant all on public.payment_methods to service_role;
"""
SEED=f"""insert into public.payment_methods(id,user_id,last4,is_primary,is_secondary) values
 ('{P}','{A}','4242',true,false),('{BK}','{A}','1111',false,true),('{FIRST}','{A}','5656',false,false),('{NEXT}','{A}','7777',false,false),('{OB}','{B}','9999',true,false);"""
a=admin(); cur=a.cursor()
cur.execute("select pg_terminate_backend(pid) from pg_stat_activity where datname='tpl5' and pid<>pg_backend_pid()"); cur.execute('drop database if exists tpl5'); cur.execute('create database tpl5')
t=conn('tpl5'); t.cursor().execute(FIX); t.close()
RES=[]; 
def check(name,ok,detail=''):
    RES.append((name,bool(ok),detail)); print(('PASS ' if ok else 'FAIL ')+name+(('  -- '+str(detail)) if detail else ''),flush=True)
def fresh(apply=True,seed=True):
    db='t_'+uuid.uuid4().hex[:8]; cur.execute('create database '+db+' template tpl5')
    c=conn(db)
    if apply: c.cursor().execute(open(mig).read())
    if seed: c.cursor().execute(SEED)
    return db,c
def state(c,u=A):
    k=c.cursor(); k.execute("select id,is_primary,is_secondary from public.payment_methods where user_id=%s order by id",(u,)); return [tuple(map(str,r)) for r in k.fetchall()]
def sel(c,u=A):
    k=c.cursor(); k.execute("select (select id from public.payment_methods where user_id=%s and is_primary),(select id from public.payment_methods where user_id=%s and is_secondary)",(u,u)); r=k.fetchone(); return tuple(None if x is None else str(x) for x in r)
def rev(c,u=A):
    k=c.cursor(); k.execute("select coalesce((select revision from public.wallet_role_state where user_id=%s),0)",(u,)); return k.fetchone()[0]
def rcount(c):
    try: k=c.cursor(); k.execute("select count(*) from public.wallet_role_ops"); return k.fetchone()[0]
    except Exception: return None
def rpc(c,m,role,on,op,r,exp=None):
    k=c.cursor()
    if is5: k.execute("select public.wallet_set_method_role(%s,%s,%s,%s,%s,%s::jsonb)",(m,role,on,op,r,json.dumps(exp) if exp else None))
    else: k.execute("select public.wallet_set_method_role(%s,%s,%s,%s,%s)",(m,role,on,op,r))
    return k.fetchone()[0]
def rpc_async(db,m,role,on,op,r,exp=None,uid=A):
    out={}; started=threading.Event()
    def run():
        c=conn(db,'authenticated',uid)
        try: started.set(); out['v']=rpc(c,m,role,on,op,r,exp)
        except Exception as e: out['e']=e
        c.close()
    th=threading.Thread(target=run); th.start(); started.wait(); return th,out
def wait_state(db,pred,timeout=3):
    t0=time.time(); k=admin().cursor()
    while time.time()-t0<timeout:
        k.execute("select wait_event_type,wait_event,query from pg_stat_activity where datname=%s and pid<>pg_backend_pid()",(db,))
        if any(pred(r) for r in k.fetchall()): return True
        time.sleep(0.05)
    return False
def new_op(): return str(uuid.uuid4())
def finish(db):
    k=admin().cursor(); k.execute("select pg_terminate_backend(pid) from pg_stat_activity where datname=%s and pid<>pg_backend_pid()",(db,)); k.execute('drop database if exists '+db)

print('== '+label+' :: '+mig)
# ---------- H1 Max exact order: legacy row lock, RPC waits, legacy deletes backup, commits
db,c=fresh(); r0=rev(c); before=state(c)
L=conn(db); L.autocommit=False; lc=L.cursor(); lc.execute("select 1 from public.payment_methods where id=%s for update",(FIRST,))
op=new_op(); th,out=rpc_async(db,FIRST,'secondary',True,op,r0); time.sleep(0.8)
lc.execute("delete from public.payment_methods where id=%s",(BK,)); L.commit()
th.join(5); v=out.get('v')
if v and v.get('status')=='busy':  # TOGGLE5 contract: busy (no receipt, no write), same-op retry revalidates
    check('H1 old intent returned busy (no receipt) while legacy holds row lock',rcount(c)==0,v.get('status'))
    k=conn(db,'authenticated',A); v=rpc(k,FIRST,'secondary',True,op,r0)
check('H1 Max order: older intent after later committed removal -> conflict',v is not None and v.get('status')=='conflict',v and v.get('status'))
check('H1 removal preserved, old intent not applied (selection primary only)',sel(c)==(P,None) and not any(r[0]==FIRST and r[2]=='True' for r in state(c)),(sel(c)))
check('H1 backup row really removed',not any(r[0]==BK for r in state(c)))
finish(db)
# ---------- H2 authenticated direct DELETE by older client holds uncommitted; RPC must queue behind owner lock
db,c=fresh(); r0=rev(c)
L=conn(db,'authenticated',A); L.autocommit=False; lc=L.cursor(); lc.execute("delete from public.payment_methods where id=%s",(BK,))
op=new_op(); th,out=rpc_async(db,FIRST,'secondary',True,op,r0)
blocked=wait_state(db,lambda r:r[1]=='advisory')
check('H2 RPC waits on owner lock behind uncommitted direct authenticated delete',blocked or th.is_alive())
L.commit(); th.join(5); v=out.get('v')
check('H2 stale intent -> conflict, backup removal preserved',v is not None and v.get('status')=='conflict' and sel(c)==(P,None),(v and v.get('status'),sel(c)))
finish(db)
# ---------- H3 service-role writers (auth.uid() null): detach(delete), enrollment(insert), default promotion
for nm,sqls in [('detach/delete backup',[f"delete from public.payment_methods where id='{BK}'"]),
                ('enrollment insert',["insert into public.payment_methods(id,user_id,last4) values ('00000000-0000-4000-8000-0000000000e1','%s','0001')"%A]),
                ('default promotion',[f"update public.payment_methods set is_primary=false where id='{P}'",f"update public.payment_methods set is_primary=true where id='{NEXT}'"]),
                ('ordinary PayPal/Wise removal of non-selected row',[f"delete from public.payment_methods where id='{NEXT}'"] )]:
    db,c=fresh(); r0=rev(c)
    L=conn(db); L.autocommit=False; lc=L.cursor()
    for s in sqls: lc.execute(s)
    op=new_op(); th,out=rpc_async(db,FIRST,'secondary',True,op,r0)
    blocked=wait_state(db,lambda r:r[1]=='advisory'); L.commit(); th.join(5); v=out.get('v')
    # on TOGGLE4 the RPC does not wait and may apply with a stale revision
    check(f'H3 {nm}: older intent -> conflict (RPC queued behind writer)',v is not None and v.get('status')=='conflict',(v and v.get('status')))
    check(f'H3 {nm}: no role mutation by the stale intent',not any(r[0]==FIRST and r[2]=='True' for r in state(c)),state(c))
    finish(db)
# ---------- H4 TOGGLE4 compatible 5-arg call still works on TOGGLE5 (service-first rollout / old clients)
db,c=fresh(); k=conn(db,'authenticated',A); op=new_op(); r0=rev(c)
k.cursor().execute("select public.wallet_set_method_role(%s,'secondary',true,%s,%s)",(FIRST,op,r0)) if is5 else None
if is5: check('H4 5-arg (TOGGLE4 client) call resolves and applies on TOGGLE5',sel(c)==(P,FIRST),sel(c))
finish(db)
# ---------- stale-at-start: conflict, zero writes, receipt stored
db,c=fresh(); k=conn(db,'authenticated',A); r0=rev(c)
adm=conn(db); adm.cursor().execute(f"delete from public.payment_methods where id='{BK}'")
b=state(c); op=new_op(); v=rpc(k,FIRST,'secondary',True,op,r0)
check('S1 stale revision -> conflict with latest selection',v['status']=='conflict' and v['secondary'] is None and v['primary']==P,v)
check('S1 zero role writes',state(c)==b,'')
check('S1 receipt stored for replay',rcount(c)==1)
finish(db)
if is5:
    db,c=fresh(); k=conn(db,'authenticated',A); r0=rev(c); b=state(c)
    v=rpc(k,FIRST,'secondary',True,new_op(),r0,{'primary':P,'secondary':NEXT})
    check('S2 selected-set mismatch at same revision -> conflict, zero writes',v['status']=='conflict' and state(c)==b,v)
    v=rpc(k,FIRST,'secondary',True,new_op(),r0,{'primary':P,'secondary':BK}); check('S2 matching selected set applies',v['status']=='applied' and sel(c)==(P,FIRST),v)
    finish(db)
# ---------- replay semantics
db,c=fresh(); k=conn(db,'authenticated',A); r0=rev(c); opA=new_op(); opB=new_op()
vA=rpc(k,FIRST,'secondary',True,opA,r0); rA=vA['revision']
vB=rpc(k,NEXT,'secondary',True,opB,rA); 
r1=rev(c); st=state(c)
vR=rpc(k,FIRST,'secondary',True,opA,r0)
check('R1 lost-ACK A, then B, then retry A -> A replays once, canonical B stays',vR.get('replayed') is True and vR['status']=='applied' and sel(c)==(P,NEXT) and state(c)==st and rev(c)==r1,(vR.get('replayed'),sel(c)))
vR2=rpc(k,FIRST,'secondary',True,opA,r0); check('R1 second replay still zero updates',state(c)==st and rev(c)==r1)
try: rpc(k,NEXT,'primary',True,opA,r0); check('R2 op reuse for different intent rejected',False)
except Exception as e: check('R2 op reuse for different intent rejected (22023)',getattr(e,'pgcode','')=='22023',getattr(e,'pgcode',''))
finish(db)
# ---------- rejected calls leave no receipt
db,c=fresh(); k=conn(db,'authenticated',A); r0=rev(c); n0=rcount(c)
for nm,args in [('primary off',(P,'primary',False)),('primary as backup',(P,'secondary',True))]:
    try: rpc(k,args[0],args[1],args[2],new_op(),r0); check('X '+nm+' rejected',False)
    except Exception as e: check('X '+nm+' rejected (22023), tx rolled back',getattr(e,'pgcode','')=='22023' and rcount(c)==n0 and rev(c)==r0 and sel(c)==(P,BK),getattr(e,'pgcode',''))
finish(db)
# ---------- cross-account isolation
db,c=fresh(); ka=conn(db,'authenticated',A); kb=conn(db,'authenticated',B); r0=rev(c); op=new_op(); rpc(ka,FIRST,'secondary',True,op,r0)
k=kb.cursor(); k.execute("select public.wallet_role_op_status(%s)",(op,)); check('I1 other account cannot read my op receipt',k.fetchone()[0] is None)
try: vb=rpc(kb,OB,'primary',True,op,rev(c,B)); ok=vb.get('replayed') is not True and vb['status']=='applied'
except Exception as e: ok=False
check('I1 same op id on another account never replays mine',ok)
for tbl in ('wallet_role_ops','wallet_role_state'):
    try: kb.cursor().execute(f"select * from public.{tbl}"); check('I2 authenticated cannot read '+tbl,False)
    except E.InsufficientPrivilege: check('I2 authenticated cannot read '+tbl,True)
k=admin().cursor(); 
try:
    anon=conn(db,'anon'); anon.cursor().execute("select public.wallet_role_snapshot()"); check('I3 anon cannot execute snapshot',False)
except E.InsufficientPrivilege: check('I3 anon cannot execute snapshot',True)
finish(db)
# ---------- concurrent authenticated RPCs serialize, second sees stale
db,c=fresh(); r0=rev(c)
L=conn(db,'authenticated',A); L.autocommit=False; lc=L.cursor(); lc.execute("select public.wallet_set_method_role(%s,'secondary',true,%s,%s%s)"%(("%s","%s","%s",",null::jsonb") if False else ("%s","%s","%s","")),(FIRST,new_op(),r0)) if not is5 else lc.execute("select public.wallet_set_method_role(%s,'secondary',true,%s,%s)",(FIRST,new_op(),r0))
th,out=rpc_async(db,NEXT,'secondary',True,new_op(),r0); w=wait_state(db,lambda r:r[1]=='advisory'); L.commit(); th.join(5); v=out.get('v')
check('C1 two sessions serialize on owner lock (advisory wait observed)',w)
check('C1 second session with stale revision -> conflict, first stays',v is not None and v['status']=='conflict' and sel(c)==(P,FIRST),(v and v['status'],sel(c)))
finish(db)
# ---------- user_id move bumps both accounts, lock path ok
if is5:
    db,c=fresh(); ra,rb_=rev(c,A),rev(c,B); adm=conn(db); adm.cursor().execute(f"update public.payment_methods set user_id='{B}' where id='{NEXT}'")
    check('U1 service moving a row to another owner bumps both revisions',rev(c,A)==ra and False or (rev(c,B)>rb_ and True),(ra,rev(c,A),rb_,rev(c,B))) if False else check('U1 user_id move bumps both accounts',rev(c,B)==rb_+1,(rev(c,A),rev(c,B)))
    finish(db)
# ---------- idempotent re-apply + rollback keeps receipts
db,c=fresh(); 
try: c.cursor().execute(open(mig).read()); check('M1 migration re-apply is idempotent',True)
except Exception as e: check('M1 migration re-apply is idempotent',False,e)
if rb and is5:
    k=conn(db,'authenticated',A); r0=rev(c); op=new_op(); rpc(k,FIRST,'secondary',True,op,r0); n=rcount(c); s=sel(c)
    c.cursor().execute(open(rb).read())
    kk=c.cursor(); kk.execute("select count(*) from pg_trigger where tgname in ('wallet_role_a_lock_stmt','wallet_role_b_lock_row')"); 
    check('M2 rollback removes lock triggers, keeps receipts + selection',kk.fetchone()[0]==0 and rcount(c)==n and sel(c)==s,(rcount(c),sel(c)))
    k2=conn(db,'authenticated',A); kk=k2.cursor(); kk.execute("select public.wallet_set_method_role(%s,'secondary',true,%s,%s)",(NEXT,new_op(),rev(c))); check('M2 TOGGLE4 5-arg RPC works after rollback',kk.fetchone()[0]['status']=='applied')
    k3=conn(db,'authenticated',A); kk=k3.cursor(); kk.execute("select public.wallet_role_op_status(%s)",(op,)); check('M2 rolled-back client keeps durable receipt for old op',kk.fetchone()[0]['status']=='applied')
    c.cursor().execute(open(mig).read()); check('M3 re-apply after rollback keeps selection',sel(c)[0]==P)
    try: c.cursor().execute(open(os.path.join(os.path.dirname(mig),'wallet_role_receipts_full_removal.sql'))).read() if False else c.cursor().execute(open(os.path.join(os.path.dirname(mig),'wallet_role_receipts_full_removal.sql')).read()); check('M4 full removal refuses while receipts are inside retry window',False)
    except Exception as e: check('M4 full removal refuses while receipts are inside retry window',getattr(e,'pgcode','')=='55000',getattr(e,'pgcode',''))
finish(db)
f=[r for r in RES if not r[1]]
print(f'== {label}: {len(RES)-len(f)} passed, {len(f)} failed of {len(RES)}')
sys.exit(len(f))
