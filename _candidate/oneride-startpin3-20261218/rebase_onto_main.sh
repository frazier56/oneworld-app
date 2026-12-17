#!/bin/bash
# Re-derive the start-PIN v2 client on ANY current production main. Usage: rebase_onto_main.sh <tree-of-current-main> <new-build-id>
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
T="$1"; B="$2"
[ -n "$T" ] && [ -n "$B" ] || { echo "usage: $0 <tree> <new-build-id>"; exit 2; }
python3 "$HERE/apply_client_startpin3.py" "$T" "$B"
node --check "$T/index-WguBc3sX.js"
"$HERE/check-build-id.sh" "$T"
