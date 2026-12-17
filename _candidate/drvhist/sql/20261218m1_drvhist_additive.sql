-- OneRide Driving history, part 1 of 2 (ADDITIVE only; nothing the live app uses changes).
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
  reviewed_by   uuid,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- One open submission per driver and platform: a second tap or a second device cannot start another.
create unique index if not exists ride_platform_proofs_open_uq
  on public.ride_platform_proofs (driver_id, platform) where status in ('checking','pending_review');
create index if not exists ride_platform_proofs_queue_ix on public.ride_platform_proofs (status, created_at);
alter table public.ride_platform_proofs enable row level security;
revoke all on table public.ride_platform_proofs from anon, authenticated;
-- Column grants: a driver reads their own status and the extracted numbers, never the AI verdict or screen paths.
grant select (id, driver_id, platform, status, reason_code, rating, trips, member_since, created_at)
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

-- Admin queue (read). Admin only; the My-car/admin tab lists these and signs the two paths with storage.createSignedUrl.
create or replace function public.ride_platform_proofs_admin(p_status text default 'pending_review')
returns table (id uuid, driver_id uuid, driver_name text, platform text, status text, reason_code text,
               rating numeric, trips integer, member_since date, account_path text, rating_path text, ai jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return query
    select x.id, x.driver_id, p.full_name, x.platform, x.status, x.reason_code, x.rating, x.trips, x.member_since,
           x.account_path, x.rating_path, x.ai, x.created_at
      from public.ride_platform_proofs x join public.profiles p on p.id = x.driver_id
     where x.status = coalesce(p_status, 'pending_review')
     order by x.created_at asc limit 200;
end $$;

-- Admin decision. Approve writes the verified row the passenger sees; reject lets the driver try again.
create or replace function public.ride_platform_proof_review(
  p_id uuid, p_decision text, p_rating numeric default null, p_trips integer default null,
  p_since date default null, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare pr public.ride_platform_proofs%rowtype; r numeric; t integer; s date;
begin
  if not public.is_platform_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if p_decision not in ('approve','reject') then raise exception 'bad_decision' using errcode = '22023'; end if;
  select * into pr from public.ride_platform_proofs where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if pr.status <> 'pending_review' then raise exception 'not_pending' using errcode = '55000'; end if;
  if p_decision = 'reject' then
    update public.ride_platform_proofs set status = 'rejected', reason_code = coalesce(nullif(btrim(p_note),''), 'admin_rejected'),
      reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now() where id = p_id;
    return;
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
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now() where id = p_id;
end $$;
revoke all on function public.ride_platform_proofs_admin(text) from public, anon;
revoke all on function public.ride_platform_proof_review(uuid, text, numeric, integer, date, text) from public, anon;
grant execute on function public.ride_platform_proofs_admin(text) to authenticated;
grant execute on function public.ride_platform_proof_review(uuid, text, numeric, integer, date, text) to authenticated;
