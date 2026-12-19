create schema auth; create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create role authenticated; create role anon;
create table public.payment_methods(id uuid primary key default gen_random_uuid(), user_id uuid not null, is_primary boolean default false, is_secondary boolean default false);
create unique index one_p on public.payment_methods(user_id) where is_primary;
create unique index one_s on public.payment_methods(user_id) where is_secondary;
\i wallet_set_method_role.sql
insert into public.payment_methods(id,user_id,is_primary,is_secondary) values
('00000000-0000-0000-0000-00000000000a','11111111-1111-1111-1111-111111111111',true,false),
('00000000-0000-0000-0000-00000000000b','11111111-1111-1111-1111-111111111111',false,true),
('00000000-0000-0000-0000-00000000000c','11111111-1111-1111-1111-111111111111',false,false),
('00000000-0000-0000-0000-00000000000d','22222222-2222-2222-2222-222222222222',false,false);
set app.uid='11111111-1111-1111-1111-111111111111';
create temp table r(n text, ok boolean);
create or replace function pg_temp.st() returns text language sql as $$ select string_agg(right(id::text,1)||case when is_primary then 'P' else '' end||case when is_secondary then 'S' else '' end,',' order by id) from public.payment_methods where user_id='11111111-1111-1111-1111-111111111111' $$;
-- replace existing backup b with c: single call
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true,gen_random_uuid()) is not null as replaced; select pg_temp.st();
-- idempotent repeat (same intent)
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true,gen_random_uuid()) is not null; select pg_temp.st();
-- Off
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',false) is not null; select pg_temp.st();
-- no backup -> set b
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000b','secondary',true) is not null; select pg_temp.st();
-- primary swap a->c, leaves backup b
select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','primary',true) is not null; select pg_temp.st();
-- rejected: backup on the primary
do $$ begin begin perform public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true); raise notice 'NOT REJECTED'; exception when others then raise notice 'rejected: %', sqlerrm; end; end $$; select pg_temp.st();
-- rejected: someone else's method
do $$ begin begin perform public.wallet_set_method_role('00000000-0000-0000-0000-00000000000d','secondary',true); raise notice 'NOT REJECTED'; exception when others then raise notice 'rejected: %', sqlerrm; end; end $$; select pg_temp.st();
-- rejected primary Off
do $$ begin begin perform public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','primary',false); raise notice 'NOT REJECTED'; exception when others then raise notice 'rejected: %', sqlerrm; end; end $$; select pg_temp.st();
-- unauthenticated
reset app.uid;
do $$ begin begin perform public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true); raise notice 'NOT REJECTED'; exception when others then raise notice 'rejected: %', sqlerrm; end; end $$;
