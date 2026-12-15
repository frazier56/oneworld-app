import re,hashlib,base64,json,sys,os
R='/tmp/tiles'
old='WorldFeed-CAaSDEif.js'
s=open(f'{R}/{old}',encoding='utf-8').read()
a=s.index('function Dr({onClose:t}){')
b=s.index('const Wt="translateY(72px)"')
seg=s[a:b]
new_seg='''function Dr({onClose:t}){const{lang:a}=$e(),n=f(a,"Where do you want to start?","¿Dónde quiere empezar?"),o=Cn.length;return s.useEffect(()=>{const r=i=>{i.key==="Escape"&&t()};return window.addEventListener("keydown",r),()=>window.removeEventListener("keydown",r)},[t]),e.jsx(ds,{label:n,onClose:t,children:e.jsx("div",{"data-ow":"app-tile-grid",style:{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"10px",width:"100%",maxWidth:"340px"},children:Cn.map((r,i)=>{const g=(o-1-i)*60,D=FNAT()&&r.to==="/pay",sub=D?f(a,"Coming soon","Muy pronto"):f(a,r.subEn,r.subEs);return e.jsxs(D?"div":xe,{...D?{"aria-disabled":!0,"data-coming-soon":"onepay"}:{to:r.to,autoFocus:i===o-1,"aria-label":f(a,r.en,r.es)+", "+sub,onClick:()=>{at("feed_app_tile_pick","onboarding",{app:r.en}),t()}},"data-ow-app-tile":r.en,className:`ow-pop ow-tile ow-tap text-white backdrop-blur-2xl backdrop-saturate-[1.8] active:scale-[.98]${D?" pointer-events-none opacity-60":""}`,style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"8px",minHeight:"104px",padding:"12px 4px",textAlign:"center",borderRadius:"22px",background:"linear-gradient(145deg,rgba(60,68,92,.62) 0%,rgba(18,22,36,.78) 55%,rgba(10,13,24,.86) 100%)",boxShadow:"inset 1.5px 1.5px 0 rgba(255,255,255,.55),inset 0 1px 6px rgba(255,255,255,.14),inset -1.5px -1.5px 0 rgba(0,0,0,.55),0 12px 32px rgba(0,0,0,.5)",animation:`ow-pop 520ms cubic-bezier(.2,.9,.25,1.15) ${g}ms both`,transformOrigin:"50% 100%"},children:[e.jsx("span",{className:"grid place-items-center rounded-2xl",style:{width:"48px",height:"48px",flexShrink:0,background:`radial-gradient(circle at 30% 25%,${r.hue}66,${r.hue}22 70%)`,boxShadow:`inset 1px 1px 0 rgba(255,255,255,.45),inset -1px -1px 0 rgba(0,0,0,.4),0 0 16px ${r.hue}66`},children:e.jsx("svg",{width:"30",height:"30",viewBox:"0 0 24 24",fill:"none",stroke:r.hue,strokeWidth:"2.2",style:{filter:`drop-shadow(0 0 5px ${r.hue}) drop-shadow(0 1px 1px rgba(0,0,0,.6))`},strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0,children:r.icon})}),e.jsxs("span",{style:{display:"flex",flexDirection:"column",alignItems:"center",gap:"2px",minWidth:0,maxWidth:"100%",textShadow:"0 1px 2px rgba(0,0,0,.5)"},children:[e.jsx("span",{style:{fontSize:"clamp(11px,3.5vw,14.5px)",fontWeight:900,lineHeight:1.15,letterSpacing:"-0.01em",whiteSpace:"nowrap"},children:f(a,r.en,r.es)}),D?e.jsx("span",{style:{fontSize:"10.5px",lineHeight:1.2,opacity:.85},children:sub}):null]})]},r.en)})})})}'''
s2=s[:a]+new_seg+s[b:]
h=base64.urlsafe_b64encode(hashlib.sha256(s2.encode()).digest()).decode()[:8].replace('=','')
newname=f'WorldFeed-{h}.js'
open(f'{R}/{newname}','w',encoding='utf-8').write(s2)
ent=open(f'{R}/index-WguBc3sX.js',encoding='utf-8').read()
assert ent.count(old)==2
ent=ent.replace(old,newname)
bid='20261215223000-train'; nb='20261216000000-tiles'
assert ent.count(bid)==1
ent=ent.replace(bid,nb)
open(f'{R}/index-WguBc3sX.js','w',encoding='utf-8').write(ent)
open(f'{R}/app-version.json','w').write(json.dumps({"buildId":nb,"builtAt":"2026-12-16T00:00:00.000Z"},separators=(',',':')))
print(newname)
