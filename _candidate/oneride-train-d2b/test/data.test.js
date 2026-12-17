{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>").window;global.window=w;global.document=w.document;}
const H=require("./harness");
const src=H.fs.readFileSync("/tmp/d2b/data-FPFsBNCZ.js","utf8");
const a=src.indexOf("async function owR0(){"),b=src.indexOf("const S=e=>e.status===");
const code=src.slice(a,b);
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const sel=src.slice(src.indexOf("const m=\"id, year"),src.indexOf("async function w(e)"));
function mk(mode){
  const drivers=[{driver_id:"d1",full_name:"A"},{driver_id:"d2",full_name:"B"}];
  const o={rpc:async(n)=>{if(n==="ride_public_drivers")return{data:drivers};if(n==="ride_driver_classes")return mode.cls==="503"?{error:{message:"503"}}:mode.cls==="throw"?Promise.reject(new Error("x")):{data:[{driver_id:"d1",confirmed_class:"comfort",suggested_class:"regular",is_luxury:true},{driver_id:"d2",confirmed_class:null,suggested_class:"van",is_luxury:false}]}},
   from:(t)=>{const p={select:()=>p,in:()=>p,eq:()=>p,then:(r,j)=>Promise.resolve(t==="ride_driver_presence"?(mode.pre==="403"?{error:{message:"403"}}:{data:[{driver_id:"d1",city:"Medellín",online:true,away_until:null}]}):{data:[]}).then(r,j)};return p}};
  return new Function("o","setTimeout",code+";return R")(o,setTimeout);
}
(async()=>{
 let R=mk({});let r=await R();
 ok("enriched class d1",r[0].vehicle_class==="comfort"&&r[0].is_luxury===true&&r[0].class_confirmed);
 ok("d2 suggested only",r[1].vehicle_class==="van"&&!r[1].class_confirmed);
 ok("presence d1",r[0].city==="Medellín"&&r[0].online===true&&r[0].has_presence&&!r[1].has_presence);
 R=mk({cls:"503"});r=await R();ok("classes 503 → list kept, ow_cls false",r.length===2&&r[0].ow_cls===false&&r[0].vehicle_class===null&&r[0].has_presence);
 R=mk({cls:"throw",pre:"403"});r=await R();ok("both fail → plain list",r.length===2&&r[0].ow_cls===false&&r[0].ow_pres===false);
 console.log("data pass",pass,"fail",fail,failed);
})();
