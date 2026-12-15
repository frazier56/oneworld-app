-- Rollback for migration_onboarding_v13_release_welcome_claim.sql
drop function if exists public.release_welcome_email();
