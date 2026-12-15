-- FILE ONLY. NOT APPLIED. Needs Max pass first (standing yes from Lee covers the apply). (v3, replaces v2)
-- Why: new members never get profiles.score_v9_snapshot, so ride_public_drivers returns null for them.
-- What: seeds snapshot + public_scores with the SAME live path publish_score_v10 uses (v10_live=true): compute_score_v10 + compute_badge_tier.
-- Algorithm untouched. Same gate as publish_score_v10: when onescore_config.v10_live is not 'true' NOTHING is read, stored or published, on every path (v3 fix: the existing-snapshot path used to publish while disabled).
-- Two score stores (profiles.score_v9_snapshot and public_scores.score) must end EQUAL. Rule, deliberately one direction:
--   1. A stored profile snapshot is the truth. If a public row exists and differs, the public row is updated to the snapshot (score and tier).
--   2. No snapshot but a public row exists: the existing public value is ADOPTED as the snapshot. Nothing is recomputed, so no new number can disagree with what members already see.
--   3. Neither exists: compute with the live v10 path. A computed 0 (no signals at all) is not published; the member stays null and shows the honest New ring.
-- Also: sample profiles skipped by trigger and backfill; a scoring error is caught and logged, onboarding completion is never rolled back.
-- No new tables or columns. Execute is revoked from anon/authenticated.

create or replace function public.seed_score_snapshot(p_user_id uuid)
returns numeric
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_score numeric; v_tier text; v_sample boolean; v_snap numeric; v_pub numeric; v_pub_tier text; v_have_pub boolean;
begin
  if p_user_id is null then return null; end if;
  begin
    if coalesce((select value from public.onescore_config where key = 'v10_live'), 'false') <> 'true' then return null; end if;
    select coalesce(is_sample,false), score_v9_snapshot into v_sample, v_snap
      from public.profiles where id = p_user_id;
    if not found or v_sample then return null; end if;
    select score, tier, true into v_pub, v_pub_tier, v_have_pub from public.public_scores where user_id = p_user_id;
    if v_snap is not null then
      v_score := v_snap;                                   -- rule 1: stored snapshot is the truth
    elsif v_have_pub and v_pub is not null then
      v_score := v_pub;                                    -- rule 2: adopt the value members already see
      update public.profiles set score_v9_snapshot = v_pub, score_v9_snapshot_at = now()
       where id = p_user_id and score_v9_snapshot is null;
      select score_v9_snapshot into v_score from public.profiles where id = p_user_id;
    else
      v_score := (public.compute_score_v10(p_user_id) ->> 'score')::numeric;   -- rule 3
      if v_score is null or v_score <= 0 then return null; end if;
      update public.profiles set score_v9_snapshot = v_score, score_v9_snapshot_at = now()
       where id = p_user_id and score_v9_snapshot is null;
      select score_v9_snapshot into v_score from public.profiles where id = p_user_id;  -- re-read in case of a race
    end if;
    if v_have_pub and v_pub is not distinct from v_score then return v_score; end if;   -- already equal, write nothing
    v_tier := public.compute_badge_tier(p_user_id);
    insert into public.public_scores (user_id, score, tier, app, updated_at)
    values (p_user_id, v_score, v_tier, 'onescore', now())
    on conflict (user_id) do update set score = excluded.score, tier = excluded.tier, updated_at = now();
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
  if coalesce((select value from public.onescore_config where key = 'v10_live'), 'false') <> 'true' then return 0; end if;
  for r in select p.id from public.profiles p
           where coalesce(p.is_sample,false)=false and p.onboarding_completed_at is not null
             and (p.score_v9_snapshot is null
                  or not exists (select 1 from public.public_scores s where s.user_id = p.id and s.score is not distinct from p.score_v9_snapshot))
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
