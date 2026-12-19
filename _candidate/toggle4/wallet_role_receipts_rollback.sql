drop function if exists public.wallet_set_method_role(uuid,text,boolean,uuid,bigint);
drop function if exists public.wallet_role_op_status(uuid);
drop function if exists public.wallet_role_snapshot();
drop trigger if exists wallet_role_bump_t on public.payment_methods;
drop function if exists public.wallet_role_bump();
drop table if exists public.wallet_role_ops;
drop table if exists public.wallet_role_state;
-- then re-apply _candidate/toggle3/wallet_set_method_role.sql
