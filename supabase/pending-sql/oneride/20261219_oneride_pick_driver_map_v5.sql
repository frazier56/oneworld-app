-- CANDIDATE ONLY. NOT APPLIED to any hosted database. Contract v5 = v4 + Max's four holds (PICKDRIVER1-V4-1DEA3CD7-DB-HOLD). 19 Dec 2026.
-- Tier A: other people's location + RLS + new SECURITY DEFINER surface. Needs Max PASS, then Lee. Feature flag defaults OFF.
-- Replaces the V4 file outright (V4 was never applied). Existing objects are NOT altered, except three hygiene triggers (section K) that only DELETE map rows.
-- Visibility never depends on triggers or cleanup: every read re-checks consent, online, eligibility, lease, generation, age, market, blocks.
-- DEPENDENCY (Reserve): public.ride_request_create is called through the class-aware 12-argument signature when it exists
--   (20261214a_oneride_car_classes_v7.sql shape: ..., p_text, p_class, p_luxury). While only the 10-argument hosted form exists, Reserve
--   serves regular, non-luxury requests and answers 'class_unsupported' for anything else; it never silently drops a class.
-- RE-APPLY: ride_request_ops / ride_request_push_intent use IF NOT EXISTS so stage 2 of the rollback (which keeps them) can be followed by a clean re-apply.

-- ===== A. constants =====
create table public.ride_map_settings(
  id boolean primary key default true check (id),
  enabled boolean not null default false,          -- FEATURE FLAG, default OFF
  notice_version int not null default 1,
  bg_notice_version int not null default 1,
  cleanup_deadline_minutes int not null default 30 check (cleanup_deadline_minutes between 5 and 240),  -- monitored deadline for physical deletion
  salt uuid not null default gen_random_uuid());   -- per-deploy salt for query buckets
insert into public.ride_map_settings default values;
alter table public.ride_map_settings enable row level security;   -- no policies: functions only

-- ===== B. consent (foreground and background are separate opt-ins; the version actually accepted is recorded) =====
create table public.ride_driver_map_consent(
  driver_id uuid primary key references auth.users(id) on delete cascade,
  notice_version int not null, accepted_at timestamptz not null default now(), withdrawn_at timestamptz,
  bg_notice_version int, bg_accepted_at timestamptz, bg_withdrawn_at timestamptz);
alter table public.ride_driver_map_consent enable row level security;
create policy own_consent_read on public.ride_driver_map_consent for select to authenticated using (driver_id = auth.uid());

-- ===== C. one lease per driver; generation rotates on every Start / Stop / consent change =====
create table public.ride_driver_map_lease(
  driver_id uuid primary key references auth.users(id) on delete cascade,
  lease_id uuid not null, generation bigint not null default 1,
  device_id text not null, vehicle_id uuid not null,
  mode text not null check (mode in ('foreground','background')),
  permission text not null check (permission in ('always','while_in_use')),
  last_seq bigint not null default 0, last_beat_at timestamptz,
  last_acquired_at timestamptz,                    -- newest accepted fix time; a fix must be STRICTLY newer to renew the lease
  issued_at timestamptz not null default now(), expires_at timestamptz not null);
alter table public.ride_driver_map_lease enable row level security;
create policy own_lease_read on public.ride_driver_map_lease for select to authenticated using (driver_id = auth.uid());

-- ===== D. markets (staged by Lee). Country and continent come from here, never from the client =====
create table public.ride_map_markets(
  id uuid primary key default gen_random_uuid(),
  name text not null, country text not null check (country ~ '^[A-Z]{2}$'), continent text not null,
  centre_lat double precision not null check (centre_lat between -90 and 90),
  centre_lng double precision not null check (centre_lng between -180 and 180),
  max_radius_m int not null check (max_radius_m between 500 and 8000),
  active boolean not null default false);
alter table public.ride_map_markets enable row level security;    -- no policies

-- ===== E. latest coarse position, bound to lease + generation. NO history =====
create table public.ride_driver_map_pos(
  driver_id uuid primary key references auth.users(id) on delete cascade,
  lease_id uuid not null, generation bigint not null,
  market_id uuid not null, country text not null,
  cell_lat double precision not null, cell_lng double precision not null,
  acquired_at timestamptz not null, received_at timestamptz not null default now());
alter table public.ride_driver_map_pos enable row level security;   -- no policies

-- ===== F. 90 s selection references, bound to rider + driver + generation + the VALIDATED pickup market, scope and pickup =====
create table public.ride_driver_map_ref(
  ref uuid primary key default gen_random_uuid(),
  rider_id uuid not null references auth.users(id) on delete cascade,
  driver_id uuid not null references auth.users(id) on delete cascade,
  lease_id uuid not null, generation bigint not null,
  market_id uuid not null,                         -- the rider's PICKUP market (v4 wrongly stored the driver's)
  country text not null,                           -- pickup market country; the driver must resolve to the same country
  scope text not null check (scope in ('local','country')),
  radius_m double precision,                       -- local scope only: the radius actually applied
  pickup_lat double precision not null, pickup_lng double precision not null,  -- rider's own pickup; kept <= 1 h, no policies
  pickup_bucket text not null,
  expires_at timestamptz not null default now() + interval '90 seconds', revoked_at timestamptz,
  consumed_at timestamptz, consumed_op uuid);      -- set by the first Reserve, in the same transaction as the request
alter table public.ride_driver_map_ref enable row level security;   -- no policies
create index ride_driver_map_ref_driver on public.ride_driver_map_ref(driver_id);
create index ride_driver_map_ref_exp on public.ride_driver_map_ref(expires_at);

create table public.ride_map_query_log(            -- counts only, never coordinates; 2 hour retention
  rider_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(), pickup_bucket text not null);
alter table public.ride_map_query_log enable row level security;    -- no policies
create index ride_map_query_log_rider on public.ride_map_query_log(rider_id, at desc);

-- ===== G. driver-approved PUBLIC exterior picture (never the private verification bucket) =====
-- Revocation: the driver deleting this row, withdrawing consent, Stop, going offline or being suspended removes the reference from every
-- card at once (cards read this table live). media_ref is an opaque id that rotates whenever the path changes. The storage object itself is
-- removed by the owner (deploy step); cached copies of a public object may live up to the CDN TTL, so the bucket should send max-age <= 3600.
create table public.ride_vehicle_public_photo(
  owner_id uuid primary key references auth.users(id) on delete cascade,
  path text not null check (path like owner_id::text || '/%'), approved_at timestamptz not null default now(),
  media_ref uuid not null default gen_random_uuid());
alter table public.ride_vehicle_public_photo enable row level security;
create policy own_public_photo on public.ride_vehicle_public_photo for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create function public.ride_map_tg_photo() returns trigger language plpgsql set search_path to '' as $f$
begin if new.path is distinct from old.path then new.media_ref := gen_random_uuid(); new.approved_at := now(); end if; return new; end $f$;
create trigger ride_map_photo_rotate before update of path on public.ride_vehicle_public_photo for each row execute function public.ride_map_tg_photo();
-- storage (deploy step, spec): NEW public bucket 'ride-vehicle-public'; owner may write only under '<uid>/'; public read.

-- ===== H. Reserve idempotency + push intent (written in the SAME transaction as the request) =====
-- Retention: receipts 14 days (retry window), push intents 7 days. They outlive the map data on purpose (see rollback stages 1 to 3).
create table if not exists public.ride_request_ops(
  rider_id uuid not null references auth.users(id) on delete cascade,
  op_id uuid not null, fingerprint text not null,
  ref uuid, request_id uuid not null, driver_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (rider_id, op_id));
alter table public.ride_request_ops enable row level security;      -- no policies; owner reads via receipt RPC
create table if not exists public.ride_request_push_intent(          -- queue only; ONERIDE-PUSH1 will drain it
  request_id uuid not null, driver_id uuid not null, created_at timestamptz not null default now(),
  primary key (request_id, driver_id));
alter table public.ride_request_push_intent enable row level security;

-- ===== I. cleanup state: the ACTUAL deadline is monitored, not assumed =====
create table public.ride_map_cleanup_state(
  id boolean primary key default true check (id),
  last_run_at timestamptz, last_result jsonb, runs bigint not null default 0);
insert into public.ride_map_cleanup_state default values;
alter table public.ride_map_cleanup_state enable row level security;

-- ===== J. helpers (internal; not granted) =====
create function public.ride_map_dist_m(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable parallel safe set search_path to '' as $$
  select 6371000 * 2 * asin(least(1, sqrt(power(sin(radians(b_lat - a_lat) / 2), 2) +
    cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)))) $$;

create function public.ride_map_market_for(p_lat double precision, p_lng double precision)
returns public.ride_map_markets language sql stable set search_path to '' as $$
  select m from public.ride_map_markets m
   where m.active and public.ride_map_dist_m(m.centre_lat, m.centre_lng, p_lat, p_lng) <= m.max_radius_m
   order by public.ride_map_dist_m(m.centre_lat, m.centre_lng, p_lat, p_lng) limit 1 $$;

create function public.ride_map_enabled() returns boolean language sql stable security definer set search_path to '' as $$
  select enabled from public.ride_map_settings $$;

-- THE driver-first lock. Every path that writes a driver's consent, lease, position or selections takes it FIRST:
-- consent, Start, Beat, Stop, presence/profile cleanup triggers, per-driver cleanup, and Reserve (after the rider's op lock). Re-entrant inside a transaction.
create function public.ride_map_driver_lock(p_driver uuid) returns void language sql volatile set search_path to '' as $$
  select pg_advisory_xact_lock(hashtextextended(p_driver::text || ':maplease', 0)) $$;

-- driver is eligible to be shown RIGHT NOW (consent current, online, profile ok, vehicle bound to the lease)
create function public.ride_driver_map_eligible(p_driver uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.ride_map_settings s
    join public.ride_driver_map_consent c on c.driver_id = p_driver
    join public.ride_driver_map_lease l on l.driver_id = p_driver
    join public.ride_driver_presence pr on pr.driver_id = p_driver
    join public.profiles p on p.id = p_driver
    join public.ride_vehicles v on v.id = l.vehicle_id and v.owner_id = p_driver
    where s.enabled
      and c.withdrawn_at is null and c.notice_version = s.notice_version
      and (l.mode = 'foreground' or (c.bg_accepted_at is not null and c.bg_withdrawn_at is null and c.bg_notice_version = s.bg_notice_version))
      and (l.mode = 'foreground' or l.permission = 'always')
      and pr.online and (pr.away_until is null or pr.away_until < current_date)
      and p.suspended_at is null and coalesce(p.admin_locked, false) = false and p.is_sample = false and coalesce(p.is_public, true)
      and coalesce(v.confirmed_class, '') <> 'bus') $$;

create function public.ride_map_delete_driver(p_driver uuid) returns void language plpgsql security definer set search_path to '' as $f$
begin
  perform public.ride_map_driver_lock(p_driver);
  delete from public.ride_driver_map_pos where driver_id = p_driver;
  delete from public.ride_driver_map_lease where driver_id = p_driver;
  update public.ride_driver_map_ref set revoked_at = now() where driver_id = p_driver and revoked_at is null;
end $f$;

-- ===== K. public RPCs =====
create function public.ride_driver_map_consent_set(p_accept boolean, p_notice_version int, p_background boolean default false, p_bg_notice_version int default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); s public.ride_map_settings;
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  perform public.ride_map_driver_lock(u);
  select * into s from public.ride_map_settings;
  if p_accept then
    -- ACCEPT needs the flag, a vehicle and the current notices. WITHDRAWAL (below) needs none of these: a driver can always stop sharing.
    if not s.enabled then return jsonb_build_object('ok', false, 'reason', 'disabled'); end if;
    if not exists (select 1 from public.ride_vehicles where owner_id = u) then
      return jsonb_build_object('ok', false, 'reason', 'not_a_driver'); end if;
    if p_notice_version is distinct from s.notice_version then return jsonb_build_object('ok', false, 'reason', 'stale_notice'); end if;
    if p_background then
      if p_bg_notice_version is null then return jsonb_build_object('ok', false, 'reason', 'bg_notice_required'); end if;
      if p_bg_notice_version <> s.bg_notice_version then return jsonb_build_object('ok', false, 'reason', 'stale_bg_notice'); end if;
    end if;
    insert into public.ride_driver_map_consent as c(driver_id, notice_version, accepted_at, withdrawn_at, bg_notice_version, bg_accepted_at, bg_withdrawn_at)
      values (u, p_notice_version, now(), null,
              case when p_background then p_bg_notice_version end, case when p_background then now() end, null)
    on conflict (driver_id) do update set notice_version = excluded.notice_version, accepted_at = now(), withdrawn_at = null,
      bg_notice_version = case when p_background then excluded.bg_notice_version else null end,
      bg_accepted_at = case when p_background then now() else null end, bg_withdrawn_at = null;
    perform public.ride_map_delete_driver(u);        -- consent change always forces a fresh Start (new generation)
    return jsonb_build_object('ok', true, 'background', p_background);
  end if;
  update public.ride_driver_map_consent set withdrawn_at = now(), bg_withdrawn_at = case when bg_accepted_at is not null then now() end where driver_id = u;
  perform public.ride_map_delete_driver(u);
  return jsonb_build_object('ok', true, 'withdrawn', true);
end $f$;

create function public.ride_driver_map_lease_start(p_device text, p_mode text, p_permission text, p_notice_version int)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); s public.ride_map_settings; c public.ride_driver_map_consent; v uuid; l public.ride_driver_map_lease; pr public.ride_driver_presence;
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  perform public.ride_map_driver_lock(u);
  select * into s from public.ride_map_settings;
  if not s.enabled then return jsonb_build_object('ok', false, 'reason', 'disabled'); end if;
  if p_mode not in ('foreground','background') or p_permission not in ('always','while_in_use')
     or p_device is null or length(p_device) not between 8 and 100 then
    return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  select * into c from public.ride_driver_map_consent where driver_id = u for update;
  if not found or c.withdrawn_at is not null or c.notice_version <> s.notice_version or p_notice_version is distinct from s.notice_version then
    return jsonb_build_object('ok', false, 'reason', 'no_consent'); end if;
  if p_mode = 'background' and (c.bg_accepted_at is null or c.bg_withdrawn_at is not null or c.bg_notice_version <> s.bg_notice_version or p_permission <> 'always') then
    return jsonb_build_object('ok', false, 'reason', 'no_background_consent'); end if;
  select * into pr from public.ride_driver_presence where driver_id = u;
  if not found or not pr.online or (pr.away_until is not null and pr.away_until >= current_date) then
    return jsonb_build_object('ok', false, 'reason', 'not_online'); end if;
  if exists (select 1 from public.profiles p where p.id = u and (p.suspended_at is not null or coalesce(p.admin_locked,false) or p.is_sample or not coalesce(p.is_public,true))) then
    return jsonb_build_object('ok', false, 'reason', 'not_eligible'); end if;
  select id into v from public.ride_vehicles where owner_id = u and coalesce(confirmed_class,'') <> 'bus' order by updated_at desc, id limit 1;
  if v is null then return jsonb_build_object('ok', false, 'reason', 'no_vehicle'); end if;
  -- rotate everything under the driver lock: old position and old selection refs die here
  delete from public.ride_driver_map_pos where driver_id = u;
  update public.ride_driver_map_ref set revoked_at = now() where driver_id = u and revoked_at is null;
  insert into public.ride_driver_map_lease as x(driver_id, lease_id, generation, device_id, vehicle_id, mode, permission, last_seq, last_beat_at, last_acquired_at, issued_at, expires_at)
    values (u, gen_random_uuid(), 1, p_device, v, p_mode, p_permission, 0, null, null, now(), now() + interval '120 seconds')
  on conflict (driver_id) do update set lease_id = gen_random_uuid(), generation = x.generation + 1, device_id = excluded.device_id,
    vehicle_id = excluded.vehicle_id, mode = excluded.mode, permission = excluded.permission, last_seq = 0, last_beat_at = null,
    last_acquired_at = null, issued_at = now(), expires_at = now() + interval '120 seconds'
  returning * into l;
  return jsonb_build_object('ok', true, 'lease_id', l.lease_id, 'generation', l.generation, 'expires_at', l.expires_at, 'seq', 0);
end $f$;

create function public.ride_driver_map_beat(p_lease uuid, p_seq bigint, p_lat double precision, p_lng double precision,
  p_acc_m double precision, p_client_ts timestamptz, p_permission text, p_generation bigint default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); l public.ride_driver_map_lease; cl double precision; cg double precision; mk public.ride_map_markets;
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  perform public.ride_map_driver_lock(u);
  select * into l from public.ride_driver_map_lease where driver_id = u for update;
  -- lease AND generation are matched INSIDE the lock, so a Start/Stop/consent change that won the lock first always wins
  if not found or l.lease_id <> p_lease or (p_generation is not null and l.generation <> p_generation) then
    return jsonb_build_object('ok', false, 'reason', 'lease_superseded'); end if;
  if l.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'lease_expired'); end if;
  if not public.ride_driver_map_eligible(u) then return jsonb_build_object('ok', false, 'reason', 'not_eligible'); end if;
  if p_permission is distinct from l.permission or p_permission not in ('always','while_in_use') then
    return jsonb_build_object('ok', false, 'reason', 'permission_changed'); end if;
  if p_seq is null or p_seq <= l.last_seq then return jsonb_build_object('ok', false, 'reason', 'stale_seq'); end if;
  if p_lat is null or p_lng is null or p_acc_m is null or p_client_ts is null
     or p_lat in ('NaN','Infinity','-Infinity') or p_lng in ('NaN','Infinity','-Infinity') or p_acc_m in ('NaN','Infinity','-Infinity')
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 then return jsonb_build_object('ok', false, 'reason', 'bad_fix'); end if;
  if p_acc_m < 0 or p_acc_m > 500 then return jsonb_build_object('ok', false, 'reason', 'bad_accuracy'); end if;
  if p_client_ts > now() + interval '5 seconds' or p_client_ts < now() - interval '60 seconds' then
    return jsonb_build_object('ok', false, 'reason', 'bad_time'); end if;
  -- a fix must be STRICTLY newer than the last accepted one: an equal or older acquisition never renews the lease or moves the cutoff back
  if l.last_acquired_at is not null and p_client_ts <= l.last_acquired_at then
    return jsonb_build_object('ok', false, 'reason', 'stale_fix'); end if;
  if l.last_beat_at is not null and l.last_beat_at > now() - interval '10 seconds' then
    return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  cl := round(p_lat / 0.002) * 0.002; cg := round(p_lng / 0.002) * 0.002;
  mk := public.ride_map_market_for(cl, cg);
  if mk.id is null then return jsonb_build_object('ok', false, 'reason', 'outside_market'); end if;
  insert into public.ride_driver_map_pos as x(driver_id, lease_id, generation, market_id, country, cell_lat, cell_lng, acquired_at, received_at)
    values (u, l.lease_id, l.generation, mk.id, mk.country, cl, cg, p_client_ts, now())
  on conflict (driver_id) do update set lease_id = excluded.lease_id, generation = excluded.generation, market_id = excluded.market_id,
    country = excluded.country, cell_lat = excluded.cell_lat, cell_lng = excluded.cell_lng, acquired_at = excluded.acquired_at, received_at = now();
  update public.ride_driver_map_lease set last_seq = p_seq, last_beat_at = now(), last_acquired_at = p_client_ts, expires_at = now() + interval '120 seconds' where driver_id = u;
  return jsonb_build_object('ok', true, 'shows_until', least(now() + interval '120 seconds', p_client_ts + interval '90 seconds'));
end $f$;

-- Stop works whether the flag is paused, the vehicle is gone or the lease already lapsed; a Stop for an OLD lease never touches a newer one.
create function public.ride_driver_map_stop(p_lease uuid, p_generation bigint default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  perform public.ride_map_driver_lock(u);
  if exists (select 1 from public.ride_driver_map_lease where driver_id = u and lease_id = p_lease and (p_generation is null or generation = p_generation)) then
    perform public.ride_map_delete_driver(u); end if;
  return jsonb_build_object('ok', true);   -- idempotent
end $f$;

-- one definition of "visible right now" for the DRIVER side: lease, fix, receipt age, eligibility
create function public.ride_driver_map_visible(p_driver uuid, p_lease uuid, p_generation bigint)
returns timestamptz language sql stable security definer set search_path to '' as $$
  select least(l.expires_at, p.acquired_at + interval '90 seconds')
    from public.ride_driver_map_lease l join public.ride_driver_map_pos p on p.driver_id = l.driver_id
   where l.driver_id = p_driver and l.lease_id = p_lease and l.generation = p_generation
     and p.lease_id = l.lease_id and p.generation = l.generation
     and l.expires_at > now() and p.received_at > now() - interval '120 seconds' and p.acquired_at > now() - interval '90 seconds'
     and public.ride_driver_map_eligible(p_driver) $$;

-- THE shared discoverability rule. Nearby, reference reads (card, profile) and first Reserve all call exactly this.
-- Returns the display expiry min(reference, fix, lease) or NULL when the viewer may not see that driver right now.
create function public.ride_driver_map_discoverable(p_viewer uuid, p_driver uuid, p_lease uuid, p_generation bigint,
  p_pick_market uuid, p_country text, p_scope text, p_radius_m double precision, p_pick_lat double precision, p_pick_lng double precision, p_ref_exp timestamptz)
returns timestamptz language plpgsql stable security definer set search_path to '' as $f$
declare vis timestamptz; p public.ride_driver_map_pos;
begin
  if p_viewer is null or p_viewer = p_driver or p_ref_exp is null or p_ref_exp <= now() then return null; end if;
  vis := public.ride_driver_map_visible(p_driver, p_lease, p_generation);
  if vis is null then return null; end if;                                    -- (least() would ignore a NULL, so test explicitly)
  -- both participants eligible, no block in either direction
  if not exists (select 1 from public.profiles v where v.id = p_viewer and v.suspended_at is null and coalesce(v.admin_locked, false) = false) then return null; end if;
  if exists (select 1 from public.user_blocks b where (b.blocker_id = p_driver and b.blocked_id = p_viewer) or (b.blocker_id = p_viewer and b.blocked_id = p_driver)) then return null; end if;
  select * into p from public.ride_driver_map_pos where driver_id = p_driver and lease_id = p_lease and generation = p_generation;
  if not found then return null; end if;
  -- the validated pickup market and the driver's own market must both be ACTIVE and in the SAME country (neighbouring markets are fine)
  if not exists (select 1 from public.ride_map_markets m where m.id = p_pick_market and m.active and m.country = p_country) then return null; end if;
  if not exists (select 1 from public.ride_map_markets m where m.id = p.market_id and m.active and m.country = p_country) then return null; end if;
  if p_scope = 'local' and (p_radius_m is null or public.ride_map_dist_m(p_pick_lat, p_pick_lng, p.cell_lat, p.cell_lng) > p_radius_m) then return null; end if;
  if p_scope not in ('local','country') then return null; end if;
  return least(vis, p_ref_exp);
end $f$;

create function public.ride_driver_map_nearby(p_lat double precision, p_lng double precision, p_radius_m int default 5000, p_scope text default 'local')
returns table(ref uuid, cell_lat double precision, cell_lng double precision, vehicle_class text, shows_until timestamptz)
language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); mk public.ride_map_markets; rad double precision; bucket text; s public.ride_map_settings;
        n_min int; n_hr int; n_buckets int; cap int; grid double precision; rexp timestamptz := now() + interval '90 seconds';
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  select * into s from public.ride_map_settings;
  if not s.enabled then raise exception 'map_disabled' using errcode = 'OW503'; end if;
  if p_lat is null or p_lng is null or p_lat in ('NaN','Infinity','-Infinity') or p_lng in ('NaN','Infinity','-Infinity')
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 or p_scope not in ('local','country') then
    raise exception 'bad_input' using errcode = '22023'; end if;
  if exists (select 1 from public.profiles p where p.id = u and (p.suspended_at is not null or coalesce(p.admin_locked,false))) then
    raise exception 'not_eligible' using errcode = '42501'; end if;
  mk := public.ride_map_market_for(p_lat, p_lng);
  if mk.id is null then raise exception 'outside_market' using errcode = 'OW422'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || ':map', 0));          -- serialises concurrent requests per rider
  bucket := md5(s.salt::text || u::text || round(p_lat::numeric, 2)::text || ',' || round(p_lng::numeric, 2)::text);
  select count(*) filter (where at > now() - interval '1 minute'), count(*) filter (where at > now() - interval '1 hour'),
         count(distinct pickup_bucket) filter (where at > now() - interval '1 hour' and pickup_bucket <> bucket)
    into n_min, n_hr, n_buckets from public.ride_map_query_log where rider_id = u;
  if n_min >= 20 or n_hr >= 200 or n_buckets >= 5 then raise exception 'rate_limited' using errcode = 'OW429'; end if;
  insert into public.ride_map_query_log(rider_id, pickup_bucket) values (u, bucket);
  if p_scope = 'local' then
    rad := least(greatest(coalesce(p_radius_m, 5000), 200), mk.max_radius_m, 8000); cap := 30; grid := 0.002;
  else
    rad := null; cap := 60; grid := 0.05;                                         -- country view: same country only, coarser cells
  end if;
  return query
  with cand as (
    select l.driver_id as d, l.lease_id as li, l.generation as gen,
           round(p.cell_lat / grid) * grid as clat, round(p.cell_lng / grid) * grid as clng,
           coalesce(nullif(v.confirmed_class, ''), nullif(v.suggested_class, ''), 'regular') as vc
      from public.ride_driver_map_pos p
      join public.ride_driver_map_lease l on l.driver_id = p.driver_id
      join public.ride_vehicles v on v.id = l.vehicle_id
     where p.country = mk.country and p.driver_id <> u
       and (rad is null or public.ride_map_dist_m(p_lat, p_lng, p.cell_lat, p.cell_lng) <= rad)
  ), pick0 as (
    select c.*, public.ride_driver_map_discoverable(u, c.d, c.li, c.gen, mk.id, mk.country, p_scope, rad, p_lat, p_lng, rexp) as su,
           -- RANK by the distance to the PUBLISHED cell (the precision the client is shown), never the exact stored cell; ties broken by a salted hash
           public.ride_map_dist_m(p_lat, p_lng, c.clat, c.clng) as dist_pub
      from cand c
  ), pick as (
    select * from pick0 where su is not null order by dist_pub, md5(s.salt::text || d::text) limit cap
  ), ins as (
    insert into public.ride_driver_map_ref(rider_id, driver_id, lease_id, generation, market_id, country, scope, radius_m, pickup_lat, pickup_lng, pickup_bucket, expires_at)
    select u, d, li, gen, mk.id, mk.country, p_scope, rad, p_lat, p_lng, bucket, rexp from pick
    returning public.ride_driver_map_ref.ref as r, public.ride_driver_map_ref.driver_id as dd
  )
  select ins.r, pick.clat, pick.clng, pick.vc, pick.su from pick join ins on ins.dd = pick.d order by pick.dist_pub, ins.r;
end $f$;

-- internal: the driver a ref points at and the display expiry, only when the rider may see that driver RIGHT NOW (same rule as Nearby)
create function public.ride_driver_map_ref_state(p_ref uuid) returns table(driver_id uuid, shows_until timestamptz)
language plpgsql stable security definer set search_path to '' as $f$
declare r public.ride_driver_map_ref; su timestamptz;
begin
  select * into r from public.ride_driver_map_ref where ref = p_ref and rider_id = auth.uid() and revoked_at is null and consumed_at is null and expires_at > now();
  if not found then return; end if;
  su := public.ride_driver_map_discoverable(r.rider_id, r.driver_id, r.lease_id, r.generation, r.market_id, r.country, r.scope, r.radius_m, r.pickup_lat, r.pickup_lng, r.expires_at);
  if su is null then return; end if;
  return query select r.driver_id, su;
end $f$;

create function public.ride_driver_map_card(p_ref uuid)
returns table(full_name text, photo_url text, onescore numeric, rating_avg numeric, rating_count int, on_app_years int, on_app_months int,
              year smallint, make text, model text, colour text, public_photo_path text, media_ref uuid, shows_until timestamptz)
language plpgsql security definer set search_path to '' as $f$
declare d uuid; su timestamptz;
begin
  if auth.uid() is null then raise exception 'sign_in' using errcode = '42501'; end if;
  select st.driver_id, st.shows_until into d, su from public.ride_driver_map_ref_state(p_ref) st;
  if d is null then return; end if;                 -- empty = driver_unavailable
  return query
  select p.full_name, p.photo_url,
         (select round(ps.score, 1) from public.public_scores ps where ps.user_id = d and ps.app = 'onescore' limit 1),   -- read-only; the algorithm is not touched
         ar.a, coalesce(ar.c, 0),
         (extract(year from age(now(), p.created_at)))::int, (extract(month from age(now(), p.created_at)))::int,
         v.year, v.make, v.model, v.colour, pp.path, pp.media_ref, su
    from public.profiles p
    join public.ride_driver_map_lease l on l.driver_id = d
    join public.ride_vehicles v on v.id = l.vehicle_id
    left join public.ride_vehicle_public_photo pp on pp.owner_id = d
    left join (select reviewee_id, round(avg(rating)::numeric, 2) a, count(*)::int c from public.member_reviews
                where app = 'oneride' and about_role = 'driver' and revealed_at is not null group by reviewee_id) ar on ar.reviewee_id = d
   where p.id = d;
end $f$;

create function public.ride_driver_map_profile(p_ref uuid)
returns table(full_name text, photo_url text, onescore numeric, rating_avg numeric, rating_count int, on_app_years int, on_app_months int,
              year smallint, make text, model text, colour text, public_photo_path text, media_ref uuid, driving_since date, rides_completed int,
              vehicle_verified boolean, shows_until timestamptz)
language plpgsql security definer set search_path to '' as $f$
declare d uuid;
begin
  if auth.uid() is null then raise exception 'sign_in' using errcode = '42501'; end if;
  select st.driver_id into d from public.ride_driver_map_ref_state(p_ref) st;
  if d is null then return; end if;
  return query
  select c.full_name, c.photo_url, c.onescore, c.rating_avg, c.rating_count, c.on_app_years, c.on_app_months, c.year, c.make, c.model, c.colour,
         c.public_photo_path, c.media_ref, v.driving_since,
         (select count(*)::int from public.ride_requests q where q.booked_driver_id = d and q.status = 'completed'),
         v.verified_at is not null, c.shows_until
    from public.ride_driver_map_card(p_ref) c
    join public.ride_driver_map_lease l on l.driver_id = d join public.ride_vehicles v on v.id = l.vehicle_id;
end $f$;

-- canonical draft fingerprint: every input the rider can change, normalised (note/text trimmed, offer to 2 dp, time as epoch, class/luxury defaulted).
-- It does NOT include the driver or the ref: those are compared separately against the RECORDED receipt, so replay survives ref cleanup.
create or replace function public.ride_map_draft_fp(p_pickup jsonb, p_stops jsonb, p_dropoff jsonb, p_pickup_at timestamptz, p_note text, p_price_mode text,
  p_offer numeric, p_currency text, p_text text, p_class text, p_luxury boolean) returns text language sql immutable set search_path to '' as $$
  select md5(jsonb_build_array(p_pickup, coalesce(p_stops, '[]'::jsonb), p_dropoff, extract(epoch from p_pickup_at)::text,
    coalesce(btrim(p_note), ''), p_price_mode, coalesce(round(p_offer, 2)::text, ''), p_currency, coalesce(btrim(p_text), ''),
    coalesce(nullif(btrim(p_class), ''), 'regular'), coalesce(p_luxury, false))::text) $$;

-- Reserve: one request, one authorised target, one receipt, one push intent, ONE consumed selection: all in ONE transaction
create or replace function public.ride_request_create_preferred(p_op uuid, p_ref uuid, p_pickup jsonb, p_stops jsonb, p_dropoff jsonb,
  p_pickup_at timestamptz, p_note text, p_price_mode text, p_offer numeric, p_currency text, p_text text default null,
  p_class text default 'regular', p_luxury boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); fp text; o public.ride_request_ops; r public.ride_driver_map_ref; d uuid; rid uuid; b text; s public.ride_map_settings;
        su timestamptz; pm public.ride_map_markets; v_class text := coalesce(nullif(btrim(p_class), ''), 'regular'); v_lux boolean := coalesce(p_luxury, false);
        vc text; vl boolean; has12 boolean;
begin
  if u is null then raise exception 'sign_in' using errcode = '42501'; end if;
  if p_op is null or p_ref is null then raise exception 'bad_input' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text || ':' || p_op::text, 0));          -- 1. per-(rider, op) lock FIRST
  fp := public.ride_map_draft_fp(p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, p_text, v_class, v_lux);
  -- 2. a COMPLETED operation is answered before the flag, the reference or any availability check, comparing the RECORDED ref and the canonical draft
  select * into o from public.ride_request_ops where rider_id = u and op_id = p_op;
  if found then
    if o.ref is distinct from p_ref or o.fingerprint <> fp then return jsonb_build_object('ok', false, 'reason', 'op_conflict'); end if;
    return jsonb_build_object('ok', true, 'request_id', o.request_id, 'replayed', true);
  end if;
  select * into s from public.ride_map_settings;
  if not s.enabled then return jsonb_build_object('ok', false, 'reason', 'disabled'); end if;
  if v_class not in ('regular','comfort','small_suv','large_suv','van') then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  if (p_pickup->>'lat') is null or (p_pickup->>'lng') is null then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  -- 3. lock order is driver-first (same as Start/Stop/Beat/consent): peek the driver, take the driver lock, THEN hold the selection row
  select driver_id into d from public.ride_driver_map_ref where ref = p_ref and rider_id = u;
  if d is null then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  perform public.ride_map_driver_lock(d);
  select * into r from public.ride_driver_map_ref where ref = p_ref and rider_id = u for update;   -- HOLD
  if r.consumed_at is not null then return jsonb_build_object('ok', false, 'reason', 'selection_used'); end if;
  if r.revoked_at is not null or r.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  su := public.ride_driver_map_discoverable(u, r.driver_id, r.lease_id, r.generation, r.market_id, r.country, r.scope, r.radius_m, r.pickup_lat, r.pickup_lng, r.expires_at);
  if su is null then return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  -- the validated pickup market and bucket must still be the ones the selection was issued for
  b := md5(s.salt::text || u::text || round(((p_pickup->>'lat')::numeric), 2)::text || ',' || round(((p_pickup->>'lng')::numeric), 2)::text);
  pm := public.ride_map_market_for((p_pickup->>'lat')::double precision, (p_pickup->>'lng')::double precision);
  if b <> r.pickup_bucket or pm.id is null or pm.id <> r.market_id then return jsonb_build_object('ok', false, 'reason', 'pickup_changed'); end if;
  if exists (select 1 from public.ride_requests q where q.booked_driver_id = r.driver_id and q.status in ('booked','started','in_progress')) then
    return jsonb_build_object('ok', false, 'reason', 'driver_unavailable'); end if;
  -- the request class/luxury must be the class of the car the driver has bound to the lease (price is set by the driver's car)
  select coalesce(nullif(v.confirmed_class, ''), nullif(v.suggested_class, ''), 'regular'), coalesce(v.is_luxury, false) into vc, vl
    from public.ride_driver_map_lease l join public.ride_vehicles v on v.id = l.vehicle_id where l.driver_id = r.driver_id;
  if vc is distinct from v_class or vl is distinct from v_lux then return jsonb_build_object('ok', false, 'reason', 'class_changed'); end if;
  has12 := to_regprocedure('public.ride_request_create(jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,uuid[],text,text,boolean)') is not null;
  if has12 then
    execute 'select public.ride_request_create($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)' into rid
      using p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, array[r.driver_id], p_text, v_class, v_lux;
  elsif v_class = 'regular' and not v_lux then
    rid := public.ride_request_create(p_pickup, p_stops, p_dropoff, p_pickup_at, p_note, p_price_mode, p_offer, p_currency, array[r.driver_id], p_text);
  else
    return jsonb_build_object('ok', false, 'reason', 'class_unsupported');
  end if;
  insert into public.ride_request_ops(rider_id, op_id, fingerprint, ref, request_id, driver_id) values (u, p_op, fp, p_ref, rid, r.driver_id);
  insert into public.ride_request_push_intent(request_id, driver_id) values (rid, r.driver_id);
  update public.ride_driver_map_ref set consumed_at = now(), consumed_op = p_op, revoked_at = now() where ref = p_ref;   -- CONSUME, same transaction
  return jsonb_build_object('ok', true, 'request_id', rid, 'replayed', false);
exception when others then
  -- anything unexpected rolls back request + receipt + consumption together. The ordinary request's own refusals (42501, 22023 and OW* codes such as
  -- rate limit or payment method) are re-raised unchanged so the client keeps the same behaviour; the draft is never lost.
  if sqlstate in ('42501','22023') or sqlstate like 'OW%' then raise; end if;
  return jsonb_build_object('ok', false, 'reason', 'create_failed', 'code', sqlstate);
end $f$;

create or replace function public.ride_request_op_receipt(p_op uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object('request_id', request_id, 'outcome', 'created', 'ref', ref) from public.ride_request_ops
                    where rider_id = auth.uid() and op_id = p_op), jsonb_build_object('outcome', 'none')) $$;

-- service-only hygiene; visibility NEVER depends on it. The ACTUAL deadline is monitored (see status function and the proposed schedule below).
-- Per-driver cleanup takes the driver-first lock and re-checks the age inside it, so it can never delete a row a concurrent Beat just refreshed.
-- At most 500 drivers per call (advisory locks are held to commit); 'more' says whether to call again at once.
create or replace function public.ride_driver_map_cleanup() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a int := 0; b int := 0; c int; d int; e int; f int; dr uuid; n int := 0; more boolean := false; res jsonb; x int;
begin
  for dr in select driver_id from (select driver_id from public.ride_driver_map_pos where received_at < now() - interval '10 minutes'
                                   union select driver_id from public.ride_driver_map_lease where expires_at < now() - interval '10 minutes') q limit 501 loop
    n := n + 1;
    if n > 500 then more := true; exit; end if;
    perform public.ride_map_driver_lock(dr);
    delete from public.ride_driver_map_pos where driver_id = dr and received_at < now() - interval '10 minutes'; get diagnostics x = row_count; a := a + x;
    delete from public.ride_driver_map_lease where driver_id = dr and expires_at < now() - interval '10 minutes'; get diagnostics x = row_count; b := b + x;
  end loop;
  delete from public.ride_driver_map_ref where expires_at < now() - interval '1 hour'; get diagnostics c = row_count;
  delete from public.ride_map_query_log where at < now() - interval '2 hours'; get diagnostics d = row_count;
  delete from public.ride_request_push_intent where created_at < now() - interval '7 days'; get diagnostics e = row_count;
  delete from public.ride_request_ops where created_at < now() - interval '14 days'; get diagnostics f = row_count;
  res := jsonb_build_object('pos', a, 'lease', b, 'ref', c, 'log', d, 'intent', e, 'ops', f, 'more', more);
  update public.ride_map_cleanup_state set last_run_at = now(), last_result = res, runs = runs + 1;
  return res;
end $f$;

-- monitor: service role only. 'overdue' is true when the last run is older than the deadline, or when ANY physical row is older than
-- its retention plus the deadline. Alert on overdue = true. Worst case with the proposed 15 minute schedule: 10 min retention + 15 = 25 min < 30 min deadline.
create function public.ride_driver_map_cleanup_status() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare s public.ride_map_settings; cs public.ride_map_cleanup_state; dl interval; op timestamptz; ol timestamptz; orf timestamptz; olog timestamptz; lag interval; late boolean;
begin
  select * into s from public.ride_map_settings; select * into cs from public.ride_map_cleanup_state;
  dl := make_interval(mins => s.cleanup_deadline_minutes);
  select min(received_at) into op from public.ride_driver_map_pos;
  select min(expires_at) into ol from public.ride_driver_map_lease;
  select min(expires_at) into orf from public.ride_driver_map_ref;
  select min(at) into olog from public.ride_map_query_log;
  lag := now() - coalesce(cs.last_run_at, '-infinity'::timestamptz);
  late := (op is not null and op < now() - interval '10 minutes' - dl) or (ol is not null and ol < now() - interval '10 minutes' - dl)
       or (orf is not null and orf < now() - interval '1 hour' - dl) or (olog is not null and olog < now() - interval '2 hours' - dl);
  return jsonb_build_object('deadline_minutes', s.cleanup_deadline_minutes, 'last_run_at', cs.last_run_at, 'runs', cs.runs,
    'minutes_since_last_run', case when cs.last_run_at is null then null else round(extract(epoch from lag) / 60) end,
    'overdue', (cs.last_run_at is null and (op is not null or ol is not null or orf is not null or olog is not null)) or (cs.last_run_at is not null and lag > dl) or late,
    'oldest_position_age_min', case when op is null then null else round(extract(epoch from now() - op) / 60) end,
    'oldest_selection_age_min', case when orf is null then null else round(extract(epoch from now() - orf) / 60) end);
end $f$;

-- ===== L. hygiene triggers (only DELETE map rows; correctness does not depend on them). Both go through the driver-first lock via delete_driver =====
create function public.ride_map_tg_presence() returns trigger language plpgsql security definer set search_path to '' as $f$
begin if tg_op = 'DELETE' or new.online is not true then perform public.ride_map_delete_driver(coalesce(old.driver_id, new.driver_id)); end if; return null; end $f$;
create trigger ride_map_presence_off after update of online or delete on public.ride_driver_presence for each row execute function public.ride_map_tg_presence();
create function public.ride_map_tg_profile() returns trigger language plpgsql security definer set search_path to '' as $f$
begin if new.suspended_at is not null or coalesce(new.admin_locked, false) then perform public.ride_map_delete_driver(new.id); end if; return null; end $f$;
create trigger ride_map_profile_lock after update of suspended_at, admin_locked on public.profiles for each row execute function public.ride_map_tg_profile();

-- ===== M. privileges =====
do $g$ declare t text; begin
  foreach t in array array['ride_map_settings','ride_driver_map_consent','ride_driver_map_lease','ride_map_markets','ride_driver_map_pos',
    'ride_driver_map_ref','ride_map_query_log','ride_vehicle_public_photo','ride_request_ops','ride_request_push_intent','ride_map_cleanup_state'] loop
    execute format('revoke all on public.%I from public, anon, authenticated', t); end loop; end $g$;
grant select on public.ride_driver_map_consent, public.ride_driver_map_lease to authenticated;
grant select, insert, update, delete on public.ride_vehicle_public_photo to authenticated;
do $g$ declare f text; begin
  foreach f in array array[
   'ride_map_dist_m(double precision,double precision,double precision,double precision)','ride_map_market_for(double precision,double precision)',
   'ride_map_enabled()','ride_map_driver_lock(uuid)','ride_driver_map_eligible(uuid)','ride_map_delete_driver(uuid)','ride_driver_map_visible(uuid,uuid,bigint)',
   'ride_driver_map_discoverable(uuid,uuid,uuid,bigint,uuid,text,text,double precision,double precision,double precision,timestamptz)',
   'ride_driver_map_ref_state(uuid)','ride_map_draft_fp(jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,text,text,boolean)',
   'ride_driver_map_cleanup()','ride_driver_map_cleanup_status()','ride_map_tg_presence()','ride_map_tg_profile()','ride_map_tg_photo()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  foreach f in array array[
   'ride_driver_map_consent_set(boolean,int,boolean,int)','ride_driver_map_lease_start(text,text,text,int)',
   'ride_driver_map_beat(uuid,bigint,double precision,double precision,double precision,timestamptz,text,bigint)','ride_driver_map_stop(uuid,bigint)',
   'ride_driver_map_nearby(double precision,double precision,int,text)','ride_driver_map_card(uuid)','ride_driver_map_profile(uuid)',
   'ride_request_create_preferred(uuid,uuid,jsonb,jsonb,jsonb,timestamptz,text,text,numeric,text,text,text,boolean)','ride_request_op_receipt(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f); end loop;
end $g$;
grant execute on function public.ride_driver_map_cleanup() to service_role;
grant execute on function public.ride_driver_map_cleanup_status() to service_role;
-- PROPOSED SCHEDULE (deploy decision, not in this file): every 15 minutes call ride_driver_map_cleanup(), repeat at once while its 'more' is true;
-- every 5 minutes call ride_driver_map_cleanup_status() and alert when overdue = true (the existing QA digest can read it).
