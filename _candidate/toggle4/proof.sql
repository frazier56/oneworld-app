\set ON_ERROR_STOP off
create schema auth; create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create role authenticated; create role anon;
create table public.payment_methods(id uuid primary key default gen_random_uuid(), user_id uuid not null, is_primary boolean default false, is_secondary boolean default false);
create unique index one_p on public.payment_methods(user_id) where is_primary;
create unique index one_s on public.payment_methods(user_id) where is_secondary;
insert into public.payment_methods(id,user_id,is_primary,is_secondary) values
('00000000-0000-0000-0000-00000000000a','11111111-1111-1111-1111-111111111111',true,false),
('00000000-0000-0000-0000-00000000000b','11111111-1111-1111-1111-111111111111',false,false),
('00000000-0000-0000-0000-00000000000c','11111111-1111-1111-1111-111111111111',false,false),
('00000000-0000-0000-0000-00000000000d','22222222-2222-2222-2222-222222222222',false,false);
\i wallet_role_receipts.sql
set app.uid='11111111-1111-1111-1111-111111111111';
create or replace function pg_temp.st() returns text language sql as $$ select string_agg(right(id::text,1)||case when is_primary then 'P' else '' end||case when is_secondary then 'S' else '' end,',' order by id) from public.payment_methods where user_id='11111111-1111-1111-1111-111111111111' $$;
\echo == initial snapshot
select public.wallet_role_snapshot();
\echo == MAX FAILURE ORDER: A=backup b with op1 at rev0 commits (ACK lost)
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,'a0000000-0000-0000-0000-000000000001',0)->>'status' as A; select pg_temp.st();
\echo == B=backup c with op2 at current rev commits
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true,'a0000000-0000-0000-0000-000000000002',(public.wallet_role_snapshot()->>'revision')::bigint)->>'status' as B; select pg_temp.st();
create temp table before as select string_agg(id::text||is_primary||is_secondary,',' order by id) s from public.payment_methods;
create temp table rv as select (public.wallet_role_snapshot()->>'revision')::bigint r;
\echo == A retried (same op, same intent) -> must replay, zero mutations, canonical stays C
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,'a0000000-0000-0000-0000-000000000001',0) as replay_A; select pg_temp.st();
select (select s from before)=(select string_agg(id::text||is_primary||is_secondary,',' order by id) from public.payment_methods) as zero_mutation, (select r from rv)=(public.wallet_role_snapshot()->>'revision')::bigint as rev_unchanged;
\echo == same op different intent -> reject
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000a','secondary',true,'a0000000-0000-0000-0000-000000000001',0);
\echo == stale expected revision on first execution -> conflict, zero mutation
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,'a0000000-0000-0000-0000-000000000003',0)->>'status' as stale; select pg_temp.st();
\echo == missing op / missing rev -> reject
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,null,0);
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,gen_random_uuid(),null);
\echo == removing selected backup bumps revision
select public.wallet_role_snapshot()->>'revision' as r0;
delete from public.payment_methods where id='00000000-0000-0000-0000-00000000000c';
select public.wallet_role_snapshot()->>'revision' as r1, pg_temp.st();
\echo == other user method / primary-off / backup-on-primary rejected
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000d','secondary',true,gen_random_uuid(),(public.wallet_role_snapshot()->>'revision')::bigint);
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000a','primary',false,gen_random_uuid(),(public.wallet_role_snapshot()->>'revision')::bigint);
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000a','secondary',true,gen_random_uuid(),(public.wallet_role_snapshot()->>'revision')::bigint);
\echo == rejected op leaves no receipt (rolled back) and state intact
select count(*) as receipts from public.wallet_role_ops; select pg_temp.st();
\echo == cross-account: user 2 cannot replay user 1 op
set app.uid='22222222-2222-2222-2222-222222222222';
select public.wallet_role_op_status('a0000000-0000-0000-0000-000000000001');
\echo == unauth
reset app.uid; select public.wallet_role_snapshot();
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true,gen_random_uuid(),0);
\echo == direct table access denied
set role authenticated; select * from public.wallet_role_ops;
