import pg from "/tmp/p10/node/node_modules/pg/lib/index.js";
const {Pool}=pg;
// PostgREST-like client over a REAL Postgres (real grants, real trigger). Errors carry the real SQLSTATE in .code.
export function makeC(db,opt={}){
  const pool=new Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:db,max:4});
  const st={denyReadCat:false,denyReadAll:false,denyWriteCat:false,offline:false,calls:[],cls:{category:"wellness",confidence:.9},clsFail:false,clsDelay:0,readErr:null,readDelay:0};
  async function run(sql,args){const c=await pool.connect();try{await c.query("begin");await c.query("set local role authenticated");const r=await c.query(sql,args);await c.query("commit");return r}catch(e){try{await c.query("rollback")}catch{}throw e}finally{c.release()}}
  const err=e=>({code:e.code||"X",message:e.message});
  const C={_st:st,_pool:pool,
    functions:{invoke:async(n,o)=>{st.calls.push(["invoke",n,o.body]);if(st.clsDelay)await new Promise(r=>setTimeout(r,st.clsDelay));if(st.clsFail)return{data:null,error:{message:"down"}};return{data:st.cls,error:null}}},
    from(t){return{
      select(cols){return{eq(k,v){return{async maybeSingle(){st.calls.push(["select",cols]);if(st.hook)await st.hook(["select",cols]);if(st.readDelay&&/profession_category/.test(cols))await new Promise(r=>setTimeout(r,st.readDelay));if(st.offline)throw new Error("offline");
        if(st.readErr&&/profession_category/.test(cols))return{data:null,error:st.readErr};
        if(st.denyReadAll||(st.denyReadCat&&/profession_category/.test(cols)))return{data:null,error:{code:"403",message:"denied"}};
        try{const r=await run(`select ${cols} from public.profiles where id=$1`,[v]);if(st.lateDelay&&/profession_category/.test(cols))await new Promise(r=>setTimeout(r,st.lateDelay));return{data:r.rows[0]||null,error:null}}catch(e){return{data:null,error:err(e)}}}}}}},
      update(obj){return{eq(k,v){const p=(async()=>{const ks=Object.keys(obj);st.calls.push(["update",{...obj}]);if(st.hook)await st.hook(["update",{...obj}]);if(st.offline)throw new Error("offline");
        if(st.denyWriteCat&&ks.some(x=>/profession_category/.test(x)))return{error:{code:"403",message:"denied"}};
        const set=ks.map((x,i)=>`${x}=$${i+2}`).join(",");try{await run(`update public.profiles set ${set} where id=$1`,[v,...ks.map(x=>obj[x])]);return{error:null}}catch(e){return{error:err(e)}}})();return{then:(a,b)=>p.then(a,b),select(){return p}}}}}}}};
  return C;
}
export async function sql(db,q,a){const p=new Pool({host:"127.0.0.1",port:+(process.env.PGPORT||55489),user:"postgres",database:db,max:1});try{return (await p.query(q,a)).rows}finally{await p.end()}}
