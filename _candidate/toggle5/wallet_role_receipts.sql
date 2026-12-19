-- TOGGLE5: owner-first lock for ALL writes to the wallet role set + validated revision inside the write txn (candidate, NOT applied to hosted)
-- Supersedes _candidate/toggle4/wallet_role_receipts.sql. Safe to run on top of TOGGLE4 or on a clean DB. Idempotent.
create table if not exists public.wallet_role_state(user_id uuid primary key, revision bigint not null default 0);
create table if not exists public.wallet_role_ops(
  user_id uuid not null, op_id uuid not null, fingerprint text not null,
  outcome jsonb not null, created_at timestamptz not null default now(),
  primary key (user_id, op_id));
alter table public.wallet_role_state enable row level security;
alter table public.wallet_role_ops enable row level security;
revoke all on public.wallet_role_state, public.wallet_role_ops from public, anon, authenticated;

-- one owner lock per account; every writer of the role set takes it BEFORE it touches payment_methods rows where it can
create or replace function public.wallet_roles_lock(p_uid uuid) returns void language sql security definer set search_path = public as $$
  select pg_advisory_xact_lock(hashtextextended('wallet_roles:'||p_uid::text,0)) $$;
revoke all on function public.wallet_roles_lock(uuid) from public, anon, authenticated;

-- statement-level: direct authenticated DML (older clients via PostgREST, RLS own-row) locks before any row is touched
create or replace function public.wallet_role_lock_stmt() returns trigger language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is not null then perform public.wallet_roles_lock(v); end if;
  return null;
end $$;
-- row-level: service-role writers (detach, enrollment, default promotion) have no auth.uid(); lock the row's owner (re-entrant)
create or replace function public.wallet_role_lock_row() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid := coalesce(old.user_id, new.user_id); b uuid := coalesce(new.user_id, old.user_id);
begin
  if a is distinct from b then
    perform public.wallet_roles_lock(least(a,b)); perform public.wallet_roles_lock(greatest(a,b));
  else perform public.wallet_roles_lock(a); end if;
  return coalesce(new, old);
end $$;
drop trigger if exists wallet_role_a_lock_stmt on public.payment_methods;
create trigger wallet_role_a_lock_stmt before insert or delete or update of is_primary,is_secondary,user_id on public.payment_methods
  for each statement execute function public.wallet_role_lock_stmt();
drop trigger if exists wallet_role_b_lock_row on public.payment_methods;
create trigger wallet_role_b_lock_row before insert or delete or update of is_primary,is_secondary,user_id on public.payment_methods
  for each row execute function public.wallet_role_lock_row();

-- revision bump (unchanged from TOGGLE4; fires after the lock triggers by name order: a_ < b_ < wallet_role_bump_t)
create or replace function public.wallet_role_bump() returns trigger language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(new.user_id, old.user_id);
begin
  if tg_op='UPDATE' and new.is_primary is not distinct from old.is_primary and new.is_secondary is not distinct from old.is_secondary and new.user_id is not distinct from old.user_id then return new; end if;
  insert into public.wallet_role_state(user_id,revision) values (v,1)
    on conflict (user_id) do update set revision = public.wallet_role_state.revision+1;
  if tg_op='UPDATE' and new.user_id is distinct from old.user_id then
    insert into public.wallet_role_state(user_id,revision) values (old.user_id,1)
      on conflict (user_id) do update set revision = public.wallet_role_state.revision+1;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists wallet_role_bump_t on public.payment_methods;
create trigger wallet_role_bump_t after insert or delete or update of is_primary,is_secondary,user_id on public.payment_methods
  for each row execute function public.wallet_role_bump();

create or replace function public.wallet_role_snapshot() returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object('revision', coalesce((select revision from public.wallet_role_state where user_id=auth.uid()),0),
    'primary',(select id from public.payment_methods where user_id=auth.uid() and is_primary),
    'secondary',(select id from public.payment_methods where user_id=auth.uid() and is_secondary)) $$;

create or replace function public.wallet_role_op_status(p_op uuid) returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce((select outcome from public.wallet_role_ops where user_id=auth.uid() and op_id=p_op), 'null'::jsonb) $$;

drop function if exists public.wallet_set_method_role(uuid,text,boolean,uuid,bigint);
drop function if exists public.wallet_set_method_role(uuid,text,boolean,uuid);
create or replace function public.wallet_set_method_role(p_method uuid, p_role text, p_on boolean, p_op uuid, p_expected_rev bigint, p_expected jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_row public.payment_methods%rowtype; v_fp text; v_old record; v_rev bigint; v_out jsonb; v_n int;
        v_prim uuid; v_sec uuid;
begin
  if v_uid is null then raise exception 'not signed in' using errcode='28000'; end if;
  if p_op is null or p_expected_rev is null then raise exception 'operation id and expected revision required' using errcode='22023'; end if;
  if p_role not in ('primary','secondary') then raise exception 'bad role' using errcode='22023'; end if;
  -- 1. owner lock FIRST, before any payment_methods access
  perform public.wallet_roles_lock(v_uid);
  v_fp := md5(p_method::text||'|'||p_role||'|'||p_on::text||'|'||p_expected_rev::text||'|'||coalesce(p_expected::text,''));
  select * into v_old from public.wallet_role_ops where user_id=v_uid and op_id=p_op;
  if found then
    if v_old.fingerprint <> v_fp then raise exception 'operation id reused for a different intent' using errcode='22023'; end if;
    return v_old.outcome || jsonb_build_object('replayed',true);
  end if;
  -- 2. canonical revision + selected set, validated inside this write txn (owner lock held, so no lock-honouring writer can interleave)
  select coalesce(revision,0) into v_rev from public.wallet_role_state where user_id=v_uid;
  v_rev := coalesce(v_rev,0);
  select id into v_prim from public.payment_methods where user_id=v_uid and is_primary;
  select id into v_sec  from public.payment_methods where user_id=v_uid and is_secondary;
  if v_rev <> p_expected_rev
     or (p_expected is not null and ((p_expected->>'primary') is distinct from v_prim::text or (p_expected->>'secondary') is distinct from v_sec::text)) then
    v_out := jsonb_build_object('op',p_op,'status','conflict','revision',v_rev,'primary',v_prim,'secondary',v_sec);
    insert into public.wallet_role_ops(user_id,op_id,fingerprint,outcome) values (v_uid,p_op,v_fp,v_out);
    return v_out;
  end if;
  -- 3. row locks without waiting: a writer that took its row lock first (and has not yet asked for the owner lock) must not
  --    deadlock us. Report busy with NO receipt and ZERO writes; the client retries the same op and revalidates.
  begin
    perform 1 from public.payment_methods where user_id=v_uid and (id=p_method or is_primary or is_secondary) order by id for update nowait;
  exception when lock_not_available then
    return jsonb_build_object('op',p_op,'status','busy','revision',v_rev,'primary',v_prim,'secondary',v_sec);
  end;
  select * into v_row from public.payment_methods where id=p_method and user_id=v_uid;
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
revoke all on function public.wallet_set_method_role(uuid,text,boolean,uuid,bigint,jsonb) from public, anon;
grant execute on function public.wallet_set_method_role(uuid,text,boolean,uuid,bigint,jsonb) to authenticated;
revoke all on function public.wallet_role_snapshot(), public.wallet_role_op_status(uuid) from public, anon;
grant execute on function public.wallet_role_snapshot(), public.wallet_role_op_status(uuid) to authenticated;
