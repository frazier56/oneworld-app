#!/usr/bin/env python3
"""UAT cap + banner candidate. Patches built chunks of main ca43d76b (overlay build).
Spec A: 2h/day active cap (Bogota day). Spec B: guest banner hidden on /uat.
Run from repo root. Emits new content-hashed clock/UatBar/UatPortal chunks, edits index in place."""
import hashlib, base64, re, sys, json, datetime
def h(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().replace('=','')[:8]
R=lambda p:open(p,encoding='utf-8').read()
CLK='clock-kFmB-you.js'; PRT='UatPortal-B-0k7bQ5.js'; BAR='UatBar-DArjkH78.js'; IDX='index-WguBc3sX.js'
clk=R(CLK); prt=R(PRT); bar=R(BAR); idx=R(IDX)
def rep(s,a,b,cnt=1):
    assert s.count(a)==cnt,(a[:60],s.count(a)); return s.replace(a,b)
# ---- clock: cap logic
clk=rep(clk,'let e={sid:b(),activeSeconds:0,running:!1};',
 'const CAP=7200;let e={sid:b(),activeSeconds:0,running:!1,todayBase:0,capHit:!1};let pr=0,pd=0,cs=!1;'
 'function dS(){const b=new Date(Date.now()-18e6);return Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())+18e6}'
 'async function lP(){try{const{data:u}=await c.auth.getUser(),id=u&&u.user&&u.user.id;if(!id)return;const d=dS(),{data:t,error:x}=await c.from("uat_sessions").select("id,active_seconds").eq("tester_id",id).gte("started_at",new Date(d).toISOString());if(x||!t)return;pr=t.filter(z=>z.id!==e.sid).reduce((a,z)=>a+(Number(z.active_seconds)||0),0);pd=d;i({todayBase:pr})}catch{}}'
 'async function cK(){if(cs||!e.sid)return;cs=!0;const t=e.sid;try{await c.rpc("uat_end_shift",{p_session:t})}catch{}S();i({capHit:!0});cs=!1}')
# beat: re-load prior on day change, enforce cap after server seconds
clk=rep(clk,'s=Number(u)||0,i({activeSeconds:s,running:!0})}',
 's=Number(u)||0,i({activeSeconds:s,running:!0}),pd!==dS()&&await lP(),pr+s>=CAP&&cK()}')
# ticker: local second increment also checks cap
clk=rep(clk,'n&&e.activeSeconds<s+35&&i({activeSeconds:e.activeSeconds+1})}',
 'n&&e.activeSeconds<s+35&&(i({activeSeconds:e.activeSeconds+1}),pr+e.activeSeconds>=CAP&&cK())}')
# resume: load prior
clk=rep(clk,'function L(){!e.sid||r!=null||(_(),','function L(){!e.sid||r!=null||(lP(),_(),')
# start: load prior first, refuse at cap
clk=rep(clk,'async function C(){const{data:t,error:n}=await c.rpc("uat_start_shift");',
 'async function C(){await lP();if(pr>=CAP)return i({capHit:!0}),"CAP";const{data:t,error:n}=await c.rpc("uat_start_shift");')
clk=rep(clk,'(g(String(t)),s=0,i({sid:String(t),activeSeconds:0,running:!0}),_(),null)','(g(String(t)),s=0,i({sid:String(t),activeSeconds:0,running:!0,capHit:!1}),_(),null)')
clk=rep(clk,'export{C as a,','export{CAP as K,C as a,')
newclk='clock-'+h(clk.encode())+'.js'
# ---- portal: card shows Today X of 2:00, notice at 1:45, blocks start at cap
prt=rep(prt,'from"./clock-kFmB-you.js"','from"./'+newclk+'"')
prt=prt.replace('import{f as q,c as X,r as Z,s as ee,e as te,a as se}','import{f as q,c as X,r as Z,s as ee,e as te,a as se,K as CAPS}',1)
assert 'CAPS' in prt
prt=rep(prt,'else{const n=await se();n&&N(n)}','else{const n=await se();n&&N(n==="CAP"?s(t,"You\'ve reached today\'s 2 hours. See you tomorrow.","Ya completó sus 2 horas de hoy. Nos vemos mañana."):n)}')
prt=rep(prt,'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),',
 'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),'
 'e.jsx("div",{className:"text-[13px] font-bold tabular-nums opacity-75","data-ow":"uat-today",children:s(t,"Today: ","Hoy: ")+q((o.todayBase||0)+o.activeSeconds).slice(0,-3)+s(t," of 2:00"," de 2:00")}),'
 '((o.todayBase||0)+o.activeSeconds)>=6300&&((o.todayBase||0)+o.activeSeconds)<CAPS&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]",children:s(t,"15 minutes left today.","Quedan 15 minutos hoy.")}),'
 'o.capHit&&!o.sid&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]",children:s(t,"You\'ve reached today\'s 2 hours. See you tomorrow.","Ya completó sus 2 horas de hoy. Nos vemos mañana.")}),')
prt=rep(prt,'disabled:S,onClick:F,className:o.sid?$:R','disabled:S||(!o.sid&&o.capHit),onClick:F,className:o.sid?$:R')
newprt='UatPortal-'+h(prt.encode())+'.js'
# ---- bar imports clock too
bar=rep(bar,'./clock-kFmB-you.js','./'+newclk)
newbar='UatBar-'+h(bar.encode())+'.js'
# ---- index: references to chunk names + banner route check
idx=rep(idx,'"clock-kFmB-you.js"','"'+newclk+'"',idx.count('"clock-kFmB-you.js"'))
idx=idx.replace('./clock-kFmB-you.js','./'+newclk)
idx=idx.replace(PRT,newprt).replace(BAR,newbar)
idx=rep(idx,'||e==="/signin"||e.startsWith("/join")||e==="/reset")return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"',
 '||e==="/signin"||e.startsWith("/join")||e==="/reset"||/^\\/uat(\\/|$)/.test(e))return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"')
for n,c in((newclk,clk),(newprt,prt),(newbar,bar)): open(n,'w',encoding='utf-8').write(c)
open(IDX,'w',encoding='utf-8').write(idx)
ver={"buildId":"20261218073000-uatcap1","builtAt":"2026-12-18T07:30:00.000Z"}
open('app-version.json','w').write(json.dumps(ver))
print(newclk,newprt,newbar)
