// PRICEONLY regression: Request-PriceOnly.js must equal released Request-pxkA_5r0.js plus insert-only fare edits.
import fs from 'fs';import {execSync} from 'child_process';
const rel=execSync('git show ec7d44ec046816bca5ec8eef48ce5da956b69f2f:Request-pxkA_5r0.js',{maxBuffer:1e8}).toString();
const po=fs.readFileSync(new URL('../../Request-PriceOnly.js',import.meta.url),'utf8');
// every released char must appear in order (subsequence) => no deletions/replacements except the one rename
let i=0,miss=0;for(const ch of rel){const j=po.indexOf(ch,i);if(j<0){miss++;break}i=j+1}
console.log('released is subsequence of priceonly:',miss===0);
const forbid=['OWPIN','OWRC','owHold','owMove','PriceStepper-Loc','SavedPlaces-Loc','Pricing2','Loc1'];
const bad=forbid.filter(t=>po.includes(t));console.log('forbidden location/pin/retry tokens:',bad);
const keep=['SavedPlaces-XnMnmEwd.js'];console.log('released saved-places import kept:',keep.every(k=>po.includes(k)));
process.exit(miss||bad.length?1:0);
