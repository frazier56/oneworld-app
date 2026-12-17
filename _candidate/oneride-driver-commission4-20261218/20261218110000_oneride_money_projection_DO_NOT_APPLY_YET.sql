-- OneRide money privacy gate (Max HOLD items 2). DO NOT APPLY. Grants/RLS/schema are hard-block: Lee must approve, and the client must read through the two functions below in the SAME release.
-- Lee's rule (16 Dec): a passenger sees only the price they pay; a driver sees only what the driver receives; neither can compute the other's number.
-- Today: policy ride_requests_read (rider_id = auth.uid() OR ride_is_target(id)) + authenticated table SELECT on every column lets a driver read offer/agreed/paid amounts and a rider read driver_amount/platform_fee/fee_rate.
-- Fix: keep the row policy (a person still loads their own ride), remove SELECT on the money columns from authenticated, serve money only through role-checked SECURITY DEFINER functions. service_role (edge functions, triggers) is unaffected.
-- WARNING: after this runs, any client select('*') or .select() after insert/update on ride_requests fails with 42501 until the client lists columns or uses the functions. Release order: client first (reads via functions + explicit columns), then this file.

create or replace function public.ride_money_for_rider(p_ride uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('offer_amount', r.offer_amount, 'agreed_amount', r.agreed_amount, 'paid_amount', r.paid_amount, 'payment_status', r.payment_status)
    from public.ride_requests r where r.id = p_ride and r.rider_id = auth.uid()
$$;

create or replace function public.ride_money_for_driver(p_ride uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('driver_amount', r.driver_amount, 'payout_status', r.payout_status)
    from public.ride_requests r where r.id = p_ride and r.booked_driver_id = auth.uid()
$$;

revoke all on function public.ride_money_for_rider(uuid), public.ride_money_for_driver(uuid) from public, anon;
grant execute on function public.ride_money_for_rider(uuid), public.ride_money_for_driver(uuid) to authenticated, service_role;

revoke select on public.ride_requests from authenticated, anon;
do $g$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'ride_requests'
     and column_name not in ('offer_amount', 'agreed_amount', 'paid_amount', 'platform_fee', 'driver_amount', 'fee_rate',
                              'payout_status', 'payout_failure_message', 'stripe_payment_intent_id', 'wompi_settled_ref');
  execute format('grant select (%s) on public.ride_requests to authenticated', cols);
end $g$;
-- Any future column needs an explicit grant (same rule as the events tables: select public.sync_public_column_grants() pattern).
