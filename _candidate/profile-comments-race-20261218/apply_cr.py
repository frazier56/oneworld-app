import re,sys,json,hashlib
F='index-WguBc3sX.js'
OLD_ID='20261218320000-payout3'; NEW_ID='20261218390000-commentsrace'
s=open(F,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60])
    s=s.replace(a,b)
# 1 generation ref
rep('[qe,Ue]=m.useState(null),Ie=m.useCallback(',
    '[qe,Ue]=m.useState(null),cg=m.useRef({n:0,id:null,d:0,o:!1,fl:{}}),'
    'rf=async pid=>{const c=cg.current,tk=c.n;try{const r=await z0(pid);tk===c.n&&c.id===pid&&E(r)}catch{}},'
    'Ie=m.useCallback(')
# 2 reset on photo change, invalidate on close
rep('m.useEffect(()=>{G&&(y(ie?0:G.likes_count)',
    'm.useEffect(()=>{const c=cg.current;c.n++,c.id=G?G.id:null,c.d++,c.o=!1,_(!1),E([]),T(!1),I(""),M(!!(G&&c.fl[G.id]))},[G==null?void 0:G.id]),'
    'm.useEffect(()=>{if(!j){const c=cg.current;c.n++,c.o=!1,T(!1)}},[j]),'
    'm.useEffect(()=>{G&&(y(ie?0:G.likes_count)')
# 3 open / thread read
rep('Xe=async()=>{if(G){_(!0),T(!0);try{E(await z0(G.id))}catch{E([])}finally{T(!1)}}}',
    'Xe=async()=>{if(G){const c=cg.current;c.n++,c.o=!0;const tk=c.n,pid=G.id;_(!0),T(!0),M(!!c.fl[pid]);try{const r=await z0(pid);tk===c.n&&E(r)}catch{tk===c.n&&E([])}finally{tk===c.n&&T(!1)}}}')
# 4 add
rep('it=async()=>{if(!(!G||!n||!L.trim()||A)){M(!0);try{const le=await DB(G.id,n,L);E(le.comments),B(le.count),I(""),o()}catch{}finally{M(!1)}}}',
    'it=async()=>{const c=cg.current;if(!(!G||!n||!L.trim()||A||c.fl[G.id])){const pid=G.id,tk=c.n,d0=c.d,txt=L;c.fl[pid]=1,M(!0);try{const le=await DB(pid,n,txt);o(),c.id===pid&&(B(le.count),tk===c.n&&E(le.comments),c.d===d0&&I(""))}catch{}finally{delete c.fl[pid],tk===c.n?M(!1):c.id===pid&&c.o&&(M(!1),rf(pid))}}}')
# 5 delete
rep('Fe=async le=>{if(G)try{const je=await FB(le,G.id);E(je.comments),B(je.count),o()}catch{}}',
    'Fe=async le=>{if(!G)return;const c=cg.current,pid=G.id,tk=c.n;try{const je=await FB(le,pid);o(),c.id===pid&&(B(je.count),tk===c.n?E(je.comments):c.o&&rf(pid))}catch{}}')
# 6 draft revision
rep('onChange:le=>I(le.target.value.slice(0,1e3))','onChange:le=>{cg.current.d++,I(le.target.value.slice(0,1e3))}')
# build id (embedded + manifest must match)
assert s.count(OLD_ID)==1
s=s.replace(OLD_ID,NEW_ID)
open(F,'w',encoding='utf-8').write(s)
open('app-version.json','w').write(json.dumps({"buildId":NEW_ID,"builtAt":"2026-12-19T01:30:00.000Z"},separators=(',',':')))
assert NEW_ID in s and NEW_ID in open('app-version.json').read()
print('ok',hashlib.sha1(s.encode()).hexdigest(),len(s.encode()))
