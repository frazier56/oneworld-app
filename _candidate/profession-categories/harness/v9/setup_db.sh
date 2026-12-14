#!/bin/bash
# usage: setup_db.sh  (creates t9 t9v8 t9l t9n on the scratch Postgres 16)
P="psql -h 127.0.0.1 -p ${PGPORT:-55489} -U postgres -v ON_ERROR_STOP=1 -q"
CAT=/tmp/p9/_candidate/profession-categories; V8=$CAT/harness/v8; W=/tmp/p9/w
for d in t9 t9v8 t9l t9n; do $P -d postgres -c "drop database if exists $d" -c "create database $d"; done
for d in t9 t9v8 t9l t9n; do $P -d $d -f $V8/sql/stub.sql; done
for d in t9 t9v8 t9l; do $P -d $d -f $CAT/migration_profession_categories.sql; done
$P -d t9v8 -f $CAT/migration_profession_categories_v8_server_marker.sql
for d in t9 t9v8; do $P -d $d -f $W/migration_profession_categories_v9_manual_intent.sql; done
echo setup-ok
