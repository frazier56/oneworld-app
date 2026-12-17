#!/usr/bin/env python3
"""Re-apply the commission8 client edits onto ANY current production main.
Usage: rebase_onto_main.py --repo <clone> --ref <main sha> --out <dir> --bid <new build id>
Writes into <dir>: index-WguBc3sX.js (from REF with renamed chunk refs and u2=<bid>), app-version.json, and the new content-hashed chunks.
Never touches old chunks (they stay for old tabs). The edited chunks (data, History, Home, RideDetail) are stored in ./edited with their ORIGINAL import names.
Everything that imports an edited chunk AND is referenced by the index is renamed (importer closure), like apply_client_commission7.py.
Aborts (exit 2) if main changed any edited chunk since the base (expect_base.json) or if any replacement does not match exactly."""
import argparse, base64, hashlib, json, os, re, subprocess, sys
ap = argparse.ArgumentParser()
ap.add_argument('--repo', required=True); ap.add_argument('--ref', required=True)
ap.add_argument('--out', required=True); ap.add_argument('--bid', required=True)
a = ap.parse_args()
here = os.path.dirname(os.path.abspath(__file__))
g = lambda *x: subprocess.run(['git', '-C', a.repo, *x], capture_output=True, check=True).stdout
blob = lambda f: g('cat-file', 'blob', f'{a.ref}:{f}')
tree = set(g('ls-tree', '--name-only', a.ref).decode().split('\n'))
exp = json.load(open(os.path.join(here, 'expect_base.json')))
edited = {}
for old, sha in exp.items():
    cur = hashlib.sha256(blob(old)).hexdigest()
    if cur != sha:
        print(f'ABORT: {old} changed on main (sha {cur[:12]} != expected {sha[:12]}); re-merge the edit by hand', file=sys.stderr); sys.exit(2)
    edited[old] = open(os.path.join(here, 'edited', old), encoding='utf-8', newline='').read()
S = blob('index-WguBc3sX.js').decode('utf-8')
pat = re.compile(r'[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8,10}\.js')
live = {n for n in pat.findall(S) if n in tree and not n.startswith('index-')}
affected = set(edited); body = dict(edited)
changed = True
while changed:
    changed = False
    for f in sorted(live):
        if f in affected: continue
        c = blob(f).decode('utf-8')
        if any(x in c for x in affected):
            affected.add(f); body[f] = c; changed = True
def hname(prefix, content):
    h = base64.urlsafe_b64encode(hashlib.sha256(content.encode()).digest()).decode()[:8].replace('-', 'x').replace('_', 'y')
    return f'{prefix}-{h}.js'
renames = {f: f for f in affected}
for _ in range(12):
    out, nn = {}, {}
    for f in affected:
        c = body[f]
        for a0, b0 in renames.items(): c = c.replace(a0, b0)
        out[f] = c; nn[f] = hname(f.split('-')[0], c)
    if nn == renames: break
    renames = nn
else:
    print('rename fixpoint did not settle', file=sys.stderr); sys.exit(2)
os.makedirs(a.out, exist_ok=True)
for f in affected:
    open(os.path.join(a.out, renames[f]), 'w', encoding='utf-8', newline='').write(out[f])
for a0, b0 in renames.items():
    assert a0 in S, a0
    S = S.replace(a0, b0)
mm = re.findall(r'u2="([0-9a-z-]+)"', S); assert len(mm) == 1, mm
S = S.replace(f'u2="{mm[0]}"', f'u2="{a.bid}"')
open(os.path.join(a.out, 'index-WguBc3sX.js'), 'w', encoding='utf-8', newline='').write(S)
open(os.path.join(a.out, 'app-version.json'), 'w').write(json.dumps({'buildId': a.bid, 'builtAt': '2026-12-18T13:00:00.000Z'}, separators=(',', ':')))
assert re.findall(r'u2="([0-9a-z-]+)"', S) == [a.bid]
print(json.dumps({'renames': renames}, indent=1))
