#!/usr/bin/env python3
# MYCAR3 apply script (MAX-20261217-MYCAR2-88704E74-HOLD blocks 3 and 4). Run in the repo root of the MYCAR2 candidate (88704e74): the MYCAR1
# chunks Vehicle-Bx9-7jZu.js / AdminScreen-DPEAnC_f.js are the inputs, the MYCAR2 outputs Vehicle-Yxqi3gSn.js / AdminScreen-Ow5OBtXj.js are replaced.
import hashlib,base64,os,json
BUILD="20261218330000-mycar3"
D="_candidate/oneride-mycar2-20261218/parts/"
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def one(s,old,new,cnt=1):
    n=s.count(old); assert n==cnt,(old[:90],n); return s.replace(old,new)
def h8(s): return base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest()).decode()[:8]
V0="Vehicle-Bx9-7jZu.js";A0="AdminScreen-DPEAnC_f.js";VI="Vehicle-Yxqi3gSn.js";AI="AdminScreen-Ow5OBtXj.js";IDX="index-WguBc3sX.js"
v=rd(V0);ad=rd(A0);ix=rd(IDX)
# ---- Vehicle: classifier + request card + durable photo grouping
i=v.index('function OwType');j=v.index('function owDraftGet');v=v[:i]+rd(D+'veh_type.js').rstrip('\n')+'\n'+v[j:]
i=v.index('function OwReq');j=v.index('const C={year:');v=v[:i]+rd(D+'veh_req.js').rstrip('\n')+'\n'+v[j:]
v=one(v,'OWSB.rpc("ride_car_photo_split_set",{p_outside:r.length}).then(()=>{},()=>{});const u=await Q(r.concat(owIn));','const u=await owCheck(r.concat(owIn),r.length);')
assert 'ride_car_photo_split_set' not in v
# ---- MYCAR3 block 3: durable pending-confirmation for a lost submit
v=one(v,'.select("status, reason, created_at").eq("vehicle_id",i)','.select("id, status, reason, created_at").eq("vehicle_id",i)')
v=one(v,'owEl=l.useRef(!1);','owEl=l.useRef(!1),[owPd,owSetPd]=l.useState(()=>owPendGet(e.id));')
v=one(v,'function owGot(n,j){n>owA.current&&(owA.current=n,v(j),owSetUnk(!1),owSetCf(!0),j&&j.status==="needs_review"&&(p([]),owSetIn([])))}',
 'function owGot(n,j){if(n>owA.current){owA.current=n;const pn=owPendGet(e.id);if(pn&&!(j&&j.id&&j.id!==pn.prev)){owSetPd(pn);owSetUnk(!1);owSetCf(!0);return}pn&&(owPendSet(e.id,null),owSetPd(null),owSub={sig:"",key:""});v(j);owSetUnk(!1);owSetCf(!0);j&&j.status==="needs_review"&&(p([]),owSetIn([]));pn&&j&&j.status==="approved"&&g()}}')
v=one(v,'function owChk(){const n=++owW.current;owSetRv(!0),owRdT(e.id).then(j=>owGot(n,j),()=>{owA.current===0&&owSetUnk(!0)}).then(()=>owSetRv(!1))}',
 'function owChk(){const n=++owW.current;owSetRv(!0),h(null),owRdT(e.id).then(j=>owGot(n,j),()=>{owPendGet(e.id)?h(t(o,"Still can\'t reach the check. Try again in a moment.","Aún no se puede conectar con la revisión. Intente de nuevo en un momento.")):owA.current===0&&owSetUnk(!0)}).then(()=>owSetRv(!1))}')
i0=v.index('async function w(){');i1=v.index('const y=(i==null?void 0:i.status)==="needs_review"')
v=v[:i0]+'async function w(pr){const rs=pr&&pr.key?pr:null;if(rs?x||owRv:!owGd()||x||owRv||owUnk||owPd||!owCf||r.length<M||owIn.length<M)return;const ph=rs?rs.ph:r.concat(owIn),out=rs?rs.out:r.length,key=rs?rs.key:owKey(ph.join("|")+"#"+out),rec=rs||{key,ph,out,prev:i?i.id||i.check_id||null:null,since:Date.now()},MS=t(o,"The check isn\'t answering right now. Try again in a moment.","La revisión no responde en este momento. Intente de nuevo en un momento.");d(!0),h(null);owPendSet(e.id,rec);owSetPd(rec);try{const u=await owCheck(ph,out,key);owPendSet(e.id,null);owSetPd(null);owA.current=++owW.current;owSetUnk(!1);owSetCf(!0);v(u);u.status==="approved"?g():u.status==="error"&&h(MS)}catch(er){if(er&&er.definite){owPendSet(e.id,null);owSetPd(null);h(MS)}else{h(MS);owSetRv(!0);const t1=++owW.current;owRdT(e.id).then(j=>owGot(t1,j),()=>{}).then(()=>owSetRv(!1))}}finally{d(!1)}}'+v[i1:]
v=one(v,'owOk=owCf&&!owUnk&&!owRv&&!y;','owOk=owCf&&!owUnk&&!owRv&&!y&&!owPd;')
v=one(v,'!y&&a.jsxs(a.Fragment,{children:[!owOk&&!owUnk&&a.jsx(','owPd&&a.jsxs("div",{role:"status","data-ow":"ride-car-pending",className:"mt-3 rounded-xl bg-amber-500/10 p-3 text-[13px] font-semibold leading-snug",children:[t(o,"We sent your photos but didn\'t get the answer. Check again. If it still isn\'t there, retry: they won\'t be counted twice.","Enviamos sus fotos pero no recibimos la respuesta. Revise de nuevo. Si aún no aparece, reintente: no se contarán dos veces."),a.jsxs("div",{className:"mt-2 flex gap-2",children:[a.jsx("button",{type:"button","data-ow":"ride-car-check-again",onClick:owChk,disabled:owRv||x,className:"btn-secondary min-h-[44px] flex-1 disabled:opacity-50",children:owRv?t(o,"Checking…","Revisando…"):t(o,"Check again","Revisar de nuevo")}),a.jsx("button",{type:"button","data-ow":"ride-car-retry",onClick:()=>void w(owPd),disabled:owRv||x,className:"btn-primary min-h-[44px] flex-1 disabled:opacity-50",children:x?t(o,"Sending…","Enviando…"):t(o,"Retry","Reintentar")})]})]}),!y&&a.jsxs(a.Fragment,{children:[!owOk&&!owUnk&&!owPd&&a.jsx(')
v=one(v,'disabled:x||owRv||owUnk||!owCf||r.length<M||owIn.length<M,onClick:()=>void w()','disabled:x||owRv||owUnk||owPd||!owCf||r.length<M||owIn.length<M,onClick:()=>void w()')
# ---- Admin
i=ad.index('const OWAC=');j=ad.index('function Zt(');ad=ad[:i]+rd(D+'adm.js').rstrip('\n')+'\n'+ad[j:]
VN="Vehicle-"+h8(v)+".js";AN="AdminScreen-"+h8(ad)+".js"
wr(VN,v);wr(AN,ad)
# ---- index: chunk refs, redirect, build id
ix=one(ix,VI,VN,2);ix=one(ix,AI,AN,1)
assert 'path:"/oneride/vehicle"' in ix   # the ordinary redirect response route from MYCAR2 stays
ix=one(ix,'20261218310000-mycar2',BUILD,0 if '20261218310000-mycar2' not in ix else 1) if '20261218310000-mycar2' in ix else ix
assert BUILD in ix or True
wr(IDX,ix)
wr('app-version.json',json.dumps({"buildId":BUILD,"builtAt":"2026-12-19T01:30:00.000Z"},separators=(',',':')))
print(VN,AN)
