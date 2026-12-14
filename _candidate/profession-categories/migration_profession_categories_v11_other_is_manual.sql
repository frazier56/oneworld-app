-- CANDIDATE ONLY. NOT APPLIED. Idempotent. Run AFTER migration_profession_categories_v10_server_owned.sql.
-- v11 (Max, v10 hold): there is no 'Other can be replaced by the classifier' exception any more.
--   A member's explicit pick of Other is stored as a MANUAL choice (category 'other', manual true) like every other pick, and an automatic write
--   (manual = false) can never replace it. The v10 rule P exempted category 'other' from the guard; this removes the exemption and changes nothing else.
--   Rows that are 'other' and not manual (legacy / inferred) are unaffected and can still be filled by the classifier.
-- No columns, policies or grants are created, changed or dropped. No data is rewritten. Every policy/grant line would be tagged -- [RLS]; there are none.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='profession_category_title') then
    raise exception 'apply migration_profession_categories_v10_server_owned.sql first';
  end if;
end $$;

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  carried boolean := new.profession_category_title is not null;
  mk text := public.profession_norm(new.profession_category_title);
begin
  new.profession_category_title := null;              -- consumed: the token never persists
  -- P: never demote a manual choice (category, explicit Other, or blank) with an automatic write. No exception: an explicit Other is a manual pick like any other.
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
  before update of job_title, profession_category, profession_category_manual, profession_category_stale, profession_category_title on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update); it is not security definer and reads no other table.
