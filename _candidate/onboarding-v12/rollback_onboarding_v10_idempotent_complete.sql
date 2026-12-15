-- Rollback for migration_onboarding_v10_idempotent_complete.sql (restores the live definition captured 15 Dec 2026).
drop function if exists public.claim_welcome_email();
create or replace function public.complete_my_onboarding(p_full_name text, p_location text, p_job_title text, p_terms_version text DEFAULT '2026-08-07'::text)
 returns table(required_version smallint, completed_version smallint, onboarding_completed_at timestamp with time zone)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_profile_phone text;
  v_auth_phone text;
  v_required smallint;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select p.phone, u.phone, p.onboarding_required_version
    into v_profile_phone, v_auth_phone, v_required
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id = v_uid
  for update of p;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  v_profile_phone := coalesce(nullif(btrim(v_profile_phone), ''), nullif(btrim(v_auth_phone), ''));

  if p_full_name is null
     or btrim(p_full_name) !~ '^[^[:space:]]+[[:space:]]+[^[:space:]]+' then
    raise exception 'first and last name are required' using errcode = '22023';
  end if;
  if v_profile_phone is null
     or length(regexp_replace(v_profile_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'phone number is required' using errcode = '22023';
  end if;
  if p_location is null or length(btrim(p_location)) < 2 then
    raise exception 'location is required' using errcode = '22023';
  end if;
  if p_terms_version is null or btrim(p_terms_version) = '' then
    raise exception 'terms acceptance is required' using errcode = '22023';
  end if;

  update public.profiles p
     set full_name = btrim(p_full_name),
         phone = v_profile_phone,
         location = btrim(p_location),
         onboarding_completed_version = greatest(coalesce(v_required, 1), 1),
         onboarding_completed_at = now(),
         terms_accepted_at = coalesce(p.terms_accepted_at, now()),
         terms_version = p_terms_version,
         updated_at = now()
   where p.id = v_uid;

  return query
  select p.onboarding_required_version,
         p.onboarding_completed_version,
         p.onboarding_completed_at
    from public.profiles p
   where p.id = v_uid;
end;
$function$;
-- Column profiles.welcome_sent_at is left in place (harmless, nullable). To remove: alter table public.profiles drop column welcome_sent_at;
