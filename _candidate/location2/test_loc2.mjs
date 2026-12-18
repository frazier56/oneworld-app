import * as C from "/tmp/lp2_core.mjs";
let pass=0,fail=0;const t=(n,c)=>{c?pass++:(fail++,console.log("FAIL",n))};
const pt={lat:6.2000,lng:-75.5700};
const mk=(la,lo,types,addr)=>({formatted_address:addr,types,geometry:{location:{lat:la,lng:lo}},address_components:[{types:["country"],short_name:"CO"}]});
const gmaps=(rs,near)=>({maps:{Geocoder:function(){this.geocode=(q,cb)=>setTimeout(()=>cb(rs,"OK"),1)},places:{Place:{searchNearby:async()=>({places:near})}}}});
const nb=(name,la,lo,addr)=>({displayName:name,location:{lat:la,lng:lo},types:["apartment_complex"],formattedAddress:addr,addressComponents:[{types:["country"],shortText:"CO"}]});
// 1 wrong-block fusion: reverse street 2.4 km away, building 25 m
{const g=gmaps([mk(6.2219,-75.5700,["street_address"],"Cra. 27B #17-41, El Poblado")],[nb("Contree Las Palmas",6.20022,-75.5700,"Calle 16 # 27, Vía Las Palmas, Medellín")]);
 const r=await C.owSpPick(g,pt,25,()=>true);
 t("no fused label",r&&!/27B/.test(r.label)&&/Contree/.test(r.label)&&/Calle 16/.test(r.label));}
// 2 near reverse + building: fused ok
{const g=gmaps([mk(6.20005,-75.5700,["street_address"],"Calle 16 # 27, Medellín")],[nb("Contree Las Palmas",6.20022,-75.5700,"x")]);
 const r=await C.owSpPick(g,pt,20,()=>true);t("fused near",r&&/^Contree Las Palmas, Calle 16/.test(r.label));}
// 3 far reverse, no building: approx, reverse label only
{const g=gmaps([mk(6.2219,-75.5700,["street_address"],"Cra. 27B #17-41, El Poblado")],[]);
 const r=await C.owSpPick(g,pt,25,()=>true);t("far approx",r&&r.approx===true);}
// 4 obsolete before geocode: no provider call
{let called=0;const g={maps:{Geocoder:function(){called++;this.geocode=()=>{}},places:{}}};
 const r=await C.owSpPick(g,pt,25,()=>false);t("obsolete no call",r===null&&called===0);}
// 5 obsolete after geocode: no Places call
{let pc=0;const g=gmaps([mk(6.20005,-75.57,["street_address"],"Calle 16 # 27")],[]);g.maps.places.Place.searchNearby=async()=>{pc++;return{places:[]}};let ok=true;const orig=g.maps.Geocoder;g.maps.Geocoder=function(){this.geocode=(q,cb)=>setTimeout(()=>{ok=false;cb([mk(6.20005,-75.57,["street_address"],"Calle 16 # 27")],"OK")},1)};
 const r=await C.owSpPick(g,pt,25,()=>ok);t("obsolete after geo",r===null&&pc===0);}
// 6 fix abort clears watch and timers
{let cleared=0,watching=0;const nav={geolocation:{watchPosition:(a,b)=>{watching++;return 7},clearWatch:id=>{cleared++}}};
 let live=true;const gen=C.owSpGen();const p=C.owSpFix(nav,()=>live,gen);live=false;const r=await p;
 t("fix aborted by chk",r.e&&r.e.aborted&&cleared===1);
 const gen2=C.owSpGen();const p2=C.owSpFix(nav,()=>true,gen2);gen2.abort();const r2=await p2;t("fix aborted by gen",r2.e&&r2.e.aborted&&cleared===2);
 const gen3=C.owSpGen();gen3.abort();const w0=watching;const r3=await C.owSpFix(nav,()=>true,gen3);t("dead gen starts no watch",watching===w0&&r3.e.aborted);
 const gen4=C.owSpGen();const w1=watching;const r4=await C.owSpFix(nav,()=>false,gen4);t("invalid at start no watch",watching===w1&&r4.e.aborted);}
console.log("pass",pass,"fail",fail);process.exit(fail?1:0)
