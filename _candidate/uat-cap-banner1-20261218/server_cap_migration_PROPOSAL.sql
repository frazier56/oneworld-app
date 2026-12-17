-- PROPOSAL ONLY, NOT APPLIED (schema/function change, needs Lee approval; hard-block list).
-- Server-side 2h/day cap so a modified client cannot exceed it. Client cap (this candidate) works without it.
create or replace function public.uat_beat2_capped(p_session uuid, p_screens integer)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare secs integer; day0 timestamptz; used integer; cap constant integer := 7200;
begin
  secs := public.uat_beat2(p_session, p_screens);
  day0 := (date_trunc('day', now() at time zone 'America/Bogota')) at time zone 'America/Bogota';
  select coalesce(sum(active_seconds),0) into used from public.uat_sessions where tester_id = auth.uid() and started_at >= day0;
  if used > cap then
    update public.uat_sessions set active_seconds = greatest(0, active_seconds - (used - cap)), ended_at = coalesce(ended_at, now())
      where id = p_session and tester_id = auth.uid();
    select active_seconds into secs from public.uat_sessions where id = p_session;
  end if;
  return secs;
end $$;
