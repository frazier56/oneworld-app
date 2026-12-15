-- FILE ONLY. NOT APPLIED. Needs Max pass + Lee's plain yes before anyone runs it. (v2, replaces the v1 file)
-- Why: new members never get profiles.score_v9_snapshot, so ride_public_drivers returns null for them.
-- What: seeds snapshot + public_scores with the SAME live path publish_score_v10 uses (v10_live=true): compute_score_v10 + compute_badge_tier.
-- Algorithm untouched. Same gate as publish_score_v10 (does nothing unless onescore_config.v10_live='true').
-- A computed 0 (no signals at all) is NOT published, so the member stays null and shows the honest New ring, never a fake 0.
-- v2 fixes: (1) sample profiles are skipped by BOTH the trigger and the backfill (same rule everywhere);
-- (2) a scoring error is caught and logged as a warning, onboarding completion is never rolled back, score stays null (shows New);
-- (3) a profile that already has a stored snapshot publishes THAT stored value, never a fresh one, so stored and published agree.
-- No new tables or columns. Execute is revoked from anon/authenticated.

create or replace function public.seed_score_snapshot(p_user_id uuid)
returns numeric
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_score numeric; v_tier text; v_sample boolean; v_existing numeric;
begin
  if p_user_id is null then return null; end if;
  begin
    select coalesce(is_sample,false), score_v9_snapshot into v_sample, v_existing
      from public.profiles where id = p_user_id;
    if not found or v_sample then return null; end if;
    if v_existing is not null then
      v_score := v_existing;                       -- stored value is the truth; publish exactly it
    else
      if coalesce((select value from public.onescore_config where key = 'v10_live'), 'false') <> 'true' then return null; end if;
      v_score := (public.compute_score_v10(p_user_id) ->> 'score')::numeric;
      if v_score is null or v_score <= 0 then return null; end if;
      update public.profiles set score_v9_snapshot = v_score, score_v9_snapshot_at = now() where id = p_user_id and score_v9_snapshot is null;
      select score_v9_snapshot into v_score from public.profiles where id = p_user_id;  -- re-read in case of a race
    end if;
    v_tier := public.compute_badge_tier(p_user_id);
    insert into public.public_scores (user_id, score, tier, app, updated_at)
    values (p_user_id, v_score, v_tier, 'onescore', now())
    on conflict (user_id) do nothing;
    return v_score;
  exception when others then
    raise warning 'seed_score_snapshot failed for %: % (%)', p_user_id, sqlerrm, sqlstate;
    return null;
  end;
end $$;
revoke all on function public.seed_score_snapshot(uuid) from public, anon, authenticated;

create or replace function public.seed_missing_score_snapshots()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare r record; n integer := 0;
begin
  for r in select id from public.profiles
           where score_v9_snapshot is null and coalesce(is_sample,false)=false and onboarding_completed_at is not null
  loop
    if public.seed_score_snapshot(r.id) is not null then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke all on function public.seed_missing_score_snapshots() from public, anon, authenticated;

create or replace function public.trg_seed_score_on_onboarding()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  begin
    perform public.seed_score_snapshot(new.id);
  exception when others then
    raise warning 'trg_seed_score_on_onboarding failed for %: %', new.id, sqlerrm;
  end;
  return null;
end $$;
revoke all on function public.trg_seed_score_on_onboarding() from public, anon, authenticated;

drop trigger if exists seed_score_on_onboarding on public.profiles;
create trigger seed_score_on_onboarding
after update of onboarding_completed_at on public.profiles
for each row when (old.onboarding_completed_at is null and new.onboarding_completed_at is not null)
execute function public.trg_seed_score_on_onboarding();

select public.seed_missing_score_snapshots();
select cron.schedule('seed-missing-score-snapshots-daily','23 7 * * *','select public.seed_missing_score_snapshots()');
