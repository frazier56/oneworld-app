-- Executable rollback for 20261218450001. Removes ONLY catalog rows whose ids are in this batch's ledger.
-- Unrelated earlier or later seed rows are never touched (no watermark, no source match).
-- Safe to repeat: once the ledger table has been dropped (final cleanup) a second run changes nothing and raises no error.
begin;
do $$ begin
  if to_regclass('public.ride_catalog_seed_ledger') is not null then
    delete from public.ride_vehicle_catalog
     where id in (select catalog_id from public.ride_catalog_seed_ledger where batch = '20261218450001');
    delete from public.ride_catalog_seed_ledger where batch = '20261218450001';
    if not exists (select 1 from public.ride_catalog_seed_ledger) then drop table public.ride_catalog_seed_ledger; end if;
  end if;
end $$;
commit;
