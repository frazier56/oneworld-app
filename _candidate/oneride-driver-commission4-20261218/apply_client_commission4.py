#!/usr/bin/env python3
"""Commission4 client patch. Usage: apply_client_commission3.py <dir> <build_id>
<dir> holds index-WguBc3sX.js, app-version.json and the RideDetail chunk the index points at (integrated2: RideDetail-ODBcZFYc.js).
Driver open offer: the payout comes ONLY from the server (rpc oneride_open_offer_payout, caller-scoped). No percentage, no rider amount, no range.
Adds one non-numeric progress line (singular-safe EN/ES). Every replacement must match exactly once. Writes a new content-hashed chunk, repoints index, sets index+manifest build id to the same value."""
import sys, re, os, hashlib, base64, json
d, bid = sys.argv[1], sys.argv[2]
idx = os.path.join(d, 'index-WguBc3sX.js')
s = open(idx, encoding='utf-8').read()
names = sorted(set(re.findall(r'RideDetail-[A-Za-z0-9_-]{8}\.js', s)))
assert len(names) == 1, names
old = names[0]
c = open(os.path.join(d, old), encoding='utf-8').read()
def sub(t, a, b):
    assert t.count(a) == 1, (a[:70], t.count(a))
    return t.replace(a, b)
a0 = '[P,T]=m.useState("");m.useEffect(()=>{const q=B!=null?null:C;q!=null&&!P&&T(String(q))},[C,B]);'
hook = ('const [OPY,SOPY]=m.useState(null),[FR,SFR]=m.useState(null);'
        'm.useEffect(()=>{let x=!0;if(d&&e.price_mode==="offer"&&["sent","declined"].includes(o.state)){'
        'OWS.rpc("oneride_open_offer_payout",{p_ride:e.id}).then(({data:q})=>{x&&q!=null&&Number.isFinite(Number(q))&&SOPY(Number(q))}).catch(()=>{});'
        'OWS.rpc("oneride_my_fee_rate").then(({data:q})=>{x&&q&&typeof q.discounted=="boolean"&&SFR(q)}).catch(()=>{})}'
        'return()=>{x=!1}},[e.id,e.price_mode,o.state,d]);'
        'const TT=FR?(FR.discounted?t(r,"Higher payout unlocked this month.","Pago mayor desbloqueado este mes."):'
        '(Number(FR.rides_to_discount)===1?t(r,"1 ride to a higher payout this month.","Falta 1 viaje para un pago mayor este mes."):'
        'c(r,"{0} rides to a higher payout this month.","Faltan {0} viajes para un pago mayor este mes.",[String(FR.rides_to_discount)]))):null;')
c = sub(c, a0, a0 + hook)
c = sub(c, 'disabled:s||e.driver_amount==null', 'disabled:s||(e.driver_amount??OPY)==null')
r1 = 'e.driver_amount!=null?c(r,"You receive {0}","Usted recibe {0}",[i(e.driver_amount)]):'
n1 = '(e.driver_amount??OPY)!=null?a.jsxs(a.Fragment,{children:[c(r,"You receive {0}","Usted recibe {0}",[i(e.driver_amount??OPY)]),TT&&a.jsx("span",{className:"block text-[12px] opacity-80",children:TT})]}):'
c = sub(c, r1, n1)
h = base64.urlsafe_b64encode(hashlib.sha256(c.encode()).digest()).decode()[:8].replace('-', 'x').replace('_', 'y')
new = f'RideDetail-{h}.js'
open(os.path.join(d, new), 'w', encoding='utf-8', newline='').write(c)
s = s.replace(old, new)
m = re.findall(r'u2="([0-9a-z-]+)"', s); assert len(m) == 1, m
s = s.replace(f'u2="{m[0]}"', f'u2="{bid}"')
open(idx, 'w', encoding='utf-8', newline='').write(s)
mp = os.path.join(d, 'app-version.json')
open(mp, 'w').write(json.dumps({'buildId': bid, 'builtAt': '2026-12-18T04:30:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', s) == [bid] and json.load(open(mp))['buildId'] == bid
print(new)
