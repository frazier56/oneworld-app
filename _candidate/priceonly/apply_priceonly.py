#!/usr/bin/env python3
"""PRICEONLY: the PRICING2 fare engine (Max-approved scope: raise-only COP floor, verified-coordinate airport fee, no quote on non-finite routes,
USD unchanged) applied to the RELEASED Request chunk (Request-pxkA_5r0.js). No location, pin, retry or saved-places changes.
Derives the 12 insertions from the Loc1->Pricing2 chunk diff (insert-only) and re-anchors them in the released chunk by exact surrounding text.
Inputs (not shipped): Request-Loc1.js and Request-Pricing2.js from candidate/oneride-pricing2-20261218 (c7963d8b parent chain: e2f9d816 / PRICING2 09f8f2cf lineage)."""
import difflib,json,subprocess,sys
BUILD="20261218610000-priceonly"; OLD="20261218570000-mycarpick6"
def die(m): sys.exit(m)
loc=open('/tmp/pr5s/Request-Loc1.js',encoding='utf8').read(); p2=open('/tmp/pr5s/Request-Pricing2.js',encoding='utf8').read()
rel=subprocess.check_output(['git','show','ec7d44ec:Request-pxkA_5r0.js']).decode('utf8')
ops=[o for o in difflib.SequenceMatcher(None,loc,p2,autojunk=False).get_opcodes() if o[0]!='equal']
assert all(o[0]=='insert' for o in ops) and len(ops)==12,[o[0] for o in ops]
out=rel; applied=0
# apply back to front on the released text so earlier offsets stay valid
pos=[]
for t,i1,i2,j1,j2 in ops:
    before=loc[i1-60:i1]; after=loc[i1:i1+60]
    if after.startswith('const OWASn=()=>'):
        # engine block: the Loc1 import line before it differs from the released one; anchor on the line start only
        if rel.count('const OWASn=()=>')!=1: die("OWASn anchor")
        pos.append((rel.index('const OWASn=()=>'),p2[j1:j2])); continue
    key=before+after
    c=rel.count(key)
    if c!=1: die("anchor not unique in released chunk (%d): %r"%(c,key))
    pos.append((rel.index(key)+len(before),p2[j1:j2]))
for at,ins in sorted(pos,reverse=True):
    out=out[:at]+ins+out[at:]
# the released chunk must still import the same SavedPlaces file as before (no location chunks)
if 'Loc1' in out or 'Pricing2' in out: die("location lineage leaked")
open('Request-PriceOnly.js','w',encoding='utf8').write(out)
h=subprocess.check_output(['git','show','ec7d44ec:index-WguBc3sX.js']).decode('utf8')
if h.count('Request-pxkA_5r0.js')!=2: die("host refs")
h=h.replace('Request-pxkA_5r0.js','Request-PriceOnly.js')
n=h.count(OLD); h=h.replace(OLD,BUILD)
open('index-WguBc3sX.js','w',encoding='utf8').write(h)
a=json.loads(subprocess.check_output(['git','show','ec7d44ec:app-version.json'])); a['buildId']=BUILD; a['builtAt']="2026-12-19T12:00:00.000Z"
open('app-version.json','w').write(json.dumps(a,separators=(',',':'))+"\n")
print("ok host u2 stamps replaced:",n)
