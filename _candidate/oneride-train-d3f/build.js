// D3f: live location sharing OUT behind a flag that defaults OFF. Everything else from D1-D3e stays.
// Input: D3e (cec9a74a) built chunks. Output: new content-hashed RideDetail + TripShare chunks, host refs, app-version, names.json, src/trip_page.js.
const fs=require("fs"),cr=require("crypto"),cp=require("child_process");
const R=process.env.R||"/tmp/d3f/",BASE="cec9a74ac16f1ee61cc282b89a89b494c47009f5",ID=process.env.ID||"20261216233000-traind3f",AT=process.env.AT||"2026-12-16T23:30:00.000Z";
const LIVE=process.env.LIVE==="1"?"true":"false"; // LIVE=1 only for the flag-ON control in tests, never shipped
const sh=c=>cp.execSync(c,{cwd:R,maxBuffer:1<<28}).toString();
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rep=(s,a,b,n=1)=>{const k=s.split(a).length-1;if(k!==n)throw new Error("anchor x"+k+" (want "+n+"): "+a.slice(0,80));return s.split(a).join(b)};
const OLD=JSON.parse(sh("git show "+BASE+":_candidate/oneride-train-d3/names.json"));
// RideDetail: one constant, one mount gate. OwShare / OwLiveMap are no longer mounted, so owShBoot, owGeoWatch, ride_share_*, ride_driver_location_get never run.
let rd=sh("git show "+BASE+":"+OLD.rd);
rd=rep(rd,"const OW_STALE_S=90,OW_GONE_S=300;","/* D3f flag oneride_live_location: default OFF. When false, live location sharing (driver publish/watch/Share+Stop, rider live marker + polling) is not mounted. One-shot reads (SOS, Start-ride distance check) are unchanged. */\nconst OWLL="+LIVE+";\nconst OW_STALE_S=90,OW_GONE_S=300;");
rd=rep(rd,"o?a.jsx(OwLiveMap,{ride:e,other:i,lang:r}):a.jsx(OwShare,{ride:e,other:i,lang:r}),a.jsx(OwNav","OWLL?o?a.jsx(OwLiveMap,{ride:e,other:i,lang:r}):a.jsx(OwShare,{ride:e,other:i,lang:r}):null,a.jsx(OwNav");
const RD="RideDetail-"+hash(rd)+".js";
// TripShare: with the flag off the page never reads or draws a position and never claims one is coming.
let tp=sh("git show "+BASE+":"+OLD.tp);
tp=rep(tp,"const TOK=/^[0-9a-f]{64}$/,STALE_S=90,GONE_S=300;","const LIVE="+LIVE+"; /* D3f flag oneride_live_location, default OFF: position fields from the server are ignored */\nconst TOK=/^[0-9a-f]{64}$/,STALE_S=90,GONE_S=300;");
tp=rep(tp,"hasDot=!!row&&st===\"live\"&&","hasDot=LIVE&&!!row&&st===\"live\"&&");
tp=rep(tp,"sub=row.eta_min!=null&&!stale?","sub=LIVE&&row.eta_min!=null&&!stale?");
tp=rep(tp,"st===\"live\"&&row.status===\"in_progress\"&&pct!=null&&","LIVE&&st===\"live\"&&row.status===\"in_progress\"&&pct!=null&&");
tp=rep(tp,"hasDot?a.jsx(\"div\",{ref:box","hasDot?a.jsx(\"div\",{ref:box");
tp=rep(tp,"a.jsx(\"p\",{style:{margin:0,fontSize:\"14px\",color:mut},\"data-ow\":\"trip-nodot\",children:T(\"The map shows up when the driver's location is available.\",\"El mapa aparece cuando la ubicación del conductor esté disponible.\")})","LIVE?a.jsx(\"p\",{style:{margin:0,fontSize:\"14px\",color:mut},\"data-ow\":\"trip-nodot\",children:T(\"The map shows up when the driver's location is available.\",\"El mapa aparece cuando la ubicación del conductor esté disponible.\")}):a.jsx(\"p\",{style:{margin:0,fontSize:\"14px\",color:mut},\"data-ow\":\"trip-status\",children:T(\"This page shows the trip status, the driver and the car. It does not show a live location.\",\"Esta página muestra el estado del viaje, el conductor y el carro. No muestra la ubicación en vivo.\")})");
tp=rep(tp,"Live sharing is over and the location is no longer shown.","Sharing is over and the trip is no longer shown.");
tp=rep(tp,"Terminó de compartirse en vivo y ya no se muestra la ubicación.","Terminó de compartirse y ya no se muestra el viaje.");
tp=rep(tp,"T(\"Live trip · OneRide\",\"Viaje en vivo · OneRide\")","T(\"Trip · OneRide\",\"Viaje · OneRide\")");
tp=rep(tp,"T(\"LIVE TRIP\",\"VIAJE EN VIVO\")","T(\"TRIP\",\"VIAJE\")");
const TP="TripShare-"+hash(tp)+".js";
let host=sh("git show "+BASE+":"+OLD.host);
host=rep(host,OLD.rd,RD,2);host=rep(host,OLD.tp,TP,1);host=rep(host,OLD.ID,ID);
const out=process.env.OUT||R;
if(process.env.DRY!=="1"){
 for(const o of [OLD.rd,OLD.tp])try{sh("git rm -q -f -- "+o)}catch{}
 fs.writeFileSync(out+RD,rd);fs.writeFileSync(out+TP,tp);fs.writeFileSync(out+OLD.host,host);
 fs.writeFileSync(out+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
 fs.writeFileSync(R+"_candidate/oneride-train-d3f/names.json",JSON.stringify({ps:OLD.ps,rq:OLD.rq,rd:RD,tp:TP,host:OLD.host,ID}));
 fs.writeFileSync(R+"_candidate/oneride-train-d3f/src/trip_page.js",tp);
}
console.log(JSON.stringify({RD,TP,ID}));
