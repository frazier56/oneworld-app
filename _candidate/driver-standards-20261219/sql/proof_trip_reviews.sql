\set ON_ERROR_STOP on
\i sql/20261218_oneride_rider_comfort.sql
\i sql/20261219_oneride_trip_reviews.sql
-- idempotent re-apply
\i sql/20261219_oneride_trip_reviews.sql
insert into ride_requests(id,rider_id,booked_driver_id,status) values
 ('00000000-0000-0000-0000-0000000000a1','11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','completed'),
 ('00000000-0000-0000-0000-0000000000a2','11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','completed'),
 ('00000000-0000-0000-0000-0000000000a3','11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','completed'),
 ('00000000-0000-0000-0000-0000000000a4','11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','booked');
set role authenticated;
set t.uid='33333333-3333-3333-3333-333333333333';
do $$ begin perform public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a1',1,3,3,3); raise exception 'FAIL stranger allowed'; exception when sqlstate 'P0002' then null; end $$;
set t.uid='11111111-1111-1111-1111-111111111111';
do $$ begin perform public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a4',1,3,3,3); raise exception 'FAIL not completed'; exception when sqlstate '55000' then null; end $$;
do $$ begin perform public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a1',6,3,3,3); raise exception 'FAIL range'; exception when sqlstate '22023' then null; end $$;
select public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a1',1,3,3,3);
select public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a1',5,5,5,5) as replay;
select public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a2',2,3,3,3);
reset role;
do $$ begin if (select count(*) from public.notifications)<>0 then raise exception 'FAIL early warning'; end if; end $$;
set role authenticated; set t.uid='11111111-1111-1111-1111-111111111111';
select public.ride_trip_review_submit('00000000-0000-0000-0000-0000000000a3',2,3,3,3);
reset role;
do $$ begin if (select count(*) from public.notifications where type='ride_clean_warning')<>1 then raise exception 'FAIL warning count'; end if; end $$;
-- rider cannot call internal fn or write table directly
set role authenticated; set t.uid='11111111-1111-1111-1111-111111111111';
do $$ begin perform public._ride_clean_strike_check('22222222-2222-2222-2222-222222222222'); raise exception 'FAIL internal callable'; exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.ride_trip_reviews values (gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),1,1,1,1); raise exception 'FAIL direct write'; exception when insufficient_privilege then null; end $$;
do $$ begin if (select count(*) from public.ride_trip_reviews)<>3 then raise exception 'FAIL read scope'; end if; end $$;
set t.uid='99999999-9999-9999-9999-999999999999';
do $$ begin if (select count(*) from public.ride_trip_reviews)<>0 then raise exception 'FAIL leak to stranger'; end if; end $$;
reset role;
-- rollback leaves nothing
\i sql/20261219_oneride_trip_reviews_rollback.sql
do $$ begin if to_regclass('public.ride_trip_reviews') is not null then raise exception 'FAIL rollback'; end if; end $$;
select 'PROOF_OK' as result;
