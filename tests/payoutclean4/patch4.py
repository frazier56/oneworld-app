import re,os,glob,json,subprocess
A='/home/claude/pc3b/'
s=open(A+'LocalPayout-j9q8ZuPF-pl4.js').read()
# ---- writer helpers ----
old_w=s[s.index('function pwOwner(o){'):s.index('function pwLive(it){')]
s=s.replace(old_w,'function pwOwner(o){let t=PW.owners.get(o);t||(t={q:[],busy:!1,p:null,lastv:!1},PW.owners.set(o,t));return t}\n',1)
old=s[s.index('function pwEnq(o,it){'):s.index('const PW=')] if False else None
a=s.index('function pwEnq(o,it){'); b=s.index('\n',s.index('function pwPending(o){'))
new_enq='''function pwEnq(o,it){return new Promise(res=>{it.done=res;const t=pwOwner(o);t.lastv=it.v;t.q.push(it);pwPump(o)})}
function pwBusy(o){const t=PW.owners.get(o);return!!t&&(t.busy||t.q.length>0)}
function pwIntent(o){const t=PW.owners.get(o);return!!t&&t.lastv===!0}
function pwIdle(o){const t=PW.owners.get(o);return t&&(t.busy||t.q.length>0)&&t.p?t.p.then(()=>pwIdle(o),()=>pwIdle(o)):Promise.resolve()}'''
s=s[:a]+new_enq+s[b:]
# ---- hook ----
a=s.index('function q(a="onepay"){'); b=s.index('function oe(a){')
hook=r'''function q(a="onepay"){const{userId:r}=z(),[i,l]=n.useState(!1),[c,t]=n.useState(!1),[N,d]=n.useState(!0),[rd,sRd]=n.useState("load"),[wr,sWr]=n.useState("idle"),[tk,sTk]=n.useState(0),[ann,sAnn]=n.useState(""),uid=n.useRef(r),src=n.useRef(a),conf=n.useRef(null),opn=n.useRef(0),last=n.useRef(null),scope=n.useRef(null),rtry=n.useRef(!1);uid.current=r;src.current=a;n.useEffect(()=>{pwInit();const sc={alive:!0};scope.current=sc;rtry.current=!1;return()=>{sc.alive=!1}},[r,a]);n.useEffect(()=>{let u=!0;const my0=++opn.current,sc=scope.current;conf.current=null;last.current=null;sWr("idle");sAnn("");if(!r){t(!0);sRd("load");return}sRd("load");const ok=()=>u&&uid.current===r&&sc&&sc.alive,rd1=(gen,rev)=>m.rpc("my_payout_daily",{p_source:a}).then(({data:x,error:p})=>{if(!ok()||gen!==null&&PW.gen!==gen||opn.current!==rev)return;if(p){J(p)&&d(!1);sRd("err");t(!0);return}conf.current=x===!0;l(x===!0);sRd("ok");t(!0);if(rtry.current){rtry.current=!1;sAnn("loaded")}},()=>{ok()&&(gen===null||PW.gen===gen)&&opn.current===rev&&(sRd("err"),t(!0))});if(pwBusy(r)){const iv=pwIntent(r);conf.current=iv;l(iv);sRd("ok");t(!0);pwIdle(r).then(()=>{if(!ok()||opn.current!==my0)return;return rd1(PW.gen,opn.current)})}else rd1(null,my0);return()=>{u=!1}},[r,a,tk]);const g=n.useCallback(async u=>{const who=uid.current,sc=scope.current;if(!who||!sc||!sc.alive||conf.current===null)return!1;const my=++opn.current;last.current=u;l(u);sWr("pending");const gen=PW.gen,res=await pwEnq(who,{uid:who,v:u,scope:sc,gen});if(uid.current!==who||!sc.alive)return res==="ok";if(res==="ok"){conf.current=u;if(my===opn.current)sWr("ok");return!0}if(my!==opn.current)return!1;if(res==="dropped"){l(conf.current===!0);sWr("err");return!1}const g2=PW.gen,rr=await m.rpc("my_payout_daily",{p_source:src.current}).then(({data:x,error:p})=>p?{e:1}:{x:x===!0},()=>({e:1}));if(uid.current!==who||!sc.alive||PW.gen!==g2||my!==opn.current)return!1;if(rr.e){conf.current=null;sWr("idle");sRd("err");return!1}conf.current=rr.x;if(rr.x===u){sWr("ok");return!0}l(rr.x);sWr("err");return!1},[]),rr=n.useCallback(()=>{rtry.current=!0;sTk(x=>x+1)},[]),rw=n.useCallback(()=>{last.current!==null&&void g(last.current)},[g]);return{daily:i,ready:c,available:N,set:g,read:rd,write:wr,retryRead:rr,retryWrite:rw,ann:ann}}
'''
s=s[:a]+hook+s[b:]
# ---- ee gating ----
old='act=PAYOUT_AUTO_ACTIVE&&rdy,'
assert old in s
s=s.replace(old,'wr0=st?st.write:"idle",act=PAYOUT_AUTO_ACTIVE&&rdy&&wr0!=="pending"&&wr0!=="err",',1)
assert 'pwPending' not in s
open(A+'LocalPayout-j9q8ZuPF-pl5.js','w').write(s)
print('pl5',len(s))
