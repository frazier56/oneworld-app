set -e
P="psql -h /tmp/pgp3 -p 55433 -v ON_ERROR_STOP=0 -X -q"
$P -d postgres -c "drop database if exists fx" -c "create database fx"
$P -d fx -f /tmp/payfix3/fixture.sql >/dev/null 2>/tmp/pgp3/fx.err
$P -d fx -f /tmp/payfix3/test.sql 2>&1 | grep -v '^$' | grep -v 'NOTICE'
