#!/usr/bin/env python3
"""PROF1: one profile destination, no OneSocial "Coming soon", bigger footer photo.
usage: python3 prof1_patch.py <app-root> [--check]
Every edit must match exactly once, or nothing at all is written. Does not touch the build id."""
import sys,os
root=sys.argv[1];check="--check" in sys.argv
MAIN="index-WguBc3sX.js";FEED="WorldFeed-TfFrost2-ts2.js"
SOC='function owSocNow(p){const q=p.replace(/\\/+$/,"");return q===Ye.onesocial?Ye.onematch:q===Ye.onesocial+"/profile"?"/profile":null}function owSocTo(p){const k=p.split("/").filter(Boolean)[1]||"";return k==="people"||k==="search"?"/?lane=pros":k==="reviews"?"/profile":k==="post"?"/feed/post":k==="alerts"?mt.notificationsPath:"/"}'
E={MAIN:[
 # 1 the parked gate no longer shows "Coming soon" for OneSocial: it sends people on
 ('function Eu({product:e,children:t}){const{pathname:n}=ut(),r=!GR(e)', SOC+'function Eu({product:e,children:t}){const{pathname:n}=ut(),owN=e==="onesocial"?owSocNow(n):null,r=owN!==null||!GR(e)'),
 ('},[r]),r?a.jsx(a.Fragment,{children:t}):s===null?', '},[r]),owN?a.jsx(Qt,{to:owN,replace:!0}):r?a.jsx(a.Fragment,{children:t}):s===null?'),
 (':s?a.jsx(a.Fragment,{children:t}):a.jsx(Ke,{config:at[e],bare:!0,skipTerms:!0,publicPaths:[/^\\//],children:a.jsx(fz,{product:e})})}', ':s?a.jsx(a.Fragment,{children:t}):e==="onesocial"?a.jsx(Qt,{to:owSocTo(n),replace:!0}):a.jsx(Ke,{config:at[e],bare:!0,skipTerms:!0,publicPaths:[/^\\//],children:a.jsx(fz,{product:e})})}'),
 # 2 OneSocial footer goes straight to your own page
 ('{to:ce("onesocial","/profile"),labelKey:"profile",icon:"profile"}', '{to:"/profile",labelKey:"profile",icon:"profile"}'),
 # 3 public profile: a tap from the feed on yourself goes to your own page, once the session is known
 ('function aa(e){const{userId:t}=Lr(),[rp,srp]=m.useState(void 0);', 'function aa(e){const{userId:t}=Lr(),{loading:owL,userId:owU}=Ae(),owS=ut().state,owT=!!(owS&&owS.owTap),[rp,srp]=m.useState(void 0);'),
 ('if(t&&rp===void 0)return null;if(t&&rp&&rp!==e.product)return a.jsx(Qt,{to:we(rp,"/p/"+t)+(window.location.search||""),replace:!0});return a.jsx(rC,{...e},t??"none")}', 'if(owT&&!owL&&owU&&owU===t)return a.jsx(Qt,{to:"/profile",replace:!0});if(t&&rp===void 0||owT&&owL)return null;if(t&&rp&&rp!==e.product)return a.jsx(Qt,{to:we(rp,"/p/"+t)+(window.location.search||""),replace:!0});return a.jsx(rC,{...e},t??"none")}'),
 # 4 /social/p/<id> renders in the One World shell, never the old OneSocial one
 ('a.jsx(O,{path:`${Ye.onesocial}/world/:userId`,', 'a.jsx(O,{path:`${Ye.onesocial}/p/:userId`,element:a.jsx(OwSP,{})}),a.jsx(O,{path:`${Ye.onesocial}/world/:userId`,'),
 # 4b your own page: the footer learns which app holds it before the tap, so /profile does not stop on an empty screen first
 ('function iX(){const{loading:e,userId:t}=Ae(),[n,r]=m.useState(null);return m.useEffect(()=>{if(!t)return;let s=!0;return(async()=>{const o=new Set;try{const{data:l}=await C.from("member_identities").select("identity").eq("user_id",t);if(l==null||l.forEach(c=>c.identity&&o.add(c.identity)),!o.size){const{data:c}=await C.from("profiles").select("identity_kinds").eq("id",t).maybeSingle();Object.keys((c==null?void 0:c.identity_kinds)??{}).forEach(d=>o.add(d))}}catch{}const i=new Set([...o].map(l=>oX[l]).filter(Boolean));s&&r(o.size===1&&i.size===1?[...i][0]:"world")})(),()=>{s=!1}},[t]),e?null:t?n?n!=="world"?',
  'const OWHM={};async function owHome(t){const o=new Set;let ok=!0;try{const{data:l,error:x}=await C.from("member_identities").select("identity").eq("user_id",t);if(x&&(ok=!1),l==null||l.forEach(c=>c.identity&&o.add(c.identity)),!o.size){const{data:c,error:y}=await C.from("profiles").select("identity_kinds").eq("id",t).maybeSingle();y&&(ok=!1),Object.keys((c==null?void 0:c.identity_kinds)??{}).forEach(d=>o.add(d))}}catch{ok=!1}const i=new Set([...o].map(l=>oX[l]).filter(Boolean)),v=o.size===1&&i.size===1?[...i][0]:"world";return ok&&(OWHM[t]={v,at:Date.now()}),v}function owWarm(t){const h=OWHM[t];if(h&&(h.busy||Date.now()-h.at<15e3))return;h?h.busy=!0:OWHM[t]={busy:!0,at:0},owHome(t).finally(()=>{const q=OWHM[t];q&&(q.busy=!1)})}function iX(){const{loading:e,userId:t}=Ae(),[g,r]=m.useState(null),n=g||t&&OWHM[t]&&OWHM[t].v||null;return m.useEffect(()=>{if(!t)return;let s=!0;return owHome(t).then(v=>{s&&r(v)}),()=>{s=!1}},[t]),e?a.jsx(Rt,{}):t?n?n!=="world"?'),
 ('a.jsx(Dr,{product:"onejob",statsSlot:a.jsx(lA,{})})}):null:a.jsx(m0,{next:"/profile"})}', 'a.jsx(Dr,{product:"onejob",statsSlot:a.jsx(lA,{})})}):a.jsx(Rt,{}):a.jsx(m0,{next:"/profile"})}'),
 ('if(L)return null;if(u&&r===void 0)return null;if(u&&r&&r!==p.product)return a.jsx(Qt,{to:we(r,"/profile")', 'if(L||u&&r===void 0)return a.jsx(Rt,{});if(u&&r&&r!==p.product)return a.jsx(Qt,{to:we(r,"/profile")'),
 ('{userId:s,photoUrl:o,displayName:i}=Ae(),l=f5(),c=n??a.jsx(kt,{name:"profile",size:t});', '{userId:s,photoUrl:o,displayName:i}=Ae(),l=f5(),c=n??a.jsx(kt,{name:"profile",size:t});m.useEffect(()=>{OWHM.me=s||null,s&&owWarm(s)},[s]);'),
 ('element:a.jsx(Ke,{config:YZ,skipTerms:!0,publicPaths:["/profile"],children:a.jsx(iX,{})})', 'element:a.jsx(OwMe,{})'),
 ('const lX=()=>Y(()=>import("./platform-terms-', 'function OwMe(){const t=OWHM.me,v=t&&OWHM[t]&&OWHM[t].v;return v&&v!=="world"?a.jsx(Qt,{to:we(v,"/profile")+(window.location.search||""),replace:!0}):a.jsx(Ke,{config:YZ,skipTerms:!0,publicPaths:["/profile"],children:a.jsx(iX,{})})}function OwSP(){const{userId:t}=Lr(),l=ut(),tap=!!(l.state&&l.state.owTap),[g,sg]=m.useState(null),v=g&&g.t===t?g.v:void 0;m.useEffect(()=>{let ok=!0;(async()=>{if(tap){let me=OWHM.me;if(!me)try{const{data:q}=await C.auth.getSession();me=q&&q.session&&q.session.user&&q.session.user.id}catch{}if(me&&me===t)return"me"}let pr=null;try{const{data:q}=await C.from("profiles").select("signup_app").eq("id",t).maybeSingle();pr=q&&q.signup_app||null}catch{}return owProfileProduct(t,pr)})().then(x=>{ok&&sg({t,v:x||"none"})});return()=>{ok=!1}},[t,tap]);if(v===void 0)return a.jsxs("div",{"data-ow":"profile-loading","aria-busy":"true",className:"mx-auto min-h-screen max-w-2xl space-y-3 px-4 pt-24",children:[a.jsx("div",{className:"card h-28"}),a.jsx("div",{className:"card h-40"}),a.jsx("div",{className:"card h-40"})]});if(v==="me")return a.jsx(Qt,{to:"/profile",replace:!0});if(v!=="none"&&v!=="onesocial")return a.jsx(Qt,{to:we(v,"/p/"+t)+(l.search||""),replace:!0});return a.jsx(Ke,{config:YZ,skipTerms:!0,publicPaths:[/^\\/[a-z]+\\/p\\//],children:a.jsx(rC,{product:"onejob"},t??"none")})}const lX=()=>Y(()=>import("./platform-terms-'),
 # 5 footer photo size (phone footers only; the desktop rail is unchanged)
 ('function g5({active:e,size:t=25,glyph:n,onDark:r=!1}){', 'function g5({active:e,size:t=25,glyph:n,onDark:r=!1,big:owB=0}){'),
 ('if(l==="photo"){const d=t+4,', 'if(l==="photo"){const d=owB||t+4,'),
 ('size:d-2,rounded:"rounded-full",textSize:"text-[10px]",eager:!0', 'size:d-2,rounded:"rounded-full",textSize:owB?"text-[14px]":"text-[10px]",eager:!0'),
 ('S.icon==="profile"?a.jsx(g5,{active:P}):', 'S.icon==="profile"?a.jsx(g5,{active:P,big:40}):'),
],FEED:[
 ('var A,X;const x=s.useRef(null),j=t.slides&&', 'var A,X;const owMe=ot().userId,owGo=h=>owMe&&typeof h==="string"&&h.split("?")[0].endsWith("/p/"+owMe)?"/profile":h,x=s.useRef(null),j=t.slides&&'),
 ('e.jsx(xe,{to:t.who.href,tabIndex:-1,', 'e.jsx(xe,{to:owGo(t.who.href),state:{owTap:1},"data-ow":"who-photo",tabIndex:-1,'),
 ('e.jsx(xe,{to:t.who.href,"data-ow":"who",', 'e.jsx(xe,{to:owGo(t.who.href),state:{owTap:1},"data-ow":"who",'),
 ('e.jsx(xe,{to:t.href,"data-ow":"details",', 'e.jsx(xe,{to:owGo(t.href),state:{owTap:1},"data-ow":"details",'),
 ('onClick:()=>L(re("onesocial",`/p/${S.id}`))', 'onClick:()=>L(re("onesocial",`/p/${S.id}`),{state:{owTap:1}})'),
 ('onClick:()=>L(S.href)', 'onClick:()=>L(S.href,{state:{owTap:1}})'),
 ('L=S=>{qt(T),E(xt()),p(S)}', 'L=(S,o)=>{qt(T),E(xt()),p(S,o)}'),
 ('onOpen:l=>{V(!1),g(l)},onShowFeed', 'onOpen:(l,owO)=>{V(!1),g(l,owO)},onShowFeed'),
 ('e.jsx(xe,{to:"/profile","aria-label":f(r,"Profile","Perfil"),className:`ow-tap grid h-[42px] w-[42px] place-items-center', 'e.jsx(xe,{to:"/profile","aria-label":f(r,"Profile","Perfil"),className:`ow-tap grid h-11 w-11 place-items-center'),
 ('e.jsx(er,{active:!1,size:21,onDark:!0,', 'e.jsx(er,{active:!1,size:21,big:40,onDark:!0,'),
]}
out={}
for f,ed in E.items():
  p=os.path.join(root,f);s=open(p,encoding="utf-8",newline="").read()
  for i,(a,b) in enumerate(ed,1):
    n=s.count(a)
    if n!=1: sys.exit(f"STOP {f} edit {i}: expected 1 match, found {n}. Nothing written.")
    s=s.replace(a,b)
  out[p]=s
if not check:
  for p,s in out.items(): open(p,"w",encoding="utf-8",newline="").write(s)
print("ok",sum(map(len,E.values())),"edits","checked" if check else "written")
