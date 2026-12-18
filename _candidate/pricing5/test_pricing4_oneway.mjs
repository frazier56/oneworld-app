// One-way Send/Retry derivation (Pricing3). Run from repo root.
import fs from 'fs';
const s=fs.readFileSync('Request-Pricing5.js','utf8');let p=0,f=0;const ok=(c,m)=>{c?p++:(f++,console.log('FAIL',m))};
const i=s.indexOf('function owQs(act,v,rn)'),j=s.indexOf('function owDK');
const {owQs,owQw,owQb}=new Function(s.slice(i,j)+';return{owQs,owQw,owQb}')();
const dis=(UN,OWPINU,OWONE,OWQ1,held=false)=>held||!UN&&OWPINU||!UN&&OWONE&&OWQ1!=="ready";
const good={km:5,minutes:12};
ok(s.includes('!UN&&OWONE&&OWQ1!=="ready"'),'expression present in chunk');
ok(!dis(false,false,true,owQs(true,good,0)),'ready quote enables Send');
ok(dis(false,false,true,owQs(true,void 0,0)),'pending disables');
ok(dis(false,false,true,owQs(true,void 0,1)),'retrying disables');
ok(dis(false,false,true,owQs(true,{...good,owStale:1},0)),'stale quote (after change) disables');
ok(dis(false,false,true,owQs(true,null,0)),'failed disables');
ok(dis(false,false,true,owQs(true,{km:0,minutes:0},0)),'unusable disables');
ok(owQb(owQs(true,null,0))&&owQb(owQs(true,{km:0,minutes:0},0)),'failed/unusable show Retry+unavailable');
ok(!owQb(owQs(true,void 0,0))&&!owQb(owQs(true,good,0)),'no Retry while pending/ready');
ok(dis(false,true,false,"idle"),'unconfirmed pin disables even with no quote');
ok(!dis(true,false,true,"failed"),'UN (check again) path not blocked by quote');
console.log('oneway',p,'pass',f,'fail');process.exit(f?1:0);
