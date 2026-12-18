#!/usr/bin/env python3
# Re-runnable: python3 apply_pick.py <repo_dir> [component_js]
# Applies MYCAR-PICK (make/model type-ahead pickers) onto the repo's CURRENT My car chunk.
import sys,re,os,hashlib,json,base64
R=sys.argv[1]; COMP=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'pick_component.js')
BUILD='20261218470000-oneridemycarpick4'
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

# ---- PICK4 polish (Lee 2:23am): form order, Color spelling, file pills, spacing, one package ----
ymk='b("year",t(e,"Year","Año"),{inputMode:"numeric",maxLength:4,autoComplete:"off",placeholder:String(A-3)})'
cmk='b("colour",t(e,"Colour","Color"),{maxLength:30,autoComplete:"off",placeholder:t(e,"White","Blanco")})'
HOW='t(e,"Add the year, make and model. We pick the type for you.","Escriba el año, la marca y el modelo. Nosotros elegimos el tipo.")'
s=rep(s,HOW,'t(e,"We pick this from your year, make and model.","Se elige según su año, marca y modelo.")')
s=rep(s,'a.jsxs("div",{className:"grid grid-cols-2 gap-3",children:['+ymk+','+cmk+']}),','a.jsx("p",{"data-ow":"ride-car-howto",className:"text-[13.5px] leading-snug opacity-75",children:'+HOW+'}),'+ymk+',')
s=rep(s,'b("model",t(e,"Model","Modelo"),{maxLength:40,autoComplete:"off",placeholder:"Corolla"}),a.jsx(OwType','b("model",t(e,"Model","Modelo"),{maxLength:40,autoComplete:"off",placeholder:"Corolla"}),'+cmk.replace('"Colour"','"Color"')+',a.jsx(OwType')
s=rep(s,'t(e,"The colour in the photos doesn\'t match the colour above.","El color de las fotos no coincide con el color de arriba.")','t(e,"The color in the photos doesn\'t match the color above.","El color de las fotos no coincide con el color de arriba.")')
assert host.count('Colour:["Farbe"')==1 and host.count('Color:[')==0
host=host.replace('Colour:["Farbe"','Color:["Farbe"')
OLDK='"The colour in the photos doesn\'t match the colour above.":['
assert host.count(OLDK)==1
host=host.replace(OLDK,'"The color in the photos doesn\'t match the color above.":[')
# driving history: pill file buttons + spacing + one package
FI='a.jsx("input",{type:"file",accept:"image/jpeg,image/png,image/webp","data-ow":"proof-file-"+w+"-"+k,disabled:!!sb.busy,onChange:r=>{const g=r.target.files&&r.target.files[0];setFl(s=>({...s,[k]:{...s[k]||{},[w]:g||null}}));setSub(s=>{const x={...s};delete x[k];return x})},className:"mt-1 block w-full text-[13px]"})'
PILL='a.jsxs("span",{className:"ow-file-pill ow-edge ow-tap",style:{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",marginTop:8,minHeight:44,padding:"0 22px",border:"2px solid #14B8A6",borderRadius:9999,fontSize:14,fontWeight:700,cursor:sb.busy?"default":"pointer",opacity:sb.busy?.6:1},children:['+FI.replace('className:"mt-1 block w-full text-[13px]"','style:{position:"absolute",width:1,height:1,opacity:0,overflow:"hidden",clipPath:"inset(50%)"}')+',f[w]?T("Change file","Cambiar archivo"):T("Choose file","Elegir archivo")]})'
s=rep(s,FI,PILL)
s=rep(s,'className:"mt-2 block text-[13px] font-bold",children:[lb,','className:"mt-5 block text-[13px] font-bold",children:[lb,')
s=rep(s,'a.jsx("p",{className:"text-[12.5px] leading-snug opacity-75",children:T("Send 2 screenshots','a.jsx("style",{children:".ow-file-pill:focus-within{outline:2px solid #14B8A6;outline-offset:2px}"}),a.jsx("p",{className:"text-[12.5px] leading-snug opacity-75",children:T("Send 2 screenshots')
s=rep(s,'f[w]&&a.jsx("span",{className:"mt-0.5 block truncate','f[w]&&a.jsx("span",{className:"mt-1.5 block truncate')
s=rep(s,'inf.current||ds===og.since)return;inf.current=true;setBusy(true);setMsg(null);','inf.current||ds===og.since)return ds===(og&&og.since);inf.current=true;let okS=false;setBusy(true);setMsg(null);')
s=rep(s,'setOg({since:sent});setMsg({ok:true,','setOg({since:sent});okS=true;setMsg({ok:true,')
s=rep(s,'inf.current=false;setBusy(false)}const se','inf.current=false;setBusy(false);return okS}const se')
s=rep(s,'onClick:()=>void send(k),className:"btn-primary min-h-[44px] disabled:opacity-50"','onClick:()=>void(async()=>{if(ds!==(og&&og.since)){const okS=await saveSince();if(!okS)return}await send(k)})(),className:"btn-primary min-h-[44px] disabled:opacity-50"')
s=rep(s,'function ie(){',comp+'function ie(){')
s=rep(s,'children:unlisted&&!saved?t(e,','children:unlisted&&!(c&&!dirty&&c.verified_at)?t(e,')
helpers=r'''const[okm,setOkm]=l.useState({mk:"",mu:!1,md:"",du:!1,ym:"",yy:0,sv:null,rt:!1}),rr=l.useRef(r),okr=l.useRef(okm),rv=l.useRef(0),mdk=l.useRef(null),mg=l.useRef(0);rr.current=r;okr.current=okm;
const mdMk=()=>mdk.current===null?owSq(rr.current.make):mdk.current;
l.useEffect(()=>{if(mdk.current===null&&c!==void 0)mdk.current=owSq(rr.current.make)},[c]);
const setOk=pt=>{okr.current={...okr.current,...pt};setOkm(okr.current)};
const yrV=R=>{const n=Number(R.year);return Number.isInteger(n)&&n>=1980&&n<=A?n:null};
const svK=R=>owSq(R.make)+"|"+owSq(R.model)+"|"+Number(R.year);
const accF=(f,R)=>{const O=okr.current,nm=owSq(R.make),nd=owSq(R.model),sv=O.sv&&c&&O.sv.k===svK(c)?O.sv:null;
if(f==="make"){if(!nm)return null;if(O.mk===nm)return O.mu?"u":"l";if(c&&owSq(c.make)===nm)return sv&&sv.mu&&!c.verified_at?"u":"l";return null}
if(!nd||!accF("make",R))return null;const y=yrV(R);
if(O.md===nd&&O.ym===nm&&O.yy===(y||0))return O.du?"u":"l";
if(y&&c&&svK(R)===svK(c))return sv&&sv.du&&!c.verified_at?"u":"l";return null};
const mkA=accF("make",r),mdA=mkA?accF("model",r):null;
const svk=c?svK(c):"";
l.useEffect(()=>{if(!c)return;let live=!0;const y=Number(c.year),k=svK(c);(async()=>{const mx=await owExact("make","",c.make,0);if(!live)return;let du=null;if(mx.ok){const dx=await owExact("model",c.make,c.model,y);if(!live)return;du=dx.ok?!1:dx.err?null:!0}else if(!mx.err)du=!0;setOk({sv:{k:k,mu:!mx.ok&&!mx.err,du:du===!0}})})();return()=>{live=!1}},[svk]);
const ctxK=owSq(r.make)+"|"+owSq(r.model)+"|"+(yrV(r)||0)+"|"+(mkA||"")+"|"+(mdA||"");
const recModel=(R,x,gen)=>{if(mg.current!==gen)return"stale";const y=yrV(R)||0;if(x.ok){mdk.current=owSq(R.make);setOk({md:owSq(x.label),du:!1,ym:owSq(R.make),yy:y});if(x.label!==R.model){p(f=>owSq(f.model)===owSq(R.model)?{...f,model:x.label}:f);if(owSq(rr.current.model)===owSq(R.model))rr.current={...rr.current,model:x.label}}return"ok"}if(x.err)return"err";if(mdMk()!==owSq(R.make)){mdk.current=owSq(R.make);setOk({md:"",du:!1});p(f=>owSq(f.model)===owSq(R.model)?{...f,model:""}:f);if(owSq(rr.current.model)===owSq(R.model))rr.current={...rr.current,model:""};return"cleared"}return"nomatch"};
l.useEffect(()=>{const gen=++mg.current;if(mkA!=="l"||mdA||!owSq(r.model))return;const R=rr.current,y=yrV(R)||0;const tm=setTimeout(()=>{owExact("model",R.make,R.model,y).then(x=>{recModel(R,x,gen)})},200);return()=>clearTimeout(tm)},[ctxK]);
const pickMake=o=>{const nk=owSq(o.label);rv.current++;setOk({mk:nk,mu:!1});p(f=>({...f,make:o.label}));rr.current={...rr.current,make:o.label};h(!1);d(null)};
const notMake=tx=>{const nk=owSq(tx);if(owSq(rr.current.make)!==nk)return;rv.current++;const keep=!owSq(rr.current.model)||mdMk()===nk||(okr.current.mk===nk&&okr.current.mu);if(keep)setOk({mk:nk,mu:!0});else{mdk.current=nk;setOk({mk:nk,mu:!0,md:"",du:!1});p(f=>({...f,make:tx,model:""}));rr.current={...rr.current,make:tx,model:""}}h(!1);d(null)};
const pickModel=o=>{rv.current++;mg.current++;mdk.current=owSq(rr.current.make);setOk({md:owSq(o.label),du:!1,ym:owSq(rr.current.make),yy:yrV(rr.current)||0});p(f=>({...f,model:o.label}));rr.current={...rr.current,model:o.label};h(!1);d(null)};
const notModel=tx=>{if(owSq(rr.current.model)!==owSq(tx))return;rv.current++;mg.current++;mdk.current=owSq(rr.current.make);setOk({md:owSq(tx),du:!0,ym:owSq(rr.current.make),yy:yrV(rr.current)||0});h(!1);d(null)};
const owGate=async()=>{const R=rr.current,rev=rv.current,y=yrV(R),chg=()=>t(e,"The form changed. Check it and save again.","El formulario cambió. Revíselo y guarde de nuevo.");
let m1=accF("make",R);if(!m1){const x=await owExact("make","",R.make,0);if(rv.current!==rev)return chg();if(x.ok){setOk({mk:owSq(x.label),mu:!1});p(f=>({...f,make:x.label}));rr.current={...rr.current,make:x.label};m1="l"}else if(x.err){setOk({rt:!0});return x.missing?t(e,"The make list is not available. Nothing was saved. Choose Not listed - ask admin, or try again.","La lista de marcas no está disponible. No se guardó nada. Elija No aparece - preguntar al administrador, o intente de nuevo."):t(e,"We could not check the make. Nothing was saved. Try again.","No pudimos revisar la marca. No se guardó nada. Intente de nuevo.")}else return t(e,"Pick the make from the list, or choose Not listed - ask admin.","Elija la marca de la lista, o elija No aparece - preguntar al administrador.")}
const R2=rr.current;let m2=accF("model",R2);if(!m2){if(m1==="u")return t(e,"Pick the model from the list, or choose Not listed - ask admin.","Elija el modelo de la lista, o elija No aparece - preguntar al administrador.");const gen=mg.current,x=await owExact("model",R2.make,R2.model,y),rc=recModel(R2,x,gen);if(rv.current!==rev||rc==="stale")return chg();if(x.ok){m2="l"}else if(x.err){setOk({rt:!0});return x.missing?t(e,"The model list is not available. Nothing was saved. Choose Not listed - ask admin, or try again.","La lista de modelos no está disponible. No se guardó nada. Elija No aparece - preguntar al administrador, o intente de nuevo."):t(e,"We could not check the model. Nothing was saved. Try again.","No pudimos revisar el modelo. No se guardó nada. Intente de nuevo.")}else return t(e,"Pick the model from the list, or choose Not listed - ask admin.","Elija el modelo de la lista, o elija No aparece - preguntar al administrador.")}
const R3=rr.current;if(!accF("make",R3)||!accF("model",R3))return t(e,"Check the make and model and save again.","Revise la marca y el modelo y guarde de nuevo.");
return null};
'''
s=rep(s,'L=(s,n)=>{p(f=>{const g={...f,[s]:n};return g}),h(!1),d(null)}','L=(s,n)=>{rv.current++;if(s==="model"){mdk.current=owSq(rr.current.make);mg.current++}p(f=>{const g={...f,[s]:n};return g}),h(!1),d(null)}')
s=rep(s,'async function _(s){',helpers+'async function _(s){')
s=rep(s,'v(!0),d(null);try{const f=await U(o,{year:n,make:r.make,model:r.model,','v(!0),d(null),setOk({rt:!1});try{const gm=await owGate();if(gm){d(gm);return}const f=await U(o,{year:n,make:rr.current.make,model:rr.current.model,')
need_en='Pick from the list, or choose Not listed - ask admin.';need_es='Elija de la lista, o elija No aparece - preguntar al administrador.'
mk='a.jsx(OwPick,{e:e,id:"ride-make",label:t(e,"Make","Marca"),value:r.make,placeholder:"Toyota",accepted:!!mkA,unlisted:mkA==="u",kindKey:"make",loadFn:q=>owPickLoad("make","",0,q),onText:v=>L("make",v),onPick:pickMake,onNot:notMake,needMsg:t(e,"%s","%s")})'%(need_en,need_es)
md='a.jsx(OwPick,{e:e,id:"ride-model",label:t(e,"Model","Modelo"),value:r.model,placeholder:mkA?"Corolla":t(e,"Pick the make first","Primero elija la marca"),disabled:!mkA,accepted:!!mdA,unlisted:mdA==="u",kindKey:"model|"+owSq(r.make)+"|"+(yrV(r)||0)+"|"+(mkA==="u"?"u":"l"),loadFn:q=>mkA==="u"?Promise.resolve({items:[]}):owPickLoad("model",r.make,yrV(r),q),onText:v=>L("model",v),onPick:pickModel,onNot:notModel,needMsg:t(e,"%s","%s")})'%(need_en,need_es)
s=rep(s,'b("make",t(e,"Make","Marca"),{maxLength:40,autoComplete:"off",placeholder:"Toyota"})',mk)
s=rep(s,'b("model",t(e,"Model","Modelo"),{maxLength:40,autoComplete:"off",placeholder:"Corolla"})',md)
s=rep(s,'x&&a.jsx("p",{role:"alert",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:x})','x&&a.jsxs("div",{children:[a.jsx("p",{role:"alert",className:"text-sm font-bold text-rose-600 dark:text-rose-300",children:x}),okm.rt?a.jsx("button",{type:"button","data-ow":"ride-pick-retry",onClick:()=>_(),className:"ow-tap mt-2 min-h-11 rounded-xl border px-4 text-[14px] font-bold",children:t(e,"Try again","Reintentar")}):null]})')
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
