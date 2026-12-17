const {rd,wr,rep}=require("../lib.js");
const F="data-CSttvCX6.js";let s=rd(F);
s=rep(s,'const c=owColOK?m+", vehicle_class, is_luxury":m;','const c=owColOK?m+", vehicle_class:confirmed_class, suggested_class, is_luxury":m;');
s=rep(s,'a2=owColOK&&hc?{...a,vehicle_class:r.vehicleClass,is_luxury:!!r.luxury}:a','a2=owColOK&&hc?{...a,confirmed_class:r.vehicleClass}:a');
s=rep(s,'.select(owColOK&&hc?m+", vehicle_class, is_luxury":m)','.select(owColOK&&hc?m+", vehicle_class:confirmed_class, suggested_class, is_luxury":m)');
s=rep(s,'{...n,vehicle_class:r.vehicleClass,is_luxury:!!r.luxury}','{...n,vehicle_class:r.vehicleClass}');
s=rep(s,'i.vehicle_class===r.vehicleClass&&!!i.is_luxury===!!r.luxury)','i.vehicle_class===r.vehicleClass)');
s=rep(s,'{...i,vehicle_class:r.vehicleClass,is_luxury:!!r.luxury}','{...i,vehicle_class:r.vehicleClass,is_luxury:!1}');
s=rep(s,'/vehicle_class|is_luxury/.test','/vehicle_class|is_luxury|confirmed_class|suggested_class/.test');
s=rep(s,'if(!r)return r;if(r.vehicle_class)return r;const v=owLocGet(u);','if(!r)return r;if(r.vehicle_class||owColOK)return r;const v=owLocGet(u);');
s=rep(s,'async function R(){const{data:e,error:r}=await o.rpc("ride_public_drivers"','async function owR0(){const{data:e,error:r}=await o.rpc("ride_public_drivers"');
s=rep(s,'const S=e=>e.status==="open"&&new Date(e.pickup_at)',
`async function R(){const t=await owR0();if(!t.length)return t;const ids=t.map(i=>i.driver_id),to=p=>Promise.race([Promise.resolve(p),new Promise(r=>setTimeout(()=>r({error:{message:"timeout"}}),4e3))]).catch(()=>({error:{message:"failed"}})),cl=new Map,pr=new Map;let hc=!1,hp=!1;try{const[a,b]=await Promise.all([to(o.rpc("ride_driver_classes",{p_ids:ids})),to(o.from("ride_driver_presence").select("driver_id, city, online, away_until").in("driver_id",ids))]);if(a&&!a.error&&Array.isArray(a.data)){hc=!0;a.data.forEach(x=>cl.set(x.driver_id,x))}if(b&&!b.error&&Array.isArray(b.data)){hp=!0;b.data.forEach(x=>pr.set(x.driver_id,x))}}catch{}return t.map(d=>{const c=cl.get(d.driver_id),p=pr.get(d.driver_id);return{...d,ow_cls:hc,class_confirmed:!!(c&&c.confirmed_class),vehicle_class:c?c.confirmed_class||c.suggested_class||"regular":hc?"regular":null,is_luxury:!!(c&&c.is_luxury),ow_pres:hp,has_presence:!!p,city:p?p.city:null,online:p?p.online!==!1:null,away_until:p?p.away_until:null}})}const S=e=>e.status==="open"&&new Date(e.pickup_at)`);
wr(F,s);
