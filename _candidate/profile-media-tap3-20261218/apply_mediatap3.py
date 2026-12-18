"""MEDIATAP3: applies MEDIATAP2 patch (apply_mediatap2.py, from main) then Max's MEDIATAP2 HOLD fixes.
usage: apply_mediatap3.py <main index js> <out js> <main app-version.json> <out app-version.json>"""
import sys,json,subprocess,os,re
src,dst,mv_src,mv_dst=sys.argv[1:5]
BUILD="20261218380000-mediatap3"
here=os.path.dirname(os.path.abspath(__file__))
tmp=dst+".stage2"; tmpm=mv_dst+".stage2"
subprocess.check_call([sys.executable,os.path.join(here,"..","profile-media-tap2-20261218","apply_mediatap2.py"),src,tmp,mv_src,tmpm])
s=open(tmp,encoding="utf-8").read(); os.remove(tmp); os.remove(tmpm)
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f"ANCHOR COUNT {n}!={count}: {old[:110]}")
    s=s.replace(old,new)

# build id (embedded == manifest)
rep('u2="20261218370000-mediatap2"','u2="%s"'%BUILD)

# --- BLOCK 2: nested Comments sheet owns focus. state + effect (inert outer layer, initial focus on sheet, restore trigger on close)
rep('const owRootRef=m.useRef(null),owBotRef=m.useRef(null),[owBot,owSetBot]=m.useState(150);',
 'const owRootRef=m.useRef(null),owBotRef=m.useRef(null),[owBot,owSetBot]=m.useState(150);'
 'const owCEs=m.useState(null),owCE=owCEs[0],owSetCE=owCEs[1],owSheetRef=m.useRef(null),owCmtBtn=m.useRef(null);'
 'm.useEffect(()=>{if(!j)return;const rt=owRootRef.current,sh=owSheetRef.current,held=[];'
 'if(rt)for(const c of Array.from(rt.children))if(c!==sh&&!c.inert){c.inert=!0;held.push(c)}'
 'try{sh&&sh.focus&&sh.focus({preventScroll:!0})}catch{}'
 'return()=>{for(const c of held)try{c.inert=!1}catch{}owSetCE(null);const b=owCmtBtn.current;try{b&&document.contains(b)&&b.focus({preventScroll:!0})}catch{}}},[j]);')
# outer Tab trap steps aside while the sheet is open
rep('onKeyDown:le=>{if(le.key!=="Tab")return;const r=owRootRef.current;','onKeyDown:le=>{if(le.key!=="Tab"||j)return;const r=owRootRef.current;')
# sheet: own initial focus target, own Tab boundary
rep('j&&a.jsxs("div",{className:"absolute inset-0 z-10 flex items-end",role:"dialog","aria-modal":"true","aria-label":u(l,"Comments","Comentarios"),children:[',
 'j&&a.jsxs("div",{ref:owSheetRef,tabIndex:-1,"data-ow":"comments-sheet",style:{outline:"none"},className:"absolute inset-0 z-10 flex items-end",role:"dialog","aria-modal":"true","aria-label":u(l,"Comments","Comentarios"),'
 'onKeyDown:le=>{if(le.key!=="Tab")return;const r=owSheetRef.current;if(!r)return;'
 'const fs=[...r.querySelectorAll(\'button:not([disabled]),textarea,input,select,a[href],[tabindex]:not([tabindex="-1"])\')].filter(x=>x.getClientRects().length>0);'
 'if(!fs.length){le.preventDefault();return}const f0=fs[0],l0=fs[fs.length-1],ac=document.activeElement;'
 'if(le.shiftKey){(ac===f0||ac===r||!r.contains(ac))&&(le.preventDefault(),l0.focus())}else if(ac===l0||!r.contains(ac)){le.preventDefault();f0.focus()}},children:[')
# trigger ref so focus returns to the Comments button
rep('a.jsxs("button",{type:"button",onClick:()=>void Xe(),"aria-label":u(l,"Comments","Comentarios"),','a.jsxs("button",{ref:owCmtBtn,type:"button",onClick:()=>void Xe(),"aria-label":u(l,"Comments","Comentarios"),')

# --- BLOCK 1: Comments add/delete errors live inside the Comments sheet
rep('F(u(l,"Couldn\'t post the comment. Try again.","No se pudo publicar el comentario. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)',
    'owSetCE(u(l,"Couldn\'t post the comment. Try again.","No se pudo publicar el comentario. Inténtelo de nuevo."))')
rep('F(u(l,"Couldn\'t delete the comment. Try again.","No se pudo eliminar el comentario. Inténtelo de nuevo."));window.setTimeout(()=>F(null),3500)',
    'owSetCE(u(l,"Couldn\'t delete the comment. Try again.","No se pudo eliminar el comentario. Inténtelo de nuevo."))')
rep('M(!0);try{const le=await DB(G.id,n,L);','M(!0);try{owSetCE(null);const le=await DB(G.id,n,L);')
rep('try{const je=await FB(le,G.id);','try{owSetCE(null);const je=await FB(le,G.id);')
rep('}),a.jsx("div",{className:"border-t border-ink/8 px-4 py-3 dark:border-white/10",children:n?a.jsxs("div",{className:"flex items-end gap-2"',
    '}),owCE&&a.jsx("p",{role:"alert","aria-live":"assertive","data-ow":"comments-status",className:"border-t border-ink/8 px-4 py-2 text-[12px] font-bold text-red-600 dark:border-white/10 dark:text-red-400",children:owCE}),a.jsx("div",{className:"border-t border-ink/8 px-4 py-3 dark:border-white/10",children:n?a.jsxs("div",{className:"flex items-end gap-2"')

# --- BLOCK 2b: photo Left/Right never steal keys from editors, IME composition or already-consumed keys
rep('const le=je=>{if(je.key==="Escape"){j?_(!1):s();return}j||(je.key==="ArrowRight"&&Ie(1),je.key==="ArrowLeft"&&Ie(-1))};',
    'const le=je=>{if(je.isComposing||je.keyCode===229)return;if(je.key==="Escape"){j?_(!1):s();return}'
    'if(j||je.defaultPrevented||je.altKey||je.ctrlKey||je.metaKey||je.shiftKey)return;const tg=je.target;'
    'if(tg&&(tg.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName||"")||(tg.closest&&tg.closest(\'[contenteditable],[role="textbox"]\'))))return;'
    'je.key==="ArrowRight"&&Ie(1),je.key==="ArrowLeft"&&Ie(-1)};')

open(dst,"w",encoding="utf-8").write(s)
mv=json.load(open(mv_src)); mv["buildId"]=BUILD; mv["builtAt"]="2026-12-19T01:50:00.000Z"
open(mv_dst,"w").write(json.dumps(mv,separators=(",",":")))
emb=re.search(r'u2="([^"]+)"',s).group(1)
assert emb==mv["buildId"]==BUILD,(emb,mv["buildId"])
print("ok",len(s),emb)
