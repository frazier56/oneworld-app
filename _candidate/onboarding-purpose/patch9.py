c=open('/tmp/onb/ConnectScreen-D7ekVtD_.js',encoding='utf8').read()
def rep(old,new):
    global c
    assert c.count(old)==1,(old[:70],c.count(old)); c=c.replace(old,new)
rep('children:c!=null&&c.live?t(a,"Verify your world","Verifique su mundo"):t(a,"Connect your world","Conecte su mundo")','children:(Y??[]).length?c!=null&&c.live?t(a,"Verify your world","Verifique su mundo"):t(a,"Connect your world","Conecte su mundo"):t(a,"Add your social media","Agregue sus redes sociales")')
rep('c!=null&&c.live?e.jsxs("details",{className:"card !p-0","data-ow":"add-missing"','c!=null&&c.live&&(Y??[]).length?e.jsxs("details",{className:"card !p-0","data-ow":"add-missing"')
rep('return e.jsxs("div",{className:"space-y-4",children:[e.jsx(ve,{}),','return e.jsxs("div",{className:"space-y-4",children:[e.jsx(ve,{}),e.jsx("button",{type:"button","data-ow":"connect-back",onClick:()=>{history.length>1?history.back():location.assign("/join")},className:"inline-flex items-center gap-1.5 rounded-full border ow-edge px-3.5 py-2 text-[13px] font-bold",children:"‹ "+t(a,"Back","Atrás")}),')
open('/tmp/onb/ConnectScreen-ObzC1.js','w',encoding='utf8').write(c)
s=open('entry.p8.js',encoding='utf8').read()
assert s.count('ConnectScreen-D7ekVtD_.js')>=1
s=s.replace('ConnectScreen-D7ekVtD_.js','ConnectScreen-ObzC1.js')
open('entry.p9.js','w',encoding='utf8').write(s)
