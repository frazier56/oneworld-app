do $$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if; end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant usage on schema public to anon, authenticated, service_role;
create table public.ride_requests(id uuid primary key default gen_random_uuid(), rider_id uuid, booked_driver_id uuid, status text default 'open',
  payment_rail text default 'card' check (payment_rail in ('card','direct','wompi')),
  payment_status text not null default 'none' check (payment_status in ('none','checkout','paid','refunded','refund_failed')),
  payout_status text check (payout_status in ('pending','transferred','pending_connect','failed')),
  agreed_amount numeric, currency text default 'COP', paid_at timestamptz, paid_amount numeric, platform_fee numeric, driver_amount numeric,
  payout_failure_message text, wompi_settled_ref text, stripe_payment_intent_id text, updated_at timestamptz default now());

create table public.wompi_payments(id uuid primary key default gen_random_uuid(), user_id uuid, env text not null default 'sandbox' check (env in ('sandbox','production')),
  purpose text not null, purpose_ref text, reference text not null unique, wompi_tx_id text unique, amount_in_cents bigint not null default 100 check (amount_in_cents>0),
  currency text not null default 'COP' check (currency='COP'), method text not null default 'CARD' check (method in ('NEQUI','PSE','CARD','BANCOLOMBIA_TRANSFER')),
  status text not null default 'CREATED' check (status in ('CREATED','PENDING','APPROVED','DECLINED','VOIDED','ERROR')), split_id uuid, part_no int,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), finalized_at timestamptz, check ((split_id is null)=(part_no is null)));
create index wompi_payments_purpose_idx on public.wompi_payments(purpose, purpose_ref);
create unique index wompi_payments_one_live on public.wompi_payments(purpose, purpose_ref) where status in ('CREATED','PENDING','APPROVED') and purpose_ref is not null and split_id is null;
-- live trigger wompi_own_sales_lock (verbatim): blocks PRODUCTION oneride attempts today
create function public.wompi_own_sales_lock() returns trigger language plpgsql as $$ begin
  if lower(coalesce(new.env,'')) = 'production' and new.purpose in ('onepay','onepay_send','onepay_charge','oneride','oneevent','onehome_sale') then
    raise exception 'wompi_member_payments_disabled' using errcode = 'P0001'; end if; return new; end $$;
create trigger wompi_own_sales_lock before insert on public.wompi_payments for each row execute function public.wompi_own_sales_lock();
create table public.ops_alerts(id uuid primary key default gen_random_uuid(), source text not null, code text not null, severity text not null default 'error' check (severity in ('info','warn','error','critical')),
  message text not null, context jsonb, acknowledged_at timestamptz, resolved_at timestamptz, created_at timestamptz not null default now());
-- REAL live refund table contract (verified read-only 18 Dec 2026): kind/status CHECKs + the partial unique index
create table public.ride_refund_requests(id uuid primary key default gen_random_uuid(), ride_id uuid not null, kind text not null check (kind in ('cancel_refund','problem_report','paid_after_cancel','duplicate_payment','completion_dispute')),
  requested_by uuid, rider_id uuid, driver_id uuid, cancellation_id uuid, reason_code text, note text, wants_refund boolean, amount numeric, currency text,
  status text not null check (status in ('approved','review','refunded','declined','closed')), ops_alert_id uuid, wompi_reference text, created_at timestamptz default now());
create unique index ride_refund_requests_one_open on public.ride_refund_requests(ride_id, kind, coalesce(requested_by,'00000000-0000-0000-0000-000000000000'::uuid)) where status in ('approved','review');
create table public.payout_queue(ride_id uuid, at timestamptz default now());
create table public.payment_methods(id uuid primary key default gen_random_uuid(), user_id uuid, method_type text, handle text);
-- mirrors the verified live trigger conditions (only wompi + paid + pending + driver_amount>0 enqueue a payout)
create function public.fake_enqueue() returns trigger language plpgsql as $$ begin
  if new.payment_rail='wompi' and new.payment_status='paid' and new.payout_status='pending' and coalesce(new.driver_amount,0)>0 then insert into public.payout_queue(ride_id) values(new.id); end if; return new; end $$;
create trigger oneride_local_payout_enqueue after insert or update of status,payment_status,payout_status,driver_amount on public.ride_requests for each row execute function public.fake_enqueue();
create trigger oneride_payout_due_alert_t after update of status,payment_status on public.ride_requests for each row execute function public.fake_enqueue();
-- BEFORE trigger of the live system: ride becoming booked with payment_status none forces rail direct (not exercised here)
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

-- LIVE definitions, verbatim from pg_get_functiondef (18 Dec 2026)
create function public.ride_money_text(a numeric, c text) returns text language sql as $$ select a::text||' '||coalesce(c,'') $$;
create function public.ride_system_note(a uuid,b uuid,c text,d text,e text,f uuid[]) returns void language sql as $$ select 1 $$;
create function public.ride_post(a uuid,b uuid,c uuid,d text,e text,f text) returns void language sql as $$ select 1 $$;
CREATE OR REPLACE FUNCTION public.oneride_money_alert(p_code text, p_message text, p_context jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v uuid;
begin
  select a.id into v from public.ops_alerts a
   where a.source = 'oneride' and a.code = p_code and a.resolved_at is null
     and a.context->>'ride' is not distinct from p_context->>'ride'
     and a.context->>'ref'  is not distinct from p_context->>'ref'
   order by a.created_at desc limit 1;
  if v is not null then return v; end if;
  insert into public.ops_alerts (source, code, severity, message, context)
  values ('oneride', p_code, 'critical', p_message, p_context) returning id into v;
  return v;
end $function$
;
CREATE OR REPLACE FUNCTION public.oneride_wompi_paid(p_ride uuid, p_amount_minor bigint, p_ref text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.ride_requests; fee bigint; v_alert uuid; v_ctx jsonb; v_new boolean;
begin
  v_ctx := jsonb_build_object('ride', p_ride, 'amount_minor', p_amount_minor, 'ref', p_ref);
  begin
    select * into r from public.ride_requests where id = p_ride for update;
    if r.id is null then
      perform public.oneride_money_alert('wompi_orphan', 'Wompi payment approved for a ride that does not exist — refund it', v_ctx);
      return;
    end if;
    if r.payment_status in ('paid', 'refunded', 'refund_failed') and p_ref is not null and (
         r.wompi_settled_ref = p_ref
         or (r.wompi_settled_ref is null and exists (
               select 1 from public.wompi_payments w where w.purpose = 'oneride' and w.purpose_ref = p_ride::text
                  and w.status = 'APPROVED' and coalesce(w.wompi_tx_id, w.reference) = p_ref))) then
      return;
    end if;
    if r.payment_status in ('paid', 'refunded', 'refund_failed') then
      v_alert := public.oneride_money_alert('wompi_duplicate', 'Second approved payment on an already-paid ride — refund one', v_ctx);
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'duplicate_payment', r.rider_id, r.booked_driver_id, 'duplicate_payment', true, round(p_amount_minor / 100.0, 2), r.currency, 'approved', v_alert, p_ref);
      exception when unique_violation then null;
      end;
      return;
    end if;
    if r.status = 'cancelled' then
      update public.ride_requests set payment_rail = 'wompi', payment_status = 'paid', paid_at = clock_timestamp(),
        paid_amount = p_amount_minor / 100.0, platform_fee = 0, driver_amount = 0,
        payout_status = 'failed', payout_failure_message = 'refund_due_ride_cancelled',
        wompi_settled_ref = p_ref, stripe_payment_intent_id = null, updated_at = clock_timestamp()
      where id = p_ride;
      v_alert := public.oneride_money_alert('wompi_paid_after_cancel', 'Ride was cancelled but the payment went through — refund the rider', v_ctx);
      v_new := false;
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, cancellation_id, reason_code, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'paid_after_cancel', r.rider_id, r.booked_driver_id,
                (select k.id from public.ride_cancellations k where k.ride_id = p_ride order by k.created_at desc limit 1),
                'paid_after_cancel', true, round(p_amount_minor / 100.0, 2), r.currency, 'approved', v_alert, p_ref);
        v_new := true;
      exception when unique_violation then null;
      end;
      if v_new then
        begin
          perform public.ride_system_note(p_ride, r.rider_id, 'refund_due',
            'Payment arrived after the ride was cancelled. OneRide will refund it in full: ' || public.ride_money_text(p_amount_minor / 100.0, r.currency)
            || '. · El pago llegó después de cancelar el viaje. OneRide lo reembolsará completo: ' || public.ride_money_text(p_amount_minor / 100.0, r.currency) || '.',
            'Refund on its way · Reembolso en camino', array[r.rider_id]);
        exception when others then raise warning 'oneride refund notice failed on %: %', p_ride, sqlerrm;
        end;
      end if;
      return;
    end if;
    if r.agreed_amount is null or r.status = 'open' or round(r.agreed_amount * 100) <> p_amount_minor then
      v_alert := public.oneride_money_alert('wompi_amount_mismatch', 'Approved amount differs from the agreed fare — the rider was charged; refund or settle by hand',
        v_ctx || jsonb_build_object('agreed', r.agreed_amount, 'status', r.status));
      begin
        insert into public.ride_refund_requests (ride_id, kind, rider_id, driver_id, reason_code, note, wants_refund, amount, currency, status, ops_alert_id, wompi_reference)
        values (p_ride, 'problem_report', r.rider_id, r.booked_driver_id, 'amount_mismatch',
                'Wompi approved ' || public.ride_money_text(p_amount_minor / 100.0, r.currency) || '; agreed fare '
                  || coalesce(public.ride_money_text(r.agreed_amount, r.currency), 'none') || '.',
                true, round(p_amount_minor / 100.0, 2), r.currency, 'review', v_alert, p_ref);
      exception when unique_violation then null;
      end;
      return;
    end if;
    fee := round(p_amount_minor * 0.20);
    update public.ride_requests set payment_rail = 'wompi', payment_status = 'paid', paid_at = clock_timestamp(),
      paid_amount = p_amount_minor / 100.0, platform_fee = fee / 100.0, driver_amount = (p_amount_minor - fee) / 100.0,
      payout_status = 'pending', payout_failure_message = null, wompi_settled_ref = p_ref,
      stripe_payment_intent_id = null, updated_at = clock_timestamp()
    where id = p_ride;
    begin
      perform public.ride_post(r.rider_id, r.booked_driver_id, r.id, 'paid', 'Ride paid', 'Ride paid · Viaje pagado');
    exception when others then raise warning 'ride_post failed on %: %', p_ride, sqlerrm;
    end;
  exception when others then
    insert into public.ops_alerts (source, code, severity, message, context)
    values ('oneride', 'wompi_settle_failed', 'critical',
      'OneRide: a Wompi payment was approved but could not be recorded on the ride — settle or refund by hand',
      v_ctx || jsonb_build_object('sqlstate', sqlstate, 'error', left(sqlerrm, 500)));
  end;
end $function$
;
create function public.ride_requests_set_rail() returns trigger language plpgsql as $$ begin
  if new.status = 'booked' and coalesce(new.payment_status, 'none') = 'none' and (tg_op = 'INSERT' or old.status is distinct from 'booked') then new.payment_rail := 'direct'; end if; return new; end $$;
create trigger ride_requests_set_rail_t before insert or update of status on public.ride_requests for each row execute function public.ride_requests_set_rail();

-- DIRECTPAY4: admin_ride_refund_resolve REDUCED to the contract that matters here, copied in shape from the LIVE definition (pg_get_functiondef, read-only 19 Dec 2026):
-- lock order (ride row, then request row), "already resolved" guard, outcome list, status update, resolve of the request's single ops_alert. Money text, notes,
-- audit log, completion_dispute branch and the platform-admin check are omitted in this stub (the proof calls it as superuser). It is the ONLY live function that UPDATEs ride_refund_requests.status.
create or replace function public.admin_ride_refund_resolve(p_id uuid, p_outcome text, p_amount numeric, p_method text, p_reference text, p_note text, p_ride_happened boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare f public.ride_refund_requests; v_ride uuid;
begin
  select r.ride_id into v_ride from public.ride_refund_requests r where r.id = p_id;
  if v_ride is null then raise exception 'Request not found.' using errcode = 'P0002'; end if;
  perform 1 from public.ride_requests where id = v_ride for update;
  select * into f from public.ride_refund_requests where id = p_id for update;
  if f.status not in ('approved','review') then raise exception 'This request is already resolved.' using errcode = '23505'; end if;
  if p_outcome not in ('refunded','declined','closed') then raise exception 'Choose refunded, declined or closed.' using errcode = '22023'; end if;
  update public.ride_refund_requests set status = p_outcome where id = p_id;
  if f.ops_alert_id is not null then
    update public.ops_alerts set resolved_at = clock_timestamp() where id = f.ops_alert_id and resolved_at is null; end if;
  return jsonb_build_object('ok', true, 'id', f.id, 'outcome', p_outcome);
end $$;
