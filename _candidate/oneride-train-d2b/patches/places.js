const {rd,wr,rep}=require("../lib.js");
const F="PlacesAny-I7PTbenT.js";
let s=rd(F);
// state
s=rep(s,"[O,X]=u.useState(null),D=u.useRef(null)","[O,X]=u.useState(null),[owPd,owSPs]=u.useState(!1),owPR=u.useRef(!1),owSP=v=>{owPR.current=v,owSPs(v)},D=u.useRef(null)");
// J rewrite
const i=s.indexOf("const _=await H();if(s===h.current){const owK="),j=s.indexOf(",Z=e=>{b||(h.current++");
if(i<0||j<0)throw new Error("J bounds");
const old=s.slice(i,j);
const m=old.match(/console\.error\(`\[shell\] Google Places refused[^`]*`\)/);
if(!m)throw new Error("err msg");
const owK=old.match(/const owK=(\{.*?\}),owRn=/)[1];
const nj=`const _=await H();if(s!==h.current)return;const owK=${owK},owRn=i=>new Promise(r=>p.getPlacePredictions({input:i,...owK},(a,b)=>r([a,b]))),owC=c==="any"&&P?String(P).split(",")[0].trim():"";let owSeen=[];const owShow=()=>{if(s!==h.current||!($.current&&$.current.contains(document.activeElement)))return;q(!1),R(owSeen.slice(0,6).map(x=>{var v,A;return{id:x.place_id,text:x.description,main:((v=x.structured_formatting)==null?void 0:v.main_text)??x.description,secondary:((A=x.structured_formatting)==null?void 0:A.secondary_text)??""}})),owSP(!1),T(),f(!0)},owPush=r=>{if(s!==h.current)return;const l=(r[0]||[]).filter(x=>!owSeen.some(y=>y.place_id===x.place_id));l.length&&(owSeen=[...owSeen,...l],owShow())},[owA]=await Promise.all([owRn(e).then(r=>(owPush(r),r)),(owC?owRn(e+" "+owC):Promise.resolve([null,"ZERO_RESULTS"])).then(r=>(owPush(r),r))]);if(s!==h.current||owSeen.length)return;const g=owA[1]!=="OK"&&owA[1]!=="ZERO_RESULTS"?owA[1]:"ZERO_RESULTS";g!=="OK"&&g!=="ZERO_RESULTS"&&(Y||(Y=!0,${m[0]}),q(!0)),owSP(!1),R([]),f(!1)}`;
s=s.slice(0,i)+nj+s.slice(j);
// early empty branch clears pending
s=rep(s,"if(!p||e.trim().length<3){R([]),f(!1);return}","if(!p||e.trim().length<3){owSP(!1),R([]),f(!1);return}owSP(!0);");
// Z guard
s=rep(s,",Z=e=>{b||(h.current++",",Z=e=>{b||owPR.current||(h.current++");
// clear/escape/tab paths clear pending
s=rep(s,'if(e.key==="Escape"){w&&(e.preventDefault(),e.stopPropagation()),h.current++,f(!1);return}if(e.key==="Tab"){h.current++,f(!1);return}','if(e.key==="Escape"){w&&(e.preventDefault(),e.stopPropagation()),h.current++,owSP(!1),f(!1);return}if(e.key==="Tab"){h.current++,owSP(!1),f(!1);return}');
// blur invalidates
s=rep(s,'onFocus:()=>{y.length>0&&(T(),f(!0))},autoComplete:"off"','onFocus:()=>{y.length>0&&(T(),f(!0))},onBlur:e=>{M.current&&e.relatedTarget&&M.current.contains(e.relatedTarget)||(h.current++,owSP(!1))},autoComplete:"off"');
// clear button
s=rep(s,'onClick:()=>{h.current++,o(""),R([]),f(!1)}','onClick:()=>{h.current++,owSP(!1),o(""),R([]),f(!1)}');
// option render
s=rep(s,'role:"option","aria-selected":k===s,tabIndex:-1,','role:"option","aria-selected":k===s,"aria-disabled":owPd,disabled:owPd,style:{opacity:owPd?.5:1},tabIndex:-1,');
wr(F,s);
