-- DRVPAY2 (candidate, 18 Dec 2026, NOT APPLIED). HARD-BLOCK: payment code. Needs Max PASS, then Lee's approval.
-- BINDING (counsel memo claude/COUNSEL_ONERIDE_WOMPI_2026-12-18.md, 4:40 p.m. Bogota): the public stays on driver-direct. The Wompi ride rail
-- is reachable ONLY for the test riders on an allow list, and only while the kill switch is on. Opening it to the public needs Wompi's written yes
-- AND a Colombian transport-lawyer review, then a NEW migration. There is deliberately no "on for everyone" setting in this file.
-- ORDER OF APPLY: commission5 (20261218120000_oneride_driver_commission5.sql, with Max) FIRST, then this file, then 20261218_oneride_drvpay2_privacy.sql.
--   The fee tier (20 percent; 10 percent after five paid rides in the Bogota calendar month, frozen on the ride when it completes) is commission5's.
--   This file does not redefine oneride_wompi_paid or the tier.
-- What it does
--   1. ride_money_rollout: one row. test_rail_on (kill switch, default TRUE) and allow_rider_ids (default: Lee's own account only).
--   2. ride_test_rail_for(rider): true only when test_rail_on AND the rider is on the allow list.
--   3. ride_requests_set_rail(): at the moment a ride becomes booked with nothing paid:
--        rider NOT on the allow list, or kill switch off -> 'direct' (exactly today's behaviour, for the whole public);
--        allow-listed rider, COP ride -> 'wompi';
--        allow-listed rider, USD ride -> 'card' (Stripe) but ONLY if the driver has a Stripe Connect account with payouts enabled,
--             otherwise the booking is refused with code driver_needs_us_payout_account (Stripe cannot pay a Colombian bank account).
-- Touches no RLS policy on an existing table, no money amount, no payout code. The new table has RLS on and NO grants to anon or authenticated.

create table if not exists public.ride_money_rollout (
  id boolean primary key default true check (id),
  test_rail_on boolean not null default true,
  allow_rider_ids uuid[] not null default '{}'::uuid[],
  note text,
  updated_at timestamptz not null default now()
);
alter table public.ride_money_rollout enable row level security;
revoke all on table public.ride_money_rollout from public, anon, authenticated;
comment on table public.ride_money_rollout is 'DRVPAY2: test-only Wompi/card ride rail. test_rail_on is the kill switch; allow_rider_ids are the test riders. Service role / SQL editor only. The public stays driver-direct.';

insert into public.ride_money_rollout (id, test_rail_on, allow_rider_ids, note)
values (true, true, array['eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c'::uuid],
        'DRVPAY2 initial: only Lee (frazierlee@gmail.com). Add a test rider id to allow_rider_ids to test with a second account. Public stays driver-direct until Wompi''s written yes and a transport-lawyer review.')
on conflict (id) do nothing;

create or replace function public.ride_test_rail_for(p_rider uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.test_rail_on and p_rider is not null and p_rider = any (m.allow_rider_ids)
                     from public.ride_money_rollout m where m.id), false)
$$;
revoke all on function public.ride_test_rail_for(uuid) from public, anon, authenticated;
grant execute on function public.ride_test_rail_for(uuid) to service_role;

create or replace function public.ride_requests_set_rail()
returns trigger language plpgsql security definer set search_path = '' as $$
declare cur text := upper(coalesce(new.currency, ''));
begin
  if new.status = 'booked' and coalesce(new.payment_status, 'none') = 'none'
     and (tg_op = 'INSERT' or old.status is distinct from 'booked') then
    if new.booked_driver_id is not null and public.ride_test_rail_for(new.rider_id) then
      if cur = 'COP' then
        new.payment_rail := 'wompi';
      elsif cur = 'USD' then
        if exists (select 1 from public.stripe_connect_accounts a
                    where a.user_id = new.booked_driver_id and a.payouts_enabled is true and a.stripe_account_id is not null) then
          new.payment_rail := 'card';
        else
          raise exception 'driver_needs_us_payout_account' using errcode = 'P0001',
            hint = 'This driver has no US payout account connected, so a dollar card payment could not be paid out. Pick another driver or ask the driver to connect a US account.';
        end if;
      else
        new.payment_rail := 'direct';
      end if;
    else
      new.payment_rail := 'direct';   -- the public, and any ride without a driver
    end if;
  end if;
  return new;
end $$;
