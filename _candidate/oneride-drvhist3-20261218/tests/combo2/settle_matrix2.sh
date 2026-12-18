#!/bin/bash
# COMBO2 acceptance (vehicle checks): NOTHING AUTOMATIC DECIDES A CAR. settle writes only needs_review; only a person verifies/rejects.
# Covers MAX COMBO-B4CC1A11 scenario (older submission A finishes last after a person rejected the pending check and a newer submission B committed),
# both B outcomes, two distinct in-flight submissions in both orders, a person deciding in flight, stale check ids refused, alert failure + retry,
# car edited in flight, null token, replay, and two real concurrent sessions. Needs the PG16 template 'pre3' (live-equivalent schema).
B=/usr/lib/postgresql/16/bin; PORT=${PORT:-55470}; H=${H:-/tmp/cb2pg}
PS="$B/psql -h $H -p $PORT -U postgres -q -At"
M=${M:-$(dirname "$0")/../../mycar3/20261218310000_oneride_mycar_repair.sql}
V=f319a52c-6e97-41da-984a-564cee2c31ed; ADM=eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $1: want [$3] got [$2]"; fi; }
fresh(){ $PS -d postgres -c "drop database if exists ct2" -c "create database ct2 template ${TPL:-pre3}" >/dev/null; PC="$PS -d ct2"; $PC -v ON_ERROR_STOP=1 -f $M >/dev/null || { echo forward-failed; exit 1; }; }
settle(){ # key status reason base
  $PC -c "select public.ride_vehicle_check_settle('$V','$1',array['a','b','c'],1::smallint,(select year from public.ride_vehicles where id='$V'),(select make from public.ride_vehicles where id='$V'),(select model from public.ride_vehicles where id='$V'),(select colour from public.ride_vehicles where id='$V'),(select plate from public.ride_vehicles where id='$V'),'$2',$3,'{}'::jsonb,$4)" 2>&1; }
st(){ echo "$1" | grep -o "\"status\": \"[a-z_]*\"" | head -1 | cut -d'"' -f4; }
sup(){ echo "$1" | grep -c '"superseded": true'; }
state(){ $PC -c "select public.ride_vehicle_check_state('$V')"; }
nchk(){ $PC -c "select count(*) from public.ride_vehicle_checks where vehicle_id='$V' and status<>'error'"; }
nal(){ $PC -c "select count(*) from public.ops_alerts where code='ride_vehicle_review'"; }
ver(){ $PC -c "select (verified_at is not null) from public.ride_vehicles where id='$V'"; }
fp(){ $PC -c "select set_config('request.jwt.claim.sub','$ADM',false); select x->>'fp' from jsonb_array_elements(public.admin_ride_cars('all')) x where x->>'vehicle_id'='$V'" | tail -1; }
newest(){ $PC -c "select id from public.ride_vehicle_checks where vehicle_id='$V' and status<>'error' order by created_at desc, id desc limit 1"; }
admin(){ # approve(true/false) reason check
  $PC -c "select set_config('request.jwt.claim.sub','$ADM',false)" -c "select public.admin_ride_car_decide('$V',$1,$2,'$3','$(fp)')" 2>&1; }
seed(){ # id key status
  $PC -c "insert into public.ride_vehicle_checks(id,vehicle_id,owner_id,photos,year,make,model,colour,plate,status,submission_key,created_at) select '$1',id,owner_id,array['a','b','c'],year,make,model,colour,plate,'$3','$2',now() - interval '$4 minutes' from public.ride_vehicles where id='$V'" >/dev/null; }
P=99999999-9999-9999-9999-999999999999

# 1) no automatic decision exists: approved/rejected are refused by the database, nothing written
fresh; B0=$(state)
for S in approved rejected; do r=$(settle "x$S" $S "'r'" "'$B0'"); ok "settle $S refused" "$(echo "$r" | grep -c bad_status)" 1; done
ok "refused statuses wrote nothing" "$(nchk)" 0; ok "car stays unverified" "$(ver)" f; ok "no alert from refused" "$(nal)" 0
# 2) plain submission: one needs_review check, one alert, never verified, no notification
r=$(settle k1 needs_review "'human_review'" "'$B0'"); ok "plain: needs_review" "$(st "$r")" needs_review; ok "plain: not superseded" "$(sup "$r")" 0
ok "plain: one check" "$(nchk)" 1; ok "plain: one alert" "$(nal)" 1; ok "plain: unverified" "$(ver)" f
ok "plain: no notification" "$($PC -c "select count(*) from public.notifications where type='oneride_car_review'")" 0
r=$(settle k1 needs_review "'human_review'" "'$B0'"); ok "same key replay" "$(echo "$r" | grep -c '"replay": true')" 1; ok "replay: still one check, one alert" "$(nchk)/$(nal)" "1/1"
# 3) two distinct in-flight submissions, same start state, both orders: the first lands, the second is superseded by the canonical row
for ORD in "kx ky" "ky kx"; do set -- $ORD; fresh; B0=$(state)
  r1=$(settle $1 needs_review "'human_review'" "'$B0'"); r2=$(settle $2 needs_review "'human_review'" "'$B0'")
  ok "two submissions $ORD: first written" "$(sup "$r1")" 0; ok "two submissions $ORD: second superseded" "$(sup "$r2")" 1
  ok "two submissions $ORD: canonical status" "$(st "$r2")" needs_review; ok "two submissions $ORD: one check, one alert" "$(nchk)/$(nal)" "1/1"
  ok "two submissions $ORD: canonical id returned" "$(echo "$r2" | grep -c "$(newest)")" 1
done
# 4) MAX scenario: A holds its token while the previous check P is pending; a person rejects P; B starts AFTER the rejection and commits; A finishes last
for BOUT in needs_review rejected; do
  fresh; seed $P p0 needs_review 30; A_BASE=$(state)
  admin false "'colour'" $P >/dev/null
  ok "scenario[$BOUT]: P rejected by a person" "$($PC -c "select status||':'||(reviewed_by is not null) from public.ride_vehicle_checks where id='$P'")" "rejected:true"
  B_BASE=$(state); rb=$(settle kb needs_review "'human_review'" "'$B_BASE'"); ok "scenario[$BOUT]: B written" "$(st "$rb")" needs_review
  BID=$(newest)
  if [ $BOUT = rejected ]; then admin false "'plate_mismatch'" $BID >/dev/null; ok "scenario[$BOUT]: B rejected by a person" "$($PC -c "select status from public.ride_vehicle_checks where id='$BID'")" rejected; fi
  ra=$(settle ka needs_review "'human_review'" "'$A_BASE'")
  ok "scenario[$BOUT]: A superseded" "$(sup "$ra")" 1; ok "scenario[$BOUT]: A answered with B's canonical status" "$(st "$ra")" $BOUT
  ok "scenario[$BOUT]: A answered with B's id" "$(echo "$ra" | grep -c "$BID")" 1
  ok "scenario[$BOUT]: exactly P and B, no extra check" "$(nchk)" 2; ok "scenario[$BOUT]: car NEVER verified" "$(ver)" f
  ok "scenario[$BOUT]: alerts only for B" "$($PC -c "select count(*) from public.ops_alerts where code='ride_vehicle_review' and context->>'check' <> '$BID'")" 0
  ok "scenario[$BOUT]: A key never recorded" "$($PC -c "select count(*) from public.ride_vehicle_checks where submission_key='ka'")" 0
done
# 5) a person decides while a submission is in flight
fresh; seed $P p0 needs_review 30; A_BASE=$(state); admin true null $P >/dev/null
ok "person approve: car verified" "$(ver)" t; ra=$(settle ka needs_review "'human_review'" "'$A_BASE'")
ok "person approve in flight: submission superseded" "$(sup "$ra")" 1; ok "...canonical approved" "$(st "$ra")" approved; ok "...no new check, no alert" "$(nchk)/$(nal)" "1/0"; ok "...car stays verified" "$(ver)" t
fresh; seed $P p0 needs_review 30; A_BASE=$(state); admin false "'colour'" $P >/dev/null; ra=$(settle ka needs_review "'human_review'" "'$A_BASE'")
ok "person reject in flight: superseded, canonical rejected" "$(sup "$ra")/$(st "$ra")" "1/rejected"; ok "...no new check, unverified" "$(nchk)/$(ver)" "1/f"
# 6) a NEW submission started after a person's decision is written and never reopens or approves anything
BASE2=$(state); r=$(settle kn needs_review "'human_review'" "'$BASE2'"); ok "after a rejection: new submission written pending" "$(sup "$r")/$(st "$r")" "0/needs_review"
ok "...one alert, car unverified" "$(nal)/$(ver)" "1/f"
# 7) approving or rejecting an OLD (superseded) check id is refused with stale_request; the newest one works
OLD=$P; NEWID=$(newest)
ok "approve old check id refused" "$(admin true null $OLD | grep -c stale_request)" 1; ok "reject old check id refused" "$(admin false "'colour'" $OLD | grep -c stale_request)" 1
ok "refused decisions changed nothing" "$(ver)/$($PC -c "select status from public.ride_vehicle_checks where id='$NEWID'")" "f/needs_review"
ok "approve newest check id works" "$(admin true null $NEWID | tail -1)" approved; ok "...car verified by a person" "$(ver)/$($PC -c "select (reviewed_by is not null) from public.ride_vehicle_checks where id='$NEWID'")" "t/t"
# 8) a verified car is never touched by a later submission
r=$(settle kv needs_review "'human_review'" "'$(state)'"); ok "verified car: submission superseded, canonical approved" "$(sup "$r")/$(st "$r")" "1/approved"; ok "...nothing written" "$(nchk)" 2
# 9) null token and a state that moved with nothing to answer with
fresh; r=$(settle kz needs_review "'human_review'" null); ok "null token: nothing written (error, retry)" "$(st "$r")/$(nchk)" "error/0"
# 10) alert-write failure: whole settlement rolls back (no orphan check), same key retries cleanly, one alert
fresh; B0=$(state); $PC -c "alter table public.ops_alerts add constraint zz_fail check (code <> 'ride_vehicle_review')" >/dev/null
r=$(settle af needs_review "'human_review'" "'$B0'"); ok "alert failure raises" "$(echo "$r" | grep -c 'violates check constraint')" 1
ok "alert failure leaves no check" "$($PC -c "select count(*) from public.ride_vehicle_checks where submission_key='af'")" 0
$PC -c "alter table public.ops_alerts drop constraint zz_fail" >/dev/null
r=$(settle af needs_review "'human_review'" "'$B0'"); ok "retry same key writes" "$(st "$r")" needs_review
r2=$(settle af needs_review "'human_review'" "'$B0'"); ok "retry again is replay" "$(echo "$r2" | grep -c '"replay": true')" 1; ok "exactly one alert after retries" "$(nal)" 1
# 11) car edited while the call was in flight: error row, nothing verifiable, no alert
fresh; B0=$(state); $PC -c "update public.ride_vehicles set colour='zzz' where id='$V'" >/dev/null
r=$($PC -c "select public.ride_vehicle_check_settle('$V','ce',array['a','b','c'],1::smallint,2020,'x','y','old','PLT123','needs_review','human_review','{}'::jsonb,'$B0')" 2>&1)
ok "car edited: error car_changed" "$(echo "$r" | grep -c car_changed)" 1; ok "car edited: not verified, no alert, no real check" "$(ver)/$(nal)/$(nchk)" "f/0/0"
# 12) real concurrent sessions from one base, both orders: exactly one lands, the other is superseded
for ORD in "c1 c2" "c2 c1"; do set -- $ORD; fresh; B0=$(state)
  ( settle $1 needs_review "'human_review'" "'$B0'" >$H/cc1.txt ) & ( settle $2 needs_review "'human_review'" "'$B0'" >$H/cc2.txt ) & wait
  ok "concurrent $ORD: exactly one check, one alert" "$(nchk)/$(nal)" "1/1"
  ok "concurrent $ORD: exactly one superseded" "$(( $(sup "$(cat $H/cc1.txt)") + $(sup "$(cat $H/cc2.txt)") ))" 1
  ok "concurrent $ORD: car unverified" "$(ver)" f
done
# 13) concurrent: a person rejects while a submission settles (either order): never verified, at most the one new pending row
fresh; seed $P p0 needs_review 30; A_BASE=$(state)
( admin false "'colour'" $P >$H/cc1.txt ) & ( settle ka needs_review "'human_review'" "'$A_BASE'" >$H/cc2.txt ) & wait
ok "concurrent decide+submit: car unverified" "$(ver)" f; ok "concurrent decide+submit: <=2 checks, <=1 alert" "$($PC -c "select (select count(*) from public.ride_vehicle_checks where status<>'error')<=2 and (select count(*) from public.ops_alerts where code='ride_vehicle_review')<=1")" t
echo "settle matrix 2: pass=$pass fail=$fail"
