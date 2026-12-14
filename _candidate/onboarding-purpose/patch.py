import sys,re
src=sys.argv[1]; dst=sys.argv[2]
s=open(src,encoding="utf8").read()

# 1. remove "What brings you here?" block from step 7
a0=s.index('a.jsxs("div",{"data-ow":"signup-identity",children:[')
a1=s.index('a.jsxs("label",{className:"ow-onboarding-agreement',a0)
assert a1>a0 and a1-a0<2000
s=s[:a0]+s[a1:]

# 2. new tile + categories
old_end='skip:!1}],obzSteps=["setupPhoto"'
assert s.count(old_end)==1
s=s.replace(old_end,'skip:!1},{key:"other",app:"onescore",kind:"",en:"Something else",es:"Otra cosa",dEn:"Start with your score and look around",dEs:"Empiece con su puntaje y explore",to:we("onescore"),skip:!1}],obzSteps=["setupPhoto"')
cats='''const obzCats=[{key:"events",en:"Events",es:"Eventos",dEn:"Find or host events",dEs:"Encuentre u organice eventos",items:["findevent","listevent"]},{key:"rides",en:"Rides",es:"Viajes",dEn:"Get a ride or drive",dEs:"Pida un viaje o maneje",items:["ride","drive"]},{key:"realestate",en:"Real estate",es:"Inmuebles",dEn:"Rent, buy or list a place",dEs:"Arriende, compre o publique un lugar",items:["findprop","listprop"]},{key:"jobs",en:"Jobs and hiring",es:"Trabajo y contratación",dEn:"Find work or hire someone",dEs:"Busque trabajo o contrate",items:["job","hire"]},{key:"payments",en:"Payments",es:"Pagos",dEn:"Pay someone or get paid",dEs:"Pague o reciba pagos",items:["pay","paid"]},{key:"business",en:"My business",es:"Mi negocio",dEn:"Advertise and get customers",dEs:"Anúnciese y consiga clientes",items:["grow"]},{key:"credibility",en:"Social credibility",es:"Credibilidad social",dEn:"Test, see or improve your score",dEs:"Pruebe, vea o mejore su puntaje",items:["social","score","improve"]},{key:"other",en:"Other",es:"Otro",dEn:"Become an agent, or something else",dEs:"Sea agente u otra cosa",items:["agent","other"]}];
'''
assert s.count("function Q5(")==1
s=s.replace("function Q5(",cats+"function Q5(",1)

# 3. state
st='[obzF,obzSF]=m.useState(null),'
assert s.count(st)==1
s=s.replace(st,st+'[obzCat,obzSC]=m.useState(null),')

# 4. render
r0=s.index('o==="intent"&&a.jsxs(a.Fragment,{children:[a.jsx(za,{title:u(n,"What do you want to do?"')
endmark='children:s("continue")})]}),'
r1=s.index(endmark,r0)+len(endmark)
tile='''obzT=ae=>{const Oe=obzS.includes(ae.key),ze=!Oe&&obzS.length>=2;return a.jsxs("button",{type:"button",role:"checkbox","aria-checked":Oe,"aria-disabled":ze,"data-ow":"intent-"+ae.key,onClick:()=>obzPick(ae.key),className:`ow-tap flex w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${Oe?"border-teal bg-teal/10":"ow-edge card"} ${ze?"opacity-40":""}`,children:[a.jsx("span",{"aria-hidden":"true",className:`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-[14px] font-extrabold ${Oe?"border-teal bg-teal text-white":"ow-edge"}`,children:Oe?"✓":""}),a.jsxs("span",{className:"min-w-0",children:[a.jsx("span",{className:"block text-[15px] font-bold leading-tight",children:u(n,ae.en,ae.es)}),a.jsx("span",{className:"block text-[12.5px] leading-snug opacity-65",children:u(n,ae.dEn,ae.dEs)})]})]},ae.key)}'''
# inline IIFE-free version: use a local arrow via immediately-invoked function to keep single expression
new='''o==="intent"&&(()=>{const obzC=obzCat?obzCats.find(ae=>ae.key===obzCat):null,obzT=ae=>{const Oe=obzS.includes(ae.key),ze=!Oe&&obzS.length>=2;return a.jsxs("button",{type:"button",role:"checkbox","aria-checked":Oe,"aria-disabled":ze,"data-ow":"intent-"+ae.key,onClick:()=>obzPick(ae.key),className:`ow-tap flex w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${Oe?"border-teal bg-teal/10":"ow-edge card"} ${ze?"opacity-40":""}`,children:[a.jsx("span",{"aria-hidden":"true",className:`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-[14px] font-extrabold ${Oe?"border-teal bg-teal text-white":"ow-edge"}`,children:Oe?"✓":""}),a.jsxs("span",{className:"min-w-0",children:[a.jsx("span",{className:"block text-[15px] font-bold leading-tight",children:u(n,ae.en,ae.es)}),a.jsx("span",{className:"block text-[12.5px] leading-snug opacity-65",children:u(n,ae.dEn,ae.dEs)})]})]},ae.key)};return obzC?a.jsxs(a.Fragment,{children:[a.jsx(za,{title:u(n,obzC.en,obzC.es),sub:u(n,"Choose up to 2. "+obzS.length+" of 2 chosen.","Elija hasta 2. "+obzS.length+" de 2 elegidos.")}),a.jsx("div",{className:"space-y-2",role:"group","data-ow":"intent-sub","data-cat":obzC.key,children:obzC.items.map(ae=>obzT(obzTile(ae)))}),a.jsx(gt,{onClick:()=>obzGo("tiles"),disabled:!obzS.length,children:s("continue")}),a.jsx(Md,{onClick:()=>obzSC(null),disabled:l,"data-ow":"intent-back",children:s("back")})]}):a.jsxs(a.Fragment,{children:[a.jsx(za,{title:u(n,"What do you want to do?","¿Qué quiere hacer?"),sub:u(n,"Pick a topic, then choose up to 2.","Elija un tema y luego hasta 2.")}),a.jsx("div",{className:"space-y-2",role:"group","data-ow":"intent-cats",children:obzCats.map(ae=>{const Oe=ae.items.filter(ze=>obzS.includes(ze)).length;return a.jsxs("button",{type:"button","data-ow":"intent-cat-"+ae.key,"aria-label":u(n,ae.en,ae.es)+(Oe?", "+Oe+u(n," chosen"," elegido(s)"):""),onClick:()=>obzSC(ae.key),className:`ow-tap flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${Oe?"border-teal bg-teal/10":"ow-edge card"}`,children:[a.jsxs("span",{className:"min-w-0 flex-1",children:[a.jsx("span",{className:"block text-[15px] font-bold leading-tight",children:u(n,ae.en,ae.es)}),a.jsx("span",{className:"block text-[12.5px] leading-snug opacity-65",children:u(n,ae.dEn,ae.dEs)})]}),Oe?a.jsx("span",{className:"grid h-6 min-w-6 place-items-center rounded-full bg-teal px-1.5 text-[12px] font-extrabold text-white","aria-hidden":"true",children:Oe}):null,a.jsx("span",{"aria-hidden":"true",className:"text-[20px] leading-none opacity-50",children:"›"})]},ae.key)})}),obzS.length?a.jsx("p",{className:"text-[13px] opacity-70","data-ow":"intent-summary",children:u(n,"Chosen: ","Elegido: ")+obzS.map(ae=>{const Oe=obzTile(ae);return u(n,Oe.en,Oe.es)}).join(", ")}):null,a.jsx(gt,{onClick:()=>obzGo("tiles"),disabled:!obzS.length,children:s("continue")})]})})(),'''
s=s[:r0]+new+s[r1:]
open(dst,"w",encoding="utf8").write(s)
print("ok",len(s))
