import sys,shutil,os
A='/home/claude/next1/app/';F=A+'index-WguBc3sX.js'
s=open(F,encoding='utf-8').read()
if 'OW_NEXT' in s: sys.exit('already patched')
def ed(o,n):
  global s
  c=s.count(o)
  if c!=1: sys.exit(f'{c} matches: {o[:90]}')
  s=s.replace(o,n)
CORE=r'''/* next1: "What's next" once after sign-up. Switch it off here; sign-up then ends exactly as before. */const OW_NEXT=!0,owNxG=e=>{try{const t=JSON.parse(localStorage.getItem("ow-next:"+e)||"null");return t&&typeof t=="object"&&Date.now()-t.t<6048e5?t:null}catch{return null}},owNxP=(e,t)=>{try{localStorage.setItem("ow-next:"+e,JSON.stringify({...owNxG(e),...t,t:Date.now()}))}catch{}},owNxEv=()=>{try{window.dispatchEvent(new Event("ow-next"))}catch{}},owNxNew=e=>{try{OW_NEXT&&!localStorage.getItem("ow-next:"+e)&&owNxP(e,{st:"new"})}catch{}},owNxAny=()=>{try{for(let e=0;e<localStorage.length;e++){const t=localStorage.key(e);if(t&&t.indexOf("ow-next:")===0&&owNxG(t.slice(8))&&owNxG(t.slice(8)).st==="on")return!0}}catch{}return!1};
/* only a person whose sign-up just finished on this device has the "new" mark; everyone else goes on as before */function owNxB(e,t,n,r){if(!OW_NEXT||!e)return!1;const s=owNxG(e);if(!s||s.st!=="new")return!1;owNxP(e,{st:"on",k:t||null,R:n.filter(o=>!obzSoon(o)&&o!==t),s:"seen",at:window.location.pathname,...r});if(!owNxG(e)||owNxG(e).st!=="on")return!1;owNxEv();return!0}
function owNxMd(e){e.indexOf("/rides/vehicle")===0&&obzLs("s","oneride-mode","driver");e.indexOf("/rides/request")===0&&obzLs("s","oneride-mode","rider")}
function owNxRun(e,t){const n=owNxG(e);if(!n)return;const r=n.k,s=n.R||[],o=obzTile(r),i=c=>{owNxP(e,{st:"done"});window.location.assign(va(obzPk(c)))},l=c=>{const d=n.sd==="sale"?we("onesale","/list?form=1"):o.to;owNxMd(d);const h=obzGet(e);obzSet(e,"flow",[r,...s],1,{...n.sd?{side:n.sd}:null,...h&&h.d&&h.sel[0]===r?{d:h.d}:null});i(c||d)},c=(d,h)=>{s.length?obzSet(e,"setupNext",s,h?0:1):obzDel(e);owNxMd(d);i(d)};if(t==="home"){obzDel(e);i("/");return}if(t==="off"){n.dn?(owNxP(e,{st:"done"}),window.location.assign(va("/"))):o&&obzMk.includes(r)?l():o&&!n.ld?c(o.to):c("/",1);return}if(t==="profile"){o&&obzMk.includes(r)?l("/profile"):c("/profile");return}o&&obzMk.includes(r)?l():c(r==="job"?"/feed/post?mode=photo":r==="grow"?we("onebusiness","/services"):!o||r==="other"?"/feed":o.to)}
function OwNextHost(){const e=ut().pathname,[t,n]=m.useState(null),[r,s]=m.useState(null),[,o]=m.useState(0),i=m.useRef(null);
m.useEffect(()=>{if(!OW_NEXT)return;let l=!0;const c=async()=>{if(!owNxAny()){l&&s(null);return}try{const{data:d}=await C.auth.getSession(),h=d&&d.session&&d.session.user&&d.session.user.id,p=h&&owNxG(h);if(!l)return;if(!p||p.st!=="on"||sessionStorage.getItem("ow_real_admin_id")){s(null);return}s(h);o(g=>g+1)}catch{l&&s(null)}};void c();window.addEventListener("ow-next",c);window.addEventListener("pageshow",c);window.addEventListener("storage",c);return()=>{l=!1;window.removeEventListener("ow-next",c);window.removeEventListener("pageshow",c);window.removeEventListener("storage",c)}},[e]);
const l=r?owNxG(r):null,c=!!l&&l.st==="on",d=c&&l.act?l.act.split("?")[0]:null,h=!!d&&e.replace(/\/+$/,"")===d;
m.useEffect(()=>{if(!c||t||i.current)return;let p=!0;const g=()=>import("./OwNext-next1.js");i.current=1;g().catch(()=>new Promise(f=>setTimeout(f,1200)).then(()=>import("./OwNext-next1.js?r=1"))).then(f=>n(f)).catch(()=>{i.current=null;owNxRun(r,"off")});return()=>{p=!1}},[c,t,r]);
m.useEffect(()=>{if(!c||!d)return;if(h){l.in||owNxP(r,{in:1})}else if(l.in){owNxP(r,{act:null,in:0,at:e});o(p=>p+1)}},[c,d,h,e]);
if(!c||!t||/^\/(signin|reset|terms|privacy)(\/|$)/.test(e))return null;if(h)return a.jsx(t.Pill,{onGo:()=>{owNxP(r,{act:null,in:0});window.location.assign(va("/"))}});
if(!(e===l.at||l.in||/^\/(feed\/?|join\/?|yourworld\/?)?$/.test(e)))return null;const p=obzTile(l.k);return a.jsx(t.default,{uid:r,rec:l,api:{url:"https://app.oneworldlabs.ai"+tb(p?{onehome:"onerental",onematch:"onescore"}[p.app]||p.app:"onescore",r),co:obzTzCo()||/^co/.test(document.documentElement.lang||""),push:owNState,asked:()=>Date.now()-Number(Tr("ow.push-asked")||0)<36e5,ask:async()=>{const g=owPushP()?await window.owNativePushAsk():await q5(r);Or("ow.push-asked",String(Date.now()));owNReset();return g},put:g=>owNxP(r,g),run:g=>owNxRun(r,g),act:(g,f)=>{try{const y=JSON.parse(obzLs("g","ow-setup:"+r)||"null");y&&obzLs("s","ow-setup:"+r,JSON.stringify({...y,away:1}))}catch{}owNxP(r,{s:f,act:g,in:0});window.location.assign(va(g))}}},"nx-"+(l.at||""))}
'''
ed('function obzUuid(){',CORE+'function obzUuid(){')
# 1 the mark: only when sign-up has just finished on this device
ed('obzDid&&obzWelcomeOnce(ae.id)&&(async',"owNxNew(ae.id),obzDid&&obzWelcomeOnce(ae.id)&&(async")
# 2 the exits of sign-up
ed('if(!T){obzLand("/");return}obzStart(Op[0],R)','if(!T){if(owNxB(y.current,null,R,{ld:1}))return;obzLand("/");return}obzStart(Op[0],R)')
ed('obzStart=(k,R0,sd)=>{','obzStart=(k,R0,sd)=>{if(owNxB(y.current,k,R0,sd?{sd}:null))return;')
ed('window.__obzMt=(window.__obzMt||0)+1;p(null);se("setupNext")},obzMode=','window.__obzMt=(window.__obzMt||0)+1;p(null);se("setupNext");owNxB(y.current,k,R0,{dn:1})},obzMode=')
ed('obzAdSkip=()=>{const R=obzS.slice(1);','obzAdSkip=()=>{const R=obzS.slice(1);if(owNxB(y.current,obzS[0]||"grow",R,{ld:1}))return;')
# 3 remember that the start screen just asked about notifications
ed('g=(b,v)=>o(k=>({...k,[b]:v})),f=async b=>','g=(b,v)=>{b==="push"&&Or("ow.push-asked",String(Date.now()));o(k=>({...k,[b]:v}))},f=async b=>')
# 4 the host
ed('a.jsx(wq,{}),a.jsx(OwFpOffer,{})]','a.jsx(wq,{}),a.jsx(OwFpOffer,{}),a.jsx(OwNextHost,{})]')
open(F,'w',encoding='utf-8').write(s)
shutil.copy('/home/claude/next1/patch/OwNext-next1.js',A+'OwNext-next1.js')
print('ok')
