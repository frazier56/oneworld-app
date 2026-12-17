// D3g: status-only link. Static copy checks on the SHIPPED RideDetail chunk + the public page against the NEW server shape (no position keys) and the OLD shape with a legacy position.
(async()=>{
const C=require("../../oneride-train-d3/test/common"),{H,ok,done,ROOT,T0,fakeMaps}=C;
const names=JSON.parse(H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3g/names.json","utf8"));
const rd=H.fs.readFileSync(ROOT+names.rd,"utf8"),tp=H.fs.readFileSync(ROOT+names.tp,"utf8");
const sql=H.fs.readFileSync(ROOT+"_candidate/oneride-train-d3g/20261217a_oneride_train_d3g.sql","utf8");
ok("flag still off in RideDetail",/const OWLL=false;/.test(rd));
ok("flag still off in TripShare",/const LIVE=false;/.test(tp));
for(const s of ["Follow my trip live","Siga mi viaje en vivo","can watch this trip","where the car is","how far along the trip is","the minutes left","dónde va el carro","cuánto lleva del viaje","los minutos que faltan"])ok("old promise gone: "+s,!rd.includes(s));
for(const s of ["My trip status: {0}","Estado de mi viaje: {0}","can see this trip's status","puede ver el estado de este viaje","They don't see a live location","No ven la ubicación en vivo"])ok("new copy present: "+s,rd.includes(s));
const m=/trip-share-consent[\s\S]{0,1800}?Create link/.exec(rd)[0];
ok("consent block has no location/progress/ETA promise (EN)",!/where the car is|live location is shown|progress|minutes left|ETA/i.test(m.replace("They don't see a live location","")));
ok("migration returns no position columns",!/\blat double|\blng double|located_at|eta_min|progress_pct/.test(sql.split("returns table(")[1].split(")\nlanguage")[0]));
ok("migration no longer reads the sharing session",!/ride_location_sharing|ride_driver_location/.test(sql.split("create function")[1]));
ok("migration keeps driver binding + status + token checks",/s\.driver_id is distinct from q\.booked_driver_id/.test(sql)&&/q\.status not in \('booked','in_progress'\)/.test(sql)&&/\^\[0-9a-f\]\{64\}\$/.test(sql));
const tcode=tp.replace(/^import[^\n]*\n/,"").replace(/export\{[^}]*\};?\s*$/,"return TripShare;");
async function page(name,{lang,dark,row},fn){
 const dom=H.setup();dom.reconfigure({url:"https://app.oneworldlabs.ai/trip/"+"ab".repeat(32)});
 const clk=H.clock(),un=H.installClock(clk),F=fakeMaps({}),maps={n:0},calls=[];
 const env={a:H.jsx,m:H.React,OWS:{rpc:(n)=>{calls.push(n);return Promise.resolve({data:[row]})}},OWMAPS:()=>{maps.n++;return Promise.resolve(F.g)},navigator:{language:lang},location:dom.window.location,matchMedia:()=>({matches:dark})};
 const Page=new Function("env","with(env){"+tcode+"}")(new Proxy(env,{has:(t,k)=>k in t,get:(t,k)=>t[k]}));
 try{await fn({calls,maps,clk,mount:()=>H.mount(Page,{}),txt:()=>document.body.textContent,$:s=>document.querySelector(s)})}catch(x){ok(name+" THREW "+String(x.stack).slice(0,300),false)}un();
}
const base={status:"in_progress",ended:false,driver_first:"Ana",car_make:"Kia",car_model:"Picanto",car_colour:"Rojo",car_plate:"abc123"};
const shapes={"new server shape (no position keys)":base,"new shape + destination":{...base,drop_lat:6.16,drop_lng:-75.42,drop_label:"Aeropuerto JMC"},"legacy shape with a live position":{...base,lat:6.2,lng:-75.5,located_at:new Date(T0).toISOString(),eta_min:9,progress_pct:40},"booked, no session":{...base,status:"booked"}};
for(const lang of["en-US","es-CO"])for(const dark of[false,true])for(const [sn,row] of Object.entries(shapes))
await page(sn+" "+lang+(dark?" dark":" light"),{lang,dark,row},async c=>{const mt=c.mount();await mt.render();await c.clk.advance(9000);
 const nm=sn+" "+lang+(dark?" dark: ":" light: ");
 ok(nm+"link shows as active, not 'not active'",!/isn't active|no está activo/.test(c.txt()));
 ok(nm+"driver, car and plate shown",/Ana/.test(c.txt())&&/Kia Picanto/.test(c.txt().replace("Rojo ",""))&&/ABC123/.test(c.txt()));
 ok(nm+"no map, no Maps load, no progress, no ETA, no last-seen",!c.$("[data-ow=trip-map]")&&c.maps.n===0&&!c.$("[data-ow=trip-progress]")&&!/min left|Faltan|Last seen|Visto hace|% of the trip|% del viaje/.test(c.txt()));
 ok(nm+"status-only copy shown",!!c.$("[data-ow=trip-status]"));
 ok(nm+"destination only when the server sent it",!!c.$("[data-ow=trip-dest]")===!!row.drop_label);
 await mt.unmount()});
done("D3g status-only");

})().catch(e=>{console.log("CRASH",e.stack);process.exit(1)});