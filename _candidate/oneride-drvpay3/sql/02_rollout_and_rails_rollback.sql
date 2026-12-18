-- Rollback of 02: restores the exact live trigger body (every new booking is driver-direct) and removes the pilot switch and its functions.
-- Rides already booked on the wompi or card rail keep that rail (they may be mid-payment); only NEW bookings are direct.
drop trigger if exists ride_money_rollout_reset_t on public.ride_money_rollout;
drop function if exists public.ride_money_rollout_reset();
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
drop function if exists public.ride_rail_allowed(uuid, text);
drop function if exists public.ride_rail_capability(uuid, text);
drop function if exists public.ride_pilot_eligible(uuid);
drop table if exists public.ride_money_rollout;
