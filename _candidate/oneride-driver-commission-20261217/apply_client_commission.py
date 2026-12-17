#!/usr/bin/env python3
"""Driver-commission client patch. Usage: apply_client_commission.py <repo_dir> <build_id>
Run against the CURRENT production tree at release time (it patches whatever RideDetail chunk the live index points at).
Every replacement must match exactly once or the script stops. Writes a new content-hashed RideDetail chunk, repoints index, sets index+manifest build id to the SAME value."""
import sys, re, os, hashlib, base64, json
d, bid = sys.argv[1], sys.argv[2]
idx = os.path.join(d, 'index-WguBc3sX.js')
s = open(idx, encoding='utf-8').read()
names = sorted(set(re.findall(r'RideDetail-[A-Za-z0-9_-]{8}\.js', s)))
assert len(names) == 1, names
old = names[0]
c = open(os.path.join(d, old), encoding='utf-8').read()
def sub(t, a, b):
    assert t.count(a) == 1, (a, t.count(a))
    return t.replace(a, b)
hook = ('const [FR,SFR]=m.useState(null);m.useEffect(()=>{let x=!0;OWS.rpc("oneride_my_fee_rate").then(({data:q})=>{x&&q&&typeof q.rate=="number"&&SFR(q)}).catch(()=>{});return()=>{x=!1}},[]);'
        'const KP=1-(FR?FR.rate:.2),TT=FR?(FR.rate<.15?c(r,"You keep 90 percent this month.","Este mes usted conserva el 90 %."):'
        'c(r,"You keep 80 percent. After 5 rides this month, 90 percent ({0} to go).","Usted conserva el 80 %. Después de 5 viajes este mes, el 90 % (faltan {0}).",[String(FR.rides_to_discount)])):null;')
c = sub(c, '[P,T]=m.useState("");', '[P,T]=m.useState("");' + hook) if False else c
# the declaration list ends with `[P,T]=m.useState("");` followed by m.useEffect(...); put hooks right after that statement
a = '[P,T]=m.useState("");m.useEffect(()=>{const q=B??C;q!=null&&!P&&T(String(q))},[C,B]);'
c = sub(c, a, a + hook)
r1 = 'c(r,"You receive {0}","Usted recibe {0}",[i(Number((e.offer_amount*.8).toFixed(2)))])'
r2 = 'c(r,"You receive {0}","Usted recibe {0}",[i(Number((p*.8).toFixed(2)))])'
tl = 'a.jsxs(a.Fragment,{children:[%s,TT&&a.jsx("span",{className:"block text-[12px] opacity-80",children:TT})]})'
c = sub(c, r1, tl % r1.replace('e.offer_amount*.8', 'e.offer_amount*KP'))
c = sub(c, r2, tl % r2.replace('p*.8', 'p*KP'))
h = base64.urlsafe_b64encode(hashlib.sha256(c.encode()).digest()).decode()[:8].replace('-', 'x')
new = f'RideDetail-{h}.js'
open(os.path.join(d, new), 'w', encoding='utf-8', newline='').write(c)
s = s.replace(old, new)
m = re.findall(r'u2="([0-9a-z-]+)"', s); assert len(m) == 1, m
s = s.replace(f'u2="{m[0]}"', f'u2="{bid}"')
open(idx, 'w', encoding='utf-8', newline='').write(s)
mp = os.path.join(d, 'app-version.json')
open(mp, 'w').write(json.dumps({'buildId': bid, 'builtAt': '2026-12-17T14:00:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', s) == [bid] and json.load(open(mp))['buildId'] == bid
print(new)
