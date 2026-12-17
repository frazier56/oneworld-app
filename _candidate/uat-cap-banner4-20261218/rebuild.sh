#!/bin/bash
# Reset the touched files to main ca43d76b and re-apply the uatcap4 patch (idempotent). Run from the repo root.
set -e
git checkout ca43d76b -- index-WguBc3sX.js app-version.json
git ls-files --others --exclude-standard | grep -E '^(clock|UatPortal|UatBar)-[A-Za-z0-9_-]+\.js$' | xargs -r rm -f
python3 _candidate/uat-cap-banner4-20261218/apply_uatcap4.py . "${1:-20261218113000-uatcap4}"
python3 _candidate/uat-cap-banner4-20261218/check_build_id.py .
