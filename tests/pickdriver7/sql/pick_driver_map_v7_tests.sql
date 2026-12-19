-- V7 tests: run after V6 tests in the same session (autoclose OFF).
select tt.su(); update public.ride_requests set status='done';
select tt.sel(2) as q1 \gset
select tt.sel(3) as q2 \gset

select tt.as_(:'R'::uuid);
select tt.rv('cccccccc-0000-0000-0000-000000000071', :'q1') as a1 \gset
select tt.rv('cccccccc-0000-0000-0000-000000000072', :'q2') as a2 \gset
select tt.chk('V7-1 first create ok', (:'a1'::jsonb->>'ok')='true');
select tt.chk('V7-1 fresh open request still blocks (request_open)', (:'a2'::jsonb->>'reason')='request_open');
select tt.su(); update public.ride_requests set created_at = now() - interval '13 hours', pickup_at = now() - interval '6 hours' where rider_id=:'R'::uuid and status='open';
select tt.as_(:'R'::uuid);
select tt.rv('cccccccc-0000-0000-0000-000000000073', :'q2') as a3 \gset
select tt.chk('V7-2 stale unbooked open request no longer blocks Reserve', (:'a3'::jsonb->>'ok')='true', :'a3');
select tt.sel(3) as q3 \gset
select tt.su(); update public.ride_requests set status='booked', created_at = now() - interval '30 hours', pickup_at = now() - interval '29 hours' where rider_id=:'R'::uuid and status='open';
select tt.as_(:'R'::uuid);
select tt.rv('cccccccc-0000-0000-0000-000000000074', :'q3') as a4 \gset
select tt.chk('V7-3 an old BOOKED request still blocks', (:'a4'::jsonb->>'reason')='request_open', :'a4');
select tt.su(); update public.ride_requests set status='in_progress' where rider_id=:'R'::uuid and status='booked';
select tt.as_(:'R'::uuid);
select tt.rv('cccccccc-0000-0000-0000-000000000075', :'q3') as a5 \gset
select tt.chk('V7-3 an in-progress ride still blocks', (:'a5'::jsonb->>'reason')='request_open', :'a5');
-- abandon cap
select tt.su(); delete from public.ride_request_op_refusals where rider_id='00000000-0000-0000-0000-000000000007';
select tt.as_('00000000-0000-0000-0000-000000000007');
select count(*) filter (where (public.ride_request_op_abandon(gen_random_uuid())->>'reason') is distinct from 'rate_limited') as under_cap from generate_series(1,60) \gset
select public.ride_request_op_abandon(gen_random_uuid()) as over \gset
select tt.su();
select tt.chk('V7-4 first 60 abandons recorded', :under_cap=60, :'under_cap');
select tt.chk('V7-4 61st abandon is rate_limited, outcome abandoned, nothing written', (:'over'::jsonb->>'reason')='rate_limited' and (:'over'::jsonb->>'outcome')='abandoned' and (select count(*) from public.ride_request_op_refusals where rider_id='00000000-0000-0000-0000-000000000007' and reason='abandoned')=60);
select tt.as_(:'R'::uuid);
select public.ride_request_op_abandon(gen_random_uuid()) as other \gset
select tt.su();
select tt.chk('V7-4 another rider is not affected by the cap', (:'other'::jsonb->>'reason') is distinct from 'rate_limited');
select tt.chk('V7-5 grants unchanged: authenticated yes, anon no', has_function_privilege('authenticated','public.ride_request_op_abandon(uuid)','execute') and not has_function_privilege('anon','public.ride_request_op_abandon(uuid)','execute') and has_function_privilege('authenticated','public.ride_request_create_preferred(uuid,uuid,jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,text,text,boolean)','execute'));
select name, pass, detail from tt.res where name like 'V7-%' order by n;
select count(*) filter (where pass) as pass, count(*) filter (where not pass) as fail from tt.res where name like 'V7-%';
