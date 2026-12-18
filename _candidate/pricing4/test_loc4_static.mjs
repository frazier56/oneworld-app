import fs from 'fs';
let p=0,f=0;const ok=(c,m)=>{c?p++:(f++,console.log('FAIL',m))};
for(const [file,pricing] of [['Request-Pricing4.js',true]]){
 if(!fs.existsSync(file)){continue}
 const s=fs.readFileSync(file,'utf8');
 ok(s.includes('from"./SavedPlaces-Loc4.js"'),file+' imports Loc3');
 ok(!s.includes('SavedPlaces-Loc1.js'),file+' no Loc1 import');
 ok(s.includes('pin:!!ll.pin,ok:!1'),file+' pin guard unconfirmed by default');
 ok(s.includes('function OWPINU(){if(!OWPINL())return!1;const g=OWDG.current.pu;return!(g&&g.pin&&g.ok&&g._l===i.trim()&&g.scope===P)}'),file+' OWPINU');
 ok(s.includes('i&&!OWPINU()?{label:i,ll:OWLL("pu",i)}:null'),file+' quote pickup null while pin unconfirmed');
 ok(s.includes('disabled:OWSPg.held||!UN&&(OWPINU()||i.trim().length<3||u.trim().length<3)||'),file+' Send disabled while pin unconfirmed');
 ok(s.includes('if(OWPB)return bad("Confirm the pickup pin first'),file+' validator gate');
 ok(s.includes('(OWPINL()?Promise.resolve(null):OWGEO(i.trim(),OWRG))'),file+' neutral label never geocoded');
 ok(s.includes('return g&&!g.pin?{l:'),file+' draft never saves a pin guard');
 ok(s.includes('delete OWDG.current.pu'),file+' typing clears pin guard');
 ok(s.includes('OWSPLC(OWT,OWLR,OWSPfill,!UN&&!LG,e,OWPINunpin)'),file+' unpin wired');
 ok(s.includes('"Confirmar este pin"')&&s.includes('"Confirm this pin"'),file+' EN+ES confirm copy');
 if(pricing){
  ok(s.includes('OWQ1=owQs(OWONE,S,owRn)'),file+' one-way quote state');
  ok(s.includes('||!UN&&OWONE&&OWQ1!=="ready"||'),file+' one-way Send disabled unless ready');
  ok(s.includes('OWQ1r.current!=="ready"'),file+' one-way write guard');
  ok(s.includes('data-ow":"ride-quote-retry"'),file+' one-way retry');
  ok(s.includes('/*OWPRC2*/')&&s.includes('/*OWPRC2end*/'),file+' pricing engine markers kept');
  if(!fs.existsSync('/tmp/loc3_Request-Pricing2.js'))continue;const a=fs.readFileSync('/tmp/loc3_Request-Pricing2.js','utf8'),m=x=>x.slice(x.indexOf('/*OWPRC2*/'),x.indexOf('/*OWPRC2end*/'));
  ok(m(a)===m(s),file+' pricing engine bytes unchanged vs Pricing2');
 }
}
console.log('static',p,'pass',f,'fail');process.exit(f?1:0);
