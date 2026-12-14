import sys
s=open(sys.argv[1],encoding='utf8').read()
s=s.replace('className:"fixed inset-0 z-[90] overflow-y-auto px-5 py-8"','className:"fixed inset-0 z-[1000] overflow-y-auto px-5 py-8"')
s=s.replace("function obzClamp(","function obzDraft(e,t){try{return sessionStorage.getItem(\"ow-ob-\"+t+\":\"+e)||\"\"}catch{return\"\"}}function obzDraftSet(e,t,n){try{n?sessionStorage.setItem(\"ow-ob-\"+t+\":\"+e,n):sessionStorage.removeItem(\"ow-ob-\"+t+\":\"+e)}catch{}}function obzClamp(",1)
old='bio:ze.__bT?ze.bio:Oe&&Oe.bio||"",job:ze.__tch?ze.job:Oe&&Oe.job_title||""'
assert s.count(old)==1
s=s.replace(old,'bio:ze.__bT?ze.bio:obzDraft(y.current,"bio")||Oe&&Oe.bio||"",job:ze.__tch?ze.job:obzDraft(y.current,"job")||Oe&&Oe.job_title||""')
old='onChange:ae=>obzSP(Oe=>({...Oe,bio:ae,__bT:!0}))'
assert s.count(old)==1
s=s.replace(old,'onChange:ae=>{obzDraftSet(y.current,"bio",ae),obzSP(Oe=>({...Oe,bio:ae,__bT:!0}))}')
old='onChange:ae=>obzSP(Oe=>({...Oe,job:ae.target.value,__tch:!0}))'
assert s.count(old)==1
s=s.replace(old,'onChange:ae=>{obzDraftSet(y.current,"job",ae.target.value),obzSP(Oe=>({...Oe,job:ae.target.value,__tch:!0}))}')
# clear drafts after a successful save of about
old='if(c(!1),ze){p(ze);return}obzGo("setupLinks")'
assert s.count(old)==1
s=s.replace(old,'if(c(!1),ze){p(ze);return}obzDraftSet(y.current,"bio",""),obzDraftSet(y.current,"job",""),obzGo("setupLinks")')
open(sys.argv[2],'w',encoding='utf8').write(s); print('ok')
