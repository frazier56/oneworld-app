-- CANDIDATE ONLY. NOT APPLIED. Additive and idempotent. Run AFTER migration_profession_categories_v10_server_owned.sql and ..._v11_other_is_manual.sql.
-- v12 (Max, v13 hold): the SERVER decides write order, last writer wins BY CLIENT SAVE TIME, so a write the server received earlier but completes
--   later (held request, slow network, page closed and reopened, reload) can never overwrite a newer save. No client queue can promise that.
--   S. Every profile write of one save carries the same save token (profession_save_token, a bigint: milliseconds * 1000 + a per-member counter,
--      made monotonic on the client with Date.now() and a max persisted in localStorage). The column keeps the LAST APPLIED token for the member.
--   S1. A write whose token is OLDER than the stored one is ignored as a whole (the trigger returns the unchanged row; the statement still
--      succeeds and returns the row, so the client reads the stored token and knows a newer save exists: "superseded").
--   S2. A write with an equal or newer token is applied and stores its token. All writes of one save (title/profile PATCH, category PATCH) share a token, so they all apply.
--   S3. A write with no token (older client builds, edge functions) is applied as before and leaves the stored token alone.
--   The v10/v11 rules (P, T, B, A) are unchanged and run after this check.
-- [GRANT] same shape as the other profession_category columns: own-row select and update only (existing policies apply). SELECT on profiles is
--   COLUMN-level (sync_public_column_grants() does not cover profiles), so the select grant is required for the client read-back.
-- Every policy/grant line is tagged -- [RLS/grant line, needs approval]. No policy is created, changed or dropped. No data is rewritten.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='profession_category_title') then
    raise exception 'apply migration_profession_categories_v10_server_owned.sql and v11 first';
  end if;
end $$;

alter table public.profiles add column if not exists profession_save_token bigint;
comment on column public.profiles.profession_save_token is 'v12: client save token of the last applied profile/title/category write; older tokens are ignored by profiles_profession_category_guard';

grant select (profession_save_token), update (profession_save_token) on public.profiles to authenticated;  -- [RLS/grant line, needs approval]

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  carried boolean := new.profession_category_title is not null;
  mk text := public.profession_norm(new.profession_category_title);
begin
  -- S1: a write from an older save than the one already applied is ignored as a whole; the row comes back unchanged
  if new.profession_save_token is not null and old.profession_save_token is not null
     and new.profession_save_token < old.profession_save_token then
    return old;
  end if;
  new.profession_category_title := null;              -- consumed: the token never persists
  -- P: never demote a manual choice (category, explicit Other, or blank) with an automatic write.
  if coalesce(old.profession_category_manual, false) and not coalesce(new.profession_category_manual, false) then
    new.profession_category := old.profession_category;
    new.profession_category_manual := true;
    new.profession_category_stale := false;
    return new;
  end if;
  -- invariant: a category the member chose by hand (or an explicit blank) is never stale
  if coalesce(new.profession_category_manual, false) then
    new.profession_category_stale := false;
    return new;
  end if;
  -- T: an automatic write derived from a title the row no longer has is discarded; the row stays as it was
  if carried then
    if mk is distinct from public.profession_norm(new.job_title) then
      new.profession_category := old.profession_category;
      new.profession_category_stale := old.profession_category_stale;
    else
      new.profession_category_stale := false;
    end if;
    return new;
  end if;
  -- A (v9): the title changed but this statement did not touch the category and the member never chose it -> filed for the OLD title
  if new.job_title is distinct from old.job_title
     and new.profession_category is not distinct from old.profession_category
     and not coalesce(old.profession_category_manual, false) then
    new.profession_category_stale := true;
  -- B (v9): a category was written without a token -> fresh for whatever the title is now
  elsif new.profession_category is distinct from old.profession_category then
    new.profession_category_stale := false;
  end if;
  return new;
end $$;

drop trigger if exists profiles_profession_category_guard on public.profiles;
create trigger profiles_profession_category_guard
  before update of job_title, profession_category, profession_category_manual, profession_category_stale, profession_category_title, profession_save_token on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update) or returns OLD; it is not security definer and reads no other table.
