#!/usr/bin/env python3
# Re-runnable: python3 apply_pick.py <repo_dir> [component_js]
# Applies MYCAR-PICK (make/model type-ahead pickers) onto the repo's CURRENT My car chunk.
import sys,re,os,hashlib,json,base64
R=sys.argv[1]; COMP=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'pick_component.js')
BUILD='20261218440000-oneridemycarpick'
host_p=os.path.join(R,'index-WguBc3sX.js'); man_p=os.path.join(R,'app-version.json')
host=open(host_p,encoding='utf8').read()
m=re.search(r'import\("\./(Vehicle-[A-Za-z0-9_-]+\.js)"\)',host)
assert m,'no Vehicle import in host'
cur=m.group(1); src=open(os.path.join(R,cur),encoding='utf8').read()
if 'function OwPick(' in src:
    print('ALREADY APPLIED on',cur); sys.exit(0)
assert 'function OwType(' in src,'current My car chunk is not the combo2 chunk (OwType missing): release combo2-int2 first'
comp=open(COMP,encoding='utf8').read().rstrip('\n')+'\n'
def rep(s,old,new,n=1):
    assert s.count(old)==n,('anchor count',s.count(old),old[:70])
    return s.replace(old,new)
s=src
s=rep(s,'function ie(){',comp+'function ie(){')
helpers=r'''const[okm,setOkm]=l.useState({mk:"",mu:!1,md:"",du:!1}),rr=l.useRef(r),okr=l.useRef(okm);rr.current=r;okr.current=okm;
const setOk=pt=>{okr.current={...okr.current,...pt};setOkm(okr.current)};
const yrV=R=>{const n=Number(R.year);return Number.isInteger(n)&&n>=1980&&n<=A?n:null};
const accF=(f,R)=>{const O=okr.current,tx=f==="make"?R.make:R.model,nn=owSq(tx);if(!nn)return null;const ok=f==="make"?O.mk:O.md;if(ok&&ok===nn)return(f==="make"?O.mu:O.du)?"u":"l";if(c&&owSq(f==="make"?c.make:c.model)===nn)return"l";return null};
const mkA=accF("make",r),mdA=mkA?accF("model",r):null;
const pickMake=o=>{const R=rr.current,had=R.model,nk=owSq(o.label),same=okr.current.mk===nk;setOk({mk:nk,mu:!1});p(f=>({...f,make:o.label}));rr.current={...rr.current,make:o.label};h(!1);d(null);if(same)return;if(had&&had.trim()){owExact("model",o.label,had,yrV(R)).then(x=>{if(x.ok)setOk({md:owSq(x.label),du:!1});else if(!x.err){p(f=>f.model===had?{...f,model:""}:f);setOk({md:"",du:!1})}})}else setOk({md:"",du:!1})};
const notMake=tx=>{const same=okr.current.mk===owSq(tx);setOk({mk:owSq(tx),mu:!0});if(!same){setOk({md:"",du:!1});p(f=>({...f,make:tx,model:""}))}h(!1);d(null)};
const pickModel=o=>{setOk({md:owSq(o.label),du:!1});p(f=>({...f,model:o.label}));rr.current={...rr.current,model:o.label};h(!1);d(null)};
const notModel=tx=>{setOk({md:owSq(tx),du:!0});h(!1);d(null)};
const owGate=async()=>{const R=rr.current,y=yrV(R);let m1=accF("make",R);if(!m1){const x=await owExact("make","",R.make,0);if(x.ok){setOk({mk:owSq(x.label),mu:!1});p(f=>({...f,make:x.label}));rr.current={...rr.current,make:x.label};m1="l"}else if(x.err){setOk({mk:owSq(R.make),mu:!0});m1="u"}else return t(e,"Pick the make from the list, or choose Not listed - ask admin.","Elija la marca de la lista, o elija No aparece - preguntar al administrador.")}
const R2=rr.current;let m2=accF("model",R2);if(!m2){const x=m1==="u"?{ok:!1}:await owExact("model",R2.make,R2.model,y);if(x.ok){setOk({md:owSq(x.label),du:!1});p(f=>({...f,model:x.label}));rr.current={...rr.current,model:x.label};m2="l"}else if(x.err){setOk({md:owSq(R2.model),du:!0});m2="u"}else return t(e,"Pick the model from the list, or choose Not listed - ask admin.","Elija el modelo de la lista, o elija No aparece - preguntar al administrador.")}
return null};
'''
s=rep(s,'async function _(s){',helpers+'async function _(s){')
s=rep(s,'v(!0),d(null);try{const f=await U(o,{year:n,make:r.make,model:r.model,','v(!0),d(null);try{const gm=await owGate();if(gm){d(gm);return}const f=await U(o,{year:n,make:rr.current.make,model:rr.current.model,')
need_en='Pick from the list, or choose Not listed - ask admin.';need_es='Elija de la lista, o elija No aparece - preguntar al administrador.'
mk='a.jsx(OwPick,{e:e,id:"ride-make",label:t(e,"Make","Marca"),value:r.make,placeholder:"Toyota",accepted:!!mkA,unlisted:mkA==="u",kindKey:"make",loadFn:q=>owPickLoad("make","",0,q),onText:v=>L("make",v),onPick:pickMake,onNot:notMake,needMsg:t(e,"%s","%s")})'%(need_en,need_es)
md='a.jsx(OwPick,{e:e,id:"ride-model",label:t(e,"Model","Modelo"),value:r.model,placeholder:mkA?"Corolla":t(e,"Pick the make first","Primero elija la marca"),disabled:!mkA,accepted:!!mdA,unlisted:mdA==="u",kindKey:"model|"+owSq(r.make)+"|"+(yrV(r)||0)+"|"+(mkA==="u"?"u":"l"),loadFn:q=>mkA==="u"?Promise.resolve({items:[]}):owPickLoad("model",r.make,yrV(r),q),onText:v=>L("model",v),onPick:pickModel,onNot:notModel,needMsg:t(e,"%s","%s")})'%(need_en,need_es)
s=rep(s,'b("make",t(e,"Make","Marca"),{maxLength:40,autoComplete:"off",placeholder:"Toyota"})',mk)
s=rep(s,'b("model",t(e,"Model","Modelo"),{maxLength:40,autoComplete:"off",placeholder:"Corolla"})',md)
s=rep(s,'a.jsx(OwType,{e:e,r:r,MK:MK,c:c})','a.jsx(OwType,{e:e,r:{...r,make:mkA?r.make:"",model:mdA?r.model:""},MK:MK,c:c})')
sha=hashlib.sha1(s.encode()).digest()
al='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
nm='Vehicle-'+''.join(al[b%62] for b in sha[:8])+'.js'
open(os.path.join(R,nm),'w',encoding='utf8').write(s)
assert host.count('Vehicle-'+cur[8:-3]+'.js')==2,('host refs',host.count(cur))
host=host.replace(cur,nm)
bm=re.search(r'"buildId":"([^"]+)"',open(man_p).read()); old=bm.group(1)
print('old build',old,'cur chunk',cur,'->',nm)
if old in host: host=host.replace(old,BUILD)
open(host_p,'w',encoding='utf8').write(host)
open(man_p,'w').write(json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T07:00:00.000Z"},separators=(',',':')))
print('APPLIED',nm,len(s))
