#!/bin/bash
# Re-derive the start-PIN client on ANY current production main (it can move: other candidates edit the index and the manifest too).
# Usage: rebase_onto_main.sh <tree-of-current-main> <new-build-id>
# The tree must contain index-WguBc3sX.js, app-version.json and the RideDetail chunk the index imports (a full production clone or a sparse one).
# It makes a NEW content-hashed RideDetail chunk (the old one stays), repoints the index, sets u2 + app-version.json to <new-build-id>, then runs the checker.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
T="$1"; B="$2"
[ -n "$T" ] && [ -n "$B" ] || { echo "usage: $0 <tree> <new-build-id>"; exit 2; }
python3 "$HERE/apply_client_startpin1.py" "$T" "$B"
node --check "$T/index-WguBc3sX.js"
"$HERE/check-build-id.sh" "$T"
