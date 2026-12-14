-- CANDIDATE ONLY. NOT APPLIED. Additive. Run AFTER migration_profession_categories.sql (it needs profiles.profession_category).
-- Why: the category must stay consistent with the title on EVERY device. The title and the category are saved in two writes; if the
-- second write never lands (read denied, offline, closed tab) the stored category is stale and only the original browser knew it.
-- This file makes the server mark that state itself, so any device (and any other writer of job_title) recovers the same way.
-- Every policy/grant line is tagged -- [RLS] for Lee and Max review. No policy is created, changed or dropped.

alter table public.profiles
  add column if not exists profession_category_manual boolean not null default false,
  add column if not exists profession_category_stale  boolean not null default false;

-- [GRANT] same shape as the profession_category grant in the base migration: own-row reads and updates only (existing policies apply).
grant select (profession_category_manual, profession_category_stale), update (profession_category_manual, profession_category_stale)
  on public.profiles to authenticated;  -- [RLS/grant line, needs approval]

create or replace function public.profiles_profession_category_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  -- A: the title changed but this statement did not touch the category and the member never chose it by hand
  --    -> the stored category was filed for the OLD title. Mark it stale; clients re-infer it from the new title.
  if new.job_title is distinct from old.job_title
     and old.profession_category is not null
     and new.profession_category is not distinct from old.profession_category
     and not coalesce(old.profession_category_manual, false)
     and not coalesce(new.profession_category_manual, false) then
    new.profession_category_stale := true;
  -- B: a category was written in this statement -> it is fresh for whatever the title is now.
  elsif new.profession_category is distinct from old.profession_category then
    new.profession_category_stale := false;
  end if;
  return new;
end $$;

drop trigger if exists profiles_profession_category_guard on public.profiles;
create trigger profiles_profession_category_guard
  before update of job_title, profession_category on public.profiles
  for each row execute function public.profiles_profession_category_guard();
-- [RLS] the trigger only edits NEW (the row the caller is already allowed to update); it is not security definer and reads no other table.
