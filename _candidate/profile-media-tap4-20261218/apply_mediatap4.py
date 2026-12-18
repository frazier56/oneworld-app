"""MEDIATAP4 = MEDIATAP3 (a14b6820) + COMMENTS-RACE (c5f32129) merged, plus Max's latest findings:
 (1) in-sheet comment error only while the same sheet SESSION owns it (media id + open generation)
 (2) cross-photo comment scoping (reads, add, delete) kept
 (3) per-sheet latest-read sequence: every initial read AND every mutation refresh bumps it; a write success invalidates pending pre-commit reads
 (4) repeated Remove guarded per row; Add locked per photo across viewer mounts (module-level op table)
usage: apply_mediatap4.py <main index js> <out js> <main app-version.json> <out app-version.json>"""
import sys,json,subprocess,os,re
src,dst,mv_src,mv_dst=sys.argv[1:5]
BUILD="20261218400000-mediatap4"
here=os.path.dirname(os.path.abspath(__file__))
tmp=dst+".stage3"; tmpm=mv_dst+".stage3"
subprocess.check_call([sys.executable,os.path.join(here,"..","profile-media-tap3-20261218","apply_mediatap3.py"),src,tmp,mv_src,tmpm])
s=open(tmp,encoding="utf-8").read(); os.remove(tmp); os.remove(tmpm)
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f"ANCHOR COUNT {n}!={count}: {old[:110]}")
    s=s.replace(old,new)
rep('u2="20261218380000-mediatap3"','u2="%s"'%BUILD)
OPS='(window.__owCmtOps||(window.__owCmtOps={}))'
MSG_P='u(l,"Couldn\'t post the comment. Try again.","No se pudo publicar el comentario. Inténtelo de nuevo.")'
MSG_D='u(l,"Couldn\'t delete the comment. Try again.","No se pudo eliminar el comentario. Inténtelo de nuevo.")'
# 1 session ref + latest-read sequence
#   n = latest-read sequence, g = sheet session generation, id = media id on screen, o = sheet open, d = draft revision
rep('[qe,Ue]=m.useState(null),Ie=m.useCallback(',
    '[qe,Ue]=m.useState(null),cg=m.useRef({n:0,g:0,id:null,o:!1,d:0}),'
    'rf=async pid=>{const c=cg.current,tk=++c.n;try{const r=await z0(pid);tk===c.n&&c.id===pid&&c.o&&E(r)}catch{}},'
    'Ie=m.useCallback(')
# 2 media change: new session, own thread/draft/error/busy; sheet closed -> invalidate
rep('m.useEffect(()=>{G&&(y(ie?0:G.likes_count)',
    'm.useEffect(()=>{const c=cg.current;c.n++,c.g++,c.id=G?G.id:null,c.o=!1,c.d++,_(!1),E([]),T(!1),I(""),owSetCE(null),M(!!(G&&'+OPS+'["a"+G.id]))},[G==null?void 0:G.id]),'
    'm.useEffect(()=>{if(!j){const c=cg.current;c.n++,c.g++,c.o=!1,T(!1)}},[j]),'
    'm.useEffect(()=>{G&&(y(ie?0:G.likes_count)')
# 3 open: new generation + read sequence
rep('Xe=async()=>{if(G){_(!0),T(!0);try{E(await z0(G.id))}catch{E([])}finally{T(!1)}}}',
    'Xe=async()=>{if(G){const c=cg.current,pid=G.id;c.n++,c.g++,c.o=!0;const tk=c.n;_(!0),T(!0),owSetCE(null),M(!!'+OPS+'["a"+pid]);try{const r=await z0(pid);tk===c.n&&E(r)}catch{tk===c.n&&E([])}finally{tk===c.n&&T(!1)}}}')
# 4 add
OLD_IT=('it=async()=>{if(!(!G||!n||!L.trim()||A)){M(!0);try{owSetCE(null);const le=await DB(G.id,n,L);E(le.comments),B(le.count),I(""),o()}catch{owSetCE('+MSG_P+')}finally{M(!1)}}}')
NEW_IT=('it=async()=>{const c=cg.current,ops='+OPS+';if(!(!G||!n||!L.trim()||A||ops["a"+G.id])){const pid=G.id,g0=c.g,d0=c.d,txt=L;ops["a"+pid]=1,M(!0),owSetCE(null);'
        'let le=null;try{le=await DB(pid,n,txt)}catch{}delete ops["a"+pid];'
        'if(le){o(),c.id===pid&&(B(le.count),c.d===d0&&I(""),c.o&&(c.n++,E(le.comments),T(!1),rf(pid)))}'
        'else c.id===pid&&c.g===g0&&c.o&&owSetCE('+MSG_P+');c.id===pid&&M(!1)}}')
rep(OLD_IT,NEW_IT)
# 5 delete
OLD_FE=('Fe=async le=>{if(G)try{owSetCE(null);const je=await FB(le,G.id);E(je.comments),B(je.count),o()}catch{owSetCE('+MSG_D+')}}')
NEW_FE=('Fe=async le=>{if(!G)return;const c=cg.current,ops='+OPS+',pid=G.id,g0=c.g,k="d"+le;if(ops[k])return;ops[k]=1,owSetCE(null);'
        'try{const je=await FB(le,pid);o(),c.id===pid&&(B(je.count),c.o&&(c.n++,E(je.comments),T(!1),rf(pid)))}'
        'catch{c.id===pid&&c.g===g0&&c.o&&owSetCE('+MSG_D+')}finally{delete ops[k]}}')
rep(OLD_FE,NEW_FE)
# 6 draft revision
rep('onChange:le=>I(le.target.value.slice(0,1e3))','onChange:le=>{cg.current.d++,I(le.target.value.slice(0,1e3))}')
open(dst,"w",encoding="utf-8").write(s)
mv=json.load(open(mv_src)); mv["buildId"]=BUILD; mv["builtAt"]="2026-12-19T02:40:00.000Z"
open(mv_dst,"w").write(json.dumps(mv,separators=(",",":")))
emb=re.search(r'u2="([^"]+)"',s).group(1)
assert emb==mv["buildId"]==BUILD,(emb,mv["buildId"])
print("ok",len(s.encode()),emb)
