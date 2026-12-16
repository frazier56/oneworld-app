// Train D3: Waze/Maps hand-off, rider live map to drop-off, Share trip (public /trip/:token page), live-traffic route preview with price.
// Reads the D2d chunks from git (BASE) and writes new content-hashed chunks, the host in place, app-version.json, names.json.
const fs=require("fs"),cp=require("child_process"),cr=require("crypto");
const R=process.env.ROOT||"/tmp/d3/",ID=process.env.ID||"20261217160000-traind3c",AT=process.env.AT||"2026-12-17T16:00:00.000Z",BASE=process.env.BASE||"0a433be91a36f1b5d11e30f97830c458671b3719",BASEID=process.env.BASEID||"20261217120000-traind2g";
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const rep=(s,a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw new Error("expected "+n+" got "+c+" for: "+a.slice(0,100));return s.split(a).join(b)};
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const src=n=>fs.readFileSync(R+"_candidate/oneride-train-d3/src/"+n,"utf8");
const OLD={ps:"PriceStepper-XjqwoRxw.js",rq:"Request-YMgtfi9I.js",rd:"RideDetail-8YxQzrKs.js"};
// 1. PriceStepper: live-traffic hook with labelled estimate, price line, Waze-with-coordinates link, same drivingOptions on the drawn route
let ps=sh("git show "+BASE+":"+OLD.ps);
{const i=ps.indexOf("function q(e,r,a,t){"),j=ps.indexOf("const O=(e,r,a)=>");if(i<0||j<i)throw new Error("ps bounds");ps=ps.slice(0,i)+src("ps_hook.js")+ps.slice(j)}
ps=rep(ps,"function Q({pickup:e,stops:r,dropoff:a,info:t,country:c}){","function Q({pickup:e,stops:r,dropoff:a,info:t,country:c,at:owAt,prices:owPr}){");
ps=rep(ps,"[owBad,owSB]=v.useState(!1),m=F().theme","[owBad,owSB]=v.useState(!1),[owW,owSW]=v.useState(null),m=F().theme");
ps=rep(ps,"return v.useEffect(()=>{if(!t||!i.current)return;let d=!0;owSB(!1);","v.useEffect(()=>{owSW(null);if(!a.label)return;let dd=!0;owGeo(a.label,c).then(z=>{dd&&z&&owSW(z)});return()=>{dd=!1}},[a.label,c]);return v.useEffect(()=>{if(!t||!i.current)return;let d=!0;owSB(!1);");
ps=rep(ps,"waypoints:o.map(p=>({location:p,stopover:!0}))}).then(p=>{d&&y.setDirections(p)})","waypoints:o.map(p=>({location:p,stopover:!0})),drivingOptions:{departureTime:new Date(Math.max(Date.now()+6e4,owAt?new Date(owAt).getTime():0)),trafficModel:\"bestguess\"}}).then(p=>{d&&y.setDirections(p)})");
ps=rep(ps,'n.jsx("span",{className:"text-[12px] font-semibold opacity-55",children:b(s,"with traffic at pickup","con el tráfico de la hora")})','n.jsx("span",{className:"text-[12px] font-semibold opacity-55","data-ow":t.est?"route-est":"route-traffic",children:t.est?b(s,"estimate · live traffic unavailable","estimado · sin tráfico en vivo"):b(s,"with traffic at pickup","con el tráfico de la hora")})');
ps=rep(ps,'),n.jsxs("div",{className:"mt-3 grid grid-cols-2 gap-2",children:[','),t&&owPr&&owPr.length>0&&n.jsx("p",{className:"mt-2 text-[14px] font-extrabold","data-ow":"route-price",children:b(s,"Price","Precio")+": "+owPr.join(" · ")+(t.est?" ("+b(s,"estimate","estimado")+")":"")}),n.jsxs("div",{className:"mt-3 grid grid-cols-2 gap-2",children:[');
ps=rep(ps,'n.jsx("a",{href:B(a.label),target:"_blank",rel:"noopener noreferrer",className:"ow-tap ow-edge rounded-xl border py-2.5 text-center text-[13.5px] font-bold",children:"Waze"})','n.jsx("a",{href:owW?`https://waze.com/ul?ll=${owW.lat.toFixed(6)},${owW.lng.toFixed(6)}&navigate=yes`:B(a.label),target:"_blank",rel:"noopener noreferrer","data-ow":"route-waze",className:"ow-tap ow-edge rounded-xl border py-2.5 text-center text-[13.5px] font-bold",children:b(s,"Open route in Waze","Abrir ruta en Waze")})');
ps=rep(ps,"export{J as P,Q as R,P as f,A as s,q as u};","export{J as P,Q as R,P as f,A as s,q as u,owGeo as OWGEO};");
const PS="PriceStepper-"+hash(ps)+".js";
// 2. Request: coordinates at submit (best effort, never blocks), preview gets price + date, hook gets region
let rq=sh("git show "+BASE+":"+OLD.rq);
rq=rep(rq,'import{u as ge,s as be,R as ye,P as ve}from"./'+OLD.ps+'"','import{u as ge,s as be,R as ye,P as ve,OWGEO}from"./'+PS+'"');
rq=rep(rq,"Number.isNaN(b.getTime())?null:b.toISOString()),p0=S&&VI","Number.isNaN(b.getTime())?null:b.toISOString(),VI?VI.c:null),p0=S&&VI");
rq=rep(rq,"dropoff:{label:u},info:S,country:VI?VI.c:null})","dropoff:{label:u},info:S,country:VI?VI.c:null,at:Number.isNaN(b.getTime())?null:b.toISOString(),prices:S&&VI?OWOP.map(o=>CN(e,o.c,o.l)+\" \"+W(o.p,l)):null})");
rq=rep(rq,"const o=await De({pickup:{label:i.trim(),...(VI?{country:VI.c,cs:VI.s}:{})},stops:d.map(n=>({label:n.trim()})),dropoff:{label:u.trim()},","const OWRG=VI?VI.c:null,OWGP=await Promise.all([OWGEO(i.trim(),OWRG),Promise.all(d.map(n=>OWGEO(n.trim(),OWRG))),OWGEO(u.trim(),OWRG)]).catch(()=>[null,[],null]),o=await De({pickup:{label:i.trim(),...(VI?{country:VI.c,cs:VI.s}:{}),...(OWGP[0]||{})},stops:d.map((n,ix)=>({label:n.trim(),...((OWGP[1]||[])[ix]||{})})),dropoff:{label:u.trim(),...(OWGP[2]||{})},");
const RQ="Request-"+hash(rq)+".js";
// 3. Ride chunk
let rd=sh("git show "+BASE+":"+OLD.rd);
rd=rep(rd,'from"./'+OLD.ps+'"','from"./'+PS+'"');
{const i=rd.indexOf("function OwLiveMap({ride:e,other:i,lang:r}){"),j=rd.indexOf("function et({ride:e,isRider:o,other:i,lang:r,busy:s,dispute:d,onMark:b,onChanged:l}){");if(i<0||j<i)throw new Error("rd bounds");rd=rd.slice(0,i)+src("ow_nav.js")+rd.slice(j)}
rd=rep(rd,"setFar(null);ch&&ch()}","setFar(null);try{owNavAuto(e)}catch{}ch&&ch()}");
rd=rep(rd,"o?a.jsx(OwLiveMap,{ride:e,other:i,lang:r}):a.jsx(OwShare,{ride:e,other:i,lang:r}),a.jsx(OwQuick,","o?a.jsx(OwLiveMap,{ride:e,other:i,lang:r}):a.jsx(OwShare,{ride:e,other:i,lang:r}),a.jsx(OwNav,{ride:e,isRider:o,lang:r}),a.jsx(OwTripShare,{ride:e,isRider:o,lang:r}),a.jsx(OwQuick,");
{const acorn=require("/tmp/tools/node_modules/acorn"),ast=acorn.parse(rd,{ecmaVersion:2022,sourceType:"module"}),seen=new Map;
for(const n of ast.body){const ds=n.type==="FunctionDeclaration"?[n.id.name]:n.type==="VariableDeclaration"?n.declarations.map(d=>d.id.name).filter(Boolean):[];for(const x of ds){if(seen.has(x))throw new Error("duplicate top-level name in ride chunk: "+x);seen.set(x,1)}}}
const RD="RideDetail-"+hash(rd)+".js";
// 4. Public trip page chunk
const tp=src("trip_page.js"),TP="TripShare-"+hash(tp)+".js";
// 5. Host in place
let host=sh("git show "+BASE+":index-WguBc3sX.js");
host=rep(host,OLD.ps,PS,1);host=rep(host,OLD.rq,RQ,2);host=rep(host,OLD.rd,RD,2);host=rep(host,BASEID,ID);
host=rep(host,'UZ=m.lazy(()=>Y(()=>import("./UatPortal-B-0k7bQ5.js")','TSH=m.lazy(()=>Y(()=>import("./'+TP+'"),[])),UZ=m.lazy(()=>Y(()=>import("./UatPortal-B-0k7bQ5.js")');
host=rep(host,'a.jsx(O,{path:"/uat",','a.jsx(O,{path:"/trip/:token",element:a.jsx(Ke,{config:mt,bare:!0,skipTerms:!0,skipSetup:!0,publicPaths:[/^\\/trip\\/[^/]+\\/?$/],children:a.jsx(m.Suspense,{fallback:a.jsx(Rt,{}),children:a.jsx(TSH,{})})})}),a.jsx(O,{path:"/uat",');
for(const o of Object.values(OLD))sh("git rm -q -f -- "+o);
fs.writeFileSync(R+PS,ps);fs.writeFileSync(R+RQ,rq);fs.writeFileSync(R+RD,rd);fs.writeFileSync(R+TP,tp);fs.writeFileSync(R+"index-WguBc3sX.js",host);
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d3/names.json",JSON.stringify({ps:PS,rq:RQ,rd:RD,tp:TP,host:"index-WguBc3sX.js",ID}));
console.log(JSON.stringify({PS,RQ,RD,TP}));
