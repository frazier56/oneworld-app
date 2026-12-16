do $$ begin if exists (select 1 from pg_extension where extname='pg_cron') then perform cron.unschedule('oneride-trip-share-purge-daily'); end if; exception when others then null; end $$;
drop function if exists public.ride_trip_public(text), public.ride_trip_share_revoke(uuid), public.ride_trip_share_get(uuid),
  public.ride_trip_share_create(uuid), public.ride_trip_share_purge();
drop table if exists public.ride_trip_shares;
