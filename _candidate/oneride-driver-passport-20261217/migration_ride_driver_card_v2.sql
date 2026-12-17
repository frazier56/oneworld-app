-- Passport v2 (Max hold f656aa74). Applies on top of migration_ride_driver_card.sql (already live).
-- 1) Card no longer returns plate or photos; licence_on_file comes from a real licence identity verification.
-- 2) Writes to ride_driver_platforms go through one transactional RPC; direct writes are closed.
drop function if exists public.ride_driver_card(uuid);
create function public.ride_driver_card(p_driver uuid)
returns table(driving_since date, licence_on_file boolean, platforms jsonb)
language sql stable security definer set search_path = ''
as $$
  select v.driving_since,
         exists (select 1 from public.identity_verifications i
                  where i.user_id = v.owner_id and lower(i.status) in ('approved','verified')
                    and (i.doc_type ilike '%licen%' or i.doc_type ilike '%driv%')),
         coalesce((select jsonb_agg(jsonb_build_object('platform', d.platform, 'rating', d.rating, 'trips', d.trips, 'status', d.status))
                     from public.ride_driver_platforms d where d.driver_id = v.owner_id), '[]'::jsonb)
  from public.ride_vehicles v join public.profiles p on p.id = v.owner_id
  where v.owner_id = p_driver and p.suspended_at is null and coalesce(p.admin_locked,false) = false
    and coalesce(p.is_public,true) = true and p.is_sample = false;
$$;
revoke all on function public.ride_driver_card(uuid) from public, anon;
grant execute on function public.ride_driver_card(uuid) to authenticated;

drop policy if exists ride_driver_platforms_owner_rw on public.ride_driver_platforms;
create policy ride_driver_platforms_owner_read on public.ride_driver_platforms for select using (driver_id = auth.uid());

create or replace function public.ride_driver_extras_save(p_set_since boolean, p_since date, p_upsert jsonb, p_remove text[])
returns void language plpgsql security definer set search_path = ''
as $$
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
revoke all on function public.ride_driver_extras_save(boolean, date, jsonb, text[]) from public, anon;
grant execute on function public.ride_driver_extras_save(boolean, date, jsonb, text[]) to authenticated;
