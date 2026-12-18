-- OneRide saved places (Home / Work / Saved). ADDITIVE ONLY. RLS = hard-block class: needs Max PASS + Lee before apply.
create table if not exists public.ride_saved_places(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 kind text not null check (kind in ('home','work','place')),
 label text not null check (char_length(label) between 3 and 200),
 lat double precision check (lat is null or lat between -90 and 90),
 lng double precision check (lng is null or lng between -180 and 180),
 country text check (country is null or country ~ '^[A-Z]{2}$'),
 cs text check (cs is null or cs in ('place','geocode')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index if not exists ride_saved_places_one_hw on public.ride_saved_places(user_id,kind) where kind in ('home','work');
create index if not exists ride_saved_places_user on public.ride_saved_places(user_id);
alter table public.ride_saved_places enable row level security;
drop policy if exists rsp_rollback_block on public.ride_saved_places;
drop policy if exists rsp_select_own on public.ride_saved_places;
drop policy if exists rsp_insert_own on public.ride_saved_places;
drop policy if exists rsp_update_own on public.ride_saved_places;
drop policy if exists rsp_delete_own on public.ride_saved_places;
create policy rsp_select_own on public.ride_saved_places for select to authenticated using (user_id = auth.uid());
create policy rsp_insert_own on public.ride_saved_places for insert to authenticated with check (user_id = auth.uid());
create policy rsp_update_own on public.ride_saved_places for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy rsp_delete_own on public.ride_saved_places for delete to authenticated using (user_id = auth.uid());
revoke all on public.ride_saved_places from public, anon;
grant select, insert, update, delete on public.ride_saved_places to authenticated;
comment on table public.ride_saved_places is 'OneRide saved places (Home / Work / Saved). Owner-only RLS.';
