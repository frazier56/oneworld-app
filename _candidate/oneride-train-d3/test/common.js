// Shared bits for D3 hostile tests (jsdom + fake clock). Reuses the D2b harness.
const H=require("../../oneride-train-d2b/test/harness");
const {execSync}=require("child_process");
let pass=0,fail=0;const failed=[];
const ok=(n,c)=>{c?pass++:(fail++,failed.push(n))};
const done=(label)=>{console.log(label,"pass",pass,"fail",fail,JSON.stringify(failed));process.exit(fail?1:0)};
const ROOT=process.env.ROOT||"/tmp/d3/";
const T0=1_800_000_000_000;
// fake Google Maps
function fakeMaps(o={}){
  const st={routes:[],geocodes:[],markers:[],lines:[],maps:[],fit:0};
  const g={maps:{
    Map:class{constructor(el,opt){this.el=el;this.opt=opt;st.maps.push(this)}setOptions(x){Object.assign(this.opt,x)}fitBounds(){st.fit++}setCenter(c){this.center=c;st.center=(st.center||0)+1}setZoom(z){this.zoom=z}getBounds(){return null}},
    Marker:class{constructor(opt){this.opt=opt;this.pos=opt.position;this.map=opt.map;st.markers.push(this)}setPosition(p){this.pos=p}setMap(m){this.map=m}},
    Polyline:class{constructor(opt){this.opt=opt;this.path=null;this.map=opt.map;st.lines.push(this)}setPath(p){this.path=p}setMap(m){this.map=m}},
    LatLngBounds:class{extend(){}},
    SymbolPath:{CIRCLE:0},TravelMode:{DRIVING:"DRIVING"},
    DirectionsService:class{route(req){st.routes.push(req);return o.route?o.route(req,st.routes.length):Promise.reject(Object.assign(new Error("ZERO_RESULTS"),{code:"ZERO_RESULTS"}))}},
    Geocoder:class{geocode(req){st.geocodes.push(req);return o.geocode?o.geocode(req):Promise.resolve({results:[]})}},
  }};
  return {g,st};
}
const loc=(lat,lng)=>({geometry:{location:{lat:()=>lat,lng:()=>lng}}});
const leg=(m,s,tr)=>({routes:[{legs:[{distance:{value:m},duration:{value:s},...(tr?{duration_in_traffic:{value:tr}}:{})}],overview_path:[{lat:()=>6.2,lng:()=>-75.5},{lat:()=>6.21,lng:()=>-75.51},{lat:()=>6.22,lng:()=>-75.52}]}]});
module.exports={H,ok,done,ROOT,T0,fakeMaps,loc,leg,execSync,get counts(){return{pass,fail}}};
