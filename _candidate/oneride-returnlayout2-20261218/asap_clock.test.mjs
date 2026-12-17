// virtual-clock proof of the one-way pickup helpers, extracted from the BUILT chunk (not re-typed).
import fs from 'fs'; import assert from 'assert';
const f=process.argv[2]; const s=fs.readFileSync(f,'utf8');
const a=s.indexOf('const OWASn='); const b=s.indexOf(',OWTCSS=',a); assert(a>0&&b>a,'helpers not found');
const src=s.slice(a,b).replace(/^const /,'var ')+';';   // "OWASn=...,OWASf=..."
const RD=Date; let off=0;
class VD extends RD{constructor(...x){x.length?super(...x):super(RD.now()+off)} static now(){return RD.now()+off}}
globalThis.Date=VD;
const {OWASn,OWASf}=new Function(src+';return {OWASn,OWASf}')();
let n=0; const ok=(c,m)=>{assert(c,m);n++};
const MS=1000,MIN=60*MS;
// dispatch value as the built code computes it: OWASf(owAs)
for(const [name,age,delay] of [['fresh state',0,0],['idle 3 h',3*60*MIN,0],['idle 2 days',2880*MIN,0],['after slow address verification +10 min',0,10*MIN],['after route recalculation +5 min',0,5*MIN],['reload with draft (initial value)',0,0],['timer suspended +24 h',0,1440*MIN]]){
  off=0; const owAs=OWASn(); off=age+delay;                         // cached value, then time passes with NO refresh
  const t0=RD.now()+off; const pk=OWASf(owAs);
  ok(pk.getTime()>=t0+90*MS,name+': pickup at least 90 s ahead');
  ok(pk.getTime()<=t0+8*MIN,name+': pickup not far in the future (ASAP)');
  ok(pk.getMinutes()%5===0&&pk.getSeconds()===0,name+': rounded to 5 minutes');
}
off=0; const x=OWASn(); ok(OWASf(x)===x,'a fresh cached value is kept (same object, no re-render)');
console.log('asap_clock tests passed',n);
