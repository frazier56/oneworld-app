-- Disposable fixture: the live table shapes and the two live (legacy) functions, verbatim from the hosted database on 2026-12-19.
create schema if not exists auth;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table public.ride_vehicles (id uuid primary key default gen_random_uuid(), owner_id uuid not null, make text, model text, year int, confirmed_class text, is_luxury boolean not null default false);
create table public.ride_car_class_requests (
  id uuid primary key default gen_random_uuid(), vehicle_id uuid not null, owner_id uuid not null,
  from_class text not null, from_luxury boolean not null default false, to_class text not null, to_luxury boolean,
  reason text not null, status text not null default 'pending', created_at timestamptz not null default now(),
  decided_at timestamptz, decided_by uuid, decision_note text, rev integer not null default 1, vehicle_fp text);
create unique index ride_car_class_requests_one_pending on public.ride_car_class_requests (vehicle_id) where status='pending';
alter table public.ride_car_class_requests enable row level security;
create policy ride_car_class_requests_owner_select on public.ride_car_class_requests for select using (owner_id = auth.uid());
grant select on public.ride_car_class_requests to authenticated;
grant select on public.ride_vehicles to authenticated;
create function public.ride_vehicle_fp(a text, b text, c int, d text, e boolean) returns text language sql immutable as $$ select md5(coalesce(a,'')||coalesce(b,'')||coalesce(c::text,'')||coalesce(d,'')||e::text) $$;

CREATE OR REPLACE FUNCTION public.ride_car_class_request_cancel()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform 1 from public.ride_vehicles where owner_id = auth.uid() for update;
  update public.ride_car_class_requests set status = 'cancelled', decided_at = now() where owner_id = auth.uid() and status = 'pending';
end $function$;

CREATE OR REPLACE FUNCTION public.ride_car_class_request_create(p_to text, p_luxury boolean, p_reason text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v public.ride_vehicles; rid uuid; rs text := btrim(coalesce(p_reason,'')); fp text;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_to is null or p_to not in ('regular','comfort','small_suv','large_suv','van','bus') then raise exception 'Pick a car type.' using errcode = '22023'; end if;
  if char_length(rs) < 3 or char_length(rs) > 500 then raise exception 'Tell us why (3 to 500 characters).' using errcode = '22023'; end if;
  select * into v from public.ride_vehicles where owner_id = auth.uid() for update;
  if not found then raise exception 'Add your car first.' using errcode = '22023'; end if;
  if p_to = coalesce(v.confirmed_class,'regular') and coalesce(p_luxury, v.is_luxury) = v.is_luxury then
    raise exception 'That is already your car type.' using errcode = '22023';
  end if;
  fp := public.ride_vehicle_fp(v.make, v.model, v.year::int, v.confirmed_class, v.is_luxury);
  update public.ride_car_class_requests set to_class = p_to, to_luxury = p_luxury, reason = rs,
         from_class = coalesce(v.confirmed_class,'regular'), from_luxury = v.is_luxury, created_at = now(),
         rev = rev + 1, vehicle_fp = fp
   where vehicle_id = v.id and status = 'pending' returning id into rid;
  if rid is null then
    insert into public.ride_car_class_requests (vehicle_id, owner_id, from_class, from_luxury, to_class, to_luxury, reason, vehicle_fp)
    values (v.id, auth.uid(), coalesce(v.confirmed_class,'regular'), v.is_luxury, p_to, p_luxury, rs, fp) returning id into rid;
  end if;
  return rid;
end $function$;
grant execute on function public.ride_car_class_request_create(text,boolean,text), public.ride_car_class_request_cancel() to authenticated;
