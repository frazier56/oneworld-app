#!/usr/bin/env python3
"""Build the OneRide train on top of origin/main (run from the repo root on a clean checkout of origin/main plus _candidate/oneride-train/src).
 - entry: main entry + e2e review-sheet edits (segment merge) + new chunk names + new build id
 - old entry name becomes a one-line re-export of the new entry (ONE module instance in every document)
 - every NEW chunk imports the OLD entry name, so a warm document that already holds the old entry never loads a second host
 - chunk names are content hashes."""
import re,hashlib,base64,subprocess,difflib,json
def git(*a): return subprocess.run(['git',*a],capture_output=True,check=True).stdout.decode('utf8')
MAIN='origin/main'; E2E='origin/candidate/oneride-e2e-20261215'
OLD='index-DpAwH6VP.js'
def h8(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode()[:8]
src='_candidate/oneride-train/src/'
OLD_NAMES=[('Drivers','Drivers-Bs6Ipg1X.js'),('Request','Request-OWv9x01a.js'),('RideDetail','RideDetail-58TTOM8P.js'),('Vehicle','Vehicle-Ct2QWs1M.js')]
names={}
for k,old in OLD_NAMES:
    t=open(src+k+'.js',encoding='utf8').read()
    t=re.sub(r'from"\./index-[A-Za-z0-9_-]+\.js"','from"./'+OLD+'"',t)   # new chunks import the OLD entry name
    b=t.encode('utf8'); n=f'{k}-{h8(b)}.js'; names[old]=n; open(n,'wb').write(b)
m=git('show',f'{MAIN}:{OLD}'); e=git('show',f'{E2E}:index-dnqbN6Aq.js')
sp=lambda s: re.split(r'(?<=[;}])',s)
ma,ea=sp(m),sp(e)
sm=difflib.SequenceMatcher(None,ma,ea,autojunk=False)
skip={0,19552,30747}   # chunk-name list, build id, lazy routes: handled by renames below
rep=[(i1,i2,ea[j1:j2]) for tag,i1,i2,j1,j2 in sm.get_opcodes() if tag!='equal' and not (i1 in skip and i2==i1+1)]
segs=list(ma)
for i1,i2,r in sorted(rep,reverse=True): segs[i1:i2]=r
s=''.join(segs)
for a,b in names.items():
    assert s.count(a)==2,(a,s.count(a)); s=s.replace(a,b)
BID='20261215223000-train'
assert s.count('20261214190328-9a09e01')==1; s=s.replace('20261214190328-9a09e01',BID)
ne=f'index-{h8(s.encode("utf8"))}.js'
open(ne,'w',encoding='utf8',newline='').write(s)
open(OLD,'w').write(f'export*from"./{ne}";\n')
open('app-version.json','w').write(json.dumps({"buildId":BID,"builtAt":"2026-12-15T22:30:00.000Z"},separators=(',',':')))
print(json.dumps({'entry':ne,'chunks':list(names.values()),'buildId':BID},indent=1))
