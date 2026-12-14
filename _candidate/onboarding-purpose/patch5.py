import re
s=open('entry.final.js',encoding='utf8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:60],s.count(old))
    s=s.replace(old,new)
rep('{id:"post",icon:"compose",to:we("onesocial","/post")','{id:"post",icon:"compose",to:"/feed/post"')
rep('{id:"connect",icon:"people",to:we("onesocial","/people")','{id:"connect",icon:"people",to:we("onesocial","/connect")')
rep('window.location.assign(va(we("onesocial","/post")))','window.location.assign(va("/feed/post"))')
rep('a.jsxs(fe,{to:we("onesocial","/people"),"data-ow":"world-connections"','a.jsxs(fe,{to:we("onesocial","/connect"),"data-ow":"world-connections"')
rep('import("./PostScreen-C0Wkm-rt.js")','import("./PostScreen-ObzV1.js")')
rep('a.jsx(O,{path:"/feed",element:','a.jsx(O,{path:"/feed/post",element:a.jsx(Ke,{config:mt,bare:!0,skipTerms:!0,children:a.jsx(m.Suspense,{fallback:a.jsx(Rt,{}),children:a.jsx(rX,{})})})}),a.jsx(O,{path:"/feed",element:')
open('entry.p5.js','w',encoding='utf8').write(s)
p=open('/tmp/onb/PostScreen-C0Wkm-rt.js',encoding='utf8').read()
assert p.count('y(H("onesocial"))')==1
open('/tmp/onb/PostScreen-ObzV1.js','w',encoding='utf8').write(p.replace('y(H("onesocial"))','y("/feed")'))
