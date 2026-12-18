#!/usr/bin/env python3
"""SAVEDPLACES9: per-selection saved-address provenance. Usage: apply_sp9.py Request-Sp8.js Request-Sp9.js"""
import sys
src,out=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    assert n==cnt,("expected %d got %d for %r"%(cnt,n,old[:90]))
    s=s.replace(old,new)
# R1 state, helpers, guard serializer
rep('OWSHsav=r.useRef(new Set()),OWSHis=x=>OWSHsav.current.has(String(x==null?"":x).trim()),OWSHgg=()=>{const o=OWGG();if(OWSHis(i))o.pu=null;if(OWSHis(u))o.dr=null;o.st=o.st.map((g,ix)=>OWSHis(d[ix])?null:g);return o},',
 'OWSHsv=r.useRef({pu:null,dr:null,s:{}}),OWSHrv=r.useRef({pu:0,dr:0}),OWSHr=(rl,x,ix)=>{const v=OWSHsv.current,t=String(x==null?"":x).trim(),n0=rl==="s"?(Object.keys(v.s).length?v.s[OWsid(ix)]:null):v[rl];return!!n0&&n0.l===t},OWSHc=(rl,sid)=>{const v=OWSHsv.current;let had=!1;if(rl==="s"){had=!!v.s[sid];delete v.s[sid]}else{had=!!v[rl];v[rl]=null;OWSHrv.current[rl]++;const gk=OWDG.current[rl];gk&&gk.id==="saved"&&delete OWDG.current[rl]}had&&setOWGT(x=>x+1)},OWSHrs=()=>{OWSHsv.current={pu:null,dr:null,s:{}};OWSHrv.current.pu++;OWSHrv.current.dr++},OWSHgg=()=>{const o=OWGG();if(OWSHr("pu",i))o.pu=null;if(OWSHr("dr",u))o.dr=null;o.st=o.st.map((g,ix)=>OWSHr("s",d[ix],ix)?null:g);return o},')
# R2 serializers
s=s.replace('OWSHis(i)','OWSHr("pu",i)').replace('OWSHis(u)','OWSHr("dr",u)').replace('OWSHis(lb)','OWSHr("pu",lb)')
rep('d.map(x=>OWSHis(x)?"":x)','d.map((x,ix)=>OWSHr("s",x,ix)?"":x)',2)
# R3 independent places pick (pickup)
rep('OWSHpl=p=>{OWSHqk.current++,OWSPpk(p)}','OWSHpl=p=>{OWSHqk.current++,OWSHc("pu"),OWSPpk(p)}')
# R4 selection pick: per-role selection state and revision
rep('OWSHpk=(rl,p)=>{p&&p.sv&&typeof p.label==="string"&&OWSHsav.current.add(p.label.trim());if(rl!=="pick"){OWSPpd(p);return}const lb=String(p.label).trim(),q=++OWSHqk.current;OWSPpk(p);if(!(Number.isFinite(p.lat)&&Number.isFinite(p.lng)))return;const ap=(g,fresh)=>{if(q!==OWSHqk.current||(!fresh&&OWLR.current.trim()!==lb))return;',
 'OWSHpk=(rl,p)=>{const ro=rl==="pick"?"pu":"dr",rv=++OWSHrv.current[ro],sv0=!!(p&&p.sv&&typeof p.label==="string");OWSHsv.current[ro]=sv0?{l:p.label.trim(),r:rv}:null;if(rl!=="pick"){OWSPpd(p,rv);return}const lb=String(p.label).trim(),q=++OWSHqk.current;OWSPpk(p);if(!(Number.isFinite(p.lat)&&Number.isFinite(p.lng)))return;const ap=(g,fresh)=>{if(q!==OWSHqk.current||rv!==OWSHrv.current.pu||(!fresh&&OWLR.current.trim()!==lb))return;')
# R5 delayed drop-off result
rep('OWSPpd=p=>{const lb=String(p.label).trim(),q=++OWSPdq.current;','OWSPpd=(p,rv)=>{const lb=String(p.label).trim(),q=++OWSPdq.current;')
rep('.then(c=>{if(q!==OWSPdq.current||OWSPur.current!==lb)return;const g=OWSPGD(p,c,P);','.then(c=>{if(q!==OWSPdq.current||OWSPur.current!==lb||(rv!=null&&rv!==OWSHrv.current.dr))return;const g=OWSPGD(p,c,P);')
rep('.catch(()=>{q===OWSPdq.current&&OWSPsdn(lb)})','.catch(()=>{q===OWSPdq.current&&(rv==null||rv===OWSHrv.current.dr)&&OWSPsdn(lb)})')
# R6-R7 drop-off independent edits
rep('OWSHzd=v=>{OWSPdq.current++,z(v)}','OWSHzd=v=>{OWSPdq.current++,OWSHc("dr"),z(v)}')
rep('onSelectParts:s=>{OWSPdq.current++;const fl=','onSelectParts:s=>{OWSPdq.current++;OWSHc("dr");const fl=')
# R8-R9 pickup independent edits
rep('onChange:s=>{OWSHqk.current++,U(s),OWT.current++,setPV(null),','onChange:s=>{OWSHqk.current++,OWSHc("pu"),U(s),OWT.current++,setPV(null),')
rep('if(!id||!fl)return;OWSHqk.current++;s.guard&&','if(!id||!fl)return;OWSHqk.current++;OWSHc("pu");s.guard&&')
# R10-R12 stops
rep('ox=OWSI.current.indexOf(sid);ox>=0&&s&&s.guard&&s.placeId&&fl&&','ox=OWSI.current.indexOf(sid);ox>=0&&s&&s.placeId&&OWSHc("s",sid);ox>=0&&s&&s.guard&&s.placeId&&fl&&')
rep('ox>=0&&N(y=>y.map((g,ie)=>ie===ox?n:g))','ox>=0&&(OWSHc("s",sid),N(y=>y.map((g,ie)=>ie===ox?n:g)))')
rep('OWsid(0);OWSI.current.splice(o,1);','OWsid(0);delete OWSHsv.current.s[OWSI.current[o]];OWSI.current.splice(o,1);')
# R13 route swap
rep('OWSHqk.current++,OWSPdq.current++,OWT.current++,setPV(OWdg?','OWSHqk.current++,OWSPdq.current++,(()=>{const v=OWSHsv.current,a0=v.pu;v.pu=v.dr;v.dr=a0;OWSHrv.current.pu++;OWSHrv.current.dr++})(),OWT.current++,setPV(OWdg?')
# R14 restores
rep('(OWSHqk.current++,OWSPdq.current++,U(UN.pu),','(OWSHqk.current++,OWSPdq.current++,OWSHrs(),U(UN.pu),')
rep('OWSHqk.current++,OWSPdq.current++;D.pu&&U(D.pu);','OWSHqk.current++,OWSPdq.current++,OWSHrs();D.pu&&U(D.pu);')
# R15 last-pickup restore, R16 pin unpin, R17 GPS fill
rep('OWSHqk.current++;OWT.current++;OWDG.current.pu={...g,_l:v.l.trim()};U(v.l);','OWSHqk.current++;OWSHc("pu");OWT.current++;OWDG.current.pu={...g,_l:v.l.trim()};U(v.l);')
rep('delete OWDG.current.pu;OWSHqk.current++;OWT.current++;U("");','delete OWDG.current.pu;OWSHqk.current++;OWSHc("pu");OWT.current++;U("");')
rep('return!1;OWSHqk.current++,OWT.current++,U(l),','return!1;OWSHqk.current++,OWSHc("pu"),OWT.current++,U(l),')
# R18 sign-out / owner change
rep('OWSHqk.current++,OWSPdq.current++,OWSHsav.current.clear()','OWSHqk.current++,OWSPdq.current++,OWSHrs()')
assert 'OWSHsav' not in s and 'OWSHis(' not in s, 'leftover'
open(out,'w',encoding='utf-8').write(s)
print('ok',len(s))
