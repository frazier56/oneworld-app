import re,hashlib,base64,sys,os
R='/tmp/ppu/'
BUILD='20261217235900-passportpopup'
s=open(R+"Drivers-h6iRycSE.js").read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:60],s.count(old))
    s=s.replace(old,new)
# 1 drop reviews state + effect
rep(',[rt,setRt]=g.useState(0),[rv,setRv]=g.useState(null);',',[rt,setRt]=g.useState(0);')
a=s.index('g.useEffect(()=>{let ok=!0;setRv(null);')
b=s.index('g.useEffect(()=>{const k=ev=>')
s=s[:a]+s[b:]
# 2 max height
rep('x&&(x.style.maxHeight=Math.floor((window.innerHeight||800)*.92)+"px")','const h=window.innerHeight||800;x&&(x.style.maxHeight=Math.max(240,Math.min(Math.floor(h*.92),h-32))+"px")')
# 3 header: profession and car line
rep('const PC=IX.OWPassportCard;','const carLine=[d.year,d.make,d.model].filter(Boolean).join("\u00A0")+(d.colour?", "+d.colour:"");const PC=IX.OWPassportCard;')
rep('profession:i(n,"Driver · OneRide","Conductor · OneRide"),location:c&&c.city?c.city:null,','profession:i(n,"Driver","Conductor")+" · "+(cls||"OneRide"),location:carLine||null,')
# 4 rows: remove car, car type
rep('const rows=[Row(i(n,"Car","Carro"),`${d.year||""} ${d.make||""} ${d.model||""} · ${d.colour||""}`.trim(),"car"),cls?Row(i(n,"Car type","Tipo de carro"),cls,"cls"):null,d.is_luxury','const rows=[d.is_luxury')
# 5 remove rl
rep('const rl=rv&&rv.ok?rv.d:[];\n','')
# 6 new render
a=s.index('return e.jsx("div",{className:"fixed inset-0 z-50 flex items-end')
z=s.index('function D()')
css='[data-ow="driver-passport"] .ow-pp{border:0!important;box-shadow:none!important;border-radius:0!important;padding:22px 20px 18px!important}[data-ow="driver-passport"] .ow-pp h3{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere}[data-ow="driver-passport"] .ow-pp h3~p{white-space:normal;overflow:visible;text-overflow:clip}[data-ow="driver-passport"] .ow-pp .justify-center.gap-4>.min-w-0{display:flex;flex-direction:column;min-width:0}[data-ow="driver-passport"] .ow-pp h3+p:not(:last-child){order:2}[data-ow="driver-passport"] .ow-pp h3+p:not(:last-child) svg{display:none}'

render=r"""return e.jsxs("div",{className:"fixed inset-0 z-50 bg-black/40","data-ow":"driver-passport-backdrop",onClick:onClose,style:{display:"flex",alignItems:"center",justifyContent:"center",padding:16},children:[e.jsx("style",{children:__CSS__}),e.jsxs("div",{role:"dialog",ref:dl,"aria-modal":"true","aria-label":u(n,"Passport of {0}","Pasaporte de {0}",[t]),"data-ow":"driver-passport",onClick:ev=>ev.stopPropagation(),className:"relative w-full",style:{maxWidth:420,maxHeight:"92vh",display:"flex",flexDirection:"column",borderRadius:28,overflow:"hidden",border:"1.5px solid rgba(135,147,166,.65)",boxShadow:"0 24px 80px -20px rgba(0,0,0,.55)"},children:[
e.jsx("button",{type:"button","aria-label":i(n,"Close","Cerrar"),"data-ow":"driver-passport-close",onClick:onClose,className:"ow-tap absolute grid place-items-center rounded-full border text-[17px] font-bold",style:{top:10,right:10,width:34,height:34,zIndex:5,borderColor:"var(--pp-line)",background:"var(--pp-chip)",color:"var(--pp-fg)"},children:"×"}),
e.jsxs("div",{"data-ow":"driver-passport-scroll",style:{overflowY:"auto",flex:"1 1 auto",minHeight:0,WebkitOverflowScrolling:"touch"},children:[card,
(rows.length>0||(er&&!c))&&e.jsxs("div",{className:"glass-modal bg-[rgba(250,250,248,.96)] dark:bg-[rgba(11,15,26,.96)]",style:{padding:"4px 20px 16px"},children:[
rows.length>0&&e.jsx("div",{className:"divide-y divide-black/10 rounded-2xl border border-black/10 px-4 dark:divide-white/10 dark:border-white/10",children:rows}),
er&&!c&&e.jsxs("div",{role:"alert","data-ow":"driver-passport-error",className:"mt-4 flex items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/[0.07] p-3",children:[e.jsx("p",{className:"text-[13px] font-semibold text-red-600 dark:text-red-400",children:i(n,"Could not load all details.","No pudimos cargar todos los detalles.")}),e.jsx("button",{type:"button","data-ow":"driver-passport-retry",onClick:()=>{setEr(!1),setRt(v=>v+1)},className:"ow-tap shrink-0 text-[13px] font-bold underline underline-offset-4",children:i(n,"Try again","Intentar de nuevo")})]})]})]}),
e.jsxs("div",{"data-ow":"driver-passport-footer",className:"glass-modal bg-[rgba(250,250,248,.98)] dark:bg-[rgba(11,15,26,.98)]",style:{flex:"0 0 auto",display:"flex",gap:8,padding:"12px 16px 16px",borderTop:"1.5px solid rgba(135,147,166,.45)"},children:[!self&&e.jsx("button",{type:"button","aria-pressed":on,"data-ow":"driver-passport-choose",onClick:onToggle,className:`ow-tap flex-1 rounded-full px-4 py-3 text-[14px] font-extrabold ${on?"bg-teal text-white":"btn-primary"}`,children:on?i(n,"Chosen ✓","Elegido ✓"):i(n,"Choose","Elegir")}),e.jsx(m,{to:p("oneride",`/p/${d.driver_id}`),"data-ow":"driver-passport-profile",className:"ow-tap flex-1 rounded-full border-2 border-[#8793A6] px-4 py-3 text-center text-[14px] font-extrabold",children:i(n,"View profile","Ver perfil")})]})]})]})}
"""
import json
render=render.replace('__CSS__',json.dumps(css))
s=s[:a]+render+s[z:]
def h(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode()[:8].replace('=','')
newD='Drivers-'+h(s.encode())+'.js'
open(R+newD,'w').write(s)
# Request chunk
r=open(R+'Request--VWOglSH.js').read()
assert r.count('Drivers-h6iRycSE.js')>=1
r=r.replace('Drivers-h6iRycSE.js',newD)
newR='Request-'+h(r.encode())+'.js'
open(R+newR,'w').write(r)
ix=open(R+'index-WguBc3sX.js').read()
assert ix.count('Drivers-h6iRycSE.js')==2 and ix.count('Request--VWOglSH.js')>=1
ix=ix.replace('Drivers-h6iRycSE.js',newD).replace('Request--VWOglSH.js',newR)
assert ix.count('"20261217180000-requestpolish6"')==1
ix=ix.replace('"20261217180000-requestpolish6"','"%s"'%BUILD)
open(R+'index-WguBc3sX.js','w').write(ix)
open(R+'app-version.json','w').write('{"buildId":"%s","builtAt":"2026-12-17T23:59:00.000Z"}'%BUILD)
print(newD,newR)
