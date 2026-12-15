-- OneRide tips v2 (candidate, NOT applied). Replaces v1 (v1 never ran anywhere). Tip = driver only. One tip row per ride.
-- v2 fixes (Max 37a20e11 hold): (1) amounts carry provider-compatible precision: USD at most 2 decimals, COP whole pesos, enforced by a
-- table CHECK and in the function; (2) the amount is tied to its payment attempt: every row has an attempt number and a reference
-- (tip id + attempt); changing the amount or retrying after a failure starts a NEW attempt (new reference, old payment_ref/rail cleared);
-- a payment can only be marked paid for the CURRENT attempt with the SAME amount and currency.
create table if not exists public.ride_tips (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.ride_requests(id) on delete restrict,
  rider_id uuid not null,
  driver_id uuid not null,
  amount numeric not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  attempt integer not null default 1 check (attempt >= 1),
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  payment_rail text check (payment_rail in ('wompi','card')),
  payment_ref text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ride_tips_one_per_ride unique (ride_id),
  constraint ride_tips_precision check (
    (currency = 'COP' and amount = trunc(amount))
    or (currency = 'USD' and amount = round(amount, 2))
  )
);
alter table public.ride_tips enable row level security;
create policy ride_tips_party_read on public.ride_tips for select to authenticated
  using (rider_id = auth.uid() or driver_id = auth.uid());

create or replace function public.ride_tip_options(p_ride uuid)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare r public.ride_requests; chips numeric[]; v_cap numeric;
begin
  select * into r from public.ride_requests where id = p_ride;
  if not found or r.rider_id is distinct from auth.uid() or r.status <> 'completed'
     or r.booked_driver_id is null or r.payment_status is distinct from 'paid' then
    return jsonb_build_object('enabled', false);
  end if;
  if exists (select 1 from public.ride_tips t where t.ride_id = p_ride and t.status = 'paid') then
    return jsonb_build_object('enabled', false, 'already', true);
  end if;
  if r.currency = 'COP' then chips := array[2000, 5000, 10000, 20000]; v_cap := 100000;
  elsif r.currency = 'USD' then chips := array[1, 5, 10, 20]; v_cap := 100;
  else return jsonb_build_object('enabled', false); end if;
  return jsonb_build_object('enabled', true, 'currency', r.currency, 'trip_amount', coalesce(r.paid_amount, r.agreed_amount),
                            'chips', to_jsonb(chips), 'min', chips[1] / 2, 'max', v_cap);
end $$;

-- Rider picks an amount. Returns {id, attempt, reference}: the payment step charges THIS reference and reads the amount back from the row.
create or replace function public.ride_tip_create(p_ride uuid, p_amount numeric)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.ride_requests; o jsonb; v_row public.ride_tips;
begin
  o := public.ride_tip_options(p_ride);
  if coalesce((o->>'enabled')::boolean, false) is not true then raise exception 'tipping is not open for this ride' using errcode = '22023'; end if;
  if p_amount is null or p_amount < (o->>'min')::numeric or p_amount > (o->>'max')::numeric
     or (o->>'currency' = 'COP' and p_amount <> trunc(p_amount))
     or (o->>'currency' = 'USD' and p_amount <> round(p_amount, 2)) then
    raise exception 'that tip amount is not allowed' using errcode = '22023'; end if;
  select * into r from public.ride_requests where id = p_ride;
  insert into public.ride_tips (ride_id, rider_id, driver_id, amount, currency)
  values (p_ride, r.rider_id, r.booked_driver_id, p_amount, o->>'currency')
  on conflict (ride_id) do update set
      attempt = case when public.ride_tips.amount is distinct from excluded.amount or public.ride_tips.status = 'failed'
                     then public.ride_tips.attempt + 1 else public.ride_tips.attempt end,
      payment_ref = case when public.ride_tips.amount is distinct from excluded.amount or public.ride_tips.status = 'failed'
                     then null else public.ride_tips.payment_ref end,
      payment_rail = case when public.ride_tips.amount is distinct from excluded.amount or public.ride_tips.status = 'failed'
                     then null else public.ride_tips.payment_rail end,
      amount = excluded.amount, status = 'created', updated_at = now()
    where public.ride_tips.status in ('created','failed')
  returning * into v_row;
  if v_row.id is null then raise exception 'this ride already has a tip' using errcode = '55000'; end if;
  return jsonb_build_object('id', v_row.id, 'attempt', v_row.attempt, 'reference', v_row.id::text || '-' || v_row.attempt::text);
end $$;

-- Payment webhooks (service role only). Marks paid only for the CURRENT attempt, same amount and currency.
create or replace function public.ride_tip_mark_paid(p_tip uuid, p_reference text, p_rail text, p_amount numeric, p_currency text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  update public.ride_tips t set status = 'paid', payment_ref = p_reference, payment_rail = p_rail, paid_at = now(), updated_at = now()
   where t.id = p_tip and t.status = 'created'
     and p_reference = t.id::text || '-' || t.attempt::text
     and t.amount = p_amount and t.currency = p_currency and p_rail in ('wompi','card');
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke all on function public.ride_tip_options(uuid), public.ride_tip_create(uuid, numeric), public.ride_tip_mark_paid(uuid, text, text, numeric, text) from public, anon, authenticated;
grant execute on function public.ride_tip_options(uuid), public.ride_tip_create(uuid, numeric) to authenticated;
grant execute on function public.ride_tip_mark_paid(uuid, text, text, numeric, text) to service_role;
