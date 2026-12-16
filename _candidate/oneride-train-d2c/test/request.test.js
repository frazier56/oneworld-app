{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage;global.sessionStorage=w.sessionStorage}
const LD=require("./ld");const H=require("./harness");const which=process.argv[2]||"new";
let src=LD(which,"request");
src=src.replace(/import\{[^}]*\}from"[^"]*";/g,"").replace(/import"[^"]*";/g,"").replace("export{He as default};","return He;");
const data=LD("new","data");
const grab=n=>{const m=data.match(new RegExp("const "+n+"=[\\s\\S]*?;\\n"));return m[0]};
const dsrc=["OW_CLS=","owClsList","owClsMult","owClsName","OW_FARE","owClsFare"].map(n=>n==="OW_CLS="?data.match(/const OW_CLS=[\s\S]*?OW_LUX=1\.7;/)[0]:grab(n)).join("\n");
const D=new Function(dsrc+";return{CL:owClsList,CF:owClsFare,CN:owClsName}")();
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const mk=(id,nm,x={})=>({driver_id:id,full_name:nm,score:50,ow_cls:true,vehicle_class:"regular",is_luxury:false,ow_pres:true,has_presence:true,city:"Medellín",online:true,away_until:null,...x});
async function sc(name,{lang="en",drivers,to,pick="Cra 43A #1-50, Medellín, Colombia"},fn){
  H.setup();global.localStorage=window.localStorage;
  global.location=window.location;const navs=[];const calls=[];
  const Cmp=(p)=>H.React.createElement("div",{"data-stub":1},p.children);
  const names={le:()=>({lang}),ce:()=>({userId:"rider1"}),de:()=>(p,o)=>navs.push(p),ue:()=>[new URLSearchParams("to="+to.join(","))],r:H.React,pe:()=>null,a:H.t,v:H.c,D:(a,b)=>b,t:H.jsx,me:Cmp,fe:(p)=>H.React.createElement("a",{"data-lnk":1,href:"#",onClick:p.onClick},p.children),he:()=>null,xe:()=>null,OWAv:()=>null,OWSc:()=>null,
   ge:()=>({km:10,minutes:20}),be:(km,min)=>0,ye:()=>null,ve:(p)=>H.React.createElement("input",{"data-ow":"price",value:p.value,onChange:()=>{}}),R:(p)=>H.React.createElement("input",{"data-ow":"pickup-"+p.id,value:p.value,onChange:q=>p.onChange(q.target.value)}),f:Cmp,je:()=>null,W:(n,c)=>String(n),Se:()=>null,
   ke:()=>({pathname:"/rides/request",search:"",state:null,hash:""}),Ne:()=>"CO",Ce:()=>"COP",OWX:()=>{},OWPL:()=>null,KS:()=>({c:"CO",st:"ok"}),we:async()=>drivers,De:async(o)=>{calls.push(o);return"ride1"},Re:()=>null,Pe:()=>null,CL:D.CL,CF:D.CF,CN:D.CN,OP:async()=>({id:"pm"}),CI:()=>"",LI:()=>"",RK:()=>{},OWAv:()=>null};
  const proxy=new Proxy(names,{has:()=>true,get:(t,k)=>k===Symbol.unscopables?undefined:(k in t?t[k]:global[k])});
  const He=new Function("env","with(env){"+src+"}")(proxy);
  const mt=H.mount(He,{});await mt.render();await H.act(async()=>{await new Promise(r=>setTimeout(r,20))});
  const ctx={navs,calls,mt,$:s=>document.querySelector(s),$$:s=>[...document.querySelectorAll(s)],txt:()=>document.body.textContent,pick:async v=>{await H.act(async()=>{const el=document.querySelector("[data-ow=pickup-ride-pickup]")||document.querySelectorAll("input[data-ow^=pickup-]")[0];const d=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set;d.call(el,v);el.dispatchEvent(new window.Event("input",{bubbles:true}))})}};
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+String(e.message).slice(0,120))}
  try{await mt.unmount()}catch{}
}
(async()=>{
for(const lang of["en","co"]){
await sc("render "+lang,{lang,drivers:[mk("d1","Ana",{vehicle_class:"van",is_luxury:true})],to:["d1"]},async c=>{
  ok(lang+" no rider car picker",!c.$("[data-ow=ride-luxury]")&&c.$$("[data-ow=ride-car-class-row]").length===0);
  ok(lang+" read-only note",!!c.$("[data-ow=ride-car-note]"));
  ok(lang+" note shows van+lux",/Van/i.test(c.$("[data-ow=ride-car-note]").textContent)||/Van/.test(c.$("[data-ow=ride-car-note]").textContent));
});}
await sc("price follows chosen class (van lux)",{drivers:[mk("d1","Ana",{vehicle_class:"van",is_luxury:true})],to:["d1"]},async c=>{
  const exp=D.CF(10,20,"COP","van",true);const p=c.$("[data-ow=price]");ok("price = "+exp+" got "+(p&&p.value),p&&Number(p.value)===exp)});
await sc("price regular when classes unknown",{drivers:[{driver_id:"d1",full_name:"Ana"}],to:["d1"]},async c=>{const exp=D.CF(10,20,"COP","regular",false);const p=c.$("[data-ow=price]");ok("regular price",p&&Number(p.value)===exp)});
await sc("highest class among two",{drivers:[mk("d1","Ana",{vehicle_class:"comfort"}),mk("d2","Beto",{vehicle_class:"large_suv"})],to:["d1","d2"]},async c=>{const exp=D.CF(10,20,"COP","large_suv",false);ok("highest",Number(c.$("[data-ow=price]").value)===exp)});
await sc("out of area warning",{drivers:[mk("d1","Ana",{city:"Cali"})],to:["d1"]},async c=>{
  await c.pick("Cra 43A #1-50, Medellín");
  const row=c.$("[data-ow=ride-warn-row]");ok("warning shown",!!row&&/not in your area/.test(row.textContent)&&/Cali/.test(row.textContent));
  ok("buttons",!!c.$("[data-ow=ride-warn-ask]")&&!!c.$("[data-ow=ride-warn-remove]"));
  await H.act(async()=>{c.$("[data-ow=ride-warn-remove]").click()});ok("remove navigates without driver",c.navs.length===1&&c.navs[0]==="/request");
  await H.act(async()=>{c.$("[data-ow=ride-warn-ask]").click()});ok("ack shown",!!c.$("[data-ow=ride-warn-ack]"));
});
await sc("in-area no warning / presence missing no warning",{drivers:[mk("d1","Ana"),mk("d2","Beto",{ow_pres:false,has_presence:false,city:null})],to:["d1","d2"]},async c=>{await c.pick("Cra 43A #1-50, Medellín");ok("none",!c.$("[data-ow=ride-warn-row]"))});
await sc("away warning es",{lang:"co",drivers:[mk("d1","Ana",{away_until:"2099-01-05"})],to:["d1"]},async c=>{ok("away es",/fuera hasta el/.test(c.txt())&&/Pedir igual/.test(c.txt()))});
await sc("unacked blocks send, ack allows",{drivers:[mk("d1","Ana",{city:"Cali"})],to:["d1"]},async c=>{
  await c.pick("Cra 43A #1-50, Medellín");
  const send=c.$("[data-ow=ride-send]")||[...c.$$("button")].find(b=>/Send|Enviar/.test(b.textContent));
  ok("send button found",!!send);
  if(send){await H.act(async()=>{send.click()});ok("blocked + message",c.calls.length===0&&/Still ask or Remove/.test(c.txt()))}
});
await sc("mixed classes show only real combos, never Luxury Van",{drivers:[mk("d1","Ana",{vehicle_class:"van",is_luxury:false}),mk("d2","Beto",{vehicle_class:"comfort",is_luxury:true})],to:["d1","d2"]},async c=>{
  const t=c.txt();ok("no nonexistent Luxury Van",!/Luxury Van/.test(t));
  const ex=Math.max(D.CF(10,20,"COP","van",false),D.CF(10,20,"COP","comfort",true));ok("price = highest real combo "+ex+" got "+c.$("[data-ow=price]").value,Number(c.$("[data-ow=price]").value)===ex);
  const note=(c.$("[data-ow=ride-car-note]")||{textContent:""}).textContent;ok("note lists both real combos ("+note+")",/Van/.test(note)&&/Comfort/.test(note))});
await sc("Change link keeps draft (addresses, offer)",{drivers:[mk("d1","Ana")],to:["d1"]},async c=>{
  await c.pick("Cra 43A #1-50, Medellín");await H.act(async()=>{await new Promise(r=>setTimeout(r,30))});
  const keys=()=>Object.keys(sessionStorage).filter(k=>k.startsWith("ow_ride_draft_"));ok("draft written",keys().length===1);
  const ch=c.$$("a[data-lnk]").find(a=>/Change|Cambiar/.test(a.textContent));ok("change link exists",!!ch);
  if(ch){await H.act(async()=>{ch.click()});await c.mt.unmount();ok("draft survives leaving via Change ("+keys().length+")",keys().length===1)}});
await sc("leaving otherwise discards draft",{drivers:[mk("d1","Ana")],to:["d1"]},async c=>{await c.pick("Cra 43A #1-50, Medellín");await H.act(async()=>{await new Promise(r=>setTimeout(r,30))});await c.mt.unmount();ok("draft cleared on plain leave",Object.keys(sessionStorage).filter(k=>k.startsWith("ow_ride_draft_")).length===0)});
console.log(which,"request pass",pass,"fail",fail,failed);
})();
