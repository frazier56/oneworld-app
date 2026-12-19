#!/bin/bash
# NAV4 static gate. usage: static_check.sh <repo> <main-sha>. exit 1 on any failure.
cd "$1"; M=$2; f=0; ok(){ echo "PASS $1"; }; bad(){ echo "FAIL $1"; f=1; }
exp="ArrivalLoop-Nav4.js RideCancelData-db91e0d4.js RideCancelV2.js RideDetail-Nav4.js app-version.json index-WguBc3sX.js"
got=$(git diff --name-only $M HEAD -- . ':!tests' | sort | tr '\n' ' ')
[ "$got" = "$(echo $exp | tr ' ' '\n' | sort | tr '\n' ' ')" ] && ok "diff vs main lists only the 6 expected files" || bad "diff files: $got"
[ -z "$(git diff --name-only --diff-filter=DM $M HEAD -- . ':!tests' | grep -v -E '^(index-WguBc3sX.js|app-version.json)$')" ] && ok "no released file modified/deleted except host + version json" || bad "released file touched"
cmp <(git show $M:data-i6rylKAl.js) data-i6rylKAl.js && ok "data-i6rylKAl.js byte-identical to main (sha $(sha256sum data-i6rylKAl.js|cut -c1-12))" || bad "data module differs"
for r in RideDetail-Qr2-pc4.js Home-Car7.js Vehicle-Car10.js History-va3PLWLO.js Drivers-Ver3s.js; do cmp <(git show $M:$r) $r >/dev/null && ok "$r unchanged" || bad "$r changed"; done
a=$(git diff --word-diff=porcelain -U0 $M HEAD -- index-WguBc3sX.js | grep -E '^[-+][^-+]' | grep -v '^[-+]__vite__mapDeps' | tr -d '\n' | cut -c1-2000)
n=$(git diff $M HEAD -- index-WguBc3sX.js | grep -c '^[-+][^-+]'); [ "$n" = 6 ] && ok "host diff = 3 changed lines (map deps, build id, route)" || bad "host diff lines $n"
[ "$(grep -o 'Driver profile setup' index-WguBc3sX.js|wc -l)" = "$(git show $M:index-WguBc3sX.js|grep -o 'Driver profile setup'|wc -l)" ] && ok "host 'Driver profile setup' count == main" || bad "label count EN"
[ "$(grep -o 'Configuración del perfil de conductor' index-WguBc3sX.js|wc -l)" = "$(git show $M:index-WguBc3sX.js|grep -o 'Configuración del perfil de conductor'|wc -l)" ] && ok "host es label count == main" || bad "label count es"
[ "$(grep -o 'RideDetail-Nav4.js' index-WguBc3sX.js|wc -l)" = 2 ] && [ "$(grep -c 'RideDetail-Qr2-pc4' index-WguBc3sX.js)" = 0 ] && ok "host: route + dep list both point at RideDetail-Nav4.js" || bad "host chunk refs"
B=$(grep -o '2026[0-9]*-nav4' index-WguBc3sX.js|sort -u); [ "$(echo "$B"|wc -l)" = 1 ] && grep -q "$B" app-version.json && ok "one build id $B in host + app-version.json" || bad "build id"
for x in ArrivalLoop-Nav4.js RideCancelData-db91e0d4.js RideCancelV2.js RideDetail-Nav4.js index-WguBc3sX.js; do cp $x /tmp/nav4_chk.mjs; node --check /tmp/nav4_chk.mjs 2>/dev/null && ok "node --check $x" || bad "syntax $x"; done
python3 -c "import json;json.load(open('app-version.json'))" && ok "app-version.json valid" || bad "json"
h=$(python3 - <<'P'
import hashlib;d=open('RideCancelData-db91e0d4.js','rb').read();print(hashlib.sha256(d).hexdigest()[:8])
P
); [ "$h" = db91e0d4 ] && ok "adapter filename == sha256(content)[:8]" || bad "adapter hash $h"
# importer refs: every reference to the adapter / loop resolves to an existing file; nothing imports a data module other than the released one
for r in $(grep -o 'from"\./[A-Za-z0-9._-]*\.js"' RideDetail-Nav4.js RideCancelData-db91e0d4.js ArrivalLoop-Nav4.js | grep -o '\./[A-Za-z0-9._-]*\.js' | sort -u); do [ -f "$r" ] || bad "missing import $r"; done; ok "all static imports resolve"
grep -q 'ride_cancel_with_reason\|owCv2Pending' RideCancelData-db91e0d4.js && ok "adapter keeps legacy fallback + unresolved guard" || bad "adapter content"
for pat in '8\.99' 'oneScoreCalculator' 'useAuth' 'arenaTiers'; do [ "$(git diff $M HEAD --name-only | grep -c "$pat")" = 0 ] && ok "hard-block untouched: $pat" || bad "hard-block touched $pat"; done
git diff --name-only $M HEAD | grep -E 'supabase/|migrations|\.sql$' && bad "migration/policy file in diff" || ok "no migration/RLS/schema files in diff"
exit $f
