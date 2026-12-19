-- TOGGLE3: one transactional, idempotent role change for a payment method. FILE ONLY - not applied (payment area).
-- Rolls back as a unit: a rejected switch leaves the original primary/backup untouched.
create or replace function public.wallet_set_method_role(p_method uuid, p_role text, p_on boolean, p_op uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_row public.payment_methods%rowtype;
begin
  if v_uid is null then raise exception 'not signed in' using errcode='28000'; end if;
  if p_role not in ('primary','secondary') then raise exception 'bad role' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wallet_roles:'||v_uid::text,0));
  select * into v_row from public.payment_methods where id=p_method and user_id=v_uid for update;
  if not found then raise exception 'method not found' using errcode='P0002'; end if;
  if p_role='primary' then
    if p_on then
      update public.payment_methods set is_primary=false where user_id=v_uid and is_primary and id<>p_method;
      update public.payment_methods set is_primary=true, is_secondary=false where id=p_method;
    elsif v_row.is_primary then
      raise exception 'primary cannot be switched off, choose another primary' using errcode='22023';
    end if;
  else
    if p_on then
      if v_row.is_primary then raise exception 'primary cannot also be the backup' using errcode='22023'; end if;
      update public.payment_methods set is_secondary=false where user_id=v_uid and is_secondary and id<>p_method;
      update public.payment_methods set is_secondary=true where id=p_method;
    else
      update public.payment_methods set is_secondary=false where id=p_method;
    end if;
  end if;
  return (select jsonb_build_object('op',p_op,'primary',(select id from public.payment_methods where user_id=v_uid and is_primary),
    'secondary',(select id from public.payment_methods where user_id=v_uid and is_secondary)));
end $$;
revoke all on function public.wallet_set_method_role(uuid,text,boolean,uuid) from public, anon;
grant execute on function public.wallet_set_method_role(uuid,text,boolean,uuid) to authenticated;
