-- Train D2i: a read-only "where does sharing stand" for the booked driver. Changes NOTHING (no table, column, policy or other function).
-- Needed because ride_location_sharing has RLS with no policies (no Realtime, no SELECT) and ride_share_start(force=false) can START sharing, so it cannot be used as a read.
-- Same answer shape as every other sharing reply: {state, session, version, session_age_ms}. A row of another driver, or no row yet, reads as Off / version 0.
create or replace function public.ride_share_state(p_request uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  select * into s from public.ride_location_sharing where ride_id = p_request;
  if not found or s.driver_id is distinct from v_uid then
    return jsonb_build_object('state','off','session',null,'version',0,'session_age_ms',null); end if;
  return public.ride_share_verdict(s, clock_timestamp());
end $$;
revoke all on function public.ride_share_state(uuid) from public, anon;
grant execute on function public.ride_share_state(uuid) to authenticated;
