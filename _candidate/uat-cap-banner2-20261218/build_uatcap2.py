#!/usr/bin/env python3
"""UAT cap v2 + banner. Patches built chunks of main ca43d76b. Run from repo root.
New clock chunk = clock2_src.js (state machine). Portal patched for CAP/HIST/ending states. Banner unchanged from v1."""
import hashlib, base64, json
def h(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().replace('=','')[:8]
R=lambda p:open(p,encoding='utf-8').read()
CLK='clock-kFmB-you.js'; PRT='UatPortal-B-0k7bQ5.js'; BAR='UatBar-DArjkH78.js'; IDX='index-WguBc3sX.js'
prt=R(PRT); bar=R(BAR); idx=R(IDX)
clk=R('_candidate/uat-cap-banner2-20261218/clock2_src.js')
def rep(s,a,b,cnt=1):
    assert s.count(a)==cnt,(a[:70],s.count(a)); return s.replace(a,b)
# esbuild-free: strip comments/newlines safely (no template strings with // inside)
import re
clk=re.sub(r'/\*.*?\*/','',clk,flags=re.S)
clk='\n'.join(l.rstrip() for l in clk.split('\n') if l.strip())
newclk='clock-'+h(clk.encode())+'.js'
prt=rep(prt,'from"./clock-kFmB-you.js"','from"./'+newclk+'"')
prt=rep(prt,'import{f as q,c as X,r as Z,s as ee,e as te,a as se}','import{f as q,c as X,r as Z,s as ee,e as te,a as se,K as CAPS}')
CAPMSG='s(t,"You\'ve reached today\'s 2 hours. See you tomorrow.","Ya completó sus 2 horas de hoy. Nos vemos mañana.")'
HISTMSG='s(t,"Couldn\'t check today\'s time. Check your connection and try again.","No pudimos revisar el tiempo de hoy. Revise su conexión e intente de nuevo.")'
prt=rep(prt,'else{const n=await se();n&&N(n)}','else{const n=await se();n&&N(n==="CAP"?'+CAPMSG+':n==="HIST"?'+HISTMSG+':n)}')
prt=rep(prt,'const n=await te();N(s(t,','const n=await te();N(X().endPending?s(t,"We couldn\'t end your shift yet. We\'ll keep trying.","Aún no pudimos cerrar su turno. Seguiremos intentando."):s(t,')
tot='((o.todayBase||0)+o.activeSeconds)'
prt=rep(prt,'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),',
 'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),'
 'e.jsx("div",{className:"text-[13px] font-bold tabular-nums opacity-75","data-ow":"uat-today",children:s(t,"Today: ","Hoy: ")+q('+tot+').slice(0,-3)+s(t," of 2:00"," de 2:00")}),'
 +tot+'>=6300&&'+tot+'<CAPS&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]",children:s(t,"15 minutes left today.","Quedan 15 minutos hoy.")}),'
 'o.capHit&&!o.sid&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-cap",children:'+CAPMSG+'}),'
 'o.histErr&&!o.sid&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-hist",children:s(t,"Couldn\'t load today\'s time. Retrying…","No pudimos cargar el tiempo de hoy. Reintentando…")}),'
 'o.endPending&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-ending",children:s(t,"Ending your shift… we\'ll keep trying until it is saved.","Cerrando su turno… seguiremos intentando hasta guardarlo.")}),')
prt=rep(prt,'disabled:S,onClick:F,className:o.sid?$:R','disabled:S||(!o.sid&&o.capHit),onClick:F,className:o.sid?$:R')
newprt='UatPortal-'+h(prt.encode())+'.js'
bar=rep(bar,'./clock-kFmB-you.js','./'+newclk)
newbar='UatBar-'+h(bar.encode())+'.js'
idx=rep(idx,'"clock-kFmB-you.js"','"'+newclk+'"',idx.count('"clock-kFmB-you.js"'))
idx=idx.replace('./clock-kFmB-you.js','./'+newclk)
idx=idx.replace(PRT,newprt).replace(BAR,newbar)
idx=rep(idx,'||e==="/signin"||e.startsWith("/join")||e==="/reset")return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"',
 '||e==="/signin"||e.startsWith("/join")||e==="/reset"||/^\\/uat(\\/|$)/.test(e))return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"')
for n,c in((newclk,clk),(newprt,prt),(newbar,bar)): open(n,'w',encoding='utf-8').write(c)
open(IDX,'w',encoding='utf-8').write(idx)
open('app-version.json','w').write(json.dumps({"buildId":"20261218083000-uatcap2","builtAt":"2026-12-18T08:30:00.000Z"}))
print(newclk,newprt,newbar)
