-- OneRide Driving history, part 2 of 2 (LOCKDOWN). Apply together with the client release, not before.
-- (1) Drivers can no longer write a rating or trip count: ride_driver_extras_save keeps only "driving since" and removal.
-- (2) Passengers only ever see VERIFIED platform rows.
create or replace function public.ride_driver_extras_save(p_set_since boolean, p_since date, p_upsert jsonb, p_remove text[])
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  if jsonb_array_length(coalesce(p_upsert, '[]'::jsonb)) > 0 then raise exception 'self_report_disabled' using errcode = '42501'; end if;
  if p_set_since then
    if p_since is not null and (p_since > current_date or p_since < date '1950-01-01') then raise exception 'bad_date' using errcode = '22023'; end if;
    update public.ride_vehicles set driving_since = p_since where owner_id = uid;
    if not found then raise exception 'no_vehicle' using errcode = 'P0002'; end if;
  end if;
  if exists (select 1 from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[])) and status = 'verified') then
    raise exception 'verified_locked' using errcode = '42501'; end if;
  delete from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[]));
end $$;
-- Old self-reported rows (none exist today) never show.
delete from public.ride_driver_platforms where status = 'self_reported';
create or replace function public.ride_driver_card(p_driver uuid)
returns table(driving_since date, licence_on_file boolean, platforms jsonb, rides_completed integer)
language sql stable security definer set search_path = '' as $$
  select v.driving_since,
         exists (select 1 from public.identity_verifications i
                  where i.user_id = v.owner_id and lower(i.status) in ('approved','verified')
                    and (i.doc_type ilike '%licen%' or i.doc_type ilike '%driv%')),
         coalesce((select jsonb_agg(jsonb_build_object('platform', d.platform, 'rating', d.rating, 'trips', d.trips, 'status', d.status, 'since', d.member_since))
                     from public.ride_driver_platforms d where d.driver_id = v.owner_id and d.status = 'verified'), '[]'::jsonb),
         (select count(*)::int from public.ride_requests r where r.booked_driver_id = v.owner_id and r.status = 'completed')
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  where v.owner_id = p_driver and p.suspended_at is null and coalesce(p.admin_locked,false) = false
    and coalesce(p.is_public,true) = true and p.is_sample = false;
$$;
revoke insert, update, delete on table public.ride_driver_platforms from authenticated;
