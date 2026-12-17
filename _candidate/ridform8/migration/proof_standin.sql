-- Stand-in proof (local Postgres 16, NOT the live database). Everything runs inside one transaction and is rolled back.
\set ON_ERROR_STOP off
begin;
create schema auth; create role authenticated; create role anon;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid',true),'')::uuid $$;
create table public.ride_requests(id uuid primary key, rider_id uuid, status text, pickup_at timestamptz, price_mode text, offer_amount numeric);
create table public.ride_request_drivers(request_id uuid, driver_id uuid, state text, quote_amount numeric, responded_at timestamptz);
create table public.log(k text);
create function public.try_(q text) returns text language plpgsql as $$ declare r text; begin execute q into r; return 'OK '||coalesce(r,'null'); exception when others then return 'ERR '||sqlerrm; end $$;
create function public.ride_book(a uuid,b uuid,c numeric,d uuid) returns void language sql as $$ insert into public.log values('book') $$;
create function public.ride_post(a uuid,b uuid,c uuid,d text,e text,f text) returns void language sql as $$ insert into public.log values('post:'||d) $$;
create function public.ride_text(a text,b text) returns text language sql as $$ select coalesce(a,b) $$;
-- live definition (copied from pg_get_functiondef of the live function)
\i /tmp/rf8/app/_candidate/ridform8/migration/20261218m3_oneride_counter_band_ROLLBACK.sql
select 'baseline (live def): quote far outside band accepted' t, public.ride_driver_respond('00000000-0000-0000-0000-0000000000a1','quote',1)  from (select set_config('request.uid','00000000-0000-0000-0000-0000000000d1',false)) s where false;
insert into public.ride_requests values('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',100000),
 ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','quotes',null);
insert into public.ride_request_drivers values('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000d1','sent',null,null),
 ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000d1','sent',null,null);
select set_config('request.uid','00000000-0000-0000-0000-0000000000d1',false);
select 'BASELINE old fn: quote 1 on offer ride' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',1)');
update public.ride_request_drivers set state='sent',quote_amount=null where request_id='00000000-0000-0000-0000-0000000000a1';
\i /tmp/rf8/app/_candidate/ridform8/migration/20261218m3_oneride_counter_band.sql
\echo ---- AFTER MIGRATION
select 'band for driver' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
select 'band quotes-mode ride (null expected)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a2'')');
select 'quote 49999.99 (reject)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',49999.99)');
select 'quote 150000.01 (reject)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',150000.01)');
select 'quote 1 (reject)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',1)');
select 'quote 50000 (ok)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',50000)');
select 'requote 150000 (ok, state quoted allowed)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',150000)');
select 'stored quote' t, quote_amount from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a1';
select 'quotes-mode ride, any price (unchanged, ok)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a2'',''quote'',777)');
select 'accept offer ride (unchanged)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''accept'')');
select set_config('request.uid','00000000-0000-0000-0000-0000000000e9',false);
select 'band for a driver not on the ride (reject)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
select set_config('request.uid','',false);
select 'band signed out (reject)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
select 'grants on band fn' t, has_function_privilege('anon','public.ride_counter_band(uuid)','execute') anon_exec, has_function_privilege('authenticated','public.ride_counter_band(uuid)','execute') auth_exec;
\echo ---- ROLLBACK FILE
\i /tmp/rf8/app/_candidate/ridform8/migration/20261218m3_oneride_counter_band_ROLLBACK.sql
select 'band fn gone after rollback' t, count(*) from pg_proc where proname='ride_counter_band';
select set_config('request.uid','00000000-0000-0000-0000-0000000000d1',false);
update public.ride_request_drivers set state='sent' where request_id='00000000-0000-0000-0000-0000000000a1';
select 'after rollback file: quote 1 accepted again' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',1)');
rollback;
select 'after ROLLBACK: tables exist?' t, to_regclass('public.ride_requests') is not null;
