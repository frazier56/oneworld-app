import {makeC,sql} from "./pgc14.mjs";import {load,standalone,mkLS} from "./lib14.mjs";
const C=makeC("t12"),LS=mkLS();await sql("t12","delete from public.profiles where id='u1'");await sql("t12","insert into public.profiles(id,job_title,bio) values('u1','Electrician','x')");
const M=load("/dev/shm/w14/snip14.js",C,LS);const S=standalone("/dev/shm/w14/entry_v14.js",M,C,"u1","en");await S.open();S.type("Accountant");S.pick("music");const r=await S.click();console.log(r,S.S.msg,S.S.saved,JSON.stringify(C._st.calls));process.exit(0)
