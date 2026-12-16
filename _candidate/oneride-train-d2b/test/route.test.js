{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>").window;global.window=w;global.document=w.document;}
const H=require("./harness");const which=process.argv[2]||"new";
const src=H.fs.readFileSync(which==="old"?"/tmp/d2bwork/Price.orig.js":"/tmp/d2b/PriceStepper-XjqwoRxw.js","utf8");
const code=src.slice(src.indexOf("const f=new Map"),src.indexOf("export{"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
async function sc(name,lang,theme,mode){
  H.setup();
  const google={maps:{Map:function(){},DirectionsRenderer:function(){this.setDirections=()=>{}},TravelMode:{DRIVING:1},DirectionsService:function(){this.route=()=>mode==="routefail"?Promise.reject(new Error("x")):Promise.resolve({routes:[]})}}};
  const env=new Proxy({S:()=>({lang}),v:H.React,F:()=>({theme}),D:()=>mode==="loadfail"?Promise.reject(new Error("no")):Promise.resolve(google),n:H.jsx,b:H.t,T:H.c,z:()=>false,W:()=>null},{has:()=>true,get:(t,k)=>k===Symbol.unscopables?undefined:(k in t?t[k]:global[k])});
  const Q=new Function("env","with(env){"+code+";return Q}")(env);
  const mt=H.mount(Q,{pickup:{label:"A"},dropoff:{label:"B"},stops:[],info:{km:5,minutes:12},country:"CO"});
  await mt.render();await H.act(async()=>{await new Promise(r=>setImmediate(r))});
  const fb=document.querySelector('[data-ow="route-map-fallback"]');
  const txt=document.body.textContent;
  if(mode==="ok")ok(name+" no fallback",!fb);
  else{ok(name+" fallback shown",!!fb);if(fb)ok(name+" lang",lang==="en"?/couldn't draw/.test(fb.textContent):/No pudimos dibujar/.test(fb.textContent));ok(name+" links kept",/Waze/.test(txt))}
  await mt.unmount();
}
(async()=>{for(const l of["en","co"])for(const th of["light","dark"])for(const m of["ok","routefail","loadfail"])await sc(`${l}-${th}-${m}`,l,th,m);console.log(which,"pass",pass,"fail",fail,failed)})();
