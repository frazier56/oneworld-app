-- ROLLED-BACK PROOF. Run as ONE query: the migration file text first, then this DO block. It always ends in an exception,
-- so the whole implicit transaction (migration included) rolls back. The exception message carries the receipt.
do $proof$
declare
  adm uuid := (select user_id from public.platform_admins limit 1);
  rid uuid := '40dd668b-c60c-44c7-98ef-644b9cff344a';
  drv uuid; ok int := 0; bad int := 0; log text := ''; r jsonb; v text; t text;
begin
  create temp table _p(n int generated always as identity, name text, pass boolean) on commit drop;
  -- helper via inline blocks
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  begin perform public.admin_oneride_driver_pay_links(rid); insert into _p(name,pass) values ('non-admin cannot read pay links', false);
  exception when sqlstate '42501' then insert into _p(name,pass) values ('non-admin cannot read pay links', true); end;
  begin perform public.admin_oneride_payout_sent(rid,'paypal','X'); insert into _p(name,pass) values ('non-admin cannot record payout', false);
  exception when sqlstate '42501' then insert into _p(name,pass) values ('non-admin cannot record payout', true); end;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', adm::text, true);
  begin perform public.admin_oneride_payout_sent(rid,'bitcoin','X'); insert into _p(name,pass) values ('unknown method rejected', false);
  exception when sqlstate '22023' then insert into _p(name,pass) values ('unknown method rejected', true); end;
  begin perform public.admin_oneride_payout_sent(rid,'paypal','  '); insert into _p(name,pass) values ('paypal needs reference', false);
  exception when sqlstate '22023' then insert into _p(name,pass) values ('paypal needs reference', true); end;
  begin perform public.admin_oneride_payout_sent(rid,'wise',null); insert into _p(name,pass) values ('wise needs reference', false);
  exception when sqlstate '22023' then insert into _p(name,pass) values ('wise needs reference', true); end;
  begin perform public.admin_oneride_payout_sent(gen_random_uuid(),'paypal','X'); insert into _p(name,pass) values ('unknown ride rejected', false);
  exception when sqlstate 'P0002' then insert into _p(name,pass) values ('unknown ride rejected', true); end;
  select booked_driver_id into drv from public.ride_requests where id = rid;
  r := public.admin_oneride_driver_pay_links(rid);
  insert into _p(name,pass) values ('pay links returns object with both keys', r ? 'paypal' and r ? 'wise');
  update public.ride_requests set status='completed', started_at=now()-interval '1 hour', completed_at=now() where id=rid;
  r := public.admin_oneride_payout_sent(rid,'paypal','PP-PROOF-1','proof');
  insert into _p(name,pass) values ('paypal payout recorded', (r->>'ok')='true' and (select payout_status from public.ride_requests where id=rid)='transferred');
  begin perform public.admin_oneride_payout_sent(rid,'wise','W-1'); insert into _p(name,pass) values ('second payout rejected', false);
  exception when sqlstate '23505' then insert into _p(name,pass) values ('second payout rejected', true); end;
  insert into _p(name,pass) values ('audit row has method and reference',
    exists(select 1 from public.admin_audit_log where action='payout' and resource='oneride_driver' and metadata->>'method'='paypal' and metadata->>'reference'='PP-PROOF-1' and metadata->>'ride'=rid::text));
  -- id type read: type only, never the number
  perform public.set_local_payout('bank','Bancolombia','ahorros','1234567890',null,'Proof Holder','PP','AB1234567');
  insert into _p(name,pass) values ('id type read returns saved PP', public.my_local_payout_id_type()='PP');
  insert into _p(name,pass) values ('id type read never contains the number', position('AB1234567' in coalesce(public.my_local_payout_id_type(),''))=0
     and position('AB1234567' in coalesce((select to_jsonb(x)::text from public.my_local_payout() x limit 1),''))=0);
  perform public.set_local_payout('bank','Bancolombia','ahorros','1234567890',null,'Proof Holder','CE','CE1234567');
  insert into _p(name,pass) values ('id type read follows replacement', public.my_local_payout_id_type()='CE');
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '{}', true);
  insert into _p(name,pass) values ('signed-out id type read is null', public.my_local_payout_id_type() is null);
  insert into _p(name,pass) values ('anon cannot execute id type read', not has_function_privilege('anon','public.my_local_payout_id_type()','execute'));
  insert into _p(name,pass) values ('authenticated can execute id type read', has_function_privilege('authenticated','public.my_local_payout_id_type()','execute'));
  insert into _p(name,pass) values ('anon cannot execute pay links', not has_function_privilege('anon','public.admin_oneride_driver_pay_links(uuid)','execute'));
  select count(*) filter (where pass), count(*) filter (where not pass), string_agg(n||':'||name||'='||pass, '; ' order by n) into ok, bad, log from _p;
  raise exception 'ROLLBACK_PROOF passed=% failed=% :: %', ok, bad, log;
end $proof$;
