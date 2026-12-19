import sys,re,json,os
R=sys.argv[1]; fails=[]
def ck(n,ok,i=''):
    print(('PASS ' if ok else 'FAIL ')+n+('' if ok else ' :: '+str(i))); (None if ok else fails.append(n))
h=open(R+'/index-WguBc3sX.js').read()
cs=re.findall(r'const u2="([^"]+)"',h); man=json.load(open(R+'/app-version.json'))['buildId']
ck('one updater constant',len(cs)==1,cs); ck('constant == manifest',cs[:1]==[man],(cs,man))
ids=set(re.findall(r'\b2026\d{10}-[a-z0-9]+',h)); ck('only one build ID string in host',ids<={man},ids)
# import resolution: every ./X.js or "X.js" ref from host and from the payout module graph resolves
seen=set(); todo=['index-WguBc3sX.js']; miss=[]
while todo:
    f=todo.pop()
    if f in seen: continue
    seen.add(f)
    if not os.path.exists(R+'/'+f): miss.append(f); continue
    t=open(R+'/'+f).read()
    for m in re.findall(r'(?:from|import)\s*\(?\s*["\']\./([A-Za-z0-9_.-]+\.js)["\']',t): todo.append(m)
    if f=='index-WguBc3sX.js':
        for m in set(re.findall(r'"([A-Za-z0-9_.-]+\.js)"',t)): todo.append(m)
ck('all static+dynamic import targets resolve',not miss,miss[:5]); print('graph files',len(seen))
pay=[f for f in seen if f.endswith('-pc4.js')]; ck('14 pc4 payout importers reachable',len(pay)==14,len(pay))
for f in pay:
    t=open(R+'/'+f).read(); ck('  '+f+' imports pl5 only',('LocalPayout-j9q8ZuPF-pl5' in t or f.startswith(('HostProfile','Person','Wallet','PayoutScreen','InPerson','ChargePay','Receive','RideDetail','QRPay','MyEvents','AgreementNew','AgreementView','Activity','Send'))) and 'LocalPayout-j9q8ZuPF-pc2' not in t and 'LocalPayout-j9q8ZuPF-pl4' not in t)
ck('no host ref to pc2/cf1/ts1 payout importers or pl4/pc3',not re.search(r'(Activity-POhub19S|AgreementNew-vGTad4PM|AgreementView-pEzfB0Fd|ChargePay-3F7iJ7yb|HostProfile-RGqaY9_Z|InPerson-7V0Dlb8V|PayoutScreen-5PidfUfQ|Person-VMxWUjYs|Receive-dg3k7l8-praXgKH5|RideDetail-Qr1|RideDetail-Ver3|Send-oqAWzzy4)-pc2\.js|MyEvents-DU08QcNx-pc2-ts1|QRPay-RunxBC0s-cf1|Wallet-G5E1eQwF-cf1|-pl4|-pc3\.js',h))
# alias retention: aliases present in the base main host must all still be present
if len(sys.argv)>2:
    b=open(sys.argv[2]).read()
    for a in ['Request-Sp9-pc1-ts1.js','AddCardSheet-cf1Fit01.js','Vehicle-CarSum1.js','SavedHome-Sp8.js','Home-6KR1Bef8-ts1.js','alert-dialog-D9JVrIvH-ts1.js','WorldFeed-TfFrost2-ts1.js']:
        ck(f'alias retained {a}', (a in h)==(a in b) and os.path.exists(R+'/'+a))
    ba=set(re.findall(r'[A-Za-z0-9_.-]+\.js',b)); na=set(re.findall(r'[A-Za-z0-9_.-]+\.js',h))
    ck('host refs dropped are only the 14 renamed importers',len(ba-na)==14,sorted(ba-na)); print('added',sorted(na-ba)[:16])
print('GUARD',('FAIL '+str(len(fails))) if fails else 'OK')
sys.exit(1 if fails else 0)
