import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><body><a id="lnk" href="/rides">x</a><a id="same" href="/ride/request#x">y</a><div id="root"></div></body>',{url:'http://localhost/ride/request',pretendToBeVisual:true});
const w=dom.window;
for(const k of ['window','document','location','history','Event','URL'])Object.defineProperty(globalThis,k,{value:k==='window'?w:(k==='URL'?globalThis.URL:w[k]),configurable:true,writable:true});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
export const calls={geo:0,near:0,watch:0,clear:0,fills:[],unpin:0};
export const cfg={fixDelay:5,fixAcc:20,geoDelay:5,rs:[],near:[],nearDelay:5,perm:'granted',pm:null};
const P={state:'granted',onchange:null};
export const perm=P;
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'node',
 permissions:{query:async()=>P},
 geolocation:{watchPosition(ok,err,o){calls.watch++;const id=setTimeout(()=>ok({coords:{latitude:6.2,longitude:-75.57,accuracy:cfg.fixAcc}}),cfg.fixDelay);return id},clearWatch(id){calls.clear++;clearTimeout(id)}}}});
globalThis.__maps=async()=>({maps:{Geocoder:class{geocode(q,cb){calls.geo++;cfg.onGeo&&cfg.onGeo();setTimeout(()=>cb(cfg.rs||[],cfg.rs?"OK":"ZERO_RESULTS"),cfg.geoDelay)}},places:cfg.noPlaces?undefined:{Place:{searchNearby:async()=>{calls.near++;cfg.onNear&&cfg.onNear();await new Promise(r=>setTimeout(r,cfg.nearDelay));return{places:cfg.near}}}}}});
export const mk=(o)=>({address_components:[{types:['country'],short_name:o.c||'CO'}],formatted_address:o.a,types:o.t,geometry:{location:{lat:()=>6.2+(o.dn||0),lng:()=>-75.57+(o.de||0)}}});
