#!/usr/bin/env python3
"""Commission7 client patch on top of the commission6 chunk set. Usage: apply_client_commission7.py <dir> <build_id>
<dir> holds index-WguBc3sX.js, app-version.json and the commission6 chunks (data-hjNRJL0y, RideDetail-MtT6DUof, History-OYipZ6Df and the importers of data).
Class fixed (Max HOLD on commission6, relay line 36428; quality-gate class 2): a FAILED read must never be rendered as data that is ABSENT, and must never produce a money claim.
 (1) data module U (cancellation + refund detail): errors are no longer dropped and each read is time-boxed to 10 seconds (postgrest-js retries a failing read for about a minute); the result carries cancellation_failed / refunds_failed.
 (2) data module owMoney (the role money projection that removes the money columns and puts back only the caller's own): a failed projection (rpc error that is not 'function missing',
     a failed compat read, a missing row) marks the row money_failed=true instead of leaving it silently without money.
 (3) RideDetail: while the detail is still LOADING a cancelled ride shows a neutral placeholder (no refund claim; postgrest-js retries a 503 for several seconds, during which the old code printed 'OneRide owes you this money back'); a thrown detail read becomes an explicit failed state; the payment/refund card shows 'unavailable, try again' (EN/es-CO, retry) instead of 'You get back all' when the cancellation
     read failed or the money read failed; the cancel summary shows 'refund status unavailable' when the refund list failed; the report-a-problem form is replaced by an unavailable note when the refund list failed.
 (4) History: a cancelled paid Wompi ride whose money read failed shows 'Refund status unavailable' instead of plain 'Cancelled'.
Every replacement must match exactly once. Names are re-hashed and the importer closure is renamed; index + manifest get the SAME new build id."""
import sys, re, os, hashlib, base64, json
d, bid = sys.argv[1], sys.argv[2]
idx = os.path.join(d, 'index-WguBc3sX.js')
S = open(idx, encoding='utf-8').read()
DATA, DET, HIST = 'data-hjNRJL0y.js', 'RideDetail-MtT6DUof.js', 'History-OYipZ6Df.js'
rd = lambda f: open(os.path.join(d, f), encoding='utf-8').read()
def sub(t, a, b, n=1):
    assert t.count(a) == n, (a[:100], t.count(a))
    return t.replace(a, b)
def hname(prefix, content):
    h = base64.urlsafe_b64encode(hashlib.sha256(content.encode()).digest()).decode()[:8].replace('-', 'x').replace('_', 'y')
    return f'{prefix}-{h}.js'
new = {}
# ---- data ----
dat = rd(DATA)
dat = sub(dat, 'async function U(e){const[{data:r},{data:t}]=await Promise.all([o.from("ride_cancellations")', 'const OWT=p=>Promise.race([Promise.resolve(p),new Promise(r=>setTimeout(()=>r({data:null,error:{code:"timeout",message:"timeout"}}),1e4))]);async function U(e){const[{data:r,error:owE1},{data:t,error:owE2}]=await Promise.all([OWT(o.from("ride_cancellations")')
dat = sub(dat, '.eq("ride_id",e).maybeSingle(),o.from("ride_refund_requests")', '.eq("ride_id",e).maybeSingle()),OWT(o.from("ride_refund_requests")')
dat = sub(dat, '.order("created_at",{ascending:!1})]),a=r', '.order("created_at",{ascending:!1}))]),a=r')
dat = sub(dat, ',a=r;return{cancellation:a?{', ',a=r,owCF=!!owE1,owRF=!!owE2;return{cancellation_failed:owCF,refunds_failed:owRF,cancellation:a?{')
# owMoney: a failed money projection is a failed state, not an absent one
dat = sub(dat, 'const z=mm.get(x.id);if(z)for(const k in z)if(k!=="id")x[k]=z[k]}return}', 'const z=mm.get(x.id);if(z){for(const k in z)if(k!=="id")x[k]=z[k]}else x.money_failed=!0}return}if(!er){for(const x of mine)x.money_failed=!0;return}if(er&&!(er.code==="PGRST202"||er.code==="42883"||/Could not find the function|does not exist/.test(String(er.message||"")))){for(const x of mine)x.money_failed=!0;return}')
dat = sub(dat, 'const{data:dd}=await o.from("ride_requests").select(OWM_COLS).in("id",mine.map(x=>x.id));const zz=new Map((dd||[]).map(z=>[z.id,z]));for(const x of mine){const z=zz.get(x.id);if(!z)continue;', 'const{data:dd,error:owCe}=await o.from("ride_requests").select(OWM_COLS).in("id",mine.map(x=>x.id));if(owCe||!Array.isArray(dd)){for(const x of mine)x.money_failed=!0;return}const zz=new Map(dd.map(z=>[z.id,z]));for(const x of mine){const z=zz.get(x.id);if(!z){x.money_failed=!0;continue}')
new[DATA] = dat
# ---- ride detail ----
det = rd(DET)
det = sub(det, 'y(await Re(e).catch(()=>null))', 'y(await Promise.race([Re(e),new Promise((OWr,OWj)=>setTimeout(()=>OWj(new Error("timeout")),12e3))]).catch(()=>({cancellation:null,refunds:[],cancellation_failed:!0,refunds_failed:!0})))')
det = sub(det, 'cancelled:!!(f!=null&&f.cancellation),picked:S', 'cancelled:!!(f!=null&&f.cancellation),cancelFailed:!!(f!=null&&f.cancellation_failed),cancelLoading:f==null,onRetry:()=>void p(),picked:S')
det = sub(det, 'function pt({ride:e,isRider:o,other:i,money:r,lang:s,busy:d,onPaid:b,cancelled:l,picked:w,onClearPick:h,onPayCard:N}){', 'function pt({ride:e,isRider:o,other:i,money:r,lang:s,busy:d,onPaid:b,cancelled:l,cancelFailed:OWcf,cancelLoading:OWcl,onRetry:OWrt,picked:w,onClearPick:h,onPayCard:N}){')
det = sub(det, ';if(e.payment_rail==="direct"&&e.payment_status!=="paid")return e.status==="cancelled"', ';if(e.status==="cancelled"&&OWcl&&!e.money_failed)return a.jsx("section",{"data-ow":"ride-money-loading","aria-busy":"true",className:"card ow-shimmer mt-3 h-[72px]"});if(e.money_failed||e.status==="cancelled"&&OWcf)return a.jsxs("section",{"data-ow":"ride-money-unavailable",role:"status",className:"card mt-3 space-y-2 !p-4",children:[a.jsx("p",{className:"text-[14px] font-bold",children:e.status==="cancelled"?t(s,"Refund details are unavailable right now.","Los detalles del reembolso no están disponibles ahora."):t(s,"Amounts are unavailable right now.","Los montos no están disponibles ahora.")}),a.jsx("button",{type:"button",className:"ow-tap ow-edge min-h-[44px] w-full rounded-xl border text-[14px] font-bold",onClick:()=>{OWrt&&OWrt()},children:t(s,"Try again","Intentar de nuevo")})]});if(e.payment_rail==="direct"&&e.payment_status!=="paid")return e.status==="cancelled"')
det = sub(det, 'function at({c:e,refunds:o,isRider:i,meId:r,lang:s,money:d}){', 'function at({c:e,refunds:o,isRider:i,meId:r,lang:s,money:d,refundsFailed:OWrf}){')
det = sub(det, 'let h=null;if(l){const v=l.refunded_amount', 'let h=null;if(OWrf&&!l)h=t(s,"Refund status is unavailable right now.","El estado del reembolso no está disponible ahora.");if(l){const v=l.refunded_amount')
det = sub(det, 'a.jsx(at,{c:f.cancellation,refunds:f.refunds,isRider:g,meId:i??null,lang:o,money:A})', 'a.jsx(at,{c:f.cancellation,refunds:f.refunds,isRider:g,meId:i??null,lang:o,money:A,refundsFailed:!!f.refunds_failed})')
det = sub(det, 'a.jsx(rt,{rideId:n.id,', '((f==null||f.refunds_failed)?(f==null?null:a.jsx("p",{role:"status","data-ow":"ride-report-unavailable",className:"mt-3 text-[13px] font-bold opacity-70",children:t(o,"Report status is unavailable right now. Try again in a moment.","El estado del reporte no está disponible ahora. Intente de nuevo en un momento.")})):a.jsx(rt,{rideId:n.id,')
det = sub(det, '??null}):null,pe=new Date(', '??null})):null,pe=new Date(')
new[DET] = det
# ---- history ----
h = rd(HIST)
h = sub(h, 'c?s(a,"Refund due","Reembolso pendiente"):e.status==="cancelled"?s(a,"Cancelled","Cancelado")', 'c?s(a,"Refund due","Reembolso pendiente"):e.status==="cancelled"&&e.payment_rail==="wompi"&&d&&e.money_failed?s(a,"Refund status unavailable","Estado del reembolso no disponible"):e.status==="cancelled"?s(a,"Cancelled","Cancelado")')
h = sub(h, 'u=!c&&(e.status==="cancelled"||', 'u=!c&&!(e.status==="cancelled"&&e.payment_rail==="wompi"&&d&&e.money_failed)&&(e.status==="cancelled"||')
h = sub(h, 'i=c?"ow-edge border":', 'i=c||e.status==="cancelled"&&e.payment_rail==="wompi"&&d&&e.money_failed?"ow-edge border":')
new[HIST] = h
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
open(mp, 'w').write(json.dumps({'buildId': bid, 'builtAt': '2026-12-18T12:00:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', S) == [bid] and json.load(open(mp))['buildId'] == bid
print(json.dumps({'renames': renames}))
