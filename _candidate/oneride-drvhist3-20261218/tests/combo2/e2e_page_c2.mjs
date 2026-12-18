// Builds the E2E pages from the SHIPPED chunks (Vehicle/AdminScreen in the repo root), so the browser runs exactly what ships.
import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path";
const R = path.resolve(new URL("../../../../", import.meta.url).pathname), out = "/tmp/cb2e";
const IX = fs.readFileSync(R + "/" + "index-WguBc3sX.js", "utf8"); const inIdx = (f) => IX.includes(f);
const v = fs.readdirSync(R).filter((f) => /^Vehicle-.*\.js$/.test(f) && inIdx(f)).map((f) => [f, fs.readFileSync(R + "/" + f, "utf8")]).find(([, s]) => s.includes("function OWX2("));
const ad = fs.readdirSync(R).filter((f) => /^AdminScreen-.*\.js$/.test(f) && inIdx(f)).map((f) => [f, fs.readFileSync(R + "/" + f, "utf8")]).find(([, s]) => s.includes("function OwProofs("));
const dv = v[1].slice(v[1].indexOf("const OWE=m=>"), v[1].indexOf("const M=3,Z=8;")), av = ad[1].slice(ad[1].indexOf("const OWAC="), ad[1].indexOf("function Zt("));
const Q = new URLSearchParams("");
fs.writeFileSync(out + "/bridge.mjs", `
const P=new URLSearchParams(location.search),uid=P.get("uid"),B="http://127.0.0.1:55490";
const post=async(p,b)=>{const r=await fetch(B+p,{method:"POST",body:JSON.stringify({uid,...b})});return r.json()};
const mk=(t)=>{const q={t,cols:"*",eq:[],o:null,lim:0};const o={select(c){q.cols=c;return o},eq(c,v){q.eq.push([c,v]);return o},order(c,x){q.o=[c,x&&x.ascending!==false];return o},limit(n){q.lim=n;return o},
 async maybeSingle(){return post("/from",{table:t,cols:q.cols,eq:q.eq,single:1})},then(a,b){return post("/from",{table:t,cols:q.cols,eq:q.eq,order:q.o,limit:q.lim}).then(a,b)}};return o};
export const OWSB={from:mk,rpc:(name,args)=>post("/rpc",{name,args}),
 storage:{from:(bucket)=>({
  async upload(path,blob){const b64=await new Promise(r=>{const f=new FileReader;f.onload=()=>r(String(f.result).split(",")[1]);f.readAsDataURL(blob)});return post("/upload",{path,b64})},
  async createSignedUrls(paths){return post("/sign",{paths,bucket})}})},
 functions:{async invoke(n,o){let r;try{r=await post("/fn",{body:o.body})}catch(x){return{error:x}}
  if(r.status>=200&&r.status<300)return{data:r.body};return{error:{context:{status:r.status,json:async()=>r.body}}}}}};
`);
const hdr = `import * as l from "react"; import * as a from "react/jsx-runtime"; import {OWSB} from "./bridge.mjs";\n`;
fs.writeFileSync(out + "/drv_mod.mjs", hdr + dv + "\nexport {OWX2};\n");
fs.writeFileSync(out + "/adm_mod.mjs", `import * as g from "react"; import * as e from "react/jsx-runtime"; import {OWSB as M} from "./bridge.mjs";\nconst Rt=()=>({lang:window.__LANG});\n` + av + "\nexport {OwCars,OwProofs,OwPhotos};\n");
fs.writeFileSync(out + "/entry.jsx", `import React from "react"; import {createRoot} from "react-dom/client"; import {OWX2} from "./drv_mod.mjs"; import {OwCars,OwPhotos} from "./adm_mod.mjs";
function Swap(){const [pa,setPa]=React.useState(["u/A-a.jpg","u/A-r.jpg"]),[st,setSt]=React.useState(null),[k,setK]=React.useState("A");
  return React.createElement("div",{className:"p-3"},React.createElement("button",{"data-ow":"swap",onClick:()=>{setPa(["u/B-a.jpg","u/B-r.jpg"]);setK("B")}},"swap"),React.createElement("pre",{"data-ow":"state"},JSON.stringify(st&&{ck:st.ck,total:st.total,loaded:st.loaded,failed:st.failed,wait:st.wait})),
   React.createElement(OwPhotos,{paths:pa,outside:1,ck:k,bucket:"ride-platform-proofs",lab:["Account","Rating"],T:(x,y)=>x,onState:setSt}))}
const P=new URLSearchParams(location.search),lang=P.get("lang")||"en",view=P.get("view")||"driver",uid=P.get("uid");window.__LANG=lang==="es"?"co":"en";
document.documentElement.classList.toggle("dark",P.get("mode")==="dark");document.body.style.background=P.get("mode")==="dark"?"#0B0F1A":"#FAFAF8";document.body.style.color=P.get("mode")==="dark"?"#eee":"#111";
const root=createRoot(document.getElementById("root"));window.__unmount=()=>root.unmount();
root.render(view==="admin"?React.createElement("div",{className:"p-3"},React.createElement(OwCars,{isAdmin:true,nonce:0})):view==="swap"?React.createElement(Swap,{}):view==="photos"?React.createElement("div",{className:"p-3"},React.createElement(OwPhotos,{paths:["a/b-a.jpg","a/b-r.jpg"],outside:1,T:(x,y)=>x})):React.createElement("div",{className:"p-3"},React.createElement(OWX2,{lang:P.get("lang")==="es"?"co":"en",uid})));
`);
await build({ entryPoints: [out + "/entry.jsx"], bundle: true, outfile: out + "/bundle.js", loader: { ".jsx": "jsx" }, jsx: "automatic", nodePaths: [process.cwd() + "/node_modules"], logLevel: "error" });
fs.writeFileSync(out + "/page.html", `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="file://${R}/${fs.readdirSync(R).find((f) => /^index-.*\.css$/.test(f))}"></head><body><div id="root"></div><script src="bundle.js"></script></body></html>`);
console.log("built from", v[0], ad[0]);
