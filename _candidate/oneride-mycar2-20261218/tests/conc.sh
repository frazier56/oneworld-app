B=/usr/lib/postgresql/16/bin; PS="$B/psql -h /tmp -p 55443 -U postgres -q -At"
MIG=/tmp/mycar3/_candidate/oneride-mycar2-20261218
A1=eeb6bced-c34b-4c73-8e3a-bd0498fe1b6c; A2=11111111-1111-1111-1111-111111111111; V=f319a52c-6e97-41da-984a-564cee2c31ed
run(){ # $1 first-admin approve bool, $2 second-admin approve bool
 $B/psql -h /tmp -p 55443 -U postgres -q -c "drop database if exists c" -c "create database c template pre" 
 PC="$PS -d c"
 $PC -f $MIG/20261218310000_oneride_mycar_repair.sql >/dev/null
 $PC -c "insert into public.platform_admins values ('$A2') on conflict do nothing" -c "insert into public.profiles(id,full_name,is_public) values ('$A2','Admin 2',true) on conflict do nothing"
 $PC -c "insert into public.ride_vehicle_checks(id,vehicle_id,owner_id,photos,year,make,model,colour,plate,status,photo_outside_count,submission_key) select '99999999-9999-9999-9999-999999999999',id,owner_id,array['a','b','c','d','e','f','g'],year,make,model,colour,plate,'needs_review',3,'k' from public.ride_vehicles where id='$V'"
 FP=$($PC -c "select set_config('request.jwt.claim.sub','$A1',false); select x->>'fp' from jsonb_array_elements(public.admin_ride_cars('all')) x where x->>'vehicle_id'='$V'" | tail -1)
 CK=99999999-9999-9999-9999-999999999999
 call(){ if [ "$2" = t ]; then echo "select public.admin_ride_car_decide('$V',true,null,'$CK','$FP')"; else echo "select public.admin_ride_car_decide('$V',false,'colour','$CK','$FP')"; fi; }
 ( $PC -c "select set_config('request.jwt.claim.sub','$A1',false)" -c "begin" -c "$(call x $1)" -c "select pg_sleep(2)" -c "commit" > /tmp/mycar3pg/o1.txt 2>&1 ) &
 sleep 0.7
 ( $PC -c "select set_config('request.jwt.claim.sub','$A2',false)" -c "$(call x $2)" > /tmp/mycar3pg/o2.txt 2>&1 ) &
 wait
 echo "order $1 then $2: s1=$(grep -E 'approved|rejected|ERROR' o1.txt|tr '\n' ' ') s2=$(grep -E 'approved|rejected|ERROR' o2.txt|tr '\n' ' ')"
 $PC -c "select 'check='||status||' reviewed_by_set='||(reviewed_by is not null) from public.ride_vehicle_checks where id='$CK'" -c "select 'notices='||count(*) from public.notifications where type='oneride_car_review'" -c "select 'audit='||count(*) from public.admin_audit_log where action in ('ride_car_approve','ride_car_reject')" -c "select 'verified='||(verified_at is not null) from public.ride_vehicles where id='$V'"
}
run t f; run f t
