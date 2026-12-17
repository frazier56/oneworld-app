-- Rollback for both parts. Empty the bucket through the storage API first (deleting a non-empty bucket is blocked).
create or replace function public.ride_driver_extras_save(p_set_since boolean, p_since date, p_upsert jsonb, p_remove text[])
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r jsonb; k text; pr text;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  if p_set_since then
    if p_since is not null and (p_since > current_date or p_since < date '1950-01-01') then raise exception 'bad_date' using errcode = '22023'; end if;
    update public.ride_vehicles set driving_since = p_since where owner_id = uid;
    if not found then raise exception 'no_vehicle' using errcode = 'P0002'; end if;
  end if;
  for r in select * from jsonb_array_elements(coalesce(p_upsert, '[]'::jsonb)) loop
    k := r->>'platform';
    if k is null or k not in ('uber','didi','rappi','indrive') then raise exception 'bad_platform' using errcode = '22023'; end if;
    if exists (select 1 from public.ride_driver_platforms where driver_id = uid and platform = k and status = 'verified') then
      raise exception 'verified_locked' using errcode = '42501'; end if;
    pr := nullif(btrim(coalesce(r->>'proof_url','')), '');
    if pr is not null and pr !~* '^https://[^[:space:]]+$' then raise exception 'bad_proof' using errcode = '22023'; end if;
    insert into public.ride_driver_platforms(driver_id, platform, rating, trips, proof_url, status)
    values (uid, k, nullif(r->>'rating','')::numeric, nullif(r->>'trips','')::integer, pr, 'self_reported')
    on conflict (driver_id, platform) do update
      set rating = excluded.rating, trips = excluded.trips, proof_url = excluded.proof_url, updated_at = now();
  end loop;
  if exists (select 1 from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[])) and status = 'verified') then
    raise exception 'verified_locked' using errcode = '42501'; end if;
  delete from public.ride_driver_platforms where driver_id = uid and platform = any(coalesce(p_remove,'{}'::text[]));
end $$;
create or replace function public.ride_driver_card(p_driver uuid)
returns table(driving_since date, licence_on_file boolean, platforms jsonb, rides_completed integer)
language sql stable security definer set search_path = '' as $$
  select v.driving_since,
         exists (select 1 from public.identity_verifications i
                  where i.user_id = v.owner_id and lower(i.status) in ('approved','verified')
                    and (i.doc_type ilike '%licen%' or i.doc_type ilike '%driv%')),
         coalesce((select jsonb_agg(jsonb_build_object('platform', d.platform, 'rating', d.rating, 'trips', d.trips, 'status', d.status))
                     from public.ride_driver_platforms d where d.driver_id = v.owner_id), '[]'::jsonb),
         (select count(*)::int from public.ride_requests r where r.booked_driver_id = v.owner_id and r.status = 'completed')
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  where v.owner_id = p_driver and p.suspended_at is null and coalesce(p.admin_locked,false) = false
    and coalesce(p.is_public,true) = true and p.is_sample = false;
$$;
grant insert, update, delete on table public.ride_driver_platforms to authenticated;
drop function if exists public.ride_platform_proof_review(uuid, text, numeric, integer, date, text);
drop function if exists public.ride_platform_proofs_admin(text);
drop policy if exists ride_platform_proofs_owner_insert on storage.objects;
drop policy if exists ride_platform_proofs_owner_read on storage.objects;
drop policy if exists ride_platform_proofs_admin_read on storage.objects;
drop table if exists public.ride_platform_proofs;
alter table public.ride_driver_platforms drop column if exists member_since, drop column if exists verified_at, drop column if exists proof_id;
-- then, after emptying it via the storage API: delete from storage.buckets where id = 'ride-platform-proofs';
