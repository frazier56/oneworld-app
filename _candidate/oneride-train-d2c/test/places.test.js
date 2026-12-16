{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>").window;global.window=w;global.document=w.document;}
const LD=require("./ld");const H=require("./harness");const which=process.argv[2]||"new";
const src=LD(which,"places");
const i=src.indexOf("let Y=!1;function le("),j=src.indexOf("export{");
const code=src.slice(i,j);
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
async function sc(name,fn){
  const dom=H.setup();
  const pend=[];
  const google={maps:{places:{AutocompleteService:function(){this.getPlacePredictions=(req,cb)=>pend.push({req,cb})},AutocompleteSessionToken:function(){}},Geocoder:function(){this.geocode=(r,cb)=>cb([{geometry:{location:{lat:6,lng:-75}}}],"OK")}}};
  const env=new Proxy({u:H.React,d:H.jsx,Q:()=>({lang:"en"}),j:()=>Promise.resolve(google),K:H.t,ee:H.RD,te:()=>null,ne:"KEY",re:()=>Promise.resolve(null)},{has:()=>true,get:(t,k)=>k===Symbol.unscopables?undefined:(k in t?t[k]:(k in global?global[k]:undefined))});
  const f=new Function("env","with(env){"+code+";return le}");
  const le=f(env);
  const sel=[];let val="";
  const Wrap=()=>{const [v,setV]=H.React.useState("");return H.React.createElement("div",null,H.React.createElement(le,{value:v,onChange:setV,onSelect:t=>sel.push(t),placeholder:"p",variant:"any",bias:"Medellín, Colombia",id:"a1",ariaLabel:"addr"}),H.React.createElement("input",{id:"other"}))};
  const mt=H.mount(Wrap,{});await mt.render();await H.act(async()=>{await new Promise(r=>setImmediate(r))});
  const input=document.getElementById("a1");
  const type=async v=>{await H.act(async()=>{input.focus();const set=Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,"value").set;set.call(input,v);input.dispatchEvent(new dom.window.Event("input",{bubbles:true}))});await H.act(async()=>{await new Promise(r=>setImmediate(r))})};
  const reply=async(k,list,st="OK")=>{await H.act(async()=>{const p=pend.splice(k,1)[0];p.cb(list.map(id=>({place_id:id,description:id+" desc",structured_formatting:{main_text:id,secondary_text:"s"}})),st)});};
  try{await fn({input,type,reply,pend,sel,dom,mt})}catch(e){fail++;failed.push(name+" THREW "+e.message)}
  await mt.unmount();
}
const opts=()=>[...document.querySelectorAll('[role=option]')];
(async()=>{
await sc("first result shown without waiting second pass",async c=>{await c.type("cafe");await H.act(async()=>{await new Promise(r=>setImmediate(r))});ok("two lookups issued",c.pend.length===2);await c.reply(1,["r2"]);ok("shown after first reply",opts().length===1)});
await sc("stale results not tappable while new lookup pending",async c=>{await c.type("cafe");await c.reply(0,["a1x"]);await c.reply(0,["b1x"]);ok("opts shown",opts().length>=1);await c.type("cafes");const o=opts();ok("still listed but disabled",o.length===0||o.every(x=>x.disabled));o.forEach(x=>x.click());await H.act(async()=>{});ok("no select",c.sel.length===0)});
await sc("late response after focus moved opens no popup",async c=>{await c.type("cafe");await H.act(async()=>{document.getElementById("other").focus()});await c.reply(0,["z1"]);await c.reply(0,["z2"]);ok("no popup",opts().length===0)});
await sc("later results appended not reordered",async c=>{await c.type("cafe");await c.reply(1,["r2"]);const first=opts().map(x=>x.textContent);await c.reply(0,["r1","r2"]);const all=opts().map(x=>x.textContent);ok("first kept first",all[0]===first[0]&&all.length===2)});
await sc("stale option cannot be entered via pointerdown+blur+click",async c=>{await c.type("cafe");await c.reply(0,["a1x"]);await c.reply(0,["b1x"]);ok("opts shown",opts().length>=1);await c.type("cafes");const o=opts()[0];if(o){const ev=n=>new c.dom.window.MouseEvent(n,{bubbles:true,cancelable:true});await H.act(async()=>{o.dispatchEvent(ev("mousedown"));c.dom.window.PointerEvent&&o.dispatchEvent(new c.dom.window.PointerEvent("pointerdown",{bubbles:true}));document.getElementById("a1").blur();document.getElementById("other").focus()});await H.act(async()=>{o.dispatchEvent(ev("mouseup"));o.click()});}await H.act(async()=>{});ok("old address not selected ("+c.sel.length+")",c.sel.length===0)});
await sc("fresh result after reply is tappable",async c=>{await c.type("cafe");await c.reply(0,["a1x"]);await c.reply(0,["b1x"]);const o=opts()[0];await H.act(async()=>{o.click()});ok("fresh selects",c.sel.length===1)});
console.log(which,"pass",pass,"fail",fail,failed);
})();
