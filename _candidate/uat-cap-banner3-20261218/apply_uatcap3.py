#!/usr/bin/env python3
"""UAT cap v3 + banner (uatcap3). Patches the built chunks in <repo dir> (default cwd). INDEPENDENT of other candidates:
works on any tree whose index still has the ca43d76b UAT chunk names (clock-kFmB-you.js, UatPortal-B-0k7bQ5.js, UatBar-DArjkH78.js),
including a tree that already carries the ride-form candidate's index edits. Usage: apply_uatcap3.py [repo_dir] [build_id]
It sets the updater constant u2 in index AND app-version.json to the same build id (default 20261218104500-uatcap3).
A second release that merges another candidate's index must re-run:  python3 set_build_id.py <new id>  then  python3 check_build_id.py"""
import hashlib, base64, json, re, os, sys
HERE=os.path.dirname(os.path.abspath(__file__))
root=sys.argv[1] if len(sys.argv)>1 else '.'
BID=sys.argv[2] if len(sys.argv)>2 else '20261218104500-uatcap3'
os.chdir(root)
def h(b): return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().replace('=','')[:8]
R=lambda p:open(p,encoding='utf-8').read()
CLK='clock-kFmB-you.js'; PRT='UatPortal-B-0k7bQ5.js'; BAR='UatBar-DArjkH78.js'; IDX='index-WguBc3sX.js'
prt=R(PRT); bar=R(BAR); idx=R(IDX)
clk=R(os.path.join(HERE,'clock3_src.js'))
def rep(s,a,b,cnt=1):
    assert s.count(a)==cnt,(a[:70],s.count(a)); return s.replace(a,b)
clk=re.sub(r'/\*.*?\*/','',clk,flags=re.S)
clk='\n'.join(l.rstrip() for l in clk.split('\n') if l.strip())
newclk='clock-'+h(clk.encode())+'.js'
prt=rep(prt,'from"./clock-kFmB-you.js"','from"./'+newclk+'"')
prt=rep(prt,'import{f as q,c as X,r as Z,s as ee,e as te,a as se}','import{f as q,c as X,r as Z,s as ee,e as te,a as se,K as CAPS}')
CAPMSG='s(t,"You\'ve reached today\'s 2 hours. See you tomorrow.","Ya completó sus 2 horas de hoy. Nos vemos mañana.")'
HISTMSG='s(t,"Couldn\'t check today\'s time. Check your connection and try again.","No pudimos revisar el tiempo de hoy. Revise su conexión e intente de nuevo.")'
prt=rep(prt,'else{const n=await se();n&&N(n)}','else{const n=await se();n&&N(n==="CAP"?'+CAPMSG+':n==="HIST"?'+HISTMSG+':n)}')
# (4a) the failed-End text is NOT stored in the message state any more: the live "Ending your shift..." line below is shown only while End is pending,
# so it disappears the moment the backend acknowledges. An acknowledged retry posts "Shift ended and saved." (effect below).
prt=rep(prt,'const n=await te();N(s(t,','const n=await te();X().endPending?N(null):N(s(t,')
prt=rep(prt,'p.useEffect(()=>{v()},[v]),Q(v);','p.useEffect(()=>{v()},[v]),Q(v);const PE=p.useRef(!1);p.useEffect(()=>{PE.current&&!o.endPending&&!o.sid&&N(s(t,"Shift ended and saved.","Turno terminado y guardado.")),PE.current=!!o.endPending},[o.endPending,o.sid]);')
tot='((o.todayBase||0)+o.activeSeconds)'
prt=rep(prt,'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),',
 'e.jsx("div",{className:"text-[28px] font-black tabular-nums",children:q(o.activeSeconds)}),'
 'e.jsx("div",{className:"text-[13px] font-bold tabular-nums opacity-75","data-ow":"uat-today",children:s(t,"Today: ","Hoy: ")+q('+tot+').slice(0,-3)+s(t," of 2:00"," de 2:00")}),'
 +tot+'>=6300&&'+tot+'<CAPS&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]",children:s(t,"15 minutes left today.","Quedan 15 minutos hoy.")}),'
 'o.capHit&&!o.sid&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-cap",children:'+CAPMSG+'}),'
 'o.histErr&&!o.sid&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-hist",children:s(t,"Couldn\'t load today\'s time. Retrying…","No pudimos cargar el tiempo de hoy. Reintentando…")}),'
 'o.endPending&&e.jsx("div",{className:"text-[13px] font-bold text-[#B45309]","data-ow":"uat-ending",children:s(t,"Ending your shift… we\'ll keep trying until it is saved.","Cerrando su turno… seguiremos intentando hasta guardarlo.")}),')
# (4b) no inactivity-pause copy while the shift is ending
prt=rep(prt,'o.sid?o.running?s(t,"On the clock","En turno")','o.sid?o.endPending?s(t,"Closing your shift","Cerrando su turno"):o.running?s(t,"On the clock","En turno")')
prt=rep(prt,'disabled:S,onClick:F,className:o.sid?$:R','disabled:S||(!o.sid&&o.capHit),onClick:F,className:o.sid?$:R')
newprt='UatPortal-'+h(prt.encode())+'.js'
bar=rep(bar,'./clock-kFmB-you.js','./'+newclk)
newbar='UatBar-'+h(bar.encode())+'.js'
idx=rep(idx,'"clock-kFmB-you.js"','"'+newclk+'"',idx.count('"clock-kFmB-you.js"'))
idx=idx.replace('./clock-kFmB-you.js','./'+newclk)
idx=idx.replace(PRT,newprt).replace(BAR,newbar)
idx=rep(idx,'||e==="/signin"||e.startsWith("/join")||e==="/reset")return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"',
 '||e==="/signin"||e.startsWith("/join")||e==="/reset"||/^\\/uat(\\/|$)/.test(e))return null;const l=()=>{s(!0);try{sessionStorage.setItem(n,"1")}catch{}};return a.jsxs(xp,{label:u(t,"Guest"')
# (1) updater constant = manifest build id, always set together
assert len(re.findall(r'const u2="[^"]*"',idx))==1
idx=re.sub(r'const u2="[^"]*"','const u2="'+BID+'"',idx)
for n,c in((newclk,clk),(newprt,prt),(newbar,bar)): open(n,'w',encoding='utf-8').write(c)
open(IDX,'w',encoding='utf-8').write(idx)
open('app-version.json','w').write(json.dumps({"buildId":BID,"builtAt":"2026-12-18T10:45:00.000Z"}))
print(newclk,newprt,newbar,BID)
