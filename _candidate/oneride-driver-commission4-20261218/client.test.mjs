import fs from 'fs';
const dir=process.argv[2]; const oldf=fs.readFileSync(dir+'/RideDetail-ODBcZFYc.js','utf8');
const nf=fs.readdirSync(dir).filter(f=>/^RideDetail-/.test(f)&&f!=='RideDetail-ODBcZFYc.js')[0]; const nw=fs.readFileSync(dir+'/'+nf,'utf8');
let pass=0,fail=0; const ck=(n,v)=>{(v?pass++:fail++);console.log((v?'PASS ':'FAIL ')+n)};
// fail-before / pass-after on the old vs new chunk
ck('old: accept gate reads only the row (fail-before)', oldf.includes('disabled:s||e.driver_amount==null')&&!oldf.includes('oneride_open_offer_payout'));
ck('new: accept gate reads row or server payout', nw.includes('disabled:s||(e.driver_amount??OPY)==null'));
ck('new: payout only from rpc oneride_open_offer_payout', (nw.match(/oneride_open_offer_payout/g)||[]).length===1);
ck('new: no percentage or fee-rate literals in the open-offer block', !/offer_amount\*\.?[0-9]/.test(nw) && !/\*\.8\b|\*\.9\b|\* ?0\.[0-9]/.test(nw.slice(nw.indexOf('const [OPY'),nw.indexOf('const [OPY')+1400)));
ck('new: no rider amount in the payout note', !/driver-payout-note[^]{0,400}offer_amount/.test(nw));
ck('new: no range flag (0.7/1.3 or OUT)', !/\*\.7\b|\*\.3\b|\bOUT\b/.test(nw));
// progress copy, singular-safe, from the shipped source text
const t=(r,a,b)=>r==='en'?a:b, c=(r,a,b,args)=>(r==='en'?a:b).replace('{0}',args[0]);
const m=nw.match(/const TT=FR\?\(.*?\):null;/s)[0];
const mk=(FR,r)=>new Function('FR','r','t','c',m.replace('const TT=','return ').replace(/;$/,''))(FR,r,t,c);
ck('1 ride EN', mk({discounted:false,rides_to_discount:1},'en')==='1 ride to a higher payout this month.');
ck('Falta 1 viaje ES', mk({discounted:false,rides_to_discount:1},'es')==='Falta 1 viaje para un pago mayor este mes.');
ck('3 rides EN/ES', mk({discounted:false,rides_to_discount:3},'en')==='3 rides to a higher payout this month.'&&mk({discounted:false,rides_to_discount:3},'es')==='Faltan 3 viajes para un pago mayor este mes.');
ck('unlocked', mk({discounted:true,rides_to_discount:0},'en')==='Higher payout unlocked this month.');
ck('null FR = no line', mk(null,'en')===null);
// index repoint + ids
const idx=fs.readFileSync(dir+'/index-WguBc3sX.js','utf8'); const mf=JSON.parse(fs.readFileSync(dir+'/app-version.json','utf8'));
ck('index points at new chunk only', idx.includes(nf)&&!idx.includes('RideDetail-ODBcZFYc.js'));
ck('index id == manifest id', [...idx.matchAll(/u2="([0-9a-z-]+)"/g)].map(x=>x[1]).join()===mf.buildId);
console.log(`${pass} pass ${fail} fail`); process.exit(fail?1:0);
