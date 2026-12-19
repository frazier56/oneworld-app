-- OneRide rider comfort preferences (temperature, music, conversation). NOT APPLIED. Needs Max PASS (schema), then Lee.
begin;
alter table public.ride_requests
  add column if not exists comfort_temp  text not null default 'any' check (comfort_temp  in ('cooler','warmer','any')),
  add column if not exists comfort_music text not null default 'any' check (comfort_music in ('yes','no','any')),
  add column if not exists comfort_talk  text not null default 'any' check (comfort_talk  in ('yes','no','any'));

-- Column grants. Hosted ride_requests has a TABLE-level select grant for authenticated (relacl authenticated=r), so
-- new columns are readable there. Where a database grants select column by column, the three new columns would be
-- unreadable (RiderStd reads would fail silently). Grant ONLY these three columns, only when no table-level select
-- exists. sync_public_column_grants() does not manage this table and is NOT called.
do $g$ begin
  if not has_table_privilege('authenticated', 'public.ride_requests', 'select') then
    grant select (comfort_temp, comfort_music, comfort_talk) on public.ride_requests to authenticated;
  end if;
end $g$;

-- rider sets/changes preferences before the trip starts; the booked driver already reads the row via ride_requests_read
create or replace function public.ride_request_set_comfort(p_request uuid, p_temp text, p_music text, p_talk text)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r public.ride_requests;
begin
  if auth.uid() is null then raise exception 'sign_in' using errcode = '42501'; end if;
  if p_temp not in ('cooler','warmer','any') or p_music not in ('yes','no','any') or p_talk not in ('yes','no','any') then
    raise exception 'bad_value' using errcode = '22023';
  end if;
  select * into r from public.ride_requests where id = p_request for update;
  if not found or r.rider_id <> auth.uid() then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.status not in ('open','booked') then raise exception 'too_late' using errcode = '55000'; end if;
  update public.ride_requests set comfort_temp = p_temp, comfort_music = p_music, comfort_talk = p_talk where id = p_request;
  return jsonb_build_object('temp', p_temp, 'music', p_music, 'talk', p_talk);
end $f$;
revoke all on function public.ride_request_set_comfort(uuid, text, text, text) from public, anon;
grant execute on function public.ride_request_set_comfort(uuid, text, text, text) to authenticated;
commit;
