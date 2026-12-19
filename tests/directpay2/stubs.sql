create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant usage on schema public to anon, authenticated, service_role;
create table public.ride_requests(id uuid primary key default gen_random_uuid(), rider_id uuid, booked_driver_id uuid, status text default 'open',
  payment_rail text default 'card' check (payment_rail in ('card','direct','wompi')),
  payment_status text not null default 'none' check (payment_status in ('none','checkout','paid','refunded','refund_failed')),
  payout_status text check (payout_status in ('pending','transferred','pending_connect','failed')),
  agreed_amount numeric, currency text default 'COP', paid_at timestamptz, paid_amount numeric, platform_fee numeric, driver_amount numeric,
  payout_failure_message text, wompi_settled_ref text, stripe_payment_intent_id text, updated_at timestamptz default now());
create table public.wompi_payments(id uuid primary key default gen_random_uuid(), user_id uuid, purpose text, purpose_ref text, reference text, wompi_tx_id text,
  status text check (status in ('CREATED','PENDING','APPROVED','DECLINED','VOIDED','ERROR')), created_at timestamptz default now());
create table public.ops_alerts(id uuid primary key default gen_random_uuid(), code text, message text, context jsonb);
create table public.ride_refund_requests(id uuid primary key default gen_random_uuid(), ride_id uuid, kind text, rider_id uuid, driver_id uuid, reason_code text,
  wants_refund boolean, amount numeric, currency text, status text, ops_alert_id uuid, wompi_reference text, unique(ride_id, kind));
create table public.payout_queue(ride_id uuid, at timestamptz default now());
create table public.payment_methods(id uuid primary key default gen_random_uuid(), user_id uuid, method_type text, handle text);
create function public.oneride_money_alert(c text, m text, x jsonb) returns uuid language plpgsql as $$ declare i uuid; begin insert into public.ops_alerts(code,message,context) values(c,m,x) returning id into i; return i; end $$;
-- mirrors the verified live trigger conditions (only wompi + paid + pending + driver_amount>0 enqueue a payout)
create function public.fake_enqueue() returns trigger language plpgsql as $$ begin
  if new.payment_rail='wompi' and new.payment_status='paid' and new.payout_status='pending' and coalesce(new.driver_amount,0)>0 then insert into public.payout_queue(ride_id) values(new.id); end if; return new; end $$;
create trigger oneride_local_payout_enqueue after insert or update of status,payment_status,payout_status,driver_amount on public.ride_requests for each row execute function public.fake_enqueue();
create trigger oneride_payout_due_alert_t after update of status,payment_status on public.ride_requests for each row execute function public.fake_enqueue();
-- BEFORE trigger of the live system: ride becoming booked with payment_status none forces rail direct (not exercised here)
-- original settlement fn (replay branch + duplicate branch + main path kept as live)
create function public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text) returns void language plpgsql security definer set search_path='' as $$
declare r public.ride_requests; fee bigint; v_alert uuid; v_ctx jsonb;
begin v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', p_ref);
  select * into r from public.ride_requests where id = p_ride for update;
  if r.id is null then return; end if;
  if r.payment_status in ('paid','refunded','refund_failed') and p_ref is not null and (r.wompi_settled_ref = p_ref
     or (r.wompi_settled_ref is null and exists (select 1 from public.wompi_payments w where w.purpose='oneride' and w.purpose_ref=p_ride::text and w.status='APPROVED' and coalesce(w.wompi_tx_id,w.reference)=p_ref))) then return; end if;
  if r.payment_status in ('paid','refunded','refund_failed') then
    v_alert := public.oneride_money_alert('wompi_duplicate','dup',v_ctx);
    insert into public.ride_refund_requests(ride_id,kind,rider_id,driver_id,reason_code,wants_refund,amount,currency,status,ops_alert_id,wompi_reference) values(p_ride,'duplicate_payment',r.rider_id,r.booked_driver_id,'duplicate_payment',true,p_amount_minor/100.0,r.currency,'approved',v_alert,p_ref) on conflict do nothing; return; end if;
  fee := round(p_amount_minor*0.20);
  update public.ride_requests set payment_rail='wompi', payment_status='paid', paid_at=clock_timestamp(), paid_amount=p_amount_minor/100.0, platform_fee=fee/100.0,
    driver_amount=(p_amount_minor-fee)/100.0, payout_status='pending', wompi_settled_ref=p_ref where id=p_ride;
end $$;
-- original money-activity + tip fns (only the lines the live fns key on, verbatim shape)
create function public.my_money_activity(p_limit int default 2000) returns table(occurred_at timestamptz, app text, direction text, amount numeric) language sql stable security definer set search_path='' as $$
  with me as (select auth.uid() as uid), rows as (
    select r.paid_at as occurred_at, 'oneride'::text as app, 'out'::text as direction, r.paid_amount as amount
      from public.ride_requests r, me where r.rider_id = me.uid and r.paid_at is not null
    union all
    select r.paid_at, 'oneride', 'in', r.driver_amount
      from public.ride_requests r, me where r.booked_driver_id = me.uid and r.paid_at is not null)
  select * from rows where amount is not null and amount > 0 $$;
create function public.my_money_activity_v2(p_limit int default 2000) returns table(occurred_at timestamptz, app text, direction text, amount numeric) language sql stable security definer set search_path='' as $$
  with me as (select auth.uid() as uid), rows as (
    select r.paid_at as occurred_at, 'oneride'::text as app, 'out'::text as direction, r.paid_amount as amount
      from public.ride_requests r cross join me where r.rider_id = me.uid and r.paid_at is not null
    union all
    select r.paid_at, 'oneride', 'in', r.driver_amount
      from public.ride_requests r cross join me where r.booked_driver_id = me.uid and r.paid_at is not null)
  select * from rows where amount is not null and amount > 0 $$;
create function public.ride_tip_options(p_ride uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.ride_requests;
begin select * into r from public.ride_requests where id = p_ride;
  if not found or r.rider_id is distinct from auth.uid() or r.status <> 'completed'
     or r.booked_driver_id is null or r.payment_status is distinct from 'paid' then return jsonb_build_object('enabled', false); end if;
  return jsonb_build_object('enabled', true); end $$;
