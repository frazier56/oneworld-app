import sys,re,json
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f"ANCHOR COUNT {n}!={count}: {old[:90]}")
    s=s.replace(old,new)

# ---- P1 viewer: whole photo by default
rep('[h,p]=m.useState(!0),g=m.useRef(null),[f,b]=m.useState(null)','[h,p]=m.useState(!1),g=m.useRef(null),[f,b]=m.useState(null)')
# viewer image wrapper: no callout / selection / drag / context menu
rep('a.jsxs("div",{className:"fixed inset-0 z-[1000] bg-black",role:"dialog","aria-modal":"true","aria-label":u(l,"Photo","Foto"),children:[a.jsx("div",{className:"absolute inset-0 grid place-items-center overflow-hidden",children:',
    'a.jsxs("div",{className:"fixed inset-0 z-[1000] bg-black",role:"dialog","aria-modal":"true","aria-label":u(l,"Photo","Foto"),children:[a.jsx("div",{"data-ow":"media-nocallout",onContextMenu:le=>le.preventDefault(),onDragStart:le=>le.preventDefault(),className:"absolute inset-0 grid select-none place-items-center overflow-hidden [-webkit-touch-callout:none]",children:')
rep('a.jsx("img",{src:ee.item.media_url,alt:"",decoding:"async",onError:le=>{le.currentTarget.style.display="none"},className:h?',
    'a.jsx("img",{src:ee.item.media_url,alt:"",decoding:"async",draggable:!1,onError:le=>{le.currentTarget.style.display="none"},className:h?')
# archive / restore owner action (between edit and delete)
rep('a.jsx("button",{type:"button",onClick:()=>void se(),"aria-label":u(l,"Delete","Eliminar"),className:"ow-tap grid h-8 w-8 place-items-center rounded-full bg-red-500/85 text-white ring-1 ring-white/20"',
    'owArchBtn,a.jsx("button",{type:"button",onClick:()=>void se(),"aria-label":u(l,"Delete","Eliminar"),className:"ow-tap grid h-8 w-8 place-items-center rounded-full bg-red-500/85 text-white ring-1 ring-white/20"')
# define owArchBtn + handler inside DE: right after the 'se' delete handler definition, before 'if(!ee)return null;'
rep('if(!ee)return null;const Ee=ME(G==null?void 0:G.source_post_url);',
    'if(!ee)return null;const owArch=r&&G&&typeof owVisOf==="function"?owVisOf(G.id)==="archived":!1,owArchGo=async()=>{if(!G||!r||typeof owSetVis!=="function"||owArchBz)return;owArchBz=!0;const ok=await owSetVis(G.id,owArch?"public":"archived");owArchBz=!1;F(ok?owArch?u(l,"Back on your profile","De vuelta en su perfil"):u(l,"Hidden from your profile","Oculta de su perfil"):u(l,"Couldn\'t update. Try again.","No se pudo actualizar. Inténtelo de nuevo."));window.setTimeout(()=>F(null),2000)},owArchBtn=r&&G&&typeof owSetVis==="function"?a.jsx("button",{type:"button","data-ow":"post-archive",onClick:()=>void owArchGo(),"aria-label":owArch?u(l,"Show on profile","Mostrar en el perfil"):u(l,"Archive","Archivar"),title:owArch?u(l,"Show on profile","Mostrar en el perfil"):u(l,"Archive","Archivar"),className:`ow-tap grid h-8 w-8 place-items-center rounded-full ${owArch?"bg-white text-black":mr}`,children:a.jsx("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0,children:owArch?a.jsx("path",{d:"M3 8h18v12H3zM3 8l2-4h14l2 4M12 17v-5M9.5 14.5 12 12l2.5 2.5"}):a.jsx("path",{d:"M3 8h18v12H3zM3 8l2-4h14l2 4M10 12h4"})})}):null;const Ee=ME(G==null?void 0:G.source_post_url);')
# DE signature: accept owVisOf, owSetVis
rep('function DE({shots:e,start:t,viewerId:n,canManage:r,onClose:s,onChanged:o,platformName:i}){',
    'let owArchBz=!1;function DE({shots:e,start:t,viewerId:n,canManage:r,onClose:s,onChanged:o,platformName:i,owVisOf:owVisOf,owSetVis:owSetVis}){')
# archived label above caption in viewer (owner only)
rep('Z?a.jsxs("div",{className:"mb-2",children:[a.jsx("textarea",{value:V,rows:3,autoFocus:!0,',
    'r&&owVisOf&&G&&owVisOf(G.id)==="archived"&&a.jsx("p",{"data-ow":"post-archived-note",className:"mb-1.5 text-[11.5px] font-bold text-white/70",children:u(l,"Archived: hidden from your profile","Archivada: oculta de su perfil")}),Z?a.jsxs("div",{className:"mb-2",children:[a.jsx("textarea",{value:V,rows:3,autoFocus:!0,')

# ---- P1b tiles: no hold gesture, no callout, no drag, no context menu
rep('...i?{onPointerDown:q=>owDown(q,ke,D.id),onPointerMove:owMove,onPointerUp:owUp,onPointerCancel:owUp,onContextMenu:q=>q.preventDefault(),onDragStart:q=>q.preventDefault()}:{},"data-ow":"post-tile"',
    'onContextMenu:q=>q.preventDefault(),onDragStart:q=>q.preventDefault(),"data-ow":"post-tile"')
rep('a.jsx("img",{decoding:"async",loading:"lazy",alt:"",src:n,className:"h-full w-full object-cover",onError:()=>{n!==e&&r(e)}})',
    'a.jsx("img",{decoding:"async",loading:"lazy",alt:"",src:n,draggable:!1,onContextMenu:q=>q.preventDefault(),className:"h-full w-full select-none object-cover [-webkit-touch-callout:none]",onError:()=>{n!==e&&r(e)}})')
# runtime CSS so no text-selection / callout on tiles regardless of build CSS
rep('m.useEffect(()=>{owSetOrd(null);owSetGone([]);owSetVm({})},[$]);',
    'm.useEffect(()=>{owSetOrd(null);owSetGone([]);owSetVm({})},[$]);m.useEffect(()=>{if(document.getElementById("ow-media-nocallout"))return;const st=document.createElement("style");st.id="ow-media-nocallout";st.textContent=\'[data-ow="post-tile"],[data-ow="post-tile"] *,[data-ow="media-nocallout"],[data-ow="media-nocallout"] *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none}[data-ow="post-tile"] img,[data-ow="media-nocallout"] img{pointer-events:none}\';document.head.appendChild(st)},[]);')
# per-post visibility helpers in grid component, next to owVis
rep('const owDel=async()=>{if(owBz.current||!owSel||!owSel.length)return;',
    'const owVisOf=id=>{const r2=he.find(D=>D.id===id);return(r2&&r2.visibility)??"public"},owSetVis=async(id,v)=>{if(!i||!o||owBz.current)return!1;owBz.current=!0;let ok=!1;try{const{data:d2,error:er}=await C.from("media_posts").update({visibility:v}).eq("id",id).eq("user_id",o).select("id");if(er||(d2??[]).length!==1)console.error("[posts] visibility failed:",er==null?void 0:er.message);else{owSetVm(z=>({...z,[id]:v}));ok=!0}}catch(er){console.error("[posts] visibility failed:",er==null?void 0:er.message)}owBz.current=!1;return ok};\nconst owDel=async()=>{if(owBz.current||!owSel||!owSel.length)return;')
# pass to viewer
rep('a.jsx(DE,{shots:Fe,start:se,viewerId:o,canManage:i,platformName:yr,onClose:()=>Ee(null),onChanged:()=>W(D=>D+1)})',
    'a.jsx(DE,{shots:Fe,start:se,viewerId:o,canManage:i,platformName:yr,owVisOf:owVisOf,owSetVis:owSetVis,onClose:()=>Ee(null),onChanged:()=>W(D=>D+1)})')

# ---- P3 hint under filter bar
rep('owMsg&&a.jsx("p",{role:"alert","data-ow":"post-msg"',
    'l==="media"&&pt.length>0&&a.jsx("p",{"data-ow":"media-hint",className:"mb-2 text-center text-[11px] font-semibold opacity-50",children:u(s,"Tap a photo to see details","Toca una foto para ver los detalles")}),owMsg&&a.jsx("p",{role:"alert","data-ow":"post-msg"')

# ---- P4 source-type filters
rep('const LE=[{key:"home_sale"','const OWK=[{key:"event",en:"Event flyers",es:"Volantes de eventos",t:D=>D.topic==="event"},{key:"business",en:"Business ads",es:"Anuncios de negocio",t:D=>!D.topic&&D.identity==="business"},{key:"professional",en:"Professional ads",es:"Anuncios profesionales",t:D=>!D.topic&&D.identity==="professional"},{key:"home",en:"Homes",es:"Casas",t:D=>D.topic==="home_sale"||D.topic==="home_rent"},{key:"job",en:"Jobs",es:"Trabajos",t:D=>D.topic==="job"}],LE=[{key:"home_sale"')
rep('De=LE.filter(D=>ie.some(ke=>ke.topic===D.key))','De=OWK.filter(D=>ie.some(D.t))')
rep('(!xe||D.topic===xe)','(!xe||OWK.some(ke=>ke.key===xe&&ke.t(D)))')

open(dst,'w',encoding='utf-8').write(s)
print("ok",len(s))
