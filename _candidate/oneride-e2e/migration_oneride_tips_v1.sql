-- OneRide tips v1 (candidate, NOT applied). Tip = driver only. One tip per ride. Shown == charged:
-- the chips and the limits come from this database, the charge amount is read back from ride_tips.
create table if not exists public.ride_tips (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.ride_requests(id) on delete restrict,
  rider_id uuid not null,
  driver_id uuid not null,
  amount numeric not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  payment_rail text check (payment_rail in ('wompi','card')),
  payment_ref text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ride_tips_one_per_ride unique (ride_id)
);
alter table public.ride_tips enable row level security;
create policy ride_tips_party_read on public.ride_tips for select to authenticated
  using (rider_id = auth.uid() or driver_id = auth.uid());
-- no insert/update/delete policy: only the functions below and the payment webhooks (service role) write.

-- What the end-of-ride screen may show for this ride. Empty chips = hide the tip block.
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

-- Rider picks an amount; the row is what the payment step charges. Replaces an unpaid earlier pick.
create or replace function public.ride_tip_create(p_ride uuid, p_amount numeric)
returns uuid language plpgsql security definer set search_path to '' as $$
declare r public.ride_requests; o jsonb; v_id uuid;
begin
  o := public.ride_tip_options(p_ride);
  if coalesce((o->>'enabled')::boolean, false) is not true then raise exception 'tipping is not open for this ride' using errcode = '22023'; end if;
  if p_amount is null or p_amount < (o->>'min')::numeric or p_amount > (o->>'max')::numeric
     or (o->>'currency' = 'COP' and p_amount <> trunc(p_amount)) then
    raise exception 'that tip amount is not allowed' using errcode = '22023'; end if;
  select * into r from public.ride_requests where id = p_ride;
  insert into public.ride_tips (ride_id, rider_id, driver_id, amount, currency)
  values (p_ride, r.rider_id, r.booked_driver_id, p_amount, o->>'currency')
  on conflict (ride_id) do update set amount = excluded.amount, updated_at = now()
    where public.ride_tips.status in ('created','failed')
  returning id into v_id;
  if v_id is null then raise exception 'this ride already has a tip' using errcode = '55000'; end if;
  return v_id;
end $$;
revoke all on function public.ride_tip_options(uuid), public.ride_tip_create(uuid, numeric) from public, anon;
grant execute on function public.ride_tip_options(uuid), public.ride_tip_create(uuid, numeric) to authenticated;
