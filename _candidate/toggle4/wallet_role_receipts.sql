-- TOGGLE4: durable operation receipts + selection revision for wallet_set_method_role (candidate, not applied)
create table if not exists public.wallet_role_state(user_id uuid primary key, revision bigint not null default 0);
create table if not exists public.wallet_role_ops(
  user_id uuid not null, op_id uuid not null, fingerprint text not null,
  outcome jsonb not null, created_at timestamptz not null default now(),
  primary key (user_id, op_id));
alter table public.wallet_role_state enable row level security;
alter table public.wallet_role_ops enable row level security;
revoke all on public.wallet_role_state, public.wallet_role_ops from public, anon, authenticated;

create or replace function public.wallet_role_bump() returns trigger language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(new.user_id, old.user_id);
begin
  if tg_op='UPDATE' and new.is_primary is not distinct from old.is_primary and new.is_secondary is not distinct from old.is_secondary then return new; end if;
  insert into public.wallet_role_state(user_id,revision) values (v,1)
    on conflict (user_id) do update set revision = public.wallet_role_state.revision+1;
  return coalesce(new, old);
end $$;
drop trigger if exists wallet_role_bump_t on public.payment_methods;
create trigger wallet_role_bump_t after insert or delete or update of is_primary,is_secondary on public.payment_methods
  for each row execute function public.wallet_role_bump();

create or replace function public.wallet_role_snapshot() returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object('revision', coalesce((select revision from public.wallet_role_state where user_id=auth.uid()),0),
    'primary',(select id from public.payment_methods where user_id=auth.uid() and is_primary),
    'secondary',(select id from public.payment_methods where user_id=auth.uid() and is_secondary)) $$;

create or replace function public.wallet_role_op_status(p_op uuid) returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce((select outcome from public.wallet_role_ops where user_id=auth.uid() and op_id=p_op), 'null'::jsonb) $$;

drop function if exists public.wallet_set_method_role(uuid,text,boolean,uuid);
create or replace function public.wallet_set_method_role(p_method uuid, p_role text, p_on boolean, p_op uuid, p_expected_rev bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_row public.payment_methods%rowtype; v_fp text; v_old record; v_rev bigint; v_out jsonb;
begin
  if v_uid is null then raise exception 'not signed in' using errcode='28000'; end if;
  if p_op is null or p_expected_rev is null then raise exception 'operation id and expected revision required' using errcode='22023'; end if;
  if p_role not in ('primary','secondary') then raise exception 'bad role' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('wallet_roles:'||v_uid::text,0));
  v_fp := md5(p_method::text||'|'||p_role||'|'||p_on::text||'|'||p_expected_rev::text);
  select * into v_old from public.wallet_role_ops where user_id=v_uid and op_id=p_op;
  if found then
    if v_old.fingerprint <> v_fp then raise exception 'operation id reused for a different intent' using errcode='22023'; end if;
    return v_old.outcome || jsonb_build_object('replayed',true);
  end if;
  select coalesce(revision,0) into v_rev from public.wallet_role_state where user_id=v_uid;
  v_rev := coalesce(v_rev,0);
  if v_rev <> p_expected_rev then
    v_out := jsonb_build_object('op',p_op,'status','conflict','revision',v_rev,
      'primary',(select id from public.payment_methods where user_id=v_uid and is_primary),
      'secondary',(select id from public.payment_methods where user_id=v_uid and is_secondary));
    insert into public.wallet_role_ops(user_id,op_id,fingerprint,outcome) values (v_uid,p_op,v_fp,v_out);
    return v_out;
  end if;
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
  select revision into v_rev from public.wallet_role_state where user_id=v_uid;
  v_out := jsonb_build_object('op',p_op,'status','applied','revision',coalesce(v_rev,0),
    'primary',(select id from public.payment_methods where user_id=v_uid and is_primary),
    'secondary',(select id from public.payment_methods where user_id=v_uid and is_secondary));
  insert into public.wallet_role_ops(user_id,op_id,fingerprint,outcome) values (v_uid,p_op,v_fp,v_out);
  return v_out;
end $$;
revoke all on function public.wallet_set_method_role(uuid,text,boolean,uuid,bigint) from public, anon;
grant execute on function public.wallet_set_method_role(uuid,text,boolean,uuid,bigint) to authenticated;
revoke all on function public.wallet_role_snapshot(), public.wallet_role_op_status(uuid) from public, anon;
grant execute on function public.wallet_role_snapshot(), public.wallet_role_op_status(uuid) to authenticated;
