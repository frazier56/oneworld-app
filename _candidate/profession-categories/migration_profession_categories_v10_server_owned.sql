-- CANDIDATE ONLY. NOT APPLIED. Additive and idempotent. Run AFTER migration_profession_categories_v9_manual_intent.sql (needs profession_norm and the v8/v9 columns).
-- v10 (Max, v9 holds): the SERVER owns the category rule, so no client read, however old, can overwrite a member's choice.
--   P. A member's manual category (or manual blank) is never demoted by an automatic write. The guard trigger runs BEFORE UPDATE on the
--      LATEST committed row (Postgres re-reads the row after it waits for a concurrent writer), so it is a compare-and-set in one statement:
--      "set category = auto, manual = false" is turned into a no-op on a row whose manual flag is true, whatever the client read earlier.
--      The only demotion that is accepted is an explicit pick of 'other' (the member asked for it; the client then files it with the classifier).
--   T. An automatic write carries the title it was derived from (profession_category_title). If the row's title is no longer that title,
--      the write is discarded (category and stale flag stay as they are). The column is an input token only: the trigger always clears it.
--   B. An explicit blank (category null, manual true) is a real manual state: it is never stale and never filled.
-- Rows that are stale and not manual (including originally-null ones) keep being recovered by the client as before.
-- Every policy/grant line is tagged -- [RLS]. No policy is created, changed or dropped. No data is rewritten.

do $$ begin
  if to_regprocedure('public.profession_norm(text)') is null
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='profession_category_manual') then
    raise exception 'apply migration_profession_categories_v9_manual_intent.sql first';
  end if;
end $$;

alter table public.profiles add column if not exists profession_category_title text;
comment on column public.profiles.profession_category_title is 'v10 input token: title an automatic category write was derived from; cleared by the guard trigger, always null at rest';

-- [GRANT] same shape as the other profession_category columns: own-row update only (existing policies apply). Reads are not needed (always null).
grant update (profession_category_title) on public.profiles to authenticated;  -- [RLS/grant line, needs approval]

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  carried boolean := new.profession_category_title is not null;
  mk text := public.profession_norm(new.profession_category_title);
begin
  new.profession_category_title := null;              -- consumed: the token never persists
  -- P: never demote a manual choice (category or blank) with an automatic write. 'other' is the one accepted explicit demotion.
  if coalesce(old.profession_category_manual, false) and not coalesce(new.profession_category_manual, false)
     and new.profession_category is distinct from 'other' then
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
  before update of job_title, profession_category, profession_category_manual, profession_category_stale, profession_category_title on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update); it is not security definer and reads no other table.
