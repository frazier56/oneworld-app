#!/usr/bin/env python3
"""Commission6 client patch on top of the commission5 chunk set. Usage: apply_client_commission6.py <dir> <build_id>
<dir> holds index-WguBc3sX.js, app-version.json and the commission5 chunks (data-25hxw4eG, History-WKljJFty, Home-vJ1lJxkp and the importers of data).
Fixes (Max supplement on commission5, relay line 36377):
 (a) RIDER history/refund: the badge no longer reads payout_failure_message (a driver/payout field that the role projection correctly strips for riders).
     It reads a rider-safe boolean refund_due, produced by the data module from BOTH read paths: the scoped rpc (server adds refund_due) and the pre-migration compat path
     (client derives it from payout_failure_message BEFORE stripping that field).
 (b) DRIVER history card + Home list: the amount shown for a driver row is driver_amount (what the driver receives), never the rider price fields.
Every replacement must match exactly once. Names are re-hashed and the importer closure is renamed; index + manifest get the SAME new build id."""
import sys, re, os, hashlib, base64, json
d, bid = sys.argv[1], sys.argv[2]
idx = os.path.join(d, 'index-WguBc3sX.js')
S = open(idx, encoding='utf-8').read()
DATA, HIST, HOME = 'data-25hxw4eG.js', 'History-WKljJFty.js', 'Home-vJ1lJxkp.js'
rd = lambda f: open(os.path.join(d, f), encoding='utf-8').read()
def sub(t, a, b, n=1):
    assert t.count(a) == n, (a[:90], t.count(a))
    return t.replace(a, b)
def hname(prefix, content):
    h = base64.urlsafe_b64encode(hashlib.sha256(content.encode()).digest()).decode()[:8].replace('-', 'x').replace('_', 'y')
    return f'{prefix}-{h}.js'
new = {}
dat = rd(DATA)
dat = sub(dat, 'for(const k of keep)x[k]=z[k];', 'for(const k of keep)x[k]=z[k];if(asR)x.refund_due=z.payout_failure_message==="refund_due_ride_cancelled";')
new[DATA] = dat
h = rd(HIST)
h = sub(h, 'd&&e.payout_failure_message==="refund_due_ride_cancelled"', 'd&&e.refund_due===true')
h = sub(h, 'm=n.paid_amount??n.agreed_amount??n.offer_amount', 'm=o==="driver"?n.driver_amount??n.agreed_amount:n.paid_amount??n.agreed_amount??n.offer_amount')
new[HIST] = h
hm = rd(HOME)
hm = sub(hm, 'c=t.agreed_amount??t.offer_amount', 'c=t.driver_amount??t.agreed_amount??t.offer_amount')
new[HOME] = hm
affected = set(new)
files = [f for f in os.listdir(d) if f.endswith('.js') and not f.startswith('index-')]
body = {f: new[f] for f in new}
changed = True
while changed:
    changed = False
    for f in files:
        if f in affected: continue
        c = rd(f)
        if any(a in c for a in affected):
            affected.add(f); body[f] = c; changed = True
renames = {f: f for f in affected}
for _ in range(10):
    out, nn = {}, {}
    for f in affected:
        c = body[f]
        for a0, b0 in renames.items(): c = c.replace(a0, b0)
        out[f] = c; nn[f] = hname(f.split('-')[0], c)
    if nn == renames: break
    renames = nn
else:
    raise SystemExit('rename fixpoint did not settle')
for f in affected:
    open(os.path.join(d, renames[f]), 'w', encoding='utf-8', newline='').write(out[f])
for a0, b0 in renames.items():
    S = sub(S, a0, b0, S.count(a0))
mm = re.findall(r'u2="([0-9a-z-]+)"', S); assert len(mm) == 1, mm
S = S.replace(f'u2="{mm[0]}"', f'u2="{bid}"')
open(idx, 'w', encoding='utf-8', newline='').write(S)
mp = os.path.join(d, 'app-version.json')
open(mp, 'w').write(json.dumps({'buildId': bid, 'builtAt': '2026-12-18T11:00:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', S) == [bid] and json.load(open(mp))['buildId'] == bid
print(json.dumps({'renames': renames}))
