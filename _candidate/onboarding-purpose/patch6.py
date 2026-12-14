import re
s=open('entry.p5.js',encoding='utf8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:70],s.count(old)); s=s.replace(old,new)
# 1 Back before Lt on setup steps (descending offsets)
i0=s.find('function Q5(')
pos=[m.start() for m in re.finditer(r'a\.jsx\(Lt,\{\}\)',s) if m.start()>i0]
assert len(pos)==11
prev={5:"tiles",6:"setupPhoto",7:"setupAbout",8:"setupLinks",9:"setupReviews",10:"setupFeed"}
for idx in sorted(prev,reverse=True):
    p=pos[idx]
    ins='a.jsx(Md,{onClick:()=>obzGo("%s"),disabled:l,"data-ow":"setup-back",children:s("back")}),'%prev[idx]
    s=s[:p]+ins+s[p:]
# 2 module-level map
mid='''const obzMid={onejob:{to:we("onejob","/qr"),en:"Jobs",es:"Trabajo"},oneevent:{to:we("oneevent","/events"),en:"Events",es:"Eventos"},onehome:{to:we("onerental","/list"),en:"Homes",es:"Inmuebles"},onepay:{to:we("onepay","/charge"),en:"Pay",es:"Pagos"},oneride:{to:we("oneride","/request"),en:"Rides",es:"Viajes"},oneagent:{to:we("oneagent","/partner"),en:"Agent",es:"Agente"},onebusiness:{to:we("onebusiness"),en:"My business",es:"Mi negocio"},onescore:{to:we("onescore","/score"),en:"My score",es:"Mi puntaje"},onematch:{to:we("onematch","/hub"),en:"Compatibility",es:"Compatibilidad"}},obzChoose=["onejob","oneevent","onehome","oneride","onepay"];
'''
rep('function obzTile(e){',mid+'function obzTile(e){')
# 3 completion card
a0=s.find('o==="setupNext"&&a.jsxs(a.Fragment,{children:[')
a1=s.find('h&&a.jsx("p",{role:"alert"',a0)
card='''o==="setupNext"&&a.jsxs(a.Fragment,{children:[a.jsxs("div",{className:"card space-y-4 rounded-3xl border-2 border-teal px-4 py-5","data-ow":"setup-done",role:"dialog","aria-label":u(n,"Setup complete","Configuración lista"),children:[a.jsx(za,{title:u(n,"You're all set","Todo listo"),sub:obzApps(obzS).length?u(n,"Where do you want to start?","¿Por dónde quiere empezar?"):u(n,"Open your profile or pick an app.","Abra su perfil o elija una app.")}),a.jsx("div",{"data-ow":"setup-to-profile",children:a.jsx(gt,{onClick:()=>obzLand("/yourworld"),disabled:l,children:u(n,"Take me to my profile","Llévame a mi perfil")})}),a.jsx("div",{className:"space-y-2","data-ow":"setup-actions",children:(obzApps(obzS).filter(ae=>obzMid[ae]).length?obzApps(obzS).filter(ae=>obzMid[ae]).slice(0,3):obzChoose).map(ae=>a.jsx("button",{type:"button",disabled:l,"data-ow":"setup-app-"+ae,onClick:()=>obzLand(obzMid[ae].to),className:"ow-tap card w-full rounded-2xl px-4 py-3.5 text-left text-[15px] font-bold",children:u(n,"Open "+obzMid[ae].en,"Abrir "+obzMid[ae].es)},ae))})]}),a.jsx(Md,{onClick:()=>obzGo("setupFeed"),disabled:l,"data-ow":"setup-back",children:s("back")}),a.jsx(Lt,{})]}),'''
s=s[:a0]+card+s[a1:]
# 4 no auto-land; Next goes to card
rep('m.useEffect(()=>{if(o!=="setupNext")return;const ae=obzMain(obzS);ae&&ae.to&&obzLand(ae.to)},[o]);','m.useEffect(()=>{if(!obzIs(o))return;try{const ae=window.history.state;(!ae||ae.obz!==o)&&window.history.pushState({obz:o},"")}catch{}},[o]),m.useEffect(()=>{const ae=Oe=>{try{const ze=Oe.state;if(ze&&typeof ze.obz=="string"&&obzIs(ze.obz)){obzGo(ze.obz);return}obzIs(o)&&window.history.pushState({obz:o},"")}catch{}};return window.addEventListener("popstate",ae),()=>window.removeEventListener("popstate",ae)},[o,obzS]);')
rep('obzEnd=()=>{const ae=obzMain(obzS);ae&&ae.to?obzLand(ae.to):obzGo("setupNext")}','obzEnd=()=>{obzGo("setupNext")}')
open('entry.p6.js','w',encoding='utf8').write(s)
