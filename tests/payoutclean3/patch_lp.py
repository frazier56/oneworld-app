import re,sys
src='/home/claude/pc3/app/LocalPayout-j9q8ZuPF-pc2.js'
dst='/home/claude/pc3/app/LocalPayout-j9q8ZuPF-pl4.js'
s=open(src).read()

# ---- writer + hook ----
writer=r'''const PW={gen:0,uid:void 0,init:!1,owners:new Map()};
function pwInit(){if(PW.init)return;PW.init=!0;try{m.auth.onAuthStateChange((ev,ses)=>{const id=ses&&ses.user?ses.user.id:null;(ev==="SIGNED_OUT"||id!==PW.uid)&&PW.gen++;PW.uid=id})}catch{}}
function pwOwner(o){let t=PW.owners.get(o);t||(t={q:[],busy:!1,p:null},PW.owners.set(o,t));return t}
function pwLive(it){return it.scope.alive&&it.gen===PW.gen}
async function pwRun(it){try{if(!pwLive(it))return"dropped";const{data:{session:se}}=await m.auth.getSession();if(!pwLive(it)||!se||!se.user||se.user.id!==it.uid||!se.access_token)return"dropped";const{error:p}=await m.rpc("set_payout_daily",{p_daily:it.v}).setHeader("Authorization","Bearer "+se.access_token);return p?"err":"ok"}catch{return"err"}}
function pwPump(o){const t=pwOwner(o);if(t.busy)return;const it=t.q.shift();if(!it){t.p=null;PW.owners.delete(o);return}t.busy=!0;t.p=pwRun(it).then(r=>{t.busy=!1;it.done(r);pwPump(o)},()=>{t.busy=!1;it.done("err");pwPump(o)})}
function pwEnq(o,it){return new Promise(res=>{it.done=res;pwOwner(o).q.push(it);pwPump(o)})}
function pwPending(o){const t=PW.owners.get(o);return t&&t.p?t.p.then(()=>0,()=>0):null}
'''
hook=r'''function q(a="onepay"){const{userId:r}=z(),[i,l]=n.useState(!1),[c,t]=n.useState(!1),[N,d]=n.useState(!0),[rd,sRd]=n.useState("load"),[wr,sWr]=n.useState("idle"),[tk,sTk]=n.useState(0),[ann,sAnn]=n.useState(""),uid=n.useRef(r),conf=n.useRef(null),opn=n.useRef(0),last=n.useRef(null),scope=n.useRef(null),rtry=n.useRef(!1);uid.current=r;n.useEffect(()=>{pwInit();const sc={alive:!0};scope.current=sc;rtry.current=!1;return()=>{sc.alive=!1}},[r,a]);n.useEffect(()=>{let u=!0;opn.current+=1;conf.current=null;last.current=null;sWr("idle");sAnn("");if(!r){t(!0);sRd("load");return}sRd("load");const pend=pwPending(r);m.rpc("my_payout_daily",{p_source:a}).then(({data:x,error:p})=>{if(!u||uid.current!==r)return;if(p){J(p)&&d(!1);sRd("err");t(!0);return}conf.current=x===!0;l(x===!0);sRd("ok");t(!0);if(rtry.current){rtry.current=!1;sAnn("loaded")}},()=>{u&&uid.current===r&&(sRd("err"),t(!0))});pend&&pend.then(()=>{if(!u||uid.current!==r||last.current!==null||conf.current===null)return;return m.rpc("my_payout_daily",{p_source:a}).then(({data:x,error:p})=>{if(p||!u||uid.current!==r||last.current!==null)return;conf.current=x===!0;l(x===!0)},()=>0)});return()=>{u=!1}},[r,a,tk]);const g=n.useCallback(async u=>{const who=uid.current,sc=scope.current;if(!who||!sc||!sc.alive||conf.current===null)return!1;const my=++opn.current;last.current=u;l(u);sWr("pending");const res=await pwEnq(who,{uid:who,v:u,scope:sc,gen:PW.gen});if(uid.current!==who||!sc.alive)return res==="ok";if(res==="ok"){conf.current=u;if(my===opn.current)sWr("ok")}else if(my===opn.current){l(conf.current===!0);sWr("err")}return res==="ok"},[]),rr=n.useCallback(()=>{rtry.current=!0;sTk(x=>x+1)},[]),rw=n.useCallback(()=>{last.current!==null&&void g(last.current)},[g]);return{daily:i,ready:c,available:N,set:g,read:rd,write:wr,retryRead:rr,retryWrite:rw,ann:ann}}
'''
a=s.index('function q(a="onepay"){')
b=s.index('function oe(a){')
s=s[:a]+writer+hook+s[b:]

# ---- ee component: focus, live region, confirmed gating ----
old='const{lang:l}=$(),rdy=!st||st.read==="ok",busy=st&&st.read==="load",wr=st?st.write:"idle",rb='
assert old in s
s=s.replace(old,'const{lang:l}=$(),sr=n.useRef(null),fs=()=>{const x=sr.current;x&&x.focus()},rdy=!st||st.read==="ok",act=PAYOUT_AUTO_ACTIVE&&rdy,busy=st&&st.read==="load",wr=st?st.write:"idle",rb=',1)
s=s.replace('onClick:()=>st.retryRead(),"data-ow":"payout-pref-retry-read"','onClick:()=>{st.retryRead(),fs()},"data-ow":"payout-pref-retry-read"',1)
s=s.replace('onClick:()=>st.retryWrite(),"data-ow":"payout-pref-retry-write"','onClick:()=>{st.retryWrite(),fs()},"data-ow":"payout-pref-retry-write"',1)
s=s.replace('line=e.jsx("span",{"aria-live":"polite",children:s(l,"Saving…","Guardando…")})','line=e.jsx("span",{children:s(l,"Saving…","Guardando…")})',1)
old='else if(wr==="ok"||st&&st.read==="ok"&&wr==="idle"&&PAYOUT_AUTO_ACTIVE)line=PAYOUT_AUTO_ACTIVE?(a?M(l):s(l,"Paid after each payment.","Se paga después de cada pago.")):wr==="ok"?s(l,"Payout preference saved.","Preferencia de pago guardada."):null;'
assert old in s
new='else if(wr==="ok"||st&&st.read==="ok"&&wr==="idle"&&act)line=act?(a?M(l):s(l,"Paid after each payment.","Se paga después de cada pago.")):wr==="ok"?s(l,"Payout preference saved.","Preferencia de pago guardada."):null;else if(st&&st.read==="ok"&&wr==="idle"&&st.ann==="loaded")line=e.jsx("span",{className:"sr-only",children:s(l,"Payout preference loaded.","Preferencia de pago cargada.")});'
s=s.replace(old,new,1)
old='children:PAYOUT_AUTO_ACTIVE?s(l,"Get paid once a day to lower your processing fees."'
assert old in s
s=s.replace(old,'children:act?s(l,"Get paid once a day to lower your processing fees."',1)
old='line&&e.jsx("div",{className:"m-0 mt-1 text-[12px] font-bold opacity-80","data-ow":"payout-schedule",children:line})'
assert old in s
s=s.replace(old,'e.jsx("div",{ref:sr,tabIndex:-1,role:"status","aria-live":"polite",className:line?"m-0 mt-1 text-[12px] font-bold opacity-80 outline-none":"m-0 outline-none","data-ow":"payout-schedule",children:line})',1)
old='"aria-label":PAYOUT_AUTO_ACTIVE?s(l,"Get paid once a day"'
assert old in s
s=s.replace(old,'"aria-label":act?s(l,"Get paid once a day"',1)

# PAYOUTCLEAN2 one-liner already present on main (pc2)
assert 'r&&u.daily&&PAYOUT_AUTO_ACTIVE&&e.jsxs(e.Fragment,{children:[" ",M(t)]})' in s
open(dst,'w').write(s)
print(len(s))
