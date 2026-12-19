-- Only after the advertised retry window (>=30 days) with no receipt younger than it. Refuses otherwise.
do $$ begin
  if exists (select 1 from public.wallet_role_ops where created_at > now() - interval '30 days') then
    raise exception 'receipts younger than the 30-day retry window exist; keep them' using errcode='55000';
  end if;
end $$;
drop function if exists public.wallet_set_method_role(uuid,text,boolean,uuid,bigint);
drop function if exists public.wallet_role_op_status(uuid);
drop function if exists public.wallet_role_snapshot();
drop trigger if exists wallet_role_bump_t on public.payment_methods;
drop function if exists public.wallet_role_bump();
drop table if exists public.wallet_role_ops;
drop table if exists public.wallet_role_state;
