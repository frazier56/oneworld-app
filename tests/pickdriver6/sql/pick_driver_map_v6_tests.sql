-- V6 tests (run after stub + V5 + V6 + v6 head). autoclose OFF so the one-open-request guard is live.
\set R '00000000-0000-0000-0000-000000000001'
create function tt.sel(p_driver int, p_lat float8 default 6.22, p_lng float8 default -75.57) returns uuid language plpgsql as $$
declare d uuid := ('00000000-0000-0000-0000-0000000000'||lpad(p_driver::text,2,'0'))::uuid; r uuid; n int;
begin perform tt.su(); perform tt.setup(p_driver,p_lat,p_lng);
  perform tt.as_('00000000-0000-0000-0000-000000000001'); select count(*) into n from public.ride_driver_map_nearby(6.2087,-75.5672,8000,'local'); perform tt.su();
  select ref into r from public.ride_driver_map_ref where rider_id='00000000-0000-0000-0000-000000000001' and driver_id=d order by expires_at desc limit 1; return r; end $$;
grant execute on all functions in schema tt to public;
select tt.su();
-- 1 refusal recorded and replayed
select tt.as_(:'R'::uuid);
select gen_random_uuid() as foreign_ref \gset
select tt.rv('bbbbbbbb-0000-0000-0000-000000000001', :'foreign_ref') as a1 \gset
select tt.rv('bbbbbbbb-0000-0000-0000-000000000001', :'foreign_ref') as a2 \gset
select tt.chk('V6-1 foreign ref refused driver_unavailable', (:'a1'::jsonb->>'reason')='driver_unavailable');
select tt.chk('V6-1 same op repeats the same refusal, flagged replayed', (:'a2'::jsonb->>'reason')='driver_unavailable' and (:'a2'::jsonb->>'replayed')='true');
select tt.su();
select tt.chk('V6-1 exactly one refusal row for the op', (select count(*) from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-000000000001')=1);
select tt.as_(:'R'::uuid);
select public.ride_request_op_receipt('bbbbbbbb-0000-0000-0000-000000000001') as rc \gset
select tt.chk('V6-1 receipt answers refused with the reason', (:'rc'::jsonb->>'outcome')='refused' and (:'rc'::jsonb->>'reason')='driver_unavailable');
-- 2 a refused op can never later succeed, even with a good selection
select tt.sel(2) as good \gset
select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000001', :'good') as b1 \gset
select tt.chk('V6-2 refused op + different ref -> op_conflict, nothing created', (:'b1'::jsonb->>'reason')='op_conflict' and (select count(*) from public.ride_requests)=0 );
-- 3 transient answers are NOT recorded
select tt.su(); update public.ride_map_settings set enabled=false; select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000003', :'good') as c1 \gset
select tt.su(); update public.ride_map_settings set enabled=true; select tt.as_(:'R'::uuid);
select tt.su();
select tt.chk('V6-3 disabled answered and not recorded', (:'c1'::jsonb->>'reason')='disabled' and not exists (select 1 from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-000000000003'));
select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000003', :'good') as c2 \gset
select tt.chk('V6-3 same op succeeds once enabled', (:'c2'::jsonb->>'ok')='true');
-- 4 create_failed is not recorded
select tt.sel(3) as g3 \gset
select tt.as_(:'R'::uuid);
select tt.su(); update public.ride_requests set status='done'; select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000004', :'g3', 'CRASH') as d1 \gset
select tt.su();
select tt.chk('V6-4 unexpected failure -> create_failed, not recorded', (:'d1'::jsonb->>'reason')='create_failed' and not exists (select 1 from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-000000000004'));
select tt.as_(:'R'::uuid);
-- 5 one open request per rider: two selections, two ops
select tt.sel(4,4.711,-74.0721) as dummy \gset
select tt.su(); update public.ride_requests set status='done';
select tt.sel(2) as s2 \gset
select tt.sel(3) as s3 \gset
select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000051', :'s2') as e1 \gset
select tt.rv('bbbbbbbb-0000-0000-0000-000000000052', :'s3') as e2 \gset
select tt.chk('V6-5 first tab creates', (:'e1'::jsonb->>'ok')='true');
select tt.chk('V6-5 second tab (other op, other selection) -> request_open', (:'e2'::jsonb->>'reason')='request_open');
select tt.su();
select tt.chk('V6-5 exactly one open request, one receipt, one push intent', (select count(*) from public.ride_requests where status='open')=1 and (select count(*) from public.ride_request_ops where op_id in ('bbbbbbbb-0000-0000-0000-000000000051','bbbbbbbb-0000-0000-0000-000000000052'))=1 and (select count(*) from public.ride_request_push_intent)>=1);
select tt.chk('V6-5 the refused tab did not consume its selection', (select consumed_at is null from public.ride_driver_map_ref where ref=:'s3'::uuid));
-- 6 the refusal is sticky for its op, a new op works after the first request is closed
update public.ride_requests set status='done';
select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000052', :'s3') as f1 \gset
select tt.rv('bbbbbbbb-0000-0000-0000-000000000053', :'s3') as f2 \gset
select tt.chk('V6-6 same refused op stays request_open (never flips to created)', (:'f1'::jsonb->>'reason')='request_open' and (:'f1'::jsonb->>'replayed')='true');
select tt.chk('V6-6 a new op on the same selection succeeds after the open request closed', (:'f2'::jsonb->>'ok')='true');
-- 8 WEB6 abandon: never-created op -> refusal recorded, later create of that op refused; created op -> returns the ride
select tt.su(); update public.ride_requests set status='done'; select tt.as_(:'R'::uuid);
select tt.sel(2) as ab1 \gset
select public.ride_request_op_abandon('bbbbbbbb-0000-0000-0000-000000000081') as x1 \gset
select public.ride_request_op_abandon('bbbbbbbb-0000-0000-0000-000000000081') as x2 \gset
select tt.rv('bbbbbbbb-0000-0000-0000-000000000081', :'ab1') as x3 \gset
select tt.chk('V6-8 abandon of an unknown op records it', (:'x1'::jsonb->>'outcome')='abandoned');
select tt.chk('V6-8 abandon is idempotent', (:'x2'::jsonb->>'outcome')='abandoned');
select tt.chk('V6-8 create of an abandoned op is refused, never commits', (:'x3'::jsonb->>'ok')='false' and (:'x3'::jsonb->>'reason')='abandoned');
select tt.su();
select tt.chk('V6-8 no request and no receipt for the abandoned op', (select count(*) from public.ride_request_ops where op_id='bbbbbbbb-0000-0000-0000-000000000081')=0 and (select count(*) from public.ride_requests where status='open')=0);
select tt.chk('V6-8 the selection of the abandoned op is NOT consumed', (select consumed_at is null from public.ride_driver_map_ref where ref=:'ab1'::uuid));
select tt.as_(:'R'::uuid);
select tt.rv('bbbbbbbb-0000-0000-0000-000000000082', :'ab1') as y1 \gset
select public.ride_request_op_abandon('bbbbbbbb-0000-0000-0000-000000000082') as y2 \gset
select tt.chk('V6-9 a new op on the same selection creates', (:'y1'::jsonb->>'ok')='true');
select tt.chk('V6-9 abandon of a created op returns the ride, records nothing', (:'y2'::jsonb->>'outcome')='created' and (:'y2'::jsonb->>'request_id')=(:'y1'::jsonb->>'request_id'));
select tt.su();
select tt.chk('V6-9 no refusal row for the created op', not exists (select 1 from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-000000000082'));
select tt.chk('V6-10 abandon needs a signed-in caller and is not open to anon', not has_function_privilege('anon','public.ride_request_op_abandon(uuid)','execute') and has_function_privilege('authenticated','public.ride_request_op_abandon(uuid)','execute'));
select tt.as_('00000000-0000-0000-0000-000000000002');
select public.ride_request_op_abandon('bbbbbbbb-0000-0000-0000-000000000082') as z1 \gset
select tt.chk('V6-10 another rider cannot see or abandon this rider''s op (own namespace)', (:'z1'::jsonb->>'outcome')='abandoned');
select tt.su();
select tt.chk('V6-10 ...and it only wrote a row under that other rider', (select count(*) from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-000000000082' and rider_id='00000000-0000-0000-0000-000000000002')=1 and (select count(*) from public.ride_request_ops where op_id='bbbbbbbb-0000-0000-0000-000000000082' and rider_id='00000000-0000-0000-0000-000000000001')=1);
-- 7 other riders are not affected
select tt.su();
select tt.chk('V6-7 prune keeps recent refusals', (select public.ride_request_op_refusals_prune(14))=0);
select tt.chk('V6-7 refusal table: RLS on, no client grants', (select relrowsecurity from pg_class where oid='public.ride_request_op_refusals'::regclass) and not has_table_privilege('authenticated','public.ride_request_op_refusals','select'));
select tt.chk('V6-7 helper not callable by clients', not has_function_privilege('authenticated','public.ride_map_refuse(uuid,uuid,text,uuid,text)','execute'));
select name, pass, detail from tt.res where name like 'V6-%' order by n;
select count(*) filter (where pass) as pass, count(*) filter (where not pass) as fail from tt.res where name like 'V6-%';
