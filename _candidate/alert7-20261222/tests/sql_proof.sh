#!/bin/bash
# Private local Postgres; the live database is not touched. Usage: sql_proof.sh <empty dir the postgres user can write>
set -e
D=$1; H=$(cd "$(dirname "$0")/.." && pwd); B=/usr/lib/postgresql/16/bin
mkdir -p $D && chown postgres $D
cp $H/sql/alert7.sql $H/sql/alert7_rollback.sql $H/tests/sql_stub.sql $H/tests/sql_tests.sql $D/ && chmod a+r $D/*.sql
su postgres -c "$B/initdb -D $D/d -U postgres >/dev/null && $B/pg_ctl -D $D/d -o '-p 5477 -k $D' -l $D/log -w start >/dev/null"
P="su postgres -c"
$P "psql -h $D -p 5477 -q -v ON_ERROR_STOP=1 -f $D/sql_stub.sql"
snap(){ $P "pg_dump -h $D -p 5477 -s -U postgres postgres" | grep -v 'restrict ' > $D/$1; }
snap before.txt
echo "== rolled back"; sed 's/^commit;$/rollback;/' $D/alert7.sql > $D/rb.sql; chmod a+r $D/rb.sql; $P "psql -h $D -p 5477 -q -v ON_ERROR_STOP=1 -f $D/rb.sql" >/dev/null; snap rb.txt; cmp $D/before.txt $D/rb.txt && echo "PASS rolled-back run leaves the schema identical"
echo "== applied twice"; for i in 1 2; do $P "psql -h $D -p 5477 -q -v ON_ERROR_STOP=1 -f $D/alert7.sql" >/dev/null 2>&1; done; echo "PASS applies, and applies again"
$P "psql -h $D -p 5477 -q -v ON_ERROR_STOP=1 -At -f $D/sql_tests.sql" 2>&1 | sed 's/^psql.*NOTICE:  //'
$P "psql -h $D -p 5477 -q -v ON_ERROR_STOP=1 -f $D/alert7_rollback.sql" >/dev/null; snap after.txt; cmp $D/before.txt $D/after.txt && echo "PASS rollback file restores the schema"
$P "$B/pg_ctl -D $D/d stop -m fast >/dev/null"
