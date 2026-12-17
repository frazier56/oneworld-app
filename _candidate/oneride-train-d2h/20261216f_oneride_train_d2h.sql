-- OneRide Train D2h: location sharing ordered by the SERVER, never by a device clock. Idempotent. Rollback: 20261216f_oneride_train_d2h_rollback.sql. Applies on top of D2g (20261216e).
-- D2g let phone clocks decide order (intent numbers) so a later Stop from a slow-clock phone was refused. D2h:
--  * Arrival order at the server is the truth. The server numbers every state change (version) and remembers which client made it (last_client).
--  * Stop is UNCONDITIONAL: it always sets Off and bumps the version (privacy first). A Stop is only ignored when it is a DUPLICATE or older command of the SAME client (its own counter, not a clock).
--  * Explicit Share is unconditional and ALWAYS records (new session, new version) even if the ride is already On. It is refused only if ANOTHER client changed things after the version this client last saw
--    (a stale Share must not undo a newer change by someone else); the reply carries the truth and the driver taps again.
--  * Automatic start / join (second tab, passive read) is conditional: it carries the version the client last saw and is refused if the version moved.
--  * Each client numbers its own Share/Stop commands 1,2,3 (a counter, no clock). A command with a number not higher than the last one applied for that client is refused (retry duplicates, delayed old Stop after a newer Share).
--  * Publish keeps D2g: session id + fix age measured on the phone; compared with the session start by the SERVER clock only.
-- Does NOT touch: ride_mark, cancel policy, fees, OneScore, arena, auth, RLS policies of existing tables.

alter table public.ride_location_sharing add column if not exists last_client uuid;
create table if not exists public.ride_share_cmd (
  ride_id uuid not null references public.ride_requests(id) on delete cascade,
  client_id uuid not null,
  last_seq bigint not null,
  updated_at timestamptz not null default now(),
  primary key (ride_id, client_id));
alter table public.ride_share_cmd enable row level security;
revoke all on public.ride_share_cmd from public, anon, authenticated;

-- the server's truth, one shape for every reply
create or replace function public.ride_share_verdict(s public.ride_location_sharing, t timestamptz, extra jsonb default '{}'::jsonb)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('state', case when s.sharing then 'on' else 'off' end,
    'session', case when s.sharing then s.session_id else null end,
    'version', s.version,
    'session_age_ms', case when s.sharing and s.started_at is not null then floor(extract(epoch from (t - s.started_at))*1000)::bigint else null end) || extra $$;
revoke all on function public.ride_share_verdict(public.ride_location_sharing, timestamptz, jsonb) from public, anon, authenticated;

drop function if exists public.ride_share_start(uuid, boolean, bigint);
drop function if exists public.ride_share_start(uuid, boolean, uuid, bigint, bigint);
create or replace function public.ride_share_start(p_request uuid, p_force boolean default false, p_client uuid default null, p_seq bigint default null, p_seen bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_new uuid; v_now timestamptz := clock_timestamp(); v_last bigint; v_other boolean;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found or q.booked_driver_id is distinct from v_uid then raise exception 'not your ride' using errcode='42501'; end if;
  if q.status not in ('booked','in_progress') or (q.status='booked' and q.driver_on_way_at is null) then
    raise exception 'location sharing is not open for this ride' using errcode='55000'; end if;
  insert into public.ride_location_sharing (ride_id, driver_id, sharing, version) values (p_request, v_uid, false, 0) on conflict (ride_id) do nothing;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if p_force and p_client is not null and p_seq is not null then
    select last_seq into v_last from public.ride_share_cmd where ride_id = p_request and client_id = p_client;
    if found and p_seq <= v_last then
      return public.ride_share_verdict(s, v_now, '{"refused":true,"reason":"stale_command"}'::jsonb); end if;
  end if;
  v_other := s.driver_id is distinct from v_uid;
  if p_force then
    -- the driver's own tap: refused only if somebody ELSE changed the state after what this client saw
    if not v_other and p_seen is not null and s.version > p_seen and s.last_client is distinct from p_client then
      return public.ride_share_verdict(s, v_now, '{"refused":true,"reason":"changed_elsewhere"}'::jsonb); end if;
    v_new := gen_random_uuid();
    update public.ride_location_sharing set driver_id=v_uid, sharing=true, consent_at=v_now, stopped_at=null, session_id=v_new, started_at=v_now, version=s.version+1, last_client=p_client, updated_at=v_now where ride_id=p_request;
    delete from public.ride_driver_location where ride_id = p_request;
    if p_client is not null and p_seq is not null then
      insert into public.ride_share_cmd as c (ride_id, client_id, last_seq, updated_at) values (p_request, p_client, p_seq, v_now)
        on conflict (ride_id, client_id) do update set last_seq = greatest(c.last_seq, excluded.last_seq), updated_at = excluded.updated_at;
      delete from public.ride_share_cmd where ride_id = p_request and updated_at < v_now - interval '1 day'; end if;
    return jsonb_build_object('state','on','session',v_new,'version',s.version+1,'session_age_ms',0);
  end if;
  -- automatic start / join: conditional on the version this client last saw (a row of ANOTHER driver has no history this client could have seen)
  if not v_other and (p_seen is null or p_seen <> s.version) then
    return public.ride_share_verdict(s, v_now, '{"refused":true,"reason":"changed"}'::jsonb); end if;
  if s.version = 0 then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set sharing=true, consent_at=v_now, stopped_at=null, session_id=v_new, started_at=v_now, version=1, last_client=p_client, updated_at=v_now where ride_id=p_request;
    return jsonb_build_object('state','on','session',v_new,'version',1,'session_age_ms',0);
  end if;
  if v_other then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set driver_id=v_uid, sharing=true, consent_at=v_now, stopped_at=null, session_id=v_new, started_at=v_now, version=s.version+1, last_client=p_client, updated_at=v_now where ride_id=p_request;
    delete from public.ride_driver_location where ride_id = p_request;
    return jsonb_build_object('state','on','session',v_new,'version',s.version+1,'session_age_ms',0);
  end if;
  if s.sharing and s.session_id is null then
    v_new := gen_random_uuid();
    update public.ride_location_sharing set session_id=v_new, started_at=v_now, version=s.version+1, last_client=p_client, updated_at=v_now where ride_id=p_request;
    return jsonb_build_object('state','on','session',v_new,'version',s.version+1,'session_age_ms',0);
  end if;
  return public.ride_share_verdict(s, v_now);
end $$;
revoke all on function public.ride_share_start(uuid, boolean, uuid, bigint, bigint) from public, anon;
grant execute on function public.ride_share_start(uuid, boolean, uuid, bigint, bigint) to authenticated;

drop function if exists public.ride_share_stop(uuid, bigint);
drop function if exists public.ride_share_stop(uuid, uuid, bigint);
create or replace function public.ride_share_stop(p_request uuid, p_client uuid default null, p_seq bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q public.ride_requests; s public.ride_location_sharing; v_now timestamptz := clock_timestamp(); v_ver bigint; v_last bigint;
begin
  if v_uid is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found then return null; end if;
  if q.booked_driver_id is distinct from v_uid then
    if not exists (select 1 from public.ride_location_sharing where ride_id = p_request and driver_id = v_uid) then return null; end if;
  else
    insert into public.ride_location_sharing (ride_id, driver_id, sharing, version) values (p_request, v_uid, false, 0) on conflict (ride_id) do nothing;
  end if;
  select * into s from public.ride_location_sharing where ride_id = p_request for update;
  if not found or s.driver_id is distinct from v_uid then
    return jsonb_build_object('state','off','session',null,'version',coalesce(s.version,0),'session_age_ms',null); end if;
  if p_client is not null and p_seq is not null then
    select last_seq into v_last from public.ride_share_cmd where ride_id = p_request and client_id = p_client;
    if found and p_seq <= v_last then
      return public.ride_share_verdict(s, v_now, '{"refused":true,"reason":"stale_command"}'::jsonb); end if;
  end if;
  -- Stop ALWAYS wins: off, session cleared, point deleted, version bumped, even if already off
  update public.ride_location_sharing set sharing=false, stopped_at=v_now, session_id=null, started_at=null, version=s.version+1, last_client=p_client, updated_at=v_now where ride_id=p_request returning version into v_ver;
  delete from public.ride_driver_location where ride_id = p_request and driver_id = v_uid;
  if p_client is not null and p_seq is not null then
    insert into public.ride_share_cmd as c (ride_id, client_id, last_seq, updated_at) values (p_request, p_client, p_seq, v_now)
      on conflict (ride_id, client_id) do update set last_seq = greatest(c.last_seq, excluded.last_seq), updated_at = excluded.updated_at;
    delete from public.ride_share_cmd where ride_id = p_request and updated_at < v_now - interval '1 day'; end if;
  return jsonb_build_object('state','off','session',null,'version',v_ver,'session_age_ms',null);
end $$;
revoke all on function public.ride_share_stop(uuid, uuid, bigint) from public, anon;
grant execute on function public.ride_share_stop(uuid, uuid, bigint) to authenticated;

-- ride end or driver change: also forget who made the last change
create or replace function public.ride_location_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status is distinct from old.status and new.status not in ('booked','in_progress'))
     or new.booked_driver_id is distinct from old.booked_driver_id then
    update public.ride_location_sharing set sharing=false, stopped_at=now(), session_id=null, started_at=null, version=version+1, last_client=null, updated_at=now() where ride_id = new.id and (sharing or session_id is not null);
    delete from public.ride_driver_location where ride_id = new.id;
  end if;
  return new;
end $$;
