#!/bin/bash
# V6 concurrency on PG16 (apply order: stub, V5, V6, v6 test head). usage: bash pick_driver_map_v6_concurrency.sh  -> prints PASS/FAIL lines
DB=cc6; P="su postgres -c"; PASS=0; FAIL=0
$P "dropdb --if-exists $DB; createdb $DB"
$P "psql -q -c \"alter database $DB set tt.autoclose=''\""
cat pick_driver_map_v5_test_stub.sql 20261219_oneride_pick_driver_map_v5.sql 20261219_oneride_pick_driver_map_v6.sql pick_driver_map_v6_tests_head.sql > /tmp/all_cc6.sql; chmod 644 /tmp/all_cc6.sql
$P "psql -q -d $DB -f /tmp/all_cc6.sql" > /tmp/out_cc6.txt 2>&1
q() { $P "psql -At -d $DB -c \"$1\""; }
chk() { if [ "$2" = "$3" ]; then echo "PASS $1 ($2)"; PASS=$((PASS+1)); else echo "FAIL $1 got=[$2] want=[$3]"; FAIL=$((FAIL+1)); fi; }
fresh() { # driver -> prints new ref
  $P "psql -q -d $DB" >/dev/null <<SQL
select tt.setup($1,6.22,-75.57);
select tt.as_('00000000-0000-0000-0000-000000000001');
select count(*) from public.ride_driver_map_nearby(6.2087,-75.5672,8000,'local');
select tt.su();
SQL
  q "select tt.refof('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000$1')"
}
rv() { $P "psql -At -d $DB" <<SQL
select tt.as_('00000000-0000-0000-0000-000000000001');
select tt.rv('$1','$2','$3')::text;
SQL
}
R2=$(fresh 2); R3=$(fresh 3)
# A: two tabs, two ops, two selections, at once: exactly one request
( rv aaaaaaaa-0000-0000-0000-00000000000a $R2 SLOW | tail -1 > /tmp/c6A1.txt ) &
sleep 0.4
rv aaaaaaaa-0000-0000-0000-00000000000b $R3 '' | tail -1 > /tmp/c6A2.txt
wait
chk "A one open request after two tabs" "$(q "select count(*) from public.ride_requests where status='open'")" 1
chk "A one receipt" "$(q "select count(*) from public.ride_request_ops")" 1
chk "A the other tab was refused request_open" "$(grep -c request_open /tmp/c6A1.txt /tmp/c6A2.txt | awk -F: '{s+=$2} END{print s}')" 1
chk "A the refused tab did not consume its selection" "$(q "select count(*) from public.ride_driver_map_ref where consumed_at is not null")" 1
q "update public.ride_requests set status='done'" >/dev/null
# B: abandon while the same op's create is in flight: serialised on the per-(rider,op) lock, never both outcomes
R2=$(fresh 2)
( rv bbbbbbbb-0000-0000-0000-00000000000c $R2 SLOW | tail -1 > /tmp/c6B1.txt ) &
sleep 0.4
$P "psql -At -d $DB" <<SQL | tail -1 > /tmp/c6B2.txt
select tt.as_('00000000-0000-0000-0000-000000000001');
select public.ride_request_op_abandon('bbbbbbbb-0000-0000-0000-00000000000c')::text;
SQL
wait
chk "B the create won (it held the lock first)" "$(grep -c '"ok": true' /tmp/c6B1.txt)" 1
chk "B abandon answered created, not abandoned" "$(grep -c '"outcome": "created"' /tmp/c6B2.txt)" 1
chk "B no refusal row for a created op" "$(q "select count(*) from public.ride_request_op_refusals where op_id='bbbbbbbb-0000-0000-0000-00000000000c'")" 0
q "update public.ride_requests set status='done'" >/dev/null
# C: abandon first, then the in-flight / late create of the same op: refused, nothing created
R3=$(fresh 3)
$P "psql -At -d $DB" <<SQL > /dev/null
select tt.as_('00000000-0000-0000-0000-000000000001');
select public.ride_request_op_abandon('cccccccc-0000-0000-0000-00000000000d');
SQL
rv cccccccc-0000-0000-0000-00000000000d $R3 '' | tail -1 > /tmp/c6C.txt
chk "C late create of an abandoned op refused" "$(grep -c '"abandoned"' /tmp/c6C.txt)" 1
chk "C nothing created for it" "$(q "select count(*) from public.ride_request_ops where op_id='cccccccc-0000-0000-0000-00000000000d'")" 0
# D: same op twice at once -> one request, both answers carry the same request id
R3=$(fresh 3)
( rv dddddddd-0000-0000-0000-00000000000e $R3 SLOW | tail -1 > /tmp/c6D1.txt ) &
sleep 0.4
rv dddddddd-0000-0000-0000-00000000000e $R3 SLOW | tail -1 > /tmp/c6D2.txt
wait
chk "D one request, one receipt" "$(q "select count(*) from public.ride_request_ops where op_id='dddddddd-0000-0000-0000-00000000000e'")" 1
chk "D both answers name the same ride" "$(( $(grep -o '"request_id": "[^"]*"' /tmp/c6D1.txt | sort -u | wc -l) + $(grep -o '"request_id": "[^"]*"' /tmp/c6D2.txt | sort -u | wc -l) )) $(cat /tmp/c6D1.txt /tmp/c6D2.txt | grep -o '"request_id": "[^"]*"' | sort -u | wc -l)" "2 1"
echo "SUMMARY pass=$PASS fail=$FAIL"
