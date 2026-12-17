-- RIDFORM7 FLAGGED MIGRATION FILE. NOT APPLIED. Money RPC change: needs Max PASS and Lee approval before apply.
-- Driver may set a price up to 50 percent below or above the rider's suggested price (ride_requests.offer_amount).
-- 1) ride_counter_band: lets the driver UI show the allowed range without ever reading the rider's price column.
-- 2) ride_driver_respond: 'quote' is refused outside the band when the ride is in offer mode. All other branches are
--    byte-for-byte the live function. The 8.99 percent fee, split, tiers and Payout 3 code are not touched.
create or replace function public.ride_counter_band(p_request uuid)
returns json language plpgsql stable security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); q public.ride_requests;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into q from public.ride_requests where id = p_request;
  if not found then raise exception 'no such ride' using errcode = '02000'; end if;
  perform 1 from public.ride_request_drivers where request_id = p_request and driver_id = v_uid;
  if not found then raise exception 'this ride was not sent to you' using errcode = '42501'; end if;
  if q.price_mode = 'offer' and q.offer_amount > 0 then
    return json_build_object('lo', round(q.offer_amount * 0.5, 2), 'hi', round(q.offer_amount * 1.5, 2));
  end if;
  return null;
end $f$;
revoke all on function public.ride_counter_band(uuid) from public, anon;
grant execute on function public.ride_counter_band(uuid) to authenticated;

create or replace function public.ride_driver_respond(p_request uuid, p_action text, p_amount numeric default null, p_text text default null)
returns text language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); q public.ride_requests; d public.ride_request_drivers;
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
    -- RIDFORM7: 50 percent band around the rider's suggested price (offer mode only)
    if q.price_mode = 'offer' and q.offer_amount > 0
       and (round(p_amount, 2) < round(q.offer_amount * 0.5, 2) or round(p_amount, 2) > round(q.offer_amount * 1.5, 2)) then
      raise exception 'price must be within 50 percent of the suggested price' using errcode = '22023';
    end if;
    update public.ride_request_drivers set state = 'quoted', quote_amount = round(p_amount, 2), responded_at = now()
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
