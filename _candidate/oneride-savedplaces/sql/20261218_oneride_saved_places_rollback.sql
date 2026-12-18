-- OneRide saved places ROLLBACK. DATA-PRESERVING: no row, index, column or owner policy is dropped.
-- Effect: no client role can read or write the table (grants withdrawn + a restrictive deny policy), so no write can slip in after rollback.
-- Re-apply 20261218_oneride_saved_places.sql to restore: it drops the deny policy, restores the owner policies and the authenticated grants; stored rows come back untouched.
-- RLS = hard-block class: needs Max PASS + Lee before apply.
do $$
begin
 if to_regclass('public.ride_saved_places') is not null then
  revoke all on public.ride_saved_places from public, anon, authenticated;
  drop policy if exists rsp_rollback_block on public.ride_saved_places;
  create policy rsp_rollback_block on public.ride_saved_places as restrictive for all to authenticated using (false) with check (false);
  comment on table public.ride_saved_places is 'ROLLED BACK: access withdrawn, data kept. Re-apply 20261218_oneride_saved_places.sql to restore.';
 end if;
end $$;
