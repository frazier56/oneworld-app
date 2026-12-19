-- DIRECTPAY1: record a direct (outside-the-app) ride payment. NOT APPLIED. Needs Max PASS first.
-- Money-adjacent but moves no money: One World never touches these funds and takes no fee.
-- Deliberately does NOT write ride_requests.payment_status / paid_*: those columns fire the payout
-- enqueue and payout-due triggers (oneride_local_payout_enqueue, oneride_payout_due_alert_t).

create table if not exists public.ride_direct_payments (
  id          uuid primary key default gen_random_uuid(),
  ride_id     uuid not null unique references public.ride_requests(id) on delete cascade,
  driver_id   uuid not null,
  rider_id    uuid not null,
  method      text not null check (method in ('cash','paypal','wise','zelle','nequi','bancolombia','other')),
  amount      numeric(14,2) not null check (amount > 0),
  currency    text not null check (currency in ('COP','USD')),
  platform_fee numeric(14,2) not null default 0 check (platform_fee = 0),
  recorded_at timestamptz not null default now()
);
alter table public.ride_direct_payments enable row level security;
revoke all on public.ride_direct_payments from public, anon, authenticated;
grant select on public.ride_direct_payments to authenticated;
drop policy if exists rdp_read_participants on public.ride_direct_payments;
create policy rdp_read_participants on public.ride_direct_payments for select to authenticated
  using (auth.uid() = driver_id or auth.uid() = rider_id);
-- no insert/update/delete policy and no grant: rows are written only by ride_direct_payment_record below.

-- What the driver has chosen to share for direct payment. Only the rider of that booked ride (or the driver) can read it.
create or replace function public.ride_direct_methods(p_ride uuid)
returns table(method_type text, handle text)
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid(); q public.ride_requests;
begin
  if v is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into q from public.ride_requests where id = p_ride;
  if not found or (v is distinct from q.rider_id and v is distinct from q.booked_driver_id) then
    raise exception 'not your ride' using errcode='42501'; end if;
  if q.booked_driver_id is null or q.status = 'cancelled' or q.payment_rail is distinct from 'direct' then return; end if;
  return query
    select distinct on (m.method_type) m.method_type, left(m.handle, 200)
      from public.payment_methods m
     where m.user_id = q.booked_driver_id
       and m.handle is not null
       and ( (m.method_type = 'paypal' and m.handle ~* '^https://(www\.)?(paypal\.me|paypal\.com)/[^[:space:]]+$')
          or (m.method_type = 'wise'   and m.handle ~* '^https://(www\.)?wise\.com/[^[:space:]]+$')
          or (m.method_type = 'zelle'  and (m.handle ~* '^[a-z0-9._%+-]{1,64}@[a-z0-9.-]+\.[a-z]{2,24}$' or m.handle ~ '^\+1[2-9][0-9]{9}$'))
          or (m.method_type = 'nequi'  and m.handle ~ '^3[0-9]{9}$')
          or (m.method_type = 'bancolombia' and m.handle ~ '^[0-9]{9,16}$') )
     order by m.method_type, m.created_at desc;
end $$;

create or replace function public.ride_direct_payment_get(p_ride uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid(); r public.ride_direct_payments;
begin
  if v is null then raise exception 'sign in first' using errcode='42501'; end if;
  select * into r from public.ride_direct_payments where ride_id = p_ride and (driver_id = v or rider_id = v);
  if not found then return null; end if;
  return jsonb_build_object('method', r.method, 'amount', r.amount, 'currency', r.currency, 'recorded_at', r.recorded_at);
end $$;

-- Driver only. The amount is the ride's agreed amount, never a client value. Safe to call twice: the first record wins.
create or replace function public.ride_direct_payment_record(p_ride uuid, p_method text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := auth.uid(); q public.ride_requests; r public.ride_direct_payments;
begin
  if v is null then raise exception 'sign in first' using errcode='42501'; end if;
  if p_method is null or p_method not in ('cash','paypal','wise','zelle','nequi','bancolombia','other') then
    raise exception 'unknown method' using errcode='22023'; end if;
  select * into q from public.ride_requests where id = p_ride for update;
  if not found or v is distinct from q.booked_driver_id then raise exception 'only the driver records this' using errcode='42501'; end if;
  if q.payment_rail is distinct from 'direct' then raise exception 'this ride is not paid directly' using errcode='55000'; end if;
  if q.status not in ('in_progress','completed') then raise exception 'ride has not started' using errcode='55000'; end if;
  if coalesce(q.agreed_amount, 0) <= 0 then raise exception 'no agreed amount' using errcode='55000'; end if;
  insert into public.ride_direct_payments(ride_id, driver_id, rider_id, method, amount, currency)
  values (q.id, q.booked_driver_id, q.rider_id, p_method, q.agreed_amount, q.currency)
  on conflict (ride_id) do nothing;
  select * into r from public.ride_direct_payments where ride_id = q.id;
  return jsonb_build_object('method', r.method, 'amount', r.amount, 'currency', r.currency, 'recorded_at', r.recorded_at);
end $$;

revoke all on function public.ride_direct_methods(uuid), public.ride_direct_payment_get(uuid), public.ride_direct_payment_record(uuid,text) from public, anon;
grant execute on function public.ride_direct_methods(uuid), public.ride_direct_payment_get(uuid), public.ride_direct_payment_record(uuid,text) to authenticated;

-- ROLLBACK (manual): drop function public.ride_direct_payment_record(uuid,text); drop function public.ride_direct_payment_get(uuid);
--   drop function public.ride_direct_methods(uuid); drop table public.ride_direct_payments;
