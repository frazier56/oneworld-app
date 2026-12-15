select cron.unschedule('seed-missing-score-snapshots-daily');
drop trigger if exists seed_score_on_onboarding on public.profiles;
drop function if exists public.trg_seed_score_on_onboarding();
drop function if exists public.seed_missing_score_snapshots();
drop function if exists public.seed_score_snapshot(uuid);
-- snapshots and public rows written by the seed are real computed scores; leave them.
