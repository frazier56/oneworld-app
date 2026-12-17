\set ON_ERROR_STOP off
\pset tuples_only on
create temp table _r(n serial, name text, pass boolean);
create or replace function pg_temp.chk(nm text, ok boolean) returns void language sql as $$ insert into _r(name,pass) values (nm, coalesce(ok,false)) $$;
\i /tmp/payfix3/predecessor_admin_oneride_payout_sent.sql
insert into public.platform_admins values ('00000000-0000-0000-0000-0000000000aa');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000aa',false);
select pg_temp.chk('predecessor normalized md5 equals live 066e9892...', (select md5(replace(pg_get_functiondef(p.oid), E'\r','')) from pg_proc p where p.proname='admin_oneride_payout_sent') = '066e9892d599fe3a13526eb66fe63b4b');
insert into public.ride_requests select ('00000000-0000-0000-0000-0000000001'||lpad(i::text,2,'0'))::uuid, gen_random_uuid(), 'wompi','paid',12000,'COP','pending','completed',null,null,now() from generate_series(1,8) i;
-- ride 01 paid by hand with the predecessor BEFORE the forward migration: existing ledger record
select pg_temp.chk('predecessor records nequi on ride 01', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000101','nequi','N-1')->>'ok')::bool));
create temp table before_pred as select (select count(*) from public.admin_audit_log) a, (select md5(string_agg(resource||metadata::text, '|' order by id)) from public.admin_audit_log) h;
-- forward
\i /tmp/payfix3/migration_payout_paypal_wise.sql
select pg_temp.chk('forward: pay_links exists', to_regprocedure('public.admin_oneride_driver_pay_links(uuid)') is not null);
select pg_temp.chk('forward: id_type exists', to_regprocedure('public.my_local_payout_id_type()') is not null);
select pg_temp.chk('forward: paypal on ride 02', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000102','paypal','PP-REF')->>'ok')::bool));
do $$ begin begin perform public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000103','wise',null); insert into _r(name,pass) values ('forward: wise needs reference',false); exception when sqlstate '22023' then insert into _r(name,pass) values ('forward: wise needs reference',true); end; end $$;
create temp table after_fwd as select (select count(*) from public.admin_audit_log) a, (select md5(string_agg(resource||metadata::text, '|' order by id)) from public.admin_audit_log) h;
-- rollback
\i /tmp/payfix3/rollback_payout_paypal_wise.sql
select pg_temp.chk('rollback: pay_links removed', to_regprocedure('public.admin_oneride_driver_pay_links(uuid)') is null);
select pg_temp.chk('rollback: id_type removed', to_regprocedure('public.my_local_payout_id_type()') is null);
select pg_temp.chk('rollback: function normalized md5 equals live predecessor', (select md5(replace(pg_get_functiondef(p.oid), E'\r','')) from pg_proc p where p.proname='admin_oneride_payout_sent') = '066e9892d599fe3a13526eb66fe63b4b');
do $$ begin begin perform public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000104','paypal','X'); insert into _r(name,pass) values ('rollback: paypal unavailable',false); exception when sqlstate '22023' then insert into _r(name,pass) values ('rollback: paypal unavailable',true); end; end $$;
do $$ begin begin perform public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000104','wise','X'); insert into _r(name,pass) values ('rollback: wise unavailable',false); exception when sqlstate '22023' then insert into _r(name,pass) values ('rollback: wise unavailable',true); end; end $$;
do $$ begin begin perform public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000104','bank_transfer',null); insert into _r(name,pass) values ('rollback: bank still needs reference',false); exception when sqlstate '22023' then insert into _r(name,pass) values ('rollback: bank still needs reference',true); end; end $$;
select pg_temp.chk('rollback: bank path works (ride 03)', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000103','bank_transfer','B-1')->>'ok')::bool));
select pg_temp.chk('rollback: nequi path works (ride 04)', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000104','nequi','N-2')->>'ok')::bool));
select pg_temp.chk('rollback: cash path works without reference (ride 05)', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000105','cash',null)->>'ok')::bool));
select pg_temp.chk('rollback: other path works (ride 06)', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000106','other',null)->>'ok')::bool));
select pg_temp.chk('rollback: pre-forward ledger row (ride 01 nequi) intact', exists(select 1 from public.admin_audit_log where metadata->>'ride'='00000000-0000-0000-0000-000000000101' and metadata->>'method'='nequi' and metadata->>'reference'='N-1'));
select pg_temp.chk('rollback: forward-era ledger row (ride 02 paypal) preserved', exists(select 1 from public.admin_audit_log where metadata->>'ride'='00000000-0000-0000-0000-000000000102' and metadata->>'method'='paypal' and metadata->>'reference'='PP-REF'));
select pg_temp.chk('rollback: ride 02 still marked transferred', (select payout_status from public.ride_requests where id='00000000-0000-0000-0000-000000000102')='transferred');
select pg_temp.chk('rollback: audit rows before/after forward unchanged by rollback itself', (select count(*) from public.admin_audit_log where id <= (select a from after_fwd)) = (select a from after_fwd) and (select md5(string_agg(resource||metadata::text, '|' order by id)) from (select * from public.admin_audit_log order by id limit (select a from after_fwd)) q) = (select h from after_fwd));
select pg_temp.chk('rollback: grants authenticated and service_role, none for anon/public', has_function_privilege('authenticated','public.admin_oneride_payout_sent(uuid,text,text,text)','execute') and has_function_privilege('service_role','public.admin_oneride_payout_sent(uuid,text,text,text)','execute') and not has_function_privilege('anon','public.admin_oneride_payout_sent(uuid,text,text,text)','execute'));
-- forward again, then rollback again (idempotent)
\i /tmp/payfix3/migration_payout_paypal_wise.sql
select pg_temp.chk('re-forward: paypal works again (ride 07)', (select (public.admin_oneride_payout_sent('00000000-0000-0000-0000-000000000107','paypal','PP-2')->>'ok')::bool));
\i /tmp/payfix3/rollback_payout_paypal_wise.sql
\i /tmp/payfix3/rollback_payout_paypal_wise.sql
select pg_temp.chk('double rollback: md5 still live predecessor', (select md5(replace(pg_get_functiondef(p.oid), E'\r','')) from pg_proc p where p.proname='admin_oneride_payout_sent') = '066e9892d599fe3a13526eb66fe63b4b');
select n||' '||case when pass then 'PASS' else 'FAIL' end||' '||name from _r order by n;
select 'TOTAL pass='||count(*) filter (where pass)||' fail='||count(*) filter (where not pass) from _r;
