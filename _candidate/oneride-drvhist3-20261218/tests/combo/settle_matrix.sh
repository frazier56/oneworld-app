#!/bin/bash
# COMBO acceptance: two DISTINCT in-flight submissions (same start state), both completion orders, every outcome pair,
# plus a human decision landing in flight, alert-write failure, and a real two-session concurrent run. Needs a PG16 'pre3' schema (live-equivalent).
B=/usr/lib/postgresql/16/bin; PORT=${PORT:-55460}; H=${H:-/tmp/combopg}
PS="$B/psql -h $H -p $PORT -U postgres -q -At"
M=$(dirname "$0")/../../mycar3/20261218310000_oneride_mycar_repair.sql
V=f319a52c-6e97-41da-984a-564cee2c31ed; ADM=eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $1: want [$3] got [$2]"; fi; }
fresh(){ $PS -d postgres -c "drop database if exists ct" -c "create database ct template ${TPL:-pre3}" >/dev/null; PC="$PS -d ct"; $PC -v ON_ERROR_STOP=1 -f $M >/dev/null || { echo forward-failed; exit 1; }; }
settle(){ # key status reason base
  $PC -c "select public.ride_vehicle_check_settle('$V','$1',array['a','b','c'],1::smallint,(select year from public.ride_vehicles where id='$V'),(select make from public.ride_vehicles where id='$V'),(select model from public.ride_vehicles where id='$V'),(select colour from public.ride_vehicles where id='$V'),(select plate from public.ride_vehicles where id='$V'),'$2',$3,'{}'::jsonb,'$4')" 2>&1; }
st(){ echo "$1" | grep -o "\"status\": \"[a-z_]*\"" | head -1 | cut -d'"' -f4; }
sup(){ echo "$1" | grep -c '"superseded": true'; }
outs="approved rejected needs_review"
for X in $outs; do for Y in $outs; do
  fresh; BASE=$($PC -c "select public.ride_vehicle_check_state('$V')")
  rx=$(settle kx $X "'r'" "$BASE"); ry=$(settle ky $Y "'r'" "$BASE")
  n=$($PC -c "select count(*) from public.ride_vehicle_checks where vehicle_id='$V' and status<>'error'")
  ver=$($PC -c "select (verified_at is not null) from public.ride_vehicles where id='$V'")
  al=$($PC -c "select count(*) from public.ops_alerts where code='ride_vehicle_review'")
  nt=$($PC -c "select count(*) from public.notifications where user_id=(select owner_id from public.ride_vehicles where id='$V') and type='oneride_car_review'")
  if [ $X = approved ]; then   # Y is the older/other response arriving after an approval -> superseded, canonical result approved
    ok "$X then $Y superseded" "$(sup "$ry")" 1; ok "$X then $Y canonical status" "$(st "$ry")" approved; ok "$X then $Y one check" "$n" 1; ok "$X then $Y verified" "$ver" t
    ok "$X then $Y alerts" "$al" 0
  else
    ok "$X then $Y first written" "$(sup "$rx")" 0
    if [ $Y = approved ]; then ok "$X then $Y approve lands" "$(sup "$ry")" 0; ok "$X then $Y verified" "$ver" t; else ok "$X then $Y second written" "$(sup "$ry")" 0; ok "$X then $Y not verified" "$ver" f; fi
    ok "$X then $Y two checks" "$n" 2
  fi
  ok "$X then $Y no notification from AI settle" "$nt" 0
done; done
# human decision in flight: base taken, admin rejects the newest check, a later AI approval must not reopen
fresh
$PC -c "insert into public.ride_vehicle_checks(id,vehicle_id,owner_id,photos,year,make,model,colour,plate,status,submission_key) select '99999999-9999-9999-9999-999999999999',id,owner_id,array['a','b','c'],year,make,model,colour,plate,'needs_review','h0' from public.ride_vehicles where id='$V'" >/dev/null
BASE=$($PC -c "select public.ride_vehicle_check_state('$V')")
FP=$($PC -c "select set_config('request.jwt.claim.sub','$ADM',false); select x->>'fp' from jsonb_array_elements(public.admin_ride_cars('all')) x where x->>'vehicle_id'='$V'" | tail -1)
$PC -c "select set_config('request.jwt.claim.sub','$ADM',false)" -c "select public.admin_ride_car_decide('$V',false,'colour','99999999-9999-9999-9999-999999999999','$FP')" >/dev/null
r=$(settle hz approved null "$BASE"); ok "human reject in flight: late AI approve superseded" "$(sup "$r")" 1; ok "human reject canonical status" "$(st "$r")" rejected
ok "human reject: car stays unverified" "$($PC -c "select (verified_at is null) from public.ride_vehicles where id='$V'")" t
ok "human reject: no new check" "$($PC -c "select count(*) from public.ride_vehicle_checks where vehicle_id='$V'")" 1
# a NEW submission started after the human decision (fresh base) is NOT superseded
BASE2=$($PC -c "select public.ride_vehicle_check_state('$V')"); r=$(settle hz2 needs_review "'unsure'" "$BASE2"); ok "after human decision new submission written" "$(sup "$r")" 0
ok "...and queued exactly one alert" "$($PC -c "select count(*) from public.ops_alerts where code='ride_vehicle_review'")" 1
# alert-write failure: whole settlement rolls back (no orphan check), same key retries cleanly, one alert
fresh; BASE=$($PC -c "select public.ride_vehicle_check_state('$V')")
$PC -c "alter table public.ops_alerts add constraint zz_fail check (code <> 'ride_vehicle_review')" >/dev/null
r=$(settle af needs_review "'unsure'" "$BASE"); ok "alert failure raises" "$(echo "$r" | grep -c 'violates check constraint')" 1
ok "alert failure leaves no check" "$($PC -c "select count(*) from public.ride_vehicle_checks where submission_key='af'")" 0
$PC -c "alter table public.ops_alerts drop constraint zz_fail" >/dev/null
r=$(settle af needs_review "'unsure'" "$BASE"); ok "retry same key writes" "$(st "$r")" needs_review
r2=$(settle af needs_review "'unsure'" "$BASE"); ok "retry again is replay" "$(echo "$r2" | grep -c '"replay": true')" 1
ok "exactly one alert after retries" "$($PC -c "select count(*) from public.ops_alerts where code='ride_vehicle_review'")" 1
# real concurrent run: approved and needs_review from two sessions at once, both from the same base
for ORD in "approved needs_review" "needs_review approved"; do set -- $ORD
  fresh; BASE=$($PC -c "select public.ride_vehicle_check_state('$V')")
  ( settle c1 $1 "'r'" "$BASE" >/tmp/combopg/c1.txt ) & ( settle c2 $2 "'r'" "$BASE" >/tmp/combopg/c2.txt ) & wait
  ok "concurrent $ORD: verified" "$($PC -c "select (verified_at is not null) from public.ride_vehicles where id='$V'")" t
  ok "concurrent $ORD: newest check is approved" "$($PC -c "select status from public.ride_vehicle_checks where vehicle_id='$V' order by created_at desc, id desc limit 1")" approved
  ok "concurrent $ORD: car never un-verified, alerts <= 1" "$($PC -c "select count(*)<=1 from public.ops_alerts where code='ride_vehicle_review'")" t
done
echo "settle matrix: pass=$pass fail=$fail"
