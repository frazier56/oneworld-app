// SQL inference (profession_category_infer) must equal the client's owPCMatch for every keyword, label, and random accented/uppercase text.
import {makeC,sql} from "./pgc.mjs";import {load} from "./lib.mjs";import {execSync} from "child_process";
const DB=process.env.DB||"t10",C=makeC(DB);const M=load(process.env.SNIP,C);let bad=0,n=0;
const set=new Set(["","  ","Electrician","Fotógrafo","FOTÓGRAFO","Odontólogo","ODONTÓLOGO","Ñandú","Müller","Çok","Zzz","x"]);
for(const c of M.owPCats){set.add(c[1]);set.add(c[2]);for(const k of c[3].split(","))for(const v of [k,k.toUpperCase(),k.toLowerCase(),` ${k} `,"the "+k+" pro",k+"s",k+"er",k.normalize("NFD")])set.add(v)}
const al="abcdefghijklmnopqrstuvwxyzáéíóúüñçÁÉÍÓÚÑ -.";let seed=99;const r=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
for(let i=0;i<2000;i++){let s="";const L=1+Math.floor(r()*16);for(let j=0;j<L;j++)s+=al[Math.floor(r()*al.length)];set.add(s)}
const arr=[...set];const res=await sql(DB,"select t, profession_category_infer(t) as i from unnest($1::text[]) t",[arr]);const m=new Map(res.map(x=>[x.t,x.i]));
for(const t of arr){n++;const a=M.owPCMatch(t)||null,b=m.get(t)??null;if(a!==b){bad++;if(bad<10)console.log("MISMATCH",JSON.stringify(t),a,b)}}
console.log(bad?`FAIL parity ${bad}/${n}`:`PASS parity: SQL infer == owPCMatch on ${n} strings (all keywords/labels in 8 variants + 2000 random)`);
{const C2=makeC(DB);const M2=load(process.env.SNIP,C2);const A=[...arr];const jn=A.map(t=>M2.owPCNorm(t));const r2=await sql(DB,"select t, profession_norm(t) a, profession_norm(j) b from unnest($1::text[],$2::text[]) as x(t,j)",[A,jn]);let b2=0;for(const x of r2)if(x.a!==x.b){b2++;if(b2<5)console.log("NORM MISMATCH",JSON.stringify(x))}
 console.log(b2?`FAIL marker norm ${b2}`:`PASS marker token: profession_norm(owPCNorm(t)) == profession_norm(t) on ${A.length} strings`);bad+=b2;C2._pool.end()}
// locale: same under a non-C locale session setting
C._pool.end();process.exit(bad?1:0);
