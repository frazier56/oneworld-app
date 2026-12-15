-- v13 rolled-back proof: applies migration 1 + migration 2 inside one DO block, tests the welcome claim/release, then RAISES so nothing persists.
do $proof$
declare r1 boolean; r2 boolean; r3 boolean; r4 boolean; r5 boolean; r6 boolean; r7 boolean; v_at timestamptz; v_done timestamptz; res text;
begin
  execute $mig1$-- Onboarding v10, server half. PARKED: NOT APPLIED. Needs Lee's plain yes, then Max re-test.
-- 1) complete_my_onboarding becomes idempotent: a repeat call after completion is a no-op
--    (returns the existing row, never changes city, name, phone or timestamps).
--    Signature and return type are unchanged on purpose (no drop/recreate, grants kept).
-- 2) welcome email can be claimed once per member, atomically (claim_welcome_email()).
--    The welcome-email edge function must call it before sending (see NOTES.md).

alter table public.profiles add column if not exists welcome_sent_at timestamptz;

-- members who already finished onboarding must never get a retroactive welcome
update public.profiles
   set welcome_sent_at = onboarding_completed_at
 where onboarding_completed_at is not null
   and welcome_sent_at is null;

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
  v_done_version smallint;
  v_done_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select p.phone, u.phone, p.onboarding_required_version, p.onboarding_completed_version, p.onboarding_completed_at
    into v_profile_phone, v_auth_phone, v_required, v_done_version, v_done_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id = v_uid
  for update of p;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  -- v10: already complete for the required version -> no-op. A second tab, a retry after a lost
  -- reply or a stalled lease can no longer change the city or restamp the completion.
  if v_done_at is not null
     and coalesce(v_done_version, 0) >= greatest(coalesce(v_required, 1), 1) then
    return query
    select p.onboarding_required_version,
           p.onboarding_completed_version,
           p.onboarding_completed_at
      from public.profiles p
     where p.id = v_uid;
    return;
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

create or replace function public.claim_welcome_email()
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
     set welcome_sent_at = now()
   where id = v_uid
     and welcome_sent_at is null;
  get diagnostics v_n = row_count;
  return v_n = 1;
end;
$function$;

revoke all on function public.claim_welcome_email() from public, anon;
grant execute on function public.claim_welcome_email() to authenticated;
$mig1$;
  execute $mig2$-- Onboarding v13, server track (SEPARATE second migration). PARKED: NOT APPLIED. Needs migration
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
$mig2$;
  perform set_config('request.jwt.claims', '{"sub":"2bd6d61d-bfda-4dc3-ba24-96df80a931a5","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '2bd6d61d-bfda-4dc3-ba24-96df80a931a5', true);
  -- this member finished onboarding long ago: migration 1 back-filled welcome_sent_at = onboarding_completed_at
  select welcome_sent_at, onboarding_completed_at into v_at, v_done from public.profiles where id='2bd6d61d-bfda-4dc3-ba24-96df80a931a5';
  r1 := (v_at = v_done);                               -- T1 back-filled, no retroactive welcome
  r2 := public.release_welcome_email();                -- T2 back-filled claim cannot be released (expect false)
  update public.profiles set welcome_sent_at=null where id='2bd6d61d-bfda-4dc3-ba24-96df80a931a5';   -- simulate a brand new member just completed
  r3 := public.claim_welcome_email();                  -- T3 first claim true
  r4 := public.claim_welcome_email();                  -- T4 second claim false
  r5 := public.release_welcome_email();                -- T5 provider failed -> release fresh claim true
  r6 := public.claim_welcome_email();                  -- T6 retry can claim again true
  update public.profiles set welcome_sent_at = now() - interval '1 hour' where id='2bd6d61d-bfda-4dc3-ba24-96df80a931a5';
  r7 := public.release_welcome_email();                -- T7 old claim cannot be released (expect false)
  res := format('T1 backfilled=%s | T2 backfilled-release-refused=%s | T3 first-claim=%s | T4 second-claim-refused=%s | T5 fresh-release=%s | T6 reclaim-after-release=%s | T7 old-release-refused=%s',
     r1, not r2, r3, not r4, r5, r6, not r7);
  raise exception 'PROOF_ROLLED_BACK | %', res;
end
$proof$;
