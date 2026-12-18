"""MEDIATAP5 = MEDIATAP4 (b939d580) + Max's HOLD blocks:
 BLOCK 1: observable comment operation store keyed by media source+id (module level). Mutations run to completion at module level,
          clear their lock and publish a terminal event even if the initiating viewer unmounted. The active viewer subscribes;
          busy derives from the store; a committed mutation bumps the read sequence and does ONE sequenced same-photo list+count refresh.
 BLOCK 2: mutation functions return only the acknowledgement (no embedded list/count read). Confirmed Delete applied by row id.
          Only the committed Add's matching draft revision is cleared. If the refresh read fails the confirmed write is kept,
          the sheet says it was saved and offers a read-only Retry. Alerts only for unsuccessful mutations of the same sheet session.
usage: apply_mediatap5.py <main index js> <out js> <main app-version.json> <out app-version.json>"""
import sys,json,subprocess,os,re
src,dst,mv_src,mv_dst=sys.argv[1:5]
BUILD="20261218410000-mediatap5"
here=os.path.dirname(os.path.abspath(__file__))
tmp=dst+".stage4"; tmpm=mv_dst+".stage4"
# base may be a newer main (e.g. RIDFORM10 release): the chain anchors on the older embedded build id, so present it with that id; the final id is rewritten below
raw=open(src,encoding="utf-8").read()
m0=re.findall(r'u2="([^"]+)"',raw); assert len(m0)==1,m0
base_src=src
if m0[0]!="20261218320000-payout3":
    base_src=dst+".base"; open(base_src,"w",encoding="utf-8").write(raw.replace('u2="%s"'%m0[0],'u2="20261218320000-payout3"'))
subprocess.check_call([sys.executable,os.path.join(here,"..","profile-media-tap4-20261218","apply_mediatap4.py"),base_src,tmp,mv_src,tmpm])
if base_src!=src: os.remove(base_src)
s=open(tmp,encoding="utf-8").read(); os.remove(tmp); os.remove(tmpm)
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f"ANCHOR COUNT {n}!={count}: {old[:110]}")
    s=s.replace(old,new)
rep('u2="20261218400000-mediatap4"','u2="%s"'%BUILD)
MSG_P='u(l,"Couldn\'t post the comment. Try again.","No se pudo publicar el comentario. Inténtelo de nuevo.")'
MSG_D='u(l,"Couldn\'t delete the comment. Try again.","No se pudo eliminar el comentario. Inténtelo de nuevo.")'
# store (module level, survives viewer unmount)
rep('async function z0(e){',
 'const owCS=window.__owCmtStore||(window.__owCmtStore={ops:{},subs:new Set()}),owAK=e=>_i+":a:"+e,owDK=(e,t)=>_i+":d:"+e+":"+t;'
 'function owEmit(e){owCS.subs.forEach(t=>{try{t(e)}catch{}})}'
 'async function owRun(k,ev,fn){owCS.ops[k]=1;owEmit({...ev,on:!0});let ok=!1;try{await fn();ok=!0}catch{}delete owCS.ops[k];owEmit({...ev,on:!1,ok});return ok}'
 'async function owCnt(e){const{data:n,error:r}=await C.from("media_posts").select("comments_count").eq("id",e).maybeSingle();if(r)throw r;return Number(n&&n.comments_count)||0}'
 'async function z0(e){')
# ack-only mutations
rep('if(s)throw s;return{comments:await z0(e),count:await _h(e,"comments_count")}}async function FB(',
    'if(s)throw s}async function FB(')
rep('if(n)throw n;return{comments:await z0(t),count:await _h(t,"comments_count")}}',
    'if(n)throw n}')
# rf = ONE sequenced refresh (list if sheet open + count), throws-aware
rep('rf=async pid=>{const c=cg.current,tk=++c.n;try{const r=await z0(pid);tk===c.n&&c.id===pid&&c.o&&E(r)}catch{}},',
    'rf=async(pid,kind)=>{const c=cg.current,tk=++c.n;owSetRS(null);try{const[r,cn]=await Promise.all([c.o?z0(pid):Promise.resolve(null),owCnt(pid)]);if(tk!==c.n||c.dead||c.id!==pid)return;r&&E(r);B(cn);c.o&&T(!1)}catch{tk===c.n&&!c.dead&&c.id===pid&&c.o&&(T(!1),owSetRS(kind||"a"))}},')
# media change: busy from store, clear saved status
rep('owSetCE(null),M(!!(G&&(window.__owCmtOps||(window.__owCmtOps={}))["a"+G.id]))},[G==null?void 0:G.id])',
    'owSetCE(null),owSetRS(null),M(!!(G&&owCS.ops[owAK(G.id)]))},[G==null?void 0:G.id])')
rep('m.useEffect(()=>{if(!j){const c=cg.current;c.n++,c.g++,c.o=!1,T(!1)}},[j])',
    'm.useEffect(()=>{if(!j){const c=cg.current;c.n++,c.g++,c.o=!1,T(!1),owSetRS(null)}},[j])')
# open sheet
rep('owSetCE(null),M(!!(window.__owCmtOps||(window.__owCmtOps={}))["a"+pid]);',
    'owSetCE(null),owSetRS(null),M(!!owCS.ops[owAK(pid)]);')
# state + subscription
rep('owSetCE=owCEs[1],owSheetRef=m.useRef(null),owCmtBtn=m.useRef(null);',
    'owSetCE=owCEs[1],owRSs=m.useState(null),owRS=owRSs[0],owSetRS=owRSs[1],owSheetRef=m.useRef(null),owCmtBtn=m.useRef(null);'
    'm.useEffect(()=>{const c=cg.current;c.dead=0;const h=ev=>{if(c.dead||ev.pid!==c.id)return;M(!!owCS.ops[owAK(ev.pid)]);if(ev.on||!ev.ok)return;'
    'ev.kind==="d"?(E(q0=>q0.filter(x=>x.id!==ev.rowId)),B(v=>Math.max(0,v-1))):B(v=>v+1);c.n++,rf(ev.pid,ev.kind)};'
    'owCS.subs.add(h);M(!!(c.id&&owCS.ops[owAK(c.id)]));return()=>{c.dead=1,owCS.subs.delete(h)}},[]);')
# add handler
i0=s.index('it=async()=>{const c=cg.current,ops=');i1=s.index(',Fe=async le=>{',i0)
s=s[:i0]+('it=async()=>{const c=cg.current;if(!G||!n||!L.trim()||A||owCS.ops[owAK(G.id)])return;const pid=G.id,g0=c.g,d0=c.d,txt=L;owSetCE(null),owSetRS(null);'
 'const ok=await owRun(owAK(pid),{kind:"a",pid},()=>DB(pid,n,txt));'
 'if(ok){o(),!c.dead&&c.id===pid&&c.d===d0&&I("")}else!c.dead&&c.id===pid&&c.g===g0&&c.o&&owSetCE('+MSG_P+')}')+s[i1:]
# delete handler
j0=s.index(',Fe=async le=>{');j1=s.index(',Se=async()=>{',j0)
s=s[:j0]+(',Fe=async le=>{if(!G)return;const c=cg.current,pid=G.id,g0=c.g,k=owDK(pid,le);if(owCS.ops[k])return;owSetCE(null),owSetRS(null);'
 'const ok=await owRun(k,{kind:"d",pid,rowId:le},()=>FB(le,pid));'
 'if(ok)o();else!c.dead&&c.id===pid&&c.g===g0&&c.o&&owSetCE('+MSG_D+')}')+s[j1:]
# render: saved status + read-only retry
rep('children:owCE}),a.jsx("div",{className:"border-t border-ink/8 px-4 py-3',
    'children:owCE}),owRS&&a.jsxs("div",{role:"status","aria-live":"polite","data-ow":"comments-saved",className:"flex items-center justify-between gap-3 border-t border-ink/8 px-4 py-2 text-[12px] font-bold dark:border-white/10",children:['
    'a.jsx("span",{children:owRS==="d"?u(l,"Comment removed, but the list couldn\'t refresh.","Comentario eliminado, pero no se pudo actualizar la lista."):u(l,"Comment posted, but the list couldn\'t refresh.","Comentario publicado, pero no se pudo actualizar la lista.")}),'
    'a.jsx("button",{type:"button","data-ow":"comments-refresh",onClick:()=>void rf(G.id,owRS),className:"ow-tap shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold text-brand underline",children:u(l,"Retry","Reintentar")})]}),a.jsx("div",{className:"border-t border-ink/8 px-4 py-3')
assert '__owCmtOps' not in s
open(dst,"w",encoding="utf-8").write(s)
mv=json.load(open(mv_src)); mv["buildId"]=BUILD; mv["builtAt"]="2026-12-19T03:10:00.000Z"
open(mv_dst,"w").write(json.dumps(mv,separators=(",",":")))
emb=re.search(r'u2="([^"]+)"',s).group(1)
assert emb==mv["buildId"]==BUILD,(emb,mv["buildId"])
print("ok",len(s.encode()),emb)
