#!/bin/bash
# Usage: check-build-id.sh <tree>   -> exit 0 only if the index updater id u2 equals app-version.json buildId, and the index points at a RideDetail chunk that exists.
T="${1:-.}"
U=$(grep -o 'u2="[^"]*"' "$T/index-WguBc3sX.js" | head -1 | sed 's/u2="//;s/"//')
V=$(python3 -c "import json,sys;print(json.load(open('$T/app-version.json'))['buildId'])")
R=$(grep -o 'import("\./RideDetail-[A-Za-z0-9_-]*\.js")' "$T/index-WguBc3sX.js" | head -1 | sed 's/import("\.\///;s/")//')
echo "u2=$U manifest=$V ridedetail=$R"
[ -n "$U" ] && [ "$U" = "$V" ] && [ -f "$T/$R" ] && echo OK && exit 0
echo MISMATCH; exit 1
