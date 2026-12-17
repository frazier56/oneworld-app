# COMMISSION6: real PostgREST role checks (run right after the grants are applied)
Placeholders: `$URL` = https://wseblryyqxawvbjmylbo.supabase.co (or https://auth.oneworldlabs.ai), `$ANON` = publishable key, `$RIDER_JWT` / `$DRIVER_JWT` = sign-in access tokens of two test accounts (a rider and the booked driver of one ride `$RIDE`); never paste real tokens into chat or files.
Money columns list: `offer_amount,agreed_amount,paid_amount,platform_fee,driver_amount,fee_rate,payout_status,payout_failure_message`

1. Driver cannot read passenger price or fee columns. EXPECT HTTP 403 and code 42501 for each:
   `curl -s -o /dev/null -w "%{http_code}\n" "$URL/rest/v1/ride_requests?id=eq.$RIDE&select=offer_amount" -H "apikey: $ANON" -H "Authorization: Bearer $DRIVER_JWT"` (repeat for agreed_amount, paid_amount, platform_fee, fee_rate)
2. Rider cannot read driver pay, fee or payout fields. EXPECT 403 / 42501 for each:
   same request with `$RIDER_JWT` and select=driver_amount (repeat for platform_fee, fee_rate, payout_status, payout_failure_message)
3. `select=*` fails for both roles (EXPECT 403 / 42501). This is why the client lists columns.
4. Ordinary columns still load for both roles. EXPECT 200 and one row:
   `.../ride_requests?id=eq.$RIDE&select=id,status,pickup_at,payment_status` with each JWT
5. Role-checked money. EXPECT rider answer has offer/agreed/paid_amount, payment_status, refund_due and NO driver_amount/payout fields; driver answer has driver_amount, payout_status, payout_failure_message (and agreed_amount only on a direct rail) and NO offer/paid_amount:
   `curl -s "$URL/rest/v1/rpc/ride_money_for_me" -H "apikey: $ANON" -H "Authorization: Bearer $RIDER_JWT" -H "content-type: application/json" -d '{"p_rides":["'$RIDE'"]}'` then the same with `$DRIVER_JWT`
6. A stranger gets nothing. EXPECT `[]` from ride_money_for_me with a third account's JWT.
7. anon cannot call the functions. EXPECT 401/403: the same rpc call with only the anon key.
After 1 to 7 pass, the live History, Home, Ride detail and Request screens must be opened once as rider and once as driver (Max's live parity).
