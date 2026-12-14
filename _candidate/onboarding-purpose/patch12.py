P='/tmp/onb/index-DpAwH6VP.js'; C='/tmp/onb/ConnectScreen-ObzC1.js'
s=open(P).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
# 1 email code Back
rep('children:`${s("resendIn")} ${Xe}s`})]}),o==="phone"&&a.jsxs','children:`${s("resendIn")} ${Xe}s`}),a.jsx(Lt,{})]}),o==="phone"&&a.jsxs')
# 1 purpose Back
rep('children:s("continue")})]})})(),o==="tiles"&&','children:s("continue")}),a.jsx(Md,{onClick:()=>se("location"),disabled:l,"data-ow":"intent-exit",children:s("back")})]})})(),o==="tiles"&&')
# 2 persist picks
rep('obzPick=ae=>obzSS(Oe=>Oe.includes(ae)?Oe.filter(ze=>ze!==ae):Oe.length>=2?Oe:[...Oe,ae])',
    'obzPick=ae=>{const Oe=obzS.includes(ae)?obzS.filter(ze=>ze!==ae):obzS.length>=2?obzS:[...obzS,ae];obzSS(Oe),obzSet(y.current,"intent",Oe)}')
# 1 browser back from purpose + analytics effect addition
rep('obzFe=m.useEffect(','obzPop=m.useEffect(()=>{if(o!=="intent")return;try{window.history.pushState({owIntent:1},"")}catch{}const pp=()=>{se("location")};window.addEventListener("popstate",pp);return()=>window.removeEventListener("popstate",pp)},[o]),obzFe=m.useEffect(')
# 3 verify-later next to the no-code error
rep('a.jsx("p",{"data-ow":"sms-consent"','h&&/could not send the text|No pudimos enviar el SMS/.test(h)&&a.jsx(Md,{onClick:async()=>{p(null),c(!0);const ze=await ht({phone:H()});if(c(!1),ze){p(ze);return}se("name")},disabled:l,"data-ow":"sms-later",children:u(n,"Continue and verify later","Continúe y verifique después")}),a.jsx("p",{"data-ow":"sms-consent"')
# 5 whitespace in host
rep(',A=WE(f),M=I(A)',',A=WE(f),obzSp=p==="website"&&/^[^/?#]*\\s/.test(f.trim().replace(/^[a-z][a-z0-9+.-]*:\\/\\//i,"")),M=I(A)')
rep('Z=!S&&U&&!W','Z=!S&&U&&!obzSp&&!W')
rep('const obzBadUrl=p==="website"&&f.trim().length>0&&!U','const obzBadUrl=p==="website"&&f.trim().length>0&&(!U||obzSp)')
rep('children:obzBadUrl?u(n,"Cannot add website: URL is invalid","No se puede agregar el sitio: la URL no es válida")',
    'children:obzBadUrl?(obzSp?u(n,"Cannot add website: remove the spaces inside the address","No se puede agregar el sitio: quite los espacios dentro de la dirección"):u(n,"Cannot add website: URL is invalid","No se puede agregar el sitio: la URL no es válida"))')
rep('Q=async ie=>{_(""),E(!0)','Q=async ie=>{if(obzSp)return;_(""),E(!0)')
# 6 cancel pending media save on leave
rep('obzGo=ae=>{obzSet(y.current,ae,obzS)','obzGo=ae=>{window.__obzMt=(window.__obzMt||0)+1;obzSet(y.current,ae,obzS)')
rep('obzSPhBusy(!0),obzSPhErr(null);const obzU=y.current,','obzSPhBusy(!0),obzSPhErr(null);const obzTk=window.__obzMt||0,obzCx=()=>(window.__obzMt||0)!==obzTk,obzU=y.current,')
rep('for(const obzIt of obzPh){let obzOk=!1;try{const obzR=await EE(obzU,[obzIt.f],"",null,{identity:obzIt.post?obzId:null});obzOk=!!(obzR&&obzR.postId)}catch{}obzOk||obzRest.push(obzIt)}if(obzSPhBusy(!1),obzRest.length)',
    'for(const obzIt of obzPh){if(obzCx())break;let obzOk=!1;try{const obzR=await EE(obzU,[obzIt.f],"",null,{identity:obzIt.post?obzId:null,cancel:obzCx});obzOk=!!(obzR&&obzR.postId)}catch{}obzOk||obzRest.push(obzIt)}if(obzSPhBusy(!1),obzCx())return;if(obzRest.length)')
rep('return r==null||r({done:t.length,total:t.length,name:"",pct:null}),o.length?{postId:await Lb(e,o,n,s)','return r==null||r({done:t.length,total:t.length,name:"",pct:null}),o.length&&s.cancel&&s.cancel()?{postId:"",uploaded:0,failed:i}:o.length?{postId:await Lb(e,o,n,s)')
# 8 crop pointer robustness
rep('up:w=>{g.current.delete(w.pointerId)}}','up:w=>{g.current.delete(w.pointerId);try{w.currentTarget.releasePointerCapture(w.pointerId)}catch{}}}')
rep('onPointerCancel:v.up,className:"ow-edge relative','onPointerCancel:v.up,onLostPointerCapture:v.up,className:"ow-edge relative')
rep('a.jsx(Md,{onClick:()=>p({z:1,x:0,y:0}),disabled:!i,"data-ow":"photo-crop-reset",className:"!w-auto px-4",children:u(n,"Reset","Restablecer")})',
    'a.jsx("div",{onPointerUpCapture:()=>{i&&p({z:1,x:0,y:0})},style:{touchAction:"manipulation"},children:a.jsx(Md,{onClick:()=>p({z:1,x:0,y:0}),disabled:!i,"data-ow":"photo-crop-reset",className:"!w-auto px-4",children:u(n,"Reset","Restablecer")})})')
open(P,'w').write(s)
c=open(C).read()
a='onClick:()=>{history.length>1?history.back():location.assign("/join")}'
assert c.count(a)==1
b='onClick:()=>{try{for(const k of Object.keys(localStorage)){if(k.indexOf("ow-setup:")===0){const v=JSON.parse(localStorage.getItem(k)||"null");if(v&&v.away&&v.step==="setupFeed"){v.step="setupReviews";v.away=0;localStorage.setItem(k,JSON.stringify(v))}}}}catch{}history.length>1?history.back():location.assign("/join")}'
open(C,'w').write(c.replace(a,b))
print('ok')
