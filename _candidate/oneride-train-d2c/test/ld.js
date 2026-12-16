const fs=require("fs"),cp=require("child_process");const N=JSON.parse(fs.readFileSync("/tmp/d2c/_candidate/oneride-train-d2c/names.json","utf8")).nw;
const OLD={places:"PlacesAny-x11WxygO.js",home:"Home-NO99Dt4S.js",request:"Request-mF6syzqJ.js",data:"data-FPFsBNCZ.js",drivers:"Drivers-XhxFX6P2.js",ride:"RideDetail-BP33zBqE.js",vehicle:null};
module.exports=(which,k)=>which==="old"?cp.execSync("git show eca0377889c805d50c78cf09e133572faf49f997:"+OLD[k],{cwd:"/tmp/d2c",maxBuffer:1<<28}).toString():fs.readFileSync("/tmp/d2c/"+N[k],"utf8");
