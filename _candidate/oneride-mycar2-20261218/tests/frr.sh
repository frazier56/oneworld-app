B=/usr/lib/postgresql/16/bin; PS="$B/psql -h /tmp -p 55443 -U postgres -q -At"
M=/tmp/mycar3/_candidate/oneride-mycar2-20261218/20261218310000_oneride_mycar_repair
$PS -c "drop database if exists f" -c "create database f template pre"
$B/pg_dump -h /tmp -p 55443 -U postgres -s pre > /tmp/mycar3pg/pre.sql
$PS -d f -v ON_ERROR_STOP=1 -f $M.sql >/dev/null && echo forward ok
$B/pg_dump -h /tmp -p 55443 -U postgres -s f > /tmp/mycar3pg/fwd.sql
$PS -d f -v ON_ERROR_STOP=1 -f $M.rollback.sql >/dev/null && echo rollback ok
$B/pg_dump -h /tmp -p 55443 -U postgres -s f > /tmp/mycar3pg/rb.sql
diff /tmp/mycar3pg/pre.sql /tmp/mycar3pg/rb.sql > /tmp/mycar3pg/rb.diff; echo "rollback vs predecessor diff lines: $(wc -l < /tmp/mycar3pg/rb.diff)"
$PS -d f -v ON_ERROR_STOP=1 -f $M.sql >/dev/null && echo reapply ok
$B/pg_dump -h /tmp -p 55443 -U postgres -s f > /tmp/mycar3pg/re.sql; diff -q fwd.sql re.sql && echo "reapply == forward"
$PS -d f -v ON_ERROR_STOP=1 -f $M.sql >/dev/null && echo idempotent-again ok
