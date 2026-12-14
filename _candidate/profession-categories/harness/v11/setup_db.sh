#!/bin/bash
P="psql -h 127.0.0.1 -p ${PGPORT:-55489} -U postgres -v ON_ERROR_STOP=1 -q"; W=/tmp/p11/w; B=/tmp/p11
# t10 = v10 server, t11 = v10 + v11 server, t10v9 = v9 server (no title column), t10l = legacy (no marker columns)
for d in t10 t11 t10v9 t10l; do $P -d postgres -c "drop database if exists $d" -c "create database $d"; $P -d $d -f $B/stub.sql; $P -d $d -f $B/migration_profession_categories.sql; done
for d in t10 t11 t10v9; do $P -d $d -f $B/migration_profession_categories_v8_server_marker.sql; $P -d $d -f $B/migration_profession_categories_v9_manual_intent.sql; done
for d in t10 t11; do $P -d $d -f $B/migration_profession_categories_v10_server_owned.sql; done
$P -d t11 -f $W/migration_profession_categories_v11_other_is_manual.sql
echo setup-ok
