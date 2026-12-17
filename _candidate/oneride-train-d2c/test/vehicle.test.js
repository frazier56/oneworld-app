{const {JSDOM}=require("/tmp/tools/node_modules/jsdom");const w=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://x.test/"}).window;global.window=w;global.document=w.document;global.localStorage=w.localStorage}
const LD=require("./ld"),which=process.argv[2]||"new";const src=LD(which,"data");
const code0=src.slice(src.indexOf("let owColOK"),src.indexOf("const owRadioKey"));
let pass=0,fail=0,failed=[];const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
try{
 const F=new Function("localStorage",code0+";owColOK=!1;return{owWithCls,owLocSet:typeof owLocSet!=='undefined'?owLocSet:null,owLocGet}");
 const f=F(localStorage);
 // legacy column missing path: owColOK false. stored client flag says luxury
 if(f.owLocSet)f.owLocSet("u1","comfort",true);else localStorage.setItem("x",1);
 const r=f.owWithCls("u1",{id:1,year:2020});
 ok("legacy fallback never claims luxury ("+JSON.stringify(r)+")",r.is_luxury===false);
 ok("class still shown from local store",r.vehicle_class==="comfort");
}catch(e){fail++;failed.push("THREW "+e.message)}
console.log(which,"vehicle pass",pass,"fail",fail,failed);
