#!/bin/sh
# Rebuild the MYCAR3 chunks from the MYCAR1 inputs in git history + the MYCAR2 index. Run from anywhere; writes into the repo root.
set -e
R=${1:-/tmp/mycar3}; W=$(mktemp -d); cd "$R"
git show 4a3ea15cd:Vehicle-Bx9-7jZu.js > $W/Vehicle-Bx9-7jZu.js
git show 4a3ea15cd:AdminScreen-DPEAnC_f.js > $W/AdminScreen-DPEAnC_f.js
git show 88704e746:index-WguBc3sX.js > $W/index-WguBc3sX.js
git show 88704e746:app-version.json > $W/app-version.json
ln -s "$R/_candidate" $W/_candidate
N=$(cd $W && python3 _candidate/oneride-mycar2-20261218/apply_mycar3.py)
for f in $N index-WguBc3sX.js app-version.json; do cp $W/$f "$R"/; done
echo $N
