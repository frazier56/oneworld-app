-- Applied 2026-12-17 via Supabase dashboard (see claude/ONERIDE_DB_APPLIED_PASSPORT_2026-12-17.md). Candidate migration for the OneRide driver passport (Lee UAT 16 Dec 2026).
-- Root cause of "Esneyder's profile shows no car": ride_vehicles and ride_vehicle_checks are owner-only
-- under RLS, so no other member can read a driver's car. This adds a public-safe card RPC.
alter table public.ride_vehicles add column if not exists driving_since date;

create table if not exists public.ride_driver_platforms (
  driver_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('uber','didi','rappi','indrive')),
  rating numeric(3,2) check (rating is null or (rating between 0 and 5)),
  trips integer check (trips is null or trips >= 0),
  proof_url text,
  status text not null default 'self_reported' check (status in ('self_reported','verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (driver_id, platform)
);
alter table public.ride_driver_platforms enable row level security;
create policy ride_driver_platforms_owner_rw on public.ride_driver_platforms
  for all using (driver_id = auth.uid()) with check (driver_id = auth.uid() and status = 'self_reported');

create or replace function public.ride_driver_card(p_driver uuid)
returns table(plate text, driving_since date, licence_on_file boolean, photos text[], platforms jsonb)
language sql stable security definer set search_path = ''
as $$
  select v.plate, v.driving_since,
         exists (select 1 from public.ride_vehicle_checks c where c.owner_id = v.owner_id and c.status = 'approved'),
         coalesce((select c.photos from public.ride_vehicle_checks c
                    where c.owner_id = v.owner_id and c.status = 'approved'
                    order by c.created_at desc limit 1), '{}'::text[]),
         coalesce((select jsonb_agg(jsonb_build_object('platform', d.platform, 'rating', d.rating, 'trips', d.trips, 'status', d.status))
                     from public.ride_driver_platforms d where d.driver_id = v.owner_id), '[]'::jsonb)
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  where v.owner_id = p_driver and p.suspended_at is null and coalesce(p.admin_locked,false) = false
    and coalesce(p.is_public,true) = true and p.is_sample = false;
$$;
revoke all on function public.ride_driver_card(uuid) from public;
grant execute on function public.ride_driver_card(uuid) to authenticated;
