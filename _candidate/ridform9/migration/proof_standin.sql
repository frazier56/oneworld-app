-- RIDFORM9 stand-in proof (local Postgres 16, NOT the live database). One transaction, rolled back.
\set ON_ERROR_STOP off
begin;
create schema auth; create role authenticated; create role anon;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid',true),'')::uuid $$;
create table public.ride_requests(id uuid primary key, rider_id uuid, status text, pickup_at timestamptz, price_mode text, offer_amount numeric, currency text);
create table public.ride_request_drivers(request_id uuid, driver_id uuid, state text, quote_amount numeric, responded_at timestamptz);
create table public.log(k text);
create function public.try_(q text) returns text language plpgsql as $$ declare r text; begin execute q into r; return 'OK '||coalesce(r,'null'); exception when others then return 'ERR '||sqlstate||' '||sqlerrm; end $$;
create function public.ride_book(a uuid,b uuid,c numeric,d uuid) returns void language sql as $$ insert into public.log values('book') $$;
create function public.ride_post(a uuid,b uuid,c uuid,d text,e text,f text) returns void language sql as $$ insert into public.log values('post:'||d) $$;
create function public.ride_text(a text,b text) returns text language sql as $$ select coalesce(a,b) $$;
create function public.ride_platform_rate() returns numeric language sql immutable as $$ select 0.20::numeric $$;
\i /tmp/rf9/app/_candidate/ridform8/migration/20261218m3_oneride_counter_band_ROLLBACK.sql
\i /tmp/rf9/app/_candidate/ridform9/migration/20261218m4_oneride_counter_band_net.sql
\echo ---- helper/internal grants (all false expected)
select 'rate/bounds not executable by clients' t, has_function_privilege('authenticated','public.ride_counter_rate(uuid)','execute') a, has_function_privilege('anon','public.ride_counter_bounds(uuid,uuid)','execute') b, has_function_privilege('authenticated','public.ride_counter_bounds(uuid,uuid)','execute') c, has_function_privilege('anon','public.ride_counter_band(uuid)','execute') band_anon, has_function_privilege('authenticated','public.ride_counter_band(uuid)','execute') band_auth;
\set d1 '00000000-0000-0000-0000-0000000000d1'
insert into public.ride_requests values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',100000,'COP'),
 ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','quotes',null,'COP'),
 ('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',12.34,'USD'),
 ('00000000-0000-0000-0000-0000000000a4','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',0.02,'USD'),
 ('00000000-0000-0000-0000-0000000000a5','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',0.03,'USD'),
 ('00000000-0000-0000-0000-0000000000a6','00000000-0000-0000-0000-0000000000f1','open',now()+interval '2 days','offer',100000,'COP');
insert into public.ride_request_drivers select id,'00000000-0000-0000-0000-0000000000d1','sent',null,null from public.ride_requests;
select set_config('request.uid',:'d1',false);
\echo ---- BAND (rate 0.20): COP 100000 offer -> driver-net 80000 -> 40000..120000
select 'band COP' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
select 'band keys only lo,hi,net' t, (select string_agg(k,',' order by k) from json_object_keys(public.ride_counter_band('00000000-0000-0000-0000-0000000000a1')) k);
select 'band text leaks rider 100000/50000/150000/0.2/fee? (false expected)' t, public.ride_counter_band('00000000-0000-0000-0000-0000000000a1')::text ~ '(100000|50000|150000|0\.2|fee|offer)';
select 'band quotes-mode ride (null)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a2'')');
select 'band USD 12.34 offer: gross 1234 minor, fee 247, net 987 -> 4.94..14.81' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a3'')');
select 'equal driver projections, differing rider totals (0.02 vs 0.03)' t, public.ride_counter_band('00000000-0000-0000-0000-0000000000a4')::text a4, public.ride_counter_band('00000000-0000-0000-0000-0000000000a5')::text a5, public.ride_counter_band('00000000-0000-0000-0000-0000000000a4')::text = public.ride_counter_band('00000000-0000-0000-0000-0000000000a5')::text same;
\echo ---- QUOTE COP: endpoints inclusive, one peso outside rejected (RB001)
select 'COP 39999 (outside)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',39999)');
select 'COP 120001 (outside)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',120001)');
select 'COP 1 (far outside)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',1)');
select 'rejections left no quote and no post' t, (select count(*) from public.log where k like 'post:%') posts, (select count(*) from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a1' and state<>'sent') changed;
select 'COP 40000.5 (fraction on a whole-peso currency)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',40000.5)');
select 'COP 40000 (lo endpoint ok)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',40000)');
select 'stored gross for net 40000 (expect 50000)' t, quote_amount from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a1';
select 'COP 120000 requote (hi endpoint ok)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',120000)');
select 'stored gross for net 120000 (expect 150000)' t, quote_amount from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a1';
\echo ---- QUOTE cents
select 'USD 4.93 (one cent under)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a3'',''quote'',4.93)');
select 'USD 14.82 (one cent over)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a3'',''quote'',14.82)');
select 'USD 4.935 (sub-cent)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a3'',''quote'',4.935)');
select 'USD 4.94 ok' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a3'',''quote'',4.94)');
select 'stored gross for net 4.94' t, quote_amount, quote_amount*100 - round(quote_amount*100*0.20) net_minor from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a3';
select 'USD 14.81 ok' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a3'',''quote'',14.81)');
select 'stored gross for net 14.81' t, quote_amount, quote_amount*100 - round(quote_amount*100*0.20) net_minor from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a3';
\echo ---- FUZZ: for many offers and every allowed net, booked gross gives the driver exactly >= net and one step less gives less (COP and USD, rates .20 and .10)
create function public.fz(cur text, rate numeric, step bigint) returns text language plpgsql as $$
declare bad int := 0; chk int := 0; o bigint; n bigint; g bigint; lo bigint; hi bigint; net0 bigint; gm bigint;
begin
  for o in select generate_series(100, 300000, case when step=100 then 1237 else 311 end) loop
    gm := o * case when step=100 then 100 else 1 end;
    net0 := gm - round(gm*rate)::bigint;
    lo := floor(net0*0.5/step+0.5)::bigint*step; hi := floor(net0*1.5/step+0.5)::bigint*step;
    for n in select unnest(array[lo, lo+step, (lo+hi)/step/2*step, hi-step, hi]) loop
      continue when n < lo or n > hi or n % step <> 0;
      g := ceil(n/(1-rate))::bigint - 3; if g < step then g := step; end if; g := ceil(g::numeric/step)::bigint*step;
      while g - round(g*rate)::bigint < n loop g := g + step; end loop;
      chk := chk + 1;
      if g - round(g*rate)::bigint < n or (g-step >= step and g - step - round((g-step)*rate)::bigint >= n) then bad := bad + 1; end if;
    end loop;
  end loop;
  return cur||' rate '||rate||' checked '||chk||' bad '||bad;
end $$;
select public.fz('COP',0.20,100); select public.fz('COP',0.10,100); select public.fz('USD',0.20,1); select public.fz('USD',0.10,1);
\echo ---- TIER 0.10 (package applied): COP 100000 -> net 90000 -> 45000..135000
create function public.oneride_fee_rate_for(p_driver uuid, p_as_of timestamptz, p_exclude uuid) returns numeric language sql stable as $$ select 0.10::numeric $$;
select 'band tier .10' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a6'')');
select 'tier .10: 44999 outside' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a6'',''quote'',44999)');
select 'tier .10: 135001 outside' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a6'',''quote'',135001)');
select 'tier .10: 135000 ok' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a6'',''quote'',135000)');
select 'stored gross (expect 150000)' t, quote_amount from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a6';
drop function public.oneride_fee_rate_for(uuid,timestamptz,uuid);
\echo ---- UNCHANGED PATHS
select set_config('request.uid',:'d1',false);
select 'quotes-mode ride, any price (legacy Ask, ok, stored as given)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a2'',''quote'',777.456)');
select 'stored legacy quote (expect 777.46)' t, quote_amount from public.ride_request_drivers where request_id='00000000-0000-0000-0000-0000000000a2';
select 'accept offer ride (unchanged)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a4'',''accept'')');
select 'decline' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a5'',''decline'')');
select 'null / zero amount' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',0)');
select set_config('request.uid','00000000-0000-0000-0000-0000000000e9',false);
select 'band for a driver not on the ride (reject)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
select set_config('request.uid','',false);
select 'band signed out (reject)' t, public.try_('select public.ride_counter_band(''00000000-0000-0000-0000-0000000000a1'')');
\echo ---- ROLLBACK FILE
\i /tmp/rf9/app/_candidate/ridform9/migration/20261218m4_oneride_counter_band_net_ROLLBACK.sql
select 'band/bounds/rate gone after rollback' t, count(*) from pg_proc where proname in ('ride_counter_band','ride_counter_bounds','ride_counter_rate');
select set_config('request.uid',:'d1',false);
update public.ride_request_drivers set state='sent' where request_id='00000000-0000-0000-0000-0000000000a1';
select 'after rollback file: quote 1 accepted again (live behaviour)' t, public.try_('select public.ride_driver_respond(''00000000-0000-0000-0000-0000000000a1'',''quote'',1)');
rollback;
select 'after ROLLBACK: tables exist?' t, to_regclass('public.ride_requests') is not null;
