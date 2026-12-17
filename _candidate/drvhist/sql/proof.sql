begin;
create temp table pf(n text, ok boolean, info text); grant all on pf to public;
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

-- OneRide Driving history, part 2 of 2 (LOCKDOWN). Apply together with the client release, not before.
-- (1) Drivers can no longer write a rating or trip count: ride_driver_extras_save keeps only "driving since" and removal.
-- (2) Passengers only ever see VERIFIED platform rows.
create or replace function public.ride_driver_extras_save(p_set_since boolean, p_since date, p_upsert jsonb, p_remove text[])
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  if jsonb_array_length(coalesce(p_upsert, '[]'::jsonb)) > 0 then raise exception 'self_report_disabled' using errcode = '42501'; end if;
  if p_set_since then
    if p_since is not null and (p_since > current_date or p_since < date '1950-01-01') then raise exception 'bad_date' using errcode = '22023'; end if;
    update public.ride_vehicles set driving_since = p_since where owner_id = uid;
    if not found then raise exception 'no_vehicle' using errcode = 'P0002'; end if;
  end if;
  if exists (select 1 from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[])) and status = 'verified') then
    raise exception 'verified_locked' using errcode = '42501'; end if;
  delete from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[]));
end $$;
-- Old self-reported rows (none exist today) never show.
delete from public.ride_driver_platforms where status = 'self_reported';
create or replace function public.ride_driver_card(p_driver uuid)
returns table(driving_since date, licence_on_file boolean, platforms jsonb, rides_completed integer)
language sql stable security definer set search_path = '' as $$
  select v.driving_since,
         exists (select 1 from public.identity_verifications i
                  where i.user_id = v.owner_id and lower(i.status) in ('approved','verified')
                    and (i.doc_type ilike '%licen%' or i.doc_type ilike '%driv%')),
         coalesce((select jsonb_agg(jsonb_build_object('platform', d.platform, 'rating', d.rating, 'trips', d.trips, 'status', d.status, 'since', d.member_since))
                     from public.ride_driver_platforms d where d.driver_id = v.owner_id and d.status = 'verified'), '[]'::jsonb),
         (select count(*)::int from public.ride_requests r where r.booked_driver_id = v.owner_id and r.status = 'completed')
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  where v.owner_id = p_driver and p.suspended_at is null and coalesce(p.admin_locked,false) = false
    and coalesce(p.is_public,true) = true and p.is_sample = false;
$$;
revoke insert, update, delete on table public.ride_driver_platforms from authenticated;

-- fixtures (as postgres)
insert into public.platform_admins(user_id) values ('0c1b834c-a63d-4841-81e6-4d93562f576e') on conflict do nothing;
create or replace function pg_temp.t(n text, ok boolean, info text default '') returns void language sql as $$ insert into pf values (n, coalesce(ok,false), info) $$;
select pg_temp.t('bucket private', (select not public from storage.buckets where id='ride-platform-proofs'));
select pg_temp.t('storage policies 3', (select count(*)=3 from pg_policies where schemaname='storage' and policyname like 'ride_platform_proofs_%'));
select pg_temp.t('card verified-only def', (select pg_get_functiondef('public.ride_driver_card(uuid)'::regprocedure) like '%d.status = ''verified''%'));
insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','uber','2bd6d61d-bfda-4dc3-ba24-96df80a931a5/uber/a.jpg','2bd6d61d-bfda-4dc3-ba24-96df80a931a5/uber/r.jpg','checking');
do $$ begin begin insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','uber','x','y','checking'); perform pg_temp.t('dup open (checking) blocked', false); exception when unique_violation then perform pg_temp.t('dup open (checking) blocked', true); end; end $$;
update public.ride_platform_proofs set status='pending_review', rating=4.93, trips=1204, member_since='2021-03-01' where driver_id='2bd6d61d-bfda-4dc3-ba24-96df80a931a5' and platform='uber';
do $$ begin begin insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','uber','x','y','pending_review'); perform pg_temp.t('dup open (pending) blocked', false); exception when unique_violation then perform pg_temp.t('dup open (pending) blocked', true); end; end $$;
insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','didi','p','q','pending_review');
create temp table ids as select id, platform from public.ride_platform_proofs; grant select on ids to public;
reset role; select set_config('request.jwt.claim.sub','2bd6d61d-bfda-4dc3-ba24-96df80a931a5',true), set_config('request.jwt.claims','{"sub":"2bd6d61d-bfda-4dc3-ba24-96df80a931a5","role":"authenticated"}',true); set local role authenticated;

select pg_temp.t('driver sees own proofs', (select count(*)=2 from public.ride_platform_proofs));
do $$ begin begin perform ai from public.ride_platform_proofs; perform pg_temp.t('driver cannot read ai column', false); exception when insufficient_privilege then perform pg_temp.t('driver cannot read ai column', true); end; end $$;
do $$ begin begin insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','rappi','a','b'); perform pg_temp.t('driver cannot insert proof', false); exception when insufficient_privilege then perform pg_temp.t('driver cannot insert proof', true); end; end $$;
do $$ begin begin update public.ride_platform_proofs set status='verified', rating=5; perform pg_temp.t('driver cannot self-verify (update)', false); exception when insufficient_privilege then perform pg_temp.t('driver cannot self-verify (update)', true); end; end $$;
do $$ begin begin insert into public.ride_driver_platforms(driver_id,platform,rating,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','didi',5,'verified'); perform pg_temp.t('driver cannot insert platform row', false); exception when insufficient_privilege then perform pg_temp.t('driver cannot insert platform row', true); end; end $$;
do $$ begin begin perform public.ride_driver_extras_save(false,null,'[{"platform":"uber","rating":5,"trips":9999}]'::jsonb,'{}'); perform pg_temp.t('typed rating refused', false); exception when others then perform pg_temp.t('typed rating refused', sqlerrm='self_report_disabled', sqlerrm); end; end $$;
do $$ begin begin perform public.ride_driver_extras_save(false,null,'[]'::jsonb,'{}'); perform pg_temp.t('empty extras save ok', true); exception when others then perform pg_temp.t('empty extras save ok', false, sqlerrm); end; end $$;
do $$ begin begin perform * from public.ride_platform_proofs_admin(); perform pg_temp.t('non-admin list refused', false); exception when others then perform pg_temp.t('non-admin list refused', sqlstate='42501', sqlerrm); end; end $$;
do $$ declare i uuid; begin select id into i from ids where platform='uber'; begin perform public.ride_platform_proof_review(i,'approve'); perform pg_temp.t('non-admin approve refused', false); exception when others then perform pg_temp.t('non-admin approve refused', sqlstate='42501', sqlerrm); end; end $$;
reset role; select set_config('request.jwt.claim.sub','0c1b834c-a63d-4841-81e6-4d93562f576e',true), set_config('request.jwt.claims','{"sub":"0c1b834c-a63d-4841-81e6-4d93562f576e","role":"authenticated"}',true); set local role authenticated;

select pg_temp.t('admin list 2 pending', (select count(*)=2 from public.ride_platform_proofs_admin()));
do $$ declare i uuid; begin select id into i from ids where platform='uber'; perform public.ride_platform_proof_review(i,'approve'); end $$;
do $$ declare i uuid; begin select id into i from ids where platform='uber'; begin perform public.ride_platform_proof_review(i,'reject'); perform pg_temp.t('re-review refused', false); exception when others then perform pg_temp.t('re-review refused', sqlstate='55000', sqlerrm); end; end $$;
do $$ declare i uuid; begin select id into i from ids where platform='didi'; perform public.ride_platform_proof_review(i,'approve'); perform pg_temp.t('approve without rating refused', false); exception when others then perform pg_temp.t('approve without rating refused', sqlstate='22023', sqlerrm); end $$;
do $$ declare i uuid; begin select id into i from ids where platform='didi'; perform public.ride_platform_proof_review(i,'reject',null,null,null,'not_platform'); end $$;
reset role;
select pg_temp.t('approve -> verified row w/ extracted numbers', (select rating=4.93 and trips=1204 and member_since='2021-03-01' and status='verified' and proof_id is not null from public.ride_driver_platforms where driver_id='2bd6d61d-bfda-4dc3-ba24-96df80a931a5' and platform='uber'));
select pg_temp.t('reject recorded', (select status='rejected' and reason_code='not_platform' from public.ride_platform_proofs where platform='didi'));
select pg_temp.t('after reject driver can open a new didi submission', (with x as (insert into public.ride_platform_proofs(driver_id,platform,account_path,rating_path,status) values ('2bd6d61d-bfda-4dc3-ba24-96df80a931a5','didi','n','m','checking') returning 1) select count(*)=1 from x));
select n, ok, info from pf order by ok, n;
rollback;