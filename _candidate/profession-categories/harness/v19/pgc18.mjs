import pg from "/tmp/p11/node/node_modules/pg/lib/index.js";
const {Pool}=pg;
// PostgREST-like client over a REAL Postgres (real grants, real trigger, role authenticated). update().eq().select(cols) returns the updated rows.
// st.hold(op) is awaited BEFORE the statement executes (models a request the server already received that completes later).
export function makeC(db,opt={}){
  const pool=new Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:db,max:8});
  const st={calls:[],hold:null,after:null,failWrite:null,cls:{category:"wellness",confidence:.9},clsFail:false,failRead:null};
  async function run(sql,args){const c=await pool.connect();try{await c.query("begin");await c.query("set local role authenticated");const r=await c.query(sql,args);await c.query("commit");return r}catch(e){try{await c.query("rollback")}catch{}throw e}finally{c.release()}}
  const err=e=>({code:e.code||"X",message:e.message});
  const C={_st:st,_pool:pool,
    functions:{invoke:async(n,o)=>{st.calls.push(["invoke",n]);if(st.clsFail)return{data:null,error:{message:"down"}};return{data:st.cls,error:null}}},
    from(t){return{
      select(cols){return{eq(k,v){return{async maybeSingle(){st.calls.push(["select",cols]);if(st.hold)await st.hold(["select",cols]);if(st.failRead&&st.failRead(cols))return{data:null,error:{code:"503",message:"service unavailable"}};try{const r=await run(`select ${cols} from public.profiles where id=$1`,[v]);if(st.after)await st.after(["select",cols]);return{data:r.rows[0]||null,error:null}}catch(e){return{data:null,error:err(e)}}}}}}},
      update(obj0){const{is_public,...obj}=obj0;return{eq(k,v){let ret=null;const go=async()=>{const ks=Object.keys(obj);const op=["update",{...obj}];st.calls.push(op);if(st.hold)await st.hold(op);
        if(st.failWrite&&st.failWrite(obj))return{data:null,error:{code:"503",message:"service unavailable"}};
        const set=ks.map((x,i)=>`${x}=$${i+2}`).join(",");try{const r=await run(`update public.profiles set ${set} where id=$1`+(ret?` returning ${ret}`:""),[v,...ks.map(x=>obj[x])]);return{data:ret?r.rows:null,error:null}}catch(e){return{data:null,error:err(e)}}};
        const o={select(c){ret=c;return o},then(a,b){return go().then(a,b)}};return o}}}}}};
  return C;
}
export async function sql(db,q,a){const p=new Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:db,max:1});try{return (await p.query(q,a)).rows}finally{await p.end()}}
