#!/bin/bash
P="psql -h 127.0.0.1 -p ${PGPORT:-55489} -U postgres -v ON_ERROR_STOP=1 -q"; W=/tmp/p10/w; B=/tmp/p10
for d in t10 t10v9 t10l; do $P -d postgres -c "drop database if exists $d" -c "create database $d"; $P -d $d -f $B/stub.sql; $P -d $d -f $B/migration_profession_categories.sql; done
for d in t10 t10v9; do $P -d $d -f $B/migration_profession_categories_v8_server_marker.sql; $P -d $d -f $B/migration_profession_categories_v9_manual_intent.sql; done
$P -d t10 -f $W/migration_profession_categories_v10_server_owned.sql
echo setup-ok
