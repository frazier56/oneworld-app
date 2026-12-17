#!/usr/bin/env bash
# Usage: rebase_onto_main.sh <clone> <main-ref> <out-dir> <new-build-id>
# Re-derives commission8's client files on ANY current main, then checks index u2 == manifest. Exit 0 only if both pass.
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
python3 "$D/rebase_onto_main.py" --repo "$1" --ref "$2" --out "$3" --bid "$4"
python3 "$D/check_build_id_dir.py" "$3" "$4"
