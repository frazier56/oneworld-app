s=open('entry.p6.js',encoding='utf8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(old[:60],s.count(old)); s=s.replace(old,new)
rep('c=[...i,...l],[d,h]=m.useState(!1)','c=[...o].sort((obzA,obzB)=>(obzA.position??0)-(obzB.position??0)),[obzHl,obzSHl]=m.useState(""),[d,h]=m.useState(!1)')
rep('_(u(n,"Couldn\'t save that link. Try again.","No se pudo guardar el enlace. Inténtelo de nuevo."));return}T.current=null,b("")','_(p==="website"?u(n,"Cannot add website: "+((ie&&ie.message)||"it could not be saved")+". Try again.","No se puede agregar el sitio: "+((ie&&ie.message)||"no se pudo guardar")+". Inténtelo de nuevo."):u(n,"Couldn\'t save that link. Try again.","No se pudo guardar el enlace. Inténtelo de nuevo."));return}obzSHl(A),setTimeout(()=>obzSHl(""),2600),T.current=null,b("")')
rep('(he||j)&&a.jsx("p",{role:"status",className:"mb-2 text-[12px] opacity-80",children:he||j})','(obzBadUrl||he||j)&&a.jsx("p",{role:obzBadUrl||j?"alert":"status","data-ow":"link-error",className:"mb-2 text-[12px] "+(obzBadUrl||j?"font-semibold text-red-600 dark:text-red-400":"opacity-80"),children:obzBadUrl?u(n,"Cannot add website: URL is invalid","No se puede agregar el sitio: la URL no es válida"):he||j})')
rep('const he=W?be(n,"You have {0} websites','const obzBadUrl=p==="website"&&f.trim().length>0&&!U,he=W?be(n,"You have {0} websites')
rep('c.map((ie,X)=>a.jsxs("div",{className:"flex items-center gap-2",children:[a.jsx("div",{className:"min-w-0 flex-1",children:a.jsx(J2,{link:ie})})','c.map((ie,X)=>a.jsxs("div",{"data-ow":obzHl&&ie.url===obzHl?"link-new":"link-row",className:"flex items-center gap-2 rounded-xl transition "+(obzHl&&ie.url===obzHl?"ring-2 ring-teal animate-pulse":""),children:[a.jsx("div",{className:"min-w-0 flex-1",children:a.jsx(J2,{link:ie})})')
open('entry.p7.js','w',encoding='utf8').write(s)
