import psycopg2, psycopg2.extras, json, sys, threading, time, subprocess, uuid
DSN="host=/tmp/cf11sock port=54411 user=postgres dbname=%s"
R=[]
def ck(n,ok,info=''):
    R.append((n,bool(ok))); print(('PASS ' if ok else 'FAIL ')+n+((' :: '+str(info)) if not ok and info!='' else ''),flush=True)
def admin(db='postgres'):
    c=psycopg2.connect(DSN%db); c.autocommit=True; return c
def fresh(mig=True):
    a=admin(); cu=a.cursor(); cu.execute("drop database if exists cf11t with (force)"); cu.execute("create database cf11t"); a.close()
    c=admin('cf11t'); cu=c.cursor(); cu.execute(open('fixture.sql').read())
    if mig: cu.execute(open('CARFLOW11_migration.sql').read())
    return c
UA=str(uuid.UUID('11111111-1111-4111-8111-111111111111')); UB=str(uuid.UUID('22222222-2222-4222-8222-222222222222'))
VA=str(uuid.UUID('aaaaaaaa-0000-4000-8000-00000000000a')); VB=str(uuid.UUID('bbbbbbbb-0000-4000-8000-00000000000b'))
def sess(uid,auto=True):
    c=psycopg2.connect(DSN%'cf11t'); c.autocommit=auto; cu=c.cursor()
    cu.execute("set role authenticated"); cu.execute("select set_config('request.jwt.claim.sub',%s,false)",(uid,)); return c,cu
def q(cu,sql,args=None):
    cu.execute(sql,args); 
    try: return cu.fetchall()
    except psycopg2.ProgrammingError: return None
def create(cu,op,veh,er,erv,to,lx,why):
    return q(cu,"select public.ride_car_class_request_create_v2(%s,%s,%s,%s,%s,%s,%s)",(op,veh,er,erv,to,lx,why))[0][0]
def cancel(cu,op,veh,er,erv):
    return q(cu,"select public.ride_car_class_request_cancel_v2(%s,%s,%s,%s)",(op,veh,er,erv))[0][0]
def pend(adm,veh=VA):
    adm.execute("select id,rev,reason,to_class,status from public.ride_car_class_requests where vehicle_id=%s order by created_at",(veh,)); return adm.fetchall()
def U(): return str(uuid.uuid4())
def setup(c):
    a=c.cursor(); a.execute("insert into public.ride_vehicles(id,owner_id,make,model,year,confirmed_class) values (%s,%s,'Kia','Rio',2018,'regular'),(%s,%s,'Mazda','3',2019,'regular')",(VA,UA,str(uuid.uuid4()),UB)); return a
def main():
    c=fresh(); adm=setup(c)
    s,cu=sess(UA)
    # V1 happy create + receipt
    op1=U(); r=create(cu,op1,VA,None,None,'comfort',False,'first reason')
    ck('v1 create applied, rev 1',r['state']=='applied' and r['rev']==1 and not r['replayed'],r)
    rid=r['request_id']
    adm.execute("select state,request_rev from public.ride_car_class_request_ops where op_id=%s",(op1,)); ck('v1 receipt stored with the write',adm.fetchone()==('applied',1))
    # V2 ack loss: same op again returns ORIGINAL result, no second write
    n0=len(pend(adm)); r2=create(cu,op1,VA,None,None,'comfort',False,'first reason')
    ck('v2 replay of applied op returns original, flagged replayed',r2['state']=='applied' and r2['replayed'] and r2['request_id']==rid and r2['rev']==1,r2)
    ck('v2 replay wrote nothing',len(pend(adm))==n0 and pend(adm)[0][1]==1,pend(adm))
    # V3 receipt-first: independent same-owner edit (legacy client) advances rev, then replay of op1 still original
    q(cu,"select public.ride_car_class_request_create('comfort',null,'independent edit')")
    ck('v3 independent edit advanced rev',pend(adm)[0][1]==2 and pend(adm)[0][2]=='independent edit',pend(adm))
    r3=create(cu,op1,VA,None,None,'comfort',False,'first reason')
    ck('v3 replay before inspecting later row: still original applied, current shows the later edit',r3['state']=='applied' and r3['replayed'] and r3['rev']==1 and r3['current']['reason']=='independent edit',r3)
    # V4 same-car reason-only conflict (Max's case): client based on rev1, row now rev2 with other reason
    op2=U(); r4=create(cu,op2,VA,rid,1,'comfort',False,'my edited reason')
    ck('v4 stale expected rev -> conflict, no write',r4['state']=='conflict' and r4['why']=='request_changed' and pend(adm)[0][2]=='independent edit' and pend(adm)[0][1]==2,(r4,pend(adm)))
    ck('v4 conflict returns latest row so the client can show it',r4['current']['reason']=='independent edit' and r4['current']['rev']==2)
    # V5 conflict is stable: the same op id never applies later, even when the row matches again
    r5=create(cu,op2,VA,rid,2,'comfort',False,'my edited reason')
    ck('v5 same op id after conflict stays conflict (stable receipt)',r5['state']=='conflict' and r5['replayed'],r5)
    ck('v5 still no write',pend(adm)[0][2]=='independent edit')
    # V6 correct expected applies in place and bumps rev
    op3=U(); r6=create(cu,op3,VA,rid,2,'comfort',False,'my edited reason')
    ck('v6 matching expected applies, rev 3, same row id',r6['state']=='applied' and r6['rev']==3 and r6['request_id']==rid,r6)
    # V7 operation id reused for different payload
    try: create(cu,op3,VA,rid,3,'van',False,'different'); ck('v7 reused op id with other payload rejected',False)
    except psycopg2.Error as e: ck('v7 reused op id with other payload rejected (22023)',e.pgcode=='22023',e.pgcode)
    # V8 mid-edit vehicle switch: owner's car is now another vehicle
    adm.execute("update public.ride_vehicles set id=%s where id=%s",(VB,VA)); 
    adm.execute("update public.ride_car_class_requests set status='cancelled' where vehicle_id=%s",(VA,))
    op4=U(); r8=create(cu,op4,VA,None,None,'van',False,'car A reason')
    ck('v8 vehicle changed -> conflict vehicle_changed, nothing written for either car',r8['state']=='conflict' and r8['why']=='vehicle_changed' and not pend(adm,VB),r8)
    ck('v8 no rows for the new car',pend(adm,VB)==[])
    adm.execute("update public.ride_vehicles set id=%s where id=%s",(VA,VB))
    # V9 request_appeared: client thought none pending, another edit created one
    adm.execute("update public.ride_car_class_requests set status='pending' where id=%s",(rid,)) if False else None
    q(cu,"select public.ride_car_class_request_create('comfort',null,'appeared meanwhile')")
    op5=U(); r9=create(cu,op5,VA,None,None,'van',False,'client saw no request')
    ck('v9 request appeared since the client read -> conflict request_appeared',r9['state']=='conflict' and r9['why']=='request_appeared',r9)
    # V10 validation errors: no receipt, definite error
    try: create(cu,U(),VA,None,None,'bogus',False,'abc'); ck('v10 bad class rejected',False)
    except psycopg2.Error as e: ck('v10 bad class rejected 22023',e.pgcode=='22023')
    # V11 whitespace-normalised reason receipts
    cur=pend(adm)[-1]
    op6=U(); r11=create(cu,op6,VA,cur[0],cur[1],'van',False,'  spaced   out \n reason ')
    adm.execute("select reason_norm from public.ride_car_class_request_ops where op_id=%s",(op6,)); ck('v11 stored reason is normalised and applied',r11['state']=='applied' and adm.fetchone()[0]=='spaced out reason' and pend(adm)[-1][2]=='spaced out reason')
    # cancel v2
    cur=pend(adm)[-1]
    c1=U(); x=cancel(cu,c1,VA,cur[0],cur[1]+0)
    ck('c1 cancel applied',x['state']=='applied' and pend(adm)[-1][4]=='cancelled',x)
    x2=cancel(cu,c1,VA,cur[0],cur[1]); ck('c2 cancel replay original (row now cancelled, expected would not match)',x2['state']=='applied' and x2['replayed'],x2)
    q(cu,"select public.ride_car_class_request_create('comfort',null,'new pending')"); cur=pend(adm)[-1]
    x3=cancel(cu,U(),VA,cur[0],cur[1]+5); ck('c3 cancel with stale rev -> conflict, row untouched',x3['state']=='conflict' and pend(adm)[-1][4]=='pending',x3)
    x4=cancel(cu,U(),VA,str(uuid.uuid4()),1); ck('c4 cancel of a request that is not the pending one -> conflict',x4['state']=='conflict')
    try: cancel(cu,c1,VB,None,None); ck('c5 reused cancel op on other vehicle rejected',False)
    except psycopg2.Error as e: ck('c5 reused cancel op on other vehicle rejected',e.pgcode=='22023')
    # RLS and grants
    s2,cu2=sess(UB)
    ck('g1 other owner cannot read receipts',q(cu2,"select count(*) from public.ride_car_class_request_ops")[0][0]==0)
    ck('g2 owner reads own receipts',q(cu,"select count(*) from public.ride_car_class_request_ops")[0][0]>=6)
    for stmt in ("insert into public.ride_car_class_request_ops(owner_id,op_id,kind,vehicle_id,state) values (%s,gen_random_uuid(),'create',%s,'applied')","update public.ride_car_class_request_ops set state='conflict'","delete from public.ride_car_class_request_ops"):
        try: cu.execute(stmt,(UA,VA)) if '%s' in stmt else cu.execute(stmt); ck('g3 direct DML denied: '+stmt[:28],False)
        except psycopg2.Error as e: ck('g3 direct DML denied: '+stmt[:28],e.pgcode=='42501',e.pgcode)
    sa=psycopg2.connect(DSN%'cf11t'); sa.autocommit=True; ca=sa.cursor(); ca.execute("set role anon")
    try: ca.execute("select public.ride_car_class_request_create_v2(gen_random_uuid(),gen_random_uuid(),null,null,'van',false,'abc')"); ck('g4 anon cannot execute v2',False)
    except psycopg2.Error as e: ck('g4 anon cannot execute v2',e.pgcode=='42501',e.pgcode)
    try: cu.execute("select public.ride_car_class_request_ops_prune(30)"); ck('g5 authenticated cannot prune',False)
    except psycopg2.Error as e: ck('g5 authenticated cannot prune',e.pgcode=='42501')
    s3=psycopg2.connect(DSN%'cf11t'); s3.autocommit=True; k=s3.cursor()
    try: k.execute("select public.ride_car_class_request_create_v2(gen_random_uuid(),gen_random_uuid(),null,null,'van',false,'abc')"); ck('g6 no uid -> 42501',False)
    except psycopg2.Error as e: ck('g6 no uid -> 42501',e.pgcode=='42501')
    # CONCURRENCY. Fresh state.
    c.close(); c=fresh(); adm=setup(c)
    s,cu=sess(UA)
    base=create(cu,U(),VA,None,None,'comfort',False,'base'); rid=base['request_id']
    # K1: two v2 clients with the SAME expected rev; first holds the lock open, second must wait then conflict
    sA,cA=sess(UA,False); sB,cB=sess(UA)
    out={}
    q(cA,"begin"); ra=create(cA,U(),VA,rid,1,'van',False,'winner A')
    def second():
        t=time.time(); out['r']=create(cB,U(),VA,rid,1,'van',False,'loser B'); out['dt']=time.time()-t
    th=threading.Thread(target=second); th.start(); time.sleep(1.0)
    ck('k1 second writer is blocked while the first holds the lock',th.is_alive())
    sA.commit(); th.join(5)
    ck('k1 after commit second gets conflict, exactly one applied',ra['state']=='applied' and out['r']['state']=='conflict' and out['dt']>=0.9 and pend(adm)[0][2]=='winner A' and pend(adm)[0][1]==2,(ra,out))
    # K2: legacy writer holds, v2 waits then conflicts (mixed client)
    sA2,cA2=sess(UA,False); sB2,cB2=sess(UA); out={}
    q(cA2,"begin"); q(cA2,"select public.ride_car_class_request_create('comfort',null,'legacy edit')")
    def second2(): out['r']=create(cB2,U(),VA,rid,2,'van',False,'v2 based on rev 2')
    th=threading.Thread(target=second2); th.start(); time.sleep(1.0)
    ck('k2 v2 writer waits for a legacy writer',th.is_alive())
    sA2.commit(); th.join(5)
    ck('k2 v2 writer then conflicts and legacy edit survives',out['r']['state']=='conflict' and pend(adm)[0][2]=='legacy edit' and pend(adm)[0][1]==3,(out,pend(adm)))
    # K3: same op id sent twice concurrently (double tap): one write, one replay
    sA3,cA3=sess(UA,False); sB3,cB3=sess(UA); out={}; op=U(); cur=pend(adm)[0]
    q(cA3,"begin"); ra=create(cA3,op,VA,cur[0],cur[1],'van',False,'double tap')
    def second3(): out['r']=create(cB3,op,VA,cur[0],cur[1],'van',False,'double tap')
    th=threading.Thread(target=second3); th.start(); time.sleep(0.8); sA3.commit(); th.join(5)
    ck('k3 double-sent op id: one applied, other replay, one revision bump',ra['state']=='applied' and out['r']['state']=='applied' and out['r']['replayed'] and pend(adm)[0][1]==cur[1]+1,(ra,out,pend(adm)))
    # M1: mixed old-client create still works with receipts table present
    ck('m1 legacy create unchanged',q(cu,"select public.ride_car_class_request_create('comfort',null,'old client')")[0][0] is not None)
    # Rollback and legacy intact
    for x in (sA,sB,sA2,sB2,sA3,sB3): x.close()
    c2=admin('cf11t'); cc=c2.cursor(); cc.execute(open('CARFLOW11_rollback.sql').read())
    cc.execute("select count(*) from pg_proc where proname like 'ride_car_class_%v2' or proname in ('ride_car_class_latest_json','ride_car_class_request_ops_prune')"); ck('r1 rollback removes v2 functions',cc.fetchone()[0]==0)
    cc.execute("select to_regclass('public.ride_car_class_request_ops')"); ck('r1 rollback removes receipts table',cc.fetchone()[0] is None)
    s9,c9=sess(UA); ck('r2 legacy create still works after rollback',q(c9,"select public.ride_car_class_request_create('comfort',null,'after rollback')")[0][0] is not None)
    # Migration idempotent: apply twice on fresh
    c3=fresh(); c3.cursor().execute(open('CARFLOW11_migration.sql').read()); ck('i1 migration re-applies cleanly',True)
    f=[n for n,o in R if not o]; print('TOTAL %d pass %d fail %d'%(len(R),len(R)-len(f),len(f))); sys.exit(1 if f else 0)
main()
