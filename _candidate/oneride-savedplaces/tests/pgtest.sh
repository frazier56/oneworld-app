set -e
P="psql -h /tmp/sph3_pg -p 55437 -U postgres -X -q -v ON_ERROR_STOP=1 -t -A"
$P -d postgres -c "drop database if exists spt" -c "create database spt"
P="$P -d spt"
$P <<'S'
create role anon nologin; create role authenticated nologin; create role public_dummy nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
S
SQL=/tmp/sph3/_candidate/oneride-savedplaces/sql
$P -f $SQL/20261218_oneride_saved_places.sql
A=11111111-1111-4111-8111-111111111111; B=22222222-2222-4222-8222-222222222222
as_user(){ $P -c "set role authenticated; select set_config('request.jwt.claim.sub','$1',false); $2"; }
as_user $A "insert into ride_saved_places(kind,label,lat,lng,country,cs) values ('home','Laureles, Medellin',6.2,-75.6,'CO','place'),('place','Parque Lleras',6.2,-75.56,'CO','place')" 
as_user $B "insert into ride_saved_places(kind,label) values ('home','Calle 10 Bogota')"
echo "owner isolation A sees: $(as_user $A 'select count(*) from ride_saved_places' | tail -1)  B sees: $(as_user $B 'select count(*) from ride_saved_places' | tail -1)"
echo "dup home rejected: $(as_user $A "insert into ride_saved_places(kind,label) values ('home','Another home')" 2>&1 | grep -c 'duplicate key' || true)"
echo "rows before rollback: $($P -c 'select count(*) from ride_saved_places')"
$P -f $SQL/20261218_oneride_saved_places_rollback.sql
echo "rows after rollback (superuser): $($P -c 'select count(*) from ride_saved_places')"
echo "policies after rollback: $($P -c "select string_agg(policyname,',' order by policyname) from pg_policies where tablename='ride_saved_places'")"
echo "authenticated read after rollback: $(as_user $A 'select count(*) from ride_saved_places' 2>&1 | tail -1)"
echo "authenticated write after rollback: $(as_user $A "insert into ride_saved_places(kind,label) values ('place','Late write')" 2>&1 | tail -1)"
echo "rollback twice ok: $($P -f $SQL/20261218_oneride_saved_places_rollback.sql 2>&1 | wc -l) lines out"
$P -f $SQL/20261218_oneride_saved_places.sql
echo "rows after reapply: $($P -c 'select count(*) from ride_saved_places')"
echo "policies after reapply: $($P -c "select string_agg(policyname,',' order by policyname) from pg_policies where tablename='ride_saved_places'")"
echo "A sees after reapply: $(as_user $A 'select count(*) from ride_saved_places' | tail -1)  B sees: $(as_user $B 'select count(*) from ride_saved_places' | tail -1)"
as_user $A "insert into ride_saved_places(kind,label) values ('place','Post reapply write')" ; echo "write after reapply ok"
echo "anon read: $(psql -h /tmp/sph3_pg -p 55437 -U postgres -d spt -X -q -t -A -c 'set role anon; select count(*) from ride_saved_places' 2>&1 | tail -1)"
echo "table not-exist rollback is a no-op: $($P -c 'drop table ride_saved_places' -f $SQL/20261218_oneride_saved_places_rollback.sql 2>&1 | wc -l) lines"
