\set ON_ERROR_STOP 0
create schema tt; grant usage on schema tt to public;
create table tt.res(n serial, name text, pass boolean, detail text); grant all on tt.res to public; grant usage on sequence tt.res_n_seq to public;
create function tt.chk(p_name text, p_cond boolean, p_detail text default null) returns void language sql as $$ insert into tt.res(name,pass,detail) values (p_name, coalesce(p_cond,false), p_detail) $$;
create function tt.as_(u uuid) returns void language plpgsql as $$ begin reset role; perform set_config('request.jwt.claim.sub', u::text, false); set role authenticated; end $$;
create function tt.su() returns void language plpgsql as $$ begin reset role; end $$;
grant execute on all functions in schema tt to public;
-- error capture helper: returns sqlstate or 'ok'
create function tt.try(q text) returns text language plpgsql as $$ begin execute q; return 'ok'; exception when others then return sqlstate; end $$;

-- fixtures (superuser)
insert into auth.users(id) select ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid from generate_series(1,9) i;
-- 01 rider, 02 D1 med, 03 D2 med, 04 D3 bogota, 05 D4 miami, 06 blocked driver, 07 rider2, 08 suspended driver, 09 no-consent driver
insert into public.profiles(id, full_name, photo_url, created_at) select ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid, 'Person '||i, 'https://x/p'||i||'.jpg', now() - interval '2 years 3 months' from generate_series(1,9) i;
insert into public.ride_vehicles(owner_id, year, make, model, colour, plate, service_type, driving_since) select ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid, 2020, 'Kia', 'Picanto', 'red', 'SECRET'||i, 'private', '2019-01-01' from generate_series(2,9) i;
insert into public.ride_driver_presence(driver_id, city, online) select ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid, 'x', true from generate_series(2,9) i;
insert into public.ride_map_markets(name,country,continent,centre_lat,centre_lng,max_radius_m,active) values
 ('Medellin','CO','SA',6.2087,-75.5672,8000,true),('Bogota','CO','SA',4.711,-74.0721,8000,true),('Miami','US','NA',25.76,-80.19,8000,true),('Cali (off)','CO','SA',3.45,-76.53,8000,false);
insert into public.user_blocks values ('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001');
insert into public.member_reviews values ('00000000-0000-0000-0000-000000000002','oneride','driver',5,now()),('00000000-0000-0000-0000-000000000002','oneride','driver',4,now()),('00000000-0000-0000-0000-000000000002','oneride','driver',1,null);
insert into public.ride_vehicle_public_photo(owner_id,path) values ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002/car.jpg');
select count(*) as ride_requests_cols_before from information_schema.columns where table_name='ride_requests' \gset

create function tt.setup(i int, p_lat float8, p_lng float8) returns jsonb language plpgsql as $$
declare u uuid := ('00000000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid; l jsonb;
begin perform tt.as_(u); perform public.ride_driver_map_consent_set(true,1,false); l := public.ride_driver_map_lease_start('device-'||i||'xxxxx','foreground','while_in_use',1);
  perform public.ride_driver_map_beat((l->>'lease_id')::uuid,1,p_lat,p_lng,10,now(),'while_in_use'); perform tt.su(); return l; end $$;
create function tt.autoclose(u uuid) returns void language plpgsql security definer as $$ begin
  if current_setting('tt.autoclose', true) = '1' then update public.ride_requests set status = 'done' where rider_id = u and status in ('open','pending','booked','started','in_progress') and booked_driver_id is null; end if; end $$;
create function tt.rv(p_op uuid, p_ref uuid, p_note text default '', p_cls text default 'regular', p_lux boolean default false, p_drop_lng float8 default -75.57, p_offer numeric default 20000, p_pickup jsonb default '{"lat":6.2087,"lng":-75.5672,"label":"A"}')
returns jsonb language plpgsql as $$ begin
  perform tt.autoclose(auth.uid());
  return public.ride_request_create_preferred(p_op,p_ref,p_pickup,'[]',jsonb_build_object('lat',6.25,'lng',p_drop_lng,'label','B'),'2026-12-20 15:00+00'::timestamptz,p_note,'offer',p_offer,'COP',null,p_cls,p_lux);
exception when others then return jsonb_build_object('raise',sqlstate); end $$;
create function tt.refof(p_rider uuid, p_driver uuid) returns uuid language sql security definer as $$ select ref from public.ride_driver_map_ref where rider_id=p_rider and driver_id=p_driver order by expires_at desc limit 1 $$;
grant execute on all functions in schema tt to public;
update public.ride_map_settings set enabled = true;
