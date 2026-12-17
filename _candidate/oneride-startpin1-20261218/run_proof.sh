#!/bin/bash
# Usage: run_proof.sh <psql-args e.g. "-h /tmp/pgpin -p 5498 -U postgres"> ; builds a scratch DB, applies the LIVE ride_start, checks its md5,
# applies the migration, runs the proof (everything inside rolled-back blocks), then the rollback and re-checks md5.
set -e
P="$1"; D="$(cd "$(dirname "$0")" && pwd)"
psql $P -d postgres -qc "drop database if exists pinproof" -c "create database pinproof"
Q="psql $P -d pinproof -v ON_ERROR_STOP=1 -q"
$Q -f $D/scratch_stubs.sql
$Q -f $D/scratch_live_ride_start.sql
echo "live md5 (want 30278e0557efe99dea7601d10e4233be): $($Q -Atc "select md5(prosrc) from pg_proc where proname='ride_start'")"
$Q -f $D/20261218150000_oneride_start_pin.sql
$Q -f $D/PROOF_start_pin_rolled_back.sql 2>&1 | grep -E 'PROOF_RESULT|ERROR' || true
$Q -f $D/ROLLBACK_start_pin.sql
echo "after rollback md5 (want 30278e0557efe99dea7601d10e4233be): $($Q -Atc "select md5(prosrc) from pg_proc where proname='ride_start'")"
echo "pin objects left after rollback (want 0): $($Q -Atc "select count(*) from pg_proc where proname like '%start_pin%' union all select count(*) from pg_class where relname='ride_start_pins'" | tr '\n' ' ')"
