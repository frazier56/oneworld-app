-- OneRide payout: record a driver paid by hand through PayPal or Wise, and let the admin see the driver's saved link.
-- Money-adjacent: needs Max PASS before apply. Settlement math, Wompi calls, fees and the split are NOT touched.
-- 1) admin_oneride_payout_sent: same body as live, only the allowed-method list grows (paypal, wise); both need a reference.
create or replace function public.admin_oneride_payout_sent(p_ride uuid, p_method text, p_reference text, p_note text default null::text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare q public.ride_requests; v_ref text := nullif(btrim(coalesce(p_reference, '')), ''); v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_line text; lp public.local_payouts;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_method is null or p_method not in ('bank_transfer', 'nequi', 'daviplata', 'paypal', 'wise', 'cash', 'other') then
    raise exception 'Choose how the driver was paid.' using errcode = '22023'; end if;
  if p_method in ('bank_transfer', 'nequi', 'daviplata', 'paypal', 'wise') and v_ref is null then
    raise exception 'Enter the transfer reference.' using errcode = '22023'; end if;
  select * into q from public.ride_requests where id = p_ride for update;
  if not found then raise exception 'Ride not found.' using errcode = 'P0002'; end if;
  if q.payout_status = 'transferred' then raise exception 'This driver is already marked paid.' using errcode = '23505'; end if;
  if q.payment_rail <> 'wompi' or q.payment_status <> 'paid' or coalesce(q.driver_amount, 0) <= 0 or q.payout_status <> 'pending'
     or q.status not in ('completed', 'cancelled') then
    raise exception 'Nothing is owed to the driver on this ride.' using errcode = '55000'; end if;
  if exists (select 1 from public.ride_refund_requests d where d.ride_id = p_ride and d.kind = 'completion_dispute'
             and d.status in ('approved', 'review')) then
    raise exception 'Decide the open dispute on this ride first.' using errcode = '55000'; end if;
  select * into lp from public.local_payouts where source = 'oneride' and source_ref = p_ride for update;
  if found and lp.status in ('submitting','unknown','pending','paid') then
    raise exception 'OneRide is paying this driver automatically through Wompi (%). Do not pay by hand.', lp.reference using errcode = '55000';
  end if;
  if found then
    update public.local_payouts set status = 'manual', manual_method = p_method, manual_reference = left(coalesce(v_ref, p_method), 120),
           next_attempt_at = null, updated_at = now() where id = lp.id;
    update local_payout_private.snapshots set account_number = null, phone = null, holder_id_number = 'redacted' where payout_id = lp.id;
    perform local_payout_private.resolve_alerts('oneride', lp.id, array['local_payout_failed','local_payout_pay_by_hand','local_payout_needs_approval'], 'Driver marked paid by hand');
  end if;
  update public.ride_requests set payout_status = 'transferred', payout_at = now(), payout_failure_message = null, updated_at = now()
   where id = p_ride;
  update public.ops_alerts set resolved_at = clock_timestamp(), acknowledged_at = coalesce(acknowledged_at, clock_timestamp()),
         context = coalesce(context, '{}'::jsonb) || jsonb_build_object('method', p_method, 'reference', v_ref,
                   'resolution_note', left(coalesce(v_note, ''), 1000), 'resolved_by', auth.uid())
   where source = 'oneride' and code = 'ride_driver_payout_due' and context->>'ride' = p_ride::text and resolved_at is null;
  v_line := 'OneRide sent you ' || public.ride_money_text(q.driver_amount, q.currency) || coalesce(' (ref ' || v_ref || ')', '')
    || '. It can take a business day to arrive. · OneRide le envió ' || public.ride_money_text(q.driver_amount, q.currency)
    || coalesce(' (ref ' || v_ref || ')', '') || '. Puede tardar un día hábil en llegar.';
  perform public.ride_system_note(p_ride, q.booked_driver_id, 'payout', v_line, 'You were paid · Le pagamos', array[q.booked_driver_id]);
  insert into public.admin_audit_log (actor_id, action, resource, metadata)
  values (auth.uid(), 'payout', 'oneride_driver', jsonb_build_object('ride', p_ride, 'driver', q.booked_driver_id,
          'amount', q.driver_amount, 'currency', q.currency, 'method', p_method, 'reference', v_ref));
  return jsonb_build_object('ok', true, 'ride', p_ride, 'amount', q.driver_amount, 'paid_at', now());
end $function$;

-- 2) Admin-only read: the booked driver's saved PayPal and Wise links for one ride (shown next to the amount owed).
create or replace function public.admin_oneride_driver_pay_links(p_ride uuid)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare d uuid;
begin
  if not coalesce(public.is_platform_admin(), false) then raise exception 'Admins only.' using errcode = '42501'; end if;
  select booked_driver_id into d from public.ride_requests where id = p_ride;
  if d is null then return jsonb_build_object('paypal', null, 'wise', null); end if;
  return jsonb_build_object(
    'paypal', (select m.handle from public.payment_methods m where m.user_id = d and m.method_type = 'paypal' and m.handle is not null order by m.created_at desc limit 1),
    'wise',   (select m.handle from public.payment_methods m where m.user_id = d and m.method_type = 'wise'   and m.handle is not null order by m.created_at desc limit 1));
end $function$;
revoke all on function public.admin_oneride_driver_pay_links(uuid) from public, anon;
grant execute on function public.admin_oneride_driver_pay_links(uuid) to authenticated;

-- 3) Own saved ID TYPE only (never the number), so the editor can show a saved passport (PP) as legacy instead of silently picking CC.
--    my_local_payout() keeps its shape; this is a separate read.
create or replace function public.my_local_payout_id_type()
 returns text language sql stable security definer set search_path to ''
as $function$
  select a.holder_id_type from payout_private.local_payout_accounts a where a.user_id = (select auth.uid());
$function$;
revoke all on function public.my_local_payout_id_type() from public, anon;
grant execute on function public.my_local_payout_id_type() to authenticated;
