-- ALERT7 (22 Dec 2026): alert sounds saved per member, and phone alerts for messages, bookings, contracts, jobs, events and money.
-- Additive only. Ride alerts keep their own table, trigger, limit and timer, untouched. No access rule on an existing table changes.
begin;
set local lock_timeout = '5s';

-- 1. the member's choice. The existing own-row access rule on notification_preferences covers these columns.
alter table public.notification_preferences
  add column if not exists alert_chime   text    not null default 'sunrise',
  add column if not exists alert_vibrate boolean not null default true,
  add column if not exists alert_muted   boolean not null default false,
  add column if not exists alert_tz      text;
alter table public.notification_preferences drop constraint if exists notification_preferences_alert_chime_ck;
alter table public.notification_preferences add constraint notification_preferences_alert_chime_ck
  check (alert_chime in ('sunrise','marimba','bell','drops','pulse')) not valid;
alter table public.notification_preferences validate constraint notification_preferences_alert_chime_ck;

-- 2. queue for everything that is not a ride alert
create table if not exists public.member_alert_push (
  id          uuid primary key default gen_random_uuid(),
  source      text not null check (source in ('notification','message')),
  source_id   uuid not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,
  tag         text not null,
  title       text,            -- messages only; a notification is read again when it is sent
  body        text,
  url         text,
  created_at  timestamptz not null default now(),
  queued_at   timestamptz not null default now(),
  send_after  timestamptz,
  push_state  text not null default 'pending',
  pushed_at   timestamptz,
  devices     integer,
  unique (source, source_id, user_id)
);
create index if not exists member_alert_push_open_i on public.member_alert_push (push_state, queued_at) where push_state in ('pending','held');
create index if not exists member_alert_push_user_i on public.member_alert_push (user_id, created_at);
alter table public.member_alert_push enable row level security;
revoke all on public.member_alert_push from public, anon, authenticated;
grant all on public.member_alert_push to service_role;

-- 3. which notices reach the phone. null = not pushed from here (ride_* has its own path; message_received would repeat the message itself).
create or replace function public.member_alert_kind(p_type text, p_url text)
returns text language sql immutable set search_path to '' as $$
  select case
    when p_type is null or p_type like 'ride\_%' then null
    when p_type in ('message_received','new_message') then null
    when p_type ~ '^(new_job|job_match|job_in_area|new_lead_match)' then 'job_area'
    when p_type ~ '^(new_event|event_in_area|event_nearby)' then 'event_area'
    when p_type like 'event\_%' then 'event'
    when p_type = 'general' and coalesce(p_url,'') ~ '^(https://app[.]oneworldlabs[.]ai)?/events' then 'event'
    when p_type ~ '^(payment|payout)_' or p_type ~ '_payment_(paid|received|confirmed|declined|refund)$' or p_type ~ '_refund$' then 'payment'
    when p_type ~ '^(contract|agreement)_' or p_type = 'job_offer_received' then 'contract'
    when p_type ~ '^(rental|sale|stay)_' then 'booking'
    when p_type like 'job\_%' then 'job'
    else null end
$$;

-- 4. one place that applies the member's switches, quiet hours, limits and duplicates
create or replace function public.member_alert_enqueue(p_source text, p_source_id uuid, p_user uuid, p_kind text, p_tag text, p_title text, p_body text, p_url text)
returns text language plpgsql security definer set search_path to '' as $$
declare p public.notification_preferences; tz text; lt time; st timestamptz; stt text := 'pending'; n int; d date;
begin
  if p_user is null or p_kind is null then return 'none'; end if;
  select * into p from public.notification_preferences where user_id = p_user;
  if found then
    if not p.push_enabled
       or (p_kind = 'message'    and not p.push_new_message)
       or (p_kind = 'contract'   and not p.push_contract_received)
       or (p_kind = 'payment'    and not p.push_payment_received)
       or (p_kind = 'job_area'   and not p.push_new_job_in_area)
       or (p_kind = 'event_area' and not p.push_new_event_in_area) then return 'off'; end if;
  end if;
  -- nobody to send to: keep the queue empty
  if not exists (select 1 from public.device_tokens t where t.user_id = p_user and t.is_active)
     and not exists (select 1 from public.web_push_subscriptions w where w.user_id = p_user and w.revoked_at is null) then return 'no_device'; end if;
  select count(*) into n from public.member_alert_push where user_id = p_user and created_at > now() - interval '10 minutes';
  if n >= 20 then return 'limit'; end if;
  -- the daily limit is for suggestions ("near you"), never for a message, a booking or money
  if p_kind in ('job_area','event_area') then
    select count(*) into n from public.member_alert_push where user_id = p_user and kind in ('job_area','event_area') and created_at > now() - interval '24 hours';
    if n >= coalesce(p.push_max_per_day, 3) then return 'day_limit'; end if;
  end if;
  tz := coalesce(p.alert_tz, 'America/Bogota');
  begin perform now() at time zone tz; exception when others then tz := 'America/Bogota'; end;
  if p.user_id is null then p.push_quiet_hours_start := '22:00'; p.push_quiet_hours_end := '08:00'; end if;
  lt := (now() at time zone tz)::time; d := (now() at time zone tz)::date;
  if p.push_quiet_hours_start is not null and p.push_quiet_hours_end is not null and p.push_quiet_hours_start <> p.push_quiet_hours_end then
    if p.push_quiet_hours_start < p.push_quiet_hours_end then
      if lt >= p.push_quiet_hours_start and lt < p.push_quiet_hours_end then st := (d + p.push_quiet_hours_end) at time zone tz; end if;
    elsif lt >= p.push_quiet_hours_start then st := (d + 1 + p.push_quiet_hours_end) at time zone tz;
    elsif lt < p.push_quiet_hours_end then st := (d + p.push_quiet_hours_end) at time zone tz;
    end if;
  end if;
  if st is not null then stt := 'held'; end if;
  insert into public.member_alert_push (source, source_id, user_id, kind, tag, title, body, url, send_after, push_state)
  values (p_source, p_source_id, p_user, p_kind, left(p_tag, 120), left(p_title, 200), left(p_body, 300), left(p_url, 500), st, stt)
  on conflict (source, source_id, user_id) do nothing;
  return stt;
end $$;

create or replace function public.member_alert_notification_tg()
returns trigger language plpgsql security definer set search_path to '' as $$
declare k text;
begin
  begin
    k := public.member_alert_kind(new.type, new.action_url);
    if k is not null and new.read_at is null then
      perform public.member_alert_enqueue('notification', new.id, new.user_id, k, new.type || ':' || coalesce(new.action_url, new.id::text), null, null, null);
    end if;
  exception when others then raise warning 'member_alert_notification skipped: %', sqlstate;
  end;
  return new;
end $$;

-- A chat message. The words of the message are never put on the lock screen: only who wrote, and where.
create or replace function public.member_alert_message_tg()
returns trigger language plpgsql security definer set search_path to '' as $$
declare v_parts uuid[]; v_cat text; r uuid; v_name text; v_url text;
begin
  begin
    if new.deleted_at is not null or coalesce(new.message_type, 'text') not in ('text','image','file') then return new; end if;
    select c.participant_ids, c.category into v_parts, v_cat from public.conversations c where c.id = new.conversation_id;
    if v_parts is null then return new; end if;
    v_url := case
      when exists (select 1 from public.rental_conversation_tags t where t.conversation_id = new.conversation_id) then '/rentals/messages/'
      when exists (select 1 from public.sale_conversation_tags t where t.conversation_id = new.conversation_id) then '/sales/messages/'
      when v_cat in ('jobs','professionals') then '/jobs/messages/'
      when v_cat in ('events','event_group') then '/events/messages/'
      when v_cat = 'rides' then '/rides/messages/'
      when v_cat = 'rentals' then '/rentals/messages/'
      else '/social/messages/' end || new.conversation_id;
    select left(initcap(nullif(split_part(replace(btrim(pr.full_name), '·', ' '), ' ', 1), '')), 30) into v_name from public.profiles pr where pr.id = new.sender_id;
    foreach r in array v_parts loop
      continue when r is null or r = new.sender_id;
      continue when exists (select 1 from public.user_blocks b where (b.blocker_id = r and b.blocked_id = new.sender_id) or (b.blocker_id = new.sender_id and b.blocked_id = r));
      perform public.member_alert_enqueue('message', new.id, r, 'message', 'message:' || new.conversation_id,
        case when v_name is null then 'New message · Mensaje nuevo' else 'Message from ' || v_name || ' · Mensaje de ' || v_name end,
        'Tap to read it. · Toque para leerlo.', v_url);
    end loop;
  exception when others then raise warning 'member_alert_message skipped: %', sqlstate;
  end;
  return new;
end $$;

-- 5. timer: release what waited for the morning (newest of each conversation or subject only), drop what is stale, wake the sender
create or replace function public.member_alert_tick()
returns jsonb language plpgsql security definer set search_path to '' as $$
declare u text; pend int; rel int;
begin
  update public.member_alert_push m set push_state = 'merged'
   where m.push_state = 'held' and m.send_after <= now()
     and exists (select 1 from public.member_alert_push x where x.user_id = m.user_id and x.tag = m.tag and x.push_state = 'held'
                    and (x.created_at, x.id) > (m.created_at, m.id));
  update public.member_alert_push set push_state = 'pending', queued_at = now() where push_state = 'held' and send_after <= now();
  get diagnostics rel = row_count;
  update public.member_alert_push set push_state = 'expired' where push_state = 'pending' and queued_at < now() - interval '10 minutes';
  select count(*) into pend from public.member_alert_push where push_state = 'pending';
  if pend > 0 then
    select s.push_url into u from public.ride_alert_settings s where s.id;
    if u is not null then
      begin perform net.http_post(url := u, headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb);
      exception when others then null; end;
    end if;
  end if;
  return jsonb_build_object('pending', pend, 'released', rel);
end $$;

revoke all on function public.member_alert_kind(text,text) from public, anon, authenticated;
revoke all on function public.member_alert_enqueue(text,uuid,uuid,text,text,text,text,text) from public, anon, authenticated;
revoke all on function public.member_alert_notification_tg() from public, anon, authenticated;
revoke all on function public.member_alert_message_tg() from public, anon, authenticated;
revoke all on function public.member_alert_tick() from public, anon, authenticated;
grant execute on function public.member_alert_tick() to service_role;

drop trigger if exists member_alert_notification_t on public.notifications;
create trigger member_alert_notification_t after insert on public.notifications
  for each row when (new.type !~~ 'ride\_%') execute function public.member_alert_notification_tg();
drop trigger if exists member_alert_message_t on public.messages;
create trigger member_alert_message_t after insert on public.messages
  for each row execute function public.member_alert_message_tg();

select cron.schedule('member_alert_tick', '15 seconds', 'select public.member_alert_tick()');
select cron.schedule('member_alert_purge', '23 8 * * *', $c$delete from public.member_alert_push where created_at < now() - interval '30 days'$c$);
commit;
