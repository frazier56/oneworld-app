-- OneRide Driving history, part 1 of 2 (ADDITIVE only; nothing the live app uses changes). DRVHIST2: claim/settle model.
-- Adds: private bucket for proof screens, ride_platform_proofs table, admin review RPCs,
-- three columns on ride_driver_platforms. Part 2 (lockdown) ships with the client.
create table if not exists public.ride_platform_proofs (
  id            uuid primary key default gen_random_uuid(),
  driver_id     uuid not null references public.profiles(id) on delete cascade,
  platform      text not null check (platform in ('uber','didi','rappi','indrive')),
  account_path  text not null,
  rating_path   text not null,
  status        text not null default 'checking' check (status in ('checking','pending_review','verified','rejected')),
  reason_code   text,
  rating        numeric check (rating is null or (rating >= 0 and rating <= 5)),
  trips         integer check (trips is null or trips >= 0),
  member_since  date,
  ai            jsonb,
  submission_key text not null,
  version       integer not null default 1,
  result        jsonb,
  settled_at    timestamptz,
  reviewed_by   uuid,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- One open submission per driver and platform: a second tap or a second device cannot start another.
create unique index if not exists ride_platform_proofs_open_uq
  on public.ride_platform_proofs (driver_id, platform) where status in ('checking','pending_review');
create unique index if not exists ride_platform_proofs_key_uq on public.ride_platform_proofs (driver_id, platform, submission_key);
create index if not exists ride_platform_proofs_queue_ix on public.ride_platform_proofs (status, created_at);
alter table public.ride_platform_proofs enable row level security;
revoke all on table public.ride_platform_proofs from anon, authenticated;
-- Column grants: a driver reads their own status and the extracted numbers, never the AI verdict or screen paths.
grant select (id, driver_id, platform, status, reason_code, rating, trips, member_since, created_at, updated_at, submission_key)
  on public.ride_platform_proofs to authenticated;
drop policy if exists ride_platform_proofs_owner_read on public.ride_platform_proofs;
create policy ride_platform_proofs_owner_read on public.ride_platform_proofs
  for select to authenticated using (driver_id = auth.uid());

alter table public.ride_driver_platforms add column if not exists member_since date;
alter table public.ride_driver_platforms add column if not exists verified_at timestamptz;
alter table public.ride_driver_platforms add column if not exists proof_id uuid;

-- Private bucket for the two screens. Owner uploads and reads own folder; admins read all; nobody edits or deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ride-platform-proofs','ride-platform-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists ride_platform_proofs_owner_insert on storage.objects;
create policy ride_platform_proofs_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'ride-platform-proofs' and (storage.foldername(name))[1] = auth.uid()::text
              and (storage.foldername(name))[2] in ('uber','didi','rappi','indrive'));
drop policy if exists ride_platform_proofs_owner_read on storage.objects;
create policy ride_platform_proofs_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'ride-platform-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists ride_platform_proofs_admin_read on storage.objects;
create policy ride_platform_proofs_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'ride-platform-proofs' and public.is_platform_admin());

-- ===== DRVHIST2 functions =====
-- Claim (service role only, one transaction). Keyed to the driver's durable submission key.
create or replace function public.ride_platform_proof_claim(p_driver uuid, p_platform text, p_key text, p_account text, p_rating text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.ride_platform_proofs%rowtype; n integer;
begin
  if p_platform not in ('uber','didi','rappi','indrive') then raise exception 'bad_platform' using errcode = '22023'; end if;
  if p_key !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'bad_key' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_driver::text || ':' || p_platform, 0));
  -- A different key stuck in checking for 5 minutes is closed out; the prior verified rating is never touched.
  update public.ride_platform_proofs
     set status = 'rejected', reason_code = 'timeout', settled_at = now(), updated_at = now(), version = version + 1,
         result = jsonb_build_object('status','rejected','reason','timeout')
   where driver_id = p_driver and platform = p_platform and status = 'checking'
     and submission_key <> p_key and updated_at < now() - interval '300 seconds';
  select * into r from public.ride_platform_proofs where driver_id = p_driver and platform = p_platform and submission_key = p_key for update;
  if found then
    if r.status <> 'checking' then
      return jsonb_build_object('proof_id', r.id, 'version', r.version, 'status', r.status, 'reason', r.reason_code, 'replay', true, 'claimed', false);
    end if;
    if r.updated_at < now() - interval '120 seconds' then
      update public.ride_platform_proofs set version = version + 1, updated_at = now() where id = r.id returning * into r;
      return jsonb_build_object('proof_id', r.id, 'version', r.version, 'status', 'checking', 'replay', false, 'claimed', true);
    end if;
    return jsonb_build_object('proof_id', r.id, 'version', r.version, 'status', 'checking', 'already_open', true, 'claimed', false);
  end if;
  if exists (select 1 from public.ride_platform_proofs where driver_id = p_driver and platform = p_platform and status in ('checking','pending_review')) then
    return jsonb_build_object('status', 'open', 'already_open', true, 'claimed', false);
  end if;
  select count(*) into n from public.ride_platform_proofs where driver_id = p_driver and created_at > now() - interval '24 hours';
  if n >= 5 then return jsonb_build_object('status', 'limit', 'too_many', true, 'claimed', false); end if;
  insert into public.ride_platform_proofs (driver_id, platform, account_path, rating_path, submission_key, status)
  values (p_driver, p_platform, p_account, p_rating, p_key, 'checking') returning * into r;
  return jsonb_build_object('proof_id', r.id, 'version', r.version, 'status', 'checking', 'replay', false, 'claimed', true);
end $$;

-- Settle (service role only, ONE transaction): terminal status + any published rating commit together or not at all.
create or replace function public.ride_platform_proof_settle(
  p_id uuid, p_version integer, p_status text, p_reason text, p_rating numeric, p_trips integer, p_since date, p_ai jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.ride_platform_proofs%rowtype;
begin
  if p_status not in ('verified','pending_review','rejected') then raise exception 'bad_status' using errcode = '22023'; end if;
  select * into r from public.ride_platform_proofs where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.status <> 'checking' or r.version <> p_version then
    return jsonb_build_object('settled', false, 'proof_id', r.id, 'version', r.version, 'status', r.status, 'reason', r.reason_code, 'replay', true);
  end if;
  if p_status = 'verified' then
    if p_rating is null or p_rating < 0 or p_rating > 5 then raise exception 'rating_required' using errcode = '22023'; end if;
    insert into public.ride_driver_platforms (driver_id, platform, rating, trips, member_since, status, verified_at, proof_id)
    values (r.driver_id, r.platform, p_rating, p_trips, p_since, 'verified', now(), r.id)
    on conflict (driver_id, platform) do update
      set rating = excluded.rating, trips = excluded.trips, member_since = excluded.member_since, status = 'verified',
          verified_at = now(), proof_id = excluded.proof_id, updated_at = now();
  end if;
  update public.ride_platform_proofs
     set status = p_status, reason_code = p_reason,
         rating = case when p_status = 'rejected' then null else p_rating end,
         trips = case when p_status = 'rejected' then null else p_trips end,
         member_since = case when p_status = 'rejected' then null else p_since end,
         ai = p_ai, settled_at = now(), updated_at = now(), version = version + 1,
         result = jsonb_build_object('status', p_status, 'reason', p_reason)
   where id = p_id and status = 'checking' and version = p_version;
  if not found then raise exception 'settle_lost' using errcode = '40001'; end if;
  return jsonb_build_object('settled', true, 'proof_id', r.id, 'version', p_version + 1, 'status', p_status, 'reason', p_reason, 'replay', false);
end $$;

-- Bounded orphan reconciler: private objects older than 1 hour that no proof references (service role only).
create or replace function public.ride_platform_proof_orphans(p_limit integer default 20)
returns table (name text) language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
   where o.bucket_id = 'ride-platform-proofs' and o.created_at < now() - interval '1 hour'
     and not exists (select 1 from public.ride_platform_proofs x where x.account_path = o.name or x.rating_path = o.name)
   order by o.created_at limit least(greatest(coalesce(p_limit,20),1),50);
$$;

-- Admin queue (read). Admin only. Returns the version the decision must pin.
create or replace function public.ride_platform_proofs_admin(p_status text default 'pending_review')
returns table (id uuid, driver_id uuid, driver_name text, platform text, status text, reason_code text,
               rating numeric, trips integer, member_since date, account_path text, rating_path text, ai jsonb, created_at timestamptz,
               version integer, current_rating numeric, current_trips integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return query
    select x.id, x.driver_id, p.full_name, x.platform, x.status, x.reason_code, x.rating, x.trips, x.member_since,
           x.account_path, x.rating_path, x.ai, x.created_at, x.version, d.rating, d.trips
      from public.ride_platform_proofs x join public.profiles p on p.id = x.driver_id
      left join public.ride_driver_platforms d on d.driver_id = x.driver_id and d.platform = x.platform and d.status = 'verified'
     where x.status = coalesce(p_status, 'pending_review')
     order by x.created_at asc limit 200;
end $$;

-- Admin decision: version-pinned, row-locked, idempotent. Approve writes the verified row; reject leaves any prior verified rating alone.
create or replace function public.ride_platform_proof_review(
  p_id uuid, p_decision text, p_rating numeric default null, p_trips integer default null,
  p_since date default null, p_note text default null, p_version integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare pr public.ride_platform_proofs%rowtype; r numeric; t integer; s date; want text;
begin
  if not public.is_platform_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if p_decision not in ('approve','reject') then raise exception 'bad_decision' using errcode = '22023'; end if;
  want := case p_decision when 'approve' then 'verified' else 'rejected' end;
  select * into pr from public.ride_platform_proofs where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if pr.status in ('verified','rejected') and pr.reviewed_by is not null then
    if pr.status = want and (p_version is null or p_version <= pr.version) then
      return jsonb_build_object('status', pr.status, 'reason', pr.reason_code, 'version', pr.version, 'replay', true);
    end if;
    raise exception 'already_decided' using errcode = '55000';
  end if;
  if pr.status <> 'pending_review' then raise exception 'not_pending' using errcode = '55000'; end if;
  if p_version is null or p_version <> pr.version then raise exception 'stale_request' using errcode = '40001'; end if;
  if p_decision = 'reject' then
    update public.ride_platform_proofs set status = 'rejected', reason_code = coalesce(nullif(btrim(p_note),''), 'admin_rejected'),
      reviewed_by = auth.uid(), reviewed_at = now(), settled_at = now(), updated_at = now(), version = version + 1,
      result = jsonb_build_object('status','rejected','reason', coalesce(nullif(btrim(p_note),''), 'admin_rejected'))
     where id = p_id returning * into pr;
    return jsonb_build_object('status', pr.status, 'reason', pr.reason_code, 'version', pr.version, 'replay', false);
  end if;
  r := coalesce(p_rating, pr.rating); t := coalesce(p_trips, pr.trips); s := coalesce(p_since, pr.member_since);
  if r is null or r < 0 or r > 5 then raise exception 'rating_required' using errcode = '22023'; end if;
  if t is not null and t < 0 then raise exception 'bad_trips' using errcode = '22023'; end if;
  insert into public.ride_driver_platforms (driver_id, platform, rating, trips, member_since, status, verified_at, proof_id)
  values (pr.driver_id, pr.platform, r, t, s, 'verified', now(), pr.id)
  on conflict (driver_id, platform) do update
    set rating = excluded.rating, trips = excluded.trips, member_since = excluded.member_since, status = 'verified',
        verified_at = now(), proof_id = excluded.proof_id, updated_at = now();
  update public.ride_platform_proofs set status = 'verified', rating = r, trips = t, member_since = s, reason_code = 'admin_approved',
    reviewed_by = auth.uid(), reviewed_at = now(), settled_at = now(), updated_at = now(), version = version + 1,
    result = jsonb_build_object('status','verified','reason','admin_approved')
   where id = p_id returning * into pr;
  return jsonb_build_object('status', pr.status, 'reason', pr.reason_code, 'version', pr.version, 'replay', false);
end $$;

revoke all on function public.ride_platform_proof_claim(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.ride_platform_proof_settle(uuid, integer, text, text, numeric, integer, date, jsonb) from public, anon, authenticated;
revoke all on function public.ride_platform_proof_orphans(integer) from public, anon, authenticated;
grant execute on function public.ride_platform_proof_claim(uuid, text, text, text, text) to service_role;
grant execute on function public.ride_platform_proof_settle(uuid, integer, text, text, numeric, integer, date, jsonb) to service_role;
grant execute on function public.ride_platform_proof_orphans(integer) to service_role;
revoke all on function public.ride_platform_proofs_admin(text) from public, anon;
revoke all on function public.ride_platform_proof_review(uuid, text, numeric, integer, date, text, integer) from public, anon;
grant execute on function public.ride_platform_proofs_admin(text) to authenticated;
grant execute on function public.ride_platform_proof_review(uuid, text, numeric, integer, date, text, integer) to authenticated;
