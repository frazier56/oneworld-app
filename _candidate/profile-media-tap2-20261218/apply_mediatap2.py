"""MEDIATAP2: applies MEDIATAP1 patch (apply_mediatap.py, from main) then Max's HOLD fixes.
usage: apply_mediatap2.py <main index js> <out js> <main app-version.json> <out app-version.json>"""
import sys,json,subprocess,os,re
src,dst,mv_src,mv_dst=sys.argv[1:5]
BUILD="20261218370000-mediatap2"
here=os.path.dirname(os.path.abspath(__file__))
tmp=dst+".stage1"
subprocess.check_call([sys.executable,os.path.join(here,"..","profile-media-tap-20261218","apply_mediatap.py"),src,tmp])
s=open(tmp,encoding="utf-8").read(); os.remove(tmp)
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f"ANCHOR COUNT {n}!={count}: {old[:100]}")
    s=s.replace(old,new)

# BLOCK 1: embedded build id == manifest build id
rep('u2="20261218320000-payout3"','u2="%s"'%BUILD)

# hooks: root ref, focus containment/restore, measured bottom bar
rep('return document.body.style.overflow="hidden",()=>{document.body.style.overflow=le}},[]);',
 'return document.body.style.overflow="hidden",()=>{document.body.style.overflow=le}},[]);'
 'const owRootRef=m.useRef(null),owBotRef=m.useRef(null),[owBot,owSetBot]=m.useState(150);'
 'm.useEffect(()=>{const prev=document.activeElement,r=owRootRef.current;try{r&&r.focus&&r.focus({preventScroll:!0})}catch{}'
 'const fi=ev=>{const rr=owRootRef.current;if(rr&&ev.target instanceof Node&&!rr.contains(ev.target))try{rr.focus({preventScroll:!0})}catch{}};document.addEventListener("focusin",fi);'
 'return()=>{document.removeEventListener("focusin",fi);try{prev&&prev.focus&&document.contains(prev)&&prev!==document.body&&prev.focus({preventScroll:!0})}catch{}}},[]);'
 'm.useEffect(()=>{const el=owBotRef.current;if(!el)return;const f=()=>owSetBot(Math.max(64,Math.round(el.getBoundingClientRect().height)));f();let ro;try{ro=new ResizeObserver(f);ro.observe(el)}catch{window.addEventListener("resize",f)}return()=>{ro&&ro.disconnect();window.removeEventListener("resize",f)}},[ee&&ee.item&&ee.item.id]);')

# BLOCK 4: one shared boundary on the dialog root (covers swipe + gradient siblings), inputs excepted
rep('a.jsxs("div",{className:"fixed inset-0 z-[1000] bg-black",role:"dialog","aria-modal":"true","aria-label":u(l,"Photo","Foto"),children:[a.jsx("div",{"data-ow":"media-nocallout",onContextMenu:le=>le.preventDefault(),onDragStart:le=>le.preventDefault(),className:"absolute inset-0 grid select-none place-items-center overflow-hidden [-webkit-touch-callout:none]",children:',
 'a.jsxs("div",{ref:owRootRef,tabIndex:-1,"data-ow":"media-root",className:"fixed inset-0 z-[1000] bg-black",style:{outline:"none"},role:"dialog","aria-modal":"true","aria-label":u(l,"Photo","Foto"),'
 'onContextMenu:le=>{const t=le.target;if(t&&t.closest&&t.closest("textarea,input"))return;le.preventDefault()},'
 'onDragStart:le=>le.preventDefault(),'
 'onKeyDown:le=>{if(le.key!=="Tab")return;const r=owRootRef.current;if(!r)return;const fs=[...r.querySelectorAll(\'button:not([disabled]),textarea,input,select,a[href],[tabindex]:not([tabindex="-1"])\')].filter(x=>x.offsetParent!==null);if(!fs.length){le.preventDefault();r.focus();return}const f0=fs[0],fz=fs[fs.length-1],ac=document.activeElement;if(le.shiftKey&&(ac===f0||ac===r)){le.preventDefault();fz.focus()}else if(!le.shiftKey&&ac===fz){le.preventDefault();f0.focus()}},'
 'children:[a.jsx("div",{"data-ow":"media-nocallout",onContextMenu:le=>le.preventDefault(),onDragStart:le=>le.preventDefault(),'
 'className:"absolute inset-0 grid select-none place-items-center overflow-hidden [-webkit-touch-callout:none]",'
 'style:h?{gridTemplateColumns:"minmax(0,1fr)",gridTemplateRows:"minmax(0,1fr)"}:{top:52,bottom:owBot,gridTemplateColumns:"minmax(0,1fr)",gridTemplateRows:"minmax(0,1fr)"},children:')
# BLOCK 3: Whole photo bound to a measured frame; image/video fill the frame and letterbox inside it
rep('className:h?"h-full w-full object-cover":"max-h-full max-w-full"},ee.item.id)','className:"h-full w-full "+(h?"object-cover":"object-contain")},ee.item.id)')
rep('className:h?"h-full w-full object-cover":"max-h-full max-w-full object-contain"},ee.item.id)','className:"h-full w-full "+(h?"object-cover":"object-contain")},ee.item.id)')
rep('a.jsxs("div",{className:"absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-5 pt-10",children:[G&&ue&&',
    'a.jsxs("div",{ref:owBotRef,className:"absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-5 pt-10",children:[G&&ue&&')

# runtime CSS: whole viewer root no selection/callout, inputs stay selectable
rep('[data-ow="post-tile"] img,[data-ow="media-nocallout"] img{pointer-events:none}',
    '[data-ow="post-tile"] img,[data-ow="media-nocallout"] img{pointer-events:none}[data-ow="media-root"],[data-ow="media-root"] *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}[data-ow="media-root"] textarea,[data-ow="media-root"] input{-webkit-user-select:text;user-select:text}')

# follow-up: visible action errors, no silent retries
EN='Couldn\'t save. Try again.'
rep('try{await zB(G.id,V),Q(!1),o()}catch{}finally{he(!1)}',
    'try{await zB(G.id,V),Q(!1),o()}catch{F(u(l,"Couldn\'t save the caption. Try again.","No se pudo guardar el texto. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)}finally{he(!1)}')
rep('se=async()=>{if(!(!G||!n)&&window.confirm(u(l,"Delete this post? This cannot be undone.","¿Eliminar esta publicación? No se puede deshacer.")))try{await BB(G,n),o(),s()}catch{}};',
    'se=async()=>{if(!(!G||!n)&&!owDelBz&&window.confirm(u(l,"Delete this post? This cannot be undone.","¿Eliminar esta publicación? No se puede deshacer."))){owDelBz=!0;try{await BB(G,n),o(),s()}catch{F(u(l,"Couldn\'t delete. Try again.","No se pudo eliminar. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)}finally{owDelBz=!1}}};')
rep('let owArchBz=!1;function DE(','let owArchBz=!1,owDelBz=!1;function DE(')
rep('E(le.comments),B(le.count),I(""),o()}catch{}finally{M(!1)}',
    'E(le.comments),B(le.count),I(""),o()}catch{F(u(l,"Couldn\'t post the comment. Try again.","No se pudo publicar el comentario. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)}finally{M(!1)}')
rep('try{const je=await FB(le,G.id);E(je.comments),B(je.count),o()}catch{}}',
    'try{const je=await FB(le,G.id);E(je.comments),B(je.count),o()}catch{F(u(l,"Couldn\'t delete the comment. Try again.","No se pudo eliminar el comentario. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)}}')
rep('$&&a.jsx("p",{className:`absolute bottom-28 left-1/2','$&&a.jsx("p",{role:"alert","data-ow":"viewer-toast",style:{zIndex:5},className:`absolute bottom-28 left-1/2')

# BLOCK 2: topic chips: safe-centered (auto margins), start-aligned when overflowing, all reachable
rep('className:"ow-scroll mb-2.5 flex items-center justify-center gap-1.5 overflow-x-auto",children:T.map(D=>a.jsx("button",{type:"button","aria-pressed":xe===D.key,',
    'className:"ow-scroll mb-2.5 flex items-center gap-1.5 overflow-x-auto",style:{padding:"2px 4px"},children:T.map((D,owI)=>a.jsx("button",{type:"button","aria-pressed":xe===D.key,style:{...owI===0?{marginLeft:"auto"}:{},...owI===T.length-1?{marginRight:"auto"}:{}},')

open(dst,"w",encoding="utf-8").write(s)
# manifest: same build id
mv=json.load(open(mv_src)); mv["buildId"]=BUILD; mv["builtAt"]="2026-12-19T01:10:00.000Z"
open(mv_dst,"w").write(json.dumps(mv,separators=(",",":")))
# assertion: embedded == manifest
emb=re.search(r'u2="([^"]+)"',s).group(1)
assert emb==mv["buildId"]==BUILD,(emb,mv["buildId"])
print("ok",len(s),emb)
