-- Rollback for 20261218m4: restores the live ride_driver_respond (no band) and drops the RIDFORM9 band helpers.
drop function if exists public.ride_counter_band(uuid);
drop function if exists public.ride_counter_bounds(uuid, uuid);
drop function if exists public.ride_counter_rate(uuid);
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
