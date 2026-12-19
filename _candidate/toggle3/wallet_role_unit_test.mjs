import fs from 'fs';
const src=fs.readFileSync('Wallet-G5E1eQwF-pc4-tp3.js','utf8');
const a=src.indexOf('const owOps='), b=src.indexOf('const q=(i,a,d)');
const {owRole,owOps}=new Function(src.slice(a,b)+';return {owRole,owOps}')();
let ok=0,bad=0;const ck=(n,c)=>{c?ok++:(bad++,console.log('FAIL',n))};
// mock server with transactional rpc + failure modes
function mk(){const st={rows:[{id:'a',is_primary:true,is_secondary:false},{id:'b',is_primary:false,is_secondary:true},{id:'c',is_primary:false,is_secondary:false}],calls:[],mode:'ok',readFail:false,wr:0};
 const apply=(m,role,on)=>{ if(role==='secondary'){ if(on){st.rows.forEach(r=>{if(r.id!==m)r.is_secondary=false});st.rows.find(r=>r.id===m).is_secondary=true}else st.rows.find(r=>r.id===m).is_secondary=false}else{st.rows.forEach(r=>r.is_primary=r.id===m);st.rows.find(r=>r.id===m).is_secondary=false}};
 st.sb={rpc:async(n,p)=>{st.calls.push({n,p});if(st.mode==='503')return{error:{code:'',message:'503'}};if(st.mode==='reject')return{error:{code:'22023'}};if(st.mode==='lost'){apply(p.p_method,p.p_role,p.p_on);st.wr++;throw new Error('network')}apply(p.p_method,p.p_role,p.p_on);st.wr++;return{error:null}},
  from:()=>({select:()=>({eq:async()=>st.readFail?{error:{code:''}}:{data:JSON.parse(JSON.stringify(st.rows)),error:null}})})};return st}
const T=id=>({id}); const bk=s=>s.rows.find(r=>r.is_secondary)?.id;
let s=mk();ck('replace ok',await owRole(s.sb,'u',T('c'),'secondary',true)==='ok'&&bk(s)==='c'&&s.calls.length===1);
s=mk();s.mode='503';ck('503 existing backup untouched',await owRole(s.sb,'u',T('c'),'secondary',true)==='unknown'&&bk(s)==='b'&&s.wr===0);
s=mk();s.mode='reject';ck('rejected keeps backup',await owRole(s.sb,'u',T('c'),'secondary',true)==='rejected'&&bk(s)==='b'&&owOps.size===0);
s=mk();s.mode='lost';ck('committed-lost reconciles ok',await owRole(s.sb,'u',T('c'),'secondary',true)==='ok'&&bk(s)==='c'&&s.wr===1&&s.calls.length===1);
s=mk();s.mode='lost';s.readFail=true;let r=await owRole(s.sb,'u',T('c'),'secondary',true);ck('lost+read fail unknown',r==='unknown');
s.readFail=false;s.mode='ok';const id1=s.calls[0].p.p_op;ck('retry reconciles committed, no 2nd write',await owRole(s.sb,'u',T('c'),'secondary',true)==='ok'&&s.wr===1&&s.calls.length===1);
s=mk();s.mode='503';await owRole(s.sb,'u',T('c'),'secondary',true);const op1=s.calls[0].p.p_op;s.mode='ok';await owRole(s.sb,'u',T('c'),'secondary',true);ck('retry reuses one op id',s.calls[1].p.p_op===op1&&bk(s)==='c'&&s.wr===1);
s=mk();ck('off',await owRole(s.sb,'u',T('b'),'secondary',false)==='ok'&&bk(s)===undefined);
s=mk();s.rows[1].is_secondary=false;ck('no backup set',await owRole(s.sb,'u',T('c'),'secondary',true)==='ok'&&bk(s)==='c');
s=mk();ck('primary swap',await owRole(s.sb,'u',T('c'),'primary',true)==='ok'&&s.rows.find(r=>r.is_primary).id==='c');
console.log(ok,'pass',bad,'fail');
