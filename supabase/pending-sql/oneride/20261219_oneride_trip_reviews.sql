-- OneRide post-ride review categories + cleanliness strike warning. NOT APPLIED. File + rollback + local proof only.
-- Feeds review DATA only. No OneScore / Arena change (scoring use is a product proposal: docs/SCORING_PROPOSAL.md).
begin;
create table if not exists public.ride_trip_reviews (
  request_id uuid primary key references public.ride_requests(id) on delete cascade,
  rider_id uuid not null,
  driver_id uuid not null,
  clean smallint not null check (clean between 1 and 5),
  temp_ok smallint not null check (temp_ok between 1 and 5),
  driving smallint not null check (driving between 1 and 5),
  talk_ok smallint not null check (talk_ok between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists ride_trip_reviews_driver_idx on public.ride_trip_reviews (driver_id, created_at desc);
alter table public.ride_trip_reviews enable row level security;
revoke all on public.ride_trip_reviews from anon, authenticated;
grant select on public.ride_trip_reviews to authenticated;
drop policy if exists ride_trip_reviews_read on public.ride_trip_reviews;
create policy ride_trip_reviews_read on public.ride_trip_reviews for select to authenticated
  using (rider_id = auth.uid() or driver_id = auth.uid());

-- internal: 3+ low-cleanliness (<=2) reviews in 30 days => one warning notification per 30 days
create or replace function public._ride_clean_strike_check(p_driver uuid)
returns void language plpgsql security definer set search_path to '' as $f$
declare n int;
begin
  -- serialise per driver: two reviews landing together must not both issue the warning
  perform pg_advisory_xact_lock(hashtextextended('ride_clean_strike:' || p_driver::text, 0));
  select count(*) into n from public.ride_trip_reviews where driver_id = p_driver and clean <= 2 and created_at > now() - interval '30 days';
  if n >= 3 and not exists (select 1 from public.notifications where user_id = p_driver and type = 'ride_clean_warning' and created_at > now() - interval '30 days') then
    insert into public.notifications (user_id, type, title, body, action_url, metadata)
    values (p_driver, 'ride_clean_warning', 'Cleanliness warning / Aviso de limpieza',
      'Riders rated your car clean 2 or lower three times in 30 days. Please clean inside and out.' || E'\n' || 'Los pasajeros calificaron la limpieza con 2 o menos tres veces en 30 días. Limpie el carro por dentro y por fuera.',
      '/rides/vehicle', jsonb_build_object('count', n));
  end if;
end $f$;
revoke all on function public._ride_clean_strike_check(uuid) from public, anon, authenticated;

create or replace function public.ride_trip_review_submit(p_request uuid, p_clean int, p_temp int, p_driving int, p_talk int)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r public.ride_requests;
begin
  if auth.uid() is null then raise exception 'sign_in' using errcode = '42501'; end if;
  if p_clean is null or p_temp is null or p_driving is null or p_talk is null then
    raise exception 'rating_required' using errcode = '22023';
  end if;
  if p_clean not between 1 and 5 or p_temp not between 1 and 5 or p_driving not between 1 and 5 or p_talk not between 1 and 5 then
    raise exception 'bad_value' using errcode = '22023';
  end if;
  select * into r from public.ride_requests where id = p_request for update;
  if not found or r.rider_id <> auth.uid() then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.status <> 'completed' or r.booked_driver_id is null then raise exception 'not_completed' using errcode = '55000'; end if;
  insert into public.ride_trip_reviews (request_id, rider_id, driver_id, clean, temp_ok, driving, talk_ok)
  values (p_request, r.rider_id, r.booked_driver_id, p_clean, p_temp, p_driving, p_talk)
  on conflict (request_id) do nothing;
  if not found then return jsonb_build_object('replay', true); end if;
  perform public._ride_clean_strike_check(r.booked_driver_id);
  return jsonb_build_object('ok', true);
end $f$;
revoke all on function public.ride_trip_review_submit(uuid, int, int, int, int) from public, anon;
grant execute on function public.ride_trip_review_submit(uuid, int, int, int, int) to authenticated;
commit;
