import json,glob,sys
tag=sys.argv[1]
rows=[]
for f in sorted(glob.glob('audit_%s_*.json'%tag)):
    rows+=json.load(open(f))
rows.sort(key=lambda r:r['route'])
bad=0;nost=0;err=0
for r in rows:
    if 'err' in r: err+=1;print('ERR',r['route'],r['err']);continue
    sts=r['a']['st']
    if not sts: nost+=1;continue
    for i,s in enumerate(sts):
        sb=r['b']['st'][i] if i<len(r['b']['st']) else None
        stuck_fail = sb and sb['top']+sb['h']<r['b']['tbb']  # scrolled away
        fl=[]
        if abs(s['shift'])>2: fl.append('SHIFT%d'%s['shift'])
        if stuck_fail: fl.append('NOSTICK')
        if s['alpha'] is not None and s['alpha']<0.97: fl.append('ALPHA%.2f'%s['alpha'])
        if s['anc'] and (fl): fl.append('ANC:'+';'.join(s['anc'])[:60])
        print(('FAIL ' if any(x.startswith(('SHIFT','NOSTICK','ALPHA')) for x in fl) else 'ok   ')+r['route'],'|',s['cls'][:40],'|',' '.join(fl))
print('routes',len(rows),'nosticky',nost,'err',err)
