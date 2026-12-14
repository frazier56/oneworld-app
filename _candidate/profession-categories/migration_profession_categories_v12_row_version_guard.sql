-- CANDIDATE ONLY. NOT APPLIED. Additive and idempotent. Run AFTER migration_profession_categories_v10_server_owned.sql and ..._v11_other_is_manual.sql (v11 is optional: the function body below is the v11 rule set).
-- v12 (Max, v14 hold): the SERVER decides write order with a VERSION COUNTER it owns (optimistic concurrency). No client clock, no client-made ordering, so two devices
--   with different clocks can never reject a current save or let an older one win.
--   V. profiles.profession_row_version (bigint, null = 0) is incremented only by this trigger, by 1, on every accepted guarded write.
--   V1. A guarded write carries profession_expected_version (the version the client read). It is applied only if it equals the stored version (null counts as 0).
--       Otherwise it is ignored as a whole: the trigger returns the unchanged row (the statement still succeeds and returns the unchanged row), so the client sees
--       that its own nonce did not come back = "a newer save exists".
--   V2. Accepted writes store profession_save_nonce (a random per-write id, never an ordering) and return the new version; the next write of the SAME save sends that
--       version, so one save never rejects itself. profession_expected_version is consumed (never persists).
--   V3. A write with no expected version (older client builds, edge functions, other screens) is applied as before and leaves version and nonce alone.
--   Row locking makes this safe under concurrent writers: a second UPDATE waits for the first, then the trigger sees the committed version.
--   The v10/v11 rules (P, T, B, A) are unchanged and run after this check.
-- [GRANT] same shape as the other profession_category columns: own-row select and update only (existing policies apply). SELECT on profiles is COLUMN-level
--   (sync_public_column_grants() does not cover profiles), so the select grants are required for the client read.
-- Every policy/grant line is tagged -- [RLS/grant line, needs approval]. No policy is created, changed or dropped. No data is rewritten.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='profession_category_title') then
    raise exception 'apply migration_profession_categories_v10_server_owned.sql and v11 first';
  end if;
end $$;

alter table public.profiles add column if not exists profession_row_version bigint;
alter table public.profiles add column if not exists profession_expected_version bigint;
alter table public.profiles add column if not exists profession_save_nonce text;
comment on column public.profiles.profession_row_version is 'v12: server-owned counter, +1 on every accepted guarded profile write (profiles_profession_category_guard); null = 0';
comment on column public.profiles.profession_expected_version is 'v12: the version the client read; consumed by the guard, never persists';
comment on column public.profiles.profession_save_nonce is 'v12: random id of the last accepted guarded write; the client compares it to know its write was applied';

-- the counter is written only by the trigger (no client UPDATE grant on it); the client may read it and may send the expected version and the nonce.
grant select (profession_row_version, profession_save_nonce, profession_expected_version), update (profession_expected_version, profession_save_nonce) on public.profiles to authenticated;  -- [RLS/grant line, needs approval]

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  carried boolean := new.profession_category_title is not null;
  mk text := public.profession_norm(new.profession_category_title);
begin
  -- V1: a guarded write is applied only against the version the client read; any other version means a newer write already happened -> ignored as a whole, row unchanged
  if new.profession_expected_version is not null then
    if coalesce(old.profession_row_version, 0) <> new.profession_expected_version then
      return old;
    end if;
    new.profession_row_version := coalesce(old.profession_row_version, 0) + 1;   -- V: only the server counts
    new.profession_expected_version := null;                                      -- consumed: never persists
  end if;
  new.profession_category_title := null;              -- consumed: the title marker never persists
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
  -- B (v9): a category was written without a title marker -> fresh for whatever the title is now
  elsif new.profession_category is distinct from old.profession_category then
    new.profession_category_stale := false;
  end if;
  return new;
end $$;

drop trigger if exists profiles_profession_category_guard on public.profiles;
create trigger profiles_profession_category_guard
  before update of job_title, profession_category, profession_category_manual, profession_category_stale, profession_category_title, profession_expected_version on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update) or returns OLD; it is not security definer and reads no other table.
