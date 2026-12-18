-- RIDFORM9 FLAGGED MIGRATION FILE. NOT APPLIED. Money RPC change: needs Max PASS and Lee approval before apply.
-- Supersedes the RIDFORM7/8 gross band (20261218m3). Never applies both.
-- Driver counter on an OFFER ride is expressed in what the DRIVER RECEIVES (driver net), never the rider's price:
--   * ride_counter_band(request) -> {"lo","hi","net":true} in driver-net money, or null (quotes-mode ride, no offer).
--   * ride_driver_respond(...,'quote',p_amount): in offer mode p_amount IS the driver-net amount. It is checked against the same
--     bounds under the request lock (for update), converted to the gross quote the rider will see, and stored in quote_amount.
--     Out of range -> SQLSTATE RB001 ('price outside the allowed range'): its own code, no number, no percent, no fee, no rider price.
--   * Quotes-mode (ask for prices) rides, accept, decline: byte-for-byte the live behaviour.
-- Net rule = the existing split in the ride-money edge function and oneride_open_offer_payout: fee = round(gross_minor * rate),
-- driver = gross_minor - fee. rate = oneride_fee_rate_for(driver) when the commission tier package is applied, else ride_platform_rate() (0.20).
-- Not touched: 8.99 percent constant, Stripe/Wompi code, ride-money split, payout tables, auth, RLS, schema.

create or replace function public.ride_counter_rate(p_driver uuid)
returns numeric language plpgsql stable security definer set search_path to '' as $f$
declare v numeric;
begin
  if to_regprocedure('public.oneride_fee_rate_for(uuid,timestamp with time zone,uuid)') is not null then
    execute 'select public.oneride_fee_rate_for($1, now(), null)' into v using p_driver;
  end if;
  return coalesce(v, public.ride_platform_rate());
end $f$;
revoke all on function public.ride_counter_rate(uuid) from public, anon, authenticated;

-- Internal: driver-net bounds in MINOR units for one request and one driver. Never granted to clients.
create or replace function public.ride_counter_bounds(p_request uuid, p_driver uuid)
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare q public.ride_requests; v_rate numeric; v_step bigint; v_off bigint; v_net bigint; v_lo bigint; v_hi bigint;
begin
  select * into q from public.ride_requests where id = p_request;
  if not found or q.price_mode <> 'offer' or coalesce(q.offer_amount, 0) <= 0 then return null; end if;
  v_rate := public.ride_counter_rate(p_driver);
  v_step := case when upper(coalesce(q.currency, '')) in ('COP','CLP') then 100 else 1 end;
  v_off := round(q.offer_amount * 100)::bigint;
  v_net := v_off - round(v_off * v_rate)::bigint;
  v_lo := floor(v_net * 0.5 / v_step + 0.5)::bigint * v_step;
  v_hi := floor(v_net * 1.5 / v_step + 0.5)::bigint * v_step;
  return jsonb_build_object('lo', v_lo, 'hi', v_hi, 'step', v_step, 'rate', v_rate);
end $f$;
revoke all on function public.ride_counter_bounds(uuid, uuid) from public, anon, authenticated;

create or replace function public.ride_counter_band(p_request uuid)
returns json language plpgsql stable security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); v_b jsonb;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  perform 1 from public.ride_requests where id = p_request;
  if not found then raise exception 'no such ride' using errcode = '02000'; end if;
  perform 1 from public.ride_request_drivers where request_id = p_request and driver_id = v_uid;
  if not found then raise exception 'this ride was not sent to you' using errcode = '42501'; end if;
  v_b := public.ride_counter_bounds(p_request, v_uid);
  if v_b is null then return null; end if;
  return json_build_object('lo', ((v_b->>'lo')::bigint) / 100.0, 'hi', ((v_b->>'hi')::bigint) / 100.0, 'net', true);
end $f$;
revoke all on function public.ride_counter_band(uuid) from public, anon;
grant execute on function public.ride_counter_band(uuid) to authenticated;

create or replace function public.ride_driver_respond(p_request uuid, p_action text, p_amount numeric default null, p_text text default null)
returns text language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); q public.ride_requests; d public.ride_request_drivers;
        v_b jsonb; v_n bigint; v_g bigint; v_step bigint; v_rate numeric; v_amt numeric; v_i int := 0;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into q from public.ride_requests where id = p_request for update;      -- THE lock
  if not found then raise exception 'no such ride' using errcode = '02000'; end if;
  select * into d from public.ride_request_drivers where request_id = p_request and driver_id = v_uid;
  if not found then raise exception 'this ride was not sent to you' using errcode = '42501'; end if;
  if q.status <> 'open' then raise exception 'this ride is no longer open' using errcode = '55000'; end if;
  if q.pickup_at < now() then raise exception 'this ride''s time has passed' using errcode = '55000'; end if;
  if d.state not in ('sent','quoted','declined') then raise exception 'you have already answered' using errcode = '55000'; end if;

  if p_action = 'accept' then
    if q.price_mode <> 'offer' then raise exception 'send your price instead' using errcode = '22023'; end if;
    perform public.ride_book(p_request, v_uid, q.offer_amount, v_uid);
    perform public.ride_post(v_uid, q.rider_id, p_request, 'accepted',
      public.ride_text(p_text, 'Ride accepted'), 'Ride accepted · Viaje aceptado');
    return 'booked';
  elsif p_action = 'quote' then
    if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'name a price' using errcode = '22023'; end if;
    if q.price_mode = 'offer' and q.offer_amount > 0 then
      -- RIDFORM9: offer mode, p_amount = what the driver receives. Checked against the same bounds the band function shows.
      v_b := public.ride_counter_bounds(p_request, v_uid);
      v_step := (v_b->>'step')::bigint; v_rate := (v_b->>'rate')::numeric;
      if p_amount * 100 <> round(p_amount * 100) then raise exception 'name a price' using errcode = '22023'; end if;
      v_n := round(p_amount * 100)::bigint;
      if v_n % v_step <> 0 then raise exception 'name a whole price' using errcode = '22023'; end if;
      if v_n < (v_b->>'lo')::bigint or v_n > (v_b->>'hi')::bigint then
        raise exception 'price outside the allowed range' using errcode = 'RB001';
      end if;
      -- gross quote the rider will see: smallest gross (multiple of the currency step) whose driver share is at least v_n
      v_g := ceil(v_n / (1 - v_rate))::bigint - 3; if v_g < v_step then v_g := v_step; end if;
      v_g := ceil(v_g::numeric / v_step)::bigint * v_step;
      while v_g - round(v_g * v_rate)::bigint < v_n loop
        v_g := v_g + v_step; v_i := v_i + 1;
        if v_i > 1000 then raise exception 'name a price' using errcode = '22023'; end if;
      end loop;
      v_amt := v_g / 100.0;
      if v_amt > 100000000 then raise exception 'name a price' using errcode = '22023'; end if;
    else
      v_amt := round(p_amount, 2);
    end if;
    update public.ride_request_drivers set state = 'quoted', quote_amount = v_amt, responded_at = now()
     where request_id = p_request and driver_id = v_uid;
    perform public.ride_post(v_uid, q.rider_id, p_request, 'quote',
      public.ride_text(p_text, 'Price sent'), 'New price for your ride · Nuevo precio para su viaje');
    return 'quoted';
  elsif p_action = 'decline' then
    update public.ride_request_drivers set state = 'declined', quote_amount = null, responded_at = now()
     where request_id = p_request and driver_id = v_uid;
    return 'declined';
  end if;
  raise exception 'unknown answer' using errcode = '22023';
end $function$;
