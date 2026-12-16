{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness");
const CODE_PLACEHOLDER=0;
const LD=require("./ld");const src0=LD(process.argv[2]==="old"?"old":"new","home");const code=src0.slice(src0.indexOf("function OwPresence("),src0.lastIndexOf("export{"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const tick=()=>H.act(async()=>{await new Promise(r=>setTimeout(r,5))});
async function sc(name,{lang="en",read,rpc},fn){
  H.setup();const calls=[];
  const OWSB={from:()=>{const p={select:()=>p,eq:()=>p,maybeSingle:()=>read()};return p},rpc:(n,a)=>{calls.push(a);return rpc(a)}};
  const P=new Function("OWR","OWSB","e","s",code+";return OwPresence")(H.React,OWSB,H.jsx,H.t);
  const mt=H.mount(P,{lang,userId:"u1"});await mt.render();
  const $=s=>document.querySelector(s);
  const set=async(el,v)=>{await H.act(async()=>{const d=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set;d.call(el,v);el.dispatchEvent(new window.Event("input",{bubbles:true}))})};
  try{await fn({$,calls,set,txt:()=>document.body.textContent})}catch(e){fail++;failed.push(name+" THREW "+e.message)}
  await mt.unmount();
}
const okRead=()=>Promise.resolve({data:{city:"Cali",online:true,away_until:"2099-01-05"}});
(async()=>{
await sc("loads+saves",{read:okRead,rpc:async()=>({error:null})},async c=>{await tick();ok("prefill",c.$('[data-ow=presence-city]').value==="Cali"&&c.$('[data-ow=presence-away]').value==="2099-01-05");
 await H.act(async()=>{c.$('[data-ow=presence-save]').click();c.$('[data-ow=presence-save]').click()});await tick();
 ok("one rpc on double tap",c.calls.length===1);ok("args",c.calls[0].p_city==="Cali"&&c.calls[0].p_online===true&&c.calls[0].p_away_until==="2099-01-05");ok("Saved shown",!!c.$('[data-ow=presence-saved]'))});
await sc("late read doesn't overwrite typing",{read:()=>new Promise(r=>setTimeout(()=>r({data:{city:"Cali",online:false,away_until:null}}),30)),rpc:async()=>({error:null})},async c=>{await c.set(c.$('[data-ow=presence-city]'),"Bogotá");await new Promise(r=>setTimeout(r,60));await tick();ok("kept typed city",c.$('[data-ow=presence-city]').value==="Bogotá");ok("untouched online filled from read",c.$('[data-ow=presence-online]').getAttribute("aria-checked")==="false")});
await sc("read 503",{read:async()=>({error:{message:"503"}}),rpc:async()=>({error:null})},async c=>{await tick();ok("error shown, no save button",!!c.$('[data-ow=presence-load-error]')&&!c.$('[data-ow=presence-save]'))});
await sc("write 503 never Saved",{read:okRead,rpc:async()=>({error:{message:"503"}})},async c=>{await tick();await H.act(async()=>{c.$('[data-ow=presence-save]').click()});await tick();ok("error not saved",!!c.$('[data-ow=presence-error]')&&!c.$('[data-ow=presence-saved]'))});
await sc("write throws",{read:okRead,rpc:()=>Promise.reject(new Error("net"))},async c=>{await tick();await H.act(async()=>{c.$('[data-ow=presence-save]').click()});await tick();ok("error",!!c.$('[data-ow=presence-error]')&&!c.$('[data-ow=presence-saved]'))});
await sc("validation city+past date",{read:()=>Promise.resolve({data:null}),rpc:async()=>({error:null})},async c=>{await tick();await H.act(async()=>{c.$('[data-ow=presence-save]').click()});ok("city required",/Enter the city/.test(c.txt())&&c.calls.length===0);await c.set(c.$('[data-ow=presence-city]'),"Cali");await c.set(c.$('[data-ow=presence-away]'),"2001-01-01");await H.act(async()=>{c.$('[data-ow=presence-save]').click()});ok("past date refused",/from today/.test(c.txt())&&c.calls.length===0)});
await sc("es",{lang:"co",read:okRead,rpc:async()=>({error:null})},async c=>{await tick();ok("es copy",/Dónde conduce usted/.test(c.txt())&&/Guardar/.test(c.txt())&&/Fuera hasta/.test(c.txt()));await H.act(async()=>{c.$('[data-ow=presence-save]').click()});await tick();ok("es saved",/Guardado ✓/.test(c.txt()))});
for(const lang of["en","co"])
await sc("stale ack "+lang,{lang,read:okRead,rpc:()=>new Promise(r=>{globalThis.__relP=()=>r({error:null})})},async c=>{await tick();
 await H.act(async()=>{c.$('[data-ow=presence-save]').click()});await c.set(c.$('[data-ow=presence-city]'),"Bogotá");
 await H.act(async()=>{globalThis.__relP()});await tick();
 ok(lang+" older save ack does not show Saved for newer text",!c.$('[data-ow=presence-saved]'));ok(lang+" says entry changed",!!c.$('[data-ow=presence-stale]'))});
await sc("matching ack still Saved",{read:okRead,rpc:()=>new Promise(r=>{globalThis.__relP=()=>r({error:null})})},async c=>{await tick();await H.act(async()=>{c.$('[data-ow=presence-save]').click()});await H.act(async()=>{globalThis.__relP()});await tick();ok("saved",!!c.$('[data-ow=presence-saved]'))});
console.log("presence pass",pass,"fail",fail,failed);
})();
