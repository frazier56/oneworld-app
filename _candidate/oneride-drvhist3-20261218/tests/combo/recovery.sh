#!/bin/bash
# COMBO acceptance: forward -> recovery -> ordinary driver date Save + passenger card -> re-forward on a disposable PREDECESSOR-equivalent schema and roles.
B=/usr/lib/postgresql/16/bin; PORT=${PORT:-55460}; H=${H:-/tmp/combopg}; PS="$B/psql -h $H -p $PORT -U postgres -q -At -v ON_ERROR_STOP=1"
D=$(cd "$(dirname "$0")/.." && pwd); SQL=$D/../sql; T=$D
pass=0; fail=0; ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $1: want [$3] got [$2]"; fi; }
DRV=2bd6d61d-bfda-4dc3-ba24-96df80a931a5; ADM=0c1b834c-a63d-4841-81e6-4d93562f576e
$PS -d postgres -c "drop database if exists drvpre" -c "create database drvpre" >/dev/null
PC="$PS -d drvpre"
$PC -f $T/pg_stub.sql >/dev/null 2>&1
# predecessor-equivalent: proof_url column, predecessor functions (taken from the live catalog on 17 Dec), predecessor grants (anon select, authenticated all, service_role all)
$PC -c "alter table public.ride_driver_platforms add column if not exists proof_url text; alter table public.ride_driver_platforms alter column status set default 'self_reported'" >/dev/null
$PC -c "alter table public.ride_vehicles add column if not exists year smallint" >/dev/null
sed -n '/^create or replace function public.ride_driver_card/,/^grant insert, update, delete/p' $SQL/rollback_drvhist3.sql | grep -v '^grant insert' > /tmp/combopg/pred_fns.sql
$PC -f /tmp/combopg/pred_fns.sql >/dev/null
$PC -c "revoke all on public.ride_driver_platforms from anon, authenticated, service_role" -c "grant select, trigger on public.ride_driver_platforms to anon" -c "grant select, insert, update, delete, trigger on public.ride_driver_platforms to authenticated" -c "grant all on public.ride_driver_platforms to service_role" -c "grant execute on function public.ride_driver_card(uuid), public.ride_driver_extras_save(boolean,date,jsonb,text[]) to service_role" >/dev/null
$PC -c "insert into public.ride_vehicles(id,owner_id,driving_since) values (gen_random_uuid(),'3c1b834c-a63d-4841-81e6-4d93562f5770',null) on conflict do nothing" >/dev/null
snap(){ $PC -c "select 'fn '||p.proname||' '||md5(pg_get_functiondef(p.oid))||' '||coalesce(p.proacl::text,'') from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('ride_driver_card','ride_driver_extras_save') order by 1" -c "select 'tbl '||grantee||' '||privilege_type from information_schema.role_table_grants where table_schema='public' and table_name='ride_driver_platforms' order by 1" -c "select 'col '||column_name from information_schema.columns where table_schema='public' and table_name='ride_driver_platforms' order by 1"; }
snap > /tmp/combopg/snap_pred.txt
ok "predecessor snapshot has both functions" "$(grep -c '^fn ' /tmp/combopg/snap_pred.txt)" 2
fwd(){ $PC -f $SQL/20261218340000_drvhist_additive.sql >/dev/null 2>&1 && $PC -f $T/pg_grants.sql >/dev/null && $PC -f $SQL/20261218340001_drvhist_lockdown.sql >/dev/null 2>&1; }
fwd; ok "forward applies" "$?" 0
ok "forward: driver cannot insert platform rows" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$DRV',false)" -c "insert into public.ride_driver_platforms(driver_id,platform,rating,status) values ('$DRV','uber',5,'verified')" 2>&1 | grep -c 'permission denied')" 1
$PC -f $SQL/proof.sql 2>&1 | tail -3 > /tmp/combopg/fwd_proof.txt
# an old verified row written by the proof flow, then recovery
$PC -c "insert into public.ride_driver_platforms(driver_id,platform,rating,trips,status,member_since) values ('3c1b834c-a63d-4841-81e6-4d93562f5770','didi',4.8,50,'verified','2020-01-01') on conflict do nothing" >/dev/null
$PC -f $SQL/rollback_drvhist3.sql >/dev/null 2>/tmp/combopg/rb_err.txt; ok "recovery transaction runs clean" "$?" 0
snap > /tmp/combopg/snap_rb.txt
ok "recovery restores predecessor functions + ACLs + table grants + columns (diff vs predecessor snapshot is empty)" "$(diff /tmp/combopg/snap_pred.txt /tmp/combopg/snap_rb.txt | wc -l)" 0
# ordinary driver date Save, passenger card, as the real roles
ok "ordinary driver date Save works after recovery" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$DRV',false)" -c "select public.ride_driver_extras_save(true, date '2019-05-05', '[]'::jsonb, '{}')" -c "reset role" -c "select driving_since from public.ride_vehicles where owner_id='$DRV'" 2>&1 | tail -1)" 2019-05-05
ok "passenger card works after recovery (no 42703)" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$ADM',false)" -c "select driving_since::text||'|'||jsonb_array_length(platforms) from public.ride_driver_card('$DRV')" 2>&1 | tail -1)" "2019-05-05|0"
ok "passenger card for the verified row works after recovery" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$ADM',false)" -c "select jsonb_array_length(platforms) from public.ride_driver_card('3c1b834c-a63d-4841-81e6-4d93562f5770')" 2>&1 | tail -1)" 1
ok "predecessor self-report path works again" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$DRV',false)" -c "select public.ride_driver_extras_save(false, null, '[{\"platform\":\"uber\",\"rating\":4.9,\"trips\":10}]'::jsonb, '{}')" -c "reset role" -c "select status from public.ride_driver_platforms where driver_id='$DRV' and platform='uber'" 2>&1 | tail -1)" self_reported
ok "predecessor verified_locked guard still holds" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','3c1b834c-a63d-4841-81e6-4d93562f5770',false)" -c "select public.ride_driver_extras_save(false, null, '[{\"platform\":\"didi\",\"rating\":1,\"trips\":1}]'::jsonb, '{}')" 2>&1 | grep -c verified_locked)" 1
ok "anon cannot execute the restored functions" "$($PC -c "set role anon" -c "select * from public.ride_driver_card('$DRV')" 2>&1 | grep -c 'permission denied')" 1
$PC -c "delete from public.ride_driver_platforms where driver_id='$DRV'" >/dev/null
# re-forward after recovery
fwd; ok "re-forward applies after recovery" "$?" 0
ok "re-forward: passenger card shows the verified row only" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$ADM',false)" -c "select jsonb_array_length(platforms) from public.ride_driver_card('3c1b834c-a63d-4841-81e6-4d93562f5770')" 2>&1 | tail -1)" 1
ok "re-forward: date Save still works" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$DRV',false)" -c "select public.ride_driver_extras_save(true, date '2020-02-02', '[]'::jsonb, '{}')" -c "reset role" -c "select driving_since from public.ride_vehicles where owner_id='$DRV'" 2>&1 | tail -1)" 2020-02-02
ok "re-forward: self-report refused" "$($PC -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$DRV',false)" -c "select public.ride_driver_extras_save(false, null, '[{\"platform\":\"uber\",\"rating\":4.9,\"trips\":10}]'::jsonb, '{}')" 2>&1 | grep -c self_report_disabled)" 1
echo "recovery: pass=$pass fail=$fail"; tail -2 /tmp/combopg/fwd_proof.txt
