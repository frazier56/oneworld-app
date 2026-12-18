import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:60],s.count(old))
    s=s.replace(old,new)
# 1 display-state fns + OWxd
rep('x=Number(L),c=[];','x=Number(L),OWxd=OWDS()==="ready"?x:0,c=[];')
rep('function OWPM(){','function OWRDY(){return RT&&!LG?OWQV8.price==="ready":owQs(!0,S,owRn)==="ready"}function OWDS(){const k=OWPSk();return k==="calc"&&OWRDY()&&x>0&&Number(p)===x?"ready":k}function OWLGW(){return!!(LG&&owQw(owQs(!0,S,owRn)))}function OWPM(){')
# 2 gate class list prices
rep('function OWQV(o){const q=','function OWQV(o){if(!OWRDY())return null;const q=')
rep('function OWTOTf(){return RT&&!LG&&!(S&&S.owStale)?owRTtotal(x,OWp2):null}','function OWTOTf(){return RT&&!LG&&!(S&&S.owStale)?owRTtotal(OWxd,OWp2):null}')
# 3 summary text
rep('x>0?W(x,l,!0):""].filter(Boolean)','OWxd>0?W(OWxd,l,!0):""].filter(Boolean)')
# 4 primary price line
rep('"data-empty":x>0||OWPSk()==="calc"||OWPSk()==="upd"?void 0:"1"','"data-empty":OWDS()==="ready"||OWDS()==="calc"||OWDS()==="upd"?void 0:"1"')
rep('className:"text-center font-extrabold"+(x>0?" ow-pr-amt":""),children:x>0?W(x,l,!0):OWPM()}),x>0&&OWUSDf(x)&&t.jsx("span",{"data-ow":"ride-usd",children:"≈ "+OWUSDf(x)})',
    'className:"text-center font-extrabold"+(OWxd>0?" ow-pr-amt":""),children:OWxd>0?W(OWxd,l,!0):OWPM()}),OWxd>0&&OWUSDf(OWxd)&&t.jsx("span",{"data-ow":"ride-usd",children:"≈ "+OWUSDf(OWxd)})')
rep('x>0&&OWFX&&t.jsx("p",{"data-ow":"ride-fx-line"','OWxd>0&&OWFX&&t.jsx("p",{"data-ow":"ride-fx-line"')
rep('x>0&&OWCTf()&&t.jsxs("p",{"data-ow":"ride-car-basis"','OWxd>0&&OWCTf()&&t.jsxs("p",{"data-ow":"ride-car-basis"')
rep('x>0&&t.jsx("p",{"data-ow":"ride-counter-note"','OWxd>0&&t.jsx("p",{"data-ow":"ride-counter-note"')
rep('x>0&&RT&&!LG&&OWTOTf()!=null&&t.jsxs("div",{"data-ow":"ride-rt-total"','OWxd>0&&RT&&!LG&&OWTOTf()!=null&&t.jsxs("div",{"data-ow":"ride-rt-total"')
# 5 return-leg (LG) stale guards
rep('if(ae(!0),j||c.length||OWQGr.current||!P||BZ.current)return;','if(ae(!0),j||c.length||OWQGr.current||OWLGW()||!P||BZ.current)return;')
rep('if(OWQGr.current||OWQ1r.current!=="ready"){OWW(','if(OWQGr.current||OWLGW()||OWQ1r.current!=="ready"){OWW(')
rep('||!UN&&OWONE&&OWQ1!=="ready"||','||!UN&&OWONE&&OWQ1!=="ready"||!UN&&OWLGW()||')
open(dst,'w',encoding='utf-8').write(s)
print('ok',len(s))
