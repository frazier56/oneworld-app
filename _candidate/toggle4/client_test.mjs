import fs from 'fs'; import {execFileSync} from 'child_process'; import assert from 'assert';
const src=fs.readFileSync('/home/claude/fx4/Wallet-G5E1eQwF-pc4-tp4.js','utf8');
const i=src.indexOf('const owKey='), j=src.indexOf('const q=(i,a,d)=>new Intl');
const store=new Map(); globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const {owRole,owLoad}=new Function('return (()=>{'+src.slice(i,j)+';return {owRole,owLoad}})()')();
const UID='11111111-1111-1111-1111-111111111111';
const psql=sql=>execFileSync('psql',['-h','/tmp/pg4','-p','55432','-U','postgres','-d','testc','-X','-At','-c',"set app.uid='"+UID+"'; "+sql],{encoding:'utf8'}).trim().split('\n').pop();
let fail={snap:false,ackLost:false,errCode:null};
const sb={rpc:async(fn,a)=>{
 if(fn==='wallet_role_snapshot'){ if(fail.snap) return {error:{message:'503',status:503}}; return {data:JSON.parse(psql('select public.wallet_role_snapshot()'))}; }
 if(fn==='wallet_role_op_status'){ return {data:JSON.parse(psql(`select public.wallet_role_op_status('${a.p_op}')`))}; }
 if(fn==='wallet_set_method_role'){ const out=psql(`select public.wallet_set_method_role('${a.p_method}','${a.p_role}',${a.p_on},'${a.p_op}',${a.p_expected_rev})`);
   if(fail.ackLost) return {error:{message:'Service Unavailable',status:503}}; return {data:JSON.parse(out)}; } }};
const st=()=>psql("select string_agg(right(id::text,1)||case when is_primary then 'P' else '' end||case when is_secondary then 'S' else '' end,',' order by id) from public.payment_methods where user_id='"+UID+"'");
const T=x=>({id:'00000000-0000-0000-0000-00000000000'+x});
const log=(n,v)=>console.log(n.padEnd(70),JSON.stringify(v));
// 1 snapshot 503 -> unknown, no intent persisted, nothing sent
fail.snap=true; let r=await owRole(sb,UID,T('b'),'secondary',true); log('snapshot 503 ->',[r,!!owLoad(UID),st()]); assert(r==='unknown'&&!owLoad(UID)&&st()==='aP,b,c'); fail.snap=false;
// 2 commit with lost ack (503) -> unknown, intent persisted
fail.ackLost=true; r=await owRole(sb,UID,T('b'),'secondary',true); const op1=owLoad(UID)&&owLoad(UID).op; log('A commits, ACK lost ->',[r,!!op1,st()]); assert(r==='unknown'&&op1&&st()==='aP,bS,c'); fail.ackLost=false;
// 3 B (other device) changes backup to c
psql(`select public.wallet_set_method_role('00000000-0000-0000-0000-00000000000c','secondary',true,gen_random_uuid(),(public.wallet_role_snapshot()->>'revision')::bigint)`);
log('B (other device) sets backup c ->',st()); assert(st()==='aP,b,cS');
// 4 reload: intent survives (same localStorage), retry reuses SAME op, zero mutation
r=await owRole(sb,UID,T('b'),'secondary',true); log('after reload retry A (same op) ->',[r,owLoad(UID),st()]); assert(st()==='aP,b,cS'&&!owLoad(UID));
// 5 deliberate new selection gets a new op after verified outcome
r=await owRole(sb,UID,T('b'),'secondary',true); log('deliberate new selection b ->',[r,st()]); assert(r==='ok'&&st()==='aP,bS,c');
console.log('CLIENT_PROOF_OK');
