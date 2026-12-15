-- Onboarding v13, server track (SEPARATE second migration). PARKED: NOT APPLIED. Needs migration
-- onboarding_v10_idempotent_complete applied first (it creates profiles.welcome_sent_at and claim_welcome_email()).
-- Lets the welcome-email function give the claim back when the email provider fails AFTER the claim,
-- so a later retry can still deliver. Only a FRESH claim can be released:
--   * a claim older than 10 minutes cannot be released (a real send long since happened or was given up on)
--   * a back-filled "already onboarded, no welcome" row (welcome_sent_at = onboarding_completed_at) cannot be released,
--     so nobody gets a retroactive welcome.
create or replace function public.release_welcome_email()
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_n integer;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  update public.profiles
     set welcome_sent_at = null
   where id = v_uid
     and welcome_sent_at is not null
     and welcome_sent_at > now() - interval '10 minutes'
     and welcome_sent_at is distinct from onboarding_completed_at;
  get diagnostics v_n = row_count;
  return v_n = 1;
end;
$function$;

revoke all on function public.release_welcome_email() from public, anon;
grant execute on function public.release_welcome_email() to authenticated;
