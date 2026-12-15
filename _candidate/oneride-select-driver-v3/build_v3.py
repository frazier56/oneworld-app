# Rebuilds the v3 client files from the v2 commit (f61fb02a) in the site root. Run from the site root.
import re,hashlib,base64,os,datetime,subprocess
def rep(s,a,b,cnt=1):
    assert s.count(a)==cnt,(a[:60],s.count(a)); return s.replace(a,b)
def h8(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest())[:8].decode()
helper='const OWFOC=s=>{if(s){window.__owPF=document.activeElement;try{s.focus()}catch{}}else{const p=window.__owPF;window.__owPF=null;setTimeout(()=>{const q=p&&p.isConnected&&p!==document.body?p:document.querySelector("[data-ow=ride-send]");q&&q.focus&&q.focus()},0)}},OWKD=e=>{const d=e.currentTarget;if(e.key==="Escape"){const b=d.querySelector("[data-ow=ride-confirm-cancel]");if(b){e.preventDefault();b.click()}return}if(e.key!=="Tab")return;const f=[...d.querySelectorAll("button,[href],input,select,textarea")].filter(x=>!x.disabled);if(!f.length)return;const a=document.activeElement,i=f.indexOf(a);if(e.shiftKey&&(a===d||i===0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(a===d||i===f.length-1)){e.preventDefault();f[0].focus()}};'
r=open('Request-OWv9x01a.js').read()
m=re.match(r'^(import[^;]*;)+',r); r=r[:m.end()]+helper+r[m.end():]
r=rep(r,'role:"alertdialog","aria-label":a(e,"Confirm drivers","Confirmar conductores"),"data-ow":"ride-confirm-set",','role:"alertdialog","aria-modal":"true",tabIndex:-1,ref:OWFOC,onKeyDown:OWKD,"aria-label":a(e,"Confirm drivers","Confirmar conductores"),"data-ow":"ride-confirm-set",')
r=rep(r,'onClick:()=>setOWCO(!1),className:"ow-tap ow-edge flex-1 rounded-full border px-3 py-2 text-[13.5px] font-bold",children:a(e,"Cancel","Cancelar")','onClick:()=>setOWCO(!1),"data-ow":"ride-confirm-cancel",className:"ow-tap ow-edge flex-1 rounded-full border px-3 py-2 text-[13.5px] font-bold",children:a(e,"Cancel","Cancelar")')
r=rep(r,'t.jsx("button",{type:"button",onClick:UN?UCk:oe,"aria-busy":j,','t.jsx("button",{type:"button","data-ow":"ride-send",onClick:UN?UCk:oe,"aria-busy":j,')
r=rep(r,'t.jsx("div",{className:"card ow-shimmer h-[62px] w-full","aria-busy":!0})','t.jsx("div",{role:"status","aria-live":"polite","aria-busy":!0,className:"card ow-shimmer h-[62px] w-full",children:t.jsx("span",{className:"sr-only",children:a(e,"Loading drivers…","Cargando conductores…")})})')
d=open('Drivers-Bs6Ipg1X.js').read()
d=rep(d,'e.jsxs("div",{className:"mt-4 space-y-2",children:[a===void 0&&OWST.st!=="err"&&[0,1,2].map(r=>e.jsx("div",{className:"card ow-shimmer h-[76px]"},r)),','e.jsxs("div",{className:"mt-4 space-y-2","aria-busy":a===void 0&&OWST.st!=="err"?"true":"false",children:[a===void 0&&OWST.st!=="err"&&e.jsx("p",{role:"status","aria-live":"polite",className:"sr-only",children:i(s,"Loading drivers…","Cargando conductores…")}),a===void 0&&OWST.st!=="err"&&[0,1,2].map(r=>e.jsx("div",{className:"card ow-shimmer h-[76px]","aria-hidden":"true"},r)),')
dn='Drivers-'+h8(d.encode())+'.js'; rn='Request-'+h8(r.encode())+'.js'
open(dn,'w').write(d); open(rn,'w').write(r)
e=open('index-DpAwH6VP.js').read()
e=rep(e,'Drivers-Bs6Ipg1X.js',dn,2); e=rep(e,'Request-OWv9x01a.js',rn,2)
now=datetime.datetime.now(datetime.timezone.utc)
bid=now.strftime('%Y%m%d%H%M%S')+'-sd3'
e=rep(e,'20261214190328-9a09e01',bid)
en='index-'+h8(e.encode())+'.js'
open(en,'w').write(e)
open('index-DpAwH6VP.js','w').write('export*from"./%s";\n'%en)   # old entry name stays as a re-export so cached chunks keep ONE shared module instance
for f in ('index.html','404.html'):
    t=open(f).read(); open(f,'w').write(rep(t,'index-DpAwH6VP.js',en))
open('app-version.json','w').write('{"buildId":"%s","builtAt":"%s"}'%(bid,now.strftime('%Y-%m-%dT%H:%M:%S.000Z')))
print(dn,rn,en,bid)
