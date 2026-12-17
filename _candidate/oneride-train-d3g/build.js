// D3g: share-link copy says STATUS ONLY (no location, progress or ETA promise). Input: D3f1 (9226dc1f). Server half: 20261217a_oneride_train_d3g.sql.
const fs=require("fs"),cr=require("crypto");
const R=process.env.R||"/tmp/d3g/",ID=process.env.ID||"20261217004000-traind3g",AT=process.env.AT||"2026-12-17T00:40:00.000Z";
const hash=s=>cr.createHash("sha256").update(s).digest("base64url").slice(0,8).replace(/[-_]/g,"x");
const rep=(s,a,b)=>{const k=s.split(a).length-1;if(k!==1)throw new Error("anchor x"+k+" "+a.slice(0,60));return s.split(a).join(b)};
const N=JSON.parse(fs.readFileSync(R+"_candidate/oneride-train-d3f/names.json"));
let rd=fs.readFileSync(R+N.rd,"utf8");
rd=rep(rd,'c(r,"Follow my trip live: {0}","Siga mi viaje en vivo: {0}"','c(r,"My trip status: {0}","Estado de mi viaje: {0}"');
rd=rep(rd,'t(r,"Anyone with the link can watch this trip.","Cualquiera con el enlace puede ver este viaje.")','t(r,"Anyone with the link can see this trip\'s status.","Cualquiera con el enlace puede ver el estado de este viaje.")');
rd=rep(rd,"They see the driver's first name, the car and plate, where the car is, how far along the trip is and the minutes left. The drop-off stays hidden unless the rider turns on Show destination. They don't see phone numbers, email or payment. The link stops working when the ride ends, or when you turn it off.","They see the driver's first name, the car and plate, and whether the driver is on the way or the trip has started. The drop-off stays hidden unless the rider turns on Show destination. They don't see a live location, phone numbers, email or payment. The link stops working when the ride ends, or when you turn it off.");
rd=rep(rd,"Ven el primer nombre del conductor, el carro y la placa, dónde va el carro, cuánto lleva del viaje y los minutos que faltan. El destino queda oculto salvo que el pasajero active Mostrar destino. No ven teléfonos, correo ni pagos. El enlace deja de funcionar cuando termina el viaje, o cuando lo apague.","Ven el primer nombre del conductor, el carro y la placa, y si el conductor va en camino o el viaje ya empezó. El destino queda oculto salvo que el pasajero active Mostrar destino. No ven la ubicación en vivo, teléfonos, correo ni pagos. El enlace deja de funcionar cuando termina el viaje, o cuando lo apague.");
const RD="RideDetail-"+hash(rd)+".js";
fs.writeFileSync(R+RD,rd);fs.unlinkSync(R+N.rd);
let nrefs=0;
for(const f of fs.readdirSync(R).filter(f=>/\.js$/.test(f)&&f!==RD)){const t=fs.readFileSync(R+f,"utf8");if(t.includes(N.rd)){let u=t.split(N.rd).join(RD);if(f===N.host)u=rep(u,N.ID,ID);fs.writeFileSync(R+f,u);nrefs++;console.log("ref fixed in",f)}}
if(nrefs<1)throw new Error("no refs");
fs.writeFileSync(R+"app-version.json",JSON.stringify({buildId:ID,builtAt:AT}));
fs.writeFileSync(R+"_candidate/oneride-train-d3g/names.json",JSON.stringify({...N,rd:RD,ID}));
console.log(RD,ID);
