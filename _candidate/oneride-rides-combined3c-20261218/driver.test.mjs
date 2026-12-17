// Driver open-offer panel (Max combined2 HOLD item 3): runs the REAL built function lt() from RideDetail in jsdom.
import fs from"fs";import path from"path";import{fileURLToPath}from"url";
const H=process.env.HDIR||"/tmp/c3c/h",{JSDOM}=await import(H+"/node_modules/jsdom/lib/api.js");const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,"../..");
const dom=new JSDOM('<!doctype html><body></body>',{url:"https://app.oneworldlabs.ai/"});const w=dom.window;for(const k of["window","document"])globalThis[k]=w[k];globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=(await import(H+"/node_modules/react/index.js")).default,jsx=await import(H+"/node_modules/react/jsx-runtime.js"),{createRoot}=await import(H+"/node_modules/react-dom/client.js"),{act}=React;
const idx=fs.readFileSync(repo+"/index-WguBc3sX.js","utf8"),rn=idx.match(/RideDetail-[A-Za-z0-9_-]+\.js/)[0],S=fs.readFileSync(repo+"/"+rn,"utf8");
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};
ok(!/const q=B\?\?C;/.test(S),"counter no longer initialised from the rider amount");
ok(!/allowed range|\*\.7\)|\*1\.3\)/.test(S),"no client-side counter range (rider price cannot be binary-searched)");
const a=S.indexOf("function lt({ride:e,me:o"),b=S.indexOf("function ut(e,o)");ok(a>0&&b>a,"found lt()");
const lt=new Function("m","a","t","c","re","se","ce",S.slice(a,b)+";return lt")(React,jsx,(l,en,es)=>l==="es"?es:en,(l,en,es,ar)=>(l==="es"?es:en).replace("{0}",ar&&ar[0]),()=>null,({value,onChange,ariaLabel})=>React.createElement("input",{value,"aria-label":ariaLabel,onChange:ev=>onChange(ev.target.value)}),()=>null);
const h=React.createElement;
async function render(ride,lang){const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 await act(async()=>{root.render(h(lt,{ride,me:{state:"sent",driver_id:"d1"},money:n=>"$"+n,lang,busy:false,open:true,riderName:"Ana",trip:null,route:null,report:null,onAccept:()=>{},onQuote:()=>{},onDecline:()=>{},onCancelBooked:()=>{}}))});return{host,root}}
const base={id:"r1",status:"open",price_mode:"offer",offer_amount:100000,currency:"COP"};
for(const lang of["en","es"]){
 let m=await render(base,lang);const inp=m.host.querySelector("input"),btns=[...m.host.querySelectorAll("button")],acc=btns[0],note=m.host.querySelector('[data-ow="driver-payout-note"]');
 ok(inp.value==="","["+lang+"] counter starts empty, not the rider amount (got '"+inp.value+"')");ok(!m.host.textContent.includes("100000")&&!m.host.textContent.includes("100,000"),"["+lang+"] rider amount not shown anywhere");
 ok(acc.disabled,"["+lang+"] Accept disabled until the server driver amount exists");ok(note&&note.textContent.length>10,"["+lang+"] payout note shown");
 {const el=m.host.querySelector("input");const set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set;for(const v of["1","99999999","70000","130001"]){await act(async()=>{set.call(el,v);el.dispatchEvent(new window.Event("input",{bubbles:true}))});ok(!m.host.querySelector("[role=alert]"),"["+lang+"] no range alert for "+v)}}
 await act(async()=>{m.root.unmount()});m.host.remove();
 m=await render({...base,driver_amount:80000},lang);const acc2=m.host.querySelector("button");ok(!acc2.disabled,"["+lang+"] Accept enabled once driver_amount exists");ok(/80000/.test(m.host.querySelector('[data-ow="driver-payout-note"]').textContent),"["+lang+"] shows what the driver receives");ok(m.host.querySelector("input").value==="","["+lang+"] counter still empty with driver_amount");
 await act(async()=>{m.root.unmount()});m.host.remove()}
console.log("driver tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
