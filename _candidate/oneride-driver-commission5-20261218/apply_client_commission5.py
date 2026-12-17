#!/usr/bin/env python3
"""Commission5 client patch (Max HOLD commission4 item 2). Usage: apply_client_commission5.py <dir> <build_id>
<dir> holds index-WguBc3sX.js, app-version.json, data-75Bg88dH.js and every chunk the index points at that imports it
(Drivers, History, Home, Request, RideDetail (commission4 version), Vehicle).
What it does: the ride data module no longer SELECTs any money column from ride_requests. Money for MY role comes from ONE rpc ride_money_for_me(uuid[]).
BEFORE the privacy migration exists (rpc missing: PGRST202/42883) it falls back to a direct read of the money columns and then STRIPS every field that is not mine:
a driver row never keeps offer/agreed(unless direct rail)/paid/fee fields, a rider row never keeps driver_amount/payout fields/fee fields. After the migration the fallback is never used.
Renames the data chunk (new content hash) and every importer, repoints the index, sets index + manifest build id to the same value. Every replacement must match exactly once."""
import sys, re, os, hashlib, base64, json
d, bid = sys.argv[1], sys.argv[2]
idx = os.path.join(d, 'index-WguBc3sX.js')
S = open(idx, encoding='utf-8').read()
OLD = 'data-75Bg88dH.js'
dat = open(os.path.join(d, OLD), encoding='utf-8').read()
def sub(t, a, b, n=1):
    assert t.count(a) == n, (a[:80], t.count(a))
    return t.replace(a, b)
def hname(prefix, content):
    h = base64.urlsafe_b64encode(hashlib.sha256(content.encode()).digest()).decode()[:8].replace('-', 'x').replace('_', 'y')
    return f'{prefix}-{h}.js'
# 1 safe column list: the money columns are removed from the SELECT string
m = re.search(r'\bl="(id, rider_id[^"]*)"', dat); assert m
cols = [c.strip() for c in m.group(1).split(',')]
MONEY = ['offer_amount', 'agreed_amount', 'paid_amount', 'driver_amount', 'payout_status', 'payout_failure_message', 'platform_fee', 'fee_rate']
safe = [c for c in cols if c not in MONEY]
assert len(cols) - len(safe) == 6, (len(cols), len(safe))
dat = sub(dat, 'l="' + m.group(1) + '"', 'l="' + ', '.join(safe) + '"')
# 2 the money layer (rows are enriched before the existing mapper f() turns strings into numbers)
helper = ('const OWM_ALL=' + json.dumps(MONEY, separators=(',', ':')) + ',OWM_COLS="id, offer_amount, agreed_amount, paid_amount, driver_amount, payout_status, payout_failure_message";'
 'async function owMoney(r){if(!r||r.error||!r.data)return;const rows=Array.isArray(r.data)?r.data:[r.data];if(!rows.length)return;'
 'let uid=null;try{const{data:s}=await o.auth.getSession();uid=s&&s.session&&s.session.user?s.session.user.id:null}catch(_e){}'
 'for(const x of rows)for(const k of OWM_ALL)delete x[k];'
 'const mine=rows.filter(x=>uid&&(x.rider_id===uid||x.booked_driver_id===uid));if(!mine.length)return;'
 'const{data:m,error:er}=await o.rpc("ride_money_for_me",{p_rides:mine.map(x=>x.id)});'
 'if(!er&&Array.isArray(m)){const mm=new Map(m.map(z=>[z.id,z]));for(const x of mine){const z=mm.get(x.id);if(z)for(const k in z)if(k!=="id")x[k]=z[k]}return}'
 'if(er&&(er.code==="PGRST202"||er.code==="42883"||/Could not find the function|does not exist/.test(String(er.message||"")))){'
 'const{data:dd}=await o.from("ride_requests").select(OWM_COLS).in("id",mine.map(x=>x.id));const zz=new Map((dd||[]).map(z=>[z.id,z]));'
 'for(const x of mine){const z=zz.get(x.id);if(!z)continue;const asR=x.rider_id===uid;'
 'const keep=asR?["offer_amount","agreed_amount","paid_amount"]:["driver_amount","payout_status","payout_failure_message"];for(const k of keep)x[k]=z[k];'
 'if(!asR&&x.payment_rail&&x.payment_rail!=="card"&&x.payment_rail!=="wompi")x.agreed_amount=z.agreed_amount}}}'
 'function owSel(){let c=o.from("ride_requests").select(l);const w={eq:(...a)=>(c=c.eq(...a),w),in:(...a)=>(c=c.in(...a),w),order:(...a)=>(c=c.order(...a),w),limit:(...a)=>(c=c.limit(...a),w),maybeSingle:()=>(c=c.maybeSingle(),w),'
 'then:(res,rej)=>Promise.resolve(c).then(async r=>{await owMoney(r);return r}).then(res,rej)};return w}')
dat = sub(dat, 'o.from("ride_requests").select(l)', 'owSel()', 5)
dat = sub(dat, 'async function P(e){', helper + 'async function P(e){')
# 3 rename data chunk and every importer, repoint the index
newdat = hname('data', dat)
open(os.path.join(d, newdat), 'w', encoding='utf-8', newline='').write(dat)
S = sub(S, OLD, newdat, S.count(OLD))
imps = [f for f in sorted(os.listdir(d)) if f.endswith('.js') and not f.startswith('index-') and f != OLD and f != newdat and OLD in open(os.path.join(d, f), encoding='utf-8').read() and f in S]
extra = [f for f in sorted(os.listdir(d)) if f.endswith('.js') and not f.startswith('index-') and f not in imps and f != OLD and f != newdat and f in S and any(i in open(os.path.join(d, f), encoding='utf-8').read() for i in imps)]
imps = sorted(set(imps + extra))
assert len(imps) >= 5, imps
orig = {f: open(os.path.join(d, f), encoding='utf-8').read().replace(OLD, newdat) for f in imps}
renames = {f: f for f in imps}
for _ in range(8):  # chunks that import a renamed chunk change too: iterate to a fixpoint (the graph is acyclic)
    out, new = {}, {}
    for f in imps:
        c = orig[f]
        for a0, b0 in renames.items():
            c = c.replace(a0, b0)
        out[f] = c; new[f] = hname(f.split('-')[0], c)
    if new == renames: break
    renames = new
else:
    raise SystemExit('rename fixpoint did not settle')
for f in imps:
    os.remove(os.path.join(d, f))
    open(os.path.join(d, renames[f]), 'w', encoding='utf-8', newline='').write(out[f])
for a0, b0 in renames.items():
    S = sub(S, a0, b0, S.count(a0))
mm = re.findall(r'u2="([0-9a-z-]+)"', S); assert len(mm) == 1, mm
S = S.replace(f'u2="{mm[0]}"', f'u2="{bid}"')
open(idx, 'w', encoding='utf-8', newline='').write(S)
mp = os.path.join(d, 'app-version.json')
open(mp, 'w').write(json.dumps({'buildId': bid, 'builtAt': '2026-12-18T10:00:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', S) == [bid] and json.load(open(mp))['buildId'] == bid
print(json.dumps({'data': newdat, 'renames': renames}))
