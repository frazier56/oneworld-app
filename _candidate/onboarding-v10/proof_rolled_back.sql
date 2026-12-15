do $proof$
declare
  v_uid uuid; loc0 text; done0 timestamptz; ver0 smallint; wel0 timestamptz;
  r1 text; r2 text; r3 text; r4 text; r5 text; r6 text; r7 text; r8 text; at2 timestamptz; at3 timestamptz; b1 boolean; b2 boolean; n int;
begin
  select p.id, p.location, p.onboarding_completed_at, p.onboarding_completed_version into v_uid, loc0, done0, ver0
    from public.profiles p
   where p.onboarding_completed_at is not null
     and length(regexp_replace(coalesce(p.phone,''),'[^0-9]','','g')) >= 7
     and p.full_name ~ '^\S+\s+\S+'
   order by p.created_at limit 1;
  perform set_config('request.jwt.claim.sub', v_uid::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid::text, 'role','authenticated')::text, true);
  -- T0: OLD function on an already complete profile changes the city (the bug)
  perform * from public.complete_my_onboarding('Test Person','CityOld',null,'x');
  select location into r1 from public.profiles where id=v_uid;
  r1 := 'T0 old function repeat changed city: ' || (r1 is distinct from loc0)::text;
  update public.profiles set location=loc0, onboarding_completed_at=done0, onboarding_completed_version=ver0 where id=v_uid;

alter table public.profiles add column if not exists welcome_sent_at timestamptz;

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

  -- T1: NEW function on an already complete profile is a no-op
  perform * from public.complete_my_onboarding('Test Person','CityNew',null,'x');
  select location, onboarding_completed_at into r2, at2 from public.profiles where id=v_uid;
  r2 := 'T1 new function repeat on complete profile: city unchanged=' || (r2 is not distinct from loc0)::text || ' stamp unchanged=' || (at2 is not distinct from done0)::text;
  -- T2/T3: fresh profile completes once, second call with another city is a no-op
  update public.profiles set onboarding_completed_version=0, onboarding_completed_at=null, welcome_sent_at=null where id=v_uid;
  perform * from public.complete_my_onboarding('Test Person','Medellin',null,'x');
  select location, onboarding_completed_at into r3, at2 from public.profiles where id=v_uid;
  r3 := 'T2 first completion sets city Medellin: ' || (r3='Medellin')::text;
  perform * from public.complete_my_onboarding('Test Person','Bogota',null,'x');
  select location, onboarding_completed_at into r4, at3 from public.profiles where id=v_uid;
  r4 := 'T3 second completion with Bogota is a no-op: city still Medellin=' || (r4='Medellin')::text || ' stamp unchanged=' || (at3 is not distinct from at2)::text;
  -- T4: welcome can be claimed exactly once
  select public.claim_welcome_email() into b1; select public.claim_welcome_email() into b2;
  r5 := 'T4 claim_welcome_email first=' || b1::text || ' second=' || b2::text;
  -- T5: backfill marker applied to already complete members
  select count(*) into n from public.profiles where onboarding_completed_at is not null and welcome_sent_at is null;
  r6 := 'T5 completed members without welcome marker after backfill: ' || n::text;
  -- T6: a member whose required version was bumped can still re-complete
  update public.profiles set onboarding_required_version = 2 where id=v_uid;
  perform * from public.complete_my_onboarding('Test Person','Cali',null,'x');
  select location, onboarding_completed_version into r7, n from public.profiles where id=v_uid;
  r7 := 'T6 required version bumped to 2: re-completes, city Cali=' || (r7='Cali')::text || ' version=' || n::text;
  raise exception 'PROOF_ROLLED_BACK | % | % | % | % | % | % | %', r1, r2, r3, r4, r5, r6, r7;
end
$proof$;
