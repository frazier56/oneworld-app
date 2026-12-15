-- ONBOARDING V5 — licenses and certifications. FILE ONLY. NOT APPLIED.
-- Apply only after Max's tests pass and Lee gives a plain yes.
-- Replaces the v4 file (never applied). The onboarding step probes this table.
-- Until it exists the step shows "opening soon" and the member simply continues.
--
-- Read rule: no anonymous access. A signed-in member reads their own rows, plus
-- rows of members whose profile is public (profiles.is_public). photo_url follows
-- the same rule because it is a column of the same row.
-- Year rule: 1950 to 2100 inclusive. The app checks the same range before it calls.
-- Any future column needs its own explicit grant below (column-level grants).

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

-- Is this member's profile public? Security definer so the check does not depend on
-- the viewer's own rights on profiles. Returns false for unknown members.
create or replace function public.credential_owner_is_public(uid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select p.is_public from public.profiles p where p.id = uid), false) $$;
revoke all on function public.credential_owner_is_public(uuid) from public, anon;
grant execute on function public.credential_owner_is_public(uuid) to authenticated;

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

-- Read: own rows, or rows of members who are public. Signed-in only. No anon.
create policy professional_credentials_read
  on public.professional_credentials for select to authenticated
  using (user_id = auth.uid() or public.credential_owner_is_public(user_id));

-- Grants: nothing for anon; column-level for authenticated.
revoke all on table public.professional_credentials from public, anon, authenticated;
grant select (id, user_id, kind, name, issuer, year, photo_url, created_at)
  on public.professional_credentials to authenticated;
grant insert (id, user_id, kind, name, issuer, year, photo_url)
  on public.professional_credentials to authenticated;
grant update (id, user_id, kind, name, issuer, year, photo_url)
  on public.professional_credentials to authenticated;
grant delete on public.professional_credentials to authenticated;
