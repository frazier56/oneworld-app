{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>").window;global.window=w;global.document=w.document;}
const H=require("./harness");
let src=H.fs.readFileSync("/tmp/d2b/Drivers-XhxFX6P2.js","utf8");
src=src.replace(/import\{[^}]*\}from"[^"]*";/g,"").replace("export{D as default};","return D;");
const data=H.fs.readFileSync("/tmp/d2b/data-FPFsBNCZ.js","utf8");
const CLS=[["regular",1,"Regular","Estándar"],["comfort",1.25,"Comfort","Confort"],["small_suv",1.45,"Small SUV","SUV pequeña"],["large_suv",1.8,"Large SUV","SUV grande"],["van",2,"Van","Van"]];
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const base=(id,x={})=>({driver_id:id,full_name:"Drv "+id,score:50,year:2020,make:"Kia",model:"Rio",colour:"Blanco",verified:true,...x});
const rich=(id,cls,x={})=>base(id,{ow_cls:true,vehicle_class:cls,class_confirmed:true,is_luxury:false,ow_pres:true,has_presence:true,city:"Medellín",online:true,away_until:null,...x});
async function sc(name,{lang="en",rows,url="/?"},fn){
  H.setup();window.history.replaceState({}, "", url);
  let params=new URLSearchParams(url.split("?")[1]||""),nav=[];let rerender;
  const useSP=()=>{const[,f]=H.React.useState(0);rerender=()=>f(x=>x+1);return[params,(p)=>{params=new URLSearchParams(p);f(x=>x+1)}]};
  const env={f:()=>({lang}),v:()=>({userId:"me"}),j:()=>(p)=>nav.push(p),b:useSP,g:H.React,e:H.jsx,w:({children})=>H.React.createElement("h1",null,children),i:H.t,u:H.c,m:(p)=>H.React.createElement("a",{href:p.to},p.children),p:(a,b)=>b,k:()=>null,y:()=>null,OWS:()=>null,_:()=>Promise.resolve(rows),CL:CLS.map(x=>x[0]),CN:(l,c)=>{const x=CLS.find(y=>y[0]===c)||CLS[0];return l==="en"?x[2]:x[3]}};
  const D=new Function(...Object.keys(env),src)(...Object.values(env));
  const mt=H.mount(D,{});await mt.render();await H.act(async()=>{await new Promise(r=>setTimeout(r,5))});
  try{await fn({mt,get params(){return params},nav,text:()=>document.body.textContent,q:s=>document.querySelector(s),qa:s=>[...document.querySelectorAll(s)]})}catch(e){fail++;failed.push(name+" THREW "+e.message)}
  await mt.unmount();
}
(async()=>{
const rows=[rich("a","regular"),rich("b","van"),rich("c","comfort",{is_luxury:true,city:"Bogotá"}),rich("d","regular",{online:false}),rich("e","regular",{away_until:"2099-01-05"})];
await sc("filter+presence en",{rows},async c=>{
  ok("filter shown",!!c.q('[data-ow=drivers-filter]'));
  ok("5 rows",c.qa('[data-driver-row]').length===5);
  ok("in city",/In Medellín now/.test(c.text())&&/In Bogotá now/.test(c.text()));
  ok("offline",/Offline/.test(c.text()));ok("back",/Back .*Jan/.test(c.text()));
  ok("class chip van",/Van/.test(c.text()));ok("lux chip",!!c.q('[data-ow=driver-lux]'));
  await H.act(async()=>{const s=c.q('#ow-cls-f');const set=Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype,"value").set;set.call(s,"van");s.dispatchEvent(new window.Event("change",{bubbles:true}))});
  ok("van only",c.qa('[data-driver-row]').length===1&&c.params.get("cls")==="van");
  await H.act(async()=>{c.q('[data-ow=drivers-lux]').click()});
  ok("van+lux empty state",!!c.q('[data-ow=drivers-filter-empty]'));
  await H.act(async()=>{c.q('[data-ow=drivers-filter-empty] button').click()});
  ok("cleared",c.qa('[data-driver-row]').length===5&&!c.params.get("cls"));
});
await sc("selected stays visible",{rows,url:"/?to=a&cls=van"},async c=>{const ids=c.qa('[data-driver-row]').map(x=>x.getAttribute("data-driver-row"));ok("a(selected)+b",ids.includes("a")&&ids.includes("b")&&ids.length===2)});
await sc("es",{lang:"co",rows},async c=>{ok("es presence",/En Medellín ahora/.test(c.text())&&/Desconectado/.test(c.text())&&/Regresa/.test(c.text()));ok("es filter",/Todos los tipos/.test(c.text())&&/Solo lujo/.test(c.text()))});
await sc("plain rows (enrichment failed)",{rows:[base("a"),base("b")]},async c=>{ok("no filter",!c.q('[data-ow=drivers-filter]'));ok("no presence",!c.q('[data-ow=driver-presence]'));ok("rows",c.qa('[data-driver-row]').length===2)});
console.log("drivers pass",pass,"fail",fail,failed);
})();
