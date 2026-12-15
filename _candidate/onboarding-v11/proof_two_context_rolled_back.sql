-- Onboarding v10, server half. PARKED: NOT APPLIED. Needs Lee's plain yes, then Max re-test.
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

do $proof$
declare
  v_uid uuid; loc0 text; r1 text; r2 text; r3 text; r4 text; r5 text; r6 text;
  a_at timestamptz; b_at timestamptz; ca boolean; cb boolean; cc boolean;
begin
  select p.id into v_uid from public.profiles p
   where length(regexp_replace(coalesce(p.phone,''),'[^0-9]','','g')) >= 7 and p.onboarding_completed_at is not null and p.full_name ~ '^\S+\s+\S+'
   order by p.created_at limit 1;
  perform set_config('request.jwt.claim.sub', v_uid::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid::text, 'role','authenticated')::text, true);
  -- fresh, not-yet-complete member (inside this rolled-back transaction only)
  update public.profiles set onboarding_completed_at=null, onboarding_completed_version=null, location='', welcome_sent_at=null where id=v_uid;
  -- context A reads incomplete and commits first with Medellin
  perform * from public.complete_my_onboarding('Test Person','Medellin',null,'x');
  select onboarding_completed_at into a_at from public.profiles where id=v_uid;
  -- context B read incomplete BEFORE A committed; its call lands after (different city)
  perform * from public.complete_my_onboarding('Test Person','Bogota',null,'x');
  select location, onboarding_completed_at into r1, b_at from public.profiles where id=v_uid;
  r2 := 'T7 two contexts: city kept from the first commit (Medellin)=' || (r1='Medellin')::text || ' stamp unchanged=' || (a_at is not distinct from b_at)::text;
  -- welcome: both contexts try to claim, only the first may send
  select public.claim_welcome_email() into ca; select public.claim_welcome_email() into cb; select public.claim_welcome_email() into cc;
  r3 := 'T8 welcome claims across contexts: A=' || ca::text || ' B=' || cb::text || ' retry=' || cc::text;
  raise exception 'PROOF_ROLLED_BACK | % | %', r2, r3;
end
$proof$;
