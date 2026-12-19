set -e
cd /home/claude/web7/sql; S=/home/claude/web7/main/tests/pickdriver6/sql
cp -r . /tmp/w7sql 2>/dev/null || true
su postgres -c "dropdb --if-exists w7p; createdb w7p"
P="su postgres -c"
run(){ su postgres -c "psql -X -q -d w7p -v ON_ERROR_STOP=0 -f $1" 2>&1; }
for f in /home/claude/web7/sql/pick_driver_map_v5_test_stub.sql /home/claude/web7/sql/20261219_oneride_pick_driver_map_v5.sql $S/20261219_oneride_pick_driver_map_v6.sql /home/claude/web7/sql/v7.sql /home/claude/web7/sql/pick_driver_map_v5_tests_head.sql $S/pick_driver_map_v6_tests_head.sql; do run $f | grep -i "error" | head -3; done
cat $S/pick_driver_map_v6_tests.sql /home/claude/web7/sql/v7_tests.sql > /tmp/w7_all_tests.sql
chmod 644 /tmp/w7_all_tests.sql
su postgres -c "psql -X -q -d w7p -f /tmp/w7_all_tests.sql" 2>&1 | grep -v "^$" | grep -E "V7-|pass|fail|ERROR" | head -40
