{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const H=require("./harness");const which=process.argv[2]||"new";
let src=H.fs.readFileSync(which==="old"?"/tmp/d2bwork/Home.orig.js":"/tmp/d2b/Home-NO99Dt4S.js","utf8");
src=src.replace(/import\{[^}]*\}from"[^"]*";/g,"").replace("export{q as default};","return q;").replace(/import"[^"]*";/g,"");
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
async function sc(name,fn,{lang="en"}={}){
  H.setup();global.localStorage=window.localStorage;
  const st={user:null,hasCar:{},sb:{pres:{data:{city:"Cali",online:true,away_until:null}},rpcErr:false,presDelay:null,rpcCalls:[]}};
  let setG=()=>{};let userId=null;
  const useMode=()=>{const [m,sm]=H.React.useState(()=>localStorage.getItem("oneride-mode")||"rider");setG=v=>{localStorage.setItem("oneride-mode",v);sm(v)};return[m,setG]};
  const useLoad=(fn,deps)=>{const[v,sv]=H.React.useState(void 0);H.React.useEffect(()=>{let on=1;Promise.resolve(fn()).then(r=>on&&sv(r));return()=>{on=0}},deps);return v};
  const sbq=()=>{const p={select:()=>p,eq:()=>p,maybeSingle:()=>st.sb.presDelay?st.sb.presDelay.then(()=>st.sb.pres):Promise.resolve(st.sb.pres)};return p};
  const OWSB={from:()=>sbq(),rpc:async(n,a)=>{st.sb.rpcCalls.push([n,a]);return st.sb.rpcErr?{error:{message:"503"}}:{error:null}}};
  const env={b:()=>({lang}),N:()=>({userId}),w:useMode,g:useLoad,s:H.t,e:H.jsx,k:({children})=>H.React.createElement("h1",null,children),y:()=>null,d:(p)=>H.React.createElement("a",{href:p.to},p.children),l:(a,b)=>b,b_:null,S:()=>(x)=>String(x),M:async(id)=>st.hasCar[id]?{id:"car"}:null,C:async()=>({forMe:[],asked:[]}),j:()=>false,OWR:H.React,OWSB,dh:()=>null};
  // alias names: Home imports dh as b (icon), b7 as k, aM as y, L as d, y as l, W as s, j as e, l as g
  env.b=()=>({lang});env.v=env.b;
  const code=src;
  const names={v:()=>({lang}),N:()=>({userId}),w:useMode,g:useLoad,s:H.t,e:H.jsx,k:env.k,y:()=>null,d:env.d,l:(a,b)=>b,S:env.S,M:env.M,C:env.C,j:()=>false,OWR:H.React,OWSB,b:()=>null};
  const q=new Function(...Object.keys(names),code)(...Object.values(names));
  const ctx={st,login:(id)=>{userId=id},setUser:(id)=>{userId=id},q,names,mountIt:async()=>{const mt=H.mount(q,{});await mt.render();await H.act(async()=>{await new Promise(r=>setTimeout(r,5))});return mt}};
  try{await fn(ctx)}catch(e){fail++;failed.push(name+" THREW "+e.message)}
}
(async()=>{
await sc("member A driver then member B no car",async c=>{
  c.st.hasCar.A=true;c.setUser("A");let mt=await c.mountIt();
  ok("A default driver",!!document.querySelector('[data-ow=ride-mode-switch]')&&/Switch to riding/.test(document.body.textContent));
  await H.act(async()=>{document.querySelector('[data-ow=ride-mode-switch]').click()});
  ok("A chose rider",/Switch to driving/.test(document.body.textContent));
  await mt.unmount();
  // sign out, member B (no car) in same browser
  c.setUser("B");mt=await c.mountIt();
  ok("B default rider (not A's choice, not driver)",/Switch to driving/.test(document.body.textContent)&&!document.querySelector('[data-ow=driver-presence-card]'));
  await H.act(async()=>{document.querySelector('[data-ow=ride-mode-switch]').click()});
  ok("B toggles to driver even when global already driver",/Switch to riding/.test(document.body.textContent));
  await mt.unmount();
  c.setUser("A");mt=await c.mountIt();
  ok("A back keeps own rider choice",/Switch to driving/.test(document.body.textContent));
  ok("per-member keys",localStorage.getItem("oneride-mode-chosen:A")==="rider"&&localStorage.getItem("oneride-mode-chosen:B")==="driver"&&localStorage.getItem("oneride-mode-chosen")===null);
  await mt.unmount();
});
await sc("legacy global key does not drive B",async c=>{
  localStorage.setItem("oneride-mode","driver");localStorage.setItem("oneride-mode-chosen","1");
  c.setUser("B");const mt=await c.mountIt();
  ok("B (no car) is rider",/Switch to driving/.test(document.body.textContent));await mt.unmount();
});
console.log(which,"home pass",pass,"fail",fail,failed);
})();
