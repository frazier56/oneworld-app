import*as C from"./core.mjs";
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};
const d=(n)=>new Date(Date.UTC(2026,11,10,12,0,0)+n*3600e3).toISOString();
const sf={label:"Smart Fit Las Palmas, Cra. 43A, Medellín, Colombia",country:"CO",cs:"place",lat:6.2078,lng:-75.5601};
const home={label:"Calle 10 #40-20, El Poblado, Medellín, Colombia",country:"CO",cs:"geocode"};
const rows=[{created_at:d(40),pickup:home,dropoff:sf,status:"completed"},{created_at:d(30),pickup:sf,dropoff:home},{created_at:d(20),pickup:home,dropoff:{...sf,label:"Smart Fit - Las Palmas, Medellín",lat:6.20782,lng:-75.56012}},{created_at:d(10),pickup:home,dropoff:{label:"Parque Lleras, Medellín, Colombia"}},{created_at:"bad",pickup:home,dropoff:sf},{created_at:d(5),pickup:null,dropoff:{label:"x"}},{created_at:d(4),pickup:{label:"  "},dropoff:{label:"a".repeat(300)}}];
const L=C.owSpBuild(rows,{});
const e=L.find(x=>x.k.startsWith("smart fit"));
ok(e&&e.nD===2,"merged two labels by distance, nD=2 got "+(e&&e.nD));
ok(L.filter(x=>x.k.startsWith("smart")).length===1,"one smart fit entry");
const r=C.owSpRank(L,"drop","");
ok(r.fr.length>=1&&r.fr[0].k.startsWith("smart"),"frequent first");
ok(r.rc.every(x=>!r.fr.includes(x)),"no dup between fr/rc");
ok(!r.rc.some(x=>x.k==="x"),"junk filtered");
const r2=C.owSpRank(L,"drop",home.label);ok(!r2.fr.concat(r2.rc).some(x=>x.k===C.owSpNorm(home.label)),"other field value excluded");
const r3=C.owSpRank(L,"drop","","sma");ok(r3.fr.concat(r3.rc).every(x=>x.k.includes("sma")),"typed filter");
// hide: uses before hide ignored; later use revives with count 1
const hk=e.k,hidAt=Date.parse(d(41));
const L2=C.owSpBuild(rows,{[hk]:hidAt});ok(!L2.some(x=>x.k===hk),"hidden gone");
const L3=C.owSpBuild([{created_at:d(50),pickup:home,dropoff:sf},...rows],{[hk]:hidAt});const e3=L3.find(x=>x.k===hk);ok(e3&&e3.nD===1,"revives after later use count 1 got "+(e3&&e3.nD));
const r4=C.owSpRank(L3,"drop","");ok(!r4.fr.some(x=>x.k===hk),"revived not frequent");
// cap
const many=[];for(let i=0;i<20;i++){many.push({created_at:d(i),pickup:home,dropoff:{label:"Place number "+i+" Medellin"}});many.push({created_at:d(i+100),pickup:home,dropoff:{label:"Place number "+i+" Medellin"}})}
const r5=C.owSpRank(C.owSpBuild(many,{}),"drop","");ok(r5.fr.length===5&&r5.rc.length===5,"caps 5/5 got "+r5.fr.length+"/"+r5.rc.length);
// pickup role counts nP
const rp=C.owSpRank(L,"pick","");ok(rp.fr.some(x=>x.k===C.owSpNorm(home.label)),"home frequent as pickup");
// null/garbage inputs
ok(C.owSpBuild(null,null).length===0&&C.owSpBuild("x",[]).length===0,"garbage rows");
ok(C.owSpRank(undefined,"drop","").fr.length===0,"rank undefined list");
ok(C.owSpHidParse("{bad").constructor===Object&&Object.keys(C.owSpHidParse("[1]")).length===0,"hid parse bad");
ok(Object.keys(C.owSpHidParse('{"a":5,"b":"x"}')).join()==="a","hid parse filters non-numbers");
let m={};for(let i=0;i<400;i++)m=C.owSpHidAdd(m,"k"+i,i);ok(Object.keys(m).length===300&&m.k399===399&&!("k0"in m),"hid cap keeps newest");
// geo pick
const g1=C.owSpPickGeo([{formatted_address:"87G8Q2+RF Medellín",types:["plus_code"]},{formatted_address:"Cl. 16 #27-00, Medellín, Colombia",types:["street_address"],address_components:[{types:["country"],short_name:"co"}]}],20);
ok(g1&&g1.label.startsWith("Cl. 16")&&g1.c==="CO"&&g1.approx===false,"geo precise ok");
const g2=C.owSpPickGeo([{formatted_address:"Calle 16, Medellín",types:["route"],address_components:[{types:["country"],short_name:"CO"}]}],20);ok(g2&&g2.approx===true,"route-only approx");
const g3=C.owSpPickGeo([{formatted_address:"Medellín, Colombia",types:["locality"],address_components:[{types:["country"],short_name:"CO"}]}],20);ok(g3===null,"locality only -> null");
const g4=C.owSpPickGeo([{formatted_address:"Cl. 16 #27-00",types:["street_address"],address_components:[]}],20);ok(g4===null,"no country -> null");
const g5=C.owSpPickGeo([{formatted_address:"Cl. 16 #27-00, X",types:["street_address"],address_components:[{types:["country"],short_name:"CO"}]}],500);ok(g5&&g5.approx===true,"poor accuracy approx");
const g6=C.owSpPickGeo([{formatted_address:"Cl. 16 #27-00, X",types:["street_address"],address_components:[{types:["country"],short_name:"CO"}]}],undefined);ok(g6&&g6.approx===true,"unknown accuracy approx");
ok(C.owSpPickGeo(null,5)===null&&C.owSpPickGeo([],5)===null,"geo null");
ok(C.owSpSplit("A b, C d, E").main==="A b"&&C.owSpSplit("A b, C d, E").rest==="C d, E"&&C.owSpSplit("Solo").rest==="","split");
ok(C.owSpNorm("Café Ñandú, Colombia")==="cafe nandu","norm accents/colombia");
console.log("core tests",pass,"pass",fail,"fail");process.exit(fail?1:0);
