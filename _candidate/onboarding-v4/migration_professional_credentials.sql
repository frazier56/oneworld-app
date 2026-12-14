-- ONBOARDING V4 — licenses and certifications. FILE ONLY. NOT APPLIED.
-- Apply only after Max's tests pass and Lee gives a plain yes.
-- The onboarding step probes this table. Until it exists the step shows
-- "opening soon" and the member simply continues. Nothing breaks either way.

create table if not exists public.professional_credentials (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('license','certification')),
  name        text not null check (char_length(btrim(name)) between 2 and 120),
  issuer      text check (issuer is null or char_length(issuer) <= 120),
  year        int  check (year is null or year between 1950 and 2100),
  photo_url   text,
  created_at  timestamptz not null default now()
);

create index if not exists professional_credentials_user_idx
  on public.professional_credentials (user_id, created_at);

alter table public.professional_credentials enable row level security;

-- Owner manages their own rows.
create policy professional_credentials_owner_insert
  on public.professional_credentials for insert to authenticated
  with check (user_id = auth.uid());
create policy professional_credentials_owner_update
  on public.professional_credentials for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy professional_credentials_owner_delete
  on public.professional_credentials for delete to authenticated
  using (user_id = auth.uid());

-- Anyone can read: licenses are shown on public profiles because people trust what they can check.
create policy professional_credentials_public_read
  on public.professional_credentials for select to anon, authenticated
  using (true);

grant select on public.professional_credentials to anon, authenticated;
grant insert, update, delete on public.professional_credentials to authenticated;
