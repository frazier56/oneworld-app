-- DRVPAY2 rollback: restores the exact live trigger body (every new booking is driver-direct) and removes the test switch.
create or replace function public.ride_requests_set_rail()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Local payments for Colombia are not live: a booking with nothing paid is paid driver-direct.
  if new.status = 'booked' and coalesce(new.payment_status, 'none') = 'none'
     and (tg_op = 'INSERT' or old.status is distinct from 'booked') then
    new.payment_rail := 'direct';
  end if;
  return new;
end $$;
drop function if exists public.ride_test_rail_for(uuid);
drop table if exists public.ride_money_rollout;
-- Rides already booked on the wompi or card rail keep that rail (they are mid-payment); only NEW bookings return to direct.
